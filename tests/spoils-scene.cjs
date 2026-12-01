// t272: spoils scenes. Loot coming home (spoils convoys, raid spoils, battle gear, driven herds, recovered loot) plays in
// the unified town: carts/porters/herds come in through the gate, the tally counts up to the goods, the scene ends.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];try{b=await chromium.launch(browserOptions());const errors=[];
 const ok=(v,m)=>{if(!v)throw Error(m);log.push(m);};
 const setup=async(ctx)=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
   await p.evaluate(()=>{coachSave({off:1,seen:{}});setLang('en');window.fresh=()=>{B=null;showCamp();__sw.cstart();if(CG.evQ)CG.evQ.length=0;campRefresh();LOGI.on=true;LOGI.force=false;LOGI.scenes.length=0;};
     // world point -> screen point in the town view
     window.onScr=(a)=>{const x=CVIL._ox+a.x*CVIL._sc,y=CVIL._oy+a.y*CVIL._sc,aw=mobNarrow()?VW:VW-360;return x>0&&x<aw&&y>0&&y<VH;};
     window.ff=(sec)=>{for(let i=0;i<sec*20&&__spx.SPX.cur;i++)__spx.spxTick(.05);return !__spx.SPX.cur;};});return p;};
 const play=async(p,start)=>{await p.evaluate(start);await p.evaluate(()=>{LOGI.force=true;campUI();});
   await p.waitForFunction(()=>__spx.SPX.cur&&__spx.SPX.cur.t>2.5,null,{timeout:20000});
   return p.evaluate(()=>{const X=__spx.SPX.cur;const vis=X.A.filter(a=>(a.x||a.y)&&onScr(a)).length;const r={home:HOME,mode:MODE,id:X.id,town:CVIL.id,vis,draws:__spx.SPX.draws||0,target:{...X.target},bar:!!document.getElementById('logiBar'),dt:X.t};
     r.ended=ff(40);r.tally={...X.tally};r.back=MODE;r.full=Object.keys(X.target).every(k=>X.tally[k]>=X.target[k]);return r;});};
 for(const [vw,vh,tag] of [[1440,900,'desktop'],[390,844,'phone']]){
  const ctx=await b.newContext(tag==='phone'?{viewport:{width:vw,height:vh},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:vw,height:vh}});const p=await setup(ctx);
  // 1. a spoils convoy reaching home
  const r1=await play(p,()=>{fresh();const sh=shipNew('loot',Object.keys(CG.T).find(x=>x!==HOME),HOME,{grain:300,silver:80,spear:20,horse:6});shipDeliver(sh,[]);});
  ok(r1.mode==='cvil'&&r1.town===r1.home&&r1.bar,`${tag}: the spoils convoy scene loads in the home town with its bar`);
  ok(r1.vis>=3&&r1.draws>10,`${tag}: carts, porters and escorts are drawn on screen (${r1.vis} visible)`);
  ok(r1.target.grain===300&&r1.target.silver===80&&r1.target.horse===6,`${tag}: the tally targets the delivered goods, horses led in as a herd`);
  ok(r1.ended&&r1.full&&r1.back==='camp',`${tag}: every load counts up to its total and the scene returns to the map`);
  if(tag==='phone'){ok(errors.length===0,'phone: no page or console errors '+errors.slice(0,3).join(' | '));await ctx.close();continue;}
  // 2. a herd driven off
  const r2=await play(p,()=>{fresh();const S=lvState();const h=S.herds.find(h=>h.own!=='qh');lvCapture(h,null);window.__hn=h.n;window.__hk=h.kind;});
  const hk=await p.evaluate(()=>[__hk,__hn]);ok(r2.target[hk[0]]===hk[1]&&r2.ended&&r2.full,'a captured herd is driven in through the gate and counted head by head');
  // 3. equipment taken in a battle at home
  const r3=await play(p,()=>{fresh();spoilsAward({spear:40,dao:20,bow:10},HOME,HOME);});
  ok(r3.target.spear>0&&r3.ended&&r3.full,'battle gear taken at home is carried into the armoury');
  // 4. loot recovered by an interception
  const q4=await p.evaluate(()=>{fresh();const b=rtSpawn('xia',frXiaSources()[0],60,[],0,{kind:'town',id:HOME,t:TL.town[HOME]});const a=CG.armies.find(a=>armyUnits(a).length);b.loot={grain:120,silver:40};b.st='back';const at=tlArmyTile(a);b.trail=[at];b.t=at;let w=false;for(let i=0;i<6&&!w;i++)w=rtIntercept(b,[]);return {w,q:LOGI.scenes.map(s=>s.kind)};});
  ok(q4.w&&q4.q.includes('spx'),'an interception that takes the loot back queues a recovery scene');
  const r4=await play(p,()=>{});ok(r4.target.grain===120&&r4.ended&&r4.full,'the recovered loot plays and counts up');
  // 5. a captured town emptied out through its gate
  const r5=await play(p,()=>{fresh();const id=Object.keys(CG.T).find(id=>CG.T[id].own!=='qh'&&CG.T[id].stock&&Object.values(CG.T[id].stock).some(v=>v>10));CG.T[id].own='qh';lootStock(id,.5,id);});
  ok(r5.town!==r5.home&&r5.ended&&r5.full,'a captured town is loaded onto carts that roll out');
  // 6. skip works, and the map raid carries loot on pack horses (no emoji sliding)
  const r6=await p.evaluate(async()=>{fresh();const sh=shipNew('raid',Object.keys(CG.T).find(x=>x!==HOME),HOME,{grain:50});shipDeliver(sh,[]);LOGI.force=true;campUI();await new Promise(r=>setTimeout(r,800));const on=!!__spx.SPX.cur;document.getElementById('spxSkip')?.click();await new Promise(r=>setTimeout(r,300));
    const src=frDrawBand.toString();return {on,off:!__spx.SPX.cur&&MODE==='camp',band:!/fillText\(ic/.test(src)&&/frLootTrain/.test(src)};});
  ok(r6.on&&r6.off,'Skip ends a spoils scene');ok(r6.band,'the map raid draws its loot as bundles on led horses instead of sliding emoji');
  ok(errors.length===0,'no page or console errors '+errors.slice(0,3).join(' | '));await ctx.close();}
 console.log(JSON.stringify({ok:true,log},null,1));}catch(e){console.log(JSON.stringify({ok:false,error:e.message,log},null,1));process.exitCode=1;}finally{if(b)await b.close();server.close();}})();
