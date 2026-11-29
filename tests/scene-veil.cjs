const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.85 (t283) entering a village never shows old/fallback art that is then swapped: the scene stays behind a veil until every
// asset it asked for has loaded and decoded, then fades in once. Cold cache + throttled network at 1440x900.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const ctx=await b.newContext({viewport:{width:1440,height:900}});const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.stack));
 const c=await ctx.newCDPSession(p);await c.send('Network.enable');await c.send('Network.setCacheDisabled',{cacheDisabled:true});
 await c.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:4*1024*1024,uploadThroughput:1024*1024});
 await p.goto(url,{waitUntil:'load'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady&&MODE==='title',null,{timeout:120000});
 const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};
 // straight from the title (no warm-up time), the slowest case
 const a=await p.evaluate(async()=>{coachSave({off:1,seen:{}});setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;const V=__veil.VEIL;V.miss.length=0;showCVil(HOME);
  const el=document.getElementById('sceneVeil');const covered=V.on&&getComputedStyle(el).opacity==='1'&&getComputedStyle(el).display!=='none';
  while(!V.log.length)await new Promise(r=>setTimeout(r,20));const L=V.log[0],pendingAtReveal=ASSETS.pending.size;await new Promise(r=>setTimeout(r,3000));
  return {covered,L,pendingAtReveal,miss:V.miss.slice(),late:ASSETS.log.filter(l=>l[2]>L.at),wh:__wh.WH_ART.ok};});
 ok(a.covered,'The veil covers the village from its very first frame');
 ok(!a.L.capped&&a.pendingAtReveal===0,'It lifts only once every asset the scene asked for has loaded and decoded ('+a.L.ms+' ms, '+a.L.assets+' assets)');
 ok(!a.miss.length,'No building fallback or md-tier sprite is drawn on screen before its final art '+JSON.stringify(a.miss.slice(0,5)));
 ok(!a.late.length,'No art arrives after the scene is shown (nothing swaps) '+JSON.stringify(a.late.slice(0,5)));
 ok(a.wh,'The warehouse kit is in place when the scene appears');
 // map -> town again (warm): a short veil, still no swaps
 const r=await p.evaluate(async()=>{const V=__veil.VEIL;showCamp();await new Promise(r=>setTimeout(r,800));V.miss.length=0;const n=V.log.length;showCVil(HOME);while(V.log.length===n)await new Promise(r=>setTimeout(r,20));const L=V.log[n];await new Promise(r=>setTimeout(r,1500));return {L,miss:V.miss.slice(),late:ASSETS.log.filter(l=>l[2]>L.at&&/\/(md|hi|lo|song)\/.*(bld_|people|animals|vu_|wh_kit|vunified)/.test(l[0]))};});
 ok(r.L.ms<600&&!r.miss.length&&!r.late.length,'Coming back from the map: short veil ('+r.L.ms+' ms) and no swaps');
 // a truly missing asset: the fallback is shown from the start and never replaced
 const f=await b.newContext({viewport:{width:1440,height:900}});const q=await f.newPage();await q.route('**/wh_kit.webp*',rt=>rt.abort());await q.goto(url,{waitUntil:'load'});
 await q.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady&&MODE==='title',null,{timeout:120000});
 const m=await q.evaluate(async()=>{coachSave({off:1,seen:{}});__sw.cstart();if(CG.evQ)CG.evQ.length=0;showCVil(HOME);const V=__veil.VEIL;while(!V.log.length)await new Promise(r=>setTimeout(r,20));await new Promise(r=>setTimeout(r,1000));return {failed:__wh.WH_ART.failed,ok:__wh.WH_ART.ok,miss:V.miss.filter(x=>x[0]==='warehouse').length};});
 ok(m.failed&&!m.ok&&!m.miss,'A kit that fails to load settles the veil too: the hand-drawn warehouse shows from the start, with nothing swapped in later');
 await f.close();
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks:out},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
