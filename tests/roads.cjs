// t278 + t285: official roads, trail/broad/paved tiers, merge-on-parallel, unique spline edges, construction, pathfinding, raider damage, migration.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];try{b=await chromium.launch(browserOptions());const errors=[];
 const ok=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify(v));log.push(m);};
 const setup=async(ctx)=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack||e.message));await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
  await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');window.fresh=()=>{B=null;showCamp();__sw.cstart();campRefresh();CAMP.res.silver=(CAMP.res.silver||0)+4000;CG.T[HOME].st.timber=(CG.T[HOME].st.timber||0)+4000;CG.T[HOME].st.stone=(CG.T[HOME].st.stone||0)+2000;CAMP.res.grain+=800;};});return p;};
 const dctx=await b.newContext({viewport:{width:1440,height:900}});const p=await setup(dctx);

 const r1=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  const n=Object.values(CG.rd.b).filter(v=>v===1).length;
  // a plains tile that is a road vs a nearby off-road plains tile
  let on=null,off=null;
  for(let t=0;t<T.W*T.H;t++){if(T.ter[t]!==0)continue;if(R.rdOpen(t)){if(on==null&&t!==h)on=t;}else if(off==null&&(T.cost[t]<Infinity)&&!T.tt.has(t))off=t;}
  const mul=__tl.tlMoveCost(off)/__tl.tlMoveCost(on);
  return {n,mig:CG.rd.mig,on,off,cOn:__tl.tlMoveCost(on),cOff:__tl.tlMoveCost(off),mul,plain:T.cost[off],base:3,town:__tl.tlMoveCost(h)};});
 ok(r1.n>40&&r1.mig,'old town-to-town roads migrate as finished official roads '+JSON.stringify({n:r1.n,mig:r1.mig}));
 ok(r1.cOn===1&&r1.cOff===3&&r1.mul===3&&r1.plain===3&&r1.town===1,'off-road plains cost 3, a road or town is 3× faster '+JSON.stringify(r1));

 const r2=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  // pick a finished road tile some way out, and a detour off-road around it
  let mid=null;__tl.tlReach([h],18,(t,c)=>{if(!mid&&c>10&&c<16&&R.rdOpen(t)&&T.ter[t]===0)mid=t;});
  // a cheap on-road path to mid vs a forced off-road path (block all road tiles except ends)
  const along=__tl.tlPath(h,mid,new Set());
  const blk=new Set();for(const [k,v] of Object.entries(CG.rd.b))if(+k!==h&&+k!==mid&&v===1&&T.ter[+k]!==9)blk.add(+k);
  const around=__tl.tlPath(h,mid,blk);
  return {mid,along:along&&{len:along.length,cost:+along.cost.toFixed(2)},around:around&&{len:around.length,cost:+around.cost.toFixed(2)}};});
 ok(r2.along&&r2.around&&r2.along.cost+1e-6<r2.around.cost,'pathfinding prefers the paved road even when an off-road way exists '+JSON.stringify(r2));

 const r3=await p.evaluate(()=>{fresh();CG.phase=2;const T=__tl.TL,h=T.town[HOME],R=__rd,a=CG.armies[0];R.rdState();
  let dest=null;__tl.tlReach([h],30,(t,c)=>{if(!dest&&c>22&&c<26&&R.rdOpen(t))dest=t;});
  __tl.tlPlace(a,h);const pOn=__tl.tlPath(h,dest);const etaOn=rtsEta(a,pOn);
  const saved={...CG.rd.b};for(const k of Object.keys(CG.rd.b))if(T.ter[+k]!==9)delete CG.rd.b[k];R.rdState();
  const pOff=__tl.tlPath(h,dest);const etaOff=rtsEta(a,pOff);
  CG.rd.b=saved;R.rdState();
  // one season of tiles along the road, then the same destination with roads stripped
  __tl.tlOrder(a,dest,0);const left0=a.tp.p.length;beginBattlePhase();CG.queue=[];CG.phase=2;const onTiles=left0- (a.tp&&a.tp.p?a.tp.p.length:0);
  a.tp=null;a.dest=null;__tl.tlPlace(a,h);for(const k of Object.keys(CG.rd.b))if(T.ter[+k]!==9)delete CG.rd.b[k];R.rdState();
  __tl.tlOrder(a,dest,0);const left1=a.tp.p.length;beginBattlePhase();CG.queue=[];CG.phase=2;const offTiles=left1-(a.tp&&a.tp.p?a.tp.p.length:0);
  CG.rd.b=saved;R.rdState();
  return {dest,etaOn,etaOff,onTiles,offTiles,costOn:pOn&&+pOn.cost.toFixed(1),costOff:pOff&&+pOff.cost.toFixed(1),lenOn:pOn&&pOn.length,lenOff:pOff&&pOff.length};});
 ok(r3.etaOn&&r3.etaOff&&r3.etaOff.turns>=r3.etaOn.turns&&r3.costOff>=r3.costOn*1.5,'the ETA to the same tile is much slower without the official roads '+JSON.stringify(r3));
 ok(r3.onTiles>r3.offTiles,'an army covers more ground in a season on a road than off it '+JSON.stringify({on:r3.onTiles,off:r3.offTiles,lenOn:r3.lenOn,lenOff:r3.lenOff}));

 const r4=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  // BFS out from the road network into open plains for a 5-tile off-road spur
  const W=T.W,nbs=t=>{const i=t%W,j=(t-i)/W,o=[];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<W&&b<T.H)o.push(b*W+a);}return o;};
  const q=[],par=new Map(),depth=new Map();let from=null;
  for(const k of Object.keys(CG.rd.b)){const t=+k;if(CG.rd.b[t]!==1)continue;for(const m of nbs(t))if(T.ter[m]===0&&!R.rdOpen(m)&&!T.tt.has(m)&&!par.has(m)){par.set(m,t);depth.set(m,1);q.push(m);if(from==null)from=t;}}
  let to=null;while(q.length){const t=q.shift();if(depth.get(t)>=4){to=t;break;}for(const m of nbs(t))if(T.ter[m]===0&&!R.rdOpen(m)&&!T.tt.has(m)&&!par.has(m)){par.set(m,t);depth.set(m,depth.get(t)+1);q.push(m);}}
  let path=null;if(to!=null){const acc=[];for(let x=to,g=0;x!=null&&g<20;g++){acc.push(x);if(R.rdOpen(x))break;x=par.get(x);}acc.reverse();path=acc;}if(!path)return {fail:"no spur",from,to};const why=R.rdWhy(path);const s0={silver:CAMP.res.silver,timber:CG.T[HOME].st.timber,stone:CG.T[HOME].st.stone};
  const c=R.rdSum(path);const okk=R.rdConfirm(path);const s1={silver:CAMP.res.silver,timber:CG.T[HOME].st.timber,stone:CG.T[HOME].st.stone};
  const job=CG.rd.jobs[0];const n=job&&job.p.length;const turns=Math.ceil((c.work)/4);
  for(let i=0;i<turns;i++){endTurn();CG.phase=0;}
  const done=job&&!CG.rd.jobs.some(j=>j.id===job.id);const opened=to!=null&&R.rdOpen(to);
  // a mountain tile is refused
  let mtn=null;for(let t=0;t<T.W*T.H;t++)if(T.ter[t]===4){mtn=t;break;}
  const noMtn=!R.rdPath(from,mtn)||(R.rdPath(from,mtn)&&R.rdPath(from,mtn).some&&false);
  const pM=R.rdPath(from,mtn);
  return {from,to,why,okk,c,paid:{silver:s0.silver-s1.silver,timber:s0.timber-s1.timber,stone:s0.stone-s1.stone},n,turns,done,opened,pM:pM&&pM.length,openMtn:mtn!=null&&R.rdOpen(mtn)};});
 ok(!r4.why&&r4.okk&&r4.c.n>=3&&r4.paid.silver===r4.c.silver&&r4.paid.timber===r4.c.timber&&r4.paid.stone===r4.c.stone,'a surveyed path previews its cost and is paid when works begin '+JSON.stringify(r4.c));
 ok(r4.done&&r4.opened,'construction finishes after the stated seasons and the new tiles become roads '+JSON.stringify({turns:r4.turns,done:r4.done,opened:r4.opened}));
 ok(!r4.openMtn&&!r4.pM,'mountains stay impassable and cannot take a road');

 const r5=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  // a river tile next to a road: build a bridge
  let from=null,riv=null;const W=T.W;
  const nbs=t=>{const i=t%W,j=(t-i)/W,o=[];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<W&&b<T.H)o.push(b*W+a);}return o;};
  for(const t of Object.keys(CG.rd.b).map(Number)){if(CG.rd.b[t]!==1)continue;for(const m of nbs(t))if(riv==null&&T.ter[m]===5){from=t;riv=m;}}
  if(riv==null)return {skip:1};
  const path=R.rdJoin([from],riv);const c=R.rdSum(path);const okk=R.rdConfirm(path);
  const turns=Math.max(1,Math.ceil(c.work/4));for(let i=0;i<turns+1;i++){endTurn();CG.phase=0;}
  return {skip:0,okk,riv,ter:T.ter[riv],pass:T.cost[riv]<Infinity,open:R.rdOpen(riv),cost:__tl.tlMoveCost(riv),paid:c};});
 ok(r5.skip||(r5.okk&&r5.ter===7&&r5.pass&&r5.open&&r5.cost===1),'a road over a river becomes a finished bridge that can be crossed at road speed '+JSON.stringify(r5));

 const r6=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  let t=null;__tl.tlReach([h],10,(x,c)=>{if(!t&&c>4&&R.rdOpen(x)&&T.ter[x]!==9)t=x;});
  const before=__tl.tlMoveCost(t);const n=R.rdDamage(t,[]);const mid=__tl.tlMoveCost(t);const job=R.rdConfirm([t]);
  const turns=3;for(let i=0;i<turns;i++){endTurn();CG.phase=0;}
  return {t,n,before,mid,after:__tl.tlMoveCost(t),open:R.rdOpen(t),job};});
 ok(r6.n===1&&r6.mid>r6.before&&r6.after===r6.before&&r6.open,'raiders can tear up a road; repairing it restores the speed bonus '+JSON.stringify(r6));

 const r7=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME];
  // carriage reach is in movement cost, not raw tile count
  const farOnCost=34, nodeish=[];
  let far=null;__tl.tlReach([h],80,(t,c)=>{if(!far&&c>36&&c<48&&(T.cost[t]<Infinity)&&!T.tt.has(t))far=t;});
  const p=__tl.tlPath(h,far,new Set());
  return {far,cost:p&&+p.cost.toFixed(1),len:p&&p.length,range:__car.CAR.RANGE,over:p&&p.cost>__car.CAR.RANGE};});
 ok(r7.over&&r7.len>0&&r7.range===34,'carriage reach is a movement-cost budget of 34, so a long off-road run is out of range '+JSON.stringify(r7));

 const r8=await p.evaluate(()=>{fresh();const raw=JSON.stringify(CAMP.cg);const kept=JSON.parse(raw);delete kept.rd;B=null;CG=kept;CAMP.cg=CG;campLoad();
  const n=CG.rd&&Object.values(CG.rd.b).filter(v=>v===1).length;const open=__rd.rdOpen(__tl.TL.town[HOME]);
  return {n,mig:CG.rd&&CG.rd.mig,open,placed:CG.rd&&CG.rd.placed};});
 ok(r8.n>40&&r8.mig&&r8.open,'an older save without a road record gets the old roads back on load '+JSON.stringify(r8));

 // hover ETA mention of seasons still works (map-tiles already covers this; check road label on a tile card)
 const r9=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME];CSEL={tile:h};campUI();
  const card=document.querySelector('[data-tile]');const txt=card?card.innerText:'';
  const from=document.getElementById('rdFrom');
  return {txt,from:!!from,ver:VERSION};});
 ok(/on a road|Official|march cost/i.test(r9.txt)&&r9.from,'the tile card shows road speed and offers to build from here');

 // UI: enter build mode, click two tiles, preview appears
 const r10=await p.evaluate(async()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  let a=null,b=null;__tl.tlReach([h],8,(t,c)=>{if(!a&&R.rdOpen(t)&&t!==h)a=t;});
  __tl.tlReach([a],10,(t,c)=>{if(!b&&c>=4&&c<=9&&!R.rdOpen(t)&&T.ter[t]===0)b=t;});
  R.rdMode(1,a);const s1=c2s(__tl.tlXY(b).x,__tl.tlXY(b).y);campClick(s1.x,s1.y,0);
  const bar=document.getElementById('rdBar');const go=document.getElementById('rdGo');
  return {mode:R.RD.mode,len:R.RD.path.length,bar:!!bar,go:!!go,dis:go&&go.classList.contains('dis'),n:R.rdSum(R.RD.path).n};});
 ok(r10.mode&&r10.len>=2&&r10.bar&&r10.go&&!r10.dis&&r10.n>=1,'road-building mode previews a dragged or clicked path and enables Begin works '+JSON.stringify(r10));

 const r11=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME],R=__rd;R.rdState();
  const tiers={1:0,2:0,3:0};let sample=null,c=null;
  for(const [k,v] of Object.entries(CG.rd.b))if(v===1&&T.ter[+k]===0){const tr=R.rdTier(+k);tiers[tr]++;if(sample==null){sample=+k;c=__tl.tlMoveCost(+k);}}
  const g=R.rdGraph();
  return {tiers,c,mul:R.rdMul(sample),tv:CG.rd.tv,g:{nEdge:g.nEdge,nDrawn:g.nDrawn,dup:g.dup,diagSkip:g.diagSkip,diagKept:g.diagKept,once:g.once,nLines:g.nLines}};});
 ok(r11.tv>=2&&r11.tiers[2]>40&&r11.mul===3&&r11.c===1,'migrated official roads are broad (tier 2) and stay 3× faster than off-road plains '+JSON.stringify(r11.tiers));
 ok(r11.g.once&&r11.g.dup===0&&r11.g.diagKept===0&&r11.g.nDrawn===r11.g.nEdge,'the painted network draws each edge once and drops diagonal shortcuts at filled corners '+JSON.stringify(r11.g));

 const r12=await p.evaluate(()=>{fresh();const T=__tl.TL,R=__rd,W=T.W;R.rdState();
  const nbs=t=>{const i=t%W,j=(t-i)/W,o=[];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<W&&b<T.H)o.push(b*W+a);}return o;};
  const q=[],par=new Map(),depth=new Map();let from=null;
  for(const k of Object.keys(CG.rd.b)){const t=+k;if(CG.rd.b[t]!==1)continue;for(const m of nbs(t))if(T.ter[m]===0&&!R.rdOpen(m)&&!T.tt.has(m)&&!par.has(m)){par.set(m,t);depth.set(m,1);q.push(m);if(from==null)from=t;}}
  let to=null;while(q.length){const t=q.shift();if(depth.get(t)>=4){to=t;break;}for(const m of nbs(t))if(T.ter[m]===0&&!R.rdOpen(m)&&!T.tt.has(m)&&!par.has(m)){par.set(m,t);depth.set(m,depth.get(t)+1);q.push(m);}}
  const path=[];if(to!=null){for(let x=to,g=0;x!=null&&g<20;g++){path.push(x);if(R.rdOpen(x))break;x=par.get(x);}path.reverse();}
  const plan=R.rdPlan(path);const built=plan.build.slice();const okk=R.rdConfirm(path);const turns=Math.max(1,Math.ceil(plan.cost.work/4));
  for(let i=0;i<turns+1;i++){endTurn();CG.phase=0;}
  const opened=built.filter(t=>R.rdOpen(t));
  const trs=opened.map(t=>R.rdTier(t));
  const costs=opened.map(t=>__tl.tlMoveCost(t));
  return {n:opened.length,trs,costs,plan:{build:plan.build.length,up:plan.up.length},okk};});
 ok(r12.okk&&r12.n>=3&&r12.trs.every(t=>t===1)&&r12.costs.every(c=>c===1.5),'a newly built spur is a dirt trail: 2×, plains cost 1.5 '+JSON.stringify(r12));

 const r13=await p.evaluate(()=>{fresh();const T=__tl.TL,R=__rd,W=T.W;R.rdState();
  // plant a short east-west trail on open plains, then survey the row just north of it
  const nbs4=t=>{const i=t%W,j=(t-i)/W,o=[];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<W&&b<T.H)o.push(b*W+a);}return o;};
  const clear=t=>{if(t<0||t>=T.W*T.H)return false;return T.ter[t]===0&&!R.rdOpen(t)&&!T.tt.has(t);};
  const row=(t,n)=>{const r=[];for(let i=0;i<n;i++){if(!clear(t+i))return null;r.push(t+i);}return r;};
  let trail=null,side=null;
  for(let t=0;t<T.W*T.H;t++){const i=t%W,j=(t-i)/W;if(i<8||i>T.W-10||j<4||j>T.H-6)continue;
    const a=row(t,5);if(!a)continue;const b=row(t-W,5),c=row(t+W,5);if(b||c){trail=a;side=b||c;break;}}
  if(!trail||!side)return {fail:'no parallel'};
  for(const t of trail){CG.rd.b[t]=1;CG.rd.tier[t]=1;}R.rdState();R.RD.ver++;
  const north=side;
  const before=Object.values(CG.rd.b).filter(v=>v===1).length;
  const plan=R.rdPlan(north);
  const okk=R.rdConfirm(north);
  const turns=Math.max(1,Math.ceil(plan.cost.work/4));
  for(let i=0;i<turns+1;i++){endTurn();CG.phase=0;}
  const after=Object.values(CG.rd.b).filter(v=>v===1).length;
  const northOpen=north.filter(t=>R.rdOpen(t)).length;
  const trailTier=trail.map(t=>R.rdTier(t));
  const trailCost=trail.map(t=>__tl.tlMoveCost(t));
  return {plan:{build:plan.build.length,up:plan.up.length,fix:plan.fix.length,stone:plan.cost.stone,silver:plan.cost.silver},okk,before,after,northOpen,trailTier,trailCost};});
 ok(r13.okk&&r13.plan.build===0&&r13.plan.up>=4&&r13.northOpen===0&&r13.after===r13.before&&r13.trailTier.every(t=>t===2)&&r13.trailCost.every(c=>c===1),'building a parallel row merges into the existing trail and widens it to a broad road, without adding a second line '+JSON.stringify(r13));

 const r14=await p.evaluate(()=>{fresh();const T=__tl.TL,R=__rd;R.rdState();
  let t=null;for(const k of Object.keys(CG.rd.b)){const x=+k;if(CG.rd.b[x]===1&&T.ter[x]===0&&R.rdTier(x)===2){t=x;break;}}
  if(t==null)return {fail:'no t2'};
  const c=R.rdUpCost(2),plan=R.rdPlan([t]),okk=R.rdConfirm([t]);
  const turns=Math.max(1,Math.ceil(plan.cost.work/4));
  for(let i=0;i<turns+1;i++){endTurn();CG.phase=0;}
  return {t,c,planStone:plan.cost.stone,planWork:plan.cost.work,okk,tier:R.rdTier(t),mul:R.rdMul(t),cost:__tl.tlMoveCost(t),heavier:c.stone>R.rdUpCost(1).stone&&c.stone>8};});
 ok(r14.okk&&r14.tier===3&&r14.mul===4&&r14.cost===.75&&r14.heavier&&r14.planStone===14,'paving a broad official road is stone-heavy and becomes 4× (plains 0.75) '+JSON.stringify(r14));

 const r15=await p.evaluate(()=>{fresh();const T=__tl.TL,R=__rd;R.rdState();
  const mesh=R.rdMesh();
  const towns=Object.keys(T.town).map(id=>T.town[id]).filter(t=>t!=null);
  let dis=0,sum=0,np=0;
  for(let i=0;i<towns.length;i++)for(let j=i+1;j<towns.length;j++){const p=__tl.tlPath(towns[i],towns[j],new Set());if(!p){dis++;continue;}sum+=p.cost;np++;}
  if(typeof snState==='function')snState();
  const posts=(CG.sn&&CG.sn.posts)||[];let postFail=0;const home=T.town[HOME];
  for(const q of posts){if(!__tl.tlPath(home,q.t,new Set()))postFail++;}
  return {mesh,nTown:towns.length,dis,avg:np?+(sum/np).toFixed(2):0,pairs:np,posts:posts.length,postFail,n0:CG.rd.n0,e0:CG.rd.e0,n1:CG.rd.n1,bun:CG.rd.bun};});
 ok(r15.bun&&r15.dis===0&&r15.pairs>=5000,'every town that was on the old mesh is still connected '+JSON.stringify({dis:r15.dis,pairs:r15.pairs,nTown:r15.nTown}));
 ok(r15.postFail===0,'every supply post stays reachable from Qinghe '+JSON.stringify({posts:r15.posts,postFail:r15.postFail}));
 ok(r15.mesh.xings===0,'no X-crossings except at shared junction tiles (designated crossroads) '+JSON.stringify(r15.mesh));
 ok(r15.mesh.par===0,'no parallel corridors within 1.5 tiles '+JSON.stringify(r15.mesh));
 ok(r15.avg<=90.55*1.25,'average town-to-town march cost does not get much worse than the unbundled mesh (90.55) '+JSON.stringify({avg:r15.avg,bound:+(90.55*1.25).toFixed(2),n0:r15.n0,n1:r15.n1,e0:r15.e0,e1:r15.mesh.nEdge}));

 const r16=await p.evaluate(()=>{fresh();const T=__tl.TL,R=__rd,W=T.W;R.rdState();
  const clear=t=>t>=0&&t<T.W*T.H&&T.ter[t]===0&&!R.rdOpen(t)&&!T.tt.has(t);
  let trunk=null,side=null;
  // a 5-tile official trunk with a parallel row two tiles north
  for(const k of Object.keys(CG.rd.b)){const t=+k;if(CG.rd.b[t]!==1||T.ter[t]!==0)continue;
    const row=[t,t+1,t+2,t+3,t+4];if(!row.every(x=>R.rdOpen(x)))continue;
    const far=row.map(x=>x-2*W);if(far.every(clear)){trunk=row;side=far;break;}}
  if(!trunk){for(const k of Object.keys(CG.rd.b)){const t=+k;if(CG.rd.b[t]!==1)continue;
      const row=[t,t+W,t+2*W,t+3*W,t+4*W];if(!row.every(x=>x<T.W*T.H&&R.rdOpen(x)))continue;
      const far=row.map(x=>x+2);if(far.every(clear)){trunk=row;side=far;break;}}}
  if(!trunk)return {fail:'no 2-tile-offset row'};
  const before=Object.values(CG.rd.b).filter(v=>v===1).length;
  const plan=R.rdPlan(side);
  const okk=R.rdConfirm(side);
  const turns=Math.max(1,Math.ceil(plan.cost.work/4));
  for(let i=0;i<turns+1;i++){endTurn();CG.phase=0;}
  const after=Object.values(CG.rd.b).filter(v=>v===1).length;
  return {plan:{build:plan.build.length,up:plan.up.length},okk,before,after,sideOpen:side.filter(t=>R.rdOpen(t)).length,join:plan.build.length<=1};});
 ok(r16.okk&&r16.plan.build<=1&&r16.sideOpen<=1&&r16.after<=r16.before+1,'a new stretch built within 2 tiles of a trunk snaps onto it instead of running a second parallel line '+JSON.stringify(r16));

 ok(!errors.length,'no page errors '+(errors[0]||''));
 console.log(JSON.stringify({ok:true,log,errors},null,1));
}catch(e){console.error(e);console.log(JSON.stringify({ok:false,log,err:String(e)},null,1));process.exitCode=1;}
finally{if(b)await b.close();await new Promise(r=>server.close(r));}})();
