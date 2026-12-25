# Chú bò sữa. Chạy: python cow.py export | python cow.py draft front,side
exec(open('dau.py',encoding='utf8').read())
from mathutils.bvhtree import BVHTree
ID='cow';CO=1;FO=None;TRANG=True;RATIO={'da':1,'gold':.8,'ribbon':.8}
S=.315   # số đo trong bài theo ảnh mẫu (chiều cao tới sừng 3.75), S đổi ra cỡ trong game
mat('da','#fbf9f5',.6);mat('den','#2b2829',.6);mat('muz','#f3c791',.6);mat('hong','#e9b27c',.6);mat('ribbon','#d8343a',.45);mat('gold','#f2b91f',.3,.35);mat('ink','#2a2426',.5)
at=MATS['muz'].node_tree.nodes.new('ShaderNodeVertexColor');at.layer_name='h';MATS['muz'].node_tree.links.new(at.outputs['Color'],MATS['muz'].node_tree.nodes['Principled BSDF'].inputs['Base Color'])
P3=lambda f,x,z:V((x*S,-f*S,z*S))          # f: tới trước, x: ngang, z: cao
sg=lambda v,e:abs(v)**e*(1 if v>=0 else -1)
def sup(c,rf,rx,zu,zd,e1=.8,e2=.85,ff=None,nu=56,nv=36):
    # khối trứng vuông bo tròn; zu/zd: nửa trên/nửa dưới
    vs=[];fs=[]
    for j in range(nv+1):
        t=pi*j/nv;s,k=sg(sin(t),e1),sg(cos(t),e1)
        for i in range(nu):
            a=2*pi*i/nu;f=sg(cos(a),e2)*s*rf;x=sg(sin(a),e2)*s*rx;z=k*(zu if k>0 else zd)
            if ff:f,x,z=ff(f,x,z)
            vs.append(P3(c[0]+f,x+c[1],c[2]+z))
    for j in range(nv):
        for i in range(nu):fs.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
    me=bpy.data.meshes.new('s');me.from_pydata(vs,[],fs);return bpy.data.objects.new('s',me)
def cone(pts,rs):
    vs=[];fs=[];n=20;C=[P3(*p) for p in pts]
    for i,(c,r) in enumerate(zip(C,rs)):
        T=(C[min(i+1,len(C)-1)]-C[max(i-1,0)]).normalized();X=T.orthogonal().normalized();Y=T.cross(X)
        for k in range(n):a=2*pi*k/n;vs.append(c+(X*cos(a)+Y*sin(a))*r*S)
    for i in range(len(C)-1):
        for k in range(n):fs.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    fs+=[tuple(range(n))[::-1],tuple(range(len(C)*n-n,len(C)*n))]
    me=bpy.data.meshes.new('c');me.from_pydata(vs,[],fs);return bpy.data.objects.new('c',me)
# ===== da trắng: đầu + thân + chân + sừng hòa thành một khối
parts=[sup((.84,0,2.5),.80,.97,1.02,.95,.78,.86,lambda f,x,z:(f-.10*cl(z)*(1 if f>0 else 0),x*(1-.17*cl(z/1.02)**1.4),z)),
       sup((-.62,0,1.62),1.22,1.06,.98,1.06,.72,.80,lambda f,x,z:(f,x*(1+.02*cl(-z)),z+.06*cl(f/1.2)))]
for f in (.12,-1.32):
    for s in (-1,1):parts.append(cone([(f,s*.62,1.2),(f,s*.655,.72),(f+.02,s*.67,.36),(f+.03,s*.68,.10)],[.44,.37,.285,.25]))
for o in parts:sc.collection.objects.link(o)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();DA=parts[0];DA.name='da'
m=DA.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.075*S;m=DA.modifiers.new('m','SMOOTH');m.factor=.5;m.iterations=16
if LOD:m=DA.modifiers.new('d','DECIMATE');m.ratio=.27
put(DA,'da');bpy.ops.object.convert(target='MESH')
for p in DA.data.polygons:p.use_smooth=True
bpy.context.view_layer.update()
for s in (-1,1):   # sừng
    tube([P3(.72,s*.60,3.12),P3(.72,s*.655,3.32),P3(.73,s*.73,3.50),P3(.74,s*.80,3.66),P3(.75,s*.835,3.76)],[.27*S,.205*S,.14*S,.085*S,.04*S],'da',bev=12)
def bvh(o):return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
BV=bvh(DA)
def ray(o,d,bv=None,off=.012):
    # bắn tia từ ngoài vào để lấy điểm trên da
    p,n,_,_=(bv or BV).ray_cast(o+d*3,-d);return None if p is None else p+(n if n.dot(d)>0 else -n)*off*S*3
def patch(pts,fn,m,n=48,rings=7,name='dom'):
    # mảng màu ôm sát da: pts là đường viền khép kín (tọa độ góc), fn đổi góc -> điểm trên da
    L=len(pts);B=[]
    for i in range(n):
        x=i*L/n;k=int(x);q=x-k;g=lambda d:pts[(k+d)%L]
        B.append([.5*(2*g(0)[c]+(g(1)[c]-g(-1)[c])*q+(2*g(-1)[c]-5*g(0)[c]+4*g(1)[c]-g(2)[c])*q*q+(3*g(0)[c]-g(-1)[c]-3*g(1)[c]+g(2)[c])*q**3) for c in (0,1)])
    c=[sum(b[k] for b in B)/n for k in (0,1)];vs=[fn(*c)];fs=[]
    for r in range(1,rings+1):
        for b in B:vs.append(fn(*[c[k]+(b[k]-c[k])*r/rings for k in (0,1)]))
    for i in range(n):fs.append((0,1+i,1+(i+1)%n))
    for r in range(rings-1):
        for i in range(n):a=1+r*n+i;b=1+r*n+(i+1)%n;fs.append((a,a+n,b+n,b))
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);o=bpy.data.objects.new(name,me);put(o,m);return o
def body(f,a):a=math.radians(a);return ray(P3(f,0,1.62),V((sin(a),0,cos(a))))          # a: 0 = sống lưng, 90 = sườn trái
HC=P3(.80,0,2.6)
def hd(az,el):az,el=math.radians(az),math.radians(el);return ray(HC,V((sin(az)*cos(el),-cos(az)*cos(el),sin(el))))   # az: 0 = trước mặt
NN=dict(n=36,rings=5) if LOD else {}
# đốm sườn trái (theo ảnh), sườn phải, mông
patch([(-.32,12),(-.5,3),(-.88,5),(-.87,45),(-.78,80),(-.55,100),(-.30,98),(-.22,86),(-.10,88),(.06,80),(.10,45)],body,'den',**NN)
patch([(-1.12,52),(-1.5,42),(-1.50,75),(-1.44,105),(-1.30,122),(-1.18,112),(-1.2,86),(-1.02,72)],body,'den',**NN)
patch([(-1.30,8),(-1.45,6),(-1.62,14),(-1.68,30),(-1.52,26),(-1.36,26)],body,'den',**NN)
patch([(-.25,-28),(-.75,-24),(-1.0,-48),(-.88,-84),(-.60,-92),(-.42,-78),(-.18,-66)],body,'den',**NN)
patch([(-1.30,-70),(-1.55,-74),(-1.55,-108),(-1.36,-118),(-1.20,-96)],body,'den',**NN)
# mảng đen trên đầu bên trái, ôm gốc tai
patch([(2,68),(8,56),(20,43),(36,30),(52,18),(68,13),(98,18),(125,36),(120,56),(60,66)],hd,'den',**NN)
# ===== mõm
def mz(f,x,z):
    if f>0:f*=1-.14*cl(-z/.8)
    else:f*=(1.14-(.40+(2.0-(z+2.12))*.59))/.98          # mặt sau cắt chéo theo vòng cổ
    return f,x*(1-.05*cl(z/.4)-.40*cl(-z/.82)**1.5),z
MO=sup((1.14,0,2.12),.98,1.05,.40,.82,.72,.80,mz,nu=56 if LOD else 90,nv=26 if LOD else 60);me=MO.data;MO.name='lock_mom'
ca=me.color_attributes.new('h','FLOAT_COLOR','POINT');A,B,D=srgb('#d99a66'),srgb('#f6cd98'),srgb('#e7b07c')
for v in me.vertices:
    z=v.co.z/S;t=cl((2.52-z)/.42);u=cl((1.75-z)/.5)
    c=[A[k]*(1-t)+B[k]*t for k in range(3)];ca.data[v.index].color=tuple(c[k]*(1-u*.8)+D[k]*u*.8 for k in range(3))+(1,)
put(MO,'muz');bpy.context.view_layer.update();BM=bvh(MO)
nhe,LOD=LOD,False   # mũi, mắt nhỏ mà dễ thấy nên không giảm lưới theo cỡ
F=V((0,-1,0))
for s in (-1,1):
    p=ray(P3(0,s*.52,1.97),F,BM,0);ball(.075*S,'ink',p,(.82,.4,1.05),(-.05,0,s*.35),seg=16 if nhe else 24)
    # mắt cười
    A0=[(s*.28+.135*cos(a),2.71+.175*sin(a)+(.0 if 0<a<pi else -.06)) for a in [pi*i/8 for i in range(9)]];A0=[(A0[0][0],2.635)]+A0+[(A0[-1][0],2.635)]
    tube([ray(P3(0,x,z),F,None,-.004) for x,z in A0],[.042*S]*11,'ink',res=2,bev=6)
LOD=nhe
# ===== tai: trái đen, phải trắng
for s,m in ((1,'den'),(-1,'da')):
    pts=[P3(.72,s*.70,3.19),P3(.74,s*.88,3.17),P3(.76,s*1.04,3.07),P3(.77,s*1.16,2.96),P3(.77,s*1.21,2.905),P3(.77,s*1.235,2.875)];tube(pts,[.12*S,.15*S,.15*S,.125*S,.09*S,.03*S],m,bev=12)
# ===== móng: ống đen ôm chân
for f in (.12,-1.32):
    for s in (-1,1):
        q=(f+.03,s*.68);tube([P3(*q,.0),P3(*q,.015),P3(*q,.06),P3(*q,.21),P3(*q,.235)],[.21*S,.245*S,.275*S,.285*S,.24*S],'den',bev=16)
# ===== đuôi
tube([P3(-1.72,0,2.25),P3(-1.98,.02,1.95),P3(-2.14,.04,1.45),P3(-2.22,.05,.95),P3(-2.24,.05,.72)],[.10*S,.075*S,.062*S,.055*S,.03*S],'da',bev=10)
# ===== vòng cổ nghiêng + chuông
cc=P3(.36,0,2.0);ax=V((0,-1.47,.87)).normalized();U=V((1,0,0));W=ax.cross(U).normalized();R=[]
N=40
for i in range(N):
    a=2*pi*i/N;d=U*cos(a)+W*sin(a);p,n,_,_=BV.ray_cast(cc+d*3,-d);R.append(p+d*.03*S)
for _ in range(6):R=[(R[i-1]+R[i]*2+R[(i+1)%N])/4 for i in range(N)]
R=[cc+(p-cc)*1.035 for p in R];R=[p+P3(.20,0,-.31)*cl((2.05-p.z/S)/.62) for p in R];tube(R,[.098*S]*N,'ribbon',res=2,bev=8,cyc=True)
lo=min(R,key=lambda p:p.z);E=empty((0,lo.y-.17*S,lo.z+.02*S),(-.40,0,0))
bell=[(.0,.10),(.13,.085),(.215,.0),(.25,-.14),(.285,-.34),(.345,-.50),(.415,-.60),(.425,-.645),(.38,-.65),(.30,-.60),(.0,-.52)]
o,_=surf([(r*S,z*S) for r,z in bell],'gold',nu=48,nv=44);o.parent=E
ring=[(sin(2*pi*i/36)*.335*S,-cos(2*pi*i/36)*.335*S,-.475*S) for i in range(36)];tube(ring,[.022*S]*36,'gold',E,res=2,bev=4,cyc=True)
ball(.12*S,'gold',(0,0,-.68*S),(1,1,1.15),par=E);ball(.07*S,'gold',(0,0,.13*S),par=E)
VIEWS={'front':((0,-7.5,.75),(0,0,.6),150),'side':((6,.0,.8),(0,.0,.58),120),'q':((3.3,-4.9,2.0),(0,0,.55),120),'back':((-3,5,2.4),(0,0,.55),120),'top':((1.2,-4.2,4.1),(0,0,.5),120)}
exec(open('cuoi.py',encoding='utf8').read())
