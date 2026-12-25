# Phần chung của các nhân vật dựng bằng Blender (pip install bpy): vật liệu, khối, ống mềm, sao. Trục: X ngang, -Y phía trước, Z cao.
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

