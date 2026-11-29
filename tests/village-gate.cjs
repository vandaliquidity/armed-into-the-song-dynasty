const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.71 (t269) one village gate, sealed walls, carts only through the gate; named soldiers' service and kill records.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const errors=[],checks=[];
 const run=async(vp,mob)=>{const p=await b.newPage(mob?{viewport:vp,isMobile:true,hasTouch:true}:{viewport:vp});p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
  return p.evaluate(async(mob)=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};const W=ms=>new Promise(r=>setTimeout(r,ms));coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;showCamp();CG.T[HOME].bld.wall=1;showCVil(HOME);await W(1500);document.querySelectorAll('.panel.modal').forEach(m=>m.remove());
   const scene=townScene(),poly=scene.streets.polygon,G=scene.gate,nav=villageNav();
   if(!mob){
   // exactly one opening
   let runs=0,inRun=false,where=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let t=0;t<=L;t+=4){const x=a[0]+(c[0]-a[0])*t/L,y=a[1]+(c[1]-a[1])*t/L,o=townGateOpening(scene,x,y);if(o&&!inRun){runs++;where.push([x,y]);}inRun=o;}}
   ok(runs===1&&Math.abs(where[0][1]-scene.streets.bottom)<2&&Math.abs(where[0][0]-G.x)<40,'The village wall has exactly one opening: the south gate');
   let leaks=0;for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let t=0;t<=L;t+=4){const x=a[0]+(c[0]-a[0])*t/L,y=a[1]+(c[1]-a[1])*t/L;if(!(Math.abs(y-scene.streets.bottom)<2&&Math.abs(x-G.x)<40)&&villageFree(nav,x,y))leaks++;}}ok(leaks===0,'Every wall cell is solid in the village nav grid (no gaps for walkers)');
   // sampled cart paths: gate -> every door and back, random outside/inside pairs, loot carts and walkers
   const cross=P=>__vg.crossings(scene,P);const S=__vg.sample();ok(S.length>=8&&S.every(s=>cross(s.P)===0),'Sampled cart paths between the gate and every building never cross a wall ('+S.length+')');
   let n=0,bad=0;const R=(()=>{let s=11;return ()=>{s=(s*16807)%2147483647;return s/2147483647;};})();const inside=()=>{for(;;){const x=poly[0][0]+R()*(poly[1][0]-poly[0][0]),y=poly[0][1]+R()*(poly[2][1]-poly[0][1]);if(villageFree(nav,x,y))return {x,y};}};
   const outside=()=>{const k=Math.floor(R()*3);return k===0?{x:poly[0][0]-60-R()*120,y:poly[0][1]+R()*600}:k===1?{x:poly[1][0]+60+R()*120,y:poly[0][1]+R()*600}:{x:G.x-400+R()*800,y:G.y+120+R()*120};};
   for(let i=0;i<60;i++){const a=i%2?inside():outside(),c=i%3?inside():outside();const P=villageRoute(a,c);n++;if(!P||cross(P))bad++;}ok(bad===0,`Random routes between inside and outside points always use the gate (${n} routes)`);
   // a loot cart driven frame by frame in and out
   const cart={x:G.x,y:G.y+260,v:0,k:0,P:vgPath({x:G.x,y:G.y+260},{x:VZ.store[0]+140,y:503})};let prev=[cart.x,cart.y],crossC=0,steps=0;while(cart.k<cart.P.length&&steps<5000){vgFollow(cart,120,1/30);if(cross([prev,[cart.x,cart.y]]))crossC++;prev=[cart.x,cart.y];steps++;}
   const back={x:cart.x,y:cart.y,v:0,k:0,P:vgPath({x:cart.x,y:cart.y},{x:G.x,y:G.y+260})};while(back.k<back.P.length&&steps<10000){vgFollow(back,60,1/30);if(cross([prev,[back.x,back.y]]))crossC++;prev=[back.x,back.y];steps++;}
   ok(crossC===0&&Math.abs(prev[1]-(G.y+260))<1,'A plunder cart sampled every frame drives in through the gate to the stores and back out, never through a wall');
   const before=VWX.walk.length;vwWalker({P:[[poly[0][0]-200,400],[scene.byKey.hospital?.door.x||G.x,(scene.byKey.hospital?.door.y||400)]],spr:'oxcart',kind:'cart'});const w=VWX.walk.at(-1);ok(VWX.walk.length===before+1&&cross(w.P)===0,'A wounded cart given a straight line through the wall is re-routed through the gate');
   // logistics carts actually spawned by the village use the gate
   const V=logvGet(HOME);V.carts.length=0;V._gateInit=0;logvPush(HOME,'in',{grain:400},'porter');logvStep(HOME,1/30);ok(V.carts.length&&V.carts.every(c=>c.arr&&__vg.inside(scene,{x:c.x,y:c.y})),'Carts already at the stores when the view opens stand parked inside the walls');V.carts.length=0;logvStep(HOME,1/30);ok(V.carts.length&&V.carts.every(c=>c.P&&cross(c.P)===0&&c.y>G.y),'Later village supply carts arrive from outside the gate and route through it');V.in.length=0;V.carts.length=0;
   }
   // Watch duty is earned by an actual participant, then opens that soldier's card.
   ok(!nsGateVeteran(HOME),'No unearned veteran stands at the starting gate');
   const watch=armyUnits(CG.armies[0])[0];__ns.record({type:'def',terr:HOME},true,{kills:40},{us:[{u:watch,men:watch.men,pow:1}],tk:null,nn:[],kills:40});
   vwLayer(()=>{},ctx,scene,CG.T[HOME],0,0);
   const vet=VWX.people.find(p=>p.k==='vet');const h=vwPick(vet.x*CVIL._sc+CVIL._ox,(vet.y-10)*CVIL._sc+CVIL._oy);ok(h&&h.p==='vet','The gate veteran is clickable');vwClick(h);let d=document.getElementById('vwDlg');const r=d.getBoundingClientRect();
   ok(r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&r.height<innerHeight*.95,'The veteran card sits on screen (not stretched off the top)');
   ok(getComputedStyle(d).backgroundImage!=='none'||getComputedStyle(d).backgroundColor!=='rgba(0, 0, 0, 0)','The card has a painted panel background');
   ok(d.textContent.includes(nsGateVeteran(HOME).name[1])&&d.querySelectorAll('.ns-t tbody tr').length===1&&/Total/.test(d.textContent)&&/no scars yet/.test(d.textContent)&&d.querySelector('.vw-line').textContent.length>10,'The card shows name, rank, stripes, battles, kill total, scars and his own line');d.remove();
   if(mob)return out;
   // kills tracked from real results
   const u=newUnit('spear',100,{loc:{v:HOME}});const col=jinArmy?jinArmy(['测试','Test column'],400,[HOME,'kaifeng'],1):null;const army=CG.armies[0];army.loc=HOME;
   const q={type:'def',terr:HOME,army:army.id};const res=autoResolve(q);const ns=Object.values(CG.ns.list).filter(x=>x.uid&&x.battles.length);ok(ns.length>0&&ns.every(x=>x.battles[0].at===HOME&&x.kills===x.battles.reduce((n,b)=>n+b.kills,0)),'Every company in a battle has a named soldier whose kills per battle add up to his total');
   ok(!CG.ns.list.zhao,'Only actual participants receive service and kills; no phantom gate guard');
   // a fought battle: kills by troop type and notable foes
   const s1=ns[0],k0=s1.kills;__ns.record({type:'atk',terr:HOME},true,{kills:50},{us:[{u:CG.U[s1.uid],men:CG.U[s1.uid].men,pow:1}],tk:{[CG.U[s1.uid].type]:60},nn:Array.from({length:8},()=>({t:CG.U[s1.uid].type,key:'iron'})),kills:50});
   ok(s1.kills>k0&&s1.battles[0].auto===false&&s1.notable.some(n=>n.key==='iron'),'In a fought battle he is credited from his troop type\'s actual kills, including Iron Sparrowhawks');
   vwClick({k:'nsvet',u:CG.U[s1.uid]});d=document.getElementById('vwDlg');ok(d&&d.textContent.includes(s1.name[1])&&/Iron Sparrowhawk/.test(d.textContent)&&+d.querySelector('[data-ns-kills]').dataset.nsKills===s1.kills,'A lane veteran opens his own record with his kills and notable kills');d.remove();
   // resident cards are no longer stretched into the side-panel slot
   const res2=scene.people.find(p=>p.resident);if(res2&&typeof townResidentPanel==='function'){townResidentPanel(res2.resident);const c=document.getElementById('villageResidentCard').getBoundingClientRect();ok(c.height<innerHeight*.7&&c.left<40,'Resident cards keep their own size and place');document.getElementById('villageResidentCard').remove();}
   saveGame();const st=JSON.stringify(CG.ns);CAMP=loadGame();campLoad();ok(JSON.stringify(CG.ns)===st,'Named soldiers\' records survive save and load');delete CG.ns;ok(!__ns.state().list.zhao&&!nsGateVeteran(HOME),'Old saves do not invent a veteran without service');
   return out;},mob);};
 checks.push(...await run({width:1440,height:900},false));checks.push(...(await run({width:390,height:844},true)).map(m=>'Phone: '+m));
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
