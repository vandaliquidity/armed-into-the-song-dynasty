const assert=require('node:assert/strict'),{chromium}=require('playwright'),{startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;try{
 b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:1000}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(process.argv[2]||url,{waitUntil:'load'});
 await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();CG.evQ=[];CG.vw.autoCare=false;showCVil(HOME);});
 await p.waitForFunction(()=>WH_ART.ok&&!VEIL.on,null,{timeout:90000});
 const checks=await p.evaluate(()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);},s=CG.T[HOME];
  for(const [lv,k,amount,floor] of [[0,'timber',100,0],[1,'timber',100,0],[2,'timber',1850,1],[3,'timber',3650,2],[1,'grain',900,0]]){
   for(const raw of RAW)s.st[raw]=0;s.st[k]=amount;s.bld.store=lv;s.bld.granary=k==='grain'?1:0;TOWN.scene=null;const sc=townScene();CVIL.id=HOME;
   sc.jobs=[];sc.porters.forEach(p=>{p._busy=false;p._herding=false;});
   const ledger=JSON.stringify([s.st,s.eq,s.pop,CG.U,CG.armies,CAMP.res.silver,CG.turn,CG.month]);let received=0;
   const j=townJob(sc,{kind:'harvest',k,n:50,from:{x:sc.gate.x,y:sc.gate.y-80},to:logvSpot(k),done:()=>received++});
   if(!j?.storageTarget)throw Error('No pallet target: '+lv+' '+k);const t=j.storageTarget,pal=t.G.pal[t.i],slot=whSlotXY(pal.px,pal.py,t.slot);
   ok(t.f===floor&&j.to.x===pal.sx&&j.to.y===pal.sy&&j.storageDrop.x===slot.x&&j.storageDrop.y===slot.y,'Lv '+lv+' '+k+' carrier targets its actual pallet and stack slot on floor '+floor+'.');
   let previous=null,maxMove=0,handled=false,exited=false;
   for(let i=0;i<8000&&j.state!=='done';i++){
    townJobStep(j,.05);if(previous)maxMove=Math.max(maxMove,Math.hypot(j.x-previous.x,j.y-previous.y));previous={x:j.x,y:j.y};
    if(j.state==='unload'){
     handled=true;if(Math.hypot(j.x-pal.sx,j.y-pal.sy)>.01)throw Error('Unload at front instead of pile');
     sc.storageDraws=new Map();let outside=0;whActorAdd(()=>outside++,sc,j,()=>{});const pass=t.f?j.storageTo.k+':'+t.f:j.storageTo.k;
     if(outside||!sc.storageDraws.get(pass)?.length)throw Error('Carrier hidden or on wrong floor');
     const spr=j.worker?.spr||'porter',hand=songCarryAnchor(spr,j.x,j.y,j.face),pose=songHandoffPose(j.x,j.y,j.face,1,hand,j.storageDrop);
     if(Math.hypot(pose.cargo.x-slot.x,pose.cargo.y-slot.y)>.01)throw Error('Goods miss pallet slot');
    }
    if(j.state==='storageExit')exited=true;
   }
   ok(handled&&exited&&j.state==='done'&&received===1&&!j.worker._busy&&maxMove<7,'The same carrier walks to the pile, places goods once and exits without teleporting (Lv '+lv+' '+k+').');
   ok(ledger===JSON.stringify([s.st,s.eq,s.pop,CG.U,CG.armies,CAMP.res.silver,CG.turn,CG.month]),'Pallet choreography preserves campaign inventory, population, armies and time.');
   sc.jobs=[];sc.porters.forEach(p=>p._busy=false);let picked=0;const o=townJob(sc,{kind:'input',k,n:20,from:logvSpot(k),to:{x:sc.gate.x,y:sc.gate.y-80},done:()=>picked++});
   let lifted=false;for(let i=0;i<10000&&o.state!=='done';i++){townJobStep(o,.05);if(o.state==='pickup'){lifted=true;if(Math.hypot(o.x-o.storageSource.feet.x,o.y-o.storageSource.feet.y)>.01)throw Error('Pickup away from pile');}}
   ok(lifted&&picked===1&&o.state==='done'&&!o.worker._busy,'Outgoing '+k+' is collected at its stored stack, including upper-floor stairs.');
  }
  for(const raw of RAW)s.st[raw]=0;s.bld.store=1;s.bld.granary=0;
  const stocked=WH_ORDER.filter(k=>!WH_EXCL.has(k)&&k!=='herbs').slice(0,8);for(const k of stocked)s.st[k]=1800;s.st.herbs=50;TOWN.scene=null;const sc=townScene();sc.jobs=[];sc.porters.forEach(p=>{p._busy=false;p._herding=false;});
  const j=townJob(sc,{kind:'output',k:'herbs',n:20,from:sc.gate,to:logvSpot('herbs')});townJobStep(j,.1);ok(j.storageWait&&j.state==='queued'&&!j.worker,'A visually full warehouse keeps an unshelved delivery queued rather than dumping it at the entrance.');
  const T=whTown(HOME,j.storageTo.k);s.st[stocked[0]]=0;whTake(T,stocked[0],36);townJobStep(j,.1);ok(!j.storageWait&&j.storageTarget,'A queued delivery acquires a real pallet when space becomes free.');
  return out;
 });
 await p.evaluate(()=>{VWX.queue=[];VWX.bar?.o.remove();VWX.bar=null;VWX.cam=null;const s=CG.T[HOME];s.bld.granary=1;s.st.grain=900;TOWN.scene=null;showCVil(HOME);const sc=townScene(),r=sc.byKey['dev:granary'];CVIL.fx=r.x;CVIL.fy=r.y-30;CVIL.z=4;cvil8Frame(0);sc.jobs=[];sc.porters.forEach(p=>{p._busy=false;p._herding=false;});const j=townJob(sc,{kind:'output',k:'grain',n:50,from:sc.gate,to:logvSpot('grain')});for(let i=0;i<8000&&j.state!=='unload';i++)townJobStep(j,.05);j.wait=.01;cvil8Frame(0);});
 await p.waitForFunction(()=>!VEIL.on&&VEIL.el.style.display==='none',null,{timeout:90000});await p.screenshot({path:'test-results/pallet-delivery-desktop.png'});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors},null,2));
 }finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
