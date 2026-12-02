// t276: Qinghe crossbows outrange other infantry, volley from behind the spears,
// hit hard (especially armour and cavalry), and are frail if caught in melee.
const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;const log=[];
 try{b=await chromium.launch(browserOptions());const errors=[];
  const ok=(v,m)=>{if(!v)throw Error(m);log.push(m);};
  const ctx=await b.newContext({viewport:{width:1440,height:900}});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack||String(e)));
  await p.goto(process.argv[2]||url,{waitUntil:'networkidle'});
  await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
  await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');
    window.fx=()=>{B=null;showCamp();__sw.cstart();CG.supplyAuto=false;const q={type:'atk',terr:'majia',army:journeyLeader().id};CG.queue=[q];CG.phase=3;saveGame();beginSkirm(q);setSel([]);};
    window.wipeTroops=()=>{for(const u of B.units.slice()){if(u.team===0&&u.kind==='troop'){u.dead=true;u.deadT=99;}if(u.team===1){u.dead=true;u.deadT=99;}}};
    window.go=()=>{if(window.__fm&&__fm.D){__fm.preset('wall');__fm.start();}else if(B.tactics&&B.tactics.deploying)tacticalResume();};
  });

  const stats=await p.evaluate(()=>{
    const inf=['archer','xarch','xraid','fire','militia','spear','shield'].filter(k=>UNITS[k]&&UNITS[k].range);
    return {x:UNITS.xbow.range,gun:UNITS.gun.range,archer:UNITS.archer.range,xarch:UNITS.xarch.range,xraid:UNITS.xraid.range,fire:UNITS.fire.range,
      dmg:UNITS.xbow.dmg,cd:UNITS.xbow.cd,pierce:UNITS.xbow.pierce,
      longer:inf.every(k=>UNITS.xbow.range>UNITS[k].range+40)};
  });
  ok(stats.x===300&&stats.longer,'Qinghe crossbows have clearly the longest range among infantry: '+JSON.stringify(stats));
  ok(stats.pierce>=.75&&stats.dmg>=20,'divine-arm bolts hit hard and pierce armour: dmg '+stats.dmg+' pierce '+stats.pierce);

  const limits=await p.evaluate(()=>{
    const results=[];
    for(const [formation,distance,expected] of [[false,300,true],[false,301,false],[true,350,true],[true,351,false]]){
      fx();wipeTroops();go();B.paused=true;
      const base=B.frontier.extraction,u=mkUnit('xbow',0,base.x,base.y),e=mkUnit('xfoot',1,base.x,base.y-distance);
      e.x=u.x;e.y=u.y-distance;u.ord={type:'hold',x:u.x,y:u.y};u.cd=0;u.retgt=0;B.form.xbow=formation;B.volleyFire=true;B.volleyWave=null;rebuildHash();
      let shots=0;const old=rangedAttack;rangedAttack=function(src){if(src===u)shots++;return old.apply(this,arguments);};
      try{updTroop(u,.01);}finally{rangedAttack=old;}
      results.push({formation,distance,range:xbowRange(u),fired:shots>0,expected});
    }
    return results;
  });
  ok(limits.every(r=>r.range===(r.formation?350:300)&&r.fired===r.expected),'Crossbows fire at 300 normally and 350 in formation, but not one unit beyond: '+JSON.stringify(limits));
  const ordered=await p.evaluate(()=>{fx();wipeTroops();go();const base=B.frontier.extraction,u=mkUnit('xbow',0,base.x,base.y),e=mkUnit('xfoot',1,base.x,base.y-325,{hp:10000,maxhp:10000});e.x=u.x;e.y=u.y-325;B.form.xbow=true;B.win=()=>false;B.lose=()=>null;u.cd=0;cmdAttack([u],e,'melee');let shots=0;const old=rangedAttack;rangedAttack=function(src){if(src===u)shots++;return old.apply(this,arguments);};try{for(let i=0;i<30&&!B.over;i++)updateBattle(.05);}finally{rangedAttack=old;}return shots;});
  ok(ordered>0,'A directly ordered crossbow target activates formation volleys instead of leaving the company waiting.');

  const hold=await p.evaluate(()=>{
    fx();wipeTroops();
    const base=B.frontier.extraction;
    for(let i=0;i<24;i++)mkUnit('spear',0,base.x+(i%12-6)*20,base.y+((i/12)|0)*18);
    for(let i=0;i<24;i++)mkUnit('xbow',0,base.x+(i%12-6)*20,base.y+70+((i/12)|0)*18);
    for(let i=0;i<20;i++){const u=mkUnit('xfoot',1,base.x+(i%10-5)*22,base.y-360,{aggro:800});u.goal={x:base.x,y:base.y-20};}
    for(let i=0;i<8;i++){const u=mkUnit('xiron',1,base.x+(i-4)*28,base.y-430,{aggro:900});u.goal={x:base.x,y:base.y-20};}
    rebuildHash();go();
    const open=Math.min(...groupUnits('xbow').flatMap(u=>B.units.filter(e=>e.team===1&&!e.dead).map(e=>Math.hypot(u.x-e.x,u.y-e.y))));
    let firstShotAt=null,shots=0,hits=0,ironHits=0,volleys=0,behind=true;
    const oldShoot=shoot;shoot=function(src,kind,tx,ty,o={}){if(src&&src.type==='xbow'&&src.team===0){shots++;if(firstShotAt==null){const t=src.tgt;firstShotAt=t?Math.hypot(t.x-src.x,t.y-src.y):0;}}return oldShoot.apply(this,arguments);};
    const oldD=damage;damage=function(u,amt,src,o={}){if(u&&u.team===1&&src&&src.type==='xbow'&&o&&o.kind==='arrow'){hits++;if(u.def.heavy||u.def.mounted)ironHits++;}return oldD.apply(this,arguments);};
    for(let i=0;i<800&&!B.over;i++){
      const v0=B.stats.volleys;updateBattle(.05);if(B.stats.volleys>v0)volleys++;
      if(i===200||i===400){const xb=groupUnits('xbow'),sp=groupUnits('spear');if(xb.length&&sp.length){const yx=xb.reduce((s,u)=>s+u.y,0)/xb.length,ys=sp.reduce((s,u)=>s+u.y,0)/sp.length;if(yx<ys-8)behind=false;}}
    }
    const xb=groupUnits('xbow'),sp=groupUnits('spear');
    const yx=xb.length?xb.reduce((s,u)=>s+u.y,0)/xb.length:0,ys=sp.length?sp.reduce((s,u)=>s+u.y,0)/sp.length:0;
    const ironDead=B.units.filter(u=>u.team===1&&u.dead&&u.def.heavy).length;
    const foeDead=B.units.filter(u=>u.team===1&&u.dead).length;
    shoot=oldShoot;damage=oldD;
    return {open:+open.toFixed(1),firstShotAt,shots,hits,ironHits,volleys,behind,yxBehind:+(yx-ys).toFixed(1),
      xbowLive:xb.length,xbowDead:B.units.filter(u=>u.team===0&&u.type==='xbow'&&u.dead).length,
      spearLive:sp.length,ironDead,foeDead,form:!!B.form.xbow,hitRate:shots?+(hits/shots).toFixed(3):0};
  });
  ok(hold.firstShotAt!=null&&hold.firstShotAt>260,'crossbows open fire beyond ordinary bow range: first shot at '+hold.firstShotAt+' (opening '+hold.open+')');
  ok(hold.shots>=40&&hold.volleys>=4,'they fire disciplined volleys, not a trickle: '+JSON.stringify({shots:hold.shots,volleys:hold.volleys}));
  ok(hold.hitRate>=.7,'most bolts register a hit: '+(hold.hitRate*100).toFixed(0)+'% of '+hold.shots);
  ok(hold.behind&&hold.yxBehind>20,'they hold behind the spear line (Δy '+hold.yxBehind+')');
  ok(hold.ironHits>=4||hold.ironDead>=1,'bolts tell on heavy cavalry: ironHits '+hold.ironHits+' dead '+hold.ironDead);
  ok(hold.xbowDead<=2,'the screen keeps the crossbows out of the melee: '+hold.xbowDead+' fallen');

  const march=await p.evaluate(()=>{
    fx();wipeTroops();
    const base=B.frontier.extraction;
    for(let i=0;i<16;i++)mkUnit('spear',0,base.x+(i%8-4)*20,base.y);
    for(let i=0;i<16;i++)mkUnit('xbow',0,base.x+(i%8-4)*20,base.y+60);
    for(let i=0;i<18;i++){const u=mkUnit('xfoot',1,base.x+(i%9-4)*22,base.y-420,{aggro:200});u.goal={x:u.x,y:u.y};}
    rebuildHash();go();
    let shotsBeforeArrive=0,shots=0;
    const dest=B.frontier.points[0]||{x:base.x,y:base.y-400};
    const us=B.units.filter(u=>u.team===0&&u.kind==='troop'&&!u.dead);
    cmdMove(us,dest.x,dest.y);
    const oldShoot=shoot;shoot=function(src,kind,tx,ty,o){if(src&&src.type==='xbow'&&src.team===0){shots++;const moving=us.some(u=>u.type==='xbow'&&u.ord&&u.ord.type==='move');if(moving)shotsBeforeArrive++;}return oldShoot.apply(this,arguments);};
    for(let i=0;i<500&&!B.over;i++)updateBattle(.05);
    shoot=oldShoot;
    return {shots,shotsBeforeArrive,volleys:B.stats.volleys};
  });
  ok(march.shotsBeforeArrive>=8,'crossbows volley on the advance instead of walking in silence: '+JSON.stringify(march));

  const exposed=await p.evaluate(()=>{
    fx();wipeTroops();
    const base=B.frontier.extraction;
    for(let i=0;i<12;i++)mkUnit('xbow',0,base.x+(i%6-3)*18,base.y+((i/6)|0)*18);
    for(let i=0;i<10;i++){const u=mkUnit('xiron',1,base.x+(i%5-2)*24,base.y-80,{aggro:900});u.goal={x:base.x,y:base.y};}
    // keep officers out of the fight so the test is about the crossbows
    for(const u of B.units)if(u.team===0&&u.kind==='squad'){u.x=200;u.y=200;u.ord={type:'hold',x:200,y:200};}
    rebuildHash();go();
    for(let i=0;i<360&&!B.over;i++)updateBattle(.05);
    return {dead:B.units.filter(u=>u.team===0&&u.type==='xbow'&&u.dead).length,live:groupUnits('xbow').length,
      ironDead:B.units.filter(u=>u.team===1&&u.dead).length};
  });
  ok(exposed.dead>=3,'caught in melee they are vulnerable: '+JSON.stringify(exposed));

  const vis=await p.evaluate(()=>{
    fx();go();
    const u=groupUnits('xbow')[0]||mkUnit('xbow',0,(B.frontier.extraction.x),B.frontier.extraction.y);
    const e=mkUnit('xfoot',1,u.x,u.y-280,{aggro:800});
    shoot(u,'bolt',e.x,e.y,{dmg:22,pierce:.8,tgt:e});
    const p=B.proj[B.proj.length-1];
    return {n:B.proj.filter(pr=>pr.kind==='bolt').length,arc:p&&p.arc,life:p&&p.life,kind:p&&p.kind};
  });
    ok(vis.n>=1&&vis.arc>=16,'bolt volleys are drawn on a visible arc: '+JSON.stringify(vis));

  ok(!errors.length,'no page errors '+errors.join('\n').slice(0,500));
  console.log(JSON.stringify({ok:true,stats,hold,march,exposed,vis,log},null,1));
 }catch(e){console.error(e.message);console.log(JSON.stringify({log},null,1));process.exitCode=1;}
 finally{await b?.close();server.close();}
})();
