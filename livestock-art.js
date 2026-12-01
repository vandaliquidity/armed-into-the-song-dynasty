'use strict';
// One registered farm-animal atlas per species, shared by map herds and village life.
// Cell columns: right, toward camera, away. Rows: idle, walk A, walk B.
const LIVESTOCK_ART={sheets:{},poses:new Map(),cache:new Map(),draws:0};
function livestockArtLoad(){for(const kind of ['cow','sheep','horse','chicken']){if(LIVESTOCK_ART.sheets[kind])continue;const im=new Image(),state=LIVESTOCK_ART.sheets[kind]={ready:false};im.decoding='async';
 im.onload=()=>{try{livestockArtSlice(kind,im);state.ready=true;if(typeof MP!=='undefined')MP.ver++;}catch(e){state.failed=true;console.warn('Livestock art:',kind,e.message);}};im.onerror=()=>state.failed=true;im.src='assets/song/livestock-v098/'+kind+'.webp';
}}
function livestockArtSlice(kind,im){const c=mkCanvas(im.width,im.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const data=g.getImageData(0,0,c.width,c.height).data,raw=[];
 for(let col=0;col<3;col++)for(let frame=0;frame<3;frame++){const x0=Math.round(col*im.width/3),y0=Math.round(frame*im.height/3),cw=Math.floor(im.width/3),ch=Math.floor(im.height/3);let l=cw,r=0,t=ch,b=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(data[((y0+y)*c.width+x0+x)*4+3]>100){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
  if(r-l<12||b-t<12)throw Error('Missing animal pose '+col+':'+frame);
  const out=mkCanvas(r-l+5,b-t+5);out.getContext('2d').drawImage(im,x0+l-2,y0+t-2,out.width,out.height,0,0,out.width,out.height);
  raw.push([kind+':'+col+':'+frame,{c:out,ax:out.width/2,ay:out.height-3,height:b-t+1,id:kind+':'+col+':'+frame}]);
 }
 for(const [key,pose]of raw)LIVESTOCK_ART.poses.set(key,pose);
}
function livestockDraw(g,kind,x,y,face=0,phase=0,height=25){livestockArtLoad();const dx=Math.cos(face),dy=Math.sin(face),side=Math.abs(dx)>Math.abs(dy)*.9,dir=side?0:dy>0?1:2,frame=phase>0?1+((phase-1)%2):0,p=LIVESTOCK_ART.poses.get(kind+':'+dir+':'+frame);if(!p){if(typeof veilMiss==='function'&&!LIVESTOCK_ART.sheets[kind]?.failed)veilMiss('livestock',kind);return false;}
 const k=height/p.height,T=g.getTransform(),dev=Math.hypot(T.a,T.b),px=Math.min(p.c.height,Math.max(8,Math.pow(2,Math.round(Math.log2(Math.max(8,p.c.height*k*dev))*4)/4))),key=p.id+'@'+px;let scaled=LIVESTOCK_ART.cache.get(key);
 if(!scaled){scaled=mkCanvas(Math.max(1,Math.round(p.c.width*px/p.c.height)),Math.max(1,Math.round(px)));const z=scaled.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(p.c,0,0,scaled.width,scaled.height);LIVESTOCK_ART.cache.set(key,scaled);if(LIVESTOCK_ART.cache.size>192)LIVESTOCK_ART.cache.delete(LIVESTOCK_ART.cache.keys().next().value);}
 g.save();g.translate(x,y);if(side&&dx<0)g.scale(-1,1);g.drawImage(scaled,-p.ax*k,-p.ay*k,p.c.width*k,p.c.height*k);g.restore();LIVESTOCK_ART.draws++;return true;
}
{const old=songAnimal;songAnimal=function(g,name,x,y,face,phase,height){if(['cow','sheep','horse','chicken'].includes(name)){if(livestockDraw(g,name,x,y,face,phase,height))return true;if(!LIVESTOCK_ART.sheets[name]?.failed)return false;}return old.apply(this,arguments);};}
{const old=showCVil;showCVil=function(){livestockArtLoad();return old.apply(this,arguments);};}
window.__livestockArt={state:LIVESTOCK_ART,load:livestockArtLoad,draw:livestockDraw};
