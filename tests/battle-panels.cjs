// t279: tactical battle HUD is a slim top strip plus expandable panels.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];try{b=await chromium.launch(browserOptions());const errors=[];
 const ok=(v,m)=>{if(!v)throw Error(m+(v&&v.detail?': '+JSON.stringify(v.detail):''));log.push(m);};
 const setup=async(vp)=>{const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));
  await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady&&typeof __bp==='object',null,{timeout:90000});
  await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');try{localStorage.removeItem('sw-bp-v1');}catch(e){}
   window.fx=()=>{B=null;showCamp();__sw.cstart();CG.supplyAuto=false;const q={type:'atk',terr:'majia',army:journeyLeader().id};CG.queue=[q];CG.phase=3;saveGame();beginSkirm(q);setSel([]);return q;};
  });return {ctx,p};};

 // ---------- desktop 1440x900
 const desk=await setup({width:1440,height:900});const p=desk.p;
 await p.evaluate(()=>fx());
 await p.evaluate(()=>{for(let i=0;i<6;i++){try{if(typeof renderBattle==='function')renderBattle();}catch(e){}}__bp.sync(true);});
 const d0=await p.evaluate(()=>{
  const strip=document.getElementById('bpStrip'),form=document.getElementById('bp-form');
  const hidden=['tacticalUI','battleObjectiveCard','companionSkills'].map(id=>{const el=document.getElementById(id);if(!el)return {id,missing:1,hidden:true};const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return {id,hidden:el.hidden||cs.display==='none'||r.width<2,w:r.width,h:r.height};});
  return {mode:MODE,dep:!!B.tactics?.deploying,strip:!!strip&&getComputedStyle(strip).display!=='none'&&strip.getBoundingClientRect().height>20&&strip.getBoundingClientRect().height<=80,
   title:(document.getElementById('bpTitle')||{}).textContent||'',stats:(document.getElementById('bpStats')||{}).textContent||'',
   formOn:form&&form.classList.contains('on'),formTab:document.getElementById('bpTab-form')?.getAttribute('aria-expanded'),
   othersOn:['squad','troops','orders','log','intel','supplies'].filter(id=>document.getElementById('bp-'+id)?.classList.contains('on')),
   go:!!document.getElementById('bpGo')&&!document.getElementById('bpGo').hidden,fm:!!document.getElementById('fmDeploy')&&document.getElementById('fmDeploy').closest('#bp-form'),
   start:!!document.getElementById('fmStart'),hidden,overlap:__bp.overlaps(),rects:__bp.rects().filter(r=>!r.hidden)};
 });
 ok(d0.mode==='battle'&&d0.dep&&d0.strip,'desktop deploy shows a slim top strip');
 ok(/Song/i.test(d0.stats)&&/\d/.test(d0.stats),'the strip shows strength numbers: '+d0.stats);
 ok(d0.formOn&&d0.go&&d0.fm&&d0.start,'the formation picker is open during deploy and Start remains available');
 ok(!d0.othersOn.length,'other panels stay collapsed by default during deploy: '+d0.othersOn.join());
 ok(d0.hidden.every(h=>h.hidden),'the old tactical card, objective card and companion card are hidden');
 ok(!d0.overlap.length,'no overlapping HUD elements on desktop deploy '+JSON.stringify(d0.overlap));

 await p.click('#bpTab-intel');
 const d1=await p.evaluate(()=>({intel:document.getElementById('bp-intel')?.classList.contains('on'),form:document.getElementById('bp-form')?.classList.contains('on'),overlap:__bp.overlaps(),store:JSON.parse(localStorage.getItem('sw-bp-v1')||'{}')}));
 ok(d1.intel&&d1.form,'desktop can keep the deploy panel open while opening intel');
 ok(!d1.overlap.length,'open desktop panels do not overlap '+JSON.stringify(d1.overlap));
 ok(d1.store.intel===true,'opening intel is remembered in localStorage');

 await p.click('#fmStart');
 const d2=await p.evaluate(()=>{for(let i=0;i<4;i++){try{if(typeof renderBattle==='function')renderBattle();}catch(e){}}__bp.sync(true);
  return {dep:!!B.tactics?.deploying,formOn:document.getElementById('bp-form')?.classList.contains('on'),formTabHidden:!!document.getElementById('bpTab-form')?.hidden,
   go:!!document.getElementById('bpGo')&&!document.getElementById('bpGo').hidden,intel:document.getElementById('bp-intel')?.classList.contains('on'),
   overlap:__bp.overlaps(),fm:!!document.getElementById('fmDeploy')};});
 ok(!d2.dep&&!d2.formOn&&!d2.go&&!d2.fm,'starting the battle collapses the formation picker');
 ok(d2.intel,'the remembered intel panel stays open after the battle starts');
 ok(!d2.overlap.length,'no overlapping HUD elements once the battle is running '+JSON.stringify(d2.overlap));

 await p.evaluate(()=>{B.msgQ.length=0;say('列阵迎敌！','Hold formation. Advance!',3);__bp.sync(true);for(let i=0;i<8;i++)drawHUD();});
 const toast=await p.evaluate(()=>{const el=document.getElementById('bpToast'),st=document.getElementById('bpStrip');const cs=getComputedStyle(el);return {on:el.classList.contains('on'),text:el.textContent,op:+cs.opacity,y:el.getBoundingClientRect().y,stripH:st.getBoundingClientRect().bottom};});
 ok(toast.on&&/Hold formation/i.test(toast.text)&&toast.op>0.2,'announcements appear as a brief toast: '+toast.text);
 ok(toast.y+1>=toast.stripH,'the toast sits below the strip');

 // persist across a new battle on the same page
 await p.evaluate(()=>{fx();__bp.sync(true);});
 const d3=await p.evaluate(()=>({intel:document.getElementById('bp-intel')?.classList.contains('on'),form:document.getElementById('bp-form')?.classList.contains('on'),dep:!!B.tactics?.deploying}));
 ok(d3.dep&&d3.form&&d3.intel,'a later battle restores the remembered intel panel and re-opens the formation picker');
 await desk.ctx.close();

 // ---------- phone 390x844
 const phone=await setup({width:390,height:844});const m=phone.p;
 await m.evaluate(()=>fx());
 await m.evaluate(()=>{__bp.sync(true);});
 const p0=await m.evaluate(()=>{
  const strip=document.getElementById('bpStrip'),sr=strip.getBoundingClientRect();
  return {phone:document.body.classList.contains('bp-phone'),dep:!!B.tactics?.deploying,strip:sr.width>=380&&sr.y<=1,stripH:sr.height,
   formOn:document.getElementById('bp-form')?.classList.contains('on'),
   others:['squad','troops','orders','log','intel','supplies'].filter(id=>document.getElementById('bp-'+id)?.classList.contains('on')),
   go:!!document.getElementById('bpGo')&&!document.getElementById('bpGo').hidden,
   hidden:['tacticalUI','battleObjectiveCard'].every(id=>{const el=document.getElementById(id);if(!el)return true;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return el.hidden||cs.display==='none'||r.width<2;}),
   overlap:__bp.overlaps(),VW,VH};
 });
 ok(p0.phone&&p0.dep&&p0.strip&&p0.stripH<=80,'phone deploy uses the slim strip (height '+p0.stripH+')');
 ok(p0.formOn&&p0.go&&!p0.others.length,'phone auto-opens only the formation picker during deploy');
 ok(p0.hidden&&!p0.overlap.length,'phone deploy hides the old cards and has no overlaps '+JSON.stringify(p0.overlap));

 await m.click('#bpTab-squad');
 const p1=await m.evaluate(()=>({squad:document.getElementById('bp-squad')?.classList.contains('on'),form:document.getElementById('bp-form')?.classList.contains('on'),open:__bp.ids.filter(id=>__bp.open[id]),overlap:__bp.overlaps(),go:!!document.getElementById('bpGo')&&!document.getElementById('bpGo').hidden}));
 ok(p1.squad&&!p1.form&&p1.open.join()==='squad','phone keeps only one panel open at a time');
 ok(p1.go&&!p1.overlap.length,'the Start button stays on the strip while another panel is open');

 await m.click('#bpGo');
 const p2=await m.evaluate(()=>{__bp.sync(true);return {dep:!!B.tactics?.deploying,formOn:document.getElementById('bp-form')?.classList.contains('on'),overlap:__bp.overlaps()};});
 ok(!p2.dep&&!p2.formOn,'the strip Start button begins the battle and collapses the picker');
 ok(!p2.overlap.length,'no overlapping HUD elements on the phone once the battle is running '+JSON.stringify(p2.overlap));
 await phone.ctx.close();

 ok(!errors.length,'no page errors '+(errors.join('\n').slice(0,600)));
 console.log(JSON.stringify({ok:true,log},null,1));
}catch(e){console.error(e.message);console.log(JSON.stringify({ok:false,log,err:e.message},null,1));process.exitCode=1;}finally{await b?.close();server.close();}})();
