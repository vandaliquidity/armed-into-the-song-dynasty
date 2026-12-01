'use strict';
// Village civilian presentation. Jobs, cargo, routes and population remain in
// the existing village simulation; this layer only chooses and draws a pose.
const SONG_PEOPLE={sheets:{},poses:new Map(),scaled:new Map(),draws:0,workDraws:0,scale:1.12,WALK:16};
const SONG_PEOPLE_SHEETS=Object.fromEntries(['man','woman','porter','merchant','elder','child'].map(role=>[role,{file:'people-3d/'+role+'.png',role,rows:8,cols:5}]));SONG_PEOPLE_SHEETS.workers={file:'people-3d/workers.png',rows:24,cols:5,acts:['hammer','stir','lift','weave','pour','count']};
const SONG_CIVILIANS={villager:'man',vil_b:'man',vil_w:'woman',vil_e:'elder',vil_k:'child',porter:'porter',merchant:'merchant'};
function songPersonName(name){return SONG_CIVILIANS[name.replace(/^vu_/,'')];}
function songPeopleLoad(){for(const [key,spec]of Object.entries(SONG_PEOPLE_SHEETS)){if(SONG_PEOPLE.sheets[key])continue;const im=new Image(),state=SONG_PEOPLE.sheets[key]={im,ready:false};im.decoding='async';im.onload=()=>{try{songPeopleSlice(key,im);state.ready=true;}catch(e){state.failed=true;console.warn('Civilian art fallback:',key,e.message);}};im.onerror=()=>{state.failed=true;};im.src=`${ART_BASE}song/${spec.file}?v=0.62`;}}
function songPeopleBands(data,w,h){const bands=[];let start=-1,last=-1;for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>110)n++;if(n>w*.012){if(start<0)start=y;last=y;}else if(start>=0&&y-last>10){bands.push([start,last]);start=-1;}}if(start>=0)bands.push([start,last]);return bands;}
function songPeopleSlice(key,im){const spec=SONG_PEOPLE_SHEETS[key],c=mkCanvas(im.naturalWidth,im.naturalHeight),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const {width:w,height:h}=c,data=g.getImageData(0,0,w,h).data,bands=songPeopleBands(data,w,h);if(bands.length!==spec.rows)throw Error('Incomplete eight-direction model atlas');const pending=[];
 for(let row=0;row<spec.rows;row++)for(let col=0;col<spec.cols;col++){const x0=Math.round(col*w/spec.cols),x1=Math.round((col+1)*w/spec.cols),y0=Math.max(0,bands[row][0]-3),y1=Math.min(h,bands[row][1]+4);let l=x1,r=x0,t=y1,b=y0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data[(y*w+x)*4+3]>110){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}if(r<=l||b-t<h/spec.rows*.3)throw Error('Missing complete figure');
  // Register the head and feet independently of moving hands/toes. That keeps
  // a walking body from sliding sideways as its silhouette changes width.
  let sx=0,n=0;for(let y=t;y<t+(b-t)*.2;y++)for(let x=l;x<=r;x++)if(data[(y*w+x)*4+3]>130){sx+=x;n++;}const anchor=n?sx/n:(l+r)/2,margin=3,L=Math.max(x0,l-margin),R=Math.min(x1,r+margin+1),T=Math.max(y0,t-margin),B=Math.min(y1,b+margin+1),sprite=mkCanvas(R-L,B-T);sprite.getContext('2d').drawImage(c,L,T,R-L,B-T,0,0,R-L,B-T);
  const pose={c:sprite,ax:anchor-L,ay:b-T,height:b-t+1,role:spec.role,direction:row,phase:col};pending.push([key==='workers'?'work:'+spec.acts[Math.floor(row/4)]+':'+(row%4)+':'+col:pose.role+':'+pose.direction+':'+col,pose]);
 }for(const [name,pose]of pending)SONG_PEOPLE.poses.set(name,pose);
}
function songPersonPose(role,face,phase){const dir=((Math.round((face||0)/(TAU/8))%8)+8)%8;return {pose:SONG_PEOPLE.poses.get(role+':'+dir+':'+clamp(phase|0,0,4)),flip:false,dir};}
function songPeopleScaled(pose,worldScale,dev){const want=Math.max(16,Math.min(pose.c.height,Math.pow(2,Math.round(Math.log2(Math.max(16,pose.c.height*worldScale*dev))*4)/4))),key=pose.id||(pose.id=SONG_PEOPLE.poses.size+':'+[...SONG_PEOPLE.poses.values()].indexOf(pose)),cache=key+'@'+want;let out=SONG_PEOPLE.scaled.get(cache);if(out)return out;out=mkCanvas(Math.max(1,Math.round(pose.c.width*want/pose.c.height)),Math.round(want));out.getContext('2d').imageSmoothingQuality='high';out.getContext('2d').drawImage(pose.c,0,0,out.width,out.height);SONG_PEOPLE.scaled.set(cache,out);if(SONG_PEOPLE.scaled.size>192)SONG_PEOPLE.scaled.delete(SONG_PEOPLE.scaled.keys().next().value);return out;}
function songDrawPerson(g,pose,x,bottom,height,flip=false,options){if(!pose)return false;const k=height/pose.height,T=g.getTransform(),dev=Math.hypot(T.a,T.b),scaled=songPeopleScaled(pose,k,dev),w=pose.c.width*k,h=pose.c.height*k,dx=-pose.ax*k,dy=-pose.ay*k-(options?.lift||0);g.save();g.translate(x,bottom);const shade=g.globalAlpha;g.fillStyle='rgba(35,35,23,.18)';g.beginPath();g.ellipse(0,1,height*.18,height*.055,0,0,TAU);g.fill();g.globalAlpha=shade;if(flip)g.scale(-1,1);g.drawImage(scaled,dx,dy,w,h);if(options?.flash>0){g.globalAlpha*=Math.min(1,options.flash*6)*.6;g.globalCompositeOperation='screen';g.drawImage(scaled,dx,dy,w,h);}g.restore();return true;}
function songCivilian(name,x,y,r,face,fr,options){let role=songPersonName(name);if(!role)return false;if(options?.civilianCarrier&&role!=='merchant')role='porter';const walking=fr>=SONG_PEOPLE.WALK&&fr<SONG_PEOPLE.WALK+4,working=fr===4||fr===5,phase=walking?fr-SONG_PEOPLE.WALK+1:role==='child'&&working?1+(fr-4)*2:0,p=songPersonPose(role,face,phase);if(!p.pose)return false;const base=name.replace(/^vu_/,''),height=(role==='child'?VP.HK:VP.H)*SONG_PEOPLE.scale,bottom=y+(vpR(base)||r)*.35;
 if(working&&!options?.civilianCarrier&&['man','woman','merchant'].includes(role)){const act=role==='woman'?'pour':role==='merchant'?'count':base==='vil_b'?'stir':'lift',work=SONG_PEOPLE.poses.get('work:'+act+':'+(((Math.round((face||0)/(Math.PI/2))%4)+4)%4)+':'+(1+(fr-4)*2));if(work)p.pose=work;}
 const result=songDrawPerson(ctx,p.pose,x,bottom,height,p.flip,options);if(result)SONG_PEOPLE.draws++;return result;}
function songCarryAnchor(name,x,y,face){const role=songPersonName(name);if(!role||!SONG_PEOPLE.poses.has((role==='merchant'?'merchant':'porter')+':0:0'))return null;return {x:x+Math.cos(face||0)*7,y:y-8+Math.sin(face||0)*3,behind:Math.sin(face||0)<-.65};}
{const old=sprUnit;sprUnit=function(name,x,y,r,face=0,fr=0,options){if(MODE==='cvil'&&songPersonName(name)){songPeopleLoad();if(songCivilian(name,x,y,r,face,fr,options))return true;}return old.apply(this,arguments);};}
// A private walk-frame range distinguishes movement from the legacy idle frame
// zero. These tokens are consumed above and never reach a soldier's renderer.
{const old=frontierWalkFrame;frontierWalkFrame=function(name,phase){const role=songPersonName(name);if(MODE==='cvil'&&role&&SONG_PEOPLE.poses.has(role+':0:0'))return SONG_PEOPLE.WALK+((Math.floor(phase*4)%4+4)%4);return old(name,phase);};}
const SONG_WORK_ACTION={hammer:'hammer',tend:'hammer',stir:'stir',lift:'lift',stack:'lift',push:'weave',weave:'weave',pour:'pour',count:'count'};
{const old=vpWorker;vpWorker=function(g,x,y,act,dir,f){if(MODE==='cvil'){songPeopleLoad();const key=SONG_WORK_ACTION[act]||'lift',n=(f%6+6)%6,phase=n===0?0:1+Math.floor((n-1)*4/5),pose=SONG_PEOPLE.poses.get('work:'+key+':'+((dir%4+4)%4)+':'+phase);if(pose&&songDrawPerson(g,pose,x,y+4,VP.H*SONG_PEOPLE.scale,false)){SONG_PEOPLE.workDraws++;return true;}}return old.apply(this,arguments);};}
{const old=showCVil;showCVil=function(...args){songPeopleLoad();return old(...args);};}
window.__songPeople={state:SONG_PEOPLE,load:songPeopleLoad,select:songPersonPose,draw:songDrawPerson,role:songPersonName};

// Goods stay between the hands throughout a pickup or set-down.
function songHandoffPose(x,y,face,u,from,to){const v=clamp((u-.1)/.8,0,1),e=v*v*(3-2*v),cargo={x:lerp(from.x,to.x,e),y:lerp(from.y,to.y,e)};return {x,y,face,u,cargo,lean:clamp((cargo.x-x)*.35,-10,10)};}
function songDrawHandoff(g,p,drawCargo){g.save();g.translate(p.x,p.y);g.transform(1,0,-p.lean/28,1,0,0);vpWorker(g,0,0,'lift',((Math.round(p.face/(Math.PI/2))%4)+4)%4,Math.min(5,Math.floor(p.u*6)));g.restore();
 const hands=[{x:p.cargo.x-4,y:p.cargo.y-3},{x:p.cargo.x+4,y:p.cargo.y-3}];g.save();g.lineCap='round';
 for(const [i,h]of hands.entries()){const sx=p.x+(i?4:-4)+p.lean,sy=p.y-18;g.strokeStyle='#88704d';g.lineWidth=3.2;g.beginPath();g.moveTo(sx,sy);g.lineTo((sx+h.x)/2,Math.max(sy,h.y)+3);g.lineTo(h.x,h.y);g.stroke();}
 drawCargo(p.cargo);g.fillStyle='#c6a47c';for(const h of hands){g.beginPath();g.ellipse(h.x,h.y,1.8,1.3,0,0,TAU);g.fill();}g.restore();
}
