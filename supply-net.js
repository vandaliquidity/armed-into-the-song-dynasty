'use strict';
// v0.75 (t268) built supply and trade network. Supply no longer flows by itself along town-to-town roads: Qinghe's
// depot, the player's own towns and the posts, camps and waystations the player builds on map tiles are the nodes,
// and two nodes are linked when an overland march between them (tile path, including paved roads, enemy towns block) is within the longer of
// their reaches. Towns relay 5 move, supply posts 8, camps 12, waystations 9 (trade only).
//  - SUPP = own towns joined to the depot + allied Song towns (they keep their own magazines).
//  - an army is supplied on any tile within reach of a joined node (post 8, camp 12, town 7, depot 8) or 4 of a Song town.
//  - trade routes run between market towns (or chartered Song towns) joined through towns and waystations only.
//  - posts cost silver/timber, have upkeep each season and a guard (garrison slot) that can be raised twice.
//  - a cut post (raiders, see raid-tiles.js) stops relaying until rebuilt.
// Lines are drawn only as this built network, on the Supply and Trade layers. Old saves get posts placed along the
// roads their supplied towns and trade routes used to run on (snMigrate), so nothing that was supplied is cut.
const SN={V:'t268',legacy:0,sig:'',s:null,t:null,field:null,fsig:'',paths:new Map(),spr:new Map(),ver:0};
const SN_K={
  post:{zh:'补给站',en:'Supply post',ic:'⛺',cost:{silver:60,timber:40},up:{silver:3},link:12,arm:8,vis:5,gar:30,net:'s',
    d:{zh:'延伸补给线：相距12程内互相接济，周围8程内的部曲有粮。',en:'Extends the supply line: links to nodes within 12 move and feeds bands within 8.'}},
  camp:{zh:'营寨',en:'Supply camp',ic:'🏕',cost:{silver:120,timber:80,stone:30},up:{silver:6,grain:4},link:16,arm:12,vis:7,gar:80,net:'s',
    d:{zh:'大营：相距16程内接济，周围12程内的部曲有粮，守兵更多。',en:'A large camp: links within 16 move, feeds bands within 12, a stronger guard.'}},
  way:{zh:'驿站',en:'Waystation',ic:'🐫',cost:{silver:50,timber:40},up:{silver:2},link:12,arm:0,vis:4,gar:20,net:'t',
    d:{zh:'商队歇脚之所：相距12程内的市镇与驿站连成商路。',en:'A caravan stop: market towns and waystations within 12 move join into trade routes.'}}};
const SN_TOWN={link:7,arm:7,vis:4},SN_HOME={link:8,arm:8,vis:5},SN_SONG_ARM=4,SN_MAXL=16,SN_MAXA=12;
const SN_GUARD={cost:{silver:40,grain:40},up:{silver:2},max:2};
function snState(){if(!CG)return null;if(!CG.sn){CG.sn={v:1,posts:[],nid:1};snMigrate();}return CG.sn;}
function snPost(id){const S=snState();return S&&S.posts.find(p=>p.id===id);}
function snPostAt(t){const S=snState();return S&&S.posts.find(p=>p.t===t);}
function snEnemyTiles(){const B=new Set();for(const id in CG.T){const o=CG.T[id].own;if(o==='xia'||o==='jin'){const t=TL.town[id];if(t!=null)B.add(t);}}return B;}
function snGuard(p){return Math.round(SN_K[p.k].gar*(1+(p.lv||0)));}
function snUp(p){const o={...SN_K[p.k].up};if(p.lv)o.silver=(o.silver||0)+SN_GUARD.up.silver*p.lv;return o;}
// ------------------------------------------------------------------ the graph
function snNodes(net){const N=[];const add=(key,t,r,kind,extra)=>{if(t==null)return;N.push({key,t,link:r.link,arm:r.arm||0,vis:r.vis||0,kind,...extra});};
  add('T:'+HOME,TL.town[HOME],SN_HOME,'home',{id:HOME});
  for(const id in CG.T)if(id!==HOME&&CG.T[id].own==='qh')add('T:'+id,TL.town[id],SN_TOWN,'town',{id});
  for(const p of CG.sn.posts){if(p.cut)continue;const K=SN_K[p.k];if(K.net!==net)continue;add('P:'+p.id,p.t,K,p.k,{pid:p.id});}
  if(net==='t')for(const id in CG.T)if(CG.T[id].own==='song')add('S:'+id,TL.town[id],{link:SN_TOWN.link},'song',{id,end:1});
  return N;}
function snGraph(net){const N=snNodes(net),at=new Map();N.forEach((n,i)=>{if(!at.has(n.t))at.set(n.t,[]);at.get(n.t).push(i);});const blk=snEnemyTiles(),E=N.map(()=>[]);
  N.forEach((n,i)=>{const lim=Math.max(n.link,SN_MAXL);tlReach([n.t],lim,(t,c)=>{const js=at.get(t);if(js)for(const j of js){if(j===i)continue;if(c<=Math.max(n.link,N[j].link)+1e-6){if(!E[i].some(e=>e.j===j))E[i].push({j,c});if(!E[j].some(e=>e.j===i))E[j].push({j:i,c});}}},blk);});
  const conn=new Set();if(net==='s'){const q=[0];conn.add(0);while(q.length){const i=q.shift();for(const e of E[i])if(!conn.has(e.j)){conn.add(e.j);q.push(e.j);}}}
  return {N,E,conn};}
function snSig(){let s=(CG.turn||0)+'|';for(const id in CG.T){const o=CG.T[id].own;if(o==='qh'||o==='xia'||o==='jin')s+=id[0]+id.length+o[0];}for(const p of CG.sn.posts)s+=`;${p.id}${p.k[0]}${p.t}${p.cut?'x':''}`;return s;}
function snCompute(force){if(!CG||!tlEnsure())return;snState();const sig=snSig();if(!force&&sig===SN.sig&&SN.s)return;SN.sig=sig;SN.ver++;
  SN.s=snGraph('s');SN.t=snGraph('t');SN.field=null;}
function snConnTowns(){snCompute();const out=new Set();for(const i of SN.s.conn){const n=SN.s.N[i];if(n.id)out.add(n.id);}return out;}
function snPostLinked(p){snCompute();const i=SN.s.N.findIndex(n=>n.pid===p.id);if(i>=0)return SN.s.conn.has(i);if(SN_K[p.k].net==='t'){const j=SN.t.N.findIndex(n=>n.pid===p.id);return j>=0&&SN.t.E[j].length>0;}return false;}
// army supply field: multi-source Dijkstra where each source starts at (max reach - its reach)
function snField(){snCompute();if(SN.field&&SN.fsig===SN.sig)return SN.field;const W=TL.W,Hh=TL.H,f=new Uint8Array(W*Hh),G=new Float32Array(W*Hh).fill(1e9),H=tlHeap(),blk=snEnemyTiles();
  const src=(t,arm)=>{if(t==null||arm<=0)return;const g0=SN_MAXA-arm;if(g0<G[t]){G[t]=g0;H.push(g0,t);}};
  for(const i of SN.s.conn){const n=SN.s.N[i];src(n.t,n.arm);}
  for(const id in CG.T)if(CG.T[id].own==='song')src(TL.town[id],SN_SONG_ARM);
  while(H.size){const t=H.pop(),gt=G[t];if(f[t])continue;if(gt>SN_MAXA+1e-6)continue;f[t]=1;tlNb(t,(m,mul)=>{if(blk.has(m)||!tlPass(m))return;const c=gt+tlMoveCost(m)*mul;if(c<=SN_MAXA+1e-6&&c<G[m]-1e-6){G[m]=c;H.push(c,m);}});}
  SN.field=f;SN.fsig=SN.sig;return f;}
function snTileSupplied(t){if(!CG||!tlEnsure()||t==null)return false;return !!snField()[t];}
// ------------------------------------------------------------------ supply, armies, trade
{const old=campRefresh;campRefresh=function(){const r=old.apply(this,arguments);try{if(CG&&tlEnsure()&&!SN.legacy){snState();snCompute();
  const S=new Set([HOME]);for(const id of snConnTowns())S.add(id);for(const id in CG.T)if(CG.T[id].own==='song')S.add(id);SUPP=S;ROUTES=tradeRoutes();if(typeof MP!=='undefined')MP.ver++;}}catch(e){console.error('sn refresh',e);}return r;};}
{const old=armySupplied;armySupplied=function(a){if(!CG||SN.legacy||!tlEnsure())return old.apply(this,arguments);try{snState();return snTileSupplied(tlArmyTile(a));}catch(e){return old.apply(this,arguments);}};}
// pairs of trade endpoints joined through towns and waystations (Song towns are endpoints only)
function snTradePairs(){snCompute();const G=SN.t,out=[],seen=new Set();
  G.N.forEach((n,i)=>{if(!n.id)return;const vis=new Set([i]),q=[i];while(q.length){const k=q.shift();for(const e of G.E[k]){if(vis.has(e.j))continue;vis.add(e.j);const m=G.N[e.j];
    if(m.id){const key=[n.id,m.id].sort().join('|');if(!seen.has(key)){seen.add(key);out.push([n.id,m.id]);}if(m.kind==='town'||m.kind==='home'||m.end)continue;}
    if(!m.end)q.push(e.j);}}});return out;}
function snWithPairs(fn){const L=CL.links;CL.links=snTradePairs();try{return fn();}finally{CL.links=L;}}
{const old=tradeRoutes;tradeRoutes=function(){if(!CG||SN.legacy||!tlEnsure()||!CG.sn)return old.apply(this,arguments);return snWithPairs(()=>old.apply(this,arguments));};}
if(typeof mlCharters==='function'){const old=mlCharters;mlCharters=function(){if(!CG||SN.legacy||!CG.sn)return old.apply(this,arguments);return snWithPairs(()=>old.apply(this,arguments));};}
if(typeof mlSongRoads==='function')mlSongRoads=function(){return [];};
// ------------------------------------------------------------------ building
function snCanBuild(k,t){const K=SN_K[k];if(!K||!CG||!tlEnsure())return {ok:false,why:['未知','unknown']};
  if(t==null||!tlPass(t))return {ok:false,why:['此处不可通行','impassable ground']};
  if(TL.tt.has(t))return {ok:false,why:['城邑之地','a settlement stands here']};
  if(snPostAt(t))return {ok:false,why:['已有营建','already built']};
  if(snEnemyTiles().has(t))return {ok:false,why:['敌境','enemy ground']};
  snCompute();const G=K.net==='s'?SN.s:SN.t;let best=1e9;const tiles=new Map();G.N.forEach((n,i)=>{if(n.end)return;if(K.net==='s'&&!G.conn.has(i))return;tiles.set(n.t,Math.max(n.link,K.link));});
  tlReach([t],SN_MAXL,(x,c)=>{const L=tiles.get(x);if(L!=null&&c<=L+1e-6&&c<best)best=c;},snEnemyTiles());
  if(best>=1e9)return {ok:false,why:K.net==='s'?['须在已通补给的城邑或营站附近','must be within reach of a joined town or post']:['须在自家城邑或驿站附近','must be within reach of your town or a waystation']};
  if(!canAfford(K.cost))return {ok:false,why:['钱粮不足','not enough resources'],near:best};
  return {ok:true,near:best};}
function snCostTxt(c){const N={silver:['银','silver'],timber:['木','timber'],stone:['石','stone'],grain:['粮','grain'],iron:['铁','iron']};return Object.entries(c).map(([k,v])=>`${Ts((N[k]||[k,k])[0],(N[k]||[k,k])[1])} ${v}`).join(' · ');}
function snBuild(k,t,free){const S=snState(),c=free?{ok:true}:snCanBuild(k,t);if(!c.ok)return false;if(!free)pay(SN_K[k].cost);
  const p={id:S.nid++,k,t,lv:0,cut:0,built:CG.turn||0};if(free)p.mig=1;S.posts.push(p);SN.sig='';
  if(!free){cgLog(SN_K[k].ic,Ts(`营建${SN_K[k].zh}`,`Built a ${SN_K[k].en.toLowerCase()}`));sfx('build');campRefresh();}return p;}
function snRaise(id){const p=snPost(id);if(!p||p.cut||(p.lv||0)>=SN_GUARD.max||!canAfford(SN_GUARD.cost))return false;pay(SN_GUARD.cost);p.lv=(p.lv||0)+1;cgLog('🛡',Ts(`${SN_K[p.k].zh}增派守兵（${snGuard(p)}人）`,`${SN_K[p.k].en}: guard raised to ${snGuard(p)} men`));sfx('ui');campRefresh();return true;}
function snRebuildCost(p){const o={};for(const [k,v] of Object.entries(SN_K[p.k].cost))o[k]=Math.ceil(v/2);return o;}
function snRebuild(id){const p=snPost(id);if(!p||!p.cut)return false;const c=snRebuildCost(p);if(!canAfford(c))return false;pay(c);p.cut=0;p.lv=0;cgLog(SN_K[p.k].ic,Ts(`重建${SN_K[p.k].zh}`,`Rebuilt the ${SN_K[p.k].en.toLowerCase()}`));SN.sig='';campRefresh();return true;}
function snRemove(id){const S=snState(),i=S.posts.findIndex(p=>p.id===id);if(i<0)return false;const p=S.posts[i];S.posts.splice(i,1);cgLog('✕',Ts(`拆除${SN_K[p.k].zh}`,`Dismantled the ${SN_K[p.k].en.toLowerCase()}`));SN.sig='';campRefresh();return true;}
// upkeep every season
function snUpkeep(lines){const S=snState();if(!S||!S.posts.length)return null;const tot={};for(const p of S.posts){if(p.cut)continue;for(const [k,v] of Object.entries(snUp(p)))tot[k]=(tot[k]||0)+v;}
  for(const [k,v] of Object.entries(tot))CAMP.res[k]=Math.max(0,(CAMP.res[k]||0)-v);
  if(lines&&Object.keys(tot).length)lines.push(['⛺',Ts(`营站用度：${snCostTxt(tot)}`,`Posts upkeep: ${snCostTxt(tot)}`)]);return tot;}
{const old=endTurn;endTurn=function(){const r=old.apply(this,arguments);try{if(CG&&CG.sn)snUpkeep(CG.lastRep?.lines);}catch(e){console.error(e);}return r;};}
// ------------------------------------------------------------------ migration of older saves (and the opening map)
function snLegacySupp(){const S=new Set([HOME]),q=[HOME];while(q.length){const a=q.shift();for(const b of CADJ[a]||[]){if(S.has(b))continue;const o=CG.T[b].own;if(o==='qh'||o==='song'){S.add(b);q.push(b);}}}return S;}
// walk the tile path from a joined node toward 'to', dropping a post wherever the next stretch would outrun the reach
function snBridge(k,from,to){const K=SN_K[k],p=tlPath(from,to,snEnemyTiles());if(!p||!p.length)return 0;let last=from,acc=0,n=0,cand=null;const tiles=[from,...p];
  for(let i=1;i<tiles.length;i++){acc+=tlStepCost(tiles[i-1],tiles[i]);const t=tiles[i];
    if(i===tiles.length-1)break;
    const okTile=!TL.tt.has(t)&&tlPass(t)&&!snPostAt(t);if(acc<=K.link-1&&okTile)cand={t,acc};
    if(acc>K.link-1){if(!cand){acc=0;cand=null;continue;}snBuild(k,cand.t,true);n++;const rest=acc-cand.acc;acc=rest;cand=null;last=t;if(n>20)return n;}}
  if(cand&&acc>K.link-1){snBuild(k,cand.t,true);n++;}
  return n;}
function snMigrate(){if(!CG||!tlEnsure())return;const S=CG.sn;SN.legacy=1;let oldSupp,oldRoutes=[];try{oldSupp=snLegacySupp();oldRoutes=(tradeRoutes()||[]).map(r=>[r.a,r.b]);}finally{SN.legacy=0;}
  SN.sig='';let placed=0;
  for(let guard=0;guard<30;guard++){snCompute(true);const conn=snConnTowns();const miss=[...oldSupp].filter(id=>CG.T[id].own==='qh'&&!conn.has(id));if(!miss.length)break;
    const id=miss[0],t=TL.town[id];let best=null,bc=1e9;for(const i of SN.s.conn){const n=SN.s.N[i];const p=tlPath(n.t,t,snEnemyTiles());if(p&&p.cost<bc){bc=p.cost;best=n.t;}}
    if(best==null)break;const n=snBridge('post',best,t);placed+=n;if(!n){oldSupp.delete(id);}}
  for(let guard=0;guard<30;guard++){snCompute(true);const have=new Set(snTradePairs().map(x=>x.slice().sort().join('|')));const miss=oldRoutes.filter(x=>!have.has(x.slice().sort().join('|')));if(!miss.length)break;
    const [a,b]=miss[0];const n=snBridge('way',TL.town[a],TL.town[b]);placed+=n;if(!n)oldRoutes.splice(oldRoutes.indexOf(miss[0]),1);}
  S.mig={turn:CG.turn||0,placed};SN.sig='';if(placed&&CG.log)cgLog('⛺',Ts(`勘定补给线：沿旧路设营站${placed}处`,`Supply lines surveyed: ${placed} posts set on the old roads`));}
// ------------------------------------------------------------------ drawing: post sprites
const SN_ART={images:{},started:false,failed:new Set()};
function snArtLoad(){if(SN_ART.started)return;SN_ART.started=true;for(const k of ['post','camp','way']){if(SN_ART.images[k])continue;const im=new Image();im.decoding='async';im.onload=()=>{const c=mkCanvas(im.naturalWidth,im.naturalHeight),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>90){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}SN_ART.images[k]={im,rect:[x0,y0,x1-x0+1,y1-y0+1]};SN.spr.clear();if(typeof MP!=='undefined')MP.ver++;};im.onerror=()=>SN_ART.failed.add(k);im.src='assets/song/map-'+k+'-v098.webp';}}
function snSprite(k,cut,px){snArtLoad();const key='song98:'+k+(cut?'x':'')+px;let c=SN.spr.get(key);if(c)return c;
 const art=SN_ART.images[k];if(art){const W=Math.ceil(px*2.7),H=Math.ceil(px*2.7);c=mkCanvas(W,H);const g=c.getContext('2d'),r=art.rect,scale=Math.min(px*2.35/r[2],px*2.35/r[3]),w=r[2]*scale,h=r[3]*scale;if(cut)g.filter='grayscale(.8) brightness(.62)';g.drawImage(art.im,...r,(W-w)/2,H*.72+px*.12-h,w,h);g.filter='none';if(cut){g.strokeStyle='#af5b3b';g.lineWidth=Math.max(1,px*.045);g.beginPath();g.moveTo(W/2-5,H*.72-5);g.lineTo(W/2+5,H*.72+4);g.moveTo(W/2+5,H*.72-5);g.lineTo(W/2-5,H*.72+4);g.stroke();}SN.spr.set(key,c);return c;}
 const W=Math.ceil(px*2.7),H=Math.ceil(px*2.7);c=mkCanvas(W,H);const g=c.getContext('2d');g.translate(W/2,H*.72);g.scale(px/40,px/40);
 const poly=(P,col)=>{g.fillStyle=col;g.beginPath();P.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();};
 const slate=cut?'#494841':'#495a5a',wall=cut?'#746c5c':'#dbcfad',wood=cut?'#453c31':'#775437';
 g.fillStyle='#292d242f';g.beginPath();g.ellipse(3,6,k==='camp'?43:35,13,0,0,TAU);g.fill();
 poly([[-38,-4],[-18,-15],[38,-4],[18,15]],'#998c70');poly([[-38,-4],[18,15],[18,18],[-38,-1]],'#706956');
 const hall=(x,y,w,h)=>{poly([[x-w/2,y-5],[x+w/2,y+2],[x+w/2,y-h],[x-w/2,y-h-7]],wall);poly([[x+w/2,y+2],[x+w/2+9,y-4],[x+w/2+9,y-h-6],[x+w/2,y-h]],'#a99b7d');
  g.fillStyle=wood;for(const xx of [x-w/2+1,x+w/2-2])g.fillRect(xx,y-h-5,2,h+4);g.fillRect(x-4,y-h+7,8,h-5);g.fillStyle='#302d23';g.fillRect(x-2.5,y-h+9,5,h-9);
  for(const xx of [x-w*.3,x+w*.25]){g.fillStyle='#5a5b4a';g.fillRect(xx-3,y-h+9,6,6);g.strokeStyle='#b2a183';g.lineWidth=.6;g.strokeRect(xx-3,y-h+9,6,6);}
  const top=y-h-8;poly([[x-w/2-7,top+3],[x-2,top-9],[x+w/2+13,top-2],[x+w/2+8,top+7]],slate);poly([[x-w/2-7,top+3],[x+w/2+8,top+7],[x+w/2+12,top+3],[x+w/2+9,top+10],[x-w/2-4,top+6]],'#344342');
  g.strokeStyle='#87968a';g.lineWidth=.65;for(let i=0;i<8;i++){const u=i/7;g.beginPath();g.moveTo(x-w/2+u*w,top+3+u*4);g.lineTo(x-2+u*(w/2+11),top-8+u*6);g.stroke();}
  g.strokeStyle='#b6b398';g.lineWidth=1;g.beginPath();g.moveTo(x-w/2-6,top+3);g.lineTo(x+w/2+9,top+7);g.stroke();g.fillStyle='#443d2d';g.fillRect(x-6,y-h+2,12,4);g.fillStyle='#cfc19a';g.fillRect(x-4,y-h+3,8,1);
 };
 const sacks=(x,y,n)=>{for(let i=0;i<n;i++){const xx=x+(i%3)*5,yy=y-Math.floor(i/3)*4;g.fillStyle=cut?'#716752':['#c6b487','#ac986b','#d4c29a'][i%3];g.beginPath();g.ellipse(xx,yy-3,3.7,4.2,-.18,0,TAU);g.fill();g.strokeStyle='#81734d';g.lineWidth=.5;g.stroke();g.fillStyle='#746444';g.fillRect(xx-1,yy-7,2,1);}};
 const rail=(x,y,n)=>{g.strokeStyle=wood;g.lineWidth=1;g.beginPath();g.moveTo(x,y-5);g.lineTo(x+n*5,y-1);g.stroke();for(let i=0;i<=n;i++){g.fillStyle=wood;g.fillRect(x+i*5,y-12+i*.4,1.8,13);}};
 if(k==='camp'){hall(1,-10,39,22);hall(-22,1,18,12);rail(-35,3,12);g.fillStyle=wood;g.fillRect(24,-31,3,34);g.fillRect(36,-30,3,33);poly([[21,-31],[30,-38],[42,-31],[38,-27],[23,-27]],slate);sacks(2,8,5);}
 else if(k==='post'){hall(-2,-1,43,22);sacks(-26,4,6);rail(20,4,3);g.fillStyle='#806440';g.fillRect(23,-3,11,3);g.fillStyle='#d0be91';g.fillRect(25,-11,7,8);g.strokeStyle='#685237';g.strokeRect(25,-11,7,8);}
 else{hall(-9,-4,37,19);g.fillStyle=wood;g.fillRect(14,-13,2,20);g.fillRect(33,-8,2,19);poly([[9,-13],[31,-8],[39,-13],[19,-19]],cut?'#625b49':'#b89b64');g.strokeStyle='#dbcca4';g.lineWidth=1;g.beginPath();g.moveTo(10,-13);g.lineTo(32,-8);g.stroke();sacks(17,6,4);
  g.fillStyle='#805b39';g.fillRect(-24,6,20,5);g.strokeStyle='#40372a';g.lineWidth=1.4;for(const xx of [-20,-7]){g.beginPath();g.arc(xx,12,3.5,0,TAU);g.stroke();}g.beginPath();g.moveTo(-5,6);g.lineTo(5,10);g.stroke();}
 if(!cut){const x=k==='camp'?-33:31,y=-17;g.strokeStyle='#443e2c';g.lineWidth=1.1;g.beginPath();g.moveTo(x,4);g.lineTo(x,y-35);g.stroke();poly([[x,y-35],[x+11,y-33],[x+11,y-19],[x,y-21]],k==='way'?'#bb9b48':'#8f392e');g.fillStyle='#ead7a1';g.font='bold 8px serif';g.textAlign='center';g.fillText(k==='way'?'驛':'宋',x+5.5,y-24);}
 else{g.strokeStyle='#a95b3d';g.lineWidth=2;g.beginPath();g.moveTo(-7,-1);g.lineTo(7,9);g.moveTo(7,-1);g.lineTo(-7,9);g.stroke();}
 SN.spr.set(key,c);return c;
}
function snPostScreen(p){const q=tlXY(p.t);return c2s(q.x,q.y);}
function snDrawPosts(g){const S=CG&&CG.sn;if(!S||!S.posts.length)return;const sc=iconScale(),px=Math.round(27*sc*2)/2;
  for(const p of S.posts){const s=snPostScreen(p);if(s.x<-40||s.y<-40||s.x>VW+40||s.y>VH+40)continue;const c=snSprite(p.k,p.cut,px*(p.k==='camp'?1.25:1));g.drawImage(c,Math.round(s.x-c.width/2),Math.round(s.y-c.height*.72));
    if(CSEL&&CSEL.post===p.id){g.strokeStyle='#ffe07a';g.lineWidth=2;g.setLineDash([4,3]);g.beginPath();g.ellipse(s.x,s.y,22*sc,10*sc,0,0,TAU);g.stroke();g.setLineDash([]);}
    if(CC.z>.7&&!p.cut&&!snPostLinked(p)){mlTag(g,Tz('未接通','not joined'),s.x,s.y+16*sc,'rgba(120,60,20,.9)','#ffe0c0',9*sc);}}}
function snDrawMap(g){try{snCompute();snDrawPosts(g);}catch(e){console.error('sn draw',e);}}
// network edges follow the tile path between the two nodes
function snEdgePts(a,b){const k=a<b?a+'>'+b:b+'>'+a;let P=SN.paths.get(k);if(!P){const p=tlPath(a,b,snEnemyTiles());P=p?[a,...p].map(tlXY):[tlXY(a),tlXY(b)];if(a>b)P.reverse();SN.paths.set(k,P);if(SN.paths.size>600)SN.paths.clear();}return a<b?P:P.slice().reverse();}
function snStroke(g,P,col,w,dash){const pts=P.map(p=>c2s(p.x,p.y));g.lineCap='round';g.lineJoin='round';g.setLineDash([]);g.strokeStyle='rgba(20,30,10,.6)';g.lineWidth=w+3;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();
  g.strokeStyle=col;g.lineWidth=w;if(dash)g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.setLineDash([]);return pts;}
function snDrawNet(g,G,sel,col,w){const done=new Set();G.E.forEach((es,i)=>{for(const e of es){if(e.j<i)continue;if(sel&&!sel(i,e.j))continue;const k=i+'-'+e.j;if(done.has(k))continue;done.add(k);snStroke(g,snEdgePts(G.N[i].t,G.N[e.j].t),col(i,e.j),w);}});}
// Supply layer: the field of supplied ground, the joined network solid, unjoined pieces dashed, cut-off towns and armies
function snSupplyCanvas(){const f=snField(),k='sf'+SN.fsig;if(SN.fc&&SN.fc.k===k)return SN.fc.c;const W=TL.W,H=TL.H,c=mkCanvas(W,H),g=c.getContext('2d'),im=g.createImageData(W,H);
  for(let t=0;t<W*H;t++)if(f[t]){const o=t*4;im.data[o]=90;im.data[o+1]=175;im.data[o+2]=70;im.data[o+3]=78;}g.putImageData(im,0,0);SN.fc={k,c};return c;}
mlDrawSupply=function(g,sc){snCompute();const c=snSupplyCanvas(),o=c2s(0,0);g.save();g.imageSmoothingEnabled=true;g.drawImage(c,o.x,o.y,TL.W*TL.S*CC.z,TL.H*TL.S*CC.z);g.restore();
  const G=SN.s;snDrawNet(g,G,null,(i,j)=>G.conn.has(i)&&G.conn.has(j)?'#9fe07a':'rgba(230,200,120,.85)',4*sc);
  G.N.forEach((n,i)=>{if(n.kind!=='post'&&n.kind!=='camp')return;const s=c2s(tlXY(n.t).x,tlXY(n.t).y);g.strokeStyle=G.conn.has(i)?'rgba(150,230,110,.7)':'rgba(230,160,90,.7)';g.lineWidth=1.5*sc;g.setLineDash([3,4]);
    g.beginPath();g.arc(s.x,s.y,n.arm*TL.S*CC.z*.92,0,TAU);g.stroke();g.setLineDash([]);});
  const h=mlScr(HOME);mlTag(g,Tz('粮台 · 补给之源','Depot · supply source'),h.x,h.y+42*sc,'rgba(40,90,40,.95)','#fff',11*sc);
  for(const id of mlCut()){if(!CT[id])continue;const q=mlScr(id);g.strokeStyle='#ff6a50';g.lineWidth=3*sc;g.setLineDash([5,4]);g.beginPath();g.arc(q.x,q.y,26*sc,0,TAU);g.stroke();g.setLineDash([]);mlTag(g,`✕ ${Tz('补给断绝','Cut off')}`,q.x,q.y+40*sc,'rgba(150,30,16,.95)','#fff',11*sc);}
  for(const a of CG.armies||[])if(!armySupplied(a)){const p=armyScreen(a);mlTag(g,`✕ ${Tz('无粮','unsupplied')}`,p.x,p.y+14*sc,'rgba(150,30,16,.95)','#fff',10*sc);}
  for(const p of CG.sn.posts)if(p.cut){const s=snPostScreen(p);mlTag(g,`✕ ${Tz('营站被毁','post cut')}`,s.x,s.y+18*sc,'rgba(150,30,16,.95)','#fff',10*sc);}};
// Trade layer: the built trade network, routes and their values along it
function snRoutePts(a,b){const G=SN.t,ia=G.N.findIndex(n=>n.id===a),ib=G.N.findIndex(n=>n.id===b);if(ia<0||ib<0)return [tlXY(TL.town[a]),tlXY(TL.town[b])];
  const prev=new Map([[ia,-1]]),q=[ia];while(q.length){const k=q.shift();if(k===ib)break;for(const e of G.E[k]){if(prev.has(e.j))continue;const m=G.N[e.j];if(m.id&&e.j!==ib)continue;prev.set(e.j,k);q.push(e.j);}}
  if(!prev.has(ib))return [tlXY(TL.town[a]),tlXY(TL.town[b])];const chain=[];for(let k=ib;k!==-1;k=prev.get(k))chain.push(k);chain.reverse();let P=[];for(let i=1;i<chain.length;i++){const s=snEdgePts(G.N[chain[i-1]].t,G.N[chain[i]].t);P=P.concat(i>1?s.slice(1):s);}return P;}
mlDrawTrade=function(g,sc){snCompute();const G=SN.t;snDrawNet(g,G,(i,j)=>!(G.N[i].end&&G.N[j].end),()=>'rgba(205,170,100,.75)',2.5*sc);
  for(const r of mlCharters()){const P=snRoutePts(r.a,r.b),m=c2s(P[P.length>>1].x,P[P.length>>1].y);snStroke(g,P,'rgba(255,215,110,.9)',2.5*sc,[8,6]);mlTag(g,`${Tz('可通商','charter')} +🪙${r.v}`,m.x,m.y,'rgba(60,40,10,.9)','#ffe7a0',10*sc);}
  for(const r of ROUTES){const bad=r.choke&&r.choke.length,P=snRoutePts(r.a,r.b);r._pts=P;snStroke(g,P,bad?'#e0502c':(r.blk?SF_DEF[r.blk].col:'#ffd25a'),(3+Math.min(6,r.v/6))*sc);const m=c2s(P[P.length>>1].x,P[P.length>>1].y);
    mlTag(g,`🪙${r.v}${r.mul&&Math.abs(r.mul-1)>.01?` ×${r.mul.toFixed(2)}`:''}`,m.x,m.y,'rgba(30,18,10,.92)',bad?'#ffb0a0':'#ffe7a0',11*sc);}
  for(const n of G.N)if(n.kind==='way'){const s=c2s(tlXY(n.t).x,tlXY(n.t).y);g.strokeStyle='rgba(255,215,110,.55)';g.lineWidth=1.5*sc;g.setLineDash([3,4]);g.beginPath();g.arc(s.x,s.y,n.link*TL.S*CC.z*.92,0,TAU);g.stroke();g.setLineDash([]);}};
// caravans walk the route along the network instead of a curve between the two towns
function snPolyAt(P,k){let L=0;const seg=[];for(let i=1;i<P.length;i++){const d=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);seg.push(d);L+=d;}let d=k*L;for(let i=0;i<seg.length;i++){if(d<=seg[i]){const u=seg[i]?d/seg[i]:0;return {x:lerp(P[i].x,P[i+1].x,u),y:lerp(P[i].y,P[i+1].y,u),a:Math.atan2(P[i+1].y-P[i].y,P[i+1].x-P[i].x)};}d-=seg[i];}const n=P.length-1;return {x:P[n].x,y:P[n].y,a:0};}
{const old=drawCaravans;drawCaravans=function(g){if(!CG||SN.legacy||!CG.sn||!TL.ready)return old.apply(this,arguments);const R=ROUTES;ROUTES=[];try{old.apply(this,arguments);}finally{ROUTES=R;}
  try{snCompute();const sc=iconScale();for(const r of R){const P=r._pts||(r._pts=snRoutePts(r.a,r.b));if(P.length<2)continue;const n=1+Math.min(2,Math.floor(r.v/25));for(let i=0;i<n;i++){let k=(CTIME*.05+i/n+(r.a.length*.13))%1;const back=(Math.floor(CTIME*.05+i/n+(r.a.length*.13))%2)===1;if(back)k=1-k;
    const q=snPolyAt(P,k),s=c2s(q.x,q.y);if(s.x<-30||s.y<-30||s.x>VW+30||s.y>VH+30)continue;if(!sprUnit('oxcart',s.x,s.y,7*sc,back?q.a+Math.PI:q.a,Math.floor(CTIME*6+i)%4)){g.fillStyle='#8a5a20';g.fillRect(s.x-3,s.y-3,6,6);}}}}catch(e){console.error(e);}};}
// supply info line for the town panel / hover
if(typeof mlInfo==='function'){const old=mlInfo;mlInfo=function(id,L,tz){const Ts2=tz?Tz:window.Ts;L=L||rsLayer();if(L!=='supply'||!CG||!CG.sn)return old.apply(this,arguments);
  const s=CG.T[id];if(!s)return '';if(s.own==='song')return Ts2('宋境自有仓储','Song land keeps its own magazines');if(s.own==='qh')return SUPP.has(id)?`${Ts2('补给通畅','Supplied')} · ${Ts2('已接入补给网','joined to the network')}`:'✕ '+Ts2('补给断绝：须在附近营建补给站','Cut off: build a supply post within reach');
  return snTileSupplied(TL.town[id])?Ts2('在补给范围内','Inside supply reach'):Ts2('补给不及','Beyond supply reach');};}
ML_LEG.supply=()=>`<span><i style="background:#9fe07a"></i>${Ts('补给线（营站相连）','supply line (posts linked)')}</span><span><i style="background:rgba(90,170,80,.6)"></i>${Ts('部曲有粮之地','bands supplied')}</span><span>⛺ ${Ts('点空地营建','tap open ground to build')}</span><span><i style="background:#c83220"></i>${Ts('断绝','cut off')}</span>`;
ML_LEG.trade=()=>`<span><i style="background:#ffd25a"></i>${Ts('你的商路','your routes')}</span><span><i style="background:rgba(205,170,100,.8)"></i>${Ts('驿站相连','waystations linked')}</span><span>┅ ${Ts('可通商','charter')}</span><span>✕ ${Ts('山寨扼守','choked by bandits')}</span>`;
// ------------------------------------------------------------------ input and panels
{const old=campPick;campPick=function(sx,sy){const h=old.apply(this,arguments);if(h&&(h.a||h.bd))return h;try{const S=CG&&CG.sn;if(S&&TL.ready){const sc=iconScale();let best=null,bd=16*sc;for(const p of S.posts){const s=snPostScreen(p),d=Math.hypot(s.x-sx,s.y-6*sc-sy);if(Math.abs(s.x-sx)<28*sc&&sy>s.y-54*sc&&sy<s.y+12*sc){const score=Math.hypot(s.x-sx,s.y-10*sc-sy)*.2;if(score<bd){bd=score;best={post:p.id};}}}if(best)return best;}}catch(e){}return h;};}
function snPostCard(p){const K=SN_K[p.k],w=rsEl('div','sw-card');w.dataset.post=p.id;const linked=snPostLinked(p);
  w.appendChild(rsEl('div','sw-h',`${K.ic} ${Ts(K.zh,K.en)}`));
  w.appendChild(rsEl('div','sw-p',`${p.cut?'✕ <b>'+Ts('已被敌军焚毁，补给中断','burnt by raiders; the line beyond is broken')+'</b>':linked?'✓ '+Ts('已接入'+(K.net==='s'?'补给网':'商路'),'joined to the '+(K.net==='s'?'supply network':'trade network')):'⚠ '+Ts('未接通：附近须有已接通的城邑或营站','not joined: needs a joined town or post within reach')}<br>
    ${Ts('接济距离','Link reach')} <b>${K.link}</b>${K.arm?` · ${Ts('供粮范围','feeds bands within')} <b>${K.arm}</b>`:''} · ${Ts('守兵','guard')} <b>${p.cut?0:snGuard(p)}</b> · ${Ts('每月用度','monthly upkeep')} ${snCostTxt(snUp(p))}${p.mig?'<br><span class="tip">'+Ts('（旧路改设）','(set on an old road)')+'</span>':''}`));
  const row=rsEl('div','sw-row');row.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  if(p.cut){const c=snRebuildCost(p),b=btn('重建','Rebuild',()=>{snRebuild(p.id);campUI();});b.id='snRebuild';b.style.cssText='display:block;text-align:left';b.title=snCostTxt(c);b.insertAdjacentHTML('beforeend',` <small>${snCostTxt(c)}</small>`);if(!canAfford(c))b.classList.add('dis');row.appendChild(b);}
  else if((p.lv||0)<SN_GUARD.max){const b=btn('增派守兵','Raise guard',()=>{snRaise(p.id);campUI();});b.id='snRaise';b.style.cssText='display:block;text-align:left';b.insertAdjacentHTML('beforeend',` <small>${snCostTxt(SN_GUARD.cost)}</small>`);if(!canAfford(SN_GUARD.cost))b.classList.add('dis');row.appendChild(b);}
  const d=btn('拆除','Dismantle',()=>{snRemove(p.id);CSEL=null;campUI();});d.id='snRemove';d.style.cssText='display:block;text-align:left';row.appendChild(d);w.appendChild(row);return w;}
function snBuildRow(t){const w=rsEl('div','sw-build');w.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  for(const k of ['post','camp','way']){const K=SN_K[k],c=snCanBuild(k,t),b=btn(`${K.ic} 营建${K.zh}`,`${K.ic} Build ${K.en.toLowerCase()}`,()=>{if(snBuild(k,t)){CSEL={post:snPostAt(t).id};campUI();}});b.id='snBuild_'+k;b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${snCostTxt(K.cost)} · ${Ts('每月','monthly upkeep')} ${snCostTxt(K.up)}</small>${c.ok?'':`<br><small style="color:#ffb090">✕ ${Ts(c.why[0],c.why[1])}</small>`}`);b.title=Ts(K.d.zh,K.d.en);if(!c.ok)b.classList.add('dis');w.appendChild(b);}
  return w;}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const w=old.apply(this,arguments);try{const p=snPostAt(t);if(p)return snPostCard(p);if(tlPass(t)&&!TL.tt.has(t))w.appendChild(snBuildRow(t));}catch(e){console.error(e);}return w;};}
{const old=selPanel;selPanel=function(){if(CSEL&&CSEL.post!=null&&CG&&CG.sn){const p=snPost(CSEL.post);if(p){const w=rsEl('div');w.appendChild(snPostCard(p));return w;}}return old.apply(this,arguments);};}
// the cached map layer must repaint when the network changes
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{if(CG&&CG.sn)k+='|sn'+SN.ver+(CSEL&&CSEL.post!=null?'p'+CSEL.post:'');}catch(e){}return k;};}
window.__sn={SN,SN_K,snState,snCompute,snBuild,snCanBuild,snRaise,snRebuild,snRemove,snTileSupplied,snField,snConnTowns,snTradePairs,snMigrate,snUpkeep,snPostLinked,snGraph,snLegacySupp,V:SN.V};
