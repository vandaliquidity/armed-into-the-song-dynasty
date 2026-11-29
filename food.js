'use strict';
// t284: mouths to feed. Builds on the existing seasonal eat (vilUpkeep, unitGrain / the
// endTurn garrison-and-army take, applyUpkeep shortage, armySupplied, and restaurant
// inputs in dynastyProduction). Villagers and soldiers now settle monthly (one third
// of those seasonal rates, with a higher village ration); restaurants keep their
// monthly kitchen input. A forecast and warning chip show months of food left;
// warehouse porters carry the grain blocks to houses, the barracks mess and the
// restaurant along the village streets.
const FOOD={V:'t284',VIL:.04,BUF:3,UPB:50,
  // monthly shortage: gentle at first, no instant game-over
  RATION:1,HUNGER:2,DESERT:3,FAMINE:4};
function foodState(){return CG.food||(CG.food={v:1,last:-1,short:{},carry:[],nid:0,hid:0});}
function foodMonthly(){return true;}
function foodVilSeason(id){const s=CG.T[id];return (!s||s.own!=='qh')?0:Math.round(s.pop*FOOD.VIL);}
function foodVilMonth(id){return Math.round(foodVilSeason(id)/3);}
function foodTroopMonth(u){return Math.round(unitGrain(u)/3);}
function foodRestMonth(id){const s=CG.T[id],b=s&&s.businesses&&s.businesses.restaurant;if(!b||!b.level||b.paused)return {grain:0,salt:0,wine:0,fish:0,vegetables:0,scale:0};
  if(typeof dynastyProduction!=='function')return {grain:0,salt:0,wine:0,fish:0,vegetables:0,scale:0};
  const p=dynastyProduction(id,'restaurant');const in0=p.input||{};return {grain:in0.grain||0,salt:in0.salt||0,wine:in0.wine||0,fish:in0.fish||0,vegetables:in0.vegetables||0,scale:p.scale||0,fed:(p.scale||0)>=.5};}
function foodSite(u){let at=u.loc&&u.loc.v?u.loc.v:null;
  if(u.loc&&u.loc.bannerTransfer&&typeof bannerUnitAt==='function'){const stop=bannerUnitAt(u);at=stop&&owned(stop)?stop:HOME;}
  if(!at){const a=CG.armies.find(x=>x.id===(u.loc&&u.loc.a));at=a?(owned(a.loc)?a.loc:HOME):HOME;}
  return at;}
function foodTownEat(id){const s=CG.T[id];if(!s||s.own!=='qh')return {vil:0,garr:0,field:0,rest:0,extras:{},tot:0};
  let garr=0,field=0;for(const u of Object.values(CG.U)){const n=foodTroopMonth(u),at=foodSite(u);if(at!==id)continue;if(u.loc&&u.loc.v)garr+=n;else{const a=CG.armies.find(x=>x.id===(u.loc&&u.loc.a));if(a&&a.loc===id)garr+=n;else field+=n;}}
  const rest=foodRestMonth(id).grain,vil=foodVilMonth(id);return {vil,garr,field,rest,tot:vil+garr+field+rest};}
function foodRealm(){let prod=0,vil=0,garr=0,field=0,rest=0,stock=0;
  for(const id in CG.T)if(owned(id)){const y=terrYield(id),e=foodTownEat(id);prod+=(y.grain||0);vil+=e.vil;garr+=e.garr;field+=e.field;rest+=e.rest;stock+=CG.T[id].st.grain||0;}
  const seaEat=vil*3+garr*3+field*3+rest*3,monthEat=vil+garr+field+rest,monthIn=prod/3,net=monthIn-monthEat;
  const months=monthEat>0?stock/monthEat:99;return {prod,stock,vil,garr,field,rest,seaEat,monthEat,monthIn,net,months};}
function foodTake(id,need,keep){if(need<=0)return 0;const s=CG.T[id];if(!s)return need;const floor=keep||0;const g=Math.min(need,Math.max(0,(s.st.grain||0)-floor));s.st.grain=(s.st.grain||0)-g;let left=need-g;
  if(left>0){for(const v of netIds(id)){if(v===id)continue;const m=Math.min(left,Math.max(0,(CG.T[v].st.grain||0)-(keep||0)));CG.T[v].st.grain-=m;left-=m;if(left<=0)break;}}
  return left;}
function foodMigrate(){if(!CG||!CG.T)return;const S=foodState();if(S.mig)return;S.mig=1;S.v=1;
  const R=foodRealm();if(R.monthEat<=0)return;for(const id in CG.T){if(!owned(id))continue;const e=foodTownEat(id),need=e.tot*FOOD.BUF,have=CG.T[id].st.grain||0;if(have<need)CG.T[id].st.grain=Math.round(need);}}
function foodQueue(id,kind,n){if(n<=0)return;const S=foodState();S.carry.push({id,kind,n});}
function foodScene(){return (typeof townScene==='function'&&townScene())||(typeof TOWN!=='undefined'&&TOWN.scene)||(typeof CVIL!=='undefined'?CVIL:null);}
function foodDest(id,kind){if(typeof CVIL==='undefined'||CVIL.id!==id)return null;
  const scene=foodScene()||CVIL,bk=scene.byKey||{};
  if(kind==='barracks'){const y=bk.yard;if(y)return {x:y.door?y.door.x:y.x,y:(y.door?y.door.y:y.y)+8,kind};}
  if(kind==='restaurant'){const r=bk['biz:restaurant']||bk.restaurant;if(r)return {x:r.door?r.door.x:r.x,y:(r.door?r.door.y:r.y)+8,kind};}
  const homes=scene.housing||(scene.records||[]).filter(r=>r.house&&(r.inhabited||r.built))||[];
  const list=homes.length?homes:(scene.lay&&scene.lay.houses)||[];
  if(!list.length)return null;const S=foodState(),h=list[(S.hid++)%list.length];return {x:h.door?h.door.x:h.x,y:(h.door?h.door.y:(h.y||0)+36),kind:'house'};}
function foodAssign(T,j){const S=foodState();const i=S.carry.findIndex(c=>c.id===T.id&&c.n>0);if(i<0)return j;
  const c=S.carry[i];c.n--;if(c.n<=0)S.carry.splice(i,1);
  const dest=foodDest(T.id,c.kind);if(!dest){j.foodKind=c.kind;return j;}
  j.foodKind=c.kind;j.foodTo=dest;
  if(typeof villageRoute==='function'){const from={x:j.P&&j.P[0]?j.P[0].x:(T.G.E.x),y:j.P&&j.P[0]?j.P[0].y:T.G.E.y};const path=villageRoute(from,dest);
    if(path&&path.length>1)j.foodPath=path.map(p=>({x:p[0],y:p[1]}));}
  return j;}
function foodAlong(pts,d){if(!pts||!pts.length)return {x:0,y:0,ang:0};let acc=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.y-a.y);
  if(acc+l>=d||i===pts.length-1){const u=l?Math.min(1,Math.max(0,(d-acc)/l)):1;return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,ang:Math.atan2(b.y-a.y,b.x-a.x)};}acc+=l;}
  const z=pts[pts.length-1];return {x:z.x,y:z.y,ang:0};}
function foodPathLen(P){let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);return L;}
function foodEffects(id,lack,lines){const s=CG.T[id],S=foodState();if(lack<=0){S.short[id]=0;s.shortG=0;s.foodMul=1;return;}
  const n=(S.short[id]||0)+1;S.short[id]=n;s.shortG=n;s.foodMul=n>=FOOD.HUNGER?.8:n>=FOOD.RATION?.92:1;
  if(n>=FOOD.RATION){s.prosp=clamp(s.prosp-1,0,100);for(const u of unitsAt(id))u.mor=Math.max(20,(u.mor||100)-3);
    if(n===FOOD.RATION&&lines)lines.push(['🥣',Ts(`${CT[id].zh}开始计口授粮`,`${CT[id].en} begins rationing grain`)]);}
  if(n>=FOOD.HUNGER){s.prosp=clamp(s.prosp-1,0,100);for(const u of unitsAt(id))u.mor=Math.max(20,(u.mor||100)-4);
    if(n===FOOD.HUNGER&&lines)lines.push(['⚠',Ts(`${CT[id].zh}粮少，民气低落、活计放缓`,`${CT[id].en} is hungry: morale and work slow`)]);}
  if(n>=FOOD.DESERT){for(const u of unitsAt(id)){u.men=Math.max(10,Math.round(u.men*.98));u.mor=Math.max(20,(u.mor||100)-6);}
    if(n===FOOD.DESERT&&lines)lines.push(['🏃',Ts(`${CT[id].zh}军营有人开小差`,`${CT[id].en}: men desert the barracks`)]);}
  if(n>=FOOD.FAMINE){const left=Math.max(200,Math.round(s.pop*.99));if(left<s.pop){s.pop=left;if(lines)lines.push(['🚶',Ts(`${CT[id].zh}饥年，有人离乡`,`${CT[id].en}: a famine, some families leave`)]);}}}
function foodTick(lines){if(!CG)return;const S=foodState();const now=campaignMonth();if(S.last===now)return;S.last=now;
  for(const id in CG.T){if(!owned(id))continue;const e=foodTownEat(id);
    const lackV=foodTake(id,e.vil,0),lackG=foodTake(id,e.garr,0),lackF=foodTake(id,e.field,0);
    // restaurant grain is already taken by dynastyProduction this month; only queue its porters
    const blocks=k=>Math.floor((k||0)/FOOD.UPB);
    let hous=e.vil,mess=e.garr,kit=e.rest,n=blocks(e.vil+e.garr+e.rest);
    for(let i=0;i<n;i++){let kind='house';if(mess>=hous&&mess>=kit&&mess>0){kind='barracks';mess-=FOOD.UPB;}else if(kit>=hous&&kit>0){kind='restaurant';kit-=FOOD.UPB;}else{kind='house';hous-=FOOD.UPB;}foodQueue(id,kind,1);}
    const rest=foodRestMonth(id);if(rest.grain>0&&!rest.fed){CG.T[id].prosp=clamp(CG.T[id].prosp-.4,0,100);}
    else if(rest.fed){CG.T[id].prosp=clamp((CG.T[id].prosp||0)+.15,0,100);CG.T[id].foodHappy=1;}else CG.T[id].foodHappy=0;
    foodEffects(id,lackV+lackG+lackF,lines);
    if(lackF>0&&lines)lines.push(['⚠',Ts(`${CT[id].zh}出征部曲军粮不继`,`Field armies supplied from ${CT[id].en} go hungry`)]);}}
function foodMonthsTxt(mo){if(mo>=99)return Ts('粮足','well stocked');if(mo<1)return Ts('不足一个月','less than a month');const n=mo<10?mo.toFixed(1):String(Math.round(mo));return Ts(n+'个月',n+' months');}
function foodForecast(){const R=foodRealm(),mo=Math.max(0,R.months),label=foodMonthsTxt(mo);
  const warn=mo<3||(R.net<0&&mo<6),hung=Object.values(foodState().short).some(n=>n>=FOOD.HUNGER);
  const zh=`存粮 ${Math.round(R.stock)} · 月入 ${Math.round(R.monthIn)} · 月食 ${Math.round(R.monthEat)}（民${Math.round(R.vil)} · 军${Math.round(R.garr+R.field)} · 酒楼${Math.round(R.rest)}）· 净 ${R.net>=0?'+':''}${Math.round(R.net)} · 尚可维持 ${label}`;
  const en=`Stores ${Math.round(R.stock)} · in ${Math.round(R.monthIn)}/mo · eat ${Math.round(R.monthEat)}/mo (village ${Math.round(R.vil)} · troops ${Math.round(R.garr+R.field)} · kitchen ${Math.round(R.rest)}) · net ${R.net>=0?'+':''}${Math.round(R.net)} · ${label} of food left`;
  return {R,mo,warn,hung,line:Ts(zh,en),chip:hung?Ts('饥馑','Famine'):(warn?Ts('粮紧','Grain is tight'):Ts('粮储','Grain stores'))};}
function foodPaint(){const F=foodForecast();
  for(const t of campEl().querySelectorAll('.resource-tile'))if(/粮食|Grain/.test(t.textContent)){t.title=F.line;t.classList.toggle('food-warn',F.warn);t.classList.toggle('food-hunger',F.hung);
    let sub=t.querySelector('.food-eta');if(!sub){sub=document.createElement('span');sub.className='food-eta';t.appendChild(sub);}sub.textContent=Ts(`尚可 ${F.mo>=99?'—':(F.mo<1?'<1':F.mo<10?F.mo.toFixed(1):Math.round(F.mo))} 月`,` ${F.mo>=99?'—':(F.mo<1?'<1':F.mo<10?F.mo.toFixed(1):Math.round(F.mo))} mo left`);}
  let chip=$('foodChip');if(!chip){chip=document.createElement('div');chip.id='foodChip';chip.className='chip food-chip';const host=campEl().querySelector('.campaign-resources')||campEl().querySelector('.campaign-date')||campEl();host.appendChild(chip);}
  chip.textContent=(F.hung?'⚠ ':'')+F.chip+(F.mo<99?` · ${F.mo<1?'<1':(F.mo<10?F.mo.toFixed(1):Math.round(F.mo))}${Ts('月',' mo')}`:'');
  chip.title=F.line;chip.classList.toggle('warn',F.warn);chip.classList.toggle('hunger',F.hung);chip.hidden=false;
  const box=$('cUpkeep');if(box&&!box.querySelector('.food-fc')){const d=document.createElement('div');d.className='food-fc tip';box.appendChild(d);}
  const fc=box&&box.querySelector('.food-fc');if(fc)fc.textContent=F.line;}
{const _vu=vilUpkeep;vilUpkeep=function(id){const u=_vu(id);if(CG&&CG.T[id]&&CG.T[id].own==='qh')u.grain=foodVilSeason(id);return u;};}
{const old=campLoad;campLoad=function(){const r=old.apply(this,arguments);try{if(CG)foodMigrate();}catch(e){console.warn('food mig',e);}return r;};}
{const old=campStart;campStart=function(){const r=old.apply(this,arguments);try{if(CG)foodMigrate();}catch(e){console.warn('food mig',e);}return r;};}
{const old=endTurn;endTurn=function(){const before=CG&&campaignMonth(),r=old.apply(this,arguments);
  try{if(CG&&campaignMonth()!==before){const lines=(r&&r.lines)||[];foodTick(lines);if(r&&lines!==r.lines)r.lines.push(...lines.filter(l=>!r.lines.includes(l)));syncRes();}}catch(e){console.warn('food tick',e);}
  return r;};}
{const old=campUI;campUI=function(){const r=old.apply(this,arguments);try{if(MODE==='camp'&&CG)foodPaint();}catch(e){console.warn('food ui',e);}return r;};}
{const old=settleUI;settleUI=function(id,tab){const r=old.apply(this,arguments);try{if(owned(id))foodPaint();}catch(e){}return r;};}
{const old=whSpawnOut;whSpawnOut=function(T,k){const j=old.apply(this,arguments);try{if(j&&k==='grain')foodAssign(T,j);}catch(e){}return j;};}
{const old=whStep;whStep=function(T,dt){const spd=WH.SPD*dt;
  for(const j of T.jobs){if(j.type==='out'&&j.foodTo&&j.st==='back'&&j.d-spd<=0){j.st='deliver';j.d=0;j.mv=true;j.t=0;const start={x:j.x,y:j.y};j.VP=j.foodPath&&j.foodPath.length?[{x:j.x,y:j.y},...j.foodPath]:[start,j.foodTo];j.VL=foodPathLen(j.VP);}}
  const del=T.jobs.filter(j=>j.st==='deliver');T.jobs=T.jobs.filter(j=>j.st!=='deliver');
  old(T,dt);
  for(const j of del){j.d=Math.min(j.VL,j.d+spd);const q=foodAlong(j.VP,j.d);j.x=q.x;j.y=q.y;j.f=-1;j.ang=q.ang;j.ph=(j.ph||0)+spd/18;j.mv=j.d<j.VL;j.hold=true;
    if(j.d>=j.VL){j.t=(j.t||0)+dt;j.mv=false;if(j.t>.45)j.gone=true;}}
  T.jobs=T.jobs.concat(del.filter(j=>!j.gone));};}
{const old=whDrawWorker;whDrawWorker=function(g,j,S){old(g,j,S);if(j.st==='deliver'&&j.foodKind){g.save();g.font='700 9px "Noto Serif SC",serif';g.textAlign='center';g.fillStyle='rgba(40,28,16,.85)';g.fillText(j.foodKind==='barracks'?Ts('营饭','mess'):j.foodKind==='restaurant'?Ts('酒楼','kitchen'):Ts('门户','houses'),j.x,j.y+14);g.restore();}};}
// hungry villages grow more slowly (endTurn already halves growth at grain<=0; this covers rationing)
{if(typeof terrYield==='function'){const _ty=terrYield;terrYield=function(id){const y=_ty(id),s=CG&&CG.T[id];if(s&&s.foodMul&&s.foodMul<1&&y.silver)y.silver=Math.round(y.silver*s.foodMul);return y;};}}
window.__food={FOOD,foodState,foodMonthly,foodVilSeason,foodVilMonth,foodTroopMonth,foodRestMonth,foodTownEat,foodRealm,foodTick,foodMigrate,foodForecast,foodTake,foodSite,foodAssign,foodDest,foodQueue,V:FOOD.V};
