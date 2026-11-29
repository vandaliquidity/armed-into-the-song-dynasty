// t268: tiled campaign map, free movement, the built supply/trade network and the migration of older saves.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];try{b=await chromium.launch(browserOptions());const errors=[];
 const ok=(v,m)=>{if(!v)throw Error(m);log.push(m);};
 const setup=async(ctx)=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
   await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');window.fresh=()=>{B=null;showCamp();__sw.cstart();campRefresh();CAMP.res.silver+=3000;CAMP.res.timber=(CAMP.res.timber||0)+3000;CAMP.res.stone=(CAMP.res.stone||0)+800;CAMP.res.grain+=800;};});return p;};
 const dctx=await b.newContext({viewport:{width:1440,height:900}});const p=await setup(dctx);
 const r1=await p.evaluate(()=>{fresh();const T=__tl.TL,out={};out.W=T.W;out.H=T.H;out.kinds=[...new Set(T.ter)].length;
   out.river=T.ter.filter(x=>x===5).length;out.fords=T.fords.length;out.bridges=T.bridges.length;out.mtn=T.ter.filter(x=>x===4).length;
   const h=T.town[HOME];out.allReach=CL.terr.every(c=>!!__tl.tlPath(h,T.town[c.id],new Set())||c.id===HOME);
   // a river tile is never on a path unless it is a ford or bridge; mountains never
   let bad=0,n=0;for(const c of CL.terr.slice(0,40)){const pth=__tl.tlPath(h,T.town[c.id],new Set());if(!pth)continue;n++;for(const t of pth)if(T.ter[t]===5||T.ter[t]===4)bad++;}out.bad=bad;out.n=n;
   out.noLinks=!/CL\.links/.test(drawLinks.toString());return out;});
 ok(r1.W>100&&r1.H>50&&r1.kinds>=6,'the whole scroll is a tile grid with plains, steppe, hills, desert, mountains and rivers '+JSON.stringify([r1.W,r1.H,r1.kinds]));
 ok(r1.river>50&&r1.fords+r1.bridges>3&&r1.mtn>20,'rivers can only be crossed at fords and bridges; mountain cores are impassable');
 ok(r1.allReach,'every settlement can be reached overland from Qinghe');
 ok(r1.bad===0&&r1.n>20,'A* paths never step on open river or mountain tiles');
 ok(r1.noLinks,'the old town-to-town link lines are no longer drawn');
 // free movement to any tile, several seasons, ETA on hover
 const r2=await p.evaluate(()=>{fresh();CG.phase=2;const a=CG.armies[0],T=__tl.TL,h=T.town[HOME];let far=null;__tl.tlReach([h],60,(t,c)=>{if(!far&&c>50&&!T.tt.has(t))far=t;});
   const eta=rtsEta(a,tlArmyPath(a,far));const okk=__tl.tlGoTile([a],far);const steps=[];for(let i=0;i<4&&a.tp;i++){beginBattlePhase();CG.queue=[];CG.phase=2;steps.push(a.tile);}
   return {far,okk,eta,steps,at:a.tile,field:a.field,loc:a.loc,turns:eta.turns};});
 ok(r2.okk&&r2.eta&&r2.turns>=3,'an army can be ordered to any open tile; the ETA reads in seasons '+JSON.stringify(r2.eta));
 ok(r2.at===r2.far&&r2.field===1&&new Set(r2.steps).size===r2.steps.length,'it walks the route a season at a time and stands on the target tile in the field');
 const r3=await p.evaluate(async()=>{fresh();CG.phase=2;const a=CG.armies[0];CSEL={a:a.id};campUI();await new Promise(r=>setTimeout(r,200));
   const T=__tl.TL,h=T.town[HOME];let t0=null;__tl.tlReach([h],20,(t,c)=>{if(!t0&&c>14&&!T.tt.has(t))t0=t;});const q=__tl.tlXY(t0),s=c2s(q.x,q.y);RTS.hov={x:s.x,y:s.y};MOUSE.x=s.x;MOUSE.y=s.y;
   const lines=[];const g=document.createElement('canvas').getContext('2d');const orig=rtsTag;rtsTag=function(gg,x,y,txt){lines.push(txt);return orig.apply(this,arguments);};try{drawMarch(ctx);}finally{rtsTag=orig;}
   campClick(s.x,s.y,2);return {lines,tp:!!a.tp,goal:a.tp&&a.tp.g===t0};});
 ok(r3.lines.some(l=>/March to/.test(l)&&/season|turn|day/i.test(l)),'hovering open ground shows the march and its ETA '+JSON.stringify(r3.lines));
 ok(r3.tp&&r3.goal,'right-click on open ground orders the march there');
 // supply network
 const r4=await p.evaluate(()=>{fresh();const T=__tl.TL,h=T.town[HOME];const out={};
   let far=null;__tl.tlReach([h],30,(t,c)=>{if(!far&&c>22&&c<26&&T.cost[t]<9&&!T.tt.has(t))far=t;});
   out.farBefore=__sn.snCanBuild('post',far).ok;out.farSup0=__sn.snTileSupplied(far);
   const path=__tl.tlPath(h,far,new Set());let built=0;const tiles=[h,...path];let acc=0;for(let i=1;i<tiles.length;i++){acc+=__tl.tlStepCost(tiles[i-1],tiles[i]);if(acc>=6.5&&!T.tt.has(tiles[i])&&__sn.snCanBuild('post',tiles[i]).ok){__sn.snBuild('post',tiles[i]);built++;acc=0;}}
   out.built=built;out.farSup=__sn.snTileSupplied(far);out.res=CAMP.res.silver;
   // a captured town only counts if it sits beyond Qinghe's own road-link range, so the post chain is what supplies it
   const cand=CL.terr.map(c=>c.id).filter(id=>CG.T[id].own==='free'||CG.T[id].own==='xia').map(id=>({id,c:(__tl.tlPath(far,T.town[id],new Set())||{cost:99}).cost,h:(__tl.tlPath(h,T.town[id],new Set())||{cost:99}).cost})).filter(x=>x.h>8&&x.c<=10).sort((a,b)=>a.c-b.c)[0];
   out.cand=cand;out.skipTown=!cand;if(cand){CG.T[cand.id].own='qh';campRefresh();out.townSup=SUPP.has(cand.id);}else out.townSup=true;
   // cut the post nearest home: everything beyond falls out
   const ps=CG.sn.posts.slice().sort((a,b)=>a.built-b.built||a.id-b.id);ps[0].cut=1;campRefresh();out.afterCut=__sn.snTileSupplied(far);out.townAfterCut=(!out.skipTown&&SUPP.has(cand.id));
   out.cutLinked=__sn.snPostLinked(ps[1]);__sn.snRebuild(ps[0].id);out.reb=__sn.snTileSupplied(far)&&(out.skipTown||SUPP.has(cand.id));
   // an army out on that far tile is supplied only while the line holds
   const a=CG.armies[0];__tl.tlPlace(a,far);out.armySup=armySupplied(a);ps[0].cut=1;campRefresh();out.armyCut=armySupplied(a);ps[0].cut=0;campRefresh();
   // upkeep
   const s0=CAMP.res.silver;const lines=[];__sn.snUpkeep(lines);out.upk=s0-CAMP.res.silver;out.upLine=lines.length;return out;});
 ok(!r4.farBefore&&!r4.farSup0,'ground far from Qinghe is out of supply and a post cannot be dropped there unconnected');
 ok(r4.built>=2&&r4.farSup,'a chain of supply posts carries the line out across the map '+r4.built);
 ok(r4.skipTown||r4.townSup,'a distant own town joins the network through the posts');
 ok(!r4.afterCut&&!r4.cutLinked&&(r4.skipTown||!r4.townAfterCut),'a cut post breaks supply beyond it');
 ok(r4.reb,'rebuilding the post restores the line');
 ok(r4.armySup&&!r4.armyCut,'an army out in the field is supplied only while it is within reach of a joined post');
 ok(r4.upk>0&&r4.upLine===1,'posts cost upkeep every season '+r4.upk);
 // trade needs waystations
 const r5=await p.evaluate(()=>{fresh();const T=__tl.TL;// two market towns too far apart for a direct link
   const ids=CL.terr.map(c=>c.id).filter(id=>id!==HOME&&CG.T[id].own==='free');let pick=null;for(const id of ids){const pth=__tl.tlPath(T.town[HOME],T.town[id],__sn.snEnemyTiles?__sn.snEnemyTiles():new Set());if(pth&&pth.cost>7&&pth.cost<16){pick={id,pth};break;}}
   if(!pick)return {skip:1};CG.T[pick.id].own='qh';CG.T[HOME].bld.market=Math.max(1,CG.T[HOME].bld.market||0);CG.T[pick.id].bld.market=1;
   // supply first, so the town is ours and supplied
   const t1=pick.pth[Math.floor(pick.pth.length/2)];let mid=t1;if(T.tt.has(mid))mid=pick.pth[Math.floor(pick.pth.length/2)-1];__sn.snBuild('post',mid,true);campRefresh();
   const before=ROUTES.filter(r=>[r.a,r.b].includes(pick.id)&&[r.a,r.b].includes(HOME)).length;
   let w=mid;for(const t of pick.pth){if(!T.tt.has(t)&&!__sn.snPostAt?.(t)){const c=__tl.tlPath(T.town[HOME],t,new Set());if(c&&c.cost>3&&c.cost<8){w=t;}}}
   const way=__sn.snBuild('way',w);campRefresh();const after=ROUTES.filter(r=>[r.a,r.b].includes(pick.id)&&[r.a,r.b].includes(HOME)).length;return {before,after,way:!!way,cost:pick.pth.cost};});
 ok(r5.skip||(r5.before===0&&r5.way&&r5.after===1),'a trade route between two market towns needs a waystation between them '+JSON.stringify(r5));
 // migration of an older save: own towns that used to be supplied through Song roads stay supplied
 const r6=await p.evaluate(()=>{fresh();const T=__tl.TL;const far=CL.terr.map(c=>c.id).filter(id=>CG.T[id].own==='song').map(id=>({id,c:(__tl.tlPath(T.town[HOME],T.town[id],new Set())||{cost:999}).cost})).filter(x=>x.c>16&&x.c<40).sort((a,b)=>a.c-b.c)[0].id;CG.T[far].own='qh';delete CG.sn;CG.armies.forEach(a=>{delete a.tile;delete a._ls;});
   saveGame();const raw=JSON.stringify(CAMP.cg);B=null;CG=JSON.parse(raw);CAMP.cg=CG;campLoad();const out={far,supp:SUPP.has(far),posts:CG.sn.posts.length,mig:CG.sn.mig,armyTile:CG.armies[0].tile===T.town[CG.armies[0].loc]};
   saveGame();const raw2=JSON.stringify(CAMP.cg);CG=JSON.parse(raw2);CAMP.cg=CG;campLoad();out.kept=CG.sn.posts.length===out.posts&&SUPP.has(far);return out;});
 ok(r6.posts>0&&r6.supp&&r6.mig&&r6.mig.placed===r6.posts,'an older save gets supply posts along its old roads so a town supplied through Song land stays supplied '+JSON.stringify(r6));
 ok(r6.armyTile,'armies of an older save stand on their town tile');
 ok(r6.kept,'the built network survives save and load');
 // tile card build buttons and the post card (desktop click)
 const r7=await p.evaluate(async()=>{fresh();const T=__tl.TL,h=T.town[HOME];let t=null;__tl.tlReach([h],8,(x,c)=>{if(!t&&c>5&&__sn.snCanBuild('post',x).ok)t=x;});RTS.sel=[];CSEL={tile:t};campUI();await new Promise(r=>setTimeout(r,100));
   const bt=document.getElementById('snBuild_post');const had=!!bt&&!bt.classList.contains('dis');bt&&bt.click();await new Promise(r=>setTimeout(r,100));const card=document.querySelector('[data-post]');return {had,card:!!card,posts:CG.sn.posts.length,raise:!!document.getElementById('snRaise')};});
 ok(r7.had&&r7.card&&r7.posts===1&&r7.raise,'clicking open ground offers the build buttons; a built post opens its own card with a guard to raise');
 // phone: tap ground, build by touch
 const mctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const m=await setup(mctx);
 const tgt=await m.evaluate(async()=>{fresh();CG.layer='supply';campUI();const T=__tl.TL,h=T.town[HOME];let t=null;__tl.tlReach([h],8,(x,c)=>{if(!t&&c>5&&__sn.snCanBuild('post',x).ok)t=x;});const q=__tl.tlXY(t);CC.x=q.x-VW/2/CC.z;CC.y=q.y-VH*.35/CC.z;MP&&MP.ver++;await new Promise(r=>setTimeout(r,300));const s=c2s(q.x,q.y);return {t,x:s.x,y:s.y};});
 await m.touchscreen.tap(tgt.x,tgt.y);await m.waitForTimeout(400);
 const hasBtn=await m.evaluate(()=>{const b=document.getElementById('snBuild_post');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,dis:b.classList.contains('dis'),vis:r.bottom<=innerHeight&&r.top>=0};});
 ok(hasBtn&&!hasBtn.dis,'on a phone a tap on open ground opens the tile card with the build buttons '+JSON.stringify(hasBtn));
 if(!hasBtn.vis)await m.evaluate(()=>document.getElementById('snBuild_post').scrollIntoView({block:'center'}));const hb=await m.evaluate(()=>{const r=document.getElementById('snBuild_post').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
 await m.touchscreen.tap(hb.x,hb.y);await m.waitForTimeout(300);const built=await m.evaluate(()=>CG.sn.posts.length);ok(built===1,'and a post is built by touch');
 await m.screenshot({path:'/tmp/t268_phone_build.png'});
 ok(errors.length===0,'no page errors '+errors.slice(0,3).join(' | '));
 console.log(JSON.stringify({ok:true,log},null,1));}catch(e){console.log(JSON.stringify({ok:false,error:e.message,log},null,1));process.exitCode=1;}finally{if(b)await b.close();server.close();}})();
