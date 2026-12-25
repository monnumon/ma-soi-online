bpy.context.view_layer.update()
if len(sys.argv)<2 or sys.argv[1]=='export':bpy.ops.wm.save_as_mainfile(filepath=ID+'.blend')
dg=bpy.context.evaluated_depsgraph_get();print('tam giac',sum(len(o.evaluated_get(dg).to_mesh().loop_triangles) for o in OBJ))
# ================= chụp
def look(loc,tgt,lens=60):
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o
def light(loc,e,size,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(V((0,0,.93))-V(loc)).to_track_quat('-Z','Y').to_euler()
if len(sys.argv)>1 and sys.argv[1]!='export':
    q=sys.argv[1];views=sys.argv[2].split(',')
    light((-2.3,-3.2,3.6),150,1.4,(1,.95,.9));light((0,-4.5,1.2),16,3,(1,.94,.92));light((2.8,-2.4,1.6),26,2.5,(1,.92,1));light((1.6,3,2.4),42,1.8,(.9,.82,1))
    if globals().get('TRANG'):
        for o in sc.objects:
            if o.type=='LIGHT':o.data.color=(1,1,1)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=srgb('#f4f4f4' if globals().get('TRANG') else '#f1e9fb');w.node_tree.nodes['Background'].inputs[1].default_value=.42
    bpy.ops.mesh.primitive_plane_add(size=30);fl=bpy.context.object;fm=mat('floor','#e9ddf7',.9);fl.data.materials.append(fm);fl.is_shadow_catcher=True;sc.render.film_transparent=True
    sc.render.engine='CYCLES';sc.cycles.samples=24 if q=='draft' else 96;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;sc.view_settings.view_transform='Standard'
    n=520 if q=='draft' else 1000;sc.render.resolution_x=int(n*.8);sc.render.resolution_y=n;sc.render.threads_mode='FIXED';sc.render.threads=1 if q=='draft' else 4
    VW=globals().get('VIEWS') or {'front':((-.013,-9,2.75),(-.013,0,.93),160),'q':((2.6,-4.4,1.6),(0,0,.93)),'side':((5.2,-.2,1.2),(0,0,.93)),'back':((-1.6,4.9,1.5),(0,0,.93)),'top':((0,-3.9,3.7),(0,0,.85)),'face':((-.013,-7,2.5),(-.013,0,1.1),260),'l':((-2.8,-4.3,1.4),(0,0,.93))}
    for v in views:look(*VW[v][:2],VW[v][2] if len(VW[v])>2 else 85);sc.render.filepath=f'/tmp/w_{v}.png';bpy.ops.render.render(write_still=True)

# ================= xuất cho game: gộp theo màu, giảm lưới, nén số nguyên
if len(sys.argv)>1 and sys.argv[1]=='export':
    import json,base64,array
    groups={}
    for o in OBJ:
        if o is FO:continue
        e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();W=o.matrix_world;flip=False;vv=[W@v.co for v in me.vertices];ce=sum(vv,V())/len(vv);vol=sum((vv[t.vertices[0]]-ce).dot((vv[t.vertices[1]]-ce).cross(vv[t.vertices[2]]-ce)) for t in me.loop_triangles);flip=vol<0
        for t in me.loop_triangles:
            nm=me.materials[min(t.material_index,len(me.materials)-1)].name;g=groups.setdefault((nm,'~'+o.name if o.name.startswith('lock') else o.name if nm in('gold','pink') and o.name.startswith('star') else ''),([],{},[],[]))
            f=[]
            for v in (reversed(t.vertices) if flip else t.vertices):
                k=(o.name,v)
                if k not in g[1]:g[1][k]=len(g[0]);g[0].append(tuple(W@me.vertices[v].co));g[3].append(tuple(me.color_attributes['h'].data[v].color)[:3] if o.name.startswith('lock') else None)
                f.append(g[1][k])
            g[2].append(f)
        e.to_mesh_clear()
    tot=sum(len(g[2]) for g in groups.values());print('truoc',tot)
    out=[];n=0
    for (m,_),(vs,_k,fs,hc) in sorted(groups.items(),key=lambda x:x[0]):
        me=bpy.data.meshes.new('x');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('x',me);sc.collection.objects.link(o)
        w=me.vertices and bmesh.new();w.from_mesh(me);_[:1]=='~' or bmesh.ops.remove_doubles(w,verts=w.verts,dist=.0004);w.to_mesh(me);w.free()
        ratio=RATIO.get(m,1) if not _ else 1
        if ratio<1:d=o.modifiers.new('d','DECIMATE');d.ratio=ratio
        bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
        flat=bool(_) and _[0]!='~';P=[];N=[];I=[]
        if flat:
            for t in e.loop_triangles:
                for v in t.vertices:I.append(len(P));P.append(e.vertices[v].co.copy());N.append(t.normal.copy())
        else:
            for v in e.vertices:P.append(v.co.copy());N.append(v.co.copy()*0)
            for t in e.loop_triangles:
                I+=list(t.vertices)
                for v in t.vertices:N[v]+=t.normal*t.area
        n+=len(I)//3;out.append((m,P,N,I,hc if _[:1]=='~' else []))
    by={}
    for m,P,N,I,hc in out:
        b=by.setdefault(m,[[],[],[],[]]);b[3]+=hc;k=len(b[0]);b[0]+=P;b[1]+=N;b[2]+=[i+k for i in I]
    res={}
    for m,(P,N,I,hc) in by.items():
        p=array.array('h');q=array.array('b')
        for v,nn in zip(P,N):
            nn=nn.normalized() if nn.length else V((0,0,1))
            for x in (v.x,v.z,-v.y):p.append(max(-32767,min(32767,round(x*CO*16000))))
            for x in (nn.x,nn.z,-nn.y):q.append(round(x*127))
        ix=array.array('H',I) if len(P)<65536 else None
        res[m]=dict(c=MATS[m]['hex'],p=base64.b64encode(p.tobytes()).decode(),n=base64.b64encode(q.tobytes()).decode(),i=base64.b64encode(ix.tobytes()).decode())
        if hc:s8=lambda x:round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055));res[m]['k']=base64.b64encode(bytes(s8(cl(x)) for q in hc for x in q)).decode()
        print(m,len(P),len(I)//3)
    # tấm mặt vẽ sẵn (nếu có): lưới + tọa độ ảnh, ảnh thu nhỏ còn 680x520
    if FO:
        from subprocess import run
        run(['python3','-c',"from PIL import Image;i=Image.open('face.png');i.resize((680,520),1).save('face.webp',quality=90,method=6)"],check=True)
        me=FO.data;p=array.array('h');q=array.array('b');uvs=[0]*(2*len(me.vertices));W=FO.matrix_world;Wn=W.to_3x3()
        for v in me.vertices:
            c=W@v.co;nn=(Wn@v.normal).normalized();nn=-nn if nn.y>0 else nn
            for x in (c.x,c.z,-c.y):p.append(round(x*CO*16000))
            for x in (nn.x,nn.z,-nn.y):q.append(round(x*127))
            uvs[2*v.index]=round(((v.co.x+.34)/.68)*32767);uvs[2*v.index+1]=round((1-(.25-v.co.z)/.52)*32767)
        me.calc_loop_triangles();I=[]
        for t in me.loop_triangles:
            a,b,c=t.vertices;I+=[a,b,c] if (Wn@t.normal).y<0 else [a,c,b]
        E6=lambda a:base64.b64encode(a.tobytes()).decode()
        res['face']=dict(c='#ffffff',p=E6(p),n=E6(q),i=E6(array.array('H',I)),u=E6(array.array('h',uvs)),img='data:image/webp;base64,'+base64.b64encode(open('face.webp','rb').read()).decode());print('face',len(I)//3)
    # ghi vào nhanvat.js, giữ nguyên các nhân vật khác
    F='../public/nhanvat.js';old=open(F,encoding='utf8').read();old=json.loads(old[old.index('NHANVAT=')+8:].rstrip().rstrip(';')) if 'NHANVAT={"' in old else {}
    old[ID]=res;js='// Mô hình nhân vật xuất từ Blender. Đừng sửa tay: sửa blender/<tên>.py rồi chạy "python <tên>.py export" trong thư mục blender.\nconst NHANVAT='+json.dumps(old,separators=(',',':'))+';\n'
    open(F,'w',encoding='utf8').write(js);print('tam giac',n,'KB',len(js)//1024)
