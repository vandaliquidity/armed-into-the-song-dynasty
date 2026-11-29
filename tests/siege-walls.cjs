const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
(async()=>{const {server,url}=await startServer();let b;
 try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1600,height:1000}}),errors=[];
  p.on('pageerror',e=>errors.push(e.stack||String(e)));
  await p.goto(url,{waitUntil:'load'});
  const checks=await p.evaluate(()=>{
    const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};
    coachSave({off:1,seen:{}});LOGI.on=false;__sw.cstart();CG.evQ=[];
    function build(id,type='atk',prep){B=null;showCamp();if(prep)prep();const q={type,terr:id,army:journeyLeader().id};
      if(type==='def'){const x={id:CG.xid++,from:'liulin',to:id,str:400,eta:0,paid:true};CG.xa.push(x);q.xa=x.id;}
      CG.queue=[q];CG.phase=3;beginSkirm(q);return B;}
    function flood(allowGate){
      const u=B.squad[0]||B.units.find(u=>u.team===0),x=Math.floor((u?u.x:B.W*TS/2)/TS),y=Math.floor((u?u.y:(B.H-8)*TS)/TS);
      const seen=new Set([y*B.W+x]),q=[[x,y]];
      for(let i=0;i<q.length;i++){const[cx,cy]=q[i];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy,k=ny*B.W+nx;if(!inB(nx,ny)||seen.has(k))continue;
        const solid=B.solid[k];let walk=solid===0;
        if(!walk&&allowGate){const s=structAt(nx,ny);if(s&&s.songSiege&&s.type==='gate'&&!s.dead)walk=true;}
        if(walk){seen.add(k);q.push([nx,ny]);}}}
      return B.frontier.points.every(pt=>seen.has(Math.floor(pt.y/TS)*B.W+Math.floor(pt.x/TS)));
    }

    ok(__songSiege.material('xinghua')==='wood','small unupgraded villages use wooden palisades');
    ok(__songSiege.material('qinghe')==='wood','Qinghe starts with a wooden palisade before wall upgrades');
    CG.T.qinghe.bld.wall=1;ok(__songSiege.material('qinghe')==='mud','Qinghe wall lv1 is rammed earth');
    CG.T.qinghe.bld.wall=2;ok(__songSiege.material('qinghe')==='stone','Qinghe wall lv2 is stone');
    CG.T.qinghe.bld.wall=0;
    ok(__songSiege.material('majia')==='stone'&&__songSiege.material('lingzhou')==='stone','forts and cities are stone');

    build('xinghua');
    ok(B.siegeDistrict&&B.siegeDistrict.material==='wood','xinghua battle builds a wooden enclosure');
    ok(__songSiege.gates().length===1,'exactly one gate');
    ok(__songSiege.sealed(),'wooden enclosure has no gaps');
    ok(!flood(false),'attackers cannot reach the interior until the gate is opened');
    ok(flood(true),'objectives are reachable through the single gate');
    const gate=B.siegeDistrict.frontGate;
    ok(gate.hp===gate.maxhp&&gate.hp===B.siegeDistrict.hpG&&gate.hp>=400,'gate has a substantial HP pool: '+gate.hp);
    const wall=B.siegeDistrict.walls.find(s=>s.type==='wall'&&!s.dead);
    const inf=mkUnit('spear',0,wall.x,wall.y+TS+8,{noSnap:1});
    const hpW=wall.hp;damageStruct(wall,40,inf);ok(wall.hp<hpW,'infantry can hack a wooden palisade');
    const atk=mkUnit('spear',0,gate.x,(gate.ty+gate.h)*TS+20,{noSnap:1});atk.vx=atk.vy=0;
    const hpG=gate.hp;ok(siegeOrder([atk],gate),'player can order a unit to attack the gate');for(let i=0;i<6;i++)siegeStep(atk,.6);
    ok(gate.hp<hpG,'infantry battering damages the gate: '+gate.hp+'/'+hpG);

    build('qinghe','def',()=>{CG.T.qinghe.bld.wall=1;});
    ok(B.siegeDistrict.material==='mud','defending Qinghe at wall lv1 is rammed earth');
    ok(__songSiege.sealed()&&__songSiege.gates().length===1,'mud enclosure is complete with one gate');
    const mud=B.siegeDistrict.walls.find(s=>s.type==='wall');
    const before=mud.hp;damageStruct(mud,50,mkUnit('spear',1,mud.x,mud.y+40));ok(mud.hp<before,'ordinary soldiers can pull down rammed-earth walls, slowly');

    build('majia');
    ok(B.siegeDistrict.material==='stone','Ma stockade is a stone fort');
    ok(__songSiege.sealed()&&__songSiege.gates().length===1,'stone enclosure has no gaps and one gate');
    const boxS=B.siegeDistrict.box;
    const south=B.siegeDistrict.walls.filter(s=>s.type==='wall'&&!s.dead&&s.ty===boxS.y1&&s.tx!==boxS.gx-1&&s.tx!==boxS.gx+3);
    const sw=south[Math.floor(south.length/2)],stoneHp=sw.hp;
    const foot=mkUnit('spear',0,sw.x,sw.y+TS+10,{noSnap:1});
    damageStruct(sw,80,foot);ok(sw.hp===stoneHp&&!sw.dead,'infantry cannot damage stone wall segments');
    const gun=mkUnit('gun',0,sw.x,sw.y+TS*4,{noSnap:1});
    damageStruct(sw,UNITS.gun.dmg*(UNITS.gun.structMul||1),gun);
    ok(sw.hp<stoneHp,'cannon damage stone wall segments');
    const sg=B.siegeDistrict.frontGate,gh=sg.hp;
    damageStruct(sg,40,foot);ok(sg.hp<gh,'infantry can still batter a stone gate');
    damageStruct(sw,sw.hp+20,gun);ok(sw.dead&&passable(0,sw.tx,sw.ty),'a fallen segment becomes a passable breach');
    ok(flood(false),'breach pathing reaches interior objectives');

    // ranged fire over the wall
    build('xinghua');
    const g2=B.siegeDistrict.frontGate, box=B.siegeDistrict.box;
    const archer=mkUnit('archer',0,g2.x, (box.y1+4)*TS,{noSnap:1});
    const foe=mkUnit('xfoot',1,g2.x,(box.y1-6)*TS,{noSnap:1});
    ok(__songSiege.crosses(archer.x,archer.y,foe.x,foe.y),'a wall stands between the archer and the defender');
    const hpF=foe.hp,shots0=B.proj.length;rangedAttack(archer,foe);ok(B.proj.length>shots0,'bowmen loose an arcing shot over the wall');
    const bolt=B.proj[B.proj.length-1];ok(bolt.arc>=40,'the arrow is loosed with a clear arc: '+bolt.arc.toFixed(1));
    for(let i=0;i<40;i++)updProj(.05);
    ok(foe.hp<hpF,'the arrow still finds a defender behind the wall');
    const cov=__songSiege.cover(foe,archer);ok(cov<1,'defenders behind a wall get cover: '+cov);

    build('tiandu');ok(!B.siegeDistrict,'pasture encampments keep their own open architecture');

    // Jin settlements also get walls (t280 no longer skips them)
    const jinId=CL.terr.find(t=>CG.T[t.id]?.own==='jin'&&CT[t.id].kind!=='camp')?.id||(()=>{CG.T.lingzhou.own='jin';return 'lingzhou';})();
    build(jinId);ok(B.siegeDistrict&&__songSiege.sealed(),'Jin towns and forts are walled too: '+jinId);

    return out;
  });
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify({checks,errors},null,2));
 }finally{if(b)await b.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
