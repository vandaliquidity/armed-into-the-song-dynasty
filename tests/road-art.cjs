const assert=require('node:assert/strict');const{chromium}=require('playwright');const{startServer,browserOptions}=require('./server.cjs');
(async()=>{const{server,url}=await startServer();let browser;try{
 browser=await chromium.launch(browserOptions());const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.argv[2]||url,{waitUntil:'load',timeout:90000});await page.waitForFunction(()=>sprReady&&typeof rdRoadGeometry==='function',null,{timeout:90000});
 await page.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();campRefresh();});
 const checks=await page.evaluate(()=>{
  const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);},W=TL.W,a=tlIdx(10,10),b=a+1,c=b+W,d=a+2*W;
  ok(rdVisualSkeleton(new Set([a,b,c])).length===2,'A right-angle corner has two connections and no triangular diagonal shortcut.');
  const diagonal=rdVisualSkeleton(new Set([a,c]));ok(diagonal.length===1,'An isolated diagonal road keeps its actual connection.');
  const junction=new Set([b-1,b,b+1,b-W,b+W]);ok(rdVisualSkeleton(junction).length===4,'A crossroads has four branches meeting at one centre.');
  const samples=rdSamples([tlXY(a),tlXY(b),tlXY(c)]),owned=new Set([a,b,c]);ok(samples.every(p=>owned.has(tlOf(p.x,p.y))),'Rounded road corners stay within their own paid tile corridor.');
  const town=TL.town[HOME],center=tlXY(town),q=rdXY(town,town-1,town+W,false);ok(q.x===center.x&&q.y===center.y,'All approaches meet beneath the settlement instead of splitting into displaced stubs.');
  const graph=rdGraph();ok(graph.once&&graph.dup===0,'Every displayed connection is painted once.');
  const art=rdRoadGeometry(),bridgeTiles=art.bridges.flatMap(B=>B.tiles);ok(bridgeTiles.length>0&&new Set(bridgeTiles).size===bridgeTiles.length,'Each finished bridge tile belongs to exactly one deck.');
  for(const B of art.bridges){const tiles=new Set(B.tiles);for(const P of B.pieces)for(const p of rdSamples(P))if(!tiles.has(tlOf(p.x,p.y)))throw Error('Bridge cuts outside its constructed tiles');}
  ok(true,'Joined bridge decks follow their built tiles through bends and junctions.');
  const plan={build:[a,c],up:[{t:b}],fix:[]},preview=rdPreviewRuns([a,b,c],plan);ok(preview.flatMap(L=>L.tiles.slice(1).map((t,i)=>[L.tiles[i],t])).every(([x,y])=>Math.max(Math.abs(x%W-y%W),Math.abs(Math.floor(x/W)-Math.floor(y/W)))===1),'Mixed survey previews retain consecutive tile connections.');
  ok(rdPreviewRuns([a,d],plan).length===0,'The preview never draws a connection across an unselected gap.');
  const terrain=TL.ter.slice(),costs=TL.cost.slice(),baseline=JSON.stringify([CG.rd,CAMP.res,CG.T,CG.armies,CG.turn]),h=tPos(HOME),x0=Math.floor(h.x)-250,y0=Math.floor(h.y)-160;
  const full=mkCanvas(512,320),g=full.getContext('2d');g.fillStyle='#c6c5a0';g.fillRect(0,0,512,320);rdPaint(g,x0,y0,512,320,1);
  const joined=mkCanvas(512,320),j=joined.getContext('2d');for(let i=0;i<2;i++){const tile=mkCanvas(256,320),tg=tile.getContext('2d');tg.fillStyle='#c6c5a0';tg.fillRect(0,0,256,320);rdPaint(tg,x0+i*256,y0,256,320,1);j.drawImage(tile,i*256,0);}
  const p=g.getImageData(0,0,512,320).data,r=j.getImageData(0,0,512,320).data;let diff=0;for(let i=0;i<p.length;i++)diff=Math.max(diff,Math.abs(p[i]-r[i]));ok(diff<=2,'Cached map tiles join without road or bridge seams.');
  ok(rdRoadGeometry()===art,'Road geometry is cached between map redraws.');for(let i=0;i<5;i++)rdPaint(g,x0,y0,512,320,.25);
  ok(JSON.stringify([CG.rd,CAMP.res,CG.T,CG.armies,CG.turn])===baseline&&terrain.every((v,i)=>TL.ter[i]===v&&TL.cost[i]===costs[i]),'Painting roads changes no road ownership, resources, armies, terrain or campaign time.');
  const built=Object.keys(CG.rd.b).map(Number).find(t=>CG.rd.b[t]===1&&TL.ter[t]!==TTW);rdDamage(built);ok(rdRoadGeometry()!==art&&CG.rd.b[built]===3,'Damage invalidates the picture and reveals the broken road immediately.');
  return out;
 });
 await page.evaluate(()=>{CG.layer='trade';const p=tPos(HOME);CC.z=.95;CC.x=p.x-VW*.48/CC.z;CC.y=p.y-VH*.55/CC.z;CC.tx=CC.ty=CC.tz=null;MP.ver++;});await page.waitForTimeout(700);await page.screenshot({path:'test-results/road-art-desktop.png'});
 await page.setViewportSize({width:430,height:900});await page.evaluate(()=>{campUI();const p=tPos(HOME);CC.z=.65;CC.x=p.x-VW/2/CC.z;CC.y=p.y-VH*.55/CC.z;CC.tx=CC.ty=CC.tz=null;rdMode(1,TL.town[HOME]);MP.ver++;});await page.waitForTimeout(400);assert(await page.locator('#rdCancel').isVisible());const target=await page.evaluate(()=>{const h=tlXY(TL.town[HOME]);let goal=null;tlReach([TL.town[HOME]],8,(t,c)=>{const p=tlXY(t);if(goal==null&&c>1&&p.y<=h.y&&TL.ter[t]===0&&!rdOpen(t))goal=t;});if(goal==null)throw Error('No survey target');const p=tlXY(goal);return c2s(p.x,p.y);});await page.mouse.click(target.x,target.y);assert(await page.evaluate(()=>RD.path.length>1));checks.push('Clicking map tiles draws a real multi-tile construction preview.');const box=await page.locator('#rdBar').boundingBox();assert(box.x>=0&&box.x+box.width<=430);await page.screenshot({path:'test-results/road-art-phone.png'});await page.locator('#rdCancel').click();assert(await page.evaluate(()=>RD.mode===0));checks.push('Phone road controls stay on screen and Cancel works.');assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors},null,2));
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
