'use strict';
// v0.85 (t283) scene veil. Entering a village/town (showCVil: new game, map -> town, back from a battle, warm or cold cache)
// used to paint at once with whatever art was in memory - procedural fallback buildings, the old gate, md-tier sprites, the
// hand-drawn warehouse - and then swap each piece as its image arrived (the "old image, then the new one overlays" jerk).
// Now the scene runs behind a Song-styled veil while the game loop asks for everything it will draw (building layers, hi-tier
// atlases, people/animal sheets, the warehouse kit...); asset-track.js counts each until loaded and decoded. When nothing has
// been pending for a few frames the veil fades out once, over a finished scene. A failed asset counts as settled, so its
// fallback is what is shown from the start and nothing swaps later.
const VEIL={el:null,on:false,st:null,log:[],miss:[],QUIET:8,CAP:90000};
function veilEl(){let d=VEIL.el;if(d&&d.isConnected)return d;d=document.createElement('div');d.id='sceneVeil';
  d.style.cssText='position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#3a2a1a 0%,#140e08 80%);color:#f0e2c4;opacity:1;transition:opacity .45s ease;pointer-events:auto';
  d.innerHTML='<div id="sceneVeilN" style="font-size:30px;letter-spacing:8px;color:#f4d27a;text-shadow:0 3px 0 #5a1810"></div><div style="font-family:Georgia,serif;letter-spacing:3px;margin:6px 0 16px;color:#e8c070;font-size:13px">入村 · ENTERING</div><div style="width:min(360px,70vw);height:8px;border:1px solid #b8862e;border-radius:5px;background:#2a1a10;overflow:hidden"><i id="sceneVeilI" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#c03a20,#f0c040);transition:width .2s"></i></div>';
  document.body.appendChild(d);VEIL.el=d;return d;}
function veilCovering(){return VEIL.on;}
function veilBegin(id){const A=ASSETS,d=veilEl();if(VEIL.st&&VEIL.st.raf)cancelAnimationFrame(VEIL.st.raf);clearTimeout(VEIL.st?.rm);
  d.style.transition='none';d.style.opacity='1';d.style.display='flex';void d.offsetWidth;d.style.transition='opacity .45s ease';
  let n='';try{n=(typeof CT!=='undefined'&&CT[id]&&CT[id].zh)||'';}catch(e){}document.getElementById('sceneVeilN').textContent=n;
  VEIL.on=true;const st=VEIL.st={id,t0:performance.now(),n0:A.n,d0:A.done,frames:0,quiet:0};
  const tick=()=>{st.frames++;const busy=A.pending.size>0||typeof sprReady!=='undefined'&&!sprReady||MODE!=='cvil';st.quiet=busy?0:st.quiet+1;
    const tot=A.n-st.n0,got=A.done-st.d0;document.getElementById('sceneVeilI').style.width=(tot?Math.min(100,got/tot*100):100).toFixed(0)+'%';
    const el=performance.now()-st.t0;if((st.quiet>=VEIL.QUIET&&st.frames>=3)||el>VEIL.CAP){veilEnd(st,el>VEIL.CAP);return;}st.raf=requestAnimationFrame(tick);};
  st.raf=requestAnimationFrame(tick);}
function veilEnd(st,capped){const d=VEIL.el,ms=performance.now()-st.t0;VEIL.on=false;st.tVisible=performance.now();
  VEIL.log.push({id:st.id,ms:Math.round(ms),assets:ASSETS.n-st.n0,failed:ASSETS.failed,capped:!!capped,at:Math.round(st.tVisible)});
  const fast=ms<250;d.style.transition=`opacity ${fast?.2:.45}s ease`;d.style.opacity='0';d.style.pointerEvents='none';st.rm=setTimeout(()=>{if(!VEIL.on)d.style.display='none';},fast?220:470);}
// what would have swapped on screen: a building drawn with its fallback, or a sprite still on its md atlas while the hi one loads
function veilMiss(kind,key){if(VEIL.on||MODE!=='cvil')return;if(VEIL.miss.length<200)VEIL.miss.push([kind,key,Math.round(performance.now())]);}
{const old=showCVil;showCVil=function(id){const r=old.apply(this,arguments);if(MODE==='cvil')veilBegin(CVIL.id);return r;};}
if(typeof songBuildingReady==='function'){const old=songBuildingReady;songBuildingReady=function(key){const ok=old.apply(this,arguments);if(!ok){const B=SONG_BUILDINGS;if(!B.failed.has(songBuildingTier()+':'+key))veilMiss('building',key);}return ok;};}
if(typeof sprHi==='function'){const old=sprHi;sprHi=function(d){const before=d&&d.hiS;old.apply(this,arguments);if(d&&!before&&d.hiS===1)veilMiss('sprite-hi',d.name);};}
window.__veil={VEIL,veilBegin,veilCovering};
// warm-up: while the title screen idles, fetch and decode the sheets every village needs, so entering is a short veil, not a long one
const VEIL_WARM=['storehouse_a','storehouse_b','treasury','armoury','barracks','gate_hamlet','gate_village','gate_town','home_cottage_a','home_cottage_b','home_cottage_c','smithy','bowyer','quarry','saddlery','hall'];
function veilWarm(){if(VEIL.warmed||typeof sprReady==='undefined'||!sprReady||MODE!=='title')return;VEIL.warmed=performance.now();
  const call=n=>{try{if(typeof window[n]==='function')window[n]();}catch(e){}};
  for(const n of ['songPeopleLoad','songAnimalsLoad','songGoodsLoad','vuLoad','vpLoad','vlLoad','vyLoad','whArtLoad','songBuildingsLoad'])call(n);
  try{for(const s of ['workshops','gates'])if(typeof SONG_SHEETS!=='undefined'&&SONG_SHEETS[s])songLoad(s);}catch(e){}
  const bld=()=>{if(typeof SONG_BUILDINGS==='undefined')return;if(!SONG_BUILDINGS.meta){if(performance.now()-VEIL.warmed<20000)setTimeout(bld,250);return;}for(const k of VEIL_WARM)try{songBuildingLoad(k);}catch(e){}};bld();}
setInterval(()=>{if(!VEIL.warmed)(window.requestIdleCallback||setTimeout)(veilWarm);},400);
