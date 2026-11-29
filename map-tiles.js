/* v0.73 tiled campaign map (t268). The whole scroll is a grid of 32-unit tiles with terrain read from the painted map:
   rivers (impassable except fords and bridges), mountain cores (impassable except passes), hills, Ordos/Tengger sand,
   northern steppe and open plains. Armies march to any tile by A* over terrain costs (24 points a season; roads.js makes off-road slower and paved roads faster); towns, forts
   and resource posts sit on their own tiles. The old town-to-town link lines are gone; roads only appear as the built
   network on the Supply and Trade layers (supply-net.js). Terrain tint and the faint grid are baked into the cached map
   base tiles, so panning costs nothing extra. Legacy code still sees a.loc (the nearest friendly town is the anchor
   while a band is out in the field) and a.dest (set on the season the band reaches a town). */
'use strict';
const TL={S:32,W:0,H:0,ter:null,cost:null,ready:false,tt:new Map(),town:{},MP:24,KM:7.9,fords:[],bridges:[],passes:[],ver:1};
const TL_T=[
  {k:'plain',zh:'平原',en:'Plains',c:3},
  {k:'steppe',zh:'草原',en:'Steppe',c:3.75,col:'rgba(196,186,96,.13)'},
  {k:'hill',zh:'丘陵',en:'Hills',c:6,col:'rgba(126,98,62,.13)'},
  {k:'desert',zh:'沙漠',en:'Desert',c:7.5,col:'rgba(222,176,92,.22)'},
  {k:'mtn',zh:'高山',en:'Mountains',c:Infinity,col:'rgba(74,64,52,.20)'},
  {k:'river',zh:'大河',en:'River',c:Infinity},
  {k:'ford',zh:'渡口',en:'Ford',c:7.5},
  {k:'bridge',zh:'桥',en:'Bridge',c:3},
  {k:'pass',zh:'关隘',en:'Mountain pass',c:7.5,col:'rgba(120,96,60,.12)'},
  {k:'town',zh:'城邑',en:'Settlement',c:3}];
const TPL=0,TST=1,THI=2,TDE=3,TMT=4,TRV=5,TFO=6,TBR=7,TPA=8,TTW=9;
function tlIdx(i,j){return j*TL.W+i;}
function tlOf(x,y){const i=clamp(Math.floor(x/TL.S),0,TL.W-1),j=clamp(Math.floor(y/TL.S),0,TL.H-1);return tlIdx(i,j);}
function tlXY(t){return {x:(t%TL.W+.5)*TL.S,y:(Math.floor(t/TL.W)+.5)*TL.S};}
function tlPass(t){return TL.cost[t]<Infinity;}
function tlTer(t){return TL_T[TL.ter[t]];}
function tlLine(x0,y0,x1,y1,f){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/6));let last=-1;for(let i=0;i<=n;i++){const t=tlOf(lerp(x0,x1,i/n),lerp(y0,y1,i/n));if(t!==last){f(t);last=t;}}}
function tlBuild(){if(TL.ready)return TL;if(typeof CL==='undefined'||!CL.terr)return null;const S=TL.S;TL.W=Math.ceil(CMW/S);TL.H=Math.ceil(CMH/S);const N=TL.W*TL.H;
  const ter=new Uint8Array(N);TL.ter=ter;const A=campArt();const lat37=(CGEO.lat1-37.55)*CGEO.s;
  for(let t=0;t<N;t++){const p=tlXY(t);if(p.y<lat37)ter[t]=TST;}
  const ell=(cx,cy,rx,ry,f)=>{const i0=Math.floor((cx-rx)/S),i1=Math.floor((cx+rx)/S),j0=Math.floor((cy-ry)/S),j1=Math.floor((cy+ry)/S);
    for(let j=Math.max(0,j0);j<=Math.min(TL.H-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(TL.W-1,i1);i++){const x=(i+.5)*S,y=(j+.5)*S,d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d<=1)f(tlIdx(i,j),d);}};
  for(const d of A.dunes||[])ell(d.x,d.y,d.w*1.5,d.w*.9,t=>{if(ter[t]<=TST)ter[t]=TDE;});
  for(const p of A.pk){const s=p.s||1;if(p.lo)ell(p.x,p.y-6*s,44*s,22*s,t=>{if(ter[t]!==TMT)ter[t]=THI;});else{ell(p.x,p.y-10*s,86*s,44*s,t=>{if(ter[t]!==TMT)ter[t]=THI;});ell(p.x,p.y-10*s,46*s,22*s,t=>{ter[t]=TMT;});}}
  const rseq=[];for(const r of RIVERS){const pts=r.pts.map(p=>cwp(p[0],p[1])),seq=[];for(let i=1;i<pts.length;i++)tlLine(pts[i-1].x,pts[i-1].y,pts[i].x,pts[i].y,t=>{if(seq[seq.length-1]!==t)seq.push(t);});for(const t of seq)ter[t]=TRV;rseq.push([r,seq]);}
  TL.tt=new Map();TL.town={};for(const c of CL.terr){const p=tPos(c.id),t=tlOf(p.x,p.y);TL.town[c.id]=t;if(!TL.tt.has(t))TL.tt.set(t,c.id);ter[t]=TTW;}
  // the old roads become passes and bridges where they cross a ridge or a river
  for(const [a,b] of CL.links){const p=tPos(a),q=tPos(b);if(Math.hypot(p.x-q.x,p.y-q.y)>900)continue;const seq=[];tlLine(p.x,p.y,q.x,q.y,t=>seq.push(t));
    // a road crossing a river gets a bridge; one that runs along the river for a stretch gets none (fords are carved below if needed)
    let run=[];const flush=()=>{if(run.length&&run.length<=4)for(const t of run)ter[t]=TBR;run=[];};
    for(const t of seq){if(ter[t]===TMT)ter[t]=TPA;if(ter[t]===TRV||ter[t]===TBR)run.push(t);else flush();}flush();}
  for(const [r,seq] of rseq){const step=r.w>=5?11:8;for(let i=4;i<seq.length;i+=step)if(ter[seq[i]]===TRV)ter[seq[i]]=TFO;}
  const cost=new Float32Array(N);TL.cost=cost;const rc=()=>{for(let t=0;t<N;t++)cost[t]=TL_T[ter[t]].c;};rc();
  // every settlement must be reachable from Qinghe: carve a pass or a ford toward the nearest reached one
  for(let guard=0;guard<160;guard++){const seen=tlFlood(TL.town[HOME]);const miss=CL.terr.filter(c=>!seen[TL.town[c.id]]);if(!miss.length)break;
    const c=miss[0],p=tPos(c.id);let best=null,bd=1e9;for(const o of CL.terr){if(!seen[TL.town[o.id]])continue;const q=tPos(o.id),d=Math.hypot(p.x-q.x,p.y-q.y);if(d<bd){bd=d;best=q;}}
    if(!best)break;tlLine(p.x,p.y,best.x,best.y,t=>{if(ter[t]===TMT)ter[t]=TPA;else if(ter[t]===TRV)ter[t]=TFO;});rc();}
  TL.fords=[];TL.bridges=[];TL.passes=[];for(let t=0;t<N;t++){if(ter[t]===TFO)TL.fords.push(t);else if(ter[t]===TBR)TL.bridges.push(t);else if(ter[t]===TPA)TL.passes.push(t);}
  TL.g=new Float32Array(N);TL.from=new Int32Array(N);TL.stamp=new Uint32Array(N);TL.gen=0;TL.ready=true;return TL;}
function tlEnsure(){return TL.ready?TL:tlBuild();}
function tlFlood(s){const seen=new Uint8Array(TL.W*TL.H),q=[s];seen[s]=1;while(q.length){const t=q.pop();tlNb(t,(n)=>{if(!seen[n]&&tlPass(n)){seen[n]=1;q.push(n);}});}return seen;}
const TL_D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]];
function tlNb(t,f){const W=TL.W,i=t%W,j=(t-i)/W;for(const [di,dj,m] of TL_D){const a=i+di,b=j+dj;if(a<0||b<0||a>=W||b>=TL.H)continue;const n=b*W+a;
  if(di&&dj&&(!tlPass(j*W+a)||!tlPass(b*W+i)))continue;f(n,m);}}
// tiles of enemy settlements block a march (an army stops to attack them) unless they are the goal
function tlBlocks(goal){const B=new Set();if(!CG)return B;for(const id in CG.T){const o=CG.T[id].own;if(o==='xia'||o==='jin'){const t=TL.town[id];if(t!=null&&t!==goal)B.add(t);}}return B;}
// binary heap keyed on f
function tlHeap(){const k=[],v=[];return {k,v,push(f,t){k.push(f);v.push(t);let i=k.length-1;while(i>0){const p=(i-1)>>1;if(k[p]<=k[i])break;[k[p],k[i]]=[k[i],k[p]];[v[p],v[i]]=[v[i],v[p]];i=p;}},
  pop(){const t=v[0],lf=k.pop(),lt=v.pop();if(k.length){k[0]=lf;v[0]=lt;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<k.length&&k[l]<k[m])m=l;if(r<k.length&&k[r]<k[m])m=r;if(m===i)break;[k[m],k[i]]=[k[i],k[m]];[v[m],v[i]]=[v[i],v[m]];i=m;}}return t;},get size(){return k.length;}};}
function tlMoveCost(t){return TL.cost[t];}
function tlStepCost(a,b){const W=TL.W,d=(a%W!==b%W)&&(Math.floor(a/W)!==Math.floor(b/W));return tlMoveCost(b)*(d?Math.SQRT2:1);}
// A*: {path:[tiles after the start, ending at goal], cost} or null
function tlPath(s,g,block){tlEnsure();if(s==null||g==null)return null;if(s===g)return Object.assign([],{cost:0});if(!tlPass(g))return null;block=block||tlBlocks(g);
  const W=TL.W,G=TL.g,F=TL.from,ST=TL.stamp,gen=++TL.gen,gi=g%W,gj=(g-gi)/W,h=t=>{const di=Math.abs(t%W-gi),dj=Math.abs(Math.floor(t/W)-gj);return Math.max(di,dj)+(Math.SQRT2-1)*Math.min(di,dj);};
  const H=tlHeap();ST[s]=gen;G[s]=0;F[s]=-1;H.push(h(s),s);let n=0;
  const CL0=TL.cl||(TL.cl=new Uint32Array(W*TL.H));
  while(H.size){const t=H.pop();if(t===g)break;if(CL0[t]===gen)continue;CL0[t]=gen;if(++n>W*TL.H*2)return null;const gt=G[t];tlNb(t,(m,mul)=>{if(block.has(m)||!tlPass(m))return;const c=gt+tlMoveCost(m)*mul;if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;F[m]=t;H.push(c+h(m),m);}});}
  if(ST[g]!==gen)return null;const p=[];for(let t=g;t!==s;t=F[t])p.push(t);p.reverse();p.cost=G[g];return p;}
// cost-limited Dijkstra from several sources: f(tile,cost) for every tile reached
function tlReach(srcs,max,f,block){tlEnsure();const G=TL.g,ST=TL.stamp,gen=++TL.gen,H=tlHeap();block=block||new Set();
  for(const s of srcs){if(s==null)continue;ST[s]=gen;G[s]=0;H.push(0,s);}
  while(H.size){const t=H.pop();const gt=G[t];if(gt>max)continue;if(f(t,gt)===false)return;tlNb(t,(m,mul)=>{if(block.has(m)||!tlPass(m))return;const c=gt+tlMoveCost(m)*mul;if(c>max)return;if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;H.push(c,m);}});}}
function tlTurns(cost){return Math.max(1,Math.ceil((cost-1e-6)/TL.MP));}
// ---------------------------------------------------------------- armies on tiles
function tlTownTile(id){tlEnsure();return TL.town[id];}
function tlArmyTile(a){tlEnsure();if(a.tile==null||a._ls!==a.loc){a.tile=TL.town[a.loc];a._ls=a.loc;a.field=0;}a.field=a.tile===TL.town[a.loc]?0:1;return a.tile;}
function tlAnchor(t,prev){const p=tlXY(t);let best=null,bd=1e9;for(const c of CL.terr){const o=CG.T[c.id].own;if(o==='xia'||o==='jin')continue;const q=tPos(c.id),d=Math.hypot(p.x-q.x,p.y-q.y);if(d<bd){bd=d;best=c.id;}}return best||prev||HOME;}
function tlPlace(a,t){a.tile=t;const id=TL.tt.get(t);if(id&&CG.T[id].own!=='xia'&&CG.T[id].own!=='jin'){a.loc=id;a.field=0;}else{a.loc=tlAnchor(t,a.loc);a.field=1;}a._ls=a.loc;}
function tlGoalTile(goal){return typeof goal==='string'?TL.town[goal]:goal;}
function tlArmyPath(a,goal){const s=tlArmyTile(a),g=tlGoalTile(goal);return tlPath(s,g);}
// legacy code reads a.route?.length as 'has a march order': mirror a town goal there
function tlSync(a){a.route=a.tp&&typeof a.tp.g==='string'?[a.tp.g]:null;}
function tlEnemy(id){const o=CG.T[id]?.own;return o==='xia'||o==='jin';}
function tlBattleTown(id){const own=CG.T[id]?.own;return tlEnemy(id)||own==='free'||own==='song'&&typeof hdAtWar==='function'&&hdAtWar(sfOf(id));}
function tlBattleAt(t){const id=TL.tt.get(t);return id&&tlBattleTown(id)?id:null;}
function tlAttackSupplied(a,to){
 if(armySupplied(a)||SUPP.has(to))return true;
 // Repair an old save's banner already standing on a hostile tile. The hostile
 // tile itself is outside the supply flood; its real approach must be supplied.
 if(tlArmyTile(a)!==TL.town[to]||typeof snTileSupplied!=='function')return false;
 let supplied=false;tlNb(tlArmyTile(a),t=>{if(tlPass(t)&&snTileSupplied(t))supplied=true;});return supplied;
}

// order: a town id or a tile. Within one season's march of a town the legacy order (a.dest) is used so battles,
// claims, holdings and the tutorial all behave as before; farther goals are walked a season at a time.
function tlOrder(a,goal,raid){if(!a)return false;tlEnsure();if(typeof goal==='number')goal=tlBattleAt(goal)||goal;const p=tlArmyPath(a,goal);if(!p)return false;a.rtsRaid=raid?1:0;a.route=null;
  if(!p.length){
   if(typeof goal==='string'&&tlBattleTown(goal)){
    if(!armyUnits(a).some(u=>u.men>0))return false;
    if(!tlAttackSupplied(a,goal)){cgLog('⚠',Ts('补给线过长，无法进攻','Supply lines too long to attack from here'));return false;}
    a.tp=null;a.dest=goal;a.raid=raid&&tlEnemy(goal)?1:0;tlSync(a);if(typeof MP!=='undefined')MP.ver++;return true;
   }
   a.tp=null;a.dest=null;return true;
  }
  a.tp={g:goal,p:p.slice(),c:Math.round(p.cost*10)/10};a.dest=null;a.raid=0;
  if(CG.phase===2&&typeof goal==='string'&&p.cost<=TL.MP+1e-6&&!(goal===a.loc&&a.field)){const ok=orderMarch(a,goal);if(ok&&a.dest){a.tp=null;a.raid=raid&&tlEnemy(goal)?1:0;}else if(!ok){a.tp=null;return false;}}
  tlSync(a);if(typeof MP!=='undefined')MP.ver++;return true;}
{const old=orderMarch;orderMarch=function(a,to){if(!a||!CG||CG.phase!==2||!CT[to])return old.apply(this,arguments);tlEnsure();
  if(a._tlo)return old.apply(this,arguments);
  const adj=(CADJ[a.loc]||[]).includes(to);
  if(!a.field&&(to===a.loc||adj))return old.apply(this,arguments);
  const p=tlArmyPath(a,to);if(!p)return false;
  if(p.cost<=TL.MP+1e-6&&!(a.field&&to===a.loc)){const L=CADJ[a.loc],had=L.includes(to);if(!had)L.push(to);a._tlo=1;let r;try{r=old.apply(this,arguments);}finally{delete a._tlo;if(!had){const i=L.indexOf(to);if(i>=0)L.splice(i,1);}}if(r)a.tp=null;return r;}
  const o=CG.T[to].own;if((o==='xia'||o==='jin'||o==='free')&&!tlAttackSupplied(a,to)){cgLog('⚠',Ts('补给线过长，无法进攻','Supply lines too long to attack from here'));return false;}
  a.tp={g:to,p:p.slice(),c:Math.round(p.cost*10)/10};a.dest=null;a.raid=0;tlSync(a);sfx('order');if(CG.tut===3)CG.tut=4;return true;};}
// a season's march for every band walking a tile route; on the season it reaches its town the legacy order fires
function tlMarch(){for(const a of CG.armies){if(a.tp&&typeof a.tp.g==='string'&&!(a.route&&a.route.length)){a.tp=null;continue;}/* cancelled by legacy code */if(a.dest){if(a.tp&&a.tp.g===a.dest)a.tp=null;continue;}if(!a.tp||!a.tp.p||!a.tp.p.length){a.tp=null;continue;}
    const g=a.tp.g,gt=tlGoalTile(g),P=a.tp.p;let cur=tlArmyTile(a),spent=0,k=-1;
    // re-plan if the way is now blocked (a town changed hands)
    const B=tlBlocks(gt);if(P.some(t=>B.has(t)||!tlPass(t))){const np=tlPath(cur,gt,B);if(!np){cgLog('⚠',armyName(a)+' · '+Ts('道路断绝，停止行军','the way is blocked; the march halts'));a.tp=null;continue;}a.tp.p=np.slice();}
    const Q=a.tp.p;for(let i=0;i<Q.length;i++){const c=tlStepCost(i?Q[i-1]:cur,Q[i]);if(spent+c>TL.MP+1e-6)break;spent+=c;k=i;}
    const arrive=k===Q.length-1;
    if(typeof g==='string'&&arrive){const enemy=tlBattleTown(g);
      // Friendly arrival must finish the paid tile path. The anchor can already
      // name this town while the banner is still outside its gate.
      if(!enemy){tlPlace(a,gt);a.tp=null;a.dest=null;a.raid=0;continue;}
      if(Q.length>1)tlPlace(a,Q[Q.length-2]);
      if(enemy&&(tlEnemy(g))&&!tlAttackSupplied(a,g)){cgLog('⚠',armyName(a)+' · '+Ts('补给线过长，无法进攻','Supply lines too long to attack from here'));a.tp=null;continue;}
      if(g===a.loc&&!a.field){a.tp=null;continue;}
      a.dest=g;a.raid=a.rtsRaid&&tlEnemy(g)?1:0;a.tp=null;continue;}
    if(k<0){continue;}
    tlPlace(a,Q[k]);a.tp.p=Q.slice(k+1);if(!a.tp.p.length)a.tp=null;}
  for(const a of CG.armies)tlSync(a);}
{const old=beginBattlePhase;beginBattlePhase=function(){try{if(CG&&CG.phase===2){tlEnsure();tlMarch();}}catch(e){console.error('tl march',e);}return old.apply(this,arguments);};}
// the legacy one-hop route planner now plans over tiles
rtsPath=function(a,to){if(!CT[to])return null;tlEnsure();return tlArmyPath(a,to);};
rtsEta=function(a,path){if(!path)return null;if(!path.length)return {turns:0,days:0,km:0};const km=Math.round(path.cost*TL.KM);return {turns:tlTurns(path.cost),days:Math.max(1,Math.round(km/20)),km};};
rtsPts=function(a,path){const s=tlXY(tlArmyTile(a));return [s,...path.map(tlXY)].map(p=>c2s(p.x,p.y));};
rtsTake=function(a){tlSync(a);};
rtsGo=function(as,to,raid){let n=0;for(const a of as){const p=rtsPath(a,to);if(!p){cgLog('⚠',armyName(a)+' · '+Ts(LR.noRoute.zh,LR.noRoute.en));continue;}
    if(!p.length){if(tlOrder(a,to,raid))n++;continue;}const k=rtsEtaTxt(rtsEta(a,p));if(!tlOrder(a,to,raid))continue;
    cgLog('⚑',Ts(...rtsFill(CG.phase===2?LR.marching:LR.setOut,{a:[armyName(a),armyName(a)],t:[CT[to].zh,CT[to].en],k})));n++;}
  if(n){sfx('order');if(CG.tut===3)CG.tut=4;}return n;};
function tlGoTile(as,t){const target=tlBattleAt(t);if(target)return rtsCommand(as,target)?as.length:0;let n=0;for(const a of as){const p=tlArmyPath(a,t);if(!p||!p.length)continue;if(tlOrder(a,t,0)){n++;const e=rtsEtaTxt(rtsEta(a,p));cgLog('⚑',armyName(a)+' · '+Ts(`进至${tlTer(t).zh}（${e[0]}）`,`marching to the ${tlTer(t).en.toLowerCase()} (${e[1]})`));}}if(n)sfx('order');return n;}
// ---------------------------------------------------------------- drawing
const TLV=new Map();
{const old=armyScreen;armyScreen=function(a){if(!CG||!TL.ready)return old.apply(this,arguments);const t=tlArmyTile(a);let v=TLV.get(a.id);
  if(!v||v.t!==t){let pts=null;if(v&&v.t!=null&&v.t!==t){const p=tlPath(v.t,t,new Set());if(p&&p.length<200)pts=[v.t,...p].map(tlXY);}TLV.set(a.id,v={t,pts,t0:CTIME});}
  const sc=iconScale();let p;if(v.pts&&CTIME-v.t0<1.6){const k0=(CTIME-v.t0)/1.6,k=k0*k0*(3-2*k0),P=v.pts,f=k*(P.length-1),i=Math.min(P.length-2,Math.floor(f)),u=f-i;p={x:lerp(P[i].x,P[i+1].x,u),y:lerp(P[i].y,P[i+1].y,u)};}
  else if(a.field)p=tlXY(t);else return old.apply(this,arguments);
  const s=c2s(p.x,p.y);return {x:s.x+16*sc,y:s.y+10*sc,moving:!!(v.pts&&CTIME-v.t0<1.6)};};}
// terrain tint, a faint tile grid and relief marks baked into the cached map base
function tlPaintBase(q,x0,y0,w,h,k){if(!tlEnsure())return;const S=TL.S,i0=Math.max(0,Math.floor(x0/S)),j0=Math.max(0,Math.floor(y0/S)),i1=Math.min(TL.W-1,Math.floor((x0+w/k)/S)),j1=Math.min(TL.H-1,Math.floor((y0+h/k)/S));
  q.save();q.scale(k,k);q.translate(-x0,-y0);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const T=TL_T[TL.ter[tlIdx(i,j)]];if(T.col){q.fillStyle=T.col;q.fillRect(i*S,j*S,S,S);}}
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const ty=TL.ter[tlIdx(i,j)],x=i*S,y=j*S;
    if(ty===TDE){q.strokeStyle='rgba(150,108,48,.22)';q.lineWidth=1.2;q.beginPath();q.arc(x+S*.5,y+S*.9,S*.38,Math.PI*1.15,Math.PI*1.85);q.stroke();}
    else if(ty===TST&&((i*7+j*13)%5===0)){q.strokeStyle='rgba(120,128,60,.28)';q.lineWidth=1;for(let n=0;n<3;n++){const gx=x+6+n*9,gy=y+S-8;q.beginPath();q.moveTo(gx,gy);q.lineTo(gx-2,gy-6);q.moveTo(gx,gy);q.lineTo(gx+2,gy-6);q.stroke();}}
    else if(ty===THI&&((i*5+j*3)%3===0)){q.strokeStyle='rgba(110,84,52,.22)';q.lineWidth=1.1;q.beginPath();q.arc(x+S*.5,y+S*.75,S*.3,Math.PI*1.1,Math.PI*1.9);q.stroke();}}
  q.strokeStyle='rgba(84,64,36,.075)';q.lineWidth=1;q.beginPath();for(let i=i0;i<=i1+1;i++){q.moveTo(i*S,j0*S);q.lineTo(i*S,(j1+1)*S);}for(let j=j0;j<=j1+1;j++){q.moveTo(i0*S,j*S);q.lineTo((i1+1)*S,j*S);}q.stroke();
  q.restore();}
if(typeof mapBaseLayers==='function'){const old=mapBaseLayers;mapBaseLayers=function(q,A,x0,y0,w,h,k){old.apply(this,arguments);try{tlPaintBase(q,x0,y0,w,h,k);}catch(e){console.error('tl base',e);}};MAPB.tiles.clear();MAPB.lo=null;}
// crossings drawn above the rivers; the old link lines are not drawn any more
function tlDrawCrossings(g){if(!TL.ready)return;const sc=iconScale(),z=CC.z,S=TL.S;if(z<.32)return;const vis=t=>{const p=tlXY(t),s=c2s(p.x,p.y);return s.x>-20&&s.x<VW+20&&s.y>-20&&s.y<VH+20?s:null;};
  g.save();if(!TL.bg){TL.bg=[];const seen=new Set(),isB=t=>TL.ter[t]===TBR;for(const t0 of TL.bridges){if(seen.has(t0))continue;const grp=[],q=[t0];seen.add(t0);while(q.length){const t=q.shift();grp.push(t);tlNb(t,m=>{if(isB(m)&&!seen.has(m)){seen.add(m);q.push(m);}});}
    const W=TL.W,P=grp.map(t=>[t%W,Math.floor(t/W)]),ci=P.reduce((a,p)=>a+p[0],0)/P.length,cj=P.reduce((a,p)=>a+p[1],0)/P.length;
    const isW=(a,b)=>{if(a<0||b<0||a>=W||b>=TL.H)return 0;const y=TL.ter[b*W+a];return y===TRV||y===TFO;};let hz=0,vt=0,d1=0,d2=0;for(const [i,j] of P){hz+=isW(i-1,j)+isW(i+1,j);vt+=isW(i,j-1)+isW(i,j+1);d1+=isW(i-1,j-1)+isW(i+1,j+1);d2+=isW(i+1,j-1)+isW(i-1,j+1);}
    const ang=hz>vt&&hz>=Math.max(d1,d2)?Math.PI/2:vt>hz&&vt>=Math.max(d1,d2)?0:d1>=d2?-Math.PI/4:Math.PI/4;TL.bg.push({x:(ci+.5)*S,y:(cj+.5)*S,ang,n:grp.length});}}
  for(const b of TL.bg){const s0=c2s(b.x,b.y);if(s0.x<-40||s0.x>VW+40||s0.y<-40||s0.y>VH+40)continue;const L=S*(.32+.1*Math.min(3,b.n))*z,w=S*.13*z;g.save();g.translate(s0.x,s0.y);g.rotate(b.ang);g.fillStyle='rgba(30,20,10,.3)';g.fillRect(-L+1.5,-w+2,L*2,w*2);g.fillStyle='#9a6e3e';g.fillRect(-L,-w,L*2,w*2);
    g.strokeStyle='#4a3018';g.lineWidth=1;g.strokeRect(-L,-w,L*2,w*2);g.strokeStyle='rgba(60,36,16,.6)';g.beginPath();for(let k=-L+3*z;k<L;k+=3.5*z){g.moveTo(k,-w);g.lineTo(k,w);}g.stroke();
    g.fillStyle='#5a3a1c';g.fillRect(-L,-w-1.2,L*2,1.2);g.fillRect(-L,w,L*2,1.2);g.restore();}
  for(const t of TL.fords){const s=vis(t);if(!s)continue;g.fillStyle='rgba(225,214,180,.9)';g.strokeStyle='rgba(70,60,40,.8)';g.lineWidth=1;for(let k=-2;k<=2;k++){g.beginPath();g.ellipse(s.x+k*S*.18*z,s.y+(k%2)*S*.08*z,S*.08*z+1,S*.05*z+1,0,0,TAU);g.fill();g.stroke();}
    if(z>.8){g.font=`${Math.round(10*sc)}px "Noto Serif SC",serif`;g.textAlign='center';g.fillStyle='rgba(40,50,60,.8)';g.fillText(Tz('渡','ford'),s.x,s.y-S*.3*z);}}
  for(const t of TL.passes){const s=vis(t);if(!s||z<.7)continue;g.strokeStyle='rgba(90,60,30,.7)';g.lineWidth=1.4;g.setLineDash([3,3]);g.beginPath();g.moveTo(s.x-S*.4*z,s.y);g.lineTo(s.x+S*.4*z,s.y);g.stroke();g.setLineDash([]);}
  g.restore();}
drawLinks=function(g){if(typeof mapLabelLayout==='function')mapLabelLayout(g);try{tlEnsure();tlDrawCrossings(g);if(typeof snDrawMap==='function')snDrawMap(g);}catch(e){console.error('tl links',e);}};
// planned tile routes and the hover preview over open ground
function tlTrail(g,pts,col,w,dash){g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(20,10,5,.55)';g.lineWidth=w+3;g.setLineDash([]);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();
  g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.setLineDash([]);}
function tlTurnMarks(g,a,P,sc){let spent=0,cur=tlArmyTile(a);for(let i=0;i<P.length;i++){spent+=tlStepCost(i?P[i-1]:cur,P[i]);const n=Math.floor(spent/TL.MP);if(n>=1&&Math.floor((spent-tlStepCost(i?P[i-1]:cur,P[i]))/TL.MP)<n){const s=c2s(tlXY(P[i]).x,tlXY(P[i]).y);g.fillStyle='rgba(30,18,8,.85)';g.beginPath();g.arc(s.x,s.y,7*sc,0,TAU);g.fill();g.fillStyle='#ffe7a0';g.font=`bold ${Math.round(9*sc)}px sans-serif`;g.textAlign='center';g.fillText(String(n),s.x,s.y+3*sc);}}}
{const old=drawMarch;drawMarch=function(g){const RT=CG?CG.armies.map(a=>a.route):[];if(CG)for(const a of CG.armies)if(a.tp)a.route=null;try{old.apply(this,arguments);}finally{if(CG)CG.armies.forEach((a,i)=>{a.route=RT[i];});}if(!CG||!TL.ready||MODE!=='camp')return;const sc=iconScale();
  try{for(const a of CG.armies)if(a.tp&&a.tp.p&&a.tp.p.length){const P=a.tp.p,pts=[tlXY(tlArmyTile(a)),...P.map(tlXY)].map(p=>c2s(p.x,p.y));tlTrail(g,pts,'rgba(255,230,150,.8)',2.5*sc,[3*sc,6*sc]);tlTurnMarks(g,a,P,sc);}
    const as=rtsArmies(),hv=RTS.hov;if(!as.length||!hv||RTS.box||document.querySelector('#campUI .panel.modal'))return;if(campPick(hv.x,hv.y)||(typeof rtsShipPick==='function'&&rtsShipPick(hv.x,hv.y)))return;
    const w=s2c(hv.x,hv.y);if(w.x<0||w.y<0||w.x>=CMW||w.y>=CMH)return;const t=tlOf(w.x,w.y),T=tlTer(t);
    if(!tlPass(t)){rtsTag(g,hv.x+16,hv.y-34,'⛔ '+Tz(T.zh+'，不可通行',T.en+': impassable'),'#ffc0a8');return;}
    const a=as[0],p=tlArmyPath(a,t);if(!p||!p.length){rtsTag(g,hv.x+16,hv.y-34,'⛔ '+Tz(LR.noRoute.zh,LR.noRoute.en),'#ffc0a8');return;}
    const pts=rtsPts(a,p);tlTrail(g,pts,'rgba(140,255,150,.95)',3*sc,[9*sc,6*sc]);tlTurnMarks(g,a,p,sc);const e=rtsEtaTxt(rtsEta(a,p));
    rtsTag(g,hv.x+16,hv.y-34,'⚑ '+Tz(`进至${T.zh}`,`March to ${T.en.toLowerCase()}`)+' · '+Tz(e[0],e[1])+' · '+Tz(`${Math.round(p.cost)}行程`,`${Math.round(p.cost)} move`),'#d8ffd8');}catch(e){console.error('tl hover',e);}};}
// input: right-click open ground marches there; touch: tap the ground then Move
function tlMoveBtn(t,sx,sy){const old=$('cMoveGo');if(old)old.remove();const as=rtsArmies();if(!as.length)return;const target=tlBattleAt(t);if(target){rtsConfirm(as,target);return;}const p=tlArmyPath(as[0],t);const d=document.createElement('div');d.className='panel';d.id='cMoveGo';
  d.style.cssText=`position:fixed;left:${Math.round(clamp(sx-90,8,innerWidth-200))}px;top:${Math.round(clamp(sy+24,8,innerHeight-120))}px;pointer-events:auto;z-index:6;text-align:center;padding:6px`;const TT=tlTer(t);
  const k=p&&p.length?rtsEtaTxt(rtsEta(as[0],p)):[LR.noRoute.zh,LR.noRoute.en];d.innerHTML=`<div class="tip">${T(TT.zh,TT.en)} · ${T(k[0],k[1])}</div>`;
  const go=btn(LR.move.zh,LR.move.en,()=>{d.remove();RTS.pend=null;tlGoTile(as,t);campUI();});go.id='cMoveOK';if(!p||!p.length)go.classList.add('dis');
  const no=btn(LR.cancel.zh,LR.cancel.en,()=>{d.remove();RTS.pend=null;});no.id='cMoveNo';d.append(go,no);document.body.appendChild(d);RTS.pend={tile:t};}
{const _cc=campClick;campClick=function(sx,sy,b){if(!CG||(CG.queue.length&&CG.phase===3)||!TL.ready)return _cc.apply(this,arguments);const h=campPick(sx,sy),as=rtsArmies();
  if(!h&&as.length&&!(typeof rtsShipPick==='function'&&rtsShipPick(sx,sy))){const w=s2c(sx,sy),t=tlOf(w.x,w.y);const near=rtsNearT(sx,sy,24*iconScale());
    if(!near&&tlPass(t)){if(b===2){tlGoTile(as,t);campUI();return;}if(RTS.touch){tlMoveBtn(t,sx,sy);return;}}}
  if(!h&&!as.length&&b!==2){const w=s2c(sx,sy);if(w.x>=0&&w.y>=0&&w.x<CMW&&w.y<CMH){const r=_cc.apply(this,arguments);CSEL={tile:tlOf(w.x,w.y)};campUI();return r;}}
  return _cc.apply(this,arguments);};}
// tile card (open ground): terrain, movement cost, supply; supply-net.js adds the build buttons
function tlTileCard(t){const T=tlTer(t),w=rsEl('div','sw-card');w.dataset.tile=t;const sup=typeof snTileSupplied==='function'?snTileSupplied(t):null;
  w.appendChild(rsEl('div','sw-h',`▦ ${Ts(T.zh,T.en)}`));
  const mc=T.c===Infinity?Infinity:Math.round(tlMoveCost(t)*100)/100;const on=typeof rdOpen==='function'&&rdOpen(t);
w.appendChild(rsEl('div','sw-p',`${Ts('行军耗费','March cost')}: <b>${T.c===Infinity?Ts('不可通行','impassable'):mc}</b>${T.c===Infinity||T.c===mc?'':Ts(on?'（官道）':'（野路 '+T.c+'）',on?' (on a road)':' (off-road '+T.c+')')} · ${Ts('每月行程','A month\'s march')} ${TL.MP}<br>${sup==null?'':(sup?'✓ '+Ts('在补给范围内','Inside supply range'):'✕ '+Ts('补给不及','Out of supply range'))}`));
  return w;}
{const old=selPanel;selPanel=function(){if(CSEL&&CSEL.tile!=null&&TL.ready){const w=rsEl('div');w.appendChild(tlTileCard(CSEL.tile));return w;}const w=old.apply(this,arguments);try{const t=w.querySelector('.tip');if(t)t.innerHTML=t.innerHTML.replace('再点相邻地块进军','再点任一城邑或空地进军').replace('then a neighbouring territory to march','then any town or open ground to march');}catch(e){}return w;};}
// migration: armies of an old save sit on their town's tile
{const old=campRefresh;campRefresh=function(){const r=old.apply(this,arguments);try{if(CG&&tlEnsure())for(const a of CG.armies)tlArmyTile(a);}catch(e){console.error('tl',e);}return r;};}
// hover over open ground repaints the cached layer only when the hovered tile changes
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{if(TL.ready&&CG&&RTS.hov&&rtsArmies().length){const w=s2c(RTS.hov.x,RTS.hov.y);k+='|h'+tlOf(w.x,w.y);}let m='';for(const a of CG.armies)m+=(a.tile||0)+(a.tp?'>'+a.tp.p.length:'')+',';k+='|'+m;}catch(e){}return k;};}
const TLC={k:'',p:null};{const old=tlArmyPath;tlArmyPath=function(a,goal){const k=tlArmyTile(a)+'>'+goal+'|'+(CG.turn||0)+'|'+(MP?MP.ver:0);if(TLC.k===k)return TLC.p;const p=old(a,goal);TLC.k=k;TLC.p=p;return p;};}
window.__tl={TL,TL_T,tlBuild,tlEnsure,tlPath,tlReach,tlOf,tlXY,tlOrder,tlMarch,tlArmyTile,tlPlace,tlGoTile,tlTurns,tlBlocks,tlTileCard,tlStepCost,tlMoveCost,tlAttackSupplied,tlBattleAt,V:'t268'};
