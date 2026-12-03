const {chromium}=require('playwright'),{startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch(browserOptions());const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(process.argv[2]||url,{waitUntil:'load'});await page.waitForFunction(()=>SONG_BUILDINGS.meta&&sprReady);
 await page.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;__sw.cstart();CG.evQ=[];CG.vw.autoCare=false;setLang('en');const s=CG.T[HOME];s.pop=3600;s.prosp=70;for(const k in s.bld)s.bld[k]=1;for(const k of STORE_KEYS)s.bld[k]=2;for(const k in DY_BUSINESSES)s.businesses[k]={level:1};for(const k of RAW)s.st[k]=2000;CAMP.res.silver=50000;showCVil(HOME);});
 await page.waitForFunction(()=>!VEIL.on&&townScene().present.every(r=>!songBuildingSpec(r)||songBuildingReady(songBuildingKey(r))),null,{timeout:90000});
 const checks=await page.evaluate(()=>{
  const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);},sc=townScene(),s=CG.T[HOME],stages=new Map(),positions=new Map(),haulers=new Set(),visible=new Set(),required=['dev:smithy','biz:brewery','biz:pottery','dev:lumber'];
  const baseline=JSON.stringify([s.st,s.eq,s.pop,CG.U,CG.armies,CAMP.res.silver,CG.turn,CG.month]);
  for(let i=0;i<1800;i++){CVIL.hot=[];townEconomy(()=>{},ctx,sc,s,i*.1,.1);townLife(()=>{},ctx,sc,s,i*.1,.1);
   for(const j of sc.jobs)if(j.selfHaul&&j.worker)haulers.add(j.facility);
   for(const p of sc.people){if(!p._work)continue;const k=p._work.r.k;if(!stages.has(k)){stages.set(k,new Set());positions.set(k,new Set());}stages.get(k).add(p._activity?.stage);positions.get(k).add(Math.round(p.x/8)+','+Math.round(p.y/8));
    if(required.includes(k)&&!visible.has(k)&&!p._busy&&p._activity?.stage==='work'){
     const render=worker=>{const c=mkCanvas(420,420),g=c.getContext('2d');g.translate(210-p._work.r.x,300-p._work.r.y);const layers=[],add=(y,fn)=>layers.push({y,fn}),prior=CVIL._sc;CVIL._sc=.35;songBuildingLayers(add,g,p._work.r,s,0);if(worker)townResidentLife(add,g,sc,p,i*.1,0);layers.sort((a,b)=>a.y-b.y).forEach(l=>l.fn());CVIL._sc=prior;return g.getImageData(0,0,420,420).data;};
     const a=render(false),b=render(true);let pixels=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>20)pixels++;if(pixels<15)throw Error('Working resident hidden by building: '+k+' ('+pixels+' pixels)');visible.add(k);
    }
   }
  }
  ok([...sc.production.values()].every(c=>stages.get(c.plan.r.k)?.has('work')),'Every supplied workshop and business reaches actual work in a fully developed town.');
  ok(['hall','yard','dev:tower','dev:market','dev:lumber','dev:mine','dev:quarry','dev:saltw','stable','hospital'].every(k=>stages.get(k)?.has('work')&&positions.get(k).size>5),'Civic buildings, resource improvements, stables and hospital have named staff who move and perform duties.');
  ok(haulers.size>=12,'Artisans in many facilities physically collect their own inputs or carry finished goods, without waiting for the dedicated porters.');
  ok(visible.size===required.length,'Smithy, brewery, pottery and lumber workers remain visible through active cutaway roofs at overview scale.');
  ok(songBuildingKey(sc.byKey['dev:lumber'])==='lumber','The lumber camp uses its own building model and work stations.');
  ok([...stages.values()].some(a=>a.has('inspect'))&&[...stages.values()].some(a=>a.has('sit')),'Staff inspect tools and racks or sit while awaiting material, without inventing production.');
  ok(baseline===JSON.stringify([s.st,s.eq,s.pop,CG.U,CG.armies,CAMP.res.silver,CG.turn,CG.month]),'Watching building activity grants no stock, money, soldiers or campaign time.');
  return out;
 });
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,2));
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
