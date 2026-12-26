// Bàn cờ 3D của Cờ Tỷ Phú (Three.js, gói sẵn trong vendor/three.min.js).
// Chỉ lo phần vẽ: typhu.html đưa trạng thái vào qua update(), file này không biết gì về luật chơi.
// Thêm nhân vật mới: thêm một hàm trong CHAR, hoặc một mô hình trong nhanvat.js (trùng id với AVATARS trong avatars.js).
'use strict';
const BAN3D=(()=>{
if(typeof THREE==='undefined')return null;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,Y=V(0,1,0),ZERO=V(0,0,0);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,fm=n=>Math.round(n).toLocaleString('vi-VN');
const back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2,out=t=>1-(1-t)**3,io=t=>t<.5?2*t*t:1-(2-2*t)**2/2;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- bộ ghép khối: gom nhiều khối nhỏ thành 1–4 lưới để máy yếu vẫn vẽ nhanh ----------
const MAT={m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58}),gloss:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.22}),
 gold:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,emissive:'#6b4300',emissiveIntensity:.35}),lit:new THREE.MeshBasicMaterial({vertexColors:true})};
const col=new THREE.Color(),M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),E3=new THREE.Euler();
class Kit{
  constructor(){this.b={}}
  add(geo,color,p=[0,0,0],r=[0,0,0],s=[1,1,1],mat='m'){
    let g=geo.index?geo.toNonIndexed():geo.clone();if(typeof s==='number')s=[s,s,s];
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
    g.applyMatrix4(M4.compose(V(...p),Q4.setFromEuler(E3.set(...r)),V(...s)));
    const n=g.attributes.position.count,a=new Float32Array(n*3);col.set(color);for(let i=0;i<n;i++)col.toArray(a,i*3);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));(this.b[mat]??=[]).push(g);return this}
  box(w,h,d,c,x,y,z,o={}){return this.add(o.r?new THREE.RoundedBoxGeometry(w,h,d,o.r<.05?1:2,o.r):new THREE.BoxGeometry(w,h,d),c,[x,y,z],o.rot,o.s,o.mat)}
  ball(r,c,p,s,mat='gloss'){return this.add(new THREE.SphereGeometry(r,...r<.04?[8,6]:r<.1?[14,10]:[20,14]),c,p,[0,0,0],s,mat)}
  tube(r1,r2,h,c,p,rot,mat,seg=20){return this.add(new THREE.CylinderGeometry(r1,r2,h,seg),c,p,rot,undefined,mat)}
  geos(){return Object.entries(this.b).map(([k,l])=>[k,THREE.mergeGeometries(l)])}
}
const meshes=geos=>{const g=new THREE.Group();for(const [k,geo] of geos){const m=new THREE.Mesh(geo,MAT[k]);m.castShadow=k!=='lit';m.receiveShadow=true;g.add(m)}return g};
// gộp các lưới con cùng chất liệu thành một để giảm số lần vẽ; bỏ qua lưới có ảnh riêng (chữ, cờ)
const nameOf=new Map(Object.entries(MAT).map(([k,m])=>[m,k]));
function mergeInto(list,root){const by={};root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  for(const o of list){const k=nameOf.get(o.material),g=o.geometry.clone();for(const a of Object.keys(g.attributes))if(!['position','normal','color'].includes(a))g.deleteAttribute(a);g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));g.userData={cell:o.userData.cell};(by[k]??=[]).push(g)}
  // parts: đoạn đỉnh nào thuộc ô nào, để ô vẫn lún riêng được sau khi gộp
  return Object.entries(by).map(([k,l])=>{const m=THREE.mergeGeometries(l);let at=0;m.userData.parts=l.map(g=>{const n=g.attributes.position.count,q={cell:g.userData.cell,at,n};at+=n;return q});return[k,m]})}
const cache={},kit=(key,fn)=>meshes(cache[key]??=(()=>{const k=new Kit();fn(k);return k.geos()})());
// mái nhà / trán mái: khối lăng trụ tam giác, đỉnh chạy dọc trục x
function prism(w,h,d){const s=new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,h)]);const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(PI/2);return g}
const shade=(c,k)=>'#'+new THREE.Color(c).lerp(new THREE.Color(k<0?'#000':'#fff'),Math.abs(k)).getHexString();


// ---------- nhà, khách sạn, cờ, công ty ----------
const FH=.25;
const floorKit=(c,first)=>kit('floor'+c+first,k=>{k.box(.6,FH,.44,'#fff3da',0,FH/2,0,{r:.015}).box(.66,.03,.5,shade(c,.35),0,FH-.012,0,{r:.012});
  for(const z of [1,-1]){for(const x of first?[-.19,.19]:[-.19,0,.19]){k.box(.115,.125,.02,'#5b4632',x,.125,.221*z).box(.09,.1,.02,'#ffe9a0',x,.125,.226*z,{mat:'lit'})}
    if(first)k.box(.12,.18,.02,shade(c,-.45),0,.09,.224*z).box(.18,.02,.08,c,0,.195,.25*z).ball(.009,'#ffd34a',[.035,.09,.238*z]);
    k.box(.02,.125,.13,'#5b4632',.301*z,.125,0).box(.02,.1,.1,'#ffe9a0',.306*z,.125,0,{mat:'lit'})}});
const roofKit=c=>kit('roof'+c,k=>{k.add(prism(.74,.27,.6),c).add(prism(.62,.245,.46),'#fff3da',[0,-.003,0],[0,0,0],[1.02,1,1]).box(.76,.035,.05,shade(c,-.25),0,.265,0,{r:.012}).box(.08,.17,.08,'#b9683f',.2,.22,.09).box(.1,.025,.1,'#7c4022',.2,.31,.09)});
const hotelKit=c=>kit('hotel'+c,k=>{const h=1.5;
  k.box(.78,.2,.56,'#fff3da',0,.1,0,{r:.02}).box(.82,.035,.6,c,0,.21,0,{r:.015}).box(.56,h,.4,shade(c,.78),0,.22+h/2,0,{r:.02});
  for(const x of [-.29,.29])for(const z of [-.21,.21])k.box(.05,h+.04,.05,c,x,.22+h/2,z,{r:.012});
  for(let f=0;f<7;f++){const y=.34+f*.2;k.box(.6,.022,.44,shade(c,.3),0,y+.1,0);
    for(const z of [1,-1]){for(const x of [-.17,0,.17])k.box(.1,.12,.02,(f*7+x*100+z)%5<1?'#7fb2e6':'#ffe9a0',x,y,.2*z,{mat:'lit'});for(const u of [-.1,.1])k.box(.02,.12,.09,(f+u*10)%3<1?'#7fb2e6':'#ffe9a0',.28*z,y,u,{mat:'lit'})}}
  k.box(.66,.06,.5,c,0,1.75,0,{r:.02}).box(.4,.16,.3,shade(c,.7),0,1.85,0,{r:.015}).box(.46,.04,.36,c,0,1.94,0,{r:.015}).tube(.008,.014,.34,'#d8dcec',[0,2.12,0]).ball(.03,'#ff4040',[0,2.3,0],[1,1,1],'lit');
  for(const z of [1,-1]){k.box(.22,.15,.02,'#3a2a55',0,.08,.282*z).box(.18,.12,.02,'#ffe9a0',0,.075,.287*z,{mat:'lit'}).box(.34,.025,.14,'#ffd34a',0,.18,.33*z,{mat:'gold'});for(const x of [-.14,.14])k.tube(.012,.012,.17,'#ffd34a',[x,.085,.38*z],[0,0,0],'gold',10);
    for(const x of [-.3,.3])k.ball(.055,'#3fae5e',[x,.05,.31*z],[1,1.2,1],'m')}});
const poleKit=()=>kit('pole',k=>k.tube(.02,.024,.86,'#f3f4ff',[0,.43,0],undefined,'gloss',10).ball(.04,'#ffd34a',[0,.88,0]).tube(.09,.11,.04,'#cfd4e8',[0,.02,0],undefined,'gloss'));
const canvasTex=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return[c.getContext('2d'),t]};
// lấy bản ảnh nét hơn một bậc khi thu nhỏ, để chữ trên ô không bị nhòe
const sharp=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D( map, vMapUv, -0.9 );')};m.customProgramCacheKey=()=>'net';return m};
const flagTex={};
function flagMesh(color,ch){const key=color+ch;if(!flagTex[key]){const [x,t]=canvasTex(96,64);x.fillStyle=color;x.fillRect(0,0,96,64);x.fillStyle='rgba(255,255,255,.94)';x.beginPath();x.arc(48,32,18,0,7);x.fill();x.fillStyle=color;x.font='800 28px "Baloo 2",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,48,35);flagTex[key]=t}
  const g=new THREE.PlaneGeometry(.5,.32,10,3);g.translate(.25,0,0);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:flagTex[key],side:THREE.DoubleSide,roughness:.7}));m.position.set(.02,.69,0);m.userData.x=[...g.attributes.position.array];return m}
// biển chữ; set(t) để đổi chữ
function sign(t,w,h,bg,fg,fs){const [x,tx]=canvasTex(512,Math.round(512*h/w)),H=x.canvas.height,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tx,roughness:.6}));let cur=t;
  m.set=(s=cur)=>{cur=s;x.fillStyle=bg;x.fillRect(0,0,512,H);x.fillStyle=fg;let f=fs;x.font=`800 ${f}px "Baloo 2",sans-serif`;const tw=x.measureText(s).width;if(tw>480){f*=480/tw;x.font=`800 ${f}px "Baloo 2",sans-serif`}x.textAlign='center';x.textBaseline='middle';x.fillText(s,256,H*.54);tx.needsUpdate=true};m.set();return m}
const CO_COL={grab:'#00a84a',vin:'#d9480f',tma:'#1f5fa8',f88:'#16924d'};

// biển F88: chữ trong vòng tròn trắng; board = biển lớn trên mái có thêm câu quảng cáo và dải vàng
function f88Sign(w,h,board,turns){const [x,tx]=canvasTex(1024,Math.round(1024*h/w)),H=x.canvas.height,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tx,roughness:.5}));
  const F=(t,px,X,Y,al,c='#fff')=>{x.font=`800 ${px}px "Baloo 2",sans-serif`;x.fillStyle=c;x.textAlign=al;x.textBaseline='middle';x.fillText(t,X,Y);return x.measureText(t).width},logo=(X,Y,r)=>{x.fillStyle='#fff';x.beginPath();x.arc(X,Y,r,0,7);x.fill();F('F',r*1.75,X,Y+r*.14,'center','#16924d');F('88',r*2.05,X+r*1.12,Y+r*.16,'left')};
  m.set=()=>{x.fillStyle='#16924d';x.fillRect(0,0,1024,H);if(board){const b=H*.7;x.fillStyle='#f7b718';x.fillRect(0,b,1024,H-b);F('CẦN TIỀN GỌI LIỀN',H*.3,40,b*.56,'left');logo(775,b*.5,b*.37);F('QUA XUẤT PHÁT TRONG '+turns+' LƯỢT',H*.2,512,b+(H-b)*.56,'center','#1c5a36')}else for(const X of [170,680])logo(X,H/2,H*.4);tx.needsUpdate=true};m.set();return m}
// xe máy màu g, đầu xe hướng +x; box: thùng giao hàng của Grab
const bikeOf=(g,box)=>k=>{for(const x of [-.17,.18])k.add(new THREE.TorusGeometry(.06,.022,8,20),'#15182b',[x,.08,0]).tube(.036,.036,.03,'#dfe3f2',[x,.08,0],[PI/2,0,0],'m',12);
  k.box(.25,.12,.12,g,-.1,.18,0,{r:.04,mat:'gloss'}).box(.2,.035,.11,g,.04,.105,0,{r:.015,mat:'gloss'}).box(.045,.23,.14,g,.125,.2,0,{r:.02,mat:'gloss',rot:[0,0,.22]}).box(.13,.025,.07,g,.185,.165,0,{r:.01,mat:'gloss'})
   .box(.22,.04,.11,'#20243a',-.075,.255,0,{r:.018}).tube(.013,.013,.2,'#dfe3f2',[.14,.2,0],[0,0,.35],'gold',8).box(.07,.06,.09,g,.095,.335,0,{r:.02,mat:'gloss'}).tube(.012,.012,.25,'#20243a',[.085,.355,0],[PI/2,0,0],'m',8)
   .ball(.03,'#fff6c8',[.132,.335,0],[.6,1,1],'lit').box(.02,.03,.07,'#ff4040',-.226,.2,0,{mat:'lit'}).tube(.018,.022,.15,'#8a90a6',[-.13,.085,.06],[0,0,PI/2],'gold',10);
  if(box)k.box(.15,.14,.16,g,-.2,.35,0,{r:.018}).box(.156,.03,.166,'#ffffff',-.2,.36,0)};

// ---------- đồ trang trí trên ô ----------
const P={
 dock:k=>{for(const z of [-.11,.11])k.box(.94,.025,.025,'#7f879c',0,.03,z,{mat:'gold'});for(let i=-4;i<=4;i++)k.box(.05,.02,.32,'#6b4426',i*.105,.012,0);
    k.box(.3,.07,.2,'#2b2f45',-.24,.1,0).tube(.085,.085,.26,'#d8374a',[-.29,.21,0],[0,0,PI/2],'gloss').box(.13,.24,.22,'#d8374a',-.12,.24,0,{r:.015}).box(.17,.03,.26,'#2b2f45',-.12,.37,0,{r:.01}).tube(.03,.022,.1,'#2b2f45',[-.35,.33,0]).ball(.035,'#ffe9a0',[-.42,.21,0],[1,1,1],'lit').box(.08,.08,.02,'#bfe3ff',-.12,.28,.112,{mat:'lit'}).box(.08,.08,.02,'#bfe3ff',-.12,.28,-.112,{mat:'lit'});
    k.box(.42,.24,.22,'#2f8f6a',.22,.23,0,{r:.02}).box(.45,.03,.25,'#f4e7c4',.22,.36,0,{r:.012});for(const z of [1,-1])for(const x of [.09,.22,.35])k.box(.075,.085,.02,'#ffe9a0',x,.27,.112*z,{mat:'lit'});
    for(const x of [-.34,-.2,.09,.35])for(const z of [-.11,.11])k.tube(.05,.05,.03,'#20243a',[x,.08,z],[PI/2,0,0],'m',14)},
 chance:k=>k.box(.3,.26,.3,'#ffd34a',0,.13,0,{r:.02,mat:'gloss'}).box(.33,.07,.33,'#ffe07a',0,.27,0,{r:.02,mat:'gloss'}).box(.07,.32,.34,'#d8374a',0,.155,0).box(.34,.32,.07,'#d8374a',0,.155,0).add(new THREE.TorusGeometry(.065,.024,8,18),'#d8374a',[-.06,.36,0],[0,0,.5]).add(new THREE.TorusGeometry(.065,.024,8,18),'#d8374a',[.06,.36,0],[0,0,-.5]),
 chest:k=>{k.box(.44,.29,.05,'#fff6e0',0,.2,0,{r:.015});for(const z of [1,-1])k.add(new THREE.ConeGeometry(.22,.17,3),'#f1d9a4',[0,.275,.022*z],[PI,0,0],[1.1,1,.08]).tube(.045,.045,.02,'#d8374a',[0,.2,.036*z],[PI/2,0,0],'gloss')},
 start:k=>{for(const x of [-.5,.5])k.box(.12,.95,.12,'#d8374a',x,.475,0,{r:.02}).ball(.085,'#ffd34a',[x,.99,0],[1,1,1],'gold').box(.2,.06,.2,'#8c2230',x,.03,0,{r:.02});for(let i=0;i<8;i++)for(let j=0;j<2;j++)k.box(.1125,.12,.05,(i+j)%2?'#15182b':'#ffffff',-.394+i*.1125,.72+j*.12,0)},
 jail:k=>{k.box(.8,.07,.8,'#7c859f',0,.035,0,{r:.02}).box(.8,.08,.8,'#7c859f',0,.68,0,{r:.02}).box(.5,.09,.5,'#5d667f',0,.76,0,{r:.02});for(let i=0;i<6;i++){const u=-.33+i*.132;for(const v of [-.35,.35])k.tube(.022,.022,.6,'#c3cadd',[u,.36,v],undefined,'gold',10).tube(.022,.022,.6,'#c3cadd',[v,.36,u],undefined,'gold',10)}k.box(.13,.12,.05,'#ffd34a',.39,.34,0,{mat:'gold',rot:[0,PI/2,0],r:.01})},
 park:k=>{k.tube(.025,.025,.85,'#cfd4e8',[-.42,.42,-.2]).box(.36,.36,.05,'#2f6fe0',-.42,.86,-.2,{r:.03});for(const z of [1,-1])k.box(.045,.22,.01,'#fff',-.42-.05*z,.86,-.2+.028*z).box(.12,.04,.01,'#fff',-.42,.95,-.2+.028*z).box(.12,.04,.01,'#fff',-.42,.86,-.2+.028*z).box(.04,.12,.01,'#fff',-.42+.055*z,.905,-.2+.028*z);
  k.box(.62,.15,.32,'#f0a02c',.12,.14,0,{r:.05,mat:'gloss'}).box(.34,.14,.28,'#f0a02c',.09,.27,0,{r:.05,mat:'gloss'}).box(.3,.09,.29,'#1f2a4d',.09,.275,0,{r:.02,mat:'gloss'}).box(.35,.09,.22,'#1f2a4d',.09,.275,0,{r:.02,mat:'gloss'});for(const x of [-.08,.32])for(const z of [-.15,.15])k.tube(.07,.07,.05,'#15182b',[x,.08,z],[PI/2,0,0]).tube(.035,.035,.056,'#dfe3f2',[x,.08,z],[PI/2,0,0]);for(const z of [-.1,.1])k.ball(.03,'#fff6c8',[.43,.16,z],[.5,1,1],'lit')},
 // xe cảnh sát, đầu xe hướng +x (đèn chớp và chữ gắn riêng trong policeCar)
 police:k=>{const w='#f6f8fc',b='#1f4fb8',d='#1b2136';k.box(.84,.13,.4,w,0,.155,0,{r:.045,mat:'gloss'}).box(.845,.05,.405,b,0,.135,0,{r:.02,mat:'gloss'}).box(.44,.15,.35,w,-.05,.285,0,{r:.05,mat:'gloss'}).box(.455,.095,.3,d,-.05,.285,0,{r:.03,mat:'gloss'}).box(.36,.095,.356,d,-.05,.285,0,{r:.03,mat:'gloss'}).box(.03,.1,.36,w,-.05,.285,0)
   .box(.05,.07,.34,'#3a4056',.425,.11,0,{r:.015}).box(.05,.07,.34,'#3a4056',-.425,.11,0,{r:.015}).box(.02,.05,.16,d,.425,.165,0).box(.09,.02,.3,d,-.05,.368,0,{r:.008});
  for(const x of [-.26,.26])for(const z of [-.185,.185])k.tube(.085,.085,.06,'#15182b',[x,.085,z],[PI/2,0,0]).tube(.045,.045,.066,'#dfe3f2',[x,.085,z],[PI/2,0,0]);
  for(const z of [-.135,.135])k.ball(.032,'#fff6c8',[.415,.175,z],[.5,1,1.2],'lit').box(.015,.04,.07,'#ff4040',-.42,.175,z,{mat:'lit'})},
 taxlux:k=>k.add(new THREE.CylinderGeometry(.2,.13,.09,8),'#a7e6ff',[0,.33,0],undefined,undefined,'gloss').add(new THREE.ConeGeometry(.2,.26,8),'#6fd0f7',[0,.155,0],[PI,0,0],undefined,'gloss'),
 tax:k=>{for(const [x,z,n] of [[-.2,0,4],[0,.05,7],[.2,-.02,5]])for(let i=0;i<n;i++)k.tube(.1,.1,.036,i%2?'#ffd34a':'#f0b92e',[x+(i%3-1)*.006,.02+i*.04,z],undefined,'gold',24)},
 // máy gacha: bóng nhựa đủ màu trong bầu kính
 gacha:k=>{k.box(.46,.42,.4,'#d8374a',0,.21,0,{r:.04,mat:'gloss'}).box(.52,.05,.46,'#ffd34a',0,.44,0,{r:.02,mat:'gold'}).box(.5,.05,.44,'#8c2230',0,.025,0,{r:.02}).tube(.2,.23,.05,'#d8374a',[0,.98,0],undefined,'gloss').ball(.05,'#ffd34a',[0,1.03,0],undefined,'gold');
  const cs=['#ff5a6e','#ffd34a','#4fa9ff','#5fd39a','#c78bff','#ff9d42'];for(let i=0;i<34;i++){const a=i*2.4,r=.17*Math.sqrt((i%9+.5)/9),y=.53+Math.floor(i/9)*.1;k.ball(.058,cs[i%6],[Math.cos(a)*r,y,Math.sin(a)*r])}
  for(const z of [1,-1])k.tube(.06,.06,.03,'#ffd34a',[0,.28,.205*z],[PI/2,0,0],'gold').box(.16,.1,.03,'#3a1220',0,.12,.2*z,{r:.01}).box(.1,.02,.03,'#fff6e0',0,.28,.225*z)},
 bike:bikeOf('#00a84a',true),motoW:bikeOf('#f4f5f7'),motoB:bikeOf('#2456b8'),motoR:bikeOf('#c62f3a'),
 // F88: cửa hàng góc phố bo tròn một đầu, tầng trệt vàng xanh, lầu trắng, biển quảng cáo lớn trên mái
 f88:k=>{const g='#16924d',y='#f7b718',w='#f4f5f3',d='#39414d',slab=(r,x0,x1,y0,h,c,m)=>{k.box(x1-x0,h,r*2,c,(x0+x1)/2,y0+h/2,0,{mat:m,r:.006}).tube(r,r,h,c,[x0,y0+h/2,0],undefined,m,28)};
  k.box(.95,.04,.54,'#c9c4ba',0,.02,0,{r:.012});
  slab(.165,-.25,.43,.04,.24,'#ffc83a');slab(.182,-.25,.445,.275,.03,y,'gloss');slab(.178,-.25,.44,.3,.1,g,'gloss');slab(.182,-.25,.445,.395,.03,y,'gloss');slab(.155,-.25,.42,.42,.24,w);slab(.17,-.25,.435,.65,.025,'#dfe1de');
  for(const z of [1,-1]){const X=x=>z>0?x:.18-x,q=(W,H,c,x,Y,o=.168,m)=>k.box(W,H,.012,c,X(x),Y,o*z,{mat:m});   // mặt sau là mặt trước lật qua giữa tường thẳng
   q(.15,.17,'#dff0f7',-.03,.13,.168,'lit');q(.012,.17,w,-.03,.13,.172);q(.075,.17,g,-.165,.14);q(.055,.05,'#ffffff',-.165,.18,.172);q(.055,.03,y,-.165,.1,.172);
   q(.17,.17,g,.16,.14);q(.17,.035,y,.16,.07,.172);q(.045,.09,'#ffffff',.115,.135,.172);k.ball(.017,'#e9b48e',[X(.115),.195,.174*z],[1,1.1,.4],'m');q(.08,.014,'#ffffff',.185,.185,.172);q(.06,.012,'#ffe07a',.185,.155,.172);q(.06,.012,'#ffe07a',.185,.13,.172);
   q(.12,.2,'#8b919c',.345,.14);for(let i=0;i<5;i++)q(.004,.2,d,.3+i*.0225,.14,.172);
   k.box(.66,.035,.05,y,.09,.262,.19*z,{rot:[.5*z,0,0],r:.006}).box(.12,.036,.051,g,X(-.18),.262,.19*z,{rot:[.5*z,0,0],r:.006});
   for(let i=0;i<6;i++){const x=-.2+i*.1;q(.07,.15,'#ffffff',x,.54,.156);for(let j=0;j<5;j++)q(.06,.008,'#a9b0b8',x,.485+j*.027,.16)}
   for(let i=0;i<5;i++)k.box(.004,.004,.05,d,X(-.24+i*.15),.445,.2*z)}
  // khung biển lớn trên mái và cây trước cửa
  for(const x of [-.3,0,.3])k.box(.014,.12,.014,d,x,.72,0);k.box(.86,.225,.1,g,.02,.85,0,{r:.012,mat:'gloss'}).box(.862,.075,.102,y,.02,.775,0,{r:.01,mat:'gloss'});
  k.box(.1,.04,.09,'#cfcac0',.37,.06,.205,{r:.01}).tube(.012,.017,.2,'#6b4a2e',[.37,.16,.205],undefined,'m',8);for(const [x,Y,z,r] of [[.37,.3,.205,.062],[.32,.265,.21,.045],[.42,.27,.2,.045],[.37,.24,.235,.042]])k.ball(r,Y>.28?'#4d9a4a':'#3b8440',[x,Y,z],[1,.85,.85],'m')},
 // tòa TMA: hai tháp xám hai bên, khối trắng thấp hơn ở giữa, hàng cây phía trước
 tma:k=>{const w='#f3f5f9',g='#a3b0c4',d='#5b6b85',b='#a9cdea';k.box(.94,.04,.52,'#8fbf74',0,.02,0,{r:.012});
  for(const x of [-.325,.325]){k.box(.23,.84,.36,g,x,.46,0,{r:.012}).box(.29,.05,.42,w,x,.905,0,{r:.012}).box(.15,.05,.24,g,x,.95,0,{r:.01});
   for(const z of [1,-1]){k.box(.11,.78,.02,w,x,.47,.181*z);for(let f=0;f<7;f++)k.box(.09,.042,.02,f%3?b:'#ffe9a0',x,.16+f*.105,.187*z,{mat:'lit'})}
   for(const u of [1,-1]){k.box(.02,.78,.12,w,x+.116*u,.47,0);for(let f=0;f<7;f++)k.box(.02,.042,.1,b,x+.122*u,.16+f*.105,0,{mat:'lit'})}}
  k.box(.44,.74,.26,w,0,.41,0).box(.3,.07,.24,w,0,.8,0,{r:.008});
  for(const z of [1,-1]){k.box(.17,.5,.02,d,0,.33,.129*z);for(let f=0;f<6;f++){const y=.13+f*.085;k.box(.15,.055,.02,b,0,y,.134*z,{mat:'lit'});for(const x of [-.15,.15])k.box(.06,.04,.02,f%4===1?'#ffe9a0':b,x,y,.127*z,{mat:'lit'})}
   for(const [x,r,c] of [[-.4,.062,'#2f7d3a'],[-.27,.055,'#3f9a48'],[-.15,.06,'#2f7d3a'],[.02,.05,'#3f9a48'],[.15,.052,'#d8443a'],[.28,.062,'#2f7d3a'],[.4,.055,'#3f9a48']])k.ball(r,c,[x*z,.04+r*.85,.222*z],[1.15,1,.8],'m')}},
 // VIN: công trình đang xây, khung bê tông, giàn giáo vàng, lưới che xanh
 vin:k=>{const c='#b9b4aa',y='#e0a21a';k.box(.94,.04,.52,'#a9825a',0,.02,0,{r:.012});
  for(let f=0;f<5;f++)k.box(.66,.025,.36,c,-.08,.05+f*.125,0);
  for(const x of [-.38,-.18,.02,.22])for(const z of [-.15,0,.15])k.box(.035,.5,.035,'#9c978d',x,.3,z);
  for(const x of [-.38,-.28,-.18,-.08,.02,.12,.22])for(const z of [-.12,.12])k.box(.008,.1,.008,'#7d5a3a',x,.61,z);
  for(const z of [-.205,.205]){for(let i=0;i<8;i++)k.box(.012,.6,.012,y,-.43+i*.1,.34,z);for(let f=0;f<5;f++)k.box(.72,.01,.012,y,-.08,.11+f*.125,z)}
  for(const x of [-.43,.27]){for(let i=1;i<4;i++)k.box(.012,.6,.012,y,x,.34,-.205+i*.1025);for(let f=0;f<5;f++)k.box(.012,.01,.41,y,x,.11+f*.125,0)}
  for(const z of [-.196,.196])k.box(.34,.24,.006,'#3f9a6a',.09*Math.sign(z)-.08,.19,z);
  k.box(.1,.09,.14,'#f3f5f9',.4,.085,.13,{r:.01}).box(.05,.04,.01,'#a9cdea',.4,.095,.202,{mat:'lit'});for(let i=0;i<3;i++)k.box(.13,.018,.05,'#c98f4a',.39,.05+i*.02,-.02)},
 // cần cẩu tháp, tay cần hướng +x
 crane:k=>{const y='#f5b400',t=.011,H=.98,w=.028,L=(a,b,z,m=t)=>k.box(Math.hypot(b[0]-a[0],b[1]-a[1]),m,m,y,(a[0]+b[0])/2,(a[1]+b[1])/2,z,{rot:[0,0,Math.atan2(b[1]-a[1],b[0]-a[0])]});
  for(const x of [-w,w])for(const z of [-w,w])k.box(t,H,t,y,x,H/2,z);
  for(let i=0;i<12;i++){const a=i*H/12,b=a+H/12,s=i%2?1:-1;for(const z of [-w,w])L([-w*s,a],[w*s,b],z,.007);for(const x of [-w,w])k.box(.007,.007,Math.hypot(2*w,b-a),y,x,(a+b)/2,0,{rot:[-Math.atan2(b-a,2*w)*s,0,0]})}
  k.box(.09,.03,.09,'#3a4056',0,H+.005,0).box(.07,.07,.055,'#f3f5f9',.05,H-.045,.055,{r:.01}).box(.03,.035,.01,'#a9cdea',.06,H-.035,.085,{mat:'lit'});
  for(const z of [-.022,.022]){k.box(.92,t,t,y,.19,H+.03,z);L([-.02,H+.02],[0,H+.2],z*.6);L([.02,H+.02],[0,H+.2],z*.6)}k.box(.6,t,t,y,.34,H+.08,0);
  for(let i=0;i<10;i++){const x=.04+i*.06;L([x,H+.03],[x+.03,H+.08],0,.007);L([x+.03,H+.08],[x+.06,H+.03],0,.007)}
  L([0,H+.2],[.45,H+.08],0,.006);L([0,H+.2],[-.25,H+.03],0,.006);k.box(.09,.09,.07,'#3a4056',-.23,H,0,{r:.01}).ball(.014,'#ff4040',[0,H+.21,0],undefined,'lit').box(.005,.3,.005,'#20243a',.42,H-.12,0).box(.035,.03,.03,'#d8374a',.42,H-.28,0,{r:.006})},
 broker:k=>k.box(.3,.2,.12,'#8a5a2a',0,.1,0,{r:.02}).box(.1,.05,.04,'#5a3718',0,.22,0),
};
// trụ sở công ty: tòa nhà kính có biển tên
const coKit=c=>kit('co'+c,k=>{k.box(.86,.06,.5,'#dfe4f0',0,.03,0,{r:.015}).box(.72,.5,.38,shade(c,.12),0,.3,0,{r:.02}).box(.34,.86,.34,shade(c,.75),-.17,.48,0,{r:.02}).box(.38,.04,.38,c,-.17,.92,0,{r:.012});
  for(const z of [1,-1]){for(let f=0;f<4;f++)k.box(.27,.1,.02,'#bfe3ff',-.17,.22+f*.18,.172*z,{mat:'lit'});for(const y of [.2,.4])k.box(.26,.1,.02,'#ffe9a0',.18,y,.192*z,{mat:'lit'});for(let f=0;f<4;f++)k.box(.02,.1,.2,'#bfe3ff',-.342,.22+f*.18,0,{mat:'lit'})}
  k.tube(.006,.01,.22,'#d8dcec',[-.17,1.04,0]).ball(.022,'#ff4040',[-.17,1.15,0],undefined,'lit')});

// ---------- nhân vật ----------
const eggR=y=>.42*(y<.42?Math.max(0,1-((.42-y)/.42)**2.8)**.42:Math.sqrt(Math.max(0,1-((y-.42)/.68)**2)));
const eggGeo=new THREE.LatheGeometry(Array.from({length:34},(_,i)=>{const y=1.1*(1-Math.cos(i/33*PI))/2;return new THREE.Vector2(Math.max(.0001,eggR(y)),y)}),40);
// điểm trên mặt trước của thân, lệch sang ngang x và ở độ cao y
const face=(x,y,o=0)=>{const r=eggR(y)+o;return[x,y,Math.sqrt(Math.max(0,r*r-x*x))]};
const CHAR={
 shiba(k,c){const w='#fff0d6',b='#1b1524';k.add(eggGeo,c,[0,.05,0],undefined,undefined,'gloss').ball(.3,w,[0,.47,.17],[1.02,.8,.94]).ball(.24,w,[0,.24,.21],[1,.8,.95]);
  for(const s of [-1,1]){k.add(new THREE.ConeGeometry(.15,.34,20),c,[s*.23,1.14,0],[0,0,-s*.28],[1,1,.55],'gloss').add(new THREE.ConeGeometry(.095,.23,16),w,[s*.225,1.115,.045],[0.05,0,-s*.28],[1,1,.5],'gloss').ball(.056,b,face(s*.145,.78,-.01),[1,1.18,.7]).ball(.02,'#fff',face(s*.145+.02,.805,.034),[1,1,.6],'lit').ball(.03,w,face(s*.14,.91,-.008),[1.2,.6,.5]).ball(.12,shade(c,-.35),[s*.17,.05,.08],[1,.55,1.35])}
  k.ball(.055,b,[0,.6,.445],[1.2,.8,.8]).add(new THREE.TorusGeometry(.045,.012,8,14,PI),b,[-.043,.53,.438],[0,0,PI]).add(new THREE.TorusGeometry(.045,.012,8,14,PI),b,[.043,.53,.438],[0,0,PI]).add(new THREE.TorusGeometry(.11,.06,12,24,PI*1.5),c,[0,.42,-.45],[0,PI/2,0],undefined,'gloss')},
 panda(k,c){const b='#1d1b26',w='#fbf9f4';k.add(eggGeo,w,[0,.05,0],undefined,undefined,'gloss');
  for(const s of [-1,1])k.ball(.14,b,[s*.29,1.02,0],[1,1,.6]).ball(.105,b,face(s*.155,.77,-.045),[.85,1.15,.75]).ball(.046,'#fff',face(s*.145,.785,.03),[1,1,.6]).ball(.026,'#120f1a',face(s*.14,.785,.055),[1,1,.6]).ball(.011,'#fff',face(s*.14+.01,.797,.07),undefined,'lit').ball(.15,b,[s*.36,.44,.08],[.62,1.25,.8]).ball(.13,b,[s*.18,.05,.09],[1,.6,1.35]);
  k.ball(.045,b,face(0,.655,.005),[1.35,.85,.8]).add(new THREE.TorusGeometry(.04,.011,8,14,PI),b,face(0,.575,.012)).add(new THREE.CylinderGeometry(.436,.436,.095,40,1),c,[0,.4,0],undefined,undefined,'gloss').ball(.06,c,face(.12,.4,.02),[1,.9,.7]).box(.075,.25,.025,c,.17,.27,.44,{rot:[-.08,0,.25],mat:'gloss',r:.01}).box(.07,.2,.025,shade(c,-.15),.08,.28,.45,{rot:[-.08,0,-.15],mat:'gloss',r:.01}).ball(.07,b,[0,.28,-.42])},
 rabbit(k,c){const w='#fff4ee',b='#1b1524';k.add(eggGeo,c,[0,.05,0],undefined,undefined,'gloss').ball(.27,w,[0,.52,.2],[1,.72,.9]).ball(.24,w,[0,.24,.21],[1,.8,.95]);
  for(const s of [-1,1]){k.ball(.1,c,[s*.17,1.35,-.02],[1,3.1,.6]).ball(.062,'#ffc9d8',[s*.17,1.35,.028],[1,3.5,.45]).ball(.078,b,face(s*.16,.77,-.02),[1,1.15,.7]).ball(.027,'#fff',face(s*.16+.024,.81,.036),[1,1,.6],'lit').ball(.013,'#fff',face(s*.16-.02,.745,.04),undefined,'lit').ball(.05,'#ff9db8',face(s*.27,.62,-.012),[1,.6,.5]).ball(.12,shade(c,-.18),[s*.17,.05,.08],[1,.55,1.35]);
   for(const u of [-.04,.02])k.add(new THREE.CylinderGeometry(.006,.006,.2,6),b,[s*.27,.6+u,.36],[0,s*.5,PI/2+s*u*4])}
  k.ball(.036,'#ff7e9d',[0,.63,.43],[1.25,.85,.8]).box(.045,.06,.02,'#fff',-.024,.525,.435,{r:.006}).box(.045,.06,.02,'#fff',.024,.525,.435,{r:.006}).ball(.1,'#fff',[0,.25,-.42],undefined,'m')},
 duck(k,c){const w='#fffdf6',b='#1b1524',o='#f59a23';k.add(eggGeo,w,[0,.05,0],undefined,undefined,'gloss');
  for(const s of [-1,1])k.ball(.078,b,face(s*.17,.8,-.02),[1,1.15,.7]).ball(.027,'#fff',face(s*.17+.024,.84,.036),[1,1,.6],'lit').ball(.013,'#fff',face(s*.17-.02,.775,.04),undefined,'lit').ball(.05,'#ffc2b0',face(s*.29,.67,-.012),[1,.6,.5]).ball(.17,'#f1ecdf',[s*.39,.42,-.02],[.42,1.25,1],'m').ball(.14,o,[s*.18,.045,.1],[1,.4,1.45]);
  k.ball(.13,o,[0,.665,.46],[1.25,.36,1]).ball(.11,shade(o,-.18),[0,.625,.44],[1.1,.32,.95]);
  for(const [x,r,h] of [[-.07,.45,.2],[0,0,.27],[.07,-.45,.2]])k.add(new THREE.ConeGeometry(.05,h,12),c,[x,1.2+h*.25,0],[0,0,r],undefined,'gloss');
  k.add(new THREE.CylinderGeometry(.436,.436,.095,40,1),c,[0,.4,0],undefined,undefined,'gloss').ball(.06,c,face(.12,.4,.02),[1,.9,.7]).box(.075,.25,.025,c,.17,.27,.44,{rot:[-.08,0,.25],mat:'gloss',r:.01}).box(.07,.2,.025,shade(c,-.15),.08,.28,.45,{rot:[-.08,0,-.15],mat:'gloss',r:.01}).add(new THREE.ConeGeometry(.12,.24,16),w,[0,.36,-.46],[-2.2,0,0],[1.2,1,.6],'gloss')}};
// nhân vật dựng bằng Blender (nhanvat.js): lưới nén số nguyên. Phần 'ribbon' (nơ, dải mũ) lấy màu người chơi c
const b64=(t,T)=>new T(Uint8Array.from(atob(t),x=>x.charCodeAt(0)).buffer);
// nhân vật có tấm mặt vẽ sẵn (Phù thủy): bàn cờ nhìn từ trên xuống nên ngửa đầu và mũ ra sau quanh cổ, để vành mũ không che mặt
const lean=(a,normal,pos)=>{for(let i=0;i<a.length;i+=3){const t=.36*clamp((pos[i+1]-.65)/.1,0,1),c=Math.cos(t),s=Math.sin(t),y=a[i+1]-(normal?0:.76),z=a[i+2];a[i+1]=y*c+z*s+(normal?0:.76);a[i+2]=z*c-y*s}return a};
function meshGeo(m,tip){const g=new THREE.BufferGeometry(),p=Float32Array.from(b64(m.p,Int16Array),x=>x/16000),n0=Float32Array.from(b64(m.n,Int8Array),x=>x/127),n=tip?lean(n0,true,p):n0;
  g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('position',new THREE.BufferAttribute(tip?lean(p.slice(),false,p):p,3));g.setIndex(new THREE.BufferAttribute(b64(m.i,Uint16Array),1));return g}
const GLOSS=new Set(['ribbon','shoe','gem','skin']);
function addModel(k,M,c){for(const n in M){const m=M[n];if(m.img)continue;const g=meshGeo(m,M.face),mat=n==='gold'?'gold':GLOSS.has(n)?'gloss':'m';
  if(!m.k){k.add(g,n==='ribbon'?c:m.c,undefined,undefined,undefined,mat);continue}
  const q=b64(m.k,Uint8Array),a=new Float32Array(q.length);for(let i=0;i<q.length;i+=3)col.setRGB(q[i]/255,q[i+1]/255,q[i+2]/255,THREE.SRGBColorSpace).toArray(a,i);   // tóc: màu riêng từng đỉnh
  g.setAttribute('color',new THREE.BufferAttribute(a,3));(k.b[mat]??=[]).push(g.toNonIndexed())}}
// tấm mặt vẽ sẵn, dán sát lên đầu; dùng chung cho mọi quân
const faceMade={};
function faceMesh(id){const m=MODEL[id]?.face;if(!m)return null;const f=faceMade[id]??=(()=>{const g=meshGeo(m,true),im=new Image(),t=new THREE.CanvasTexture(im);g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(b64(m.u,Int16Array),x=>x/32767),2));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;im.onload=()=>{t.needsUpdate=true};im.src=m.img;
    return[g,new THREE.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.18,roughness:.4,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})]})();
  const o=new THREE.Mesh(f[0],f[1]);o.receiveShadow=true;return o}
const MODEL=typeof NHANVAT==='undefined'?{}:NHANVAT;
for(const id in MODEL)CHAR[id]=(k,c)=>addModel(k,MODEL[id],c);
const loadedAv=id=>CHAR[id]?id:'shiba';

// ---------- xúc xắc ----------
const DS=.62,UP=[null,V(0,1,0),V(0,0,1),V(1,0,0),V(-1,0,0),V(0,0,-1),V(0,-1,0)];
const PIP={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]};
const dieKit=()=>kit('die',k=>{k.box(DS,DS,DS,'#fffdf6',0,0,0,{r:.09,mat:'gloss'});for(let v=1;v<=6;v++){const q=new THREE.Quaternion().setFromUnitVectors(Y,UP[v]),e=new THREE.Euler().setFromQuaternion(q);for(const [a,b] of PIP[v]){const o=V(a*.155,DS/2-.004,b*.155).applyQuaternion(q);k.add(new THREE.SphereGeometry(v===1?.09:.058,16,10),v===1?'#e0303c':'#1d1b2b',o.toArray(),[e.x,e.y,e.z],[1,.22,1],'gloss')}}});

// ===================================================================
// stage: khung chứa; opt: {groups:[màu từng nhóm đất], onCell(i), onLost(), onBack()}. Trả về null nếu máy không có WebGL
// ===================================================================
function create(stage,opt){
  let R;try{R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){return null}
  const cv=R.domElement;cv.id='g3';cv.setAttribute('aria-label','Bàn cờ 3D: kéo để xoay, cuộn để phóng to');stage.prepend(cv);
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;let shade2=3;   // số hình tới cần vẽ lại bóng
  R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.05;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0e1328');scene.fog=new THREE.Fog('#0e1328',50,100);
  const env=()=>{const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environmentIntensity=.42;pm.dispose()};env();
  scene.add(new THREE.HemisphereLight('#dfe8ff','#3b2f55',.9));
  const sun=new THREE.DirectionalLight('#fff0d2',2.6);sun.position.set(-7,15,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;scene.add(sun);
  const rim=new THREE.DirectionalLight('#7f9bff',.8);rim.position.set(9,6,-9);scene.add(rim);
  const cam=new THREE.PerspectiveCamera(35,1,.5,140),ctl=new THREE.OrbitControls(cam,cv);
  Object.assign(ctl,{enableDamping:true,dampingFactor:.09,enablePan:false,minPolarAngle:.12,maxPolarAngle:1.38,minDistance:4.5,maxDistance:70,rotateSpeed:.7});

  // mặt bàn
  {const [x,t]=canvasTex(512,512),g=x.createRadialGradient(256,256,60,256,256,256);g.addColorStop(0,'#1d2660');g.addColorStop(.3,'#161d4a');g.addColorStop(.62,'#0e1328');g.addColorStop(1,'rgba(14,19,40,0)');x.fillStyle=g;x.fillRect(0,0,512,512);
   const m=new THREE.Mesh(new THREE.CircleGeometry(38,64),new THREE.MeshStandardMaterial({map:t,roughness:1,envMapIntensity:.2,transparent:true}));m.rotation.x=-PI/2;m.position.y=-.62;m.receiveShadow=true;scene.add(m)}
  // nền nỉ giữa bàn với hoa văn trống đồng
  const felt=(()=>{const [x,t]=canvasTex(1024,1024),g=x.createRadialGradient(512,512,40,512,512,640);g.addColorStop(0,'#4667d6');g.addColorStop(1,'#22388c');x.fillStyle=g;x.fillRect(0,0,1024,1024);
    x.translate(512,512);x.strokeStyle=x.fillStyle='rgba(190,208,255,.30)';
    for(const [r,w] of [[128,4],[150,2],[214,4],[232,2],[312,2],[330,5],[418,2],[436,5]]){x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
    const spin=(n,f)=>{for(let i=0;i<n;i++){x.save();x.rotate(i*2*PI/n);x.beginPath();f();x.restore()}};
    spin(14,()=>{x.moveTo(-17,-46);x.lineTo(0,-120);x.lineTo(17,-46);x.fill()});x.beginPath();x.arc(0,0,50,0,7);x.fill();
    spin(48,()=>{x.moveTo(-10,-160);x.lineTo(0,-204);x.lineTo(10,-160);x.fill()});
    spin(36,()=>{x.arc(0,-272,13,0,7);x.lineWidth=3;x.stroke();x.beginPath();x.arc(0,-272,4,0,7);x.fill()});
    spin(18,()=>{x.translate(0,-374);x.moveTo(-46,8);x.quadraticCurveTo(-14,-26,8,-6);x.lineTo(44,-12);x.lineTo(10,8);x.quadraticCurveTo(-8,24,-46,8);x.fill()});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:t,roughness:.92,envMapIntensity:.5}));m.rotation.x=-PI/2;m.position.y=.016;m.receiveShadow=true;scene.add(m);return m})();

  // ngân hàng và hai chồng thẻ
  const signs=[];
  const bank=kit('bank',k=>{for(let i=0;i<3;i++)k.box(2.5-i*.2,.09,1.9-i*.2,'#e8dcc0',0,.045+i*.09,0,{r:.015});
  k.box(1.6,.92,1.0,'#f1e7cf',0,.73,-.05).box(.36,.62,.04,'#6b4426',0,.58,.46).box(.03,.6,.05,'#ffd34a',0,.58,.47,{mat:'gold'});for(const x of [-.55,.55])k.box(.24,.4,.04,'#ffe9a0',x,.72,.455,{mat:'lit'}).box(.3,.04,.07,'#cdbf9c',x,.5,.46);
  for(const x of [-.86,-.52,-.18,.18,.52,.86])k.tube(.068,.08,.82,'#fffaf0',[x,.72,.66],undefined,'m',18).box(.2,.06,.2,'#e8dcc0',x,.3,.66).box(.2,.06,.2,'#e8dcc0',x,1.13,.66);
  for(const s of [-1,1])for(const z of [-.55,-.15,.25])k.tube(.068,.08,.82,'#fffaf0',[s*.86,.72,z],undefined,'m',18).box(.2,.06,.2,'#e8dcc0',s*.86,1.13,z);
  k.box(2.1,.22,1.72,'#f1e7cf',0,1.27,.02,{r:.015}).box(2.2,.05,1.82,'#d9b45a',0,1.4,.02,{mat:'gold',r:.012});const f=prism(1.8,.52,2.2);f.rotateY(PI/2);k.add(f,'#c9543f',[0,1.42,.0]);const f2=prism(.06,.44,1.9);f2.rotateY(PI/2);k.add(f2,'#fff7e4',[0,1.43,.9]);
  k.tube(.17,.17,.06,'#ffd34a',[0,1.6,.95],[PI/2,0,0],'gold',32).tube(.02,.02,.7,'#d8dcec',[0,2.2,0]);k.box(.42,.27,.015,'#da251d',.22,2.4,0);
  const st=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.036:.09,a=i*PI/5+PI/2;st[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}for(const z of [1,-1])k.add(new THREE.ShapeGeometry(st),'#ffde00',[.22,2.4,.009*z],[0,z>0?0:PI,0],undefined,'lit');
  for(const [x,z,n] of [[1.32,.85,7],[1.12,1.02,4],[1.42,.58,3],[-1.35,.8,5],[-1.18,1.0,8]])for(let i=0;i<n;i++)k.tube(.12,.12,.045,i%2?'#ffd34a':'#f0b92e',[x+(i*7%5-2)*.006,.025+i*.048,z],undefined,'gold',24)});
  bank.position.set(-2.25,.02,-2.25);bank.rotation.y=PI/4;bank.scale.setScalar(1.12);scene.add(bank);
  const bankSign=sign('BANK 0',1.62,.19,'#f1e7cf','#8a5a10',52);bankSign.position.set(0,1.27,.885);bank.add(bankSign);signs.push(bankSign);
  for(const [t,bg,x,z] of [['CƠ HỘI','#d8374a',-2.75,1.75],['KHÍ VẬN','#1c9a5c',1.75,-2.75]]){const g=new THREE.Group();g.add(kit('deck'+t,k=>{for(let i=0;i<9;i++)k.box(1.1,.03,.72,i%2?'#fff7e4':shade(bg,-.1),(i*5%3-1)*.012,.03+i*.031,(i*7%3-1)*.012,{rot:[0,(i*3%5-2)*.012,0]})}));
    const l=sign(t,1.02,.64,bg,'#fff',96);l.rotation.x=-PI/2;l.position.y=.301;l.receiveShadow=true;g.add(l);signs.push(l);g.position.set(x,.02,z);g.rotation.y=PI/4;scene.add(g)}

  // hoạt ảnh theo thời gian
  const anims=[];const anim=(dur,fn)=>new Promise(ok=>anims.push({t:0,dur,fn,ok}));

  // ---------- các ô ----------
  const TOP=.13;let cells=[],boardG=null,frame=null,half=6,quad=0,key='',floaters=[],police=null,flags=[],fresh=true;
  function setBoard(list,k){if(k===key)return;key=k;fresh=true;floaters=[];flags=[];if(police)scene.remove(police.boom);police=null;clearTokens();
    if(boardG){scene.remove(boardG);boardG.children[boardG.children.length-1].children.forEach(m=>m.geometry.dispose());cells.forEach(c=>{c.tex.dispose();c.top.material.dispose();c.top.geometry.dispose()})}
    boardG=new THREE.Group();scene.add(boardG);const n=list.length,L=n/4;half=(L-1)/2+1.5;
    if(frame)scene.remove(frame);const W=half*2;frame=kit('frame'+L,q=>q.box(W+1.1,.56,W+1.1,'#7a4a26',0,-.33,0,{r:.16}).box(W+.5,.06,W+.5,'#e9b949',0,-.04,0,{mat:'gold',r:.03}).box(W+.3,.06,W+.3,'#4b2c14',0,-.02,0));scene.add(frame);
    felt.scale.setScalar(W-3);const s=half*1.72;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:2,far:40});sun.shadow.camera.updateProjectionMatrix();
    const fixed=[];cells=list.map((d,i)=>{const s=Math.floor(i/L),j=i%L,g=new THREE.Group(),c={i,d,s,g,corner:j===0,st:'',dip:0,y:0,parts:[]},n0=fixed.length;
      g.position.copy(V(j?half-1-j:half-.75,0,half-.75).applyAxisAngle(Y,-s*PI/2));g.rotation.y=-s*PI/2;boardG.add(g);
      const w=c.corner?1.5:1;[c.x,c.tex]=canvasTex(c.corner?384:256,384);
      const base=kit('de'+c.corner,q=>q.box(w-.035,.12,1.465,'#e9dfc6',0,.06,0,{r:.03}));fixed.push(...base.children);
      const top=new THREE.Mesh(new THREE.PlaneGeometry(w-.07,1.43),sharp(new THREE.MeshStandardMaterial({map:c.tex,roughness:.8,envMapIntensity:.6})));top.rotation.x=-PI/2;top.position.y=TOP-.006;top.receiveShadow=true;c.top=top;
      const fx=new THREE.Group();fx.position.set(0,TOP,0);c.fx=fx;
      // khung sáng khi được chọn làm mục tiêu
      const glow=new THREE.Mesh(glowGeo[+c.corner]??=ringBox(w-.02,1.47,.13),new THREE.MeshBasicMaterial({color:'#5dff9c',transparent:true,opacity:.9,depthWrite:false}));glow.position.y=TOP+.02;glow.visible=false;c.glow=glow;const arrow=new THREE.Mesh(arrowGeo,arrowMat);c.arrow=arrow;glow.add(arrow);
      g.add(base,top,fx,glow);c.bld=new THREE.Group();c.bld.position.set(0,TOP-.01,-.48);g.add(c.bld);decor(c,fixed);paint(c);for(let f=n0;f<fixed.length;f++)fixed[f].userData.cell=i;return c});
    // đế 40 ô và đồ trang trí đứng yên: gộp thành vài lưới
    {const g=meshes(mergeInto(fixed,boardG)),ps=new Set(fixed.map(m=>m.parent));for(const p of ps)p.removeFromParent();boardG.add(g);
      for(const m of g.children)for(const q of m.geometry.userData.parts)cells[q.cell].parts.push([m.geometry.attributes.position,q.at*3,q.n*3])}shade2=3;
    fit(true)}
  // ô lún xuống rồi nảy lên khi quân nhảy vào; phần đế đã gộp chung nên dời đúng các đỉnh của ô đó
  function sink(c,y){const d=y-c.y;if(!d)return;c.y=c.g.position.y=y;for(const [a,from,n] of c.parts){for(let i=from+1;i<from+n;i+=3)a.array[i]+=d;a.addUpdateRange(from,n);a.needsUpdate=true}}
  const onCell=(c,x,y,z)=>{const p=c.g.localToWorld(V(x,0,z));p.y=y;return p};   // chỗ đứng trên ô, không tính lúc ô đang lún
  const arrowGeo=new THREE.ConeGeometry(.2,.42,4).rotateX(PI),arrowMat=new THREE.MeshBasicMaterial({color:'#5dff9c'}),glowGeo=[];
  function ringBox(w,h,t){const s=new THREE.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();const i=new THREE.Shape();const a=w/2-t,b=h/2-t;i.moveTo(-a,-b);i.lineTo(-a,b);i.lineTo(a,b);i.lineTo(a,-b);i.closePath();s.holes.push(i);const g=new THREE.ShapeGeometry(s);g.rotateX(-PI/2);return g}
  function decor(c,fixed){const t=c.d.t,put=(m,x,y,z,r=0,s=1)=>{if(m.isGroup&&t!=='chance'&&t!=='chest')fixed.push(...m.children);m.position.set(x,TOP+y,z);m.rotation.y=r;m.scale.setScalar(s);c.g.add(m);return m},p=n=>kit('p_'+n,P[n]);
    if(t==='dock')put(p('dock'),0,0,-.48);
    else if(t==='chance'||t==='chest')floaters.push(put(p(t),0,.08,-.48));
    else if(t==='tax')put(p(c.d.lux?'taxlux':'tax'),0,0,-.48);
    else if(t==='co'&&c.d.co==='f88'){put(p('f88'),0,0,-.46);for(const [n,x,r] of [['motoW',-.12,1.2],['motoR',-.02,1.35],['motoB',.2,1.15]])put(p(n),x,.03,-.24,r,.5);
      for(const z of [1,-1])for(const [w,h,b,y,d] of [[.84,.21,1,.85,.0525],[.62,.088,0,.35,.1795]]){const s=f88Sign(w,h,b,c.d.r[0]);s.position.set(b?.02:.09,TOP+y,-.46+d*z);if(z<0)s.rotation.y=PI;c.g.add(s);signs.push(s)}}
    else if(t==='co'){const col=CO_COL[c.d.co]||'#c9a227',grab=c.d.co==='grab',k=grab?.8:1,x=grab?-.15:0,tma=c.d.co==='tma',vin=c.d.co==='vin';put(tma||vin?p(c.d.co):coKit(col),x,0,-.46,0,k);if(vin){put(p('crane'),-.2,0,-.5,.45);put(p('crane'),.37,0,-.62,2.75,.76)}
      if(grab)put(p('bike'),.35,0,-.44,-1.05,1.05);   // Grab: thu nhỏ tòa nhà để chừa chỗ đậu xe
      for(const z of [1,-1]){const s=tma?sign(c.d.n,.24,.1,'#f3f5f9',col,230):sign(c.d.n,.44,.16,'#ffffff',col,150);if(tma)s.position.set(0,TOP+.71,-.46+.134*z);else if(vin)s.position.set(-.08,TOP+.47,-.46+.215*z);else s.position.set(x+.17*k,TOP+.55*k+.08,-.46+.03*z);if(z<0)s.rotation.y=PI;c.g.add(s);signs.push(s)}}
    else if(t==='start')put(p('start'),-.3,0,-.3,PI/4,.95);
    else if(t==='jail')put(p('jail'),-.24,0,-.24);
    else if(t==='fest')c.d.park?put(p('park'),-.2,0,-.25,PI/4):put(p('gacha'),-.27,0,-.27,PI/4,1.05);
    else if(t==='gojail'){police=policeCar();police.home=V(-.26,TOP,-.3);police.g.position.copy(police.home);police.g.rotation.y=police.yaw=-1.1;c.g.add(police.g);police.cell=c}}
  function policeCar(){const g=new THREE.Group(),body=kit('p_police',P.police),lamp=(x,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.075,.055,.125),new THREE.MeshBasicMaterial());m.position.set(x,.402,z);body.add(m);return m};
    g.add(body);const red=lamp(-.05,-.075),blue=lamp(-.05,.075);
    for(const z of [1,-1]){const m=sign('CẢNH SÁT',.4,.07,'#f6f8fc','#1f4fb8',84);m.position.set(0,.195,.2035*z);if(z<0)m.rotation.y=PI;body.add(m);signs.push(m)}
    const boom=new THREE.Sprite(new THREE.SpriteMaterial({map:boomTex(),transparent:true,depthTest:false}));boom.visible=false;boom.renderOrder=9;scene.add(boom);g.scale.setScalar(1.05);return{g,body,red,blue,boom,hot:0}}
  // hình nổ "RẦM!" kiểu truyện tranh lúc xe húc
  let boomT=null;function boomTex(){if(boomT)return boomT;const [x,tx]=canvasTex(256,256);const star=(R,r2,c)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<24;i++){const a=i*PI/12,q=i%2?r2:R*(i%4?.86:1);x[i?'lineTo':'moveTo'](128+Math.cos(a)*q,128+Math.sin(a)*q)}x.closePath();x.fill()};
    star(126,84,'#d8261a');star(108,72,'#ffd34a');x.translate(128,132);x.rotate(-.14);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.font='800 58px "Baloo 2",sans-serif';x.lineWidth=12;x.strokeStyle='#fff';x.strokeText('RẦM!',0,0);x.fillStyle='#8c1210';x.fillText('RẦM!',0,0);tx.needsUpdate=true;return boomT=tx}
  // xe cảnh sát lùi lấy đà rồi lao tới chỗ quân đang đứng; quân bay đi (run) thì xe lùi về chỗ đậu
  async function ram(t){const C=police,to=C.cell.g.worldToLocal(t.g.position.clone()).sub(C.home),yaw=-Math.atan2(to.z,to.x),len=Math.hypot(to.x,to.z),n=V(to.x/len,0,to.z/len),go=Math.max(.12,len-.5),mv=k=>C.g.position.copy(C.home).addScaledVector(n,k);let dy=yaw-C.yaw;dy-=Math.round(dy/(2*PI))*2*PI;
    C.hot=1;await anim(.42,e=>{C.g.rotation.y=C.yaw+dy*io(e);mv(-.16*io(e)+Math.sin(e*40)*.008);C.body.rotation.z=-.05*e});
    await anim(.13,e=>{mv(lerp(-.16,go,e*e));C.body.rotation.z=.04});
    C.boom.position.copy(t.g.position).y+=.75;C.boom.visible=true;anim(.6,e=>{const q=e<.25?out(e/.25):1;C.boom.scale.setScalar(1.5*q);C.boom.material.opacity=e<.6?1:1-(e-.6)/.4}).then(()=>{C.boom.visible=false});
    anim(1.1,e=>{const q=io(clamp((e-.3)/.7,0,1));mv(go*(1-q)+(e<.3?Math.sin(e/.3*PI)*.07:0));C.g.rotation.y=C.yaw+dy*(1-q);C.body.rotation.z=.1*Math.sin(Math.min(1,e/.25)*PI)}).then(()=>{C.hot=0;C.body.rotation.z=0})}
  function paint(c){const x=c.x,d=c.d,W=x.canvas.width,H=384,dark=d.t==='chance'||d.t==='chest';
    x.setTransform(1,0,0,1,0,0);x.fillStyle=d.t==='chance'?'#d8374a':d.t==='chest'?'#1c9a5c':d.t==='co'?'#fff3cf':c.corner?'#efe1bb':'#f8f1de';x.fillRect(0,0,W,H);
    const band=d.t==='prop'?opt.groups[d.g]:d.t==='co'?'#e2b93b':d.t==='dock'?'#c9cfdf':null;if(band){x.fillStyle=band;x.fillRect(0,0,W,126);x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,122,W,5)}
    if(c.own){x.strokeStyle=c.own;x.lineWidth=16;x.strokeRect(8,8,W-16,H-16)}
    // chữ nằm trong hình vuông phía mép ngoài và luôn quay về phía người xem
    x.translate(W/2,c.corner?H/2:256);x.rotate((quad-c.s)*PI/2);x.fillStyle=dark?'#fff':'#231c33';x.textAlign='center';x.textBaseline='middle';
    const name=d.park?'Bãi đỗ xe':d.n,words=name.split(' '),pr=d.price?fm(d.price):d.rt?'-'+(d.lux?'1.000':fm(d.rt)):'',F=n=>`800 ${n}px "Baloo 2",sans-serif`;
    // thử 1 dòng và mọi cách ngắt 2 dòng, lấy cách cho chữ to nhất vừa ô
    const mw=c.corner?300:238,mh=(c.corner?90:252)-(pr?50:0);let best=null;x.font=F(100);
    for(let k=c.corner?words.length:1;k<=words.length;k++){const l=k===words.length?[name]:[words.slice(0,k).join(' '),words.slice(k).join(' ')],n=Math.min(74,100*mw/Math.max(...l.map(t=>x.measureText(t).width)),mh/(l.length*1.0));if(!best||n>best.n+(l.length>best.l.length?4:0))best={n,l}}
    const fs=best.n,lh=fs*1.0,h=best.l.length*lh+(pr?48:0);let y=-h/2+lh/2+4+(c.corner?92:0);x.lineJoin='round';
    const put=(t,n,col,yy)=>{x.font=F(n);x.fillStyle=x.strokeStyle=col;x.lineWidth=n*.02;x.strokeText(t,0,yy);x.fillText(t,0,yy)};
    for(const l of best.l){put(l,fs,dark?'#fff':'#0d0a18',y);y+=lh}
    if(pr)put(pr,Math.min(54,54*mw/(x.font=F(54),x.measureText(pr).width)),'#8a2f08',y-lh/2+30);
    c.tex.needsUpdate=true}
  // dựng lại công trình trên ô; phần mới mọc lên từ dưới
  function build(c,o,grow){flags=flags.filter(f=>f.userData.c!==c);c.bld.clear();if(!o)return;const t=c.d.t,g=new THREE.Group();c.bld.add(g);
    if(t!=='prop'||!o.lv){const f=poleKit(),m=flagMesh(o.color,o.ch);m.userData.c=c;flags.push(m);f.add(m);g.add(f);if(t!=='prop'){f.position.set(-.4,0,.32);f.scale.setScalar(.8)}
      if(grow)anim(.55,t=>g.scale.set(1,Math.max(.01,back(t)),1));return}
    if(o.lv===3){const h=hotelKit(o.color);g.add(h);if(grow)anim(1.1,t=>h.scale.set(lerp(.7,1,back(t)),Math.max(.01,out(t)),lerp(.7,1,back(t))));return}
    const fl=[];for(let f=0;f<o.lv;f++){const m=floorKit(o.color,f===0);g.add(m);fl.push(m)}const roof=roofKit(o.color);g.add(roof);
    const lay=e=>{let y=0;fl.forEach((m,f)=>{const s=f===o.lv-1?e:1;m.position.y=y;m.scale.y=Math.max(.01,s);y+=FH*s});roof.position.y=y+(1-Math.min(1,e))*.35};lay(1);
    const done=()=>{if(g.parent!==c.bld)return;g.clear();g.add(meshes(cache['nha'+o.color+o.lv]))};
    if(!cache['nha'+o.color+o.lv]){const l=[];g.traverse(m=>m.isMesh&&l.push(m));cache['nha'+o.color+o.lv]=mergeInto(l,g)}
    if(grow)anim(.75,t=>lay(back(t))).then(done);else done()}
  // biểu tượng hiệu ứng (mắm tôm, rào đường, môi giới) lơ lửng trên ô
  function setFx(c,t){if(c.fxs===t)return;c.fxs=t;c.fx.clear();if(!t)return;const [x,tx]=canvasTex(256,128);x.font='84px "Baloo 2",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.92)';const w=Math.min(250,x.measureText(t).width+36);x.beginPath();x.roundRect(128-w/2,8,w,112,30);x.fill();x.fillStyle='#231c33';x.fillText(t,128,68);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false}));s.renderOrder=5;s.scale.set(1.1,.55,1);s.position.set(0,c.lv===3?2.6:1.5,.1);c.fx.add(s)}

  // ---------- quân cờ ----------
  let toks=[];function clearTokens(){for(const t of toks)scene.remove(t.g);toks=[]}
  function token(p){const g=new THREE.Group(),body=kit('ch'+loadedAv(p.avatar)+p.color,k=>CHAR[loadedAv(p.avatar)](k,p.color)),fc=faceMesh(loadedAv(p.avatar));if(fc)body.add(fc);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.4,.52,40),new THREE.MeshBasicMaterial({color:p.color}));ring.rotation.x=-PI/2;ring.position.y=.012;g.add(ring,body);scene.add(g);
    return{g,b:body,ring,key:p.avatar+p.color,pos:p.pos,jail:!!p.jail,path:[],yaw:0,busy:false,id:p.id}}
  // chỗ đứng: ai đứng chung ô thì xếp hàng, đông thì thu nhỏ
  function spot(t){const c=cells[t.pos],same=toks.filter(q=>q.on&&!q.path.length&&!q.busy&&q.pos===t.pos&&q.jail===t.jail);if(!same.includes(t))same.push(t);const n=same.length,k=same.indexOf(t);
    if(t.jail)return{p:onCell(c,-.24+(n>1?(k%2-.5)*.3:0),TOP+.07,-.24+(n>2?(Math.floor(k/2)-.5)*.3:0)),s:n>1?.36:.46};
    const cols=n<=2?n:n<=4?2:3,rows=Math.ceil(n/cols),s=n<=1?.72:n<=2?.6:n<=4?.5:.4,dx=(c.corner?1.05:.86)/cols,x=(k%cols-(cols-1)/2)*dx,z=(Math.floor(k/cols)-(rows-1)/2)*Math.min(.44,.95/rows);
    return{p:onCell(c,x+(c.corner?.1:0),TOP,(c.corner?.3:.26)+z),s}}
  function settle(){for(const t of toks){if(!t.on||t.busy||t.path.length)continue;const s=spot(t),a=t.g.position.clone(),s0=t.g.scale.x;if(a.distanceTo(s.p)<.005&&Math.abs(s0-s.s)<.005||t.set&&t.set.distanceTo(s.p)<.005&&t.ss===s.s)continue;t.set=s.p;t.ss=s.s;const id=t.sid=(t.sid||0)+1;anim(.22,e=>{if(t.sid!==id||t.busy)return;t.g.position.lerpVectors(a,s.p,io(e));t.g.scale.setScalar(lerp(s0,s.s,e))})}}
  // chạy lần lượt các bước đã nhận; bị dồn nhiều bước thì nhảy nhanh hơn cho kịp máy chủ phòng
  async function run(t){if(t.busy)return;t.busy=true;t.set=null;while(t.path.length&&toks.includes(t)){const st=t.path.shift(),a=t.g.position.clone(),s0=t.g.scale.x,c=cells[st.pos],hit=st.jail&&police&&!calm&&cells[t.pos]===police.cell;if(!c)break;t.pos=st.pos;t.jail=st.jail;t.busy=false;const S=st.hop&&t.path.length?{p:onCell(c,c.corner?.1:0,TOP,c.corner?.3:.26),s:.72}:spot(t);t.busy=true;
      if(S.p.distanceTo(a)>.05)t.yaw=Math.atan2(S.p.x-a.x,S.p.z-a.z);const hi=hit?4.6:st.hop?.36:clamp(S.p.distanceTo(a)*.32,.6,3.2);if(hit)await ram(t);
      await anim(st.hop?Math.max(.075,.15-.02*t.path.length):hit?1.05:.75,e=>{t.g.position.lerpVectors(a,S.p,st.hop||hit?e:io(e));t.g.position.y=lerp(a.y,S.p.y,e)+Math.sin(e*PI)*hi;t.g.scale.setScalar(lerp(s0,S.s,e));const q=e<.15?1-.16*(e/.15):e>.85?1-.14*((e-.85)/.15):1.06;t.b.scale.set(1/Math.sqrt(q),q,1/Math.sqrt(q));if(!st.hop)t.b.rotation.x=hit?-e*PI*6:io(e)*PI*2});
      t.b.scale.set(1,1,1);t.b.rotation.x=0;t.g.position.copy(S.p);c.dip=1}
    t.busy=false;settle()}

  // ---------- xúc xắc ----------
  const DICE_AT=V(1.2,0,1.2),dice=[0,1].map(i=>{const m=dieKit();scene.add(m);m.position.set(1.25+i*.75-.4,DS/2+.02,1.25-i*.8+.3);m.quaternion.setFromAxisAngle(Y,.5+i);return m});let throwId=0;
  // xúc xắc bay vào, nảy vài lần rồi dừng đúng mặt đã gieo; độ cao tính theo góc nghiêng nên không lún xuống bàn
  function roll(vals,go,press){if(go&&press)btn.kick=.22;   // press: chỉ máy của người đang gieo mới thấy nút lún
    const id=++throwId,m3=new THREE.Matrix4(),cd=V(cam.position.x-ctl.target.x,0,cam.position.z-ctl.target.z).normalize(),sd=V(cd.z,0,-cd.x);
    dice.forEach((d,i)=>{const qf=new THREE.Quaternion().setFromAxisAngle(Y,Math.random()*6).multiply(new THREE.Quaternion().setFromUnitVectors(UP[vals[i]],Y));if(!go){d.quaternion.copy(qf);return}
      const to=DICE_AT.clone().addScaledVector(sd,(i-.5)*1.15+Math.random()*.2).addScaledVector(cd,Math.random()*.4-.2),from=to.clone().addScaledVector(cd,3.6).addScaledVector(sd,2.2),ax=sd.clone().negate().addScaledVector(cd,Math.random()*.6-.3).addScaledVector(Y,.25).normalize(),sp=-(10+Math.random()*3),q=new THREE.Quaternion();
      anim(.92+i*.08,t=>{if(id!==throwId)return;const e=1-(1-t)**2.4;d.position.lerpVectors(from,to,e);d.quaternion.copy(q.setFromAxisAngle(ax,sp*(1-e))).multiply(qf);const a=m3.makeRotationFromQuaternion(d.quaternion).elements,sup=DS/2*(Math.abs(a[1])+Math.abs(a[5])+Math.abs(a[9]));
        const b=t<.36?2.1*(1-(t/.36)**2):t<.64?.75*(1-((t-.5)/.14)**2):t<.84?.26*(1-((t-.74)/.1)**2):0;d.position.y=.02+Math.max(DS/2,sup)+b})})}

  // ---------- nút gieo: gắn cố định trên bàn, dưới xúc xắc ----------
  // chưa tới lượt mình: cả nút màu xám, nắp hạ xuống; tới lượt: nắp chuyển đỏ, đế màu đồng, nổi lên và sáng; ai gieo thì nắp cũng lún xuống
  const btn=(()=>{const g=new THREE.Group(),lathe=(pts,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),64),m);o.castShadow=o.receiveShadow=true;return o};
    const C=c=>new THREE.Color(c),BASE=[C('#6d7178'),C('#7d431a')],CAP=[C('#7c8087'),C('#d42a1c')],RIM=[C('#b9bdc4'),C('#ff8264')],MIX=(m,p,k)=>m.color.copy(p[0]).lerp(p[1],k);
    const base_=new THREE.MeshStandardMaterial({roughness:.38,metalness:.3,emissive:'#ff9a3a',emissiveIntensity:0}),red=new THREE.MeshStandardMaterial({roughness:.3,emissive:'#ff2a14',emissiveIntensity:0}),rim=new THREE.MeshStandardMaterial({roughness:.25,emissive:'#ff5a3a',emissiveIntensity:0});
    const base=lathe([[.9,0],[.92,.05],[.9,.12],[.84,.17],[.77,.18],[.74,.15],[.73,.05],[0,.05]],base_);
    const cap=new THREE.Group();cap.add(lathe([[.7,0],[.7,.2]],red),lathe([[.7,.2],[.695,.235],[.675,.262],[.64,.275]],rim),lathe([[.64,.275],[.56,.283],[0,.285]],red));
    const [x,tx]=canvasTex(256,256),lab=new THREE.Mesh(new THREE.CircleGeometry(.63,48),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));lab.rotation.x=-PI/2;lab.position.y=.291;cap.add(lab);
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,.7,20),new THREE.MeshBasicMaterial());hit.position.y=.35;hit.visible=false;
    g.add(base,cap,hit);g.position.set(2.6,.02,2.6);g.scale.setScalar(.8);scene.add(g);
    let sub='';const text=()=>{x.clearRect(0,0,256,256);
      const gl=x.createRadialGradient(128,34,4,128,34,120);gl.addColorStop(0,'rgba(255,255,255,.62)');gl.addColorStop(.45,'rgba(255,255,255,.2)');gl.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gl;x.beginPath();x.arc(128,128,124,0,7);x.fill();   // vệt bóng ở mép trên
      x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';const w=(t,fs,y)=>{x.font=`800 ${fs}px "Baloo 2",sans-serif`;x.lineWidth=fs*.2;x.strokeStyle='rgba(58,22,16,.8)';x.strokeText(t,128,y+2);x.fillStyle='#fff';x.fillText(t,128,y)};
      if(sub){w('GIEO',80,118);w(sub,42,180)}else w('GIEO',90,140);tx.needsUpdate=true};text();
    return{g,cap,hit,red,on:false,held:false,kick:0,y:.02,c:0,text,set(on,t=''){this.on=on;if(!on){this.held=false;t=''}if(t!==sub){sub=t;text()}},
      tick(dt,az){this.kick=Math.max(0,this.kick-dt);const to=this.held||this.kick>0?-.1:this.on?.1:-.01;this.y=lerp(this.y,to,1-Math.exp(-dt*(to<this.y?34:16)));cap.position.y=this.y;g.rotation.y=az;
        this.c=lerp(this.c,this.on?1:0,1-Math.exp(-dt*9));const c=this.c,p=c*(calm?.5:.5+.5*Math.sin(clock*4));MIX(base_,BASE,c);MIX(red,CAP,c);MIX(rim,RIM,c);red.emissiveIntensity=c*.06+p*.2;rim.emissiveIntensity=p*.55;base_.emissiveIntensity=p*.3;lab.material.opacity=lerp(.8,1,c)}}})();
  // ---------- bảng tiền của mình: khối đứng cố định trên bàn, phía sau xúc xắc ----------
  const money=(()=>{const g=new THREE.Group(),lean=new THREE.Group(),W=2.75,H=1.2;g.add(kit('btde',k=>k.box(W+.3,.1,.62,'#6b3a14',0,.05,0,{r:.04}).box(W+.2,.05,.5,'#a8622a',0,.115,0,{r:.02})));
    lean.add(kit('btkhung',k=>k.box(W,H,.1,'#9fc4c9',0,H/2,0,{r:.05}).box(W-.4,.08,.34,'#6b3a14',0,.1,-.2,{r:.02})));lean.position.set(0,.12,.1);lean.rotation.x=-.72;g.add(lean);
    const [x,tx]=canvasTex(640,276),face=new THREE.Mesh(new THREE.PlaneGeometry(W-.1,H-.1),sharp(new THREE.MeshBasicMaterial({map:tx})));face.position.set(0,H/2,.052);lean.add(face);g.position.set(-.3,.02,-.3);g.visible=false;scene.add(g);
    let cur='';const text=()=>{x.fillStyle='#f3ead2';x.fillRect(0,0,640,276);x.fillStyle='#17414d';x.fillRect(0,0,640,92);x.textAlign='center';x.textBaseline='middle';x.font='800 58px "Baloo 2",sans-serif';x.fillStyle='#ffe07a';x.fillText('Tiền của bạn',320,51);
      let n=142;x.font=`800 ${n}px "Baloo 2",sans-serif`;const w=x.measureText(cur).width;if(w>600){n*=600/w;x.font=`800 ${n}px "Baloo 2",sans-serif`}x.fillStyle=cur[0]==='-'?'#c0201a':'#6b3410';x.fillText(cur,320,194);tx.needsUpdate=true};
    let hop=0;return{g,text,set(t,show){if(g.visible!==show){g.visible=show;shade2=2}if(t!==cur){if(cur&&show)hop=1;cur=t;text()}},
      tick(dt,az){g.rotation.y=az;if(hop>0){hop=Math.max(0,hop-dt*2.4);lean.scale.setScalar(1+.13*Math.sin(hop*PI));shade2=2}}}})();
  // bấm nút: bắt trước OrbitControls để giữ nút không làm xoay bàn
  const onBtn=e=>{const b=cv.getBoundingClientRect();mp.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mp,cam);return ray.intersectObject(btn.hit).length>0};
  stage.addEventListener('pointerdown',e=>{if(e.target!==cv||e.button||!btn.on||!onBtn(e))return;e.stopPropagation();e.preventDefault();btn.held=true},true);
  addEventListener('pointerup',e=>{if(!btn.held)return;btn.held=false;if(btn.on&&onBtn(e)){btn.kick=.12;opt.onGo&&opt.onGo()}});addEventListener('pointercancel',()=>{btn.held=false});

  // ---------- tiền xu ----------
  const coinGeo=new THREE.CylinderGeometry(.13,.13,.04,24),coinMat=new THREE.MeshStandardMaterial({color:'#ffc93a',metalness:.35,roughness:.3,emissive:'#7a4a00',emissiveIntensity:.5});
  const at=x=>x==='bank'?V(-1.8,1.1,-1.8):toks[x]?toks[x].g.position.clone().add(V(0,.6,0)):V(0,.5,0);
  function coins(f,t,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(coinGeo,coinMat);m.visible=false;m.castShadow=true;scene.add(m);const dl=i*.075,D=.9+dl;let a=null;anim(D,e=>{const u=clamp((e*D-dl)/.9,0,1);if(e*D<dl)return;a??=at(f);m.visible=true;m.position.lerpVectors(a,at(t),io(u));m.position.y+=Math.sin(u*PI)*2;m.rotation.set(u*9+i,u*5,0)}).then(()=>scene.remove(m))}}
  function point(x){const p=at(x).project(cam);return{x:(p.x+1)/2*vw,y:(1-p.y)/2*vh}}

  // báo ra ngoài vị trí nút gieo trên màn hình để nhắc khi nút nằm ngoài khung nhìn (far)
  const midV=V(0,0,0);let farOld=null;
  function mid(){if(!opt.onMid)return;midV.copy(btn.g.position).applyMatrix4(cam.matrixWorldInverse);let far=-midV.z<.5;
    if(!far){midV.applyMatrix4(cam.projectionMatrix);const x=(midV.x+1)/2*vw,y=(1-midV.y)/2*vh;far=x<15||x>vw-15||y<15||y>vh-10}if(far!==farOld)opt.onMid(farOld=far)}

  // ---------- camera ----------
  let vw=1,vh=1,zoom=1,hold=0,d0=0,follow=true,focus=null,strong=false,first=true;const off=V(0,0,0),sph=new THREE.Spherical(),tgt=V(0,0,0);
  const fitDist=()=>{const t=Math.tan(cam.fov*PI/360),r=(half+.55)*1.43;return clamp(Math.max(r/(t*cam.aspect)+half*.5,cam.aspect<1?0:half*1.17/t+half*.27),14,64)};
  // Người chơi tự chỉnh camera (xoay, phóng to, đi bằng phím) thì camera đứng yên đúng chỗ đó (free), không tự chạy đi đâu nữa,
  // tới khi bấm "Camera theo", "Toàn bàn" hoặc "Từ trên"
  let free=null;const from=V(0,0,0);
  function goFree(){if(free)return;zoom=clamp(cam.position.distanceTo(ctl.target)/fitDist(),.25,1.8);free=ctl.target.clone();focus=null;follow=false;opt.onFree&&opt.onFree()}
  // W A S D: đi tới / trái / lùi / phải theo hướng đang nhìn.
  // Dùng e.code (vị trí phím) nên bộ gõ tiếng Việt không ảnh hưởng
  const KEYS={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]},keys=new Set(),vel=V(0,0,0),dir=V(0,0,0);
  addEventListener('keydown',e=>{if(!KEYS[e.code]||e.ctrlKey||e.metaKey||e.altKey||!on||(opt.idle&&opt.idle())||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;keys.add(e.code);e.preventDefault()});
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
  function walk(dt){dir.set(0,0,0);for(const k of keys){dir.x+=KEYS[k][0];dir.z+=KEYS[k][1]}
    if(!keys.size&&vel.lengthSq()<1e-4)return;
    goFree();
    dir.normalize().applyAxisAngle(Y,ctl.getAzimuthalAngle()).multiplyScalar(clamp(cam.position.distanceTo(ctl.target)*.38,3,10));vel.lerp(dir,1-Math.exp(-dt*10));
    off.copy(ctl.target).addScaledVector(vel,dt);off.x=clamp(off.x,-half,half);off.z=clamp(off.z,-half,half);dir.copy(off).sub(ctl.target);ctl.target.add(dir);cam.position.add(dir);free.copy(ctl.target)}
  const want=()=>fitDist()*zoom*(focus?strong?.6:.76:1);
  ctl.addEventListener('start',()=>{hold=1e9;d0=cam.position.distanceTo(ctl.target);from.copy(cam.position).sub(ctl.target)});
  ctl.addEventListener('end',()=>{hold=.4});
  function view(k){free=focus=null;follow=false;opt.onFree&&opt.onFree();vel.set(0,0,0);zoom=1;hold=0;const az=k==='top'?Math.round(ctl.getAzimuthalAngle()/(PI/2))*PI/2:PI/4,pol=k==='top'?.13:.86,s0=new THREE.Spherical().setFromVector3(off.copy(cam.position).sub(ctl.target));let da=az-s0.theta;da-=Math.round(da/(2*PI))*2*PI;
    anim(calm?.01:.7,t=>{const e=io(t);sph.set(cam.position.distanceTo(ctl.target),lerp(s0.phi,pol,e),s0.theta+da*e);cam.position.setFromSpherical(sph).add(ctl.target)})}
  function fit(reset){if(!vw||!vh)return;R.setPixelRatio(Math.min(devicePixelRatio||1,[2,1.4,1.2,.85][level]));R.setSize(vw,vh,false);cam.aspect=vw/vh;shift();
    if(reset||first){first=false;zoom=1;focus=null;free=null;ctl.target.set(0,0,0);cam.position.setFromSpherical(sph.set(fitDist(),.86,PI/4));ctl.update()}}
  const shift=()=>{cam.setViewOffset(vw,vh,0,Math.round(vh*.055),vw,vh);cam.updateProjectionMatrix()};
  let level=0;try{level=clamp(+sessionStorage.getItem('typhu-muc')||0,0,3)}catch(e){}if(level>=2)sun.shadow.intensity=0;
  const ro=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;vw=w;vh=h;fit();draw()});ro.observe(stage);

  // ---------- chuột ----------
  const ray=new THREE.Raycaster(),mp=new THREE.Vector2();let down=null;
  const pick=e=>{const b=cv.getBoundingClientRect();mp.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mp,cam);const hit=ray.intersectObjects(cells.map(c=>c.g),true).filter(h=>h.object.visible&&!h.object.isSprite).map(h=>{let o=h.object;while(o&&o.parent!==boardG)o=o.parent;return cells.find(c=>c.g===o)});
    return hit.find(c=>c&&c.glow.visible)||hit[0]||null};   // đang chọn ô: nhà của ô không sáng đứng phía trước không cản cú bấm
  cv.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  cv.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||Math.hypot(e.clientX-d[0],e.clientY-d[1])>7)return;const c=pick(e);if(c)opt.onCell(c.i)});
  let hov=0;cv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch'||performance.now()-hov<60)return;hov=performance.now();cv.style.cursor=btn.on&&onBtn(e)||pick(e)?'pointer':'grab'});

  // ---------- nhận trạng thái ----------
  // v: {cells:[{own,ch,lv,fx,pk}], players:[{id,avatar,color,pos,jail,out}], cur, me, phase, bank}
  function update(v){
    v.cells.forEach((o,i)=>{const c=cells[i],st=o.own?o.own+o.ch+o.lv:'';if(c.st!==st){const grow=!fresh&&o.own&&!(c.own===o.own&&c.lv>o.lv);if(c.own!==o.own){c.own=o.own;paint(c)}c.lv=o.lv;c.st=st;build(c,o.own&&{color:o.own,ch:o.ch,lv:o.lv},grow)}setFx(c,o.fx);c.glow.visible=!!o.pk});
    const n=cells.length;while(toks.length>v.players.length)scene.remove(toks.pop().g);
    v.players.forEach((p,i)=>{let t=toks[i];if(t&&t.key!==p.avatar+p.color){scene.remove(t.g);t=null}
      if(!t){t=toks[i]=token(p);t.on=!p.out;const s=spot(t);t.g.position.copy(s.p);t.g.scale.setScalar(s.s)}
      t.on=!p.out;t.g.visible=t.on;const last=t.path.length?t.path[t.path.length-1]:t,jail=!!p.jail;
      if(t.on&&(last.pos!==p.pos||last.jail!==jail)){t.path.push({pos:p.pos,jail,hop:!jail&&!last.jail&&(last.pos+1)%n===p.pos});run(t)}});
    fresh=false;shade2=Math.max(shade2,1);curId=v.phase==='over'?-1:v.cur;settle();
    focus=follow&&!calm&&['moving','landing','buy','card'].includes(v.phase)&&toks[v.cur]?toks[v.cur]:null;strong=v.cur===v.me;
    const b='BANK '+fm(v.bank||0);if(b!==bankTxt){bankTxt=b;bankSign.set(b)}}
  let curId=-1,bankTxt='BANK 0';

  // ---------- vòng lặp vẽ ----------
  let clock=0,last=0,on=false;
  function tick(dt){clock+=dt;if(anims.length)shade2=2;
    for(const a of anims.slice()){a.t+=dt;const t=Math.min(1,a.t/a.dur);a.fn(t);if(t>=1){anims.splice(anims.indexOf(a),1);a.ok()}}
    walk(dt);
    if(hold>0){if(!free&&off.copy(cam.position).sub(ctl.target).distanceTo(from)>d0*.012)goFree();hold-=dt;if(hold<=0&&hold>-1e8){const k=cam.position.distanceTo(ctl.target)/(d0||1);if(Math.abs(k-1)>.02)zoom=clamp(cam.position.distanceTo(ctl.target)/want()*zoom,.25,1.8)}}
    else if(!free){const k=1-Math.exp(-dt*2.8);tgt.copy(focus?focus.g.position:ZERO);if(focus&&!strong)tgt.multiplyScalar(.6);tgt.y=0;off.copy(cam.position).sub(ctl.target);ctl.target.lerp(tgt,k);off.setLength(lerp(off.length(),want(),k));cam.position.copy(ctl.target).add(off)}
    ctl.update();
    btn.tick(dt,ctl.getAzimuthalAngle());money.tick(dt,ctl.getAzimuthalAngle());
    const az=ctl.getAzimuthalAngle(),q=-az/(PI/2);let d=q-quad;d-=Math.round(d/4)*4;if(Math.abs(d)>.62){quad=Math.round(q);cells.forEach(paint)}
    for(const c of cells)if(c.dip>0){c.dip=Math.max(0,c.dip-dt*3);const e=1-c.dip;sink(c,c.dip?-.1*(e<.3?out(e/.3):1-io((e-.3)/.7)):0);shade2=2}
    toks.forEach((t,i)=>{const yaw=t.busy?t.yaw:az;let y=yaw-t.b.rotation.y;y-=Math.round(y/(2*PI))*2*PI;t.b.rotation.y+=y*(1-Math.exp(-dt*14));const me=i===curId;t.ring.scale.setScalar(me?1.12+Math.sin(clock*5)*.07:1);t.b.position.y=me&&!t.busy&&!t.jail&&!calm?Math.abs(Math.sin(clock*4))*.12:0;const y0=t.busy||!cells[t.pos]?0:cells[t.pos].y/t.g.scale.x;t.b.position.y+=y0;t.ring.position.y=.012+y0});
    for(const c of cells){if(c.glow.visible){c.glow.material.opacity=.6+.4*Math.sin(clock*6);c.arrow.position.set(0,(c.lv===3?2.55:1.45)+Math.sin(clock*5)*.12,-.45);c.arrow.rotation.y=clock*2}}
    if(!calm){floaters.forEach((m,i)=>{m.position.y=TOP+.09+Math.sin(clock*2+i)*.05;m.rotation.y=clock*.9+i});
      if(level<2)flags.forEach((m,n)=>{const a=m.geometry.attributes.position,o=m.userData.x;for(let i=0;i<a.count;i++){const x=o[i*3];a.array[i*3+2]=Math.sin(x*13-clock*6+n)*.05*x*2.4}a.needsUpdate=true})}
    if(police){const b=Math.sin(clock*(police.hot?26:7))>0;police.red.material.color.set(b?'#ff2a2a':'#5a1420');police.blue.material.color.set(b?'#14245a':'#3f7bff')}}
  // vẽ một hình; bóng đổ chỉ tính lại khi có vật vừa di chuyển
  function draw(){if(shade2>0&&level<2){shade2--;R.shadowMap.needsUpdate=true}R.render(scene,cam);mid()}
  // máy yếu: giảm độ nét, rồi tắt bóng đổ, rồi giảm nét thêm; vẫn quá chậm thì báo ra ngoài để gợi ý.
  // Dùng trung vị của nhiều hình nên vài lần khựng (lúc dựng cảnh, đổi tab) không bị tính là máy yếu. Mức đã chọn được nhớ trong tab này
  let times=[],warm=3;
  function setLevel(n){level=n;if(n>=2)sun.shadow.intensity=0;fit();shade2=2}
  function quality(dt){if(document.hidden||dt>1.5){times=[];return}if(warm>0){warm-=dt;return}times.push(dt);if(times.length<50&&times.reduce((a,b)=>a+b)<5)return;
    const m=times.sort((a,b)=>a-b)[times.length>>1];times=[];
    if(level===3){if(m>.12&&opt.onSlow){opt.onSlow();warm=1e9}return}
    if(m>.026){setLevel(level===0&&devicePixelRatio<=1.25?2:level+1);warm=2;try{sessionStorage.setItem('typhu-muc',level)}catch(e){}}}
  // có chuyển động (quân đi, xúc xắc, camera, đang giữ chuột / phím) thì vẽ hết tốc độ; bàn đứng yên chỉ cần 30 hình/giây, ở sảnh chờ 15
  const seen=V(0,0,0);let was=false;
  const loop=t=>{if(!on)return;requestAnimationFrame(loop);const lobby=opt.idle&&opt.idle(),busy=!lobby&&(anims.length>0||keys.size>0||hold>0||btn.held||btn.kick>0||seen.distanceToSquared(cam.position)>1e-6),el=t-last;
    if(el<(lobby?64:busy?9.5:31))return;last=t;seen.copy(cam.position);if(busy&&was)quality(el/1000);was=busy;tick(clamp(el/1000,0,.1));draw()};
  function show(v){if(v===on)return;on=v;cv.hidden=!v;cv.style.display=v?'block':'none';if(v){last=performance.now();times=[];shade2=3;requestAnimationFrame(loop)}}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();show(false);opt.onLost&&opt.onLost()});
  cv.addEventListener('webglcontextrestored',()=>{env();show(true);opt.onBack&&opt.onBack()});   // trình duyệt trả lại 3D: vẽ tiếp
  // chữ vẽ bằng phông web: phông tải xong thì vẽ lại
  if(document.fonts)Promise.all([document.fonts.load('800 40px "Baloo 2"','Cờ Tỷ Phú ĐẤT')]).then(()=>{cells.forEach(paint);signs.forEach(s=>s.set());btn.text();money.text()}).catch(()=>{});
  return{setBoard,update,clearTokens,roll,coins,point,view,show,one:v=>{dice[1].visible=!v},setGo:(on,t)=>btn.set(on,t),setFree:()=>goFree(),setMoney:(t,show)=>money.set(t,show),setFollow:v=>{follow=v;if(v){if(free)zoom=1;free=null}else focus=null},
    test:{btn,tick,cam,ctl,scene,toks:()=>toks,cells:()=>cells,frame:draw,stop:()=>{on=false},info:()=>R.info.render,level:()=>level,kit,CHAR}}}
return{create,has:id=>!!CHAR[id]};
})();
