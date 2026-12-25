# Dựng nhân vật phù thủy chibi trong Blender (pip install bpy). Khuôn mặt: face.py vẽ ra face.png. Trục: X ngang, -Y phía trước, Z cao. python witch.py [render|draft]
import bpy, bmesh, math, sys, random
from mathutils import Vector as V, Matrix, Euler
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
MATS={}
def mat(name,h,rough=.5,metal=0,sheen=0,sss=0,emit=0,h2=None,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=srgb(h);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal;I['Sheen Weight'].default_value=sheen;I['Coat Weight'].default_value=coat
    if name in('velvet','velvet2','lining'):I['Specular IOR Level'].default_value=.12
    if sss:I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(.06,.025,.018);I['Subsurface Scale'].default_value=.5
    if emit:I['Emission Color'].default_value=srgb(h);I['Emission Strength'].default_value=emit
    m['hex']={'velvet':'#54309a','velvet2':'#6838b0','hair2':'#7d4bbd','hair':'#9a66d4','hairL':'#b184e4','lining':'#8a50c8'}.get(name,h);MATS[name]=m;return m
mat('skin','#f7d2bc',.55,sss=.2,emit=.06);mat('hair','#7d4fa5',.42,coat=.08);mat('hair2','#3c2359',.5);mat('hairL','#9a68cc',.42,coat=.12)
mat('velvet','#5b3690',.5);mat('velvet2','#653b9d',.45);mat('lining','#532475',.5);mat('ribbon','#9450c8',.28,.15,coat=.3)
mat('gold','#cf9d45',.34,.75);mat('lace','#f7ecf2',.75);mat('shoe','#4a2b7e',.22,coat=.5);mat('ink','#25102f',.45);mat('iris','#5f22b0',.25);mat('irisL','#cf95ff',.3,emit=.35)
mat('white','#ffffff',.3,emit=.6);mat('blush','#ff9aa8',.6);mat('mouth','#b02a48',.5);mat('tongue','#ff8894',.5);mat('wood','#7a4633',.5);mat('straw','#d79a5c',.7);mat('gem','#7a2fc0',.08,coat=1);mat('pink','#f2c4ff',.4,emit=.25)
OBJ=[]
LOD=len(sys.argv)>1 and sys.argv[1]=='export'   # bản nhẹ cho game
def put(o,m,par=None,smooth=True):
    if o.name not in sc.collection.objects:sc.collection.objects.link(o)
    if m:o.data.materials.append(MATS[m])
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    if par:o.parent=par
    OBJ.append(o);return o
def empty(p=(0,0,0),r=(0,0,0),par=None):
    e=bpy.data.objects.new('e',None);sc.collection.objects.link(e);e.location=p;e.rotation_euler=r
    if par:e.parent=par
    return e
def ball(r,m,p,s=(1,1,1),rot=(0,0,0),par=None,seg=32):
    if LOD:seg=8 if r<.024 else 10 if r<.04 else 14 if r<.06 else 18 if r<.1 else 24
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r);me=bpy.data.meshes.new('b');bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new('ball',me);o.location=p;o.scale=s;o.rotation_euler=rot;return put(o,m,par)
def grid(fn,nu,nv,m,closeu=False,par=None,thick=0,sub=0,m2=None,offset=-1):
    # fn(u,v)->(x,y,z), u,v trong 0..1
    if LOD:nu=max(10,round(nu*.45));nv=max(2,round(nv*.4));sub=0
    vs=[];fs=[];cu=nu if closeu else nu+1
    for j in range(nv+1):
        for i in range(cu):vs.append(fn(i/nu,j/nv))
    for j in range(nv):
        for i in range(nu):a=j*cu+i;b=j*cu+(i+1)%cu;fs.append((a,b,b+cu,a+cu))
    me=bpy.data.meshes.new('g');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('grid',me);put(o,m,par)
    if m2:me.materials.append(MATS[m2])
    if thick:
        s=o.modifiers.new('s','SOLIDIFY');s.thickness=thick;s.offset=offset
        if m2:s.material_offset=1
    if sub:o.modifiers.new('u','SUBSURF').render_levels=sub;o.modifiers['u'].levels=sub
    return o
def tube(pts,rs,m,par=None,flat=None,res=8,bev=6,tilt=0,cyc=False):
    # ống mềm thuôn theo rs; flat=(rộng,dày) cho lọn tóc / ruy băng dẹt
    if LOD:
        res=max(1,round(res*.4)) if len(pts)<40 else 1
        if len(pts)>=40 and len(pts)%3==0:pts=pts[::3];rs=rs[::3]
        if max(rs)<.02 and 12<len(pts)<40:pts=pts[::2]+([] if len(pts)%2 or cyc else [pts[-1]]);rs=[rs[0]]*len(pts)
        bev=0 if max(rs)<.02 else min(bev,8)//2
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.resolution_u=res;s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=cyc
    for p,q,r in zip(s.bezier_points,pts,rs):p.co=q;p.radius=r;p.handle_left_type=p.handle_right_type='AUTO';p.tilt=tilt
    if flat:
        b=bpy.data.curves.new('bv','CURVE');b.dimensions='2D';b.resolution_u=5;q=b.splines.new('BEZIER');q.bezier_points.add(3);q.use_cyclic_u=True
        for p,(x,y) in zip(q.bezier_points,[(flat[0],0),(0,flat[1]),(-flat[0],0),(0,-flat[1])]):p.co=(x,y,0);p.handle_left_type=p.handle_right_type='AUTO'
        bo=bpy.data.objects.new('bv',b);sc.collection.objects.link(bo);c.bevel_mode='OBJECT';c.bevel_object=bo
    else:c.bevel_depth=1;c.bevel_resolution=bev//2
    c.use_fill_caps=True;c.use_radius=True;c.twist_mode='Z_UP'
    o=bpy.data.objects.new('tube',c);return put(o,m,par)
def star(r,m,p,rot=(0,0,0),par=None,d=.35,s=(1,1,1)):
    # sao phồng 5 cánh, mặt hướng -Y
    vs=[(0,-r*d,0),(0,r*d,0)];fs=[]
    for i in range(10):a=pi/2+i*pi/5;q=r*.52 if i%2 else r;vs.append((cos(a)*q,0,sin(a)*q))
    for i in range(10):a=2+i;b=2+(i+1)%10;fs+=[(0,b,a),(1,a,b)]
    me=bpy.data.meshes.new('s');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('star',me);o.location=p;o.rotation_euler=rot;o.scale=s;put(o,m,par,False)
    if LOD:return o
    b=o.modifiers.new('b','BEVEL');b.width=r*.07;b.segments=2;b.limit_method='NONE';return o
def surf(prof,m,a0=0,a1=2*pi,wave=None,nu=96,nv=16,**k):
    # mặt tròn xoay theo prof=[(r,z)...]; góc 0 = phía trước (-Y)
    full=abs(a1-a0-2*pi)<1e-6
    def P(u,v):
        x=v*(len(prof)-1);i=min(int(x),len(prof)-2);t=x-i;g=lambda n:prof[max(0,min(len(prof)-1,n))]
        r,z=[.5*(2*g(i)[c]+(g(i+1)[c]-g(i-1)[c])*t+(2*g(i-1)[c]-5*g(i)[c]+4*g(i+1)[c]-g(i+2)[c])*t*t+(3*g(i)[c]-g(i-1)[c]-3*g(i+1)[c]+g(i+2)[c])*t**3) for c in (0,1)]
        a=a0+(a1-a0)*u;w=wave(a,r,z) if wave else (r,z);return(sin(a)*w[0],-cos(a)*w[0],w[1])
    o=grid(P,nu,nv,m,closeu=full,**k);return o,P
cl=lambda x,a=0,b=1:max(a,min(b,x))

# ===== số đo lấy từ ảnh mẫu 3D: 1000 điểm ảnh = 1 đơn vị, gót giày ở y=2280, trục giữa x=680
X=lambda px:(px-680)/1000
Z=lambda py:(2280-py)/1000
# ================= chân
for s in (-1,1):
    x=-.022+s*.073
    ball(.078,'shoe',(x,-.045,.085),(.92,1.4,.82));ball(.079,'shoe',(x,-.045,.035),(.95,1.42,.46));ball(.0795,'ink',(x,-.045,.055),(.93,1.4,.05))
    tube([(x-.066,-.0,.15),(x-.045,-.07,.165),(x+.045,-.07,.165),(x+.066,0,.15)],[1]*4,'shoe',flat=(.011,.018))
    tube([(x+s*.066+cos(a)*.0,-.045+sin(a)*.018,.155+cos(a)*.024) for a in [i/10*2*pi for i in range(10)]],[.0055]*10,'gold',cyc=True)
    tube([(x,.0,.08),(x,.0,.2),(x,.0,.25)],[.058,.056,.06],'lace')
    surf([(.055,.225),(.072,.24),(.076,.26),(.066,.28),(.056,.285)],'lace',wave=lambda a,r,z:(r*(1+.05*sin(9*a)),z+.006*sin(5*a)),nu=54,nv=8)[0].location=(x,0,0)
    tube([(x,0,.3),(x,0,.4),(x,0,.56)],[.055,.062,.075],'skin')
def edge(P,rad,m='gold',cyc=False):return tube(P,[rad]*len(P),m,res=2,bev=4,cyc=cyc)
def bow(e,L,W,D,tl=.13,trim=.006,m='ribbon',knot=.03,tails=1,Lr=None):
    # nơ: hai quai dải ruy băng uốn vòng + hai đuôi, viền vàng ở mép
    for s in (-1,1):
        l=(Lr or L) if s>0 else L
        def Q(t,v,s=s,l=l):
            x=l*(1-cos(2*pi*t))/2;y=-D*sin(2*pi*t)*(.35+.65*x/l);w=W*(.32+.68*(x/l)**.7)
            return (s*x,y-.004,v*w+.012*sin(2*pi*t)*x/l*0)
        grid(lambda u,v:Q(u,v*2-1),36,6,m,par=e,thick=.004)
        if trim:
            for v in (-1,1):tube([Q(i/24,v) for i in range(25)],[trim]*25,'gold',e,res=2,bev=4)
        if tails:
            def T(u,v,s=s):
                w=(.018+.03*v)*min(1,tl/.115);c=(s*(.01+tl*.62*v),-.012-.03*sin(v*2.6),-.01-tl*v);n=(.0 if v<.98 else -.025*abs(2*u-1))
                return (c[0]+(u*2-1)*w,c[1],c[2]+n+s*(u*2-1)*w*.35)
            grid(T,8,10,m,par=e,thick=.005)
            if trim:
                for u in (0,1):tube([T(u,i/8) for i in range(9)],[trim*.85]*9,'gold',e,res=2,bev=4)
    ball(knot,m,(0,-.012,0),(1,.7,1.15),par=e)
for s in (-1,1):bow(empty((-.022+s*.073+s*.07,-.03,.245),(0,0,s*.7)),.045,.026,.014,.04,0,'velvet2',.013)
# ================= váy: xếp ly, viền vàng, ren trắng
def pl(n,h,z0,z1,sag=0):
    def f(a,r,z):q=cl((z1-z)/(z1-z0));c=cos(n*a);return (r*(1+h*q*(abs(c)**.55*(1 if c>0 else -1))),z-sag*cos(a)*q)
    return f
fl=pl(17,.045,.41,.6,.02);surf([(.15,.62),(.225,.54),(.275,.495),(.292,.435)],'lace',wave=fl,nu=204,nv=14,thick=.009)
fk=pl(10,.06,.48,.65,.02);SK=[(.118,.72),(.15,.65),(.215,.575),(.283,.482)];surf(SK,'velvet2',wave=fk,nu=200,nv=18,thick=.012)
def ringf(r,z,fn,rad,m='gold',n=150):
    P=[]
    for i in range(n):a=i/n*2*pi;q=fn(a,r,z);P.append((sin(a)*q[0],-cos(a)*q[0],q[1]))
    tube(P,[1]*n,m,flat=(rad*.5,rad),res=1,cyc=True)
ringf(.2735,.513,fk,.0125)
surf([(.118,.69),(.108,.74),(.118,.8),(.10,.88),(.05,.93)],'velvet',nu=48,nv=14)
grid(lambda u,v:((u-.5)*.075*(1-.25*v),-.118-.012*sin(pi*v),.74+.12*v),6,8,'lace');
for k in range(4):
    z=.75+.026*k
    for s in (-1,1):tube([(s*.036,-.127,z),(-s*.036,-.127,z+.03)],[.0055]*2,'velvet2')
# ================= áo choàng: hở rộng phía trước, thấy lớp lót có sao bốn cánh
def CP(u,v):
    g=.56+.90*v**2.6;a=g+(2*pi-2*g)*u;bk=(1-cos(a))/2
    r=.085+.10*v**.6*1.0+.29*v**1.35;r=.09+(.47-.09)*(.55*v+.45*v**1.8)+(.03+.06*(1-cos(a))/2)*sin(pi*v)
    zh=.455-.30*cl((bk-.45)/.55)**.8;z=.905+(zh-.905)*(.25*v**2+.75*v)
    f=.05*cos(9*a+.5)*v**2.2;r*=1+f;return (sin(a)*r,-cos(a)*r*(.98 if cos(a)>0 else 1.0),z)
cape=grid(CP,130,30,'lining',thick=.012,m2='velvet',offset=1)
edge([CP(i/140,1) for i in range(141)],.011)
for u in (0,1):edge([CP(u,i/16) for i in range(17)],.011)
def spark(r,p,rot):
    vs=[(0,-r*.09,0),(0,r*.09,0)];fs=[]
    for i in range(8):a=pi/2+i*pi/4;q=(r if i%4==0 else r*.72) if i%2==0 else r*.17;vs.append((cos(a)*q,0,sin(a)*q))
    for i in range(8):a=2+i;b=2+(i+1)%8;fs+=[(0,b,a),(1,a,b)]
    me=bpy.data.meshes.new('s');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('star',me);o.location=p;o.rotation_euler=rot;put(o,'gold',None,False)
for u,v,r in ((.105,.80,.036),(.06,.86,.012),(.14,.93,.02),(.17,.72,.014),(.2,.9,.03),(.26,.82,.018),(.33,.92,.03),(.42,.85,.02)):
    for U in (u,1-u):
        p=V(CP(U,v));n=V((-p.x,-p.y,.0)).normalized();p=p+n*.036;spark(r,p,(-.2,0,math.atan2(n.x,-n.y)))
# choàng vai + nơ cổ
def SC(u,v):
    g=.10+.42*v;a=g+(2*pi-2*g)*u;r=.065+.165*v**.85+.018*sin(pi*v);z=.94-.155*(.4*v+.6*v**1.7)+.012*cos(2*a)*v;f=1+.02*cos(7*a)*v
    return (sin(a)*r*f,-cos(a)*r*f*.95,z)
grid(SC,90,14,'lining',thick=.012,m2='velvet2',offset=1);edge([SC(i/100,1) for i in range(101)],.0105);
for u in (0,1):edge([SC(u,i/10) for i in range(11)],.0095)
surf([(.06,.925),(.082,.95),(.088,.965)],'velvet2',nu=40,nv=6,thick=.01);ringf(.09,.965,lambda a,r,z:(r,z),.007,n=60)
nb=empty((.006,-.165,.885),(-.35,0,0));bow(nb,.10,.036,.028,.115,.0055,'velvet2',.02);ball(.025,'gold',(0,-.03,0),(1,.45,1.15),par=nb);ball(.021,'gem',(0,-.036,0),(1,.6,1.15),par=nb)
# ================= tay
for s,wx,wz,hx,hz in ((-1,X(578),Z(1590),X(640),Z(1622)),(1,X(797),Z(1588),X(722),Z(1672))):
    tube([(s*.10,-.02,.84),(s*.125,-.10,.76),(wx,-.17,wz+.02)],[.045,.05,.055],'velvet2')
    d=V((hx-wx,-.07,hz-wz)).normalized();q=d.to_track_quat('Z','Y').to_euler()
    o=surf([(.03,-.062),(.064,-.045),(.074,-.005),(.06,.036),(.05,.046),(.068,.06),(.072,.07)],'lace',wave=lambda a,r,z:(r*(1+.045*sin(8*a)*(1 if z<.03 else 2)),z),nu=64,nv=24,thick=.006)[0];o.location=(wx,-.17,wz);o.rotation_euler=q
    ball(.058,'lace',V((wx,-.17,wz))+d*.028,(1,1,1))
    ball(.046,'skin',(hx,-.247,hz),(1.08,.86,.92))
    for i in range(4):ball(.0165,'skin',(hx-s*.018+ (0.004*i if s<0 else -.004*i),-.281+.003*i,hz+.026-i*.0185),(1.75,1,.98),(0,s*.25,0))
    ball(.0175,'skin',(hx-s*.014,-.268,hz+.044),(1.5,1,1),(0,s*.5,0))
# ================= chổi
B0,B1,B2=V((X(600),-.262,Z(1478))),V((X(742),-.30,Z(1785))),V((X(862),-.318,Z(2012)))
tube([B0,(B0+B1)/2,B1+(B2-B1)*.1],[.0165]*3,'wood');d=(B2-B1).normalized()
def bris(u,v):
    a=u*2*pi;sd=V((0,-1,0)).cross(d).normalized();t=v*1.0;g=abs(sin(5*a+1.2*sin(3*v)))**.6
    e=cl((v-.9)/.1);w=(.036+.078*v**1.25)*(1-.85*e*e);k=(.03+.03*v)*(1-.85*e*e)
    c=B1+d*(.03+.235*min(v,.93)/.93);return tuple(c+sd*cos(a)*w*(.93+.09*g)+V((0,-1,0))*sin(a)*k*(.84+.22*g)+d*(.010*sin(7*a)*v**4-.02*e))
grid(bris,90,26,'straw',closeu=True);
o=surf([(.02,-.035),(.043,-.028),(.05,.0),(.04,.032),(.034,.04)],'straw',wave=lambda a,r,z:(r*(1+.07*sin(8*a)),z),nu=60,nv=12)[0];o.location=B1;o.rotation_euler=(-d).to_track_quat('Z','Y').to_euler()
bb=empty(B1+d*.075+V((0,-.055,0)),(0,-.1,0));bow(bb,.07,.028,.02,.075,0,'velvet2',.018);star(.042,'gold',(0,-.036,0),(0,.1,0),bb)
# ================= đầu
HT=.115;H=empty((.003,0,1.15),(0,-HT,0));RX,RY,RZ,RB=.292,.262,.275,.228
def HL(px,py):x,z=X(px)-.003,Z(py)-1.15;return x*cos(HT)+z*sin(HT),-x*sin(HT)+z*cos(HT)   # điểm ảnh -> tọa độ trên đầu
def head(u,v):
    a=u*2*pi;t=v*pi;S,c=sin(t),cos(t)
    if c>=0:rr,z=S,RZ*c
    else:rr=max(S,1e-9)**.72;z=-RB*(-c)**.88;rr*=1-.10*(-c)**3
    return(sin(a)*rr*RX,-cos(a)*rr*RY,z)
HO=grid(head,72,48,'skin',closeu=True,par=H)
from mathutils.bvhtree import BVHTree
BV=BVHTree.FromPolygons([v.co.copy() for v in HO.data.vertices],[tuple(p.vertices) for p in HO.data.polygons])
def fc(x,z,o=0):
    q=BV.ray_cast(V((x,-1,z)),V((0,1,0)))[0]
    return (x,q.y-o,z) if q else (x,-o,z)
fm=bpy.data.materials.new('face');fm.use_nodes=True;nt=fm.node_tree;fb=nt.nodes['Principled BSDF'];ti=nt.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load('face.png');ti.extension='CLIP'
nt.links.new(ti.outputs['Color'],fb.inputs['Base Color']);nt.links.new(ti.outputs['Alpha'],fb.inputs['Alpha']);nt.links.new(ti.outputs['Color'],fb.inputs['Emission Color']);fb.inputs['Emission Strength'].default_value=.15;fb.inputs['Roughness'].default_value=.35;MATS['face']=fm
FX,FT,FBt=.275,.2,-.215
FO=grid(lambda u,v:fc(-FX+2*FX*u,FT+(FBt-FT)*v,.002),60,48,'face',par=H);uv=FO.data.uv_layers.new(name='uv')
for l in FO.data.loops:c=FO.data.vertices[l.vertex_index].co;uv.data[l.index].uv=((c.x+.34)/.68,1-(.25-c.z)/.52)

# tóc: mỗi lọn là một dải dẹt có rãnh sợi, màu chuyển từ gốc đậm sang ngọn nhạt (lưu ở màu đỉnh 'h')
hm=MATS['hair'];ha=hm.node_tree.nodes.new('ShaderNodeVertexColor');ha.layer_name='h';hm.node_tree.links.new(ha.outputs['Color'],hm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
RAMP=[srgb(h) for h in ('#43285f','#613d85','#7d53a6','#a87cd0')]
def ramp(t):t=cl(t)*2.999;k=int(t);f=t-k;return tuple(RAMP[k][c]*(1-f)+RAMP[k+1][c]*f for c in range(3))+(1,)
def lock(pts,rs,w=1.0,t=.5,c0=.1,c1=.8,c=(0,.04,None),per=6,groove=5,depth=.16):
    seg=8 if LOD else 28
    if LOD:per=2
    P=[V(p) for p in pts];L=len(P)-1;n=L*per;C=[];Rr=[]
    g=lambda l,i:l[max(0,min(L,i))]
    for i in range(n+1):
        x=min(i/per,L-1e-6);k=int(x);q=x-k
        f=lambda l:.5*(2*g(l,k)+(g(l,k+1)-g(l,k-1))*q+(2*g(l,k-1)-5*g(l,k)+4*g(l,k+1)-g(l,k+2))*q*q+(3*g(l,k)-g(l,k-1)-3*g(l,k+1)+g(l,k+2))*q**3)
        C.append(f(P));Rr.append(max(.0006,f(rs)))
    vs=[];cs=[];fs=[];O=None
    for i in range(n+1):
        T=(C[min(n,i+1)]-C[max(0,i-1)]).normalized();o=C[i]-V((c[0],c[1],C[i].z if c[2] is None else c[2]));o=(o-T*o.dot(T));o=o.normalized() if o.length>1e-4 else (O or V((0,-1,0)))
        if O:o=(O*.6+o*.4);o=(o-T*o.dot(T)).normalized()
        O=o;S=T.cross(o);u=i/n
        for j in range(seg):
            a=j/seg*2*pi;gr=.45*cos(4*a) if LOD else abs(sin(groove*a+.6*sin(u*5)))**.6-.55;k=1+depth*gr
            vs.append(C[i]+S*cos(a)*Rr[i]*w*(1+.3*depth*gr)+o*sin(a)*Rr[i]*t*k);cs.append(ramp(c0+(c1-c0)*u+(.10*gr if not LOD else 0)))
    for i in range(n):
        for j in range(seg):a=i*seg+j;b=i*seg+(j+1)%seg;fs.append((a,a+seg,b+seg,b))
    fs+=[tuple(range(seg)),tuple(range(n*seg+seg-1,n*seg-1,-1))]
    me=bpy.data.meshes.new('l');me.from_pydata([tuple(v) for v in vs],[],fs);at=me.color_attributes.new('h','FLOAT_COLOR','POINT')
    for k,cc in enumerate(cs):at.data[k].color=cc
    o=bpy.data.objects.new('lock',me);return put(o,'hair')
# lọn vẽ theo điểm ảnh mẫu: (px,py,d) với d là số = lùi/tiến so với mặt ('f' trong mái) hoặc y tuyệt đối
RT=Matrix.Rotation(-HT,3,'Y')
def wp(px,py,d,face):
    if face:x,z=HL(px,py);p=RT@V(fc(x,z,d))+V((.003,0,1.15));return tuple(p)
    return (X(px),d,Z(py))
def LK(pts,rs,face=False,w=1.05,t=.5,c0=.05,c1=.75,g=3,dp=.17,per=6,m=(0,)):
    for s in m:lock([wp(*p,face) for p in pts],[r/1000 for r in rs],w,t,c0,c1,c=(0,.02,None),groove=g,depth=dp,per=per)
ball(.315,'hair2',(0,.055,.035),(1.0,.93,.98),par=H,seg=48)
# mái: các mảng tóc to, bóng, ngọn nhọn hơi cong
F=lambda *a,**k:LK(*a,face=True,**k)
F([(500,850,.02),(430,930,.035),(400,1040,.04),(430,1130,.03),(497,1146,.012)],[40,58,54,34,1],t=.45)
F([(560,840,.03),(500,920,.048),(470,1020,.05),(478,1090,.036),(500,1140,.016)],[40,50,42,26,1],t=.45,c1=.6)
F([(620,830,.03),(575,920,.05),(560,1020,.052),(580,1095,.036),(630,1147,.014)],[44,54,50,32,1],t=.42,c0=.12)
F([(690,830,.03),(668,930,.056),(655,1030,.058),(662,1110,.040),(690,1162,.014)],[44,56,54,42,1],t=.42,c0=.18)
F([(740,850,.03),(735,940,.048),(735,1030,.050),(735,1090,.036),(722,1152,.014)],[40,50,42,28,1],t=.42,c0=.1)
F([(760,880,.03),(800,960,.045),(835,1030,.045),(858,1080,.032),(872,1118,.014)],[36,46,40,26,1],t=.42)
F([(800,880,.03),(870,970,.040),(915,1060,.036),(928,1130,.026),(905,1180,.014)],[40,58,54,34,1],t=.45)
# lọn hai má, ngọn cong vào mặt
LK([(400,980,-.17),(368,1090,-.215),(382,1190,-.25),(430,1255,-.272),(507,1279,-.285)],[42,56,56,36,1],c0=.2,c1=.7,t=.5)
LK([(385,1060,-.12),(365,1190,-.185),(395,1300,-.215),(455,1375,-.225),(543,1387,-.228)],[50,62,62,42,1],c0=.15,c1=.8,t=.55)
LK([(935,1010,-.17),(968,1100,-.215),(955,1180,-.25),(915,1235,-.272),(846,1254,-.285)],[42,54,54,34,1],c0=.2,c1=.7,t=.5)
LK([(960,1060,-.12),(985,1180,-.185),(960,1285,-.215),(905,1355,-.225),(824,1364,-.228)],[50,62,62,42,1],c0=.15,c1=.8,t=.55)
# sợi rủ mảnh hai bên
LK([(345,930,-.12),(285,1040,-.16),(246,1140,-.17),(252,1215,-.17),(310,1246,-.165)],[16,20,19,17,2],c0=.3,c1=.6,t=.75,g=1,dp=0)
LK([(1005,1040,-.12),(1045,1130,-.16),(1062,1220,-.17),(1048,1285,-.17),(1008,1312,-.165)],[16,20,19,17,2],c0=.3,c1=.6,t=.75,g=1,dp=0)
# vòng lọn + búp xoăn to
for f in (lambda p:p,lambda p:1330-p):
    A=lambda pts,rs,**k:LK([(f(a),b,d) for a,b,d in pts],rs,**k)
    A([(390,1200,-.02),(285,1275,-.12),(200,1320,-.16),(170,1400,-.17),(195,1475,-.17),(260,1500,-.16)],[34,38,34,30,26,6],c0=.4,c1=.8,t=.8,g=1,dp=0)
    A([(400,1140,.0),(345,1270,-.06),(290,1360,-.10),(280,1460,-.115),(325,1525,-.13),(372,1500,-.14),(378,1462,-.14)],[74,88,94,88,64,36,2],c0=.25,c1=.95,t=.75,g=2,dp=.12)
    A([(420,1180,.06),(330,1320,.02),(265,1430,-.02),(275,1525,-.05),(340,1582,-.075),(418,1578,-.09)],[84,94,92,72,44,2],c0=.05,c1=.75,t=.75,g=2,dp=.12)
    A([(430,1150,-.02),(400,1290,-.06),(385,1390,-.06),(400,1470,-.06),(440,1530,-.06)],[60,72,66,44,2],c0=.0,c1=.35,t=.6)
    A([(430,1120,.14),(350,1290,.15),(300,1430,.14),(320,1550,.12),(390,1610,.10)],[90,100,96,70,3],c0=.05,c1=.7,t=.7,g=2)
    A([(530,1120,.22),(480,1300,.25),(440,1450,.25),(460,1590,.24),(520,1660,.22)],[90,104,100,72,3],c0=.05,c1=.7,t=.6,g=2)
LK([(665,1100,.25),(660,1300,.29),(670,1470,.29),(655,1600,.28),(670,1690,.26)],[90,106,100,70,3],c0=.05,c1=.7,t=.6)
# ================= mũ
def BR(u,v):
    a=u*2*pi;R=.235+(.593-.235)*v;q=v**1.15
    dz=.115*cos(a)-.085*sin(a)-.062*sin(2*a)+.022*cos(3*a+.4)
    x=sin(a)*R-.013-.02*(1-v);y=-cos(a)*R*(.86 if cos(a)>0 else .92)+.01
    return (x,y,1.385-.09*q+dz*(.12+.88*q))
grid(lambda u,v:BR(u,v),130,18,'lining',closeu=True,thick=.016,m2='velvet',offset=1)
tube([BR(i/130,1.0) for i in range(130)],[1]*130,'gold',flat=(.011,.016),res=1,cyc=True)
CR=[(641,935),(640,800),(655,690),(685,590),(735,520),(810,500),(880,545),(950,605),(1020,645),(1066,660)]
cr=[.262,.25,.215,.172,.135,.108,.088,.066,.044,.02];CY=.02
tube([(X(a),CY,Z(b)) for a,b in CR],cr,'velvet',res=12,bev=22)
tube([(X(637),CY,Z(835)),(X(640),CY,Z(790)),(X(648),CY,Z(735)),(X(652),CY,Z(700))],[.259,.257,.238,.226],'ribbon',res=8,bev=22)
for px,py,r,ro in ((722,530,.058,.05),(588,588,.041,-.25),(488,655,.032,-.5),(1030,1700,.0,0)):
    if not r:continue
    # tìm mặt trước của mũ tại điểm đó
    k=min(range(len(CR)-1),key=lambda i:abs((CR[i][1]+CR[i+1][1])/2-py) if i<5 else 9e9);t=cl((CR[k][1]-py)/(CR[k][1]-CR[k+1][1]+1e-6));cx=CR[k][0]+(CR[k+1][0]-CR[k][0])*t;rr=cr[k]+(cr[k+1]-cr[k])*t
    dx=(px-cx)/1000;y=CY-math.sqrt(max(.0004,rr*rr-dx*dx))-(.022 if px>500 else .04);star(r,'gold',(X(px),y,Z(py)),(-.38,0,math.atan2(dx,-y+CY)*.9),d=.36).rotation_euler.rotate_axis('Y',ro*.4)
edge([(X(1066)+.012*cos(a),CY,Z(700)+.018*sin(a)) for a in [i/12*2*pi for i in range(12)]],.0045,cyc=True)
star(.06,'gold',(X(1070),CY,Z(778)),(0,-.05,.1),d=.36)
hb=empty((X(862),-.25,Z(778)),(-.22,.12,.22));bow(hb,.205,.076,.06,.165,.0085,'ribbon',.035,Lr=.165);star(.074,'gold',(0,-.06,0),(0,.05,0),hb,d=.36)
bpy.context.view_layer.update()
if len(sys.argv)<2 or sys.argv[1]=='export':bpy.ops.wm.save_as_mainfile(filepath='witch.blend')
dg=bpy.context.evaluated_depsgraph_get();print('tam giac',sum(len(o.evaluated_get(dg).to_mesh().loop_triangles) for o in OBJ))
# ================= chụp
def look(loc,tgt,lens=60):
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o
def light(loc,e,size,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(V((0,0,.93))-V(loc)).to_track_quat('-Z','Y').to_euler()
if len(sys.argv)>1 and sys.argv[1]!='export':
    q=sys.argv[1];views=sys.argv[2].split(',')
    light((-2.3,-3.2,3.6),150,1.4,(1,.95,.9));light((0,-4.5,1.2),16,3,(1,.94,.92));light((2.8,-2.4,1.6),26,2.5,(1,.92,1));light((1.6,3,2.4),42,1.8,(.9,.82,1))
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=srgb('#f1e9fb');w.node_tree.nodes['Background'].inputs[1].default_value=.42
    bpy.ops.mesh.primitive_plane_add(size=30);fl=bpy.context.object;fm=mat('floor','#e9ddf7',.9);fl.data.materials.append(fm);fl.is_shadow_catcher=True;sc.render.film_transparent=True
    sc.render.engine='CYCLES';sc.cycles.samples=24 if q=='draft' else 96;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;sc.view_settings.view_transform='Standard'
    n=520 if q=='draft' else 1000;sc.render.resolution_x=int(n*.8);sc.render.resolution_y=n;sc.render.threads_mode='FIXED';sc.render.threads=1 if q=='draft' else 4
    VW={'front':((-.013,-9,2.75),(-.013,0,.93),160),'q':((2.6,-4.4,1.6),(0,0,.93)),'side':((5.2,-.2,1.2),(0,0,.93)),'back':((-1.6,4.9,1.5),(0,0,.93)),'top':((0,-3.9,3.7),(0,0,.85)),'face':((-.013,-7,2.5),(-.013,0,1.1),260),'l':((-2.8,-4.3,1.4),(0,0,.93))}
    for v in views:look(*VW[v][:2],VW[v][2] if len(VW[v])>2 else 85);sc.render.filepath=f'/tmp/w_{v}.png';bpy.ops.render.render(write_still=True)

# ================= xuất cho game: gộp theo màu, giảm lưới, nén số nguyên
if len(sys.argv)>1 and sys.argv[1]=='export':
    import json,base64,array
    target=int(sys.argv[2]);SC=.82
    keep={'ink':.5,'iris':.4,'irisL':.4,'white':.4,'skin':.5}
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
    small=sum(len(g[2]) for (m,_),g in groups.items() if False)
    for (m,_),(vs,_k,fs,hc) in sorted(groups.items(),key=lambda x:x[0]):
        me=bpy.data.meshes.new('x');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('x',me);sc.collection.objects.link(o)
        w=me.vertices and bmesh.new();w.from_mesh(me);_[:1]=='~' or bmesh.ops.remove_doubles(w,verts=w.verts,dist=.0004);w.to_mesh(me);w.free()
        ratio={'lace':.38,'lining':.4,'velvet':.55,'velvet2':.42,'gold':.6,'hair':.65,'hair2':.6,'hairL':.7,'ink':.6,'ribbon':.65,'straw':.7,'iris':.6,'white':.7,'shoe':.7,'skin':.75}.get(m,1) if not _ else 1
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
            for x in (v.x,v.z,-v.y):p.append(max(-32767,min(32767,round(x*SC*16000))))
            for x in (nn.x,nn.z,-nn.y):q.append(round(x*127))
        ix=array.array('H',I) if len(P)<65536 else None
        res[m]=dict(c=MATS[m]['hex'],p=base64.b64encode(p.tobytes()).decode(),n=base64.b64encode(q.tobytes()).decode(),i=base64.b64encode(ix.tobytes()).decode())
        if hc:s8=lambda x:round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055));res[m]['k']=base64.b64encode(bytes(s8(cl(x)) for q in hc for x in q)).decode()
        print(m,len(P),len(I)//3)
    # tấm mặt: lưới + tọa độ ảnh, ảnh thu nhỏ còn 680x520
    from subprocess import run
    run(['python3','-c',"from PIL import Image;i=Image.open('face.png');i.resize((680,520),1).save('face.webp',quality=90,method=6)"],check=True)
    me=FO.data;p=array.array('h');q=array.array('b');uvs=[0]*(2*len(me.vertices));W=FO.matrix_world;Wn=W.to_3x3()
    for v in me.vertices:
        c=W@v.co;nn=(Wn@v.normal).normalized();nn=-nn if nn.y>0 else nn
        for x in (c.x,c.z,-c.y):p.append(round(x*SC*16000))
        for x in (nn.x,nn.z,-nn.y):q.append(round(x*127))
        uvs[2*v.index]=round(((v.co.x+.34)/.68)*32767);uvs[2*v.index+1]=round((1-(.25-v.co.z)/.52)*32767)
    me.calc_loop_triangles();I=[]
    for t in me.loop_triangles:
        a,b,c=t.vertices;I+=[a,b,c] if (Wn@t.normal).y<0 else [a,c,b]
    E6=lambda a:base64.b64encode(a.tobytes()).decode()
    res['face']=dict(c='#ffffff',p=E6(p),n=E6(q),i=E6(array.array('H',I)),u=E6(array.array('h',uvs)),img='data:image/webp;base64,'+base64.b64encode(open('face.webp','rb').read()).decode());print('face',len(I)//3)
    js='// Mô hình nhân vật xuất từ Blender. Đừng sửa tay: sửa blender/witch.py rồi chạy "python witch.py export 1" trong thư mục blender.\nconst NHANVAT={witch:'+json.dumps(res,separators=(',',':'))+'};\n'
    open('../public/nhanvat.js','w').write(js);print('tam giac',n,'KB',len(js)//1024)
