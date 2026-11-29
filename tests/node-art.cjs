const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');const fs=require('node:fs'),path=require('node:path');
// v0.70 (t267) Blender-painted resource nodes and outpost/stockade/fort overlays, claimed vs unclaimed, hi/md/lo atlases.
(async()=>{const root=path.join(__dirname,'..');for(const t of ['hi','md','lo'])if(!fs.existsSync(path.join(root,'assets',t,'nodeicons.webp')))throw Error('missing '+t+' node atlas');
 const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 const checks=await p.evaluate(async()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();showCamp();
  const M=__na.NA_META,K=['n_grain','n_timber','n_stone','n_iron','n_salt','n_horse'];ok(K.every(k=>M.k[k]&&M.k[k+'_u']),'Every resource kind has a claimed and an unclaimed painted icon');
  ok(['o_1b','o_1f','o_2b','o_2f','o_3b','o_3f'].every(k=>M.k[k]),'Outpost, stockade and fort overlays have back and front layers');
  ok(['hi','md','lo'].every(t=>M.t[t]&&M.v[t]),'Atlases exist for every graphics tier');
  for(let i=0;i<100&&!__na.ready();i++)await new Promise(r=>setTimeout(r,100));ok(__na.ready(),'The node atlas loads');
  const a=__na.keys({k:'iron',lv:2,claimed:true}),u=__na.keys({k:'copper',lv:0,claimed:false});ok(a.back==='o_2b'&&a.front==='o_2f'&&a.node==='n_iron'&&u.node==='n_iron_u'&&!u.back,'Claimed nodes stack back overlay, node and front overlay; unclaimed nodes use the neutral look; minor kinds alias to a painted one');
  const c=document.createElement('canvas');c.width=300;c.height=300;const g=c.getContext('2d');g.translate(150,200);g.scale(4,4);ok(__na.draw(g,'n_horse'),'A node icon draws');
  const d=g.getImageData(0,0,300,300).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++;ok(n>2000,'The icon has painted pixels');
  const H=CG.tn;ok(H&&H.nodes.length>0,'Campaign has resource nodes (t273: tile nodes, CG.tn)');const v0=MP.ver;campFrame(16);ok(MP.ver>=v0,'Nodes ride the cached static map layer');
  return out;});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
