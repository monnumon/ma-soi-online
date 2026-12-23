'use strict';
// ===== LUẬT CHƠI (không đụng tới giao diện, có thể đem sang Node) =====
const CH={
 skye:{n:'Veronica',c:'#4fa9e0',t:'Đánh úp mở màn',d:'Lá hành động đầu tiên của mỗi vòng được đặt úp mặt, trừ khi lượt đầu bạn chọn rút thêm bài.'},
 pins:{n:'Mona',c:'#ec6fa9',t:'Khó bị nhắm bắn',d:'Không thể bị chọn làm mục tiêu bắn nếu người bắn còn mục tiêu hợp lệ khác.'},
 lisa:{n:'Lisa',c:'#a855d8',t:'Khó bị đấm',d:'Không thể bị chọn làm mục tiêu đấm nếu người đấm còn mục tiêu hợp lệ khác.'},
 barrow:{n:'Gamble',c:'#c98a4b',t:'Tích lũy bài trên tay',d:'Đầu mỗi vòng rút 7 lá thay vì 6.'},
 murk:{n:'Bill',c:'#6fc264',t:'Bắn đẩy lùi',d:'Bắn trúng thì đẩy nạn nhân sang toa kề theo hướng bắn, nếu còn toa.'},
 dirge:{n:'Dawn',c:'#eef2f8',t:'Bắn xuyên tầng',d:'Có thể bắn xuyên giữa trong toa và nóc của cùng một toa.'},
 garnet:{n:'Fiona',c:'#e2574c',t:'Cướp đồ trực tiếp',d:'Đấm trúng ai thì cướp ngẫu nhiên 1 món trong chiến lợi phẩm của người đó, thay vì làm món đồ rơi xuống sàn.'}};
const ACT={move:'Di chuyển',climb:'Leo trèo',shoot:'Bắn',rob:'Cướp',punch:'Đấm',marshal:'Báo cảnh sát',bullet:'Đạn'};
// nhiệm vụ riêng: [tên ngắn, số lần cần khi có n người chơi, mô tả]. Đủ số lần thì được thưởng NVT khi tổng kết
const NVT=500,NV={
 skye:['Gọi bắt',()=>2,'Dùng lá Báo cảnh sát khiến cảnh trưởng phát hiện người khác đủ {k} lần. Một lá phát hiện 2 người thì tính 2 lần.'],
 pins:['Né đạn',n=>(n-2)*2,'Kích hoạt năng lực đủ {k} lần: kẻ bắn nhắm được Mona nhưng phải bắn người khác.'],
 lisa:['Né đấm',n=>n-2,'Kích hoạt năng lực đủ {k} lần: kẻ đấm đứng cùng ô với Lisa nhưng phải đấm người khác.'],
 barrow:['Giữ bài',()=>3,'Đủ {k} vòng đặt bài xong mà trên tay vẫn còn từ 3 lá hành động. Lá đạn và lá bị ném đồ không tính.'],
 murk:['Bắn văng',()=>4,'Bắn và đẩy người khác văng sang toa kề đủ {k} lần. Bắn trúng mà không văng thì không tính.'],
 dirge:['Bắn đạn',()=>6,'Bắn hết {k} viên đạn trong ván.'],
 garnet:['Đấm cướp',()=>3,'Kích hoạt năng lực đủ {k} lần: đấm trúng và cướp được đồ.']};
const nvK=(id,n)=>NV[id][1](n),nvD=(id,n)=>NV[id][2].replace('{k}',nvK(id,n));
const LOOT={purse:'túi tiền',gem:'đá quý',box:'két sắt'};
const TURN={N:'Thường',T:'Hầm tối',S:'Đảo chiều',D:'Tăng tốc'};
const EV={
 brake:['Phanh gấp','Ai trên nóc bị hất 1 toa về phía đầu máy'],
 rage:['Cảnh trưởng nổi giận','Ai trên nóc toa của cảnh trưởng trúng đạn, rồi ông ta lùi 1 toa'],
 hook:['Cần cẩu quét nóc','Ai trên nóc bị hất về nóc toa cuối'],
 riot:['Hành khách nổi loạn','Ai ở trong toa bị ném đồ, nhận 1 lá vô dụng vào bộ bài'],
 lone:['Nhặt của rơi','Ai đứng một mình ở một ô nhặt 1 túi tiền tại đó'],
 calm:['Yên ổn','Không có gì xảy ra']};
const ROUNDS=['NNTN','NTNS','NNTNN','DNT','NTDN','NNSN','NTTNN','NDS'];
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
class Game{
 constructor({ids,seed,ask,emit,cars,cash,quest}){
  this.quest=!!quest&&ids.length>2; // bàn 2 người: Mona và Lisa không thể kích hoạt năng lực nên không có nhiệm vụ
  this.old=false; // true: luật Fiona (garnet) bản cũ (móc túi khi cướp), chỉ dùng để dựng lại ván lưu trước khi đổi luật
  this.old3=false; // true: Mona (pins) và Gamble (barrow) chưa hoán đổi kỹ năng (chỉ để dựng lại ván lưu cũ)
  this.r=mulberry(seed);this.ask=ask;this.emit=emit||(async()=>{});
  const n=cars||ids.length;this.last=n;this.marshal=n;this.round=0;this.turn=-1;this.pile=[];this.cur=-1;this.phase='plan';this.active=-1;
  this.loot=Array.from({length:n+1},()=>[[],[]]);
  const val=[250,250,250,300,300,350,400,450,500];
  for(let c=0;c<n;c++){const k=2+this.int(3);for(let i=0;i<k;i++)this.loot[c][0].push({t:'purse',v:this.any(val)});if(this.r()<.6)this.loot[c][0].push({t:'gem',v:500})}
  this.loot[n][0].push({t:'box',v:1000});
  if(cash){ // chia đúng tổng số tiền đã chọn, giữ tỉ lệ giữa túi tiền, đá quý và két sắt
   const all=this.loot.flat(2),sum=()=>all.reduce((s,l)=>s+l.v,0),f=cash/sum(),bags=all.filter(l=>l.t==='purse');
   for(const l of all)l.v=Math.max(50,Math.round(l.v*f/50)*50);
   for(let d=cash-sum();d;){const l=this.any(bags),k=Math.sign(d)*50;if(l.v+k>=50){l.v+=k;d-=k}}
  }
  this.total=this.left();
  this.p=ids.map((id,i)=>({id,i,car:i%2,lvl:0,ammo:6,hits:0,nv:0,loot:[{t:'purse',v:250}],hand:[],deck:[],own:['move','move','climb','climb','shoot','shoot','rob','rob','punch','marshal'],got:[]}));
  const ev=this.mix(['brake','rage','hook','riot','lone','calm']);
  this.rounds=this.mix(ROUNDS).slice(0,5).map((t,i)=>({t:[...t],e:ev[i]}));
 }
 int(n){return Math.floor(this.r()*n)} any(a){return a[this.int(a.length)]}
 mix(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=this.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 name(p){return CH[p.id].n}
 left(){return this.loot.flat(2).reduce((s,l)=>s+l.v,0)}
 money(p){return p.loot.reduce((s,l)=>s+l.v,0)}
 draw(p,k){while(k-->0&&p.deck.length)p.hand.push(p.deck.pop())}
 at(c,l,not){return this.p.filter(q=>q.car===c&&q.lvl===l&&q!==not)}
 async say(m,p){await this.emit('msg',{m,p})}
 async choose(p,type,opts){return opts.length===1&&type!=='plan'?opts[0]:opts[await this.ask(p,type,opts,this)]}
 async run(){
  for(this.round=0;this.round<5;this.round++){
   const R=this.rounds[this.round];this.pile=[];this.cur=-1;this.phase='plan';this.turn=0;
   for(const p of this.p){p.deck=this.mix([...p.own,...p.got]);p.hand=[];p.plan={car:p.car,lvl:p.lvl,took:0};this.draw(p,p.id===(this.old3?'pins':'barrow')?7:6)}
   await this.emit('round',{});
   const n=this.p.length,fwd=[...Array(n)].map((_,i)=>(i+this.round)%n);
   for(this.turn=0;this.turn<R.t.length;this.turn++){
    const t=R.t[this.turn],ord=t==='S'?[fwd[0],...fwd.slice(1).reverse()]:fwd;
    for(const i of ord)for(let k=0;k<(t==='D'?2:1);k++)await this.planOne(this.p[i],t,this.turn===0&&k===0);
   }
   this.phase='act';this.active=-1;this.turn=-1;await this.emit('phase',{});
   for(const p of this.p)if(p.id==='barrow'&&p.hand.filter(c=>!c.startsWith('bullet')).length>=3)await this.tally(p);
   for(this.cur=0;this.cur<this.pile.length;this.cur++){
    const x=this.pile[this.cur];x.down=false;this.active=x.p;
    await this.emit('reveal',x);await this.doCard(this.p[x.p],x.c);
   }
   this.active=-1;this.phase='event';await this.event(R.e);
  }
  this.round=4;this.phase='end';
  const top=Math.min(...this.p.map(p=>p.ammo));
  this.result=this.p.map(p=>({p,loot:this.money(p),bonus:p.ammo===top&&top<6?1000:0,quest:this.quest&&p.nv>=nvK(p.id,this.p.length)?NVT:0})).map(x=>({...x,sum:x.loot+x.bonus+x.quest})).sort((a,b)=>b.sum-a.sum||a.p.hits-b.p.hits);
  await this.emit('end',{});return this.result;
 }
 async planOne(p,t,first){
  this.active=p.i;
  const opts=p.hand.map((c,i)=>({k:'card',c,i})).filter(o=>!o.c.startsWith('bullet'));
  if(p.deck.length)opts.push({k:'draw'});
  if(!opts.length)return this.say('không còn bài để đặt',p);
  const o=await this.choose(p,'plan',opts);
  if(o.k==='draw'){const h=p.hand.length;this.draw(p,3);return this.emit('drew',{p,got:p.hand.slice(h)})}
  p.hand.splice(o.i,1);
  const down=t==='T'||(first&&p.id==='skye');
  this.pile.push({p:p.i,c:o.c,down});
  await this.emit('planned',{p,c:o.c,down});
 }
 // thêm 1 lần vào nhiệm vụ của p
 async tally(p){if(!this.quest||++p.nv!==nvK(p.id,this.p.length))return;await this.fx('quest',{p});await this.say('hoàn thành nhiệm vụ nhân vật',p)}
 fx(k,d){return this.emit('fx',{k,...d})}
 async hurt(p,from,quiet,src='marshal'){const b='bullet:'+(from?from.id:src);p.hits++;p.got.push(b);p.deck.unshift(b);await this.emit('hurt',{p,from,quiet})}
 async law(by){for(const p of this.at(this.marshal,0)){p.lvl=1;await this.fx('law',{p});await this.hurt(p,null,true);await this.say('bị cảnh trưởng bắn và chạy lên nóc',p);if(by&&by!==p&&by.id==='skye')await this.tally(by)}}
 near(c){return[c-1,c+1].filter(x=>x>=0&&x<=this.last)}
 targets(p){
  let a=[];
  if(p.lvl===0)for(const c of this.near(p.car))a.push(...this.at(c,0));
  else for(const d of[-1,1])for(let c=p.car+d;c>=0&&c<=this.last;c+=d){const q=this.at(c,1);if(q.length){a.push(...q);break}}
  if(p.id==='dirge')a.push(...this.at(p.car,1-p.lvl));
  const h=this.old3?'barrow':'pins';const b=a.length>1&&a.some(q=>q.id!==h)?a.filter(q=>q.id!==h):a;this.charm=b.length<a.length?a.find(q=>q.id===h):null;return b;
 }
 robs(p){
  const o=[...new Set(this.loot[p.car][p.lvl].map(l=>l.t))].map(t=>({t}));
  if(p.id==='garnet'&&this.old)for(const q of this.at(p.car,p.lvl,p))if(q.loot.some(l=>l.t==='purse'))o.push({steal:q.i});
  return o;
 }
 take(a,t){const ix=a.map((l,i)=>l.t===t?i:-1).filter(i=>i>=0);return a.splice(this.any(ix),1)[0]}
 async doCard(p,c){
  if(c==='move'){
   const o=(p.lvl?[-3,-2,-1,1,2,3]:[-1,1]).map(d=>p.car+d).filter(x=>x>=0&&x<=this.last).map(car=>({car,lvl:p.lvl}));
   p.car=(await this.choose(p,'move',o)).car;await this.fx('move',{p});await this.say(p.lvl?'chạy trên nóc tới '+this.cn(p.car):'sang '+this.cn(p.car),p);await this.law();
  }else if(c==='climb'){p.lvl=1-p.lvl;await this.fx('climb',{p});await this.say(p.lvl?'leo lên nóc':'chui vào trong toa',p);await this.law()}
  else if(c==='shoot'){
   if(!p.ammo)return this.say('hết đạn',p);
   const o=this.targets(p).map(q=>({q:q.i})),charm=this.charm;if(!o.length)return this.say('không có ai để bắn',p);
   const q=this.p[(await this.choose(p,'shoot',o)).q];p.ammo--;await this.fx('shoot',{p,q,charm});
   await this.hurt(q,p);await this.say('bắn trúng '+this.name(q),p);
   if(p.id==='dirge')await this.tally(p);if(charm&&charm.id==='pins')await this.tally(charm);
   const d=Math.sign(q.car-p.car),to=q.car+d;
   if(p.id==='murk'&&d&&to>=0&&to<=this.last){q.car=to;await this.fx('fling',{q});await this.say('bị đẩy lùi sang '+this.cn(to),q);await this.tally(p);await this.law()}
  }else if(c==='rob'){
   const o=this.robs(p);if(!o.length)return this.say('không có gì để cướp',p);
   const x=await this.choose(p,'rob',o);
   if('steal' in x){const q=this.p[x.steal];const l=this.take(q.loot,'purse');p.loot.push(l);await this.fx('steal',{p,q,l});await this.say('móc túi tiền của '+this.name(q),p)}
   else{const l=this.take(this.loot[p.car][p.lvl],x.t);p.loot.push(l);await this.fx('rob',{p,l});await this.say('lấy được '+LOOT[x.t],p)}
  }else if(c==='punch'){
   let a=this.at(p.car,p.lvl,p),dodge=null; // Lisa chỉ bị đấm khi không còn ai khác cùng ô
   if(a.length>1&&a.some(q=>q.id==='lisa')){dodge=a.find(q=>q.id==='lisa');a=a.filter(q=>q!==dodge)}
   const o=a.map(q=>({q:q.i}));if(!o.length)return this.say('đấm vào không khí',p);
   if(dodge)await this.fx('dodge',{p,q:dodge});
   const q=this.p[(await this.choose(p,'punch',o)).q];
   const l=[...new Set(q.loot.map(l=>l.t))].map(t=>({t}));let m='';
   if(l.length&&p.id==='garnet'&&!this.old){const x=q.loot.splice(this.int(q.loot.length),1)[0];p.loot.push(x);m=', cướp được '+LOOT[x.t];await this.fx('punch',{p,q,l:x,own:true})}
   else if(l.length){const t=(await this.choose(p,'drop',l)).t;const x=this.take(q.loot,t);this.loot[q.car][q.lvl].push(x);m=', rơi '+LOOT[t];await this.fx('punch',{p,q,l:x})}
   else await this.fx('punch',{p,q});
   q.car=(await this.choose(p,'push',this.near(q.car).map(car=>({car,lvl:q.lvl})))).car;await this.fx('fling',{q});
   await this.say('đấm '+this.name(q)+' văng sang '+this.cn(q.car)+m,p);
   if(dodge)await this.tally(dodge);if(p.id==='garnet'&&l.length)await this.tally(p);await this.law();
  }else if(c==='marshal'){
   this.marshal=(await this.choose(p,'marshal',this.near(this.marshal).map(car=>({car,lvl:0})))).car;await this.fx('lawmove',{});
   await this.say('báo cảnh sát, cảnh trưởng đi sang '+this.cn(this.marshal),p);await this.law(p);
  }
 }
 cn(c){return c===this.last?'đầu máy':'toa '+(c+1)}
 async event(e){
  await this.emit('event',{e});const up=this.p.filter(p=>p.lvl);
  if(e==='brake'){up.forEach(p=>p.car=Math.min(this.last,p.car+1));await this.fx('brake',{ps:up})}
  if(e==='hook'){up.forEach(p=>p.car=0);await this.fx('hook',{ps:up})}
  if(e==='riot'){const ps=this.p.filter(p=>!p.lvl);await this.fx('riot',{ps});for(const p of ps)await this.hurt(p,null,true,'pass')}
  if(e==='rage'){const ps=this.at(this.marshal,1);await this.fx('rage',{ps});for(const p of ps)await this.hurt(p,null,true);if(this.marshal>0){this.marshal--;await this.fx('lawmove',{})}await this.law()}
  if(e==='lone')for(const p of this.p){const a=this.loot[p.car][p.lvl];if(!this.at(p.car,p.lvl,p).length&&a.some(l=>l.t==='purse')){const l=this.take(a,'purse');p.loot.push(l);await this.fx('rob',{p,l});await this.say('nhặt được túi tiền',p)}}
  await this.emit('after',{});
 }
}
// ===== BOT: chỉ dùng thông tin công khai và bài của chính nó =====
function worth(g,c,l){return g.loot[c][l].reduce((s,x)=>s+(x.t==='box'?5:x.t==='gem'?2.5:1.6),0)}
function bestCar(g,p,cars,l){let b=cars[0],bs=-99;for(const c of cars){const s=worth(g,c,l)-(l===0&&c===g.marshal?7:0)+(l?worth(g,c,0)*.4:0)+g.r()*1.5;if(s>bs){bs=s;b=c}}return b}
function bot(g,p,type,opts){
 const pick=f=>{let b=0,bs=-1e9;opts.forEach((o,i)=>{const s=f(o)+g.r()*1.2;if(s>bs){bs=s;b=i}});return b};
 const rich=q=>q.loot.length*1.2;
 if(type==='plan'){
  const s=p.plan,here=g.loot[s.car][s.lvl].length-s.took,mates=g.at(s.car,s.lvl,p),ghost={...p,car:s.car,lvl:s.lvl};
  const i=pick(o=>{
   if(o.k==='draw')return new Set(opts.map(x=>x.c)).size<4?4.5:1.5;
   switch(o.c){
    case'rob':return here>0?8+worth(g,s.car,s.lvl)*.4:p.id==='garnet'&&g.old&&mates.length?6:0;
    case'move':return here>0?2.5:5;
    case'climb':return s.lvl?(s.car===g.marshal?-3:worth(g,s.car,0)?6:2.5):(here>0?1:3.5);
    case'shoot':return p.ammo?(g.targets(ghost).filter(q=>q!==p).length?5.5:2):-5;
    case'punch':return mates.length?(p.id==='garnet'&&!g.old&&mates.some(q=>q.loot.length)?9:5.5):1;
    case'marshal':return Math.abs(s.car-g.marshal)===1&&s.lvl===0?1:g.p.some(q=>q!==p&&!q.lvl&&Math.abs(q.car-g.marshal)===1)?5:2.5}});
  const o=opts[i];
  if(o.c==='rob')s.took++;
  if(o.c==='climb'){s.lvl=1-s.lvl;s.took=0}
  if(o.c==='move'){const cs=[];for(let c=0;c<=g.last;c++)if(c!==s.car&&Math.abs(c-s.car)<=(s.lvl?3:1))cs.push(c);s.car=bestCar(g,p,cs,s.lvl);s.took=0}
  return i;
 }
 if(type==='move'){const c=bestCar(g,p,opts.map(o=>o.car),p.lvl);return opts.findIndex(o=>o.car===c)}
 if(type==='marshal')return pick(o=>g.at(o.car,0,p).length*3-(p.car===o.car&&!p.lvl?9:0));
 if(type==='shoot'||type==='punch')return pick(o=>rich(g.p[o.q]));
 if(type==='rob')return pick(o=>'steal' in o?3.4:{box:10,gem:5,purse:3}[o.t]);
 if(type==='drop')return pick(o=>({box:10,gem:5,purse:3})[o.t]);
 if(type==='push')return pick(o=>!o.lvl&&o.car===g.marshal?5:0);
 return 0;
}

module.exports = { Game, bot, CH, ACT, NV, nvK };
