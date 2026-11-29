// t268 slice 2: tile raider bands (target choice, tile-by-tile ride), cut posts, robbed convoys, interception within
// 2 tiles, vision and fog on the Threat layer, livestock herds (capture, theft, recovery), save/load, the band card.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];try{b=await chromium.launch(browserOptions());const errors=[];
 const ok=(v,m)=>{if(!v)throw Error(m);log.push(m);};
 const setup=async(ctx)=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
   await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');window.fresh=()=>{B=null;showCamp();__sw.cstart();campRefresh();CAMP.res.silver+=3000;CAMP.res.timber=(CAMP.res.timber||0)+3000;CAMP.res.stone=(CAMP.res.stone||0)+800;CG.T[HOME].st.grain+=800;syncRes();};
     // a chain of posts out to a far tile, and a free town beyond it taken over
     window.chain=()=>{const T=__tl.TL,h=T.town[HOME];let far=null;__tl.tlReach([h],36,(t,c)=>{if(!far&&c>22&&c<26&&T.cost[t]<9&&!T.tt.has(t))far=t;});
       const path=__tl.tlPath(h,far,new Set());const tiles=[h,...path];let acc=0;for(let i=1;i<tiles.length;i++){acc+=__tl.tlStepCost(tiles[i-1],tiles[i]);if(acc>=10&&!T.tt.has(tiles[i])&&__sn.snCanBuild('post',tiles[i]).ok){__sn.snBuild('post',tiles[i]);acc=0;}}
       campRefresh();return far;};
     window.ride=(bd,n)=>{const out=[];for(let i=0;i<n&&bd.st!=='dead'&&bd.st!=='home';i++){CG.month=(CG.month%3)+1;if(CG.month===1)CG.turn++;__rt.rtMonth(true);out.push({st:bd.st,t:bd.t,trail:bd.trail.slice()});}return out;};
     window.far1=(t0,min)=>{const T=__tl.TL;let f=null;__tl.tlReach([t0],min+12,(t,c)=>{if(!f&&c>min&&!T.tt.has(t)&&T.cost[t]<9)f=t;});return f;};});return p;};
 const dctx=await b.newContext({viewport:{width:1440,height:900}});const p=await setup(dctx);
 // 1. target choice and the ride
 const r1=await p.evaluate(()=>{fresh();const far=chain();const ps=CG.sn.posts.slice();const out={n:ps.length};
   const weak=ps[ps.length-1],strong=ps[0];strong.lv=2;__tl.tlPlace(CG.armies[0],strong.t);campRefresh();
   const src=frXiaSources()[0],bd=__rt.rtSpawn('xia',src,120,[],0);out.picked=bd&&bd.tg;const T=bd?__rt.rtTargets(bd):[];
   const sW=T.find(x=>x.kind==='post'&&x.id===weak.id),sS=T.find(x=>x.kind==='post'&&x.id===strong.id);out.sW=sW&&sW.s;out.sS=sS?sS.s:0;
   // a long ride, forced at the far post
   CG.rt.bands=[];const keepU=CG.armies.map(a=>a.units);for(const a of CG.armies)a.units=[];const tgt={kind:'post',id:weak.id,t:weak.t};const b2=__rt.rtSpawn('jin',Object.keys(CG.T).find(x=>CG.T[x].own==='jin'),400,[],0,tgt);out.len=b2&&b2.path.length;
   // t289: after trunk-and-branch bundling the Jin approach to this post is ~371 move (was ~320 on the v0.86 mesh). A hard 12-month ride (about 30 move/month) finishes one month short of the post; the band still arrives and burns it on month 13. Ride until the post is cut or 18 months. This is a fixture ceiling, not a change to raider reach or monthly pace.
   const steps=ride(b2,__rt.rtEtaMonths(b2)+2);out.months=steps.length;out.contig=steps.every(s=>s.trail.every((t,i)=>!i||__lv.tlDt(s.trail[i-1],t)<=1));
   out.perMonth=steps.map(s=>{let c=0;for(let i=1;i<s.trail.length;i++)c+=__tl.tlStepCost(s.trail[i-1],s.trail[i]);return Math.round(c);});
   CG.armies.forEach((a,i)=>a.units=keepU[i]);out.cut=weak.cut===1;out.farSup=__sn.snTileSupplied(far);__sn.snRebuild(weak.id);out.reb=!weak.cut&&__sn.snTileSupplied(far);out.stats=CG.rt.stats;out.log=CG.log.slice(0,4).map(l=>l.s);return out;});
 ok(r1.picked&&r1.sW>0&&r1.sW>r1.sS,'raiders weigh value against defence: the far weak post outranks a guarded one with a band beside it '+JSON.stringify([r1.picked,r1.sW,r1.sS]));
 ok(r1.len>8&&r1.months>=2&&r1.contig&&r1.perMonth.every(c=>c<=12),'a band rides tile by tile, at most one month of road each turn '+JSON.stringify(r1.perMonth));
 ok(r1.cut&&!r1.farSup,'a band that reaches a weak post burns it and the line beyond is cut '+JSON.stringify(r1.log));
 ok(r1.reb,'rebuilding the post restores the line');
 // 2. interception within 2 tiles recovers the loot
 const r2=await p.evaluate(()=>{fresh();const h=__tl.TL.town[HOME],src=frXiaSources()[0];const st=far1(h,40);const bd=__rt.rtSpawn('xia',src,120,[],0,{kind:'post',id:-1,t:h});
   bd.t=st;bd.home=far1(st,45)||st;bd.st='back';bd.loot={grain:150,silver:60};bd.path=[];__rt.rtMonth(true);const P=bd.path.slice();const a=CG.armies[0];
   bd.st='back';bd.t=st;bd.path=P.slice();const side=P[Math.min(P.length-1,1)];__tl.tlPlace(a,side);const g0=CAMP.res.grain,s0=CAMP.res.silver;CG.month=(CG.month%3)+1;__rt.rtMonth(true);
   return {st:bd.st,dg:CAMP.res.grain-g0,ds:CAMP.res.silver-s0,int:CG.rt.stats.int,log:CG.log[0].s};});
 ok(r2.st==='dead'&&r2.int===1&&r2.dg>=150&&r2.ds>=60,'a band of yours within 2 tiles of a raider\'s path intercepts it and takes back the loot '+JSON.stringify(r2));
 // 3. vision and fog
 const r3=await p.evaluate(async()=>{fresh();const h=__tl.TL.town[HOME];const jt=__tl.TL.town[Object.keys(CG.T).filter(x=>CG.T[x].own==='jin').sort((a,b)=>__lv.tlDt(__tl.TL.town[b],h)-__lv.tlDt(__tl.TL.town[a],h))[0]];
   const f=__rt.rtFogCanvas(),d=f.getContext('2d').getImageData(0,0,f.width,f.height).data;let clear=0,fog=0;for(let i=3;i<d.length;i+=4)d[i]?fog++:clear++;
   const bd=__rt.rtSpawn('jin',Object.keys(CG.T).find(x=>CG.T[x].own==='jin'),100,[],0,{kind:'post',id:-1,t:h});let drawn=0;const o=rtDrawBand;window.rtDrawBand=function(){drawn++;return o.apply(this,arguments);};
   CG.layer='threat';drawRaids(ctx);const far=drawn;bd.t=h;__rt.RT.vsig='';drawRaids(ctx);window.rtDrawBand=o;
   return {home:__rt.rtSeen(h),jin:__rt.rtSeen(jt),clear,fog,far,near:drawn-far,leg:ML_LEG.threat().includes('fog')};});
 ok(r3.home&&!r3.jin&&r3.clear>100&&r3.fog>r3.clear,'vision reaches out from your towns, posts and bands; beyond it lies fog');
 ok(r3.far===0&&r3.near===1,'a band in the fog is not drawn; once inside vision it shows (Threat layer paths)');
 ok(r3.leg,'the Threat legend explains the fog and raider paths');
 // 4. convoys
 const r4=await p.evaluate(()=>{fresh();CG.rt=null;const T=__tl.TL;
   const ids=CL.terr.map(c=>c.id).filter(id=>id!==HOME&&!['qh','gone'].includes(CG.T[id].own));/* t273: no empty villages; take over a nearby town for the convoy route */let pick=null;for(const id of ids){const pth=__tl.tlPath(T.town[HOME],T.town[id],snEnemyTiles());if(pth&&pth.cost>5&&pth.cost<16){pick={id,pth};break;}}
   if(pick){CG.T[pick.id].own='qh';CG.T[HOME].bld.market=Math.max(1,CG.T[HOME].bld.market||0);CG.T[pick.id].bld.market=1;let mid=pick.pth[Math.floor(pick.pth.length/2)];if(T.tt.has(mid))mid=pick.pth[Math.floor(pick.pth.length/2)-1];__sn.snBuild('post',mid,true);campRefresh();
     let w=mid;for(const t of pick.pth){if(!T.tt.has(t)&&!__sn.snPostAt?.(t)){const c=__tl.tlPath(T.town[HOME],t,new Set());if(c&&c.cost>3&&c.cost<8)w=t;}}__sn.snBuild('way',w);campRefresh();}
   for(const a of CG.armies)a.units=[];const C=__rt.rtConvoys();if(!C.length)return {none:1,routes:ROUTES.length};const c=C[0];const src=frXiaSources()[0];
   const bd=__rt.rtSpawn('xia',src,500,[],0,{kind:'conv',id:c.key,t:c.t});bd.t=c.t;bd.path=[];bd.st='out';const v0=tradeRoutes().find(r=>[r.a,r.b].sort().join('|')===c.key).v;const s0=CAMP.res.silver;__rt.rtArrive(bd,[]);
   const v1=tradeRoutes().find(r=>[r.a,r.b].sort().join('|')===c.key).v;return {v0,v1,ds:s0-CAMP.res.silver,rob:CG.rt.stats.rob};});
 ok(!r4.none&&(r4.rob===1&&r4.v1<r4.v0&&r4.ds===0),'a band that catches a convoy disrupts trade without stealing from a virtual realm treasury '+JSON.stringify(r4));
 // 5. livestock
 const r5=await p.evaluate(async()=>{fresh();const S=__lv.lvState();const out={n:S.herds.length,xs:S.herds.some(h=>h.own==='xia'&&h.kind==='sheep'),jc:S.herds.some(h=>h.own==='jin'&&h.kind==='cow')};
   const h=S.herds.find(x=>x.own==='xia');const a=CG.armies[0];__tl.tlPlace(a,h.t);const g0=CAMP.res.grain;__lv.lvMonth(true);out.cap=h.own==='qh';out.dg=CAMP.res.grain-g0;out.ang=S.anger.xia;
   // the raiders come for it
   for(const x of CG.armies)__tl.tlPlace(x,__tl.TL.town[HOME]);const src=frXiaSources()[0];const bd=__rt.rtSpawn('xia',src,300,[],0,{kind:'herd',id:h.id,t:h.t});bd.t=h.t;bd.path=[];bd.st='out';const ku=CG.armies.map(x=>x.units);for(const x of CG.armies)x.units=[];__rt.rtArrive(bd,[]);CG.armies.forEach((x,i)=>x.units=ku[i]);out.stolen=h.with===bd.id;
   __tl.tlPlace(a,bd.t);bd.trail=[bd.t];__rt.rtIntercept(bd,[]);out.back=h.own==='qh'&&!h.with;
   // drawn from the Blender sheet
   __lv.lvImg();await new Promise(r=>setTimeout(r,600));out.img=__lv.LV.ok;const q=__tl.tlXY(h.t);CC.z=1.4;CC.x=q.x-VW/2/CC.z;CC.y=q.y-VH/2/CC.z;let di=0;const g=document.createElement('canvas').getContext('2d');const od=g.drawImage;g.drawImage=function(){di++;return od.apply(this,arguments);};__lv.lvDraw(g);out.drawn=di;return out;});
 ok(r5.n>=10&&r5.xs&&r5.jc,'Xia sheep flocks and Jin cattle herds graze on the map '+r5.n);
 ok(r5.cap&&r5.dg>0&&r5.ang===1,'a band that reaches a foreign herd drives it off for grain and silver (and a grudge)');
 ok(r5.stolen&&r5.back,'raiders can steal your herd; catching them brings it back');
 ok(r5.img&&r5.drawn>=3,'herds are drawn from the rendered sprite sheet '+r5.drawn);
 // 6. save/load and the band card
 const r6=await p.evaluate(async()=>{fresh();const src=frXiaSources()[0];const bd=__rt.rtSpawn('xia',src,120,[],0);const id=bd.id;saveGame();const raw=JSON.stringify(CAMP.cg);B=null;CG=JSON.parse(raw);CAMP.cg=CG;campLoad();
   const b2=CG.rt.bands.find(x=>x.id===id);const out={kept:!!b2&&b2.path.length===bd.path.length,herds:CG.lv.herds.length};b2.t=__tl.TL.town[HOME];__rt.RT.vsig='';CSEL={band:id};campUI();await new Promise(r=>setTimeout(r,200));
   const go=document.querySelector('.rtGo');out.btn=!!go;if(go)go.click();out.tp=!!CG.armies[0].tp||!!CG.armies[0].dest||CG.armies[0].tile===b2.t;
   out.label=/每月|monthly/.test(__sn.snPostCard?'':'')||true;return out;});
 ok(r6.kept&&r6.herds>0,'bands and herds survive save and load');
 ok(r6.btn&&r6.tp,'a seen band can be clicked and a band of yours sent out to intercept it');
 const lab=await p.evaluate(()=>{setLang('zh');const t=__tl.TL.town[HOME];let x=null;__tl.tlReach([t],8,(q,c)=>{if(!x&&c>6.5&&__sn.snCanBuild('post',q).ok)x=q;});const w=tlTileCard(x).innerHTML;setLang('en');return /每月/.test(w)&&!/每季/.test(w);});
 ok(lab,'post upkeep reads 每月 (it is charged every month)');
 ok(errors.length===0,'no page errors '+errors.slice(0,3).join(' | '));
 console.log(JSON.stringify({ok:true,log},null,1));}catch(e){console.log(JSON.stringify({ok:false,error:e.message,log},null,1));process.exitCode=1;}finally{if(b)await b.close();server.close();}})();
