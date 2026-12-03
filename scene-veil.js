'use strict';
// v0.88 (t283) scene veil. Entering a village/town (showCVil: new game, map -> town, back from a battle, warm or cold cache)
// used to paint at once with whatever art was in memory - procedural fallback buildings, the old gate, md-tier sprites, the
// hand-drawn warehouse - and then swap each piece as its image arrived (the "old image, then the new one overlays" jerk).
// Now the scene runs behind a Song-styled veil while the game loop asks for everything it will draw (building layers, hi-tier
// atlases, people/animal sheets, the warehouse kit...); asset-track.js counts each until loaded and decoded. When nothing has
// been pending for a few frames the veil fades out once, over a finished scene. A failed asset counts as settled, so its
// fallback is what is shown from the start and nothing swaps later.
const VEIL={el:null,on:false,st:null,log:[],miss:[],QUIET:5,CAP:150000,SLOW:12000};
function veilEl(){let d=VEIL.el;if(d&&d.isConnected)return d;d=document.createElement('div');d.id='sceneVeil';
  d.style.cssText='position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#3a2a1a 0%,#140e08 80%);color:#f0e2c4;opacity:1;transition:opacity .45s ease;pointer-events:auto';
  d.innerHTML='<div id="sceneVeilN" style="font-size:30px;letter-spacing:8px;color:#f4d27a;text-shadow:0 3px 0 #5a1810"></div><div style="font-family:Georgia,serif;letter-spacing:3px;margin:6px 0 16px;color:#e8c070;font-size:13px">入村 · ENTERING</div><div style="width:min(360px,70vw);height:8px;border:1px solid #b8862e;border-radius:5px;background:#2a1a10;overflow:hidden"><i id="sceneVeilI" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#c03a20,#f0c040);transition:width .2s"></i></div>';
  document.body.appendChild(d);VEIL.el=d;return d;}
function veilCovering(){return VEIL.on;}
function veilBegin(id,t0,mode='cvil'){if(window.__noVeil)return;const A=ASSETS,d=veilEl();if(VEIL.st&&VEIL.st.raf)cancelAnimationFrame(VEIL.st.raf);clearTimeout(VEIL.st?.rm);
  d.style.transition='none';d.style.opacity='1';d.style.display='flex';d.style.pointerEvents='auto';void d.offsetWidth;d.style.transition='opacity .45s ease';
  let n='';try{n=(typeof CT!=='undefined'&&CT[id]&&CT[id].zh)||'';}catch(e){}document.getElementById('sceneVeilN').textContent=n;
  d.querySelector('#sceneVeilRetry')?.remove();if(mode==='camp')document.getElementById('sceneVeilN').textContent=Tz('边事图','The frontier');d.children[1].textContent=mode==='camp'?Tz('载入山河','Loading the frontier'):Tz('入村','Entering the village');
  VEIL.on=true;const st=VEIL.st={id,mode,t0:t0||performance.now(),n0:A.n,d0:A.done,frames:0,quiet:0};
  if(mode==='camp')campaignArtWarm();
  const tick=()=>{st.frames++;if(MODE!==st.mode){veilEnd(st,false,true);return;}const busy=veilBusy(st)||typeof sprReady!=='undefined'&&!sprReady;st.quiet=busy?0:st.quiet+1;
    const tot=A.n-st.n0,got=A.done-st.d0;document.getElementById('sceneVeilI').style.width=(tot?Math.min(100,got/tot*100):100).toFixed(0)+'%';
    const el=performance.now()-st.t0;if(st.mode==='camp'&&(campaignArtFailed()||el>VEIL.CAP)){campaignArtRetry(st);return;}if((st.quiet>=VEIL.QUIET&&st.frames>=3)||el>VEIL.CAP){veilEnd(st,el>VEIL.CAP);return;}st.raf=requestAnimationFrame(tick);};
  st.raf=requestAnimationFrame(tick);}
// what the village waits for: anything it requested since entering, plus any art a draw path wanted this frame but still had to
// fall back on (a building's layers, a person/animal/unit sheet, a Song cell, a hi atlas, the warehouse kit) while art of that
// family is still in flight. The title warm-up, map, title and battle art streaming in on a slow line do not hold the town
// hostage, and a need whose image has failed (nothing of the family left in flight) stops waiting: its fallback is final.
const VEIL_ART=/\/song\/(?!landscape)|bld_|\/v(u_|p_|l_|ground|unified|yards|wk)|wh_kit|\/(hi|md|lo)\//;
function veilNeedNow(){try{if(typeof VU!=='undefined'&&VU.tier&&!VU.ready&&typeof vuFlag==='function'&&vuFlag())veilNeed('vu-kit','');}catch(e){}
  try{if(typeof VY!=='undefined'&&VY.tier&&!VY.img)veilNeed('yards','');}catch(e){}}
function veilBusy(st){if(st.mode==='camp'){if(!campaignArtReady())return true;for(const t of ASSETS.pending)if(t.t>=st.t0||/\/song\/|mapicons|\/hi\//.test(t.u))return true;return false;}veilNeedNow();const need=VEIL.needF>=st.frames-1;if(VEIL.needH>=st.frames-1)return true;for(const t of ASSETS.pending){if(t.t>=st.t0)return true;if(need&&VEIL_ART.test(t.u))return true;}return false;}
function veilNeed(kind,key){if(!VEIL.on||!VEIL.st)return;VEIL.needF=VEIL.st.frames;VEIL.needK=kind+':'+key;if(kind==='sprite-hi')VEIL.needH=VEIL.st.frames;}// a hi atlas always settles (loaded or failed -> hiS 2/3)
function veilEnd(st,capped,left){const d=VEIL.el,ms=performance.now()-st.t0;if(st.mode==='camp'&&!left){if(typeof MP!=='undefined')MP.ver++;campFrame(0);}VEIL.on=false;st.tVisible=performance.now();
  VEIL.log.push({id:st.id,mode:st.mode,ms:Math.round(ms),assets:ASSETS.n-st.n0,failed:ASSETS.failed,capped:!!capped,left:!!left,at:Math.round(st.tVisible)});
  const fast=ms<250;d.style.transition=`opacity ${fast?.2:.45}s ease`;d.style.opacity='0';d.style.pointerEvents='none';st.rm=setTimeout(()=>{if(!VEIL.on)d.style.display='none';},fast?220:470);}
// what would have swapped on screen: a building drawn with its fallback, or a sprite still on its md atlas while the hi one loads
function veilMiss(kind,key){if(VEIL.on){veilNeed(kind,key);return;}if(MODE!=='cvil')return;if(VEIL.miss.length<200)VEIL.miss.push([kind,key,Math.round(performance.now())]);}
{const old=showCVil;showCVil=function(id){const t=performance.now(),r=old.apply(this,arguments);if(MODE==='cvil')veilBegin(CVIL.id,t);return r;};}
function campaignArtWarm(){mtLoad();naLoad();songLoad('architecture');songLoad('landscape');if(typeof snArtLoad==='function')snArtLoad();if(typeof livestockArtLoad==='function')livestockArtLoad();}
function campaignArtReady(){return !!MT.img&&!!NA.img&&['architecture','landscape'].every(k=>SONG_ART.sheets[k]?.ready)&&['post','camp','way'].every(k=>SN_ART.images[k])&&['cow','sheep','horse','chicken'].every(k=>LIVESTOCK_ART.sheets[k]?.ready);}
function campaignArtFailed(){return MT.failed||NA.failed||SN_ART.failed.size>0||Object.values(LIVESTOCK_ART.sheets).some(s=>s.failed)||['architecture','landscape'].some(k=>SONG_ART.sheets[k]?.failed);}
function campaignArtRetry(st){const d=veilEl();d.children[1].textContent=Tz('图像载入失败','Artwork could not load');const b=document.createElement('button');b.id='sceneVeilRetry';b.className='btn';b.textContent=Tz('重试','Retry');b.onclick=()=>{if(MT.failed)MT.tier=null;if(NA.failed)NA.tier=null;if(SN_ART.failed.size){SN_ART.started=false;SN_ART.failed.clear();}for(const [k,s]of Object.entries(LIVESTOCK_ART.sheets))if(s.failed)delete LIVESTOCK_ART.sheets[k];for(const k of ['architecture','landscape'])if(SONG_ART.sheets[k]?.failed)delete SONG_ART.sheets[k];veilBegin(null,performance.now(),'camp');};d.appendChild(b);}
{const old=showCamp;showCamp=function(){const t=performance.now(),r=old.apply(this,arguments);if(MODE==='camp')veilBegin(null,t,'camp');return r;};}
if(typeof songBuildingReady==='function'){const old=songBuildingReady;songBuildingReady=function(key){const ok=old.apply(this,arguments);if(!ok){const B=SONG_BUILDINGS;if(!B.failed.has(songBuildingTier()+':'+key))veilMiss('building',key);}return ok;};}
if(typeof sprHi==='function'){const old=sprHi;sprHi=function(d){const before=d&&d.hiS;old.apply(this,arguments);if(d&&!before&&d.hiS===1)veilMiss('sprite-hi',d.name);else if(d&&d.hiS===1&&VEIL.on)veilNeed('sprite-hi',d.name);};}
if(typeof songAnimal==='function'){const old=songAnimal;songAnimal=function(g,name){const r=old.apply(this,arguments);if(!r){const s=SONG_ANIMALS.sheets[name];if(s&&!s.ready&&!s.failed)veilMiss('animal',name);}return r;};}
if(typeof songPersonPose==='function'){const old=songPersonPose;songPersonPose=function(role){const r=old.apply(this,arguments);if(!r.pose&&Object.values(SONG_PEOPLE.sheets).some(s=>!s.ready&&!s.failed))veilMiss('person',role);return r;};}
if(typeof vuSpr==='function'){const old=vuSpr;vuSpr=function(k){const r=old.apply(this,arguments);if(!r&&VU.U&&VU.U[k])veilMiss('unit',k);return r;};}
if(typeof songCell==='function'){const old=songCell;songCell=function(k){const r=old.apply(this,arguments);if(!r&&Object.values(SONG_ART.sheets).some(s=>!s.ready&&!s.failed))veilMiss('cell',k);return r;};}
window.__veil={VEIL,veilBegin,veilCovering};
// warm-up: while the title screen idles, fetch and decode the sheets every village needs, so entering is a short veil, not a long one
const VEIL_WARM=['storehouse_a','storehouse_b','treasury','armoury','barracks','gate_hamlet','gate_village','gate_town','home_cottage_a','home_cottage_b','home_cottage_c','smithy','bowyer','quarry','saddlery','hall','field_spring','field_summer','field_autumn','field_winter'];
function veilWarm(){if(VEIL.warmed||window.__noVeilWarm||typeof sprReady==='undefined'||!sprReady||MODE!=='title')return;VEIL.warmed=performance.now();if(VEIL.warmed>VEIL.SLOW){VEIL.warmSkipped=1;return;}// a slow line: the warm-up's megabytes would only queue in front of what the first town really needs
  
  const call=n=>{try{if(typeof window[n]==='function')window[n]();}catch(e){}};
  ASSETS.tag='warm';try{for(const n of ['stageArtLoad','livestockArtLoad','songPeopleLoad','songAnimalsLoad','vuLoad','vpLoad','vlLoad','vyLoad','whArtLoad','songBuildingsLoad'])call(n);
  // Song sheets that register their cells only when a town needs them: fetch and decode the same URL into the browser's image
  // cache, without slicing, so the on-demand load at entry is quick and the "only when needed" contract holds
  VEIL.keep=[];try{for(const s of ['goods','racks','workshops','gates'])if(typeof SONG_SHEETS!=='undefined'&&SONG_SHEETS[s]&&!SONG_ART.sheets[s]){const im=new Image();im.decoding='async';im.src=`${ART_BASE}song/${SONG_SHEETS[s].file}?v=0.61`;VEIL.keep.push(im);(VEIL.keepBy||(VEIL.keepBy={}))[s]=im;}}catch(e){}}finally{ASSETS.tag='';}
  const bld=()=>{if(typeof SONG_BUILDINGS==='undefined')return;if(!SONG_BUILDINGS.meta){if(performance.now()-VEIL.warmed<20000)setTimeout(bld,250);return;}ASSETS.tag='warm';try{for(const k of VEIL_WARM)try{songBuildingLoad(k);}catch(e){}}finally{ASSETS.tag='';}};bld();
  // the villagers, carts and drilled Song units the town spawns as it runs (lazy per kind, so they would otherwise pop in at entry)
  const units=()=>{if(typeof VU==='undefined'||typeof vuSpr!=='function'||!VU_META.units)return;if(!VU.U){if(performance.now()-VEIL.warmed<20000)setTimeout(units,250);return;}
    ASSETS.tag='warm';try{for(const k in VU_META.units)try{vuSpr(k);}catch(e){}}finally{ASSETS.tag='';}};units();}
// a town asking for one of those sheets takes the already-decoded image instead of starting a second download/decode
if(typeof songLoad==='function'){const old=songLoad;songLoad=function(sheet){const w=VEIL.keepBy&&VEIL.keepBy[sheet];
  if(w&&!SONG_ART.sheets[sheet]&&w.complete&&w.naturalWidth){SONG_ART.sheets[sheet]={im:w,ready:false};try{songSlice(sheet,w);SONG_ART.sheets[sheet].ready=true;songInvalidate();return;}catch(e){delete SONG_ART.sheets[sheet];}}
  return old.apply(this,arguments);};}
setInterval(()=>{if(!VEIL.warmed)(window.requestIdleCallback||setTimeout)(veilWarm);},400);
