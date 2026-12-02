'use strict';
// v0.78 (t273/t274) One village, a land of resources. The filler "empty villages" (every village or market hamlet that started
// unoccupied, the refugee hamlets and district farms) are gone from the map and the campaign; Qinghe is the only village you
// run. The land around it instead carries resource nodes on map tiles, placed by terrain and drawn with the same painted
// art and scale as the old village nodes (the small diamond resource icons are gone):
//  - mountain flanks: tea gardens, iron mines and coal workings (and some quarries);
//  - hills and woodland: timber camps stand on forest edges and cut a finite stock (dense → sparse → stumps → plains); plains/steppe: grain fields and a few pastures (horse runs, sheepfolds - sparse); remote mountain flanks may hide a gold mine;
//  - desert edges: salt pans.
// Holding land: a node is worked once you raise a work camp on it (outpost -> stockade -> fort), which needs a military
// presence close by: Qinghe, a held fort, a supply post or camp, or a band in the field. Control does not decay - a held
// node stays yours until an enemy (Xia/Qiang/Jin raiders, see raid-tiles.js) reaches it and takes it. Unguarded nodes on
// the frontier are easy pickings; a stockade, a post's guard or a band nearby make raiders fight. Exposed holdings show
// on the Threat layer. Every held node costs monthly upkeep that grows with how many you hold, so spreading thin is costly.
// Node output piles up at the node (to its store cap) and reaches Qinghe only when a horse carriage hauls it (carriages.js).
// Old saves: unoccupied villages are removed; any you held become a held node at the same tile (with a stockade if it was
// built up), their stores and half their people move to Qinghe, a small building refund is paid, garrisons withdraw to
// Qinghe and field bands keep their tiles.
const TN={V:'t286',ver:0,psig:'',pres:null,gone:new Set(),ready:false,LV:[['无主','Unworked'],['工棚','Work camp'],['栅寨','Stockade'],['堡垒','Fort']],
  COST:[null,{silver:40,timber:40},{silver:80,timber:100,stone:30},{silver:150,timber:140,stone:90,ore:30}],MULT:[0,1,1.3,1.6],CAP:[0,120,200,320],GUARD:[0,20,70,160],
  UP:[0,.5,1,2],UPK:.12,CELL:7,FILL:.6};
const TN_K={
  tea:{zh:'茶园',en:'Tea gardens',y:{tea:10}},iron:{zh:'铁矿',en:'Iron mine',y:{ore:14}},coal:{zh:'石炭窑',en:'Coal workings',y:{coal:14}},
  stone:{zh:'采石场',en:'Quarry',y:{stone:16}},timber:{zh:'林场',en:'Timber camp',y:{timber:20}},grain:{zh:'屯田',en:'Grain fields',y:{grain:24}},
  salt:{zh:'盐池',en:'Salt pans',y:{salt:10}},horse:{zh:'马场',en:'Horse run',y:{horse:3,hide:3}},sheep:{zh:'羊圈',en:'Sheepfold',y:{hide:6,grain:8}},
  gold:{zh:'金矿',en:'Gold mine',y:{gold:6}}};
TN.GOLDCOST=[null,{silver:200,timber:80,stone:50},{silver:240,timber:140,stone:90},{silver:320,timber:180,stone:140,ore:40}];
function tnGoodName(k){const n=(typeof RAWN!=='undefined'&&RAWN[k])||(typeof RES_N!=='undefined'&&RES_N[k])||[k,k];return [n[0],n[1]];}
function tnYieldTxt(y){return Object.entries(y).map(([k,v])=>`${v} ${Ts(...tnGoodName(k))}`).join(' · ');}
// ------------------------------------------------------------------ the unoccupied villages leave the map (data level)
function tnIsGoneDef(t){return t&&t.own==='free'&&t.kind!=='fort'&&t.kind!=='pass'&&t.kind!=='camp';}
{const keep=[];for(const t of CL.terr){if(tnIsGoneDef(t))TN.gone.add(t.id);else keep.push(t);}CL.terr.length=0;CL.terr.push(...keep);
  const nb={};for(const [a,b]of CL.links){if(TN.gone.has(a)&&!TN.gone.has(b))(nb[a]=nb[a]||[]).push(b);if(TN.gone.has(b)&&!TN.gone.has(a))(nb[b]=nb[b]||[]).push(a);}
  const has=new Set(CL.links.filter(([a,b])=>!TN.gone.has(a)&&!TN.gone.has(b)).map(([a,b])=>a<b?a+'|'+b:b+'|'+a));const links=[...has].map(k=>k.split('|'));
  const A={};const lk=(a,b)=>{(A[a]=A[a]||new Set()).add(b);(A[b]=A[b]||new Set()).add(a);};for(const [a,b]of links)lk(a,b);
  // bridge across a removed village only where its neighbours would otherwise lose touch (no road within two hops)
  for(const g of Object.keys(nb).sort()){const L=[...new Set(nb[g])].sort();for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],k=a+'|'+b;if(has.has(k))continue;const Na=A[a]||new Set();if([...Na].some(x=>x===b||(A[x]&&A[x].has(b))))continue;has.add(k);links.push([a,b]);lk(a,b);}}
  CL.links.length=0;CL.links.push(...links);for(const id in CADJ)CADJ[id]=[];for(const [a,b]of CL.links){(CADJ[a]=CADJ[a]||[]).push(b);(CADJ[b]=CADJ[b]||[]).push(a);}
  for(const g of TN.gone)CADJ[g]=[];}
if(!CL.fac.gone)CL.fac.gone={zh:'散居',en:'Scattered',ch:'散'};// removed hamlets (a tribe whose seat was one of them is now scattered on the land)
function tnGoneStub(id){const t=CT[id];CG.T[id]={own:'gone',pop:0,prosp:0,bld:{farm:0,market:0,smithy:0,stable:0,wall:0,tower:0},build:null,str:0,raided:0,fest:0};try{econInit(id);ensureBld(id);}catch(e){}CG.T[id].pop=0;}
{const old=newCG;newCG=function(){const r=old.apply(this,arguments);try{const C=r&&r.T?r:CG;if(C&&C.T){const save=CG;CG=C;for(const id of TN.gone)if(!C.T[id])tnGoneStub(id);for(const id of TN.gone){C.T[id].own='gone';C.T[id].pop=0;}CG=save;}}catch(e){console.error('tn newCG',e);}return r;};}
// ------------------------------------------------------------------ state
function tnState(){if(!CG)return null;if(!CG.tn)CG.tn={v:1,nodes:[],mig:0,gen:0,stats:{lost:0,held:0}};const S=CG.tn;if(!S.gen&&tlEnsure())tnInit(S);return S;}
function tnNode(id){const S=tnState();return S&&S.nodes.find(n=>n.id===id)||null;}
function tnAt(t){const S=tnState();return S&&S.nodes.find(n=>n.t===t)||null;}
function tnHeld(){const S=tnState();return S?S.nodes.filter(n=>n.lv>0):[];}
function tnBump(){TN.ver++;TN.psig='';if(typeof MP!=='undefined')MP.ver++;}
function tnTileOf(lon,lat){const p=cwp(lon,lat);return tlOf(p.x,p.y);}
function tnNear(t,r,f){const W=TL.W,x0=t%W,y0=Math.floor(t/W);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=x0+dx,y=y0+dy;if(x<0||y<0||x>=W||y>=TL.H)continue;if(f(y*W+x)===false)return false;}return true;}
function tnLand(t){const r=TL.ter[t];return tlPass(t)&&r!==TBR&&r!==TFO&&r!==TRV;}
function tnFree(t,nodes){return tnLand(t)&&!TL.tt.has(t)&&!nodes.some(n=>tlDt(n.t,t)<3);}
function tnSpot(t,nodes){if(tnFree(t,nodes))return t;let best=null,bd=99;tnNear(t,4,q=>{if(tnFree(q,nodes)){const d=tlDt(q,t);if(d<bd){bd=d;best=q;}}});return best;}
function tnKindOfTown(id){const tr=CT[id]?.trait;return tr==='iron'?'iron':tr==='horse'?'horse':tr==='salt'?'salt':tr==='farm'?'grain':tr==='trade'?(siH('tnk',id)<.5?'tea':'timber'):'timber';}
function tnKindOfNode(k){return TN_K[k]?k:{fish:'grain',copper:'iron',nitre:'salt',hide:'sheep',gold:'gold',silk:'grain',clay:'stone',hemp:'grain',herbs:'tea',sulphur:'coal'}[k]||'grain';}
function tnCost(n,lv){lv=lv==null?n.lv+1:lv;return (n&&n.k==='gold'&&TN.GOLDCOST[lv])?TN.GOLDCOST[lv]:TN.COST[lv];}
function tnInit(S){S.gen=1;const N=S.nodes,add=(t,k,src,extra)=>{const q=tnSpot(t,N);if(q==null)return null;const n={id:'tn'+q,t:q,k,lv:0,st:{},src,...extra};N.push(n);return n;};
  // 1. the villages' own resource sites and the removed villages' land become nodes where they stood
  for(const n of NODES){if(n.terr!==HOME&&!TN.gone.has(n.terr))continue;n._tn=1;add(tnTileOf(n.lon,n.lat),tnKindOfNode(n.k),'site',{zh:n.zh,en:n.en,lv:n.terr===HOME?1:0});}
  for(const id of TN.gone){const t=CT[id];if(!t)continue;add(tnTileOf(t.lon,t.lat),(CG.hold?.nodes?.[id]?.k&&TN_K[CG.hold.nodes[id].k])?CG.hold.nodes[id].k:tnKindOfTown(id),'village',{was:[t.zh,t.en],from:id});}
  // 2. the land. Highlands first (every mountain flank and hill tract gets worked ground), then a sparse lowland grid.
  const W=TL.W,H=TL.H,mt=new Uint8Array(W*H),rv=new Uint8Array(W*H);for(let t=0;t<W*H;t++){const r=TL.ter[t];if(r!==TMT&&r!==TRV)continue;tnNear(t,2,q=>{if(r===TMT)mt[q]++;else rv[q]++;});}
  const towns=Object.keys(TL.town).map(id=>TL.town[id]).filter(t=>t!=null),ok=(t,d)=>tnLand(t)&&!TL.tt.has(t)&&!towns.some(q=>tlDt(q,t)<3)&&!N.some(n=>tlDt(n.t,t)<d);
  // timber camps sit on the edge of forest regions; two remote gold mountains stand far from Qinghe
  if(typeof TFS!=='undefined'){const edges=[];for(let t=0;t<W*H;t++){if(TL.ter[t]!==TFS)continue;let edge=0;tnNear(t,1,q=>{if(q!==t&&tlPass(q)&&TL.ter[q]!==TFS&&TL.ter[q]!==TMT&&TL.ter[q]!==TRV)edge=1;});if(edge)edges.push(t);}
    edges.sort((a,b)=>siH('fse',a)-siH('fse',b));for(const t of edges){if(!ok(t,5))continue;add(t,'timber','land');}}
  for(const s of[{lon:105.70,lat:36.88,zh:'贺兰南麓金矿',en:'Helan south gold mountain'},{lon:103.40,lat:37.05,zh:'河西金岭',en:'Hexi gold ridge'}]){let t=tnTileOf(s.lon,s.lat);const q=tnSpot(t,N);if(q==null)continue;add(q,'gold','goldmtn',{zh:s.zh,en:s.en});}
  const hiC=[];for(let t=0;t<W*H;t++){const r=TL.ter[t];if((mt[t]&&r!==TMT&&r!==TRV)||r===THI||r===TPA)hiC.push(t);}hiC.sort((x,y)=>siH('tnh',x)-siH('tnh',y));
  for(const t of hiC){if(typeof TFS!=='undefined'&&TL.ter[t]===TFS)continue;if(!ok(t,5))continue;const h=siH('tnkind',t);let k;if(mt[t]>=2||TL.ter[t]===TPA)k=h<.34?'tea':h<.64?'iron':h<.9?'coal':'stone';else k=h<.28?'tea':h<.58?'coal':'stone';add(t,k,'land');}
  let past=N.filter(n=>n.k==='horse'||n.k==='sheep').length;const C=11;
  for(let cy=0;cy<H;cy+=C)for(let cx=0;cx<W;cx+=C){if(siH('tnc',cx,cy)>.5)continue;let best=null;
    for(let k=0;k<8&&best==null;k++){const x=cx+Math.floor(siH('tnx',cx,cy,k)*C),y=cy+Math.floor(siH('tny',cx,cy,k)*C);if(x>=W||y>=H)continue;const t=y*W+x;if(ok(t,5))best=t;}
    if(best==null)continue;const r=TL.ter[best],h=siH('tnkind',best);let k;
    if(r===TDE)k=h<.75?'salt':'stone';
    else{const lim=past<(N.length+1)*.12;k=r===TST?(h<.45?'grain':(h<.85&&lim)?(siH('tnp',best)<.55?'horse':'sheep'):'grain'):(rv[best]&&h<.6?'grain':h<.72?'grain':(lim&&h<.92)?(siH('tnp',best)<.5?'horse':'sheep'):'grain');}
    if(k==='horse'||k==='sheep')past++;add(best,k,'land');}
  tnMigrate(S);tnBump();}
// ------------------------------------------------------------------ old saves: held empty villages become held nodes
function tnMigrate(S){if(S.mig)return;S.mig=1;const H=CG.hold,out=[];let refund={silver:0,timber:0};
  for(const id of TN.gone){const s=CG.T[id];if(!s){tnGoneStub(id);continue;}const was=s.own;
    if(was==='qh'){const n=S.nodes.find(x=>x.from===id);const built=Object.values(s.bld||{}).reduce((a,v)=>a+(+v||0),0),hn=H?.nodes?.[id];
      if(n){n.lv=Math.max(1,hn?.lv||0,built>=3?2:1);}
      const T=CG.T[HOME];for(const k in (s.st||{}))if(s.st[k]>0)T.st[k]=(T.st[k]||0)+s.st[k];for(const k in (s.eq||{}))if(s.eq[k]>0)T.eq[k]=(T.eq[k]||0)+s.eq[k];
      T.pop+=Math.round((s.pop||0)/2);refund.silver+=30*built;refund.timber+=20*built;
      for(const u of Object.values(CG.U||{}))if(u.loc&&u.loc.v===id)u.loc={...u.loc,v:HOME};
      for(const a of CG.armies||[])if(a.loc===id){const t=a.tile;a.loc=HOME;a._ls=HOME;if(t!=null)a.tile=t;if(a.dest===id)a.dest=null;}
      out.push(CT[id].zh);}
    else for(const a of CG.armies||[])if(a.dest===id)a.dest=null;
    s.own='gone';s.pop=0;s.str=0;if(H?.nodes)delete H.nodes[id];}
  if(refund.silver){CAMP.res.silver=(CAMP.res.silver||0)+refund.silver;const T=CG.T[HOME];T.st.timber=(T.st.timber||0)+refund.timber;}
  if(out.length){S.migNote=Tz(`空村并入清河：${out.join('、')}改为清河的资源点（物资与半数人口迁回清河，退还银${refund.silver}、木${refund.timber}）`,`Empty villages folded into Qinghe: ${out.length} became Qinghe resource nodes (stores and half their people moved to Qinghe; refund ${refund.silver} silver, ${refund.timber} timber)`);cgLog('🏯',S.migNote);}
  if(typeof campRefresh==='function')try{campRefresh();}catch(e){}}
{const old=campRefresh;campRefresh=function(){try{if(CG&&CG.T){for(const id of TN.gone){if(!CG.T[id])tnGoneStub(id);else if(CG.T[id].own!=='gone'){CG.T[id].own='gone';CG.T[id].pop=0;}}tnState();tnConvertCaptured();}}catch(e){console.error('tn refresh',e);}return old.apply(this,arguments);};}
// a captured fort brings its own resource sites onto the map as nodes beside it
function tnConvertCaptured(){const S=CG.tn;if(!S||!S.gen)return;for(const n of NODES){if(n._tn||!CG.T[n.terr]||CG.T[n.terr].own!=='qh')continue;n._tn=1;const q=tnSpot(tnTileOf(n.lon,n.lat),S.nodes);if(q!=null){S.nodes.push({id:'tn'+q,t:q,k:tnKindOfNode(n.k),lv:0,st:{},src:'site',zh:n.zh,en:n.en});tnBump();}}}
{const old=nodeOk;nodeOk=function(n){if(n&&n._tn)return false;return old.apply(this,arguments);};}
// ------------------------------------------------------------------ military presence
function tnPresence(){const S=CG.tn;if(!S||!TL.ready)return new Uint8Array(0);let sig=String(campaignMonth());for(const id in CG.T)if(CG.T[id].own==='qh')sig+=id[0]+id.length;for(const p of CG.sn?.posts||[])sig+='p'+p.t+(p.cut?'x':'')+p.k[0];for(const a of CG.armies||[])if(armyUnits(a).length)sig+='a'+tlArmyTile(a);
  if(sig===TN.psig&&TN.pres)return TN.pres;TN.psig=sig;const P=new Uint8Array(TL.W*TL.H),mark=(t,r)=>{if(t!=null)tnNear(t,r,q=>{P[q]=1;});};
  mark(TL.town[HOME],7);for(const id in CG.T)if(id!==HOME&&CG.T[id].own==='qh')mark(TL.town[id],5);
  for(const p of CG.sn?.posts||[])if(!p.cut)mark(p.t,{post:3,camp:5,way:2}[p.k]||2);for(const a of CG.armies||[])if(armyUnits(a).length)mark(tlArmyTile(a),2);for(const n of S.nodes)if(n.lv>=2)mark(n.t,1);
  TN.pres=P;return P;}
function tnPresent(n){return !!tnPresence()[n.t];}
function tnGuard(n){let g=TN.GUARD[n.lv]||0;for(const p of CG.sn?.posts||[])if(!p.cut&&tlDt(p.t,n.t)<=2)g+=snGuard(p);if(typeof rtArmyPow==='function')g+=rtArmyPow(n.t,2);const h=TL.town[HOME];if(h!=null&&tlDt(h,n.t)<=4)g+=120;return Math.round(g);}
function tnEnemyDist(t){let d=999;for(const id in CG.T){const o=CG.T[id].own;if(o!=='xia'&&o!=='jin')continue;const q=TL.town[id];if(q!=null)d=Math.min(d,tlDt(q,t));}return d;}
// ------------------------------------------------------------------ actions
function tnCanWork(n,lv){lv=lv||n.lv+1;if(lv>3)return ['已是堡垒','already a fort'];if(n.lv===0&&!tnPresent(n))return ['附近须有清河的兵力：清河、己方城寨、补给站/营寨或部曲','needs a Qinghe presence nearby: Qinghe, a held fort, a supply post/camp or a band'];
  if(!canAfford(tnCost(n,lv)))return ['物资不足','not enough supplies'];return null;}
function tnWork(id){const n=tnNode(id);if(!n||tnCanWork(n))return false;pay(tnCost(n));n.lv++;n.mo=campaignMonth();if(n.lv===1)CG.tn.stats.held++;const K=TN_K[n.k];
  cgLog('⛏',Ts(`${n.zh||K.zh}：${TN.LV[n.lv][0]}落成`,`${n.en||K.en}: ${TN.LV[n.lv][1].toLowerCase()} raised`));tnBump();saveGame();return true;}
function tnAbandon(id){const n=tnNode(id);if(!n||!n.lv)return false;n.lv=0;n.st={};cgLog('✕',Ts(`放弃${n.zh||TN_K[n.k].zh}`,`Abandoned ${n.en||TN_K[n.k].en}`));tnBump();return true;}
function tnYield(n){if(!n.lv)return {};const site=typeof companionSite==='function'?companionSite('eng'):null,boost=site&&tlDt(n.t,TL.town[site])<=(site===HOME?7:5)?1.25:1,m=TN.MULT[n.lv]*boost,o={};for(const [k,v]of Object.entries(TN_K[n.k].y))o[k]=Math.max(1,Math.round(v*m));if(n.k==='timber'&&typeof fsTimberMult==='function'){const u=fsTimberMult(n.t);if(u<=0)return {};o.timber=Math.max(1,Math.round(o.timber*u));}return o;}
function tnStock(n){return Object.values(n.st||{}).reduce((a,v)=>a+v,0);}
function tnUpkeepEach(lv,held){return Math.round((TN.UP[lv]||0)*(1+TN.UPK*Math.max(0,held-1))*10)/10;}
function tnUpkeep(){const H=tnHeld();let s=0;for(const n of H)s+=tnUpkeepEach(n.lv,H.length);return Math.round(s);}
// monthly: output piles up at each held node; upkeep is paid; nothing slips away on its own
function tnMonth(force,ext){const S=tnState();if(!S||!S.gen)return;const mo=campaignMonth();if(!force&&S.mo===mo)return;S.mo=mo;const lines=ext||[];let made=0,waste=0;
  for(const n of S.nodes){if(!n.lv)continue;const y=tnYield(n),cap=TN.CAP[n.lv];if(n.k==='timber'&&typeof fsHarvest==='function')fsHarvest(n.t,Object.values(y).reduce((a,v)=>a+v,0));for(const [k,v]of Object.entries(y)){const room=Math.max(0,cap-tnStock(n));const a=Math.min(v,room);n.st[k]=(n.st[k]||0)+a;made+=a;waste+=v-a;}}if(typeof fsMonth==='function')fsMonth(true);
  const up=tnUpkeep();if(up){const have=CAMP.res.silver||0;CAMP.res.silver=Math.max(0,have-up);S.lastUp=up;if(have<up){S.short=(S.short||0)+1;lines.push(['⚠',Ts(`资源点用度不足（需银${up}）`,`Not enough silver for the resource nodes' upkeep (${up})`)]);}else S.short=0;}
  S.made=made;S.waste=waste;if(typeof carMonth==='function')carMonth(lines);tnBump();if(!ext)for(const l of lines)cgLog(l[0],l[1]);}
{const old=beginBattlePhase;beginBattlePhase=function(){const go=CG&&CG.phase===2;const r=old.apply(this,arguments);try{if(go)tnMonth();}catch(e){console.error('tn month',e);}return r;};}
// ------------------------------------------------------------------ raiders take exposed nodes
if(typeof rtTargets==='function'){const old=rtTargets;rtTargets=function(b){const out=old.apply(this,arguments);try{const S=CG.tn;if(!S)return out;const R=new Map();tlReach([b.home],RT.REACH,(t,c)=>{if(!R.has(t))R.set(t,c);},new Set());const k=RT_K[b.tr]||1;
  for(const n of S.nodes){if(!n.lv)continue;const c=R.get(n.t);if(c==null)continue;const val=30+tnStock(n)*.4+n.lv*10+(n.k==='gold'?90:0),def=tnGuard(n);if(def>=b.men*k*1.6)continue;out.push({kind:'node',id:n.id,t:n.t,val,def,c,s:val*b.men*k/(def+20)/(1+c/30)});}
  out.sort((a,b2)=>b2.s-a.s||String(a.id).localeCompare(String(b2.id)));}catch(e){console.error('tn targets',e);}return out;};}
if(typeof rtTgName==='function'){const old=rtTgName;rtTgName=function(tg){if(tg&&tg.kind==='node'){const n=tnNode(tg.id);const K=n&&TN_K[n.k];return K?[n.zh||K.zh,`your ${(n.en||K.en).toLowerCase()}`]:['资源点','a resource node'];}return old.apply(this,arguments);};}
if(typeof rtArrive==='function'){const old=rtArrive;rtArrive=function(b,lines){const tg=b.tg;if(!tg||tg.kind!=='node')return old.apply(this,arguments);
  const n=tnNode(tg.id),T=RT_TR[b.tr],L=rtTgName(tg);b.loot=b.loot||{grain:0,silver:0};if(!n||!n.lv){b.st='back';return;}
  const D=tnGuard(n)*(.85+.3*siH('tna',b.id,campaignMonth())),R=b.men*(RT_K[b.tr]||1)*(.85+.3*siH('tnr',b.id,campaignMonth()));
  if(R>D){const st=tnStock(n);b.loot.grain+=Math.round((n.st.grain||0)+st*.2);b.loot.silver+=10+Math.round(st*.1)+Math.round((n.st.gold||0)*10);if(n.st.horse)b.loot.horse=(b.loot.horse||0)+n.st.horse;
    n.lv=0;n.st={};n.lost={by:b.tr,mo:campaignMonth()};CG.tn.stats.lost++;tnBump();lines.push(['🔥',Ts(`${T.zh2}${b.men}人夺占${L[0]}，工棚被焚，存货尽失`,`${b.men} ${T.en2} seized ${L[1]}: the camp is burnt and its stock carried off`)]);}
  else{b.men=Math.round(b.men*.6);lines.push(['🛡',Ts(`${L[0]}守住，${T.zh2}退走`,`${L[1]} held; the ${T.en2} fell back`)]);}
  b.st='back';};}
// ------------------------------------------------------------------ drawing (static cached layer): the painted node art at village scale
function tnScr(n){const p=tlXY(n.t);return c2s(p.x,p.y);}
function tnDrawOne(g,n,sc,L){const q=tnScr(n);if(q.x<-110||q.x>VW+110||q.y<-110||q.y>VH+110)return;const sel=CSEL?.tn===n.id,ks={back:n.lv?`o_${n.lv}b`:null,node:`n_${naKind(n.k)}${n.lv?'':'_u'}`,front:n.lv?`o_${n.lv}f`:null};
  g.save();g.translate(q.x,q.y);g.scale(sc,sc);if(sel){const halo=g.createRadialGradient(0,6,0,0,6,40);halo.addColorStop(0,'rgba(219,177,67,.40)');halo.addColorStop(1,'rgba(219,177,67,0)');g.fillStyle=halo;g.fillRect(-60,-44,120,92);}
  if(ks.back)naDraw(g,ks.back);naDraw(g,ks.node);if(ks.front)naDraw(g,ks.front);
  if(sel){g.strokeStyle='#caa44d';g.lineWidth=2;g.beginPath();g.ellipse(0,10,40,21,0,0,TAU);g.stroke();}
  if(n.lv){const fx=-40;g.strokeStyle='#6a6550';g.lineWidth=1.1;g.beginPath();g.moveTo(fx,4);g.lineTo(fx,-30);g.stroke();g.fillStyle=MAP_INK?.qh||'#d89a20';g.fillRect(fx,-30,13,15);g.strokeStyle='#d9cca3';g.strokeRect(fx,-30,13,15);g.font='bold 10px serif';g.textAlign='center';g.fillStyle='#fff0cd';g.fillText('清',fx+6.5,-19);}
  if(CC.z>1.05||sel||n.lv){const K=TN_K[n.k],label=`${n.zh&&n.src!=='land'?n.zh:Tz(K.zh,K.en)}${n.lv?' · '+Tz(...TN.LV[n.lv]):''}`;g.font='bold 8.5px "Noto Serif SC",serif';g.textAlign='center';const w=g.measureText(label).width+10;
    g.fillStyle=n.lv?'rgba(52,40,20,.86)':'rgba(246,239,214,.86)';g.beginPath();g.roundRect(-w/2,26,w,13,3);g.fill();g.fillStyle=n.lv?'#ffe0a0':'#3e3a2c';g.fillText(label,0,36);}
  g.restore();}
drawNodes=function(g){if(!CG)return;const S=tnState();if(!S||!S.gen||!naReady())return;const sc=iconScale()*(CC.z<.8?.8:1),L=typeof rsLayer==='function'?rsLayer():null;
  const vis=S.nodes.filter(n=>{const q=tnScr(n);return q.x>-110&&q.x<VW+110&&q.y>-110&&q.y<VH+110;}).sort((a,b)=>a.t-b.t);
  // far out, only held nodes and every other wild one keep the scroll readable
  for(const n of vis){if(CC.z<.7&&!n.lv&&siH('tnz',n.t)<.5)continue;tnDrawOne(g,n,sc,L);}};
{const old=campPick;campPick=function(sx,sy){let h=old.apply(this,arguments);if(h&&h.n!=null){/* the old small resource icons are no longer drawn: never pick them */h=null;const sc=iconScale();let bd=30*sc;for(const t of CL.terr){const p=tPos(t.id),s=c2s(p.x,p.y),d=Math.hypot(s.x-sx,s.y-sy);if(d<bd){bd=d;h={t:t.id};}}}if(h&&(h.a||h.band!=null||h.post!=null||h.bd))return h;try{const S=CG&&CG.tn;if(S&&S.gen&&TL.ready){const sc=iconScale();let best=null,bd=26*sc;for(const n of S.nodes){const q=tnScr(n),d=Math.hypot(q.x-sx,q.y+4*sc-sy);if(d<bd){bd=d;best={tn:n.id};}}
  if(best&&(!h||!h.t||bd<14*sc))return best;}}catch(e){}return h;};}
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{if(CG&&CG.tn)k+='|tn'+TN.ver+(CSEL&&CSEL.tn?'s'+CSEL.tn:'');}catch(e){}return k;};}
function tnCollectionStatus(n){
 const r=typeof carReach==='function'?carReach(n):null,free=typeof carFree==='function'?carFree():0;
 if(!r?.ok){const why=r?.why?.[1]||'';return {ok:false,text:why==='off the supply network'?Tz('连接补给站','Connect supply posts'):why.startsWith('too far')?Tz('修路缩短车程','Build roads to shorten the cart route'):Tz('运输道路受阻','Cart route blocked')};}
 return free>0?{ok:true,text:Tz(`可收运 · ${free}辆空闲马车`,`Ready · ${free} free carriage${free===1?'':'s'}`)}:{ok:false,car:true,text:Tz('没有空闲马车','No free carriages')};
}
// ------------------------------------------------------------------ the node card
function tnCard(n){const K=TN_K[n.k],w=rsEl('div','sw-card');w.dataset.tn=n.id;const T=tlTer(n.t),pres=tnPresent(n),held=tnHeld().length;
  w.appendChild(rsEl('div','sw-h',`${n.zh&&n.src!=='land'?Ts(n.zh,n.en):Ts(K.zh,K.en)} · ${Ts(...TN.LV[n.lv])}`));
  const y=tnYield(n.lv?n:{...n,lv:1}),st=tnStock(n),guard=tnGuard(n),collection=tnCollectionStatus(n);
  let p=`${n.lv?'':Tz('生产：先建工棚','Production: build a work camp')+'<br>'}${n.was?Ts(`旧${n.was[0]}故地`,`where ${n.was[1]} stood`)+' · ':''}${Ts(T.zh,T.en)} · ${Ts('每月出产','monthly output')} <b>${tnYieldTxt(y)||Ts('暂无产出','No current yield')}</b>${n.lv?'':' '+Ts('（建工棚后）','(once worked)')}<br>`;
  if(n.lv){p+=`${Ts('存货','At the node')} <b>${st}</b>/${TN.CAP[n.lv]}${st?' ('+tnYieldTxt(n.st)+')':''}<br>`;
    p+=`${Ts('守备','Guard')} <b>${guard}</b> · ${Ts('每月用度','monthly upkeep')} ${tnUpkeepEach(n.lv,held)} ${Ts('银','silver')}`;}
  else p+=pres?'✓ '+Ts('控制：可营建','Control: in range'):'✕ '+Ts('控制：部曲须到两格以内，或连接附近哨站','Control: move a banner within 2 tiles or extend nearby posts');
  p+=`<br>${Ts('收运','Collection')}: <b class="${collection.ok?'ok':'short'}">${collection.text}</b>`;
  if(n.lost&&!n.lv)p+=`<br><span class="tip">${Ts('曾被敌骑夺占','taken by raiders')} (${n.lost.mo})</span>`;
  if(n.k==='timber'&&typeof fsNote==='function'){const note=fsNote(n.t)||(typeof fsNearbyWood==='function'?Ts('邻林余材 ','wood in neighbouring stands ')+fsNearbyWood(n.t):'');if(note)p+=`<br>${note}`;}
  w.appendChild(rsEl('div','sw-p',p));const row=rsEl('div','sw-row');row.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  if(n.lv<3){const c=tnCost(n),why=tnCanWork(n),b=btn(n.lv?`升为${TN.LV[n.lv+1][0]}`:'建工棚',n.lv?`Raise to ${TN.LV[n.lv+1][1].toLowerCase()}`:'Build work camp',()=>{if(tnWork(n.id))campUI();});b.id='tnWork';b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${snCostTxt(c)} · ${Ts('每月用度','upkeep')} ${tnUpkeepEach(n.lv+1,held+(n.lv?0:1))}${why?` · ✕ ${Ts(why[0],why[1])}`:''}</small>`);if(why)b.classList.add('dis');row.appendChild(b);}
  if(collection.car){const b=btn('管理车马','Manage carriages',()=>{CSEL={car:1};campUI();});b.id='tnCarriages';row.appendChild(b);}
  if(n.lv){const d=btn('放弃','Abandon',()=>{tnAbandon(n.id);campUI();});d.id='tnAbandon';d.style.cssText='display:block;text-align:left';row.appendChild(d);}
  w.appendChild(row);return w;}
{const old=selPanel;selPanel=function(){if(CSEL&&CSEL.tn&&CG&&CG.tn){const n=tnNode(CSEL.tn);if(n){const w=rsEl('div');w.appendChild(tnCard(n));return w;}}return old.apply(this,arguments);};}
const TN_ESTABLISH={grain:{silver:40,timber:40},horse:{silver:60,timber:60,horse:5},sheep:{silver:50,timber:45}};
function tnBreedingFlock(t){return (CG.lv?.herds||[]).find(h=>h.kind==='sheep'&&h.own==='qh'&&!h.with&&h.n>=8&&(h.home===HOME||tlDt(h.t,t)<=2));}
function tnCanEstablish(t,k){
 if(!TN_ESTABLISH[k])return ['不可营建此产业','cannot establish this industry'];
 if(k==='grain'&&!(typeof techOn==='function'&&techOn('kuntian')))return ['需先研究垦田','needs Field Cultivation research'];
 if(!TL.ready||t==null||!CG)return ['无此地','no such tile'];if(CG.phase!==0)return ['先完成本轮军令','finish current orders first'];
 const ty=TL.ter[t];if(ty!==TPL&&ty!==TST)return ['只可在平原或草原营建','requires plains or steppe'];
 if(TL.tt.has(t)||(CG.sn?.posts||[]).some(p=>p.t===t&&!p.cut))return ['此处已有城邑或哨站','a settlement or post stands here'];
 const S=tnState();if(S&&S.nodes.some(n=>tlDt(n.t,t)<3))return ['附近已有资源点','another resource node is too close'];
 if(!tnPresent({t}))return ['附近须有清河兵力','move a banner within 2 tiles or extend nearby posts'];
 if(k==='sheep'&&!tnBreedingFlock(t))return ['需自家羊群拨出8头种羊','needs 8 sheep from an owned flock near Qinghe or this tile'];
 if(!canAfford(TN_ESTABLISH[k]))return ['物资或种马不足','insufficient local supplies or breeding horses'];return null;
}
function tnEstablish(t,k){if(tnCanEstablish(t,k))return null;const S=tnState(),flock=k==='sheep'?tnBreedingFlock(t):null;
 pay(TN_ESTABLISH[k]);if(flock){flock.n-=8;LV.ver++;}
 const n={id:'tn'+t,t,k,lv:1,st:{},src:k==='grain'?'cultivated':'pasture',mo:campaignMonth(),...(k!=='grain'?{breeding:{[k]:k==='horse'?5:8}}:{})};
 S.nodes.push(n);S.stats.held=(S.stats.held||0)+1;tnBump();cgLog(k==='grain'?'🌾':'⚑',Tz(TN_K[k].zh+'落成',TN_K[k].en+' established'));saveGame();return n;
}
function tnCanCultivate(t){return tnCanEstablish(t,'grain');}
function tnCultivate(t){return tnEstablish(t,'grain');}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const n=CG&&CG.tn&&CG.tn.nodes.find(x=>x.t===t);if(n)return tnCard(n);const w=old.apply(this,arguments);
 if((TL.ter[t]===TPL||TL.ter[t]===TST)&&!TL.tt.has(t)){
  const box=document.createElement('details');box.open=true;box.innerHTML='<summary>'+Tz('农田与牧场','Farms & pastures')+'</summary>';
  for(const k of ['grain','horse','sheep']){const why=tnCanEstablish(t,k),cost=TN_ESTABLISH[k],b=btn(TN_K[k].zh,TN_K[k].en,()=>{if(tnEstablish(t,k)){CSEL={tn:'tn'+t};campUI();}});b.id=k==='grain'?'tnCultivate':'tnEstablish-'+k;b.dataset.establish=k;
   b.style.cssText='display:block;text-align:left;margin-top:6px';b.insertAdjacentHTML('beforeend',`<br><small>${snCostTxt(cost)}${k==='sheep'?' · '+Tz('种羊8头','8 breeding sheep'):''}${why?' · '+Tz(...why):''}</small>`);if(why)b.classList.add('dis');box.appendChild(b);
  }w.appendChild(box);
 }return w;};}
// supply posts cannot be raised on a node's own tile
if(typeof snCanBuild==='function'){const old=snCanBuild;snCanBuild=function(k,t){if(CG&&CG.tn&&CG.tn.nodes.some(n=>n.t===t))return {ok:false,why:['此处为资源点','a resource node stands here']};return old.apply(this,arguments);};}
if(typeof window!=='undefined'&&window.__sn)window.__sn.snCanBuild=snCanBuild;
window.__tn={TN,TN_K,tnState,tnNode,tnAt,tnHeld,tnMonth,tnWork,tnAbandon,tnPresence,tnPresent,tnGuard,tnYield,tnStock,tnUpkeep,tnUpkeepEach,tnCard,tnInit,tnMigrate,tnCost,tnCanCultivate,tnCultivate,tnCanEstablish,tnEstablish,V:TN.V};
// the settlement panel's "resource sites" box now lists the tile nodes around the settlement
resourceSiteHelp=function(id,refresh){const box=document.createElement('div');box.className='wk';box.id='cResourceSites';const S=tnState(),c=TL.ready?TL.town[id]:null,R=id===HOME?7:5;
  box.innerHTML=`<b style="color:#e8ce98">${T('周边资源点','Resource nodes nearby')}</b><p class="tip">${T('资源点在地图格上：附近有清河兵力即可建工棚；产出存在资源点，靠马车运回清河。','Nodes stand on map tiles: raise a work camp where Qinghe has a presence; output waits at the node until a horse carriage brings it to Qinghe.')}</p>`;
  const list=S&&c!=null?S.nodes.filter(n=>tlDt(n.t,c)<=R).sort((a,b)=>b.lv-a.lv||tlDt(a.t,c)-tlDt(b.t,c)):[];
  for(const n of list){const K=TN_K[n.k],row=document.createElement('div');row.className='wk';row.dataset.tnrow=n.id;
    row.innerHTML=`<div><b>${T(n.zh&&n.src!=='land'?n.zh:K.zh,n.zh&&n.src!=='land'?n.en:K.en)}</b> · ${T(...TN.LV[n.lv])}</div><div class="tip">${tnYieldTxt(n.lv?tnYield(n):K.y)} ${Tz('/月','/ month')}${n.lv?` · ${Tz('存','held')} ${tnStock(n)}`:''}</div>`;
    if(n.lv<3){const why=tnCanWork(n),c2=tnCost(n);const b=sbtn(n.lv?`升级：${snCostTxt(c2)}`:`建工棚：${snCostTxt(c2)}`,n.lv?`Upgrade: ${snCostTxt(c2)}`:`Work camp: ${snCostTxt(c2)}`,()=>{if(tnWork(n.id))refresh();},!why);b.dataset.tn=n.id;row.appendChild(b);}
    const v=sbtn('在地图上看','Show on map',()=>{CSEL={tn:n.id};const p=tlXY(n.t);CC.tx=p.x-VW/2/CC.z;CC.ty=p.y-VH/2/CC.z;showCamp();campUI();},true);row.appendChild(v);box.appendChild(row);}
  if(!list.length)box.insertAdjacentHTML('beforeend',`<div class="tip">${T('附近无资源点。','No resource nodes nearby.')}</div>`);return box;};
{const old=drawTerr;drawTerr=function(g,id){if(TN.gone.has(id))return;return old.apply(this,arguments);};}
// story rewards that used to hand over an empty village (the Shi clan after chapter two or the journey rescue) now raise a
// free work camp on that ground instead
{const old=claimTerr;claimTerr=function(id){if(!TN.gone.has(id))return old.apply(this,arguments);try{const S=tnState(),n=S&&S.nodes.find(x=>x.from===id);if(n&&!n.lv){n.lv=1;n.mo=campaignMonth();tnBump();cgLog('⛏',Ts(`${CT[id].zh}之民为清河经营${TN_K[n.k].zh}`,`The ${CT[id].en} people now work a ${TN_K[n.k].en.toLowerCase()} for Qinghe`));}}catch(e){console.error(e);}};}
