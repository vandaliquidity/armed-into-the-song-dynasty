const {chromium}=require('playwright'),{startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch(browserOptions());const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(process.argv[2]||url,{waitUntil:'load'});
 await page.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();CG.supplyAuto=false;const q={type:'atk',terr:'majia',army:journeyLeader().id};CG.queue=[q];CG.phase=3;beginSkirm(q);});
 await page.locator('#fmStart').click();
 const checks=await page.evaluate(()=>{
  const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};B.paused=true;
  // Isolate movement from terrain and incoming damage, using a clear drill ground.
  B.solid.fill(0);B.structs=[];B.siegeDistrict=null;B.flowGen++;B.flowCache={};for(const u of B.units){u.dead=true;u.deadT=99;}
  const men=Array.from({length:18},(_,i)=>mkUnit('spear',0,900+(i%6)*25,1700+Math.floor(i/6)*25)),target=mkUnit('xfoot',1,960,1460,{hp:100000,maxhp:100000});
  computeSlots();cmdMove(men,960,600);const rally=new Map(men.map(u=>[u.id,{...u.fmRally}])),ledger=JSON.stringify([CG.U,CG.T,CAMP.res,CG.turn,CG.month]);
  let hits=0,engaged=false,maxStep=0;const angles=new Set(),old=meleeHit;meleeHit=function(u,t){if(men.includes(u)&&t===target)hits++;return old.apply(this,arguments);};
  const step=()=>{B.t+=.05;B.flowBudget=3;computeSlots();rebuildHash();for(const u of men){const x=u.x,y=u.y;u.cd-=.05;updTroop(u,.05);maxStep=Math.max(maxStep,Math.hypot(u.x-x,u.y-y));if(u.fmPhase==='engage'){engaged=true;if(inReach(u,target))angles.add(Math.floor((Math.atan2(u.y-target.y,u.x-target.x)+Math.PI)*4/Math.PI));}}separate();};
  try{for(let i=0;i<240;i++)step();}finally{meleeHit=old;}
  ok(engaged&&hits>10,'An ordered spear company advances from its starting ranks and actually attacks enemies on its route.');
  ok(angles.size>=3,'Soldiers approach occupied melee positions from several sides instead of stacking on one point.');
  target.dead=true;for(let i=0;i<900;i++)step();
  const distances=men.map(u=>Math.hypot(u.x-rally.get(u.id).x,u.y-rally.get(u.id).y));
  ok(Math.max(...distances)<30&&men.every(u=>!u.ord&&u.fmPhase==='formed'),'After combat the same soldiers continue a long march and reform at the commanded destination.');
  ok(maxStep<8,'Marching and reforming use continuous movement, without snapping soldiers into rank.');
  const victim=mkUnit('xfoot',1,960,470,{hp:100000,maxhp:100000});cmdAttack(men,victim,'melee');victim.dead=true;for(let i=0;i<360;i++)step();
  ok(men.every(u=>Math.hypot(u.x-rally.get(u.id).x,u.y-rally.get(u.id).y)<30),'An explicit attack order also returns survivors to their assigned formation when the target is gone.');
  const part=men.slice(0,3);cmdMove(part,1160,800);for(let i=0;i<280;i++)step();
  ok(part.every(u=>u.ord?.type==='hold'&&Math.hypot(u.x-u.fmRally.x,u.y-u.fmRally.y)<25),'A partial-company order remains at its new destination instead of snapping back to the old company anchor.');
  issueOrder('charge',960,350,-Math.PI/2,['spear']);for(let i=0;i<400;i++)step();
  ok(men.reduce((n,u)=>n+u.y,0)/men.length<450,'The group advance command also marches the formation forward.');
  cmdMove(men,1250,700);for(let i=0;i<60;i++)step();cmdMove(men,700,850);for(let i=0;i<700;i++)step();
  ok(men.every(u=>!u.ord&&Math.hypot(u.x-u.fmRally.x,u.y-u.fmRally.y)<30),'A replacement move order discards the previous route and reforms at the new destination.');
  ok(ledger===JSON.stringify([CG.U,CG.T,CAMP.res,CG.turn,CG.month]),'Tactical marching changes no campaign soldiers, resources or turns.');return out;
 });
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,2));
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
