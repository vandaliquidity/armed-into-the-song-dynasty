'use strict';
// t268 raid rework on the tile map. Raiders no longer strike a neighbouring village instantly: each raid is a band
// that rides out tile by tile (RT.BM move a month), choosing its prey by value against defence - a weak supply post,
// a moving convoy, a herd, or a border village. A cut post breaks supply and trade beyond it until rebuilt. Bands are
// seen only inside your vision (towns, posts, armies); a Song band that comes within 2 tiles of a raider's path that
// month intercepts it and takes back the loot. The Threat layer shows the fog, raider vision and their paths.
const RT={V:'t291',ANIM:5,t0:null,BM:12,STEPS:6,LOAD_BM:8,LOAD_STEPS:4,REACH:80,INT:2,MAXB:8,vis:null,vsig:'',fog:null,fsig:'',legacy:0};
const RT_TR={xia:FR_TRIBE.xia,qiang:FR_TRIBE.qiang,
  bandit:{zh:'山贼',en:'Bandits',zh2:'山贼',en2:'bandits',col:'#6a4a2a',spr:'xia_foot',ch:'贼'},
  jin:{zh:'金',en:'Jin',zh2:'金骑',en2:'Jin horsemen',col:'#3a3a48',spr:'xia_iron',ch:'金'}};
const RT_K={xia:1.15,qiang:1.05,bandit:.9,jin:1.3};
function rtState(){if(!CG)return null;return CG.rt||(CG.rt={v:1,nid:1,bands:[],rob:{},stats:{out:0,cut:0,rob:0,herd:0,town:0,int:0,rep:0}});}
// ---------------------------------------------------------------- sources
function rtSrcTile(tr,src){if(tr==='qiang'){const c=frCamp(src);if(!c)return null;const p=frPos(src);return tlOf(p.x,p.y);}
  if(tr==='bandit'){const d=bdDef(src);if(!d)return null;const p=cwp(d.lon,d.lat);return tlOf(p.x,p.y);}return TL.town[src];}
function rtNearestFree(t){if(tlPass(t))return t;let best=null;tlNb(t,m=>{if(best==null&&tlPass(m))best=m;});return best;}
// ---------------------------------------------------------------- defence helpers
function rtArmyPow(t,r){let p=0;for(const a of CG.armies||[]){const us=armyUnits(a);if(!us.length)continue;if(tlDt(tlArmyTile(a),t)<=r)p+=bdPow(us);}return p;}
function rtConvoys(){const out=[];if(!CG.sn||!SN.t)return out;for(const r of ROUTES||[]){let P;try{P=snRoutePts(r.a,r.b);}catch(e){continue;}if(!P||P.length<2)continue;
  const f=(siH('cv',r.a,r.b)+campaignMonth()*.31)%1,q=P[Math.min(P.length-1,Math.floor(f*(P.length-1)))];const t=tlOf(q.x,q.y);if(!tlPass(t))continue;
  let g=25;for(const p of CG.sn.posts)if(!p.cut&&SN_K[p.k].net==='t'&&tlDt(p.t,t)<=4)g+=snGuard(p);out.push({key:[r.a,r.b].sort().join('|'),r,t,def:g+rtArmyPow(t,3),v:r.v});}return out;}
function rtTargets(b){const R=new Map();tlReach([b.home],RT.REACH,(t,c)=>{if(!R.has(t))R.set(t,c);},new Set());const out=[],k=RT_K[b.tr]||1;
  const add=(kind,id,t,val,def)=>{const c=R.get(t);if(c==null)return;out.push({kind,id,t,val,def,c,s:val*b.men*k/(def+20)/(1+c/30)});};
  for(const p of (CG.sn?.posts||[])){if(p.cut)continue;const val={post:40,camp:70,way:35}[p.k]+(SN_K[p.k].net==='s'?20:0);add('post',p.id,p.t,val,snGuard(p)+rtArmyPow(p.t,2));}
  for(const c of rtConvoys())add('conv',c.key,c.t,20+c.v*2,c.def);
  for(const h of (CG.lv?.herds||[])){if(h.own!=='qh'||h.with)continue;add('herd',h.id,h.t,25+h.n,15+rtArmyPow(h.t,2));}
  if(b.tr==='xia'||b.tr==='qiang'){for(const x of frTargets(b.tr,b.src)){const t=TL.town[x.id];if(t==null)continue;add('town',x.id,t,60+(CG.T[x.id].prosp||0)*.3,frDef(x.id).v);}}
  return out.filter(x=>x.def<b.men*k*1.6).sort((a,b2)=>b2.s-a.s||String(a.id).localeCompare(String(b2.id)));}
function rtPick(b,i){const c=rtTargets(b);if(!c.length)return null;const top=c.slice(0,3);return top[Math.min(top.length-1,Math.floor(Math.pow(siH('rtp',b.tr,b.src,campaignMonth(),i),2)*top.length))];}
function rtBlock(goal){const B=new Set();for(const id in CG.T){const o=CG.T[id].own;if(o==='qh'||o==='song'){const t=TL.town[id];if(t!==goal)B.add(t);}}return B;}
function rtPlan(b,goal){const p=tlPath(b.t,goal,rtBlock(goal));b.path=p?p.slice():[];return !!p;}
// ---------------------------------------------------------------- spawning
function rtSpawn(tr,src,men,lines,i,force){const S=rtState();if(!S||!tlEnsure())return null;if(!force&&S.bands.filter(b=>b.st!=='dead').length>=RT.MAXB)return null;let t=rtSrcTile(tr,src);if(t==null)return null;t=rtNearestFree(t);if(t==null)return null;
  const b={id:S.nid++,tr,src,home:t,t,men:Math.round(men),st:'out',born:campaignMonth(),loot:null,trail:[t],seen:0};const tg=force&&force.t!=null?force:rtPick(b,i||0);if(!tg)return null;b.tg={kind:tg.kind,id:tg.id,t:tg.t};
  if(!rtPlan(b,tg.t))return null;S.bands.push(b);S.stats.out++;rtNotice(b,lines);return b;}
function rtNotice(b,lines){if(b.seen||!rtSeen(b.t))return;b.seen=1;const T=RT_TR[b.tr],L=rtTgName(b.tg);const m=[b.tr==='jin'?'⚔':'🐎',Ts(`斥候急报：${T.zh2}${b.men}人出动，似欲取${L[0]}`,`Scouts: ${b.men} ${T.en2} are out, riding for ${L[1]}`)];if(lines)lines.push(m);else cgLog(m[0],m[1]);}
function rtTgName(tg){if(!tg)return ['?','?'];if(tg.kind==='post'){const p=snPost(tg.id);const K=p&&SN_K[p.k];return K?[`${K.zh}`,`your ${K.en.toLowerCase()}`]:['营站','a post'];}
  if(tg.kind==='conv'){const [a,c]=String(tg.id).split('|');return [`${CT[a]?.zh||''}—${CT[c]?.zh||''}商队`,`the ${CT[a]?.en||''}–${CT[c]?.en||''} caravan`];}
  if(tg.kind==='herd')return ['自家畜群','your herd'];return [CT[tg.id]?.zh||tg.id,CT[tg.id]?.en||tg.id];}
// the old instant monthly raids now send out bands (same rate and sources)
{const old=frRaids;frRaids=function(F,tr,lines){if(RT.legacy||!CG||!tlEnsure())return old.apply(this,arguments);const mo=F.mo,sea=FR_SEASON[seasonOf(CG.turn)]||1,D=[.75,1,1.3][CG.diff??1]||1;
  const srcs=tr==='xia'?frXiaSources():FR_CAMPS.map(c=>c.id);if(!srcs.length)return;const ang=(CG.lv?.anger?.[tr]||0)*.15;
  const rate=((tr==='xia'?.9:.6)*sea*(.6+F.str[tr]/(tr==='xia'?7000:2500))+ang)*D;const n=Math.min(3,Math.floor(rate+siH('frn',tr,mo)));
  for(let i=0;i<n;i++){const src=srcs[Math.floor(siH('frs',tr,mo,i)*srcs.length)];const men=frBandMen(F,tr,src);if(men<40)continue;rtSpawn(tr,src,men,lines,i);}};}
function rtExtra(lines){const mo=campaignMonth();if(mo<FR.START)return;
  if(typeof bdState==='function')for(const b of bdState().list){if(!bdActive(b)||b.quiet>0||b.men<40)continue;if(siH('rtb',b.id,mo)<.22)rtSpawn('bandit',b.id,Math.round(b.men*.6),lines,0);}
  const posts=(CG.sn?.posts||[]).filter(p=>!p.cut);if(!posts.length)return;const ang=(CG.lv?.anger?.jin||0)*.05;
  for(const id of Object.keys(CG.T).filter(x=>CG.T[x].own==='jin').sort()){const t=TL.town[id];if(t==null||!posts.some(p=>tlDt(p.t,t)<=14))continue;if(siH('rtj',id,mo)<.12+ang)rtSpawn('jin',id,90+Math.round(siH('rtjm',id,mo)*80),lines,0);}}
{const old=frMonth;frMonth=function(lines){const F=CG&&CG.fr,was=F&&F.mo===campaignMonth()&&F.ran;const r=old.apply(this,arguments);try{if(CG&&!was&&!RT.legacy&&tlEnsure())rtExtra(lines);}catch(e){console.error('rt extra',e);}return r;};}
// Cargo is a finite local inventory, not access to the realm's purchasing pool.
const RT_CARGO=['grain','silver','horse','hide','ore','timber','cloth','gold','cap'];
function rtHasLoad(b){return RT_CARGO.some(k=>(b.loot?.[k]||0)>0)||(CG.lv?.herds||[]).some(h=>h.with===b.id);}
function rtLimits(b){return b.st==='back'&&rtHasLoad(b)?{points:RT.LOAD_BM,tiles:RT.LOAD_STEPS}:{points:RT.BM,tiles:RT.STEPS};}
function rtEtaMonths(b){const limit=rtLimits(b);let mo=0,at=b.t,i=0;
 while(i<b.path.length){let spent=0,steps=0,start=i;while(i<b.path.length&&steps<limit.tiles){const n=b.path[i],c=tlStepCost(at,n);if(!Number.isFinite(c)||c>limit.points)return Infinity;if(spent+c>limit.points+1e-6)break;spent+=c;at=n;i++;steps++;}if(i===start)return Infinity;mo++;}return mo;
}
function rtTakeCargo(box,capacity){const loot={};if(!box)return loot;let room=Math.max(0,Math.floor(capacity));
 for(const k of RT_CARGO){if(k==='cap')continue;const n=Math.min(room,Math.max(0,Math.floor(box[k]||0)));if(n){box[k]-=n;loot[k]=n;room-=n;}if(!room)break;}return loot;
}
function rtAddCargo(b,goods){b.loot=b.loot||{};for(const k of RT_CARGO)if(goods?.[k]>0)b.loot[k]=(b.loot[k]||0)+goods[k];}
function rtRecoverCargo(b,a){const L=b.loot;if(!L||b.lootRecovered)return;
 const origin=L.origin,home=origin&&CG.T[origin]&&['qh','song'].includes(CG.T[origin].own)?origin:a.loc&&owned(a.loc)?a.loc:HOME,s=CG.T[home];
 for(const k of RT_CARGO){const n=Math.max(0,Math.floor(L[k]||0));if(!n)continue;if(k==='cap')s.pop=(s.pop||0)+n;else if(k==='silver'&&home===HOME)CAMP.res.silver=(CAMP.res.silver||0)+n;else s.st[k]=(s.st[k]||0)+n;}
 b.lootRecovered=true;b.loot=null;syncRes();
}
function rtDeliverCargo(b){if(b.lootDelivered||!b.loot)return;const L=b.loot;let box=null,people=null;
 if(b.tr==='xia'||b.tr==='jin'){const s=CG.T[b.src];if(s?.own===b.tr){box=s.stock||(s.st||(s.st={}));people=s;}}
 else if(b.tr==='qiang'){const c=frState().camps[b.src];if(c){box=c.economy||(c.loot||(c.loot={}));people=c.economy||null;}}
 else if(b.tr==='bandit'){const c=bdGet(b.src);if(c&&bdActive(c))box=c.stores||(c.stores={});}
 if(box)for(const k of RT_CARGO){const n=Math.max(0,Math.floor(L[k]||0));if(!n)continue;if(k==='cap'&&people)people.pop=(people.pop||0)+n;else box[k]=(box[k]||0)+n;}
 b.lootDelivered=true;b.loot=null;
}
// ---------------------------------------------------------------- the month's ride
function rtFight(b,pow,h){const A=pow*(.85+.3*h),R=b.men*(RT_K[b.tr]||1)*(.85+.3*siH('rtf',b.id,campaignMonth()));return {win:A>=R,A,R};}
function rtIntercept(b,lines){if(b.st==='dead'||b.st==='home')return false;const tr=b.trail;let best=null,bd=99;for(const a of CG.armies||[]){const us=armyUnits(a);if(!us.length)continue;const at=tlArmyTile(a);for(const t of tr){const d=tlDt(at,t);if(d<=RT.INT&&d<bd){bd=d;best=a;}}}
  if(!best)return false;const S=rtState(),pow=bdPow(armyUnits(best))+rtArmyPow(tlArmyTile(best),RT.INT)-bdPow(armyUnits(best)),T=RT_TR[b.tr],f=rtFight(b,pow,siH('rti',b.id,best.id));
  if(f.win){const loss=Math.min(.2,.1*f.R/Math.max(1,f.A));for(const u of armyUnits(best))u.men=Math.max(1,Math.round(u.men*(1-loss)));b.st='dead';S.stats.int++;let got='';
    if(b.loot){const L=b.loot;got=Ts(`，夺回粮${L.grain||0}、银${L.silver||0}${L.cap?`，救回${L.cap}人`:''}`,`, recovering ${L.grain||0} grain and ${L.silver||0} silver${L.cap?`, rescuing ${L.cap} captives`:''}`);rtRecoverCargo(b,best);}
    for(const h of (CG.lv?.herds||[]))if(h.with===b.id){h.with=null;h.own='qh';h.t=b.t;got+=Ts('，畜群赶回',', and the herd');}
    if(b.tr==='bandit'){const g=bdGet(b.src);if(g)g.men=Math.max(0,g.men-Math.round(b.men*.6));}
    lines.push(['⚔',armyName(best)+' · '+Ts(`截击${T.zh2}${b.men}人，破之${got}`,`intercepted ${b.men} ${T.en2} and broke them${got}`)]);}
  else{for(const u of armyUnits(best))u.men=Math.max(1,Math.round(u.men*.82));b.men=Math.round(b.men*.75);lines.push(['⚠',armyName(best)+' · '+Ts(`截击${T.zh2}失利`,`tried to stop the ${T.en2} and was thrown back`)]);}
  b.seen=1;return f.win;}
function rtArrive(b,lines){if(b.raidResolved||b.st==='dead'||b.st==='home'||b.st==='back'||b.t!==b.tg?.t)return;b.raidResolved=true;const S=rtState(),T=RT_TR[b.tr],tg=b.tg,mo=campaignMonth(),h=siH('rta',b.id,mo),L=rtTgName(tg);b.loot=b.loot||{grain:0,silver:0};
  if(tg.kind==='post'){const p=snPost(tg.id);if(!p||p.cut){b.st='back';return;}const f=rtFight(b,0,0);const D=(snGuard(p)+rtArmyPow(p.t,RT.INT))*(.85+.3*h);
    if(f.R>D){p.cut=1;p.cutBy=b.tr;p.cutAt=mo;rtAddCargo(b,rtTakeCargo(p.st||p.stock,Math.ceil(b.men*.5)));SN.sig='';S.stats.cut++;if(typeof campRefresh==='function')campRefresh();lines.push(['🔥',Ts(`${T.zh2}${b.men}人焚毁${L[0]}，其外补给断绝`,`${b.men} ${T.en2} burned ${L[1]}: supply beyond it is cut until it is retaken or rebuilt`)]);}
    else{b.men=Math.round(b.men*.6);S.stats.rep++;lines.push(['🛡',Ts(`${L[0]}守兵击退${T.zh2}`,`The guard at ${L[1]} drove off the ${T.en2}`)]);}}
  else if(tg.kind==='conv'){const c=rtConvoys().find(x=>x.key===tg.id);const D=(c?c.def:25)*(.85+.3*h),f=rtFight(b,0,0);
    if(f.R>D){const cargo=rtTakeCargo(c?.cargo,Math.ceil(b.men*.5));rtAddCargo(b,cargo);S.rob[tg.id]=mo+2;S.stats.rob++;lines.push(['🐫',Ts(`${T.zh2}劫掠${L[0]}，商路两月受扰`,`${T.en2} raided ${L[1]}: trade is disrupted for two months`)]);}
    else{b.men=Math.round(b.men*.7);S.stats.rep++;lines.push(['🛡',Ts(`商队护卫击退${T.zh2}`,`Caravan guards beat off the ${T.en2}`)]);}}
  else if(tg.kind==='herd'){const H=(CG.lv?.herds||[]).find(x=>x.id===tg.id&&x.own==='qh'&&!x.with);if(H&&tlDt(H.t,b.t)<=2){const D=(15+rtArmyPow(H.t,RT.INT))*(.85+.3*h),f=rtFight(b,0,0);
      if(f.R>D){H.with=b.id;S.stats.herd++;lines.push([H.kind==='cow'?'🐄':'🐑',Ts(`${T.zh2}赶走自家${H.kind==='cow'?'牛':'羊'}${H.n}头`,`${T.en2} drove off ${H.n} of your ${H.kind==='cow'?'cattle':'sheep'}`)]);}
      else{b.men=Math.round(b.men*.7);lines.push(['🛡',Ts('牧人与乡兵护住畜群','Herders and militia kept the herd')]);}}}
  else if(tg.kind==='town'){const F=frState(),x=frRaid(F,b.tr,b.src,tg.id,b.men,lines,{id:b.id,travelling:true});S.stats.town++;if(x&&x.res==='looted'&&x.loot){rtAddCargo(b,x.loot);b.loot.origin=tg.id;}else if(x)b.men=x.men;}
  b.st='back';}
function rtStep(b,budget,maxTiles=rtLimits(b).tiles){let spent=0,steps=0;while(b.path.length&&steps<maxTiles){const n=b.path[0];
 if(Math.max(Math.abs(n%TL.W-b.t%TL.W),Math.abs(Math.floor(n/TL.W)-Math.floor(b.t/TL.W)))!==1||!tlPass(n))break;
 const c=tlStepCost(b.t,n);if(spent+c>budget+1e-6)break;spent+=c;b.t=n;b.path.shift();b.trail.push(n);steps++;}return !b.path.length;}
function rtMonth(force,ext){const S=rtState();if(!S||!tlEnsure())return;const mo=campaignMonth();if(!force&&S.mo===mo)return;S.mo=mo;const lines=[];
  if(typeof lvMonth==="function")lvMonth(force);
  for(const b of S.bands){if(b.st==='dead'||b.st==='home')continue;b.trail=[b.t];
    if(b.st==='out'&&b.tg&&b.tg.kind==='conv'){const c=rtConvoys().find(x=>x.key===b.tg.id);if(c&&c.t!==b.tg.t){b.tg.t=c.t;rtPlan(b,c.t);}else if(!c){b.st='back';b.path=[];}}
    if(b.st==='out'&&b.tg&&b.tg.kind==='herd'){const H=(CG.lv?.herds||[]).find(x=>x.id===b.tg.id);if(H&&H.t!==b.tg.t&&!H.with){b.tg.t=H.t;rtPlan(b,H.t);}}
    if(b.st==='back'&&!b.path.length)rtPlan(b,b.home);
    const goal=b.st==='back'?b.home:b.tg?.t,blocked=rtBlock(goal),next=b.path[0];
    if(b.t!==goal&&(!b.path.length||Math.max(Math.abs(next%TL.W-b.t%TL.W),Math.abs(Math.floor(next/TL.W)-Math.floor(b.t/TL.W)))!==1||b.path.some(t=>!tlPass(t)||blocked.has(t)))){if(!rtPlan(b,goal))continue;}
    const limits=rtLimits(b),done=rtStep(b,limits.points,limits.tiles);for(const h of (CG.lv?.herds||[]))if(h.with===b.id)h.t=b.t;
    if(rtIntercept(b,lines))continue;
    if(done&&b.st==='out'&&b.t===b.tg?.t){rtArrive(b,lines);if(b.st==='back')rtPlan(b,b.home);}
    else if(done&&b.st==='back'&&b.t===b.home){rtDeliverCargo(b);b.st='home';for(const h of (CG.lv?.herds||[]))if(h.with===b.id){h.with=null;h.own=b.tr==='bandit'?'xia':b.tr==='qiang'?'xia':b.tr;h.home=b.tr==='xia'||b.tr==='jin'?b.src:h.home;h.t=b.home;}}
    rtNotice(b,lines);}
  S.bands=S.bands.filter(b=>b.st!=='dead'&&b.st!=='home'||mo-b.born<1);
  for(const l of lines){if(ext)ext.push(l);else cgLog(l[0],l[1]);}RT.vsig='';RT.t0=typeof CTIME!=='undefined'?CTIME:null;if(typeof MP!=='undefined')MP.ver++;}
{const old=beginBattlePhase;beginBattlePhase=function(){const go=CG&&CG.phase===2;const r=old.apply(this,arguments);try{if(go&&!RT.legacy)rtMonth();}catch(e){console.error('rt month',e);}return r;};}
// robbed routes trade at 40% for two months
{const old=tradeRoutes;tradeRoutes=function(){const out=old.apply(this,arguments);try{const S=CG&&CG.rt;if(S&&out)for(const r of out){const k=[r.a,r.b].sort().join('|');if((S.rob[k]||0)>campaignMonth())r.v=Math.round(r.v*.4);}}catch(e){}return out;};}
// ---------------------------------------------------------------- vision and fog
function rtVisSig(){let s=campaignMonth()+'|'+(CG.phase||0);for(const a of CG.armies||[])s+=','+tlArmyTile(a);for(const p of (CG.sn?.posts||[]))s+=';'+p.t+(p.cut?'x':'');for(const id in CG.T){const o=CG.T[id].own;if(o==='qh')s+=id.length;}return s;}
function rtVision(){if(!tlEnsure())return null;const sig=rtVisSig();if(RT.vis&&RT.vsig===sig)return RT.vis;const W=TL.W,H=TL.H,v=new Uint8Array(W*H);
  const disc=(t,r)=>{if(t==null)return;const i0=t%W,j0=Math.floor(t/W),r2=r*r;for(let j=Math.max(0,j0-r);j<=Math.min(H-1,j0+r);j++)for(let i=Math.max(0,i0-r);i<=Math.min(W-1,i0+r);i++)if((i-i0)*(i-i0)+(j-j0)*(j-j0)<=r2)v[j*W+i]=1;};
  for(const id in CG.T){const o=CG.T[id].own;if(o==='qh')disc(TL.town[id],id===HOME?7:5);else if(o==='song')disc(TL.town[id],3);}
  for(const p of (CG.sn?.posts||[]))if(!p.cut)disc(p.t,SN_K[p.k].vis+1);
  for(const a of CG.armies||[])disc(tlArmyTile(a),6);
  RT.vis=v;RT.vsig=sig;RT.fog=null;return v;}
function rtSeen(t){const v=rtVision();return !!(v&&t!=null&&v[t]);}
function rtFogCanvas(){const v=rtVision();if(!v)return null;if(RT.fog&&RT.fsig===RT.vsig)return RT.fog;const W=TL.W,H=TL.H,c=mkCanvas(W,H),g=c.getContext('2d'),im=g.createImageData(W,H);
  for(let i=0;i<W*H;i++){const o=i*4;im.data[o]=28;im.data[o+1]=30;im.data[o+2]=44;im.data[o+3]=v[i]?0:128;}g.putImageData(im,0,0);RT.fog=c;RT.fsig=RT.vsig;return c;}
// ---------------------------------------------------------------- drawing
// after a month resolves the band is seen riding its month's trail for RT.ANIM seconds, then waits at its tile
function rtBandScr(b){const T=b.trail;let q;if(T&&T.length>1&&RT.t0!=null&&typeof CTIME!=='undefined'){const k=Math.max(0,Math.min(1,(CTIME-RT.t0)/RT.ANIM)),f=k*(T.length-1),i=Math.min(T.length-2,Math.floor(f)),u=f-i,A=tlXY(T[i]),B2=tlXY(T[i+1]);q={x:A.x+(B2.x-A.x)*u,y:A.y+(B2.y-A.y)*u};}else q=tlXY(b.t);return c2s(q.x,q.y);}
function rtDrawBand(g,b,sc,threat){const s=rtBandScr(b);if(!mlVis(s,120))return;const T=RT_TR[b.tr],ph=CTIME*1.4,n=b.men>150?4:3;let face=0;const T2=b.trail;if(T2&&T2.length>1&&RT.t0!=null&&CTIME-RT.t0<RT.ANIM){const k=(CTIME-RT.t0)/RT.ANIM,i=Math.min(T2.length-2,Math.floor(k*(T2.length-1))),A=tlXY(T2[i]),B2=tlXY(T2[i+1]);face=Math.atan2(B2.y-A.y,B2.x-A.x);}const nx=RT.t0!=null&&CTIME-RT.t0<RT.ANIM?null:b.path[0];if(nx!=null){const q=tlXY(nx),e=c2s(q.x,q.y);face=Math.atan2(e.y-s.y,e.x-s.x);}
  if(threat){g.save();g.strokeStyle='rgba(220,70,50,.55)';g.lineWidth=1.2*sc;g.setLineDash([2*sc,3*sc]);g.beginPath();g.arc(s.x,s.y,4.5*TL.S*CC.z,0,TAU);g.stroke();g.setLineDash([]);
    if(b.path.length){g.strokeStyle=b.st==='back'?'rgba(255,190,110,.85)':'rgba(240,80,60,.9)';g.lineWidth=2.4*sc;g.setLineDash([6*sc,4*sc]);g.beginPath();g.moveTo(s.x,s.y);const st=Math.max(1,Math.floor(b.path.length/60));for(let i=0;i<b.path.length;i+=st){const q=tlXY(b.path[i]),e=c2s(q.x,q.y);g.lineTo(e.x,e.y);}const q=tlXY(b.path[b.path.length-1]),e=c2s(q.x,q.y);g.lineTo(e.x,e.y);g.stroke();g.setLineDash([]);
      if(b.st==='out'){const pu=1+.25*Math.sin(CTIME*4);g.strokeStyle='rgba(255,60,40,.9)';g.lineWidth=2*sc;g.beginPath();g.arc(e.x,e.y,11*sc*pu,0,TAU);g.stroke();}}g.restore();}
  g.fillStyle=T.col;g.globalAlpha=.35;g.beginPath();g.ellipse(s.x,s.y+6*sc,22*sc,10*sc,0,0,TAU);g.fill();g.globalAlpha=1;
  for(let i=0;i<n;i++){const ox=((i%3)-1)*12*sc,oy=Math.floor(i/3)*10*sc+(i%2)*4*sc;const spr=T.spr;if(!sprUnit(spr,s.x+ox,s.y+oy,9.5*sc,face,frontierWalkFrame(spr,ph+i*.13))){g.fillStyle=T.col;g.beginPath();g.arc(s.x+ox,s.y+oy,4*sc,0,TAU);g.fill();}}
  const L=rtTgName(b.tg);shipPill(g,`${Tz(T.zh2,T.en2)} ${b.men} · ${b.st==='back'?Tz('携掠而归','riding home'):Tz('→'+L[0],'→ '+L[1])}`,s.x,s.y-26*sc,Math.max(10,10.5*sc),b.st==='back'?'#ffb070':'#ff8a70');}
function rtDraw(g){if(!CG||MODE!=='camp'||!CG.rt||!TL.ready)return;const S=CG.rt,sc=iconScale(),threat=rsLayer()==='threat';
  for(const b of S.bands){if(b.st==='dead'||b.st==='home')continue;if(!rtSeen(b.t))continue;rtDrawBand(g,b,sc,threat);}}
// the fog changes only when vision does: it is painted into the cached static layer (under the threat overlays)
function rtDrawFog(g){if(!CG||MODE!=='camp'||!TL.ready||rsLayer()!=='threat')return;const f=rtFogCanvas();if(!f)return;const a=c2s(0,0),b=c2s(TL.W*TL.S,TL.H*TL.S);g.save();g.imageSmoothingEnabled=true;g.drawImage(f,a.x,a.y,b.x-a.x,b.y-a.y);g.restore();}
{const old=rsDrawLayers;rsDrawLayers=function(g){try{rtDrawFog(g);}catch(e){console.error('rt fog',e);}return old.apply(this,arguments);};}
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{if(CG&&TL.ready&&rsLayer()==='threat'){rtVision();k+='|rv'+Math.floor(siH(RT.vsig)*1e5);}}catch(e){}return k;};}
{const old=drawRaids;drawRaids=function(g){const r=old.apply(this,arguments);try{rtDraw(g);}catch(e){console.error('rt draw',e);}return r;};}
// ---------------------------------------------------------------- picking a band, riding out after it
{const old=campPick;campPick=function(sx,sy){const h=old.apply(this,arguments);if(h&&h.a)return h;try{const S=CG&&CG.rt;if(S&&TL.ready){const sc=iconScale();for(const b of S.bands){if(b.st==='dead'||b.st==='home'||!rtSeen(b.t))continue;const s=rtBandScr(b);if(Math.hypot(s.x-sx,s.y-sy)<20*sc)return {band:b.id};}}}catch(e){}return h;};}
function rtBandCard(b){const T=RT_TR[b.tr],L=rtTgName(b.tg),w=rsEl('div','sw-band');let cost=0;for(let i=0;i<b.path.length;i++)cost+=tlStepCost(i?b.path[i-1]:b.t,b.path[i]);const mo=Math.max(1,rtEtaMonths(b));
  w.innerHTML=`<div class="sw-title">${T.ch} ${Ts(T.zh2,T.en2)} · ${b.men}${Ts('人','')}</div><div class="tip">${b.st==='back'?Ts('满载而归','Riding home with loot'):Ts(`目标：${L[0]}（约${mo}月可至）`,`Target: ${L[1]} (about ${mo} month${mo>1?'s':''} away)`)}<br>${Ts('部曲行至其路线两程之内即可截击。','A band of yours that comes within 2 tiles of its path this month intercepts it.')}</div>`;
  for(const a of CG.armies||[]){if(!armyUnits(a).length)continue;const p=tlArmyPath(a,b.t);if(!p)continue;const e=rtsEtaTxt(rtsEta(a,p));const bt=btn(`⚔ ${armyName(a)}`,`⚔ ${armyName(a)}`,()=>{if(rtHuntOrder(a,{band:b.id})){cgLog('⚔',armyName(a)+' · '+Ts('出兵截击','rides out to intercept'));sfx('order');}CSEL={a:a.id};campUI();});bt.className+=' rtGo';bt.dataset.army=a.id;bt.style.cssText='display:block;text-align:left';bt.insertAdjacentHTML('beforeend',`<br><small>${Ts('出兵截击','ride out to intercept')} · ${Ts(e[0],e[1])}</small>`);w.appendChild(bt);}
  return w;}
{const old=selPanel;selPanel=function(){if(CSEL&&CSEL.band!=null&&CG&&CG.rt){const b=CG.rt.bands.find(x=>x.id===CSEL.band);if(b&&b.st!=='dead'){const w=rsEl('div');w.appendChild(rtBandCard(b));return w;}}return old.apply(this,arguments);};}
// Explicit hostile orders share the normal tile march and existing combat owners.
// Keep the target on tp itself: replacing/cancelling the route also ends pursuit.
function rtHuntApproaches(t){const out=[];
 if(tlPass(t)&&!tlBattleAt(t))out.push(t);else tlNb(t,n=>{if(tlPass(n)&&!tlBattleAt(n))out.push(n);});
 return out;
}
function rtHuntGoal(h){
 if(h.band!=null){const b=CG.rt?.bands.find(b=>b.id===h.band);return b&&b.st!=='dead'&&b.st!=='home'&&rtSeen(b.t)?rtHuntApproaches(b.t):null;}
 const b=bdGet(h.bd);if(!b||!bdActive(b))return null;
 const d=bdDef(b.id),q=cwp(d.lon,d.lat);return rtHuntApproaches(tlOf(q.x,q.y));
}
function rtHuntPath(a,h){const goal=rtHuntGoal(h);if(goal==null)return null;
 const tiles=Array.isArray(goal)?goal:[goal];let best=null;
 for(const t of tiles){const p=tlArmyPath(a,t);if(p&&(!best||p.cost<best.p.cost))best={t,p};}return best;
}
function rtHuntOrder(a,h){if(!CG||CG.phase>2||!a||!armyUnits(a).some(u=>u.men>0))return false;
 const r=rtHuntPath(a,h);if(!r){cgLog('⚠',Ts('无法到达目标','No route to target'));return false;}
 if(!tlOrder(a,r.t,0))return false;
 a.tp=a.tp||{g:r.t,p:[],c:0};a.tp.hunt={...h};return true;
}
{const old=tlMarch;tlMarch=function(){const orders=[];
 for(const a of CG.armies||[]){const h=a.tp?.hunt;if(!h)continue;
  const r=rtHuntPath(a,h);if(!r||!armyUnits(a).some(u=>u.men>0)){a.tp=null;cgLog('⚠',armyName(a)+' · '+Ts('目标消失或道路不通，停止追击','target lost or route blocked; pursuit halted'));continue;}
  a.tp={g:r.t,p:r.p.slice(),c:r.p.cost,hunt:h};orders.push({a,h,t:r.t});
 }
 const result=old.apply(this,arguments);
 for(const {a,h,t} of orders){if(h.bd&&tlArmyTile(a)===t){a.tp=null;
   const r=bdSuppress(h.bd,a);if(!r.ok)cgLog('⚠',armyName(a)+' · '+Ts('抵达山寨，等待补给后再进攻','at the camp; restore supply before attacking'));
  }else if(!a.tp&&h.band!=null){a.tp={g:t,p:[],c:0,hunt:h};}
 }
 return result;
};}
{const old=campClick;campClick=function(x,y,button){if(CG&&CG.phase<=2){const h=campPick(x,y),as=rtsArmies();
 if(h&&(h.band!=null||h.bd)&&button===2&&as.length){for(const a of as)rtHuntOrder(a,h);sfx('order');campUI();return;}
 }return old.apply(this,arguments);};}
{const old=bdPanel;bdPanel=function(id){const w=old.apply(this,arguments),b=bdGet(id);if(!b||!bdActive(b))return w;
 for(const a of CG.armies||[]){if(!armyUnits(a).some(u=>u.men>0))continue;const r=rtHuntPath(a,{bd:id});if(!r)continue;
 const e=rtsEtaTxt(rtsEta(a,r.p)),bt=btn(`⚔ ${armyName(a)} · 进攻`,`⚔ ${armyName(a)} · Attack`,()=>{if(rtHuntOrder(a,{bd:id})){CSEL={a:a.id};sfx('order');}campUI();});
 bt.className+=' rtCampGo';bt.dataset.army=a.id;bt.insertAdjacentHTML('beforeend',`<br><small>${Ts(e[0],e[1])}</small>`);w.appendChild(bt);
 }return w;
};}
{const old=selPanel;selPanel=function(){const w=old.apply(this,arguments),a=CG?.armies.find(a=>a.id===CSEL?.a),h=a?.tp?.hunt;
 if(h){const name=h.bd?Ts(bdDef(h.bd).zh,bdDef(h.bd).en):Ts('游掠部队','raiding band');const row=rsEl('div','sw-row');
 row.appendChild(rsEl('span','tip',Ts('追击：','Pursuing: ')+name));const b=btn('停止追击','Cancel pursuit',()=>{a.tp=null;tlSync(a);campUI();});b.className+=' rtCancel';row.appendChild(b);w.appendChild(row);}
 return w;
};}
// Threat-layer legend: fog and raider paths
if(typeof ML_LEG!=='undefined'&&typeof ML_LEG.threat==='function'){const old=ML_LEG.threat;ML_LEG.threat=function(){return old.apply(this,arguments)+`<span><i style="background:rgba(28,30,44,.55)"></i>${Ts('迷雾：营站、城邑、部曲视野之外不见敌踪','fog: raiders unseen beyond your towns, posts and bands')}</span><span><i style="background:#f05038"></i>${Ts('贼骑去路','raider path')}</span>`;};}
window.__rt={RT,rtPlan,rtStep,rtLimits,rtEtaMonths,rtTakeCargo,rtDeliverCargo,RT_TR,rtState,rtSpawn,rtMonth,rtTargets,rtPick,rtVision,rtSeen,rtConvoys,rtIntercept,rtArrive,rtFogCanvas,rtBandCard,V:RT.V};
