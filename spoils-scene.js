'use strict';
// v0.77 (t272) spoils scenes. The old haulage scene still aimed its camera and its carts at the pre-t254 village layout
// (VZ.store, a lane at y≈505): in the unified town scene that is the far top edge, so the camera showed an empty lane by
// the gate while tiny porters walked off-screen - the scene "did not load". Spoils now play in the town scene itself:
// oxcarts (with porters and an escort) or a driven herd come in from the road, through the village gate, along the
// streets to the storehouse yard; porters carry each load from the cart to a growing pile while a tally counts the
// silver, grain, gear and head of livestock up. Captured towns play it in reverse (loaded out through the gate).
// Triggers: spoils convoys and raid spoils reaching one of your towns, equipment taken in a battle at home, herds driven
// off (livestock.js), loot recovered by an interception (raid-tiles.js). The map raid animation carries its loot as
// bundles on the riders' horses instead of emoji sliding along a line.
const SPX={V:'t272',cur:null,goods:{},n:0,MAXT:90,HUDH:0};
const SPX_IC={silver:'🪙',grain:'🌾',horse:'🐎',sheep:'🐑',cow:'🐄'};
function spxIcon(k){return SPX_IC[k]||(RAWN[k]||EQN[k]||[])[2]||'📦';}
function spxName(k){if(k==='sheep')return Tz('羊','sheep');if(k==='cow')return Tz('牛','cattle');const n=RAWN[k]||EQN[k];return n?Tz(n[0],n[1]):k;}
// ---------------------------------------------------------------- paths
function spxLen(P){const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return L;}
function spxAt(o,d){const P=o.P,L=o.L||(o.L=spxLen(P)),T=L[L.length-1];d=clamp(d,0,T);let i=1;while(i<L.length-1&&L[i]<d)i++;const a=P[i-1],b=P[i]||a,seg=(L[i]-L[i-1])||1,u=(d-L[i-1])/seg;return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,f:Math.atan2(b[1]-a[1],b[0]-a[0]),end:d>=T-.5,T};}
function spxRoute(a,b){let P=null;try{P=typeof vgPath==='function'?vgPath(a,b):null;}catch(e){}if(!P||P.length<2)P=[[a.x,a.y],[b.x,b.y]];return P.map(p=>[p[0]??p.x,p[1]??p.y]);}
// ---------------------------------------------------------------- building a scene
function spxLoads(goods){const out=[];const tot=Object.entries(goods||{}).filter(([k,n])=>n>0);for(const [k,n] of tot){const parts=k==='silver'?Math.min(4,Math.max(1,Math.ceil(n/60))):Math.min(5,Math.max(1,Math.ceil(n/(EQ.includes(k)?15:80))));for(let i=0;i<parts;i++)out.push({k,n:Math.round(n/parts*(i+1))-Math.round(n/parts*i)});}
  return out.sort((a,b)=>(a.k.length*7+a.n)%5-(b.k.length*7+b.n)%5);}
function spxBuild(S){const scene=townScene(S.id),G=scene.gate,far={x:G.x,y:Math.min(G.y+130,(VWH||2700)-20)},stores=scene.stock.slice().sort((a,b)=>Math.hypot(a.x-G.x,a.y-G.y)-Math.hypot(b.x-G.x,b.y-G.y)),st=scene.byKey['store:0']||stores[0]||{x:G.x,y:G.y-420};
  const Q=scene.square,U={...Q.unload},pile={x:st.x+45,y:st.y+78},stable=scene.byKey.stable,pen=stable.built?{x:stable.x,y:townPaddock(stable).y1-28}:{...Q.holding};
  const out=S.dir==='out',loads=spxLoads(S.goods),nc=loads.length?clamp(Math.ceil(loads.length/5),1,3):0,road=spxRoute(far,U),A=[];
  // stop on the street itself: drop the little spur from the street to the yard
  U.x=road[road.length-1][0];U.y=road[road.length-1][1];const RL=spxLen(road),RT=RL[RL.length-1];
  const per=Array.from({length:nc},()=>[]);loads.forEach((l,i)=>per[i%nc].push(l));
  for(let c=0;c<nc;c++){const stopD=Math.max(40,RT-c*88),pk=spxAt({P:road,L:RL},stopD),park={x:pk.x,y:pk.y},r=road,P=out?spxRoute(park,far):r;const cart={t:'cart',P,L:null,d:0,v:215,stop:out?1e9:stopD,delay:out?99:c*1.2,loads:per[c],arr:out,park,f:out?Math.PI/2:-Math.PI/2,load:out?0:per[c].length,id:c};
    if(out){cart.x=cart.park.x;cart.y=cart.park.y;}A.push(cart);
    for(let j=0;j<3;j++)A.push({t:'por',sp:j===1?'vil_b':'porter',cart,off:58+j*30,side:[-14,14,0][j],d:0,state:out?'work':'follow',hold:null,v:120,wait:j*.4,x:cart.park.x+(j-1)*30,y:cart.park.y+30,f:0});}
  if(S.esc&&nc){for(let j=0;j<2;j++)A.push({t:'esc',sp:'song_spear',cart:A[0],off:-46-j*30,side:j?-22:22,d:0,x:0,y:0,f:-Math.PI/2});}
  for(const h of (S.herds||[])){const n=clamp(Math.ceil(h.n/(h.kind==='cow'?4:7)),1,Math.min(h.kind==='cow'?8:12,Math.max(1,Math.floor(12/(S.herds||[]).length))));for(let i=0;i<n;i++){
   const index=A.filter(a=>a.t==='herd').length,nav=townNav(),at=villageNearest(nav,Q.x+20+(index%3)*40,Math.min(Q.rect[3]-18,Q.y+8+Math.floor(index/3)*24)),hold={x:(at%nav.W+.5)*nav.C,y:(Math.floor(at/nav.W)+.5)*nav.C};
   A.push({t:'herd',kind:h.kind,coat:h.coat||0,P:spxRoute(far,hold),L:null,d:0,v:110,delay:(nc?nc*1.2+.6:0)+i*.3,ph:i*1.7,hold,home:{x:pen.x+((index%4)-1.5)*40,y:pen.y-Math.floor(index/4)*28},x:far.x,y:far.y,f:-Math.PI/2,n:Math.round(h.n/n*(i+1))-Math.round(h.n/n*i),kindN:h.kind});
  }}
  const person=scene.people.filter(p=>p.spr!=='vil_k'&&!p._busy&&!p._work&&!p.resident?.workplace).sort((a,b)=>Math.hypot(a.x-Q.x,a.y-Q.y)-Math.hypot(b.x-Q.x,b.y-Q.y))[0]||scene.people.find(p=>p.spr!=='vil_k'&&!p._busy);
  if(A.some(a=>a.t==='herd')&&person){A.push({t:'herder',sp:person.spr,person,x:person.x,y:person.y,f:person.f||0,ph:0,delay:Infinity});}
  const tally={},target={};for(const l of loads)target[l.k]=(target[l.k]||0)+l.n;for(const h of (S.herds||[]))target[h.kind]=(target[h.kind]||0)+h.n;for(const k in target)tally[k]=0;
  const piled=out?loads.map((l,i)=>({k:l.k,x:pile.x+((i%5)-2)*12,y:pile.y-Math.floor(i/5)*7})):[];
  return {...S,scene,G,far,U,pile,pen,A,herding:{state:'arrive',wait:0},t:0,tally,shown:{...tally},target,pileN:0,piled,done:false,doneT:0,out};}
// ---------------------------------------------------------------- the month's spoils queue (LOGI.scenes) now plays here
function spxFrom(S){if(S.kind==='loot'){const sh=shipsOn().find(x=>x.id===S.sid);const g=sh?{...sh.goods}:SPX.goods[S.sid]?.goods;return g&&{id:S.id,dir:'out',goods:g,esc:1,title:[`攻克${CT[S.id].zh}：将士搬空仓廪，装车押回清河`,`${CT[S.id].en} taken: the stores are carried out to the carts for Qinghe`]};}
  if(S.kind==='unload'){let r=SPX.goods[S.sid];if(!r){// no stashed shipment (an older save, or loads pushed straight onto the porters): use the queued loads
      const V=typeof LOGV!=='undefined'&&LOGV[S.id],g={};for(const c of (V&&V.in||[]))if(c.sid===S.sid)g[c.k]=(g[c.k]||0)+c.n;if(!Object.keys(g).length)return null;r={goods:g,kind:'loot'};}const herds=[];const g={...r.goods};if(g.horse){herds.push({kind:'horse',n:g.horse});delete g.horse;}
    return {id:S.id,dir:'in',goods:g,herds,esc:r.kind==='loot'||r.kind==='raid',title:r.kind==='raid'?[`劫掠所得运抵${CT[S.id].zh}`,`Raid spoils reach ${CT[S.id].en}`]:[`缴获辎重运抵${CT[S.id].zh}，民夫卸车入库`,`The spoils convoy reaches ${CT[S.id].en}: porters unload into the stores`]};}
  if(S.spx)return S.spx;return null;}
function spxPush(o){if(!CG||!LOGI.on)return;const sid='x'+(++SPX.n)+':'+campaignMonth();LOGI.scenes.push({kind:'spx',id:o.id,sid,spx:o,m:campaignMonth()});}
{const old=sceneStart;sceneStart=function(){const S=LOGI.scenes[0];if(!S)return old.apply(this,arguments);
  try{const seen=typeof vwSeen==='function'?vwSeen():{};if(seen[S.kind+':'+S.sid]){LOGI.scenes.shift();return;}const o=spxFrom(S);if(!o||!CG.T[o.id]||(!Object.keys(o.goods||{}).length&&!(o.herds||[]).length)){LOGI.scenes.shift();return;}
    LOGI.scenes.shift();seen[S.kind+':'+S.sid]=campaignMonth();spxStart(o,S);}catch(e){console.error('spoils scene',e);LOGI.cur=null;}};}
function spxStart(o,S){const ob=$('logiBar');if(ob)ob.remove();showCVil(o.id);const V=typeof LOGV!=='undefined'&&LOGV[o.id];if(V){V.in=[];V.out=[];V.car=[];V.carts=[];V.drops=[];}
  const X=spxBuild(o);SPX.cur=X;X.zs=mobNarrow()?1.15:1.4;LOGI.cur={...(S||{}),id:o.id,t:0,spx:1};{const aw=mobNarrow()?VW:VW-360;CVIL.z=(mobNarrow()?1.25:1.55)/Math.min(aw/VWW,VH/VWH);}CVIL.fx=X.G.x;CVIL.fy=X.G.y+60;
  const bar=document.createElement('div');bar.id='logiBar';bar.className='spx-bar';bar.style.cssText='position:fixed;left:50%;top:'+(mobNarrow()?'104px':'86px')+';transform:translateX(-50%);z-index:40;background:#21362de8;border:1.5px solid #bba36d;box-shadow:inset 0 0 0 3px rgba(187,163,109,.25);color:#ecd8a4;padding:7px 12px;display:flex;gap:10px;align-items:center;max-width:94vw;font-size:13px;flex-wrap:wrap;justify-content:center';bar.innerHTML=`<b>${Tz(o.title[0],o.title[1])}</b>`;
  const mk=(zh,en,fn)=>{if(!mobNarrow())return btn(zh,en,fn);const d=document.createElement('div');d.textContent=Tz(zh,en);d.style.cssText='padding:5px 9px;font-size:12px;white-space:nowrap;background:linear-gradient(#6a1e16,#4a120c);border:1px solid #bba36d;color:#f2e2b8;border-radius:3px;cursor:pointer';d.onclick=()=>{sfx('ui');fn();};return d;};
  const b=mk('跳过','Skip',()=>sceneEnd(true));b.id='spxSkip';bar.appendChild(b);if(typeof sceneSkipAll==='function'){const b2=mk('全部跳过','Skip all',()=>sceneSkipAll());b2.id='logiSkipAll';bar.appendChild(b2);}if(mobNarrow()){bar.style.padding='5px 8px';bar.style.gap='6px';bar.style.fontSize='12px';bar.style.flexWrap='nowrap';bar.style.width='92vw';bar.querySelector('b').style.flex='1';}
  document.body.appendChild(bar);return X;}
{const old=sceneEnd;sceneEnd=function(skip){if(!SPX.cur)return old.apply(this,arguments);for(const a of SPX.cur.A||[])if(a.person&&a.called){a.person._herding=false;a.person.x=a.x;a.person.y=a.y;a.person.tx=a.x;a.person.ty=a.y;if(a.person.resident)a.person.resident.position={x:a.x,y:a.y};}SPX.cur=null;LOGI.cur=null;$('logiBar')?.remove();if(MODE==='cvil')showCamp();};}
// ---------------------------------------------------------------- motion
function spxTick(dt){const X=SPX.cur;if(!X)return;if(MODE!=='cvil'||CVIL.id!==X.id){sceneEnd(false);return;}dt=Math.min(dt,.1);X.t+=dt;LOGI.cur&&(LOGI.cur.t=X.t);
  const carts=X.A.filter(a=>a.t==='cart');
  for(const a of X.A){
    if(a.t==='cart'){if(!X.out){if(X.t<a.delay)continue;if(!a.arr){const ramp=Math.min(1,(X.t-a.delay)/.8);a.d+=a.v*ramp*dt;const rem=a.stop-a.d,slow=rem<60?Math.max(.25,rem/60):1;a.d-=a.v*ramp*dt*(1-slow);a.d=Math.min(a.d,a.stop);const p=spxAt(a,a.d);a.x=p.x;a.y=p.y;a.f=angLerp(a.f,p.f,Math.min(1,dt*6));a.mv=1;a.ph=(a.ph||0)+a.v*slow*dt/24;if(a.d>=a.stop-.5){a.arr=1;a.mv=0;}}}
      else if(a.leave){const ramp=Math.min(1,(X.t-a.leave)/.8);a.d+=a.v*ramp*dt;const p=spxAt(a,a.d);a.x=p.x;a.y=p.y;a.f=angLerp(a.f,p.f,Math.min(1,dt*6));a.mv=1;a.ph=(a.ph||0)+a.v*dt/24;if(p.end)a.gone=1;}continue;}
    if(a.t==='por'||a.t==='esc'){const c=a.cart;
      if(a.t==='esc'||a.state==='follow'){if(c.arr&&!c.leave&&a.t==='por'&&!X.out){a.state='work';}
        else{const dd=c.d-a.off;if(dd<=0&&!c.mv&&!c.leave){a.x=c.x+Math.cos(c.f)*(a.t==='esc'?44:0)+a.side*.6;a.y=c.y+(a.t==='esc'?a.side:40);a.mv=0;continue;}const p=spxAt(c,Math.max(0,dd)),n=-Math.sin(p.f),m=Math.cos(p.f);const tx=p.x+n*a.side,ty=p.y+m*a.side;const s=Math.hypot(tx-a.x,ty-a.y);a.mv=s>.4;if(a.mv){a.f=angLerp(a.f,Math.atan2(ty-a.y,tx-a.x),Math.min(1,dt*8));a.ph=(a.ph||0)+s/26;}a.x=tx;a.y=ty;if(a.x===0&&a.y===0){a.x=tx;a.y=ty;}continue;}}
      if(a.state==='work'){if(a.handling){const H=a.handling;H.t+=dt;a.mv=0;if(H.t>=H.dur){a.handling=null;if(H.kind==='lift'){const to=X.out?{x:c.x+a.side*1.6,y:c.y+18}:{x:X.pile.x+(a.side>0?22:-22),y:X.pile.y+26};const r=!X.out?townStore(a.hold.k):a.storageRecord,storage=r&&['store','granary'].includes(r.model);if(storage){a.storageRecord=r;a.storageKey=r.k;}else{a.storageRecord=null;a.storageKey=null;a.storageFloor=-1;a.storageFloorPath=null;a.storageTarget=null;}const P=storage?whBayPath(a,r,!X.out,X.out?to:null):spxRoute(a,to);if(storage&&!P&&!X.out){a.handling=H;H.t=0;continue;}a.go={P:P||spxRoute(a,to),L:null,d:0,next:'drop'};}else{const l=a.hold;a.hold=null;a.go=null;a.wait=.2;if(X.out)c.load++;else{if(a.storageRecord)whReceive(X.scene,a.storageRecord,l.k,l.n,a.storageTarget);else X.piled.push({k:l.k,x:H.to.x,y:H.to.y});}X.tally[l.k]=(X.tally[l.k]||0)+l.n;}}continue;}if(a.wait>0){a.wait-=dt;a.mv=0;continue;}
        if(!a.go){// pick the next job: unload a crate from the cart (in) or carry one from the pile to the cart (out)
          if(!X.out){const l=c.loads.find(l=>!l.taken);if(!l){a.go=null;a.mv=0;a.f=angLerp(a.f,Math.PI/2,Math.min(1,dt*4));continue;}l.taken=1;a.job=l;const to={x:c.x+a.side*1.6,y:c.y+18};a.go={P:a.storageRecord?whBayPath(a,a.storageRecord,false,to)||spxRoute(a,to):spxRoute(a,to),L:null,d:0,next:'lift'};}
          else{const l=c.loads.find(l=>!l.taken);if(!l){a.mv=0;continue;}l.taken=1;a.job=l;const r=townStore(l.k),storage=r&&['store','granary'].includes(r.model);if(storage){a.storageRecord=r;a.storageKey=r.k;}else{a.storageRecord=null;a.storageKey=null;a.storageFloor=-1;a.storageFloorPath=null;a.storageTarget=null;}const to={x:X.pile.x+(a.side>0?20:-20),y:X.pile.y+24};a.go={P:storage?whBayPath(a,r)||spxRoute(a,to):spxRoute(a,to),L:null,d:0,next:'lift'};}}
        const g=a.go;g.d+=a.v*dt;const p=spxAt(g,g.d);const s=Math.hypot(p.x-a.x,p.y-a.y);a.mv=s>.2;if(a.mv){a.f=angLerp(a.f,p.f,Math.min(1,dt*9));a.ph=(a.ph||0)+s/26;}a.x=p.x;a.y=p.y;whPathFloor(a,a.storageFloorPath,g.d);
        if(p.end){const hand=songCarryAnchor(a.sp,a.x,a.y,a.f)||{x:a.x,y:a.y-8};
         if(g.next==='lift'){a.hold=a.job;let source={x:c.x+a.side*1.6,y:c.y-3};if(!X.out){c.load=Math.max(0,c.load-1);a.storageRecord=null;a.storageKey=null;a.storageFloor=-1;a.storageFloorPath=null;a.storageTarget=null;}else{const i=X.piled.findIndex(p=>p.k===a.job.k);if(i>=0)source=X.piled.splice(i,1)[0];if(a.storageRecord&&a.storageTarget)source=a.storageTarget.goods;}
          a.handling={kind:'lift',t:0,dur:.75,from:source,to:hand};
         }else if(g.next==='drop'){const to=!X.out&&a.storageTarget?a.storageTarget.goods:{x:a.x+Math.cos(a.f)*9,y:a.y+1};a.handling={kind:'drop',t:0,dur:.75,from:hand,to};}
        }
        continue;}}
    if(a.t==='herd'||a.t==='herder')continue;
    }
  spxHerdStep(X,dt);
  // captured town: once a cart is full it rolls out
  if(X.out){for(const c of carts){if(!c.leave&&c.loads.every(l=>l.taken)&&c.load>=c.loads.length){c.leave=X.t+.6;c.d=0;c.P=spxRoute({x:c.x,y:c.y},X.far);c.L=null;}}}
  for(const k in X.shown){const T=X.tally[k]||0;X.shown[k]+=(T-X.shown[k])*Math.min(1,dt*5);if(Math.abs(T-X.shown[k])<.5)X.shown[k]=T;}
  const allIn=Object.keys(X.target).every(k=>(X.tally[k]||0)>=X.target[k])&&(!X.out||carts.every(c=>c.gone))&&(!X.A.some(a=>a.t==='herd')||X.herding.state==='settled');if(allIn&&!X.done){X.done=1;X.doneT=X.t;}
  // camera: follow the lead cart (or the herd) in, then settle over the yard
  let f=null;const lead=carts.find(c=>!c.arr&&X.t>=c.delay&&!X.out)||carts.find(c=>c.leave&&!c.gone)||X.A.find(a=>a.t==='herd'&&(!a.arr||X.herding.state==='drive'&&!a.penned)&&X.t>=a.delay);if(lead)f={x:lead.x,y:lead.y-40};else f=X.herding.state==='settled'&&X.A.some(a=>a.t==='herd')?{x:X.pen.x,y:X.pen.y-40}:{x:(X.U.x+X.pile.x)/2,y:(X.U.y+X.pile.y)/2};
  if(f&&f.x){const k=Math.min(1,dt*1.8);if(X.zs){const aw=mobNarrow()?VW:VW-360,zt=X.zs/Math.min(aw/VWW,VH/VWH);CVIL.z+=(zt-CVIL.z)*Math.min(1,dt*3);}CVIL.fx+=(f.x-CVIL.fx)*k;CVIL.fy+=(f.y-CVIL.fy)*k;}
  if(X.done&&X.t-X.doneT>2.2||X.t>SPX.MAXT)sceneEnd(false);}
{const old=cvilFrame;cvilFrame=function(dt){try{spxTick(dt);}catch(e){console.error('spoils tick',e);sceneEnd(true);}return old.apply(this,arguments);};}
function spxHerdMove(a,dt,speed){a.d+=speed*dt;const p=spxAt(a,a.d),m=Math.hypot(p.x-a.x,p.y-a.y);a.mv=m>.05;a.f=angLerp(a.f,p.f,Math.min(1,dt*6));a.ph=(a.ph||0)+m/18;a.x=p.x;a.y=p.y;return p.end;}
function spxHerdStep(X,dt){const animals=X.A.filter(a=>a.t==='herd'),h=X.A.find(a=>a.t==='herder'),state=X.herding;if(!animals.length)return;
 if(state.state==='arrive'){for(const a of animals){if(X.t<a.delay||a.arr)continue;if(spxHerdMove(a,dt,a.v)){a.arr=true;a.mv=false;if(!a.counted){a.counted=true;X.tally[a.kindN]=(X.tally[a.kindN]||0)+a.n;}}}
  if(animals.every(a=>a.arr)){state.wait+=dt;if(state.wait>2){if(!h){state.state='settled';return;}const person=X.scene.people.filter(p=>p.spr!=='vil_k'&&!p._busy&&!p._herding).sort((a,b)=>Math.hypot(a.x-X.scene.square.x,a.y-X.scene.square.y)-Math.hypot(b.x-X.scene.square.x,b.y-X.scene.square.y))[0];if(!person)return;h.person=person;h.sp=person.spr;h.x=person.x;h.y=person.y;person._herding=true;state.state='summon';h.called=true;h.P=spxRoute(h,{x:X.scene.square.holding.x-22,y:X.scene.square.holding.y});h.L=null;h.d=0;}}
 }else if(state.state==='summon'){if(spxHerdMove(h,dt,115)){h.mv=false;state.wait=0;state.state='gather';}}
 else if(state.state==='gather'){state.wait+=dt;if(state.wait>1.5){state.state='drive';state.wait=0;for(const a of animals){a.P=spxRoute(a,a.home);a.L=null;a.d=0;a.penned=false;}h.P=spxRoute(h,X.pen);h.L=null;h.d=-40;}}
 else if(state.state==='drive'){for(const a of animals)if(!a.penned){a.penned=spxHerdMove(a,dt,82);if(a.penned)a.mv=false;}if(spxHerdMove(h,dt,82)&&animals.every(a=>a.penned)){h.mv=false;state.state='settled';}}
}
// ---------------------------------------------------------------- drawing in the town scene (depth-sorted with it)
function spxHerdSprite(g,a){if(typeof livestockDraw==='function'&&livestockDraw(g,a.kind,a.x,a.y,a.f,a.mv?1+Math.floor(a.ph*2)%2:0,a.kind==='horse'?31:a.kind==='cow'?25:18))return;if(a.kind==='horse'){if(typeof songAnimal==='function'&&songAnimal(g,'horse',a.x,a.y,a.f,a.mv?1+Math.floor(a.ph)%4:0,40))return;sprProp('animal',a.x,a.y,4,.55);return;}
  if(typeof lvImg!=='function')return;const im=lvImg();if(!LV.ok)return;const fr=lvFrame(a.kind,a.coat,a.f,a.mv&&(Math.floor(a.ph*2)%2)?1:0),k=a.kind==='cow'?1.3:1.05;g.save();g.translate(a.x,a.y);if(fr.flip)g.scale(-1,1);g.drawImage(im,fr.sx,fr.sy,LV.fw,LV.fh,-LV.ax*k,-LV.ay*k,LV.fw*k,LV.fh*k);g.restore();}
function spxDraw(add,g,scene){const X=SPX.cur;if(!X||scene.id!==X.id)return;SPX.draws=(SPX.draws||0)+1;
  add(X.pile.y-4,()=>{for(const p of X.piled)carryProp(g,p.k,p.x,p.y,.9);});
  for(const a of X.A){if(a.t==='cart'){if(a.gone||(!X.out&&X.t<a.delay))continue;add(a.y+20,()=>{sprUnit('oxcart',a.x,a.y+20,14,a.f,a.mv?1+Math.floor(a.ph)%4:0);const n=Math.min(6,a.load||0),bx=a.x-Math.cos(a.f)*18,by=a.y-Math.sin(a.f)*8;for(let j=0;j<n;j++){const l=a.loads[j]||a.loads[0];if(l)carryProp(g,l.k,bx+((j%3)-1)*7,by+2-Math.floor(j/3)*7,.55);}});continue;}
    if(a.t==='herd'){if(X.t<a.delay)continue;add(a.y,()=>spxHerdSprite(g,a));continue;}
    if(a.t==='herder'){if(!a.called)continue;add(a.y,()=>sprUnit(a.sp,a.x,a.y,9,a.f,a.mv?frontierWalkFrame(a.sp,a.ph):0,{civilianCarrier:true}));continue;}
    if(a.t==='por'||a.t==='esc'){const c=a.cart;if(!X.out&&X.t<c.delay+.5&&a.state==='follow')continue;if(!a.x&&!a.y)continue;whActorAdd(add,scene,a,()=>{if(a.handling&&a.hold){const H=a.handling,p=songHandoffPose(a.x,a.y,a.f,H.t/H.dur,H.from,H.to);songDrawHandoff(g,p,q=>a.storageRecord?whDrawBlock(g,a.hold.k,q.x,q.y,whDev(g)):carryProp(g,a.hold.k,q.x,q.y,.8));return;}const fr=a.mv?frontierWalkFrame(a.sp,a.ph):0;const hand=a.hold&&typeof songCarryAnchor==='function'?songCarryAnchor(a.sp,a.x,a.y,a.f):null;
      if(a.hold&&hand?.behind)carryProp(g,a.hold.k,hand.x,hand.y,.8);sprUnit(a.sp,a.x,a.y,9,a.f,fr,{civilianCarrier:true});if(a.hold&&!hand?.behind){const bob=a.mv?Math.sin(a.ph*Math.PI)*1.5:0;carryProp(g,a.hold.k,hand?hand.x:a.x,(hand?hand.y:a.y-24)+bob,.8);}});}}}
{const old=townLife;townLife=function(add,g,scene,s,t,dt){const r=old.apply(this,arguments);try{spxDraw(add,g,scene);}catch(e){if(!SPX.err){SPX.err=1;console.error('spoils draw',e);}}return r;};}
// the tally: a Song-style plaque (the village's own dark-green panel and gold rule), numbers counting up as loads land
function spxHud(){const X=SPX.cur;if(!X||MODE!=='cvil')return;const ks=Object.keys(X.target);if(!ks.length)return;const mob=mobNarrow(),aw=mob?VW:VW-360,w=Math.min(aw-28,mob?360:420),rowH=24,cols=mob?2:3,rows=Math.ceil(ks.length/cols),h=40+rows*rowH,x=Math.round((aw-w)/2),y=mob?VH-h-150:VH-h-24;
  ctx.save();ctx.fillStyle='#21362de8';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#bba36d';ctx.lineWidth=1.5;ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.strokeStyle='rgba(187,163,109,.45)';ctx.strokeRect(x+4.5,y+4.5,w-9,h-9);
  txt(X.out?Tz('装车外运','Loaded for Qinghe'):Tz('入库','Into the stores'),x+w/2,y+22,14,'#ecd8a4','center','bold ');
  ks.forEach((k,i)=>{const cx=x+14+(i%cols)*((w-28)/cols),cy=y+44+Math.floor(i/cols)*rowH,v=Math.round(X.shown[k]||0),T=X.target[k],full=v>=T;txt(`${spxIcon(k)} ${spxName(k)}`,cx,cy,12,'#e8d8b0','left');txt(`${v}`,cx+(w-28)/cols-14,cy,14,full?'#f4d27a':'#ffffff','right','bold ');});
  ctx.restore();SPX.HUDH=h;}
{const old=cvil8Frame;cvil8Frame=function(dt){const r=old.apply(this,arguments);try{spxHud();}catch(e){}return r;};}
// ---------------------------------------------------------------- triggers
{const old=shipDeliver;shipDeliver=function(s,lines){try{SPX.goods[s.id]={goods:{...s.goods},kind:s.kind,from:s.from};}catch(e){}const r=old.apply(this,arguments);
  try{if((s.kind==='raid'||s.kind==='loot')&&s.to&&CG.T[s.to]?.own==='qh'&&!LOGI.scenes.some(S=>S.sid===s.id))LOGI.scenes.push({kind:'unload',id:s.to,sid:s.id});}catch(e){}return r;};}
if(typeof spoilsAward==='function'){const old=spoilsAward;spoilsAward=function(inv,from,to){const r=old.apply(this,arguments);try{if(r&&!r.shipment&&to&&CG.T[to]?.own==='qh')spxPush({id:to,dir:'in',goods:r.goods,esc:1,title:['战后收缴敌械入库','Captured enemy gear is carried into the armoury']});}catch(e){}return r;};}
if(typeof lvCapture==='function'){const old=lvCapture;lvCapture=function(h,a){const was=h.own,r=old.apply(this,arguments);try{if(r&&CG.T[h.home]?.own==='qh')spxPush({id:h.home,dir:'in',goods:{grain:r.grain,silver:r.silver},herds:[{kind:h.kind,coat:h.coat,n:h.n}],title:[`${h.kind==='cow'?'牛':'羊'}群赶回${CT[h.home].zh}`,`${h.kind==='cow'?'Cattle':'Sheep'} driven home to ${CT[h.home].en}`]});}catch(e){}return r;};}
if(typeof rtIntercept==='function'){const old=rtIntercept;rtIntercept=function(b,lines){const loot=b.loot?{...b.loot}:null,herds=(CG.lv?.herds||[]).filter(h=>h.with===b.id).map(h=>({kind:h.kind,coat:h.coat,n:h.n}));const r=old.apply(this,arguments);
  try{if(r&&(loot&&(loot.grain||loot.silver)||herds.length)){const id=typeof lvNearOwnTown==='function'?lvNearOwnTown(b.t):HOME;const g={};if(loot){if(loot.grain)g.grain=loot.grain;if(loot.silver)g.silver=loot.silver;if(loot.horse)g.horse=loot.horse;}
    spxPush({id,dir:'in',goods:g,herds,esc:1,title:['截击夺回的财物运回',`Loot taken back from the ${RT_TR?.[b.tr]?.en2||'raiders'} comes home`]});}}catch(e){}return r;};}
// ---------------------------------------------------------------- the map raid: loot rides on the horses
function frLootTrain(g,b,p,e,sc){const L=b.loot||{},ks=['grain','silver','horse','hide'].filter(k=>L[k]);if(!ks.length&&!L.cap)return;const T=FR_TRIBE[b.tr],face=Math.atan2(e.y-p.y,e.x-p.x)+Math.PI,dx=Math.cos(face),dy=Math.sin(face);
  // two led pack horses behind the riders, each with bundles that sway with the stride
  for(let i=0;i<2;i++){const bx=p.x-dx*(26+i*16)*sc,by=p.y-dy*(26+i*16)*sc+4*sc,ph=CTIME*6+i*1.3,bob=Math.abs(Math.sin(ph))*1.6*sc;
    sprUnit(T.spr,bx,by,7*sc,face,frontierWalkFrame(T.spr,ph*.3));for(let j=0;j<2;j++){const k=ks[(i*2+j)%Math.max(1,ks.length)];g.fillStyle=k==='silver'?'#b8b8c0':k==='grain'?'#d8b868':k==='hide'?'#8a6040':'#6a4a30';g.strokeStyle='rgba(40,25,10,.8)';g.lineWidth=1;
      g.beginPath();g.ellipse(bx+(j?4:-4)*sc,by-9*sc-bob,3.6*sc,3*sc,0,0,TAU);g.fill();g.stroke();}}
  if(L.cap){for(let i=0;i<2;i++){const cx=p.x-dx*(58+i*9)*sc,cy=p.y-dy*(58+i*9)*sc+6*sc;sprUnit('villager',cx,cy,5.5*sc,face,frontierWalkFrame('villager',CTIME*3+i));}}}
try{const src=frDrawBand.toString(),a=src.indexOf('const icons=['),z=src.indexOf('});}',a);if(a>0&&z>a){const patched=src.slice(0,a)+'frLootTrain(g,b,p,e,sc);'+src.slice(z+3);(0,eval)(patched);}}catch(e){console.error('spoils: map raid patch',e);}
// tile raiders riding home with loot carry it the same way
if(typeof rtDrawBand==='function'){const old=rtDrawBand;rtDrawBand=function(g,b,sc,threat){const r=old.apply(this,arguments);try{if(b.st==='back'&&b.loot&&(b.loot.grain||b.loot.silver)){const s=rtBandScr(b);const nx=b.path[0]!=null?tlXY(b.path[0]):null,e=nx?c2s(nx.x,nx.y):{x:s.x+10,y:s.y};const T=FR_TRIBE[b.tr]||FR_TRIBE.xia;frLootTrain(g,{tr:FR_TRIBE[b.tr]?b.tr:'xia',loot:b.loot},s,{x:s.x-(e.x-s.x),y:s.y-(e.y-s.y)},sc);}}catch(e){}return r;};}
window.__spx={SPX,spxPush,spxStart,spxBuild,spxTick,spxFrom,frLootTrain,V:SPX.V};
{const old=sceneTick;sceneTick=function(dt){if(SPX.cur)return;return old.apply(this,arguments);};}
