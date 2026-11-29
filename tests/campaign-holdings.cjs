const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.78 (t273): the v0.6x "filler empty villages become claimable nodes" holdings layer is retired. Those villages are removed
// from the map and the campaign; resource holdings are tile nodes now (tests/tile-nodes.cjs). This checks the old layer stays inert.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 const checks=await p.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;campRefresh();const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};
  const H=__hd.state();ok(Object.keys(H.nodes||{}).length===0,'The old village-node holdings layer has no nodes left');
  ok(!CL.terr.some(t=>/_resettle_\d+$/.test(t.id))&&!CL.terr.some(t=>/_district_\d+$/.test(t.id)&&CG.T[t.id].own==='free'),'Filler hamlets are off the map');
  ok(CG.tn&&CG.tn.nodes.some(n=>n.src==='village'),'Their ground carries tile resource nodes instead');
  const c=document.createElement('canvas').getContext('2d');for(const id in CT)drawTerr(c,id);ok(true,'Drawing every settlement record, removed ones included, is safe');
  return out;});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
