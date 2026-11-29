'use strict';
// v0.78 (t273) Horse carriages: the circular economy. Goods made at resource nodes stay there until a carriage brings them
// to Qinghe, and every trade route needs a carriage working it. Carriages are built at Qinghe's cart yard (车坊) from timber
// and horses - which come from the timber camps and horse runs, hauled in by carriages. Each month every carriage that is
// not on a trade route drives out along the supply network (posts, camps, ways, roads) to the fullest node it can reach,
// loads up to its capacity and comes home through the town gate (the goods play in the town scene). Raider bands near the
// road can rob a carriage: it loses its load and may be burnt; a supply post's guard close by gives it a fair chance to
// get away. Nodes off the supply network, or beyond a month's drive, keep their goods stranded until you link them up.
const CAR={V:'t273',CAP:60,RANGE:34,YARD:[null,{silver:80,timber:120,stone:30},{silver:160,timber:200,horse:6}],MAX:[0,6,12],COST:{timber:40,horse:2,silver:10},ANIM:5,t0:null,trips:[]};
function carState(){const S=tnState();if(!S)return null;if(!S.car){const old=CG.turn>1||(CG.month||1)>1,nr=(CAR._all||[]).length;S.car={n:old?Math.min(6,Math.max(2,nr+2)):2,yard:old?1:0,tr:0,trips:[],lost:0,hauled:0};}return S.car;}
function carMax(){const C=carState();return C?(CAR.MAX[C.yard]||2):0;}
function carRoutesAll(){return CG&&CG.sn&&!SN.legacy?(CAR._all||[]):(CAR._all||[]);}
function carTradeNeed(){return (CAR._all||[]).length;}
function carTradeUsed(){const C=carState();return C?Math.min(C.n,carTradeNeed()):0;}
function carFree(){const C=carState();return C?Math.max(0,C.n-carTradeUsed()):0;}
// trade routes beyond the carriages you can spare go unserved
{const old=tradeRoutes;tradeRoutes=function(){const out=old.apply(this,arguments);try{if(!CG||!CG.tn||!out)return out;CAR._all=out.slice();const C=carState();
  const keep=out.slice().sort((a,b)=>b.v-a.v).slice(0,C.n);CAR.unserved=out.filter(r=>!keep.includes(r));return out.filter(r=>keep.includes(r));}catch(e){console.error(e);return out;}};}
function carReach(n){const h=TL.town[HOME];if(h==null)return null;const sup=snTileSupplied(n.t)||tlDt(n.t,h)<=7;if(!sup)return {ok:false,why:['不在补给网内','off the supply network']};
  const p=tlPath(h,n.t,snEnemyTiles());if(!p||!p.length)return {ok:false,why:['无路可达','no road there']};if(p.length>CAR.RANGE)return {ok:false,why:[`路远（${p.length}格）`,`too far (${p.length} tiles)`],p};return {ok:true,p};}
function carNodeNote(n){if(!n.lv)return '';const r=carReach(n);return r&&r.ok?Ts(`车程${r.p.length}格`,`${r.p.length} tiles by cart`):`<b style="color:#ffb070">${Ts('滞留：','stranded: ')}${Ts(...(r?r.why:['无路','no road']))}</b>`;}
function carStranded(){const out=[];for(const n of tnHeld()){const st=tnStock(n);if(!st)continue;const r=carReach(n);if(!r||!r.ok)out.push({n,st,why:r?r.why:['无路','no road']});}return out;}
function carStrandedSum(){return carStranded().reduce((a,x)=>a+x.st,0);}
// ------------------------------------------------------------------ building
function carYardOk(){const C=carState();if(!C)return ['','']; if(C.yard>=2)return ['车坊已满级','the cart yard is at its highest level'];if(!canAfford(CAR.YARD[C.yard+1]))return ['物资不足','not enough supplies'];return null;}
function carBuildYard(){const C=carState();if(!C||carYardOk())return false;pay(CAR.YARD[C.yard+1]);C.yard++;cgLog('🐎',Ts(C.yard===1?'清河车坊落成':'车坊扩建','Qinghe cart yard '+(C.yard===1?'built':'enlarged')));tnBump();syncRes();saveGame();return true;}
function carBuildOk(){const C=carState();if(!C)return ['',''];if(!C.yard)return ['先建车坊','build a cart yard first'];if(C.n>=carMax())return ['车坊已满','the cart yard is full'];if(!canAfford(CAR.COST))return ['须木材40、马2、银10','needs 40 timber, 2 horses, 10 silver'];return null;}
function carBuild(){const C=carState();if(!C||carBuildOk())return false;pay(CAR.COST);C.n++;cgLog('🐎',Ts(`造马车一辆（共${C.n}）`,`A horse carriage is built (${C.n} in all)`));refreshRoutes();tnBump();syncRes();saveGame();return true;}
function refreshRoutes(){try{ROUTES=tradeRoutes();}catch(e){}if(typeof MP!=='undefined')MP.ver++;}
// ------------------------------------------------------------------ monthly hauling
function carRobbed(p){const B=(CG.rt?.bands||[]).filter(b=>b.st!=='dead'&&b.st!=='home');if(!B.length)return null;for(let i=0;i<p.length;i+=1)for(const b of B)if(tlDt(b.t,p[i])<=1)return {b,i};return null;}
function carMonth(lines){const C=carState();if(!C)return;C.trips=[];let free=carFree();const H=tnHeld().filter(n=>tnStock(n)>0).map(n=>({n,r:carReach(n)})).filter(x=>x.r&&x.r.ok);
  H.sort((a,b)=>tnStock(b.n)-tnStock(a.n)||a.r.p.length-b.r.p.length);const got={},herd={horse:0};let robbed=0,burnt=0;
  while(free>0&&H.length){const x=H[0];const n=x.n;let room=CAR.CAP;const load={};for(const k of Object.keys(n.st).sort((a,b)=>n.st[b]-n.st[a])){const a=Math.min(room,n.st[k]);if(a<=0)continue;load[k]=a;n.st[k]-=a;room-=a;if(!n.st[k])delete n.st[k];}
    for(const y of H){if(room<=0)break;if(y===x||tlDt(y.n.t,n.t)>4)continue;for(const k of Object.keys(y.n.st)){const a=Math.min(room,y.n.st[k]);if(a<=0)continue;load[k]=(load[k]||0)+a;y.n.st[k]-=a;room-=a;if(!y.n.st[k])delete y.n.st[k];}}
    for(let i=H.length-1;i>=0;i--)if(H[i]!==x&&!tnStock(H[i].n))H.splice(i,1);
    free--;const path=[TL.town[HOME],...x.r.p];const rob=carRobbed(path);const trip={nid:n.id,p:path,load,st:'ok'};
    if(rob){let g=0;for(const pp of CG.sn?.posts||[])if(!pp.cut&&path.some(t=>tlDt(pp.t,t)<=2))g+=snGuard(pp);const esc=g>0&&siH('care',n.t,campaignMonth(),free)<.5;
      if(!esc){trip.st='robbed';trip.at=rob.i;robbed++;const b=rob.b;b.loot=b.loot||{grain:0,silver:0};b.loot.grain+=load.grain||0;b.loot.silver+=Math.round(Object.values(load).reduce((a,v)=>a+v,0)*.3);
        if(siH('carb',n.t,campaignMonth(),free)<.4){C.n=Math.max(0,C.n-1);C.lost++;burnt++;trip.st='burnt';}}else trip.st='escaped';}
    if(trip.st==='ok'||trip.st==='escaped')for(const [k,v]of Object.entries(load)){if(k==='horse')herd.horse+=v;got[k]=(got[k]||0)+v;}
    C.trips.push(trip);if(!tnStock(n))H.shift();else H.sort((a,b)=>tnStock(b.n)-tnStock(a.n)||a.r.p.length-b.r.p.length);}
  const T=CG.T[HOME];let tot=0;for(const [k,v]of Object.entries(got)){tot+=v;if(k==='silver')CAMP.res.silver=(CAMP.res.silver||0)+v;else T.st[k]=(T.st[k]||0)+v;}C.hauled+=tot;syncRes();
  if(tot){lines.push(['🐎',Ts(`马车${C.trips.filter(t=>t.st!=='robbed'&&t.st!=='burnt').length}趟运回清河：${tnYieldTxt(got)}`,`${C.trips.filter(t=>t.st!=='robbed'&&t.st!=='burnt').length} carriage run(s) brought to Qinghe: ${tnYieldTxt(got)}`)]);
    if(typeof spxPush==='function'){const g={...got};delete g.horse;spxPush({id:HOME,dir:'in',goods:g,herds:herd.horse?[{kind:'horse',coat:0,n:herd.horse}]:[],esc:0,title:['马车自资源点运货回清河','Horse carriages bring the nodes\' goods into Qinghe']});}}
  if(robbed)lines.push(['🔥',Ts(`马车遭劫${robbed}趟${burnt?`，${burnt}辆被焚`:''}`,`${robbed} carriage run(s) robbed${burnt?`, ${burnt} carriage(s) burnt`:''}`)]);
  const sd=carStrandedSum();if(sd)lines.push(['⚠',Ts(`${sd}件货物滞留在补给网外的资源点`,`${sd} goods are stranded at nodes off the supply network`)]);
  CAR.t0=typeof CTIME!=='undefined'?CTIME:null;refreshRoutes();}
// ------------------------------------------------------------------ map: carriages drive this month's runs tile by tile
{const old=drawCaravans;drawCaravans=function(g){old.apply(this,arguments);try{const C=CG&&CG.tn&&CG.tn.car;if(!C||!C.trips||!C.trips.length||!TL.ready)return;const sc=iconScale();
  const el=CAR.t0==null?CAR.ANIM*2:(CTIME-CAR.t0);for(let i=0;i<C.trips.length;i++){const tr=C.trips[i];const P=tr.p;if(!P||P.length<2)continue;
    const L=tr.st==='robbed'||tr.st==='burnt'?(tr.at||P.length-1):P.length-1;let u=Math.max(0,el-i*.35)/CAR.ANIM;let pos,back=false;
    if(CAR.t0==null||u>=2){u=((CTIME*.04+i*.21)%2);} // idle loop after the month's run: keep the road alive
    if(u<1)pos=u*L;else{back=true;pos=(2-u)*L;if(tr.st==='robbed'||tr.st==='burnt'){pos=L;}}
    const a=Math.min(P.length-2,Math.floor(pos)),f=pos-a,A=tlXY(P[a]),B=tlXY(P[a+1]),x=A.x+(B.x-A.x)*f,y=A.y+(B.y-A.y)*f,s=c2s(x,y);
    if(s.x<-30||s.y<-30||s.x>VW+30||s.y>VH+30)continue;const ang=Math.atan2(B.y-A.y,B.x-A.x)+(back?Math.PI:0);
    if((tr.st==='burnt')&&u>=1){g.fillStyle='rgba(60,30,20,.7)';g.beginPath();g.arc(s.x,s.y,4*sc,0,TAU);g.fill();continue;}
    if(!sprUnit('oxcart',s.x,s.y,8*sc,ang,Math.floor(CTIME*6+i)%4)){g.fillStyle='#8a5a20';g.fillRect(s.x-3,s.y-3,6,6);}
    if(back&&tr.st!=='robbed'&&tr.st!=='burnt'){g.fillStyle='#c79a3a';g.fillRect(s.x-3*sc,s.y-9*sc,6*sc,4*sc);}}}catch(e){console.error('car draw',e);}};}
// ------------------------------------------------------------------ UI: chip and panel
function carChipTxt(){const C=carState();if(!C)return '';return `${Ts('车马','Carts')} <b>${C.n}</b>/${carMax()}`;}
// a fixed chip beside the Jin readiness chip: carriages in use, capacity, and an orange warning when goods are stranded
{const st=document.createElement('style');st.id='carCss';st.textContent=`.car-chip{position:fixed;left:12px;bottom:14px;z-index:40;padding:6px 12px;border-radius:14px;background:rgba(28,20,12,.88);border:1px solid #caa44d;color:#f2e2bd;font:600 13px/1.2 "Noto Serif SC",serif;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.4)}.car-chip b{color:#ffd77a}.car-chip.warn{background:rgba(150,74,14,.92);border-color:#ffb060}.car-chip.warn b{color:#fff0c8}
@media (max-width:700px){.car-chip{bottom:auto;top:156px;left:8px!important;font-size:12px;padding:5px 9px}}`;document.head.appendChild(st);}
function carChip(){let c=document.getElementById('carChip');if(MODE!=='camp'||!CG||!CG.tn){if(c)c.style.display='none';return;}const C=carState();if(!C)return;
  if(!c){c=document.createElement('div');c.id='carChip';c.className='car-chip';c.setAttribute('role','button');c.tabIndex=0;c.addEventListener('click',()=>{CSEL={car:1};campUI();});(typeof campEl==='function'&&campEl()||document.body).appendChild(c);}
  const sd=carStrandedSum(),nar=typeof mobNarrow==='function'&&mobNarrow();c.dataset.stranded=sd;c.classList.toggle('warn',sd>0);c.style.display='';
  c.innerHTML=`🐎 ${nar?'':Ts('车马','Carts')+' '}<b>${C.n}</b>/${carMax()} · ${Ts('运力','cap.')} <b>${carFree()*CAR.CAP}</b>${sd?` · ⚠ ${Ts('滞留','stranded')} <b>${sd}</b>`:''}`;
  c.title=Ts(`马车${C.n}辆，每辆载${CAR.CAP}；贸易占${carTradeUsed()}，运货${carFree()}${sd?`；${sd}件货物滞留在补给网外`:''}`,`${C.n} carriages, ${CAR.CAP} each; ${carTradeUsed()} on trade, ${carFree()} hauling${sd?`; ${sd} goods stranded off the supply network`:''}`);
  const j=document.getElementById('jaChip');if(j&&j.style.display!=='none'&&j.getBoundingClientRect().width&&!nar){const r=j.getBoundingClientRect();c.style.left=Math.round(r.right+8)+'px';}else c.style.left='';}
{const old=campUI;campUI=function(){const r=old.apply(this,arguments);try{carChip();}catch(e){console.error(e);}return r;};}
{const old=showCVil;showCVil=function(){const r=old.apply(this,arguments);const c=document.getElementById('carChip');if(c)c.style.display='none';return r;};}
function carPanel(){const C=carState(),w=rsEl('div','sw-card');w.id='carPanel';w.appendChild(rsEl('div','sw-h',Ts('车马 · 清河车坊','Horse carriages · Qinghe cart yard')));
  const need=carTradeNeed(),used=carTradeUsed(),free=carFree(),cap=free*CAR.CAP;
  let p=`${Ts('马车','Carriages')} <b>${C.n}</b>/${carMax()} · ${Ts('每辆载','each carries')} ${CAR.CAP} · ${Ts('车坊','yard')} ${C.yard?Ts(['','一级','二级'][C.yard],'level '+C.yard):Ts('未建','not built')}<br>`;
  p+=`${Ts('贸易线','Trade routes')} <b>${used}</b>/${need}${need>used?` <b style="color:#ffb070">${Ts(`（${need-used}条无车可走）`,`(${need-used} unserved: no carriage)`)}</b>`:''}<br>`;
  p+=`${Ts('运货','Hauling')} <b>${free}</b> ${Ts('辆','carriages')} · ${Ts('每月运力','monthly capacity')} <b>${cap}</b> · ${Ts('累计运回','hauled so far')} ${C.hauled}${C.lost?` · ${Ts('被焚','burnt')} ${C.lost}`:''}<br>`;
  const H=tnHeld(),made=H.reduce((a,n)=>a+Object.values(tnYield(n)).reduce((x,y)=>x+y,0),0);p+=`${Ts('资源点','Nodes held')} <b>${H.length}</b> · ${Ts('月产','monthly output')} ${made} · ${Ts('用度','upkeep')} ${tnUpkeep()} ${Ts('银/月','silver/mo')}`;
  if(made>cap)p+=`<br><b style="color:#ffb070">⚠ ${Ts('运力不及产出：多造马车','output exceeds hauling capacity: build more carriages')}</b>`;
  w.appendChild(rsEl('div','sw-p',p));const row=rsEl('div','sw-row');row.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  if(C.yard<2){const why=carYardOk(),b=btn(C.yard?'扩建车坊':'建车坊',C.yard?'Enlarge the cart yard':'Build a cart yard',()=>{if(carBuildYard())campUI();});b.id='carYard';b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${snCostTxt(CAR.YARD[C.yard+1])} · ${Ts('可容','holds')} ${CAR.MAX[C.yard+1]}${why?` · ✕ ${Ts(why[0],why[1])}`:''}</small>`);if(why)b.classList.add('dis');row.appendChild(b);}
  {const why=carBuildOk(),b=btn('造马车','Build a carriage',()=>{if(carBuild())campUI();});b.id='carBuild';b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${Ts('木材40 · 马2 · 银10','40 timber · 2 horses · 10 silver')}${why?` · ✕ ${Ts(why[0],why[1])}`:''}</small>`);if(why)b.classList.add('dis');row.appendChild(b);}
  w.appendChild(row);
  const sd=carStranded();if(sd.length){const s=rsEl('div','sw-p');s.innerHTML=`<b style="color:#ffb070">⚠ ${Ts('滞留货物','Stranded goods')}</b><br>`+sd.slice(0,8).map(x=>`${Ts(x.n.zh||TN_K[x.n.k].zh,x.n.en||TN_K[x.n.k].en)}: ${x.st} · ${Ts(...x.why)}`).join('<br>')+`<br><span class="tip">${Ts('设补给站或营寨把它们连上补给网','link them to the supply network with a post or camp')}</span>`;w.appendChild(s);}
  if(C.trips&&C.trips.length){const s=rsEl('div','sw-note');s.innerHTML=Ts('本月车程：','This month: ')+C.trips.map(t=>{const n=tnNode(t.nid);return `${n?Ts(n.zh||TN_K[n.k].zh,n.en||TN_K[n.k].en):'?'} ${t.st==='ok'?'✓':t.st==='escaped'?'↺':'🔥'}`;}).join(' · ');w.appendChild(s);}
  return w;}
{const old=selPanel;selPanel=function(){if(CSEL&&CSEL.car&&CG&&CG.tn){const w=rsEl('div');w.appendChild(carPanel());return w;}return old.apply(this,arguments);};}
window.__car={CAR,carState,carMax,carBuild,carBuildYard,carMonth,carReach,carStranded,carStrandedSum,carPanel,carFree,carTradeUsed,V:CAR.V};
// ------------------------------------------------------------------ storehouse: smaller goods that stack up with quantity (the older pile style)
// one item per 50 units (one per 100 past 750), laid as layered piles - 3 across, rising and narrowing - at ~60% of the
// previous goods scale, so a full store reads as heaps rather than three big icons per good.
const STK2={SC:.34,PER:50,MAX:18,DX:9.5,DY:5.8};
function stkPilePlan(n){const out=[];let L=0,left=n;while(left>0&&L<8){const w=Math.max(1,3-Math.floor(L/2));const c=Math.min(w,left);for(let i=0;i<c;i++)out.push({x:(i-(c-1)/2)*STK2.DX+(L%2?STK2.DX*.25:0),y:-L*STK2.DY,L});left-=c;L++;}return out;}
function stkCount(v){if(v<=0)return 0;const a=Math.ceil(Math.min(v,750)/STK2.PER),b=v>750?Math.ceil((v-750)/100):0;return Math.min(STK2.MAX,a+b);}
townStocks=function(add,g,scene,s){for(const r of scene.stock){const goods=r.goods.filter(k=>s.st[k]>0);if(!goods.length)continue;
  add(r.y-8,()=>{const per=Math.min(7,goods.length),rows=Math.ceil(goods.length/7),cw=Math.min(36,232/per),dy=rows>1?Math.min(30,62/(rows-1)):0;
    goods.forEach((k,i)=>{const cx=r.x-(per-1)*cw/2+(i%7)*cw,cy=r.y-52-(rows-1-Math.floor(i/7))*dy;const P=stkPilePlan(stkCount(s.st[k]));
      g.fillStyle='rgba(60,40,20,.16)';g.beginPath();g.ellipse(cx,cy+STK2.SC*18+2,13,3.5,0,0,TAU);g.fill();
      for(const p of P)if(!songGoods(g,k,cx+p.x,cy+p.y,STK2.SC))sprProp('stk',cx+p.x,cy+p.y+8,0,.5);});});
  CVIL.hot.push({r:[r.x-130,r.y-120,r.x+130,r.y+25],t:goods.map(k=>vcName(k)+' '+Math.floor(s.st[k])).join('\n')});}
 const arm=scene.byKey.armoury,kit=EQ.filter(k=>s.eq[k]>0);if(kit.length)add(arm.y-8,()=>kit.slice(0,12).forEach((k,i)=>songGoods(g,k,arm.x-80+i%4*45,arm.y-72+Math.floor(i/4)*23,.5,true)));};
