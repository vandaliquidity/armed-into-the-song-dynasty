'use strict';
// v0.74 (t271) adaptive battle resolution. Tactical battles redraw the whole
// field every frame; on a device that cannot keep ~26 fps at full pixel
// density the battle canvas steps down (2 → 1.5 → 1.25 device px per CSS px)
// until it can. It never steps back up inside one battle and the campaign map
// keeps full density. Fast devices are untouched. While stepped down, image
// smoothing uses the cheaper filter.
const BPF={cap:0,B:null,ts:[],lv:0,steps:[1.5,1.25],hold:0};
function bpfApply(){const want=Math.min(2,window.devicePixelRatio||1),d=BPF.cap&&MODE==='battle'?Math.min(want,BPF.cap):want;if(Math.abs(d-DPR)<.01)return;DPR=d;cv.width=Math.round(VW*DPR);cv.height=Math.round(VH*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingQuality=BPF.cap&&MODE==='battle'?'low':'high';}
addEventListener('resize',()=>bpfApply());
{const old=renderBattle;renderBattle=function(){if(BPF.B!==B){BPF.B=B;BPF.cap=0;BPF.lv=0;BPF.ts=[];BPF.hold=performance.now()+1500;bpfApply();}
  const now=performance.now(),ts=BPF.ts;ts.push(now);while(ts.length&&now-ts[0]>2000)ts.shift();
  if(now>BPF.hold&&ts.length>8&&now-ts[0]>1800&&!document.hidden&&!(B&&B.paused)){const fps=(ts.length-1)*1000/(now-ts[0]);
    if(fps<26&&BPF.lv<BPF.steps.length&&Math.min(2,window.devicePixelRatio||1)>BPF.steps[BPF.lv]+.01){BPF.cap=BPF.steps[BPF.lv++];bpfApply();BPF.ts=[];BPF.hold=now+1200;}}
  if(BPF.cap)ctx.imageSmoothingQuality='low';try{return old.apply(this,arguments);}finally{if(BPF.cap)ctx.imageSmoothingQuality='high';}};}
setInterval(()=>{if(MODE!=='battle'&&BPF.cap){BPF.cap=0;BPF.B=null;bpfApply();}},500);
window.__bpf=BPF;
