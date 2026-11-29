'use strict';
// v0.86 (t286) Forest regions on the tiled campaign map. Woodland stands in clusters on hills and open
// country (not desert, rivers, mountain cores or towns). A logging camp on a forest edge cuts a finite
// stock of timber from neighbouring tiles: dense woods thin to sparse stands, then stumps, then open
// plains (movement cost falls with the last step). Left alone for years, stumps and cleared land slowly
// grow back. Hover and the tile card show how much wood remains. Settlement map icons no longer carry
// decorative field patches; grain *resource nodes* (屯田) are unchanged.
const TFS=10;
if(typeof TL_T!=='undefined'&&TL_T.length===10)TL_T.push({k:'forest',zh:'森林',en:'Forest',c:6,col:'rgba(62,88,44,.26)'});
const FS={V:'t292',SEED:2,MAX:640,SPARSE:360,STUMP:120,GROW:24,GROW_CLEAR:12,YEAR:12,R:2};
function fsInvalidate(){if(typeof MAPB!=='undefined'){MAPB.tiles.clear();MAPB.lo=null;}if(typeof MP!=='undefined')MP.ver++;if(typeof TLC!=='undefined')TLC.k='';if(TL)TL.ver=(TL.ver||1)+1;FS._lay=null;}
function fsSetTer(t,ty){if(!TL||!TL.ter)return;TL.ter[t]=ty;if(TL.cost)TL.cost[t]=TL_T[ty].c;fsInvalidate();}
function fsState(){if(!CG)return null;if(!CG.fs)CG.fs={v:1,wood:{},gone:{},cut:{},mo:0};return CG.fs;}
function fsWoodOf(t){const S=fsState();if(S&&S.wood[t]!=null)return S.wood[t];if(TL&&TL.ter&&TL.ter[t]===TFS)return FS.MAX;return 0;}
function fsStageOf(t){const w=fsWoodOf(t);if(w<=0)return 0;if(w<FS.STUMP)return 1;if(w<FS.SPARSE)return 2;return 3;}
function fsStageName(st){return [['已伐尽','cleared'],['残桩','stumps'],['疏林','sparse woods'],['密林','dense woods']][st]||['已伐尽','cleared'];}
function fsEll(cx,cy,rx,ry,f){const S=TL.S,i0=Math.floor((cx-rx)/S),i1=Math.floor((cx+rx)/S),j0=Math.floor((cy-ry)/S),j1=Math.floor((cy+ry)/S);
  for(let j=Math.max(0,j0);j<=Math.min(TL.H-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(TL.W-1,i1);i++){const x=(i+.5)*S,y=(j+.5)*S;if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)f(tlIdx(i,j));}}
function fsCan(t){const r=TL.ter[t];return r===TPL||r===TST||r===THI;}
function fsSeed(){if(!TL||!TL.ready||TL.fs>=FS.SEED)return;TL.fs=FS.SEED;const W=TL.W,H=TL.H,N=W*H,want=new Uint8Array(N);
  const blot=(lon,lat,rx,ry)=>{if(typeof cwp!=='function')return;const c=cwp(lon,lat);const S=TL.S;
    const i0=Math.floor((c.x-rx)/S),i1=Math.floor((c.x+rx)/S),j0=Math.floor((c.y-ry)/S),j1=Math.floor((c.y+ry)/S);
    for(let j=Math.max(0,j0);j<=Math.min(H-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(W-1,i1);i++){const t=tlIdx(i,j);if(!fsCan(t))continue;
      const x=(i+.5)*S,y=(j+.5)*S,d=((x-c.x)/rx)**2+((y-c.y)/ry)**2;if(d<=.62||(d<=1&&siH('fsb',t)<.82))want[t]=1;}};
  // woodland belts: Liupan / Longshan hills, country east and west of the Wei, a northern tract toward
  // the Xia marches, and a far western stand. Qinghe's own tile is kept clear below.
  blot(106.18,35.55,220,160);blot(105.55,35.15,160,120);blot(106.55,35.25,170,130);
  blot(107.15,35.45,180,130);blot(105.85,36.35,240,180);blot(104.15,34.85,190,140);
  blot(103.7,36.45,200,160);blot(106.35,36.85,160,140);
  // Village woods: three small tracts within Qinghe's initial patrol/cart reach.
  // Keep their gaps open so timber access does not wall off the valley.
  const home=tlXY(TL.town[HOME]),size=TL.S;
  for(const [dx,dy,rx,ry]of[[-5,-4,3.5,2.5],[5,2,3,3],[-3,5,3.5,2.5]])fsEll(home.x+dx*size,home.y+dy*size,rx*size,ry*size,t=>{if(fsCan(t))want[t]=1;});
  // fill holes and drop isolated tiles so the stands read as woodland, not speckles
  const nbs=t=>{let n=0;const x=t%W,y=Math.floor(t/W);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<W&&b<H&&want[b*W+a])n++;}return n;};
  for(let k=0;k<2;k++)for(let t=0;t<N;t++)if(!want[t]&&fsCan(t)&&nbs(t)>=4)want[t]=1;
  for(let t=0;t<N;t++)if(want[t]&&nbs(t)<2)want[t]=0;
  const towns=Object.keys(TL.town||{}).map(id=>TL.town[id]).filter(t=>t!=null);
  for(const q of towns){const r=q===TL.town[HOME]?2:1,x0=q%W,y0=Math.floor(q/W); // clear precincts, not whole logging districts
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=x0+dx,y=y0+dy;if(x<0||y<0||x>=W||y>=H)continue;want[y*W+x]=0;}}
  FS.seedTiles=Array.from({length:N},(_,t)=>t).filter(t=>want[t]||TL.ter[t]===TFS);
  const saved=fsState(),occupied=new Set((CG?.tn?.nodes||[]).filter(n=>n.k!=='timber').map(n=>n.t));
  for(const p of CG?.sn?.posts||[])occupied.add(p.t);
  let n=0;for(let t=0;t<N;t++){if(!want[t]||!fsCan(t)||TL.tt.has(t)||occupied.has(t)||CG?.rd?.b?.[t]||saved?.gone?.[t]!=null||saved?.cut?.[t]!=null||saved?.wood?.[t]===0)continue;TL.ter[t]=TFS;if(TL.cost)TL.cost[t]=TL_T[TFS].c;n++;}
  TL.fsN=n;FS.applied=null;fsClearRoads();fsInvalidate();}
function fsApply(){const S=fsState();if(!S||!TL||!TL.ready)return;
  if(!S.init){TL.fsRd=0;const occupied=new Set((CG.tn?.nodes||[]).filter(n=>n.k!=='timber').map(n=>n.t));for(const t of FS.seedTiles||[])if(fsCan(t)&&!TL.tt.has(t)&&!CG.rd?.b?.[t]&&!occupied.has(t)){TL.ter[t]=TFS;TL.cost[t]=TL_T[TFS].c;}fsInvalidate();}
  S.init=1;for(let t=0,N=TL.W*TL.H;t<N;t++){if(TL.ter[t]===TFS&&S.wood[t]==null)S.wood[t]=Math.round(FS.MAX*(.75+.25*siH('fsw',t)));}
  for(const [k,w] of Object.entries(S.wood)){const t=+k;if(w<=0&&TL.ter[t]===TFS)fsSetTer(t,TPL);else if(w>0&&fsCan(t)&&!TL.tt.has(t)&&!CG.rd?.b?.[t])fsSetTer(t,TFS);}
  for(const k of Object.keys(S.gone||{})){const t=+k,w=S.wood[t]||0;if(w>0&&TL.ter[t]===TPL)fsSetTer(t,TFS);}
  fsClearRoads();fsRoadCost();FS.applied=S;}
function fsRoadCost(){if(typeof RD!=='undefined'&&RD.COST&&!RD.COST.forest)RD.COST.forest={silver:12,timber:12,stone:4,work:2};}
function fsClearRoads(){
  // Official (migrated) roads keep their original ground: a forest tile under a finished
  // road would raise movement cost and steal the plains-road tiles path tests (and the
  // player) rely on. New roads can still be driven through forest later (RD.COST.forest).
  if(!TL||!TL.ready||TL.fsRd||!CG||!CG.rd||!CG.rd.b)return;
  TL.fsRd=1;const S=fsState();let n=0;
  for(const k of Object.keys(CG.rd.b)){const t=+k;if(CG.rd.b[t]!==1||TL.ter[t]!==TFS)continue;
    TL.ter[t]=TPL;if(TL.cost)TL.cost[t]=TL_T[TPL].c;if(S){delete S.wood[t];delete S.gone[t];}n++;}
  if(n)fsInvalidate();}
function fsNearby(t,r,f){const W=TL.W,x0=t%W,y0=Math.floor(t/W);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=x0+dx,y=y0+dy;if(x<0||y<0||x>=W||y>=TL.H)continue;f(y*W+x);}}
function fsNearbyWood(t){let s=0;if(!TL||!TL.ready)return 0;fsNearby(t,FS.R,q=>{if(TL.ter[q]===TFS)s+=fsWoodOf(q);});return s;}
function fsTimberMult(t){const w=fsNearbyWood(t);if(w<=0)return 0;return w>=FS.SPARSE*3?1:w>=FS.STUMP*3?.6:.35;}
function fsHarvest(t,amt){if(!amt||!TL||!TL.ready)return 0;const S=fsState();if(!S)return 0;
  let left=Math.ceil(amt*2),took=0;
  const drain=q=>{if(left<=0||TL.ter[q]!==TFS)return;const have=fsWoodOf(q);if(have<=0)return;const cut=Math.min(have,left);
    S.wood[q]=have-cut;S.cut[q]=S.mo||campaignMonth();left-=cut;took+=cut;
    if(S.wood[q]<=0){S.wood[q]=0;S.gone[q]=campaignMonth();if(TL.ter[q]===TFS)fsSetTer(q,TPL);}};
  drain(t);const tiles=[];fsNearby(t,FS.R,q=>{if(q!==t&&TL.ter[q]===TFS&&fsWoodOf(q)>0)tiles.push(q);});
  tiles.sort((a,b)=>fsWoodOf(b)-fsWoodOf(a));for(const q of tiles)drain(q);
  if(took)fsInvalidate();return took;}
function fsMonth(force){const S=fsState();if(!S||!TL||!TL.ready)return;const mo=campaignMonth();if(!force&&S.mo===mo)return;S.mo=mo;
  // regrowth is yearly, and only if the stand was not cut in the last year
  if(mo%FS.YEAR!==0&&!force)return;
  let ch=0;const grow=(t,rate)=>{const w=fsWoodOf(t),n=Math.min(FS.MAX,w+rate);if(n===w)return;S.wood[t]=n;ch++;
    if(w<=0&&n>0){delete S.gone[t];if(TL.ter[t]===TPL||TL.ter[t]===TST)fsSetTer(t,TFS);}};
  for(let t=0,N=TL.W*TL.H;t<N;t++){
    if(S.cut[t]!=null&&mo-S.cut[t]<FS.YEAR)continue;
    if(TL.ter[t]===TFS)grow(t,FS.GROW);
    else if(S.gone[t]!=null&&(TL.ter[t]===TPL||TL.ter[t]===TST)&&(mo-S.gone[t])>=FS.YEAR*2)grow(t,FS.GROW_CLEAR);}
  if(ch)fsInvalidate();}

function fsRnd(s){let x=s|0;x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)%10000)/10000;}
function fsArt(){if(FS._art)return FS._art;
  const mk=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';draw(q,w,h);return c;};
  const pine=(q,cx,base,h,v)=>{
    const ink='rgba(28,24,14,.92)', trunk='#5a4030';
    const dark=v>.55?'#2c3a1c':'#334422', mid=v>.55?'#4a5c2c':'#556834', hi=v>.7?'#8a9a4c':(v>.4?'#7a8c44':'#6e8240');
    // trunk
    q.fillStyle=trunk;q.strokeStyle='rgba(30,22,14,.85)';q.lineWidth=Math.max(.7,h*.03);
    q.beginPath();q.moveTo(cx-h*.035,base);q.lineTo(cx-h*.02,base-h*.22);q.lineTo(cx+h*.02,base-h*.22);q.lineTo(cx+h*.035,base);q.closePath();q.fill();q.stroke();
    // three stacked oval canopies (Song painted pine, not clipart triangles)
    const layers=[[.78,.24,.26,v*.06],[.52,.30,.28,-v*.04],[.26,.36,.30,v*.03]];
    for(const[yo,rx,ry,j]of layers){
      const y=base-h*yo, jx=j*h, jy=-Math.abs(j)*h*.3;
      q.beginPath();q.ellipse(cx+jx,y+jy,rx*h,ry*h,j*.3,0,Math.PI*2);q.fillStyle=ink;q.fill();
      const g=q.createLinearGradient(cx-rx*h,y-ry*h,cx+rx*h,y+ry*h);
      g.addColorStop(0,hi);g.addColorStop(.42,mid);g.addColorStop(1,dark);
      q.beginPath();q.ellipse(cx+jx,y+jy,rx*h*.86,ry*h*.86,j*.3,0,Math.PI*2);q.fillStyle=g;q.fill();
      q.fillStyle='rgba(210,220,140,.22)';q.beginPath();q.ellipse(cx+jx-rx*h*.28,y+jy-ry*h*.22,rx*h*.28,ry*h*.2,-.3,0,Math.PI*2);q.fill();
    }
  };
  const round=(q,cx,base,h,v)=>{
    const ink='rgba(28,24,14,.9)', trunk='#5c4230';
    const dark=v>.5?'#3a4e24':'#455828', mid='#5a7040', hi=v>.6?'#9aaa58':'#7e9250';
    q.fillStyle=trunk;q.strokeStyle='rgba(30,22,14,.85)';q.lineWidth=Math.max(.7,h*.03);
    q.beginPath();q.moveTo(cx-h*.04,base);q.lineTo(cx-h*.025,base-h*.28);q.lineTo(cx+h*.025,base-h*.28);q.lineTo(cx+h*.04,base);q.closePath();q.fill();q.stroke();
    const cy=base-h*.55, rx=h*.42, ry=h*.40;
    // irregular canopy: two or three overlapping ovals
    q.fillStyle=ink;
    q.beginPath();q.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);q.fill();
    q.beginPath();q.ellipse(cx-rx*.22,cy+ry*.08,rx*.7,ry*.7,.2,0,Math.PI*2);q.fill();
    q.beginPath();q.ellipse(cx+rx*.2,cy-ry*.05,rx*.62,ry*.65,-.15,0,Math.PI*2);q.fill();
    const g=q.createRadialGradient(cx-rx*.28,cy-ry*.28,h*.04,cx,cy,rx);
    g.addColorStop(0,hi);g.addColorStop(.45,mid);g.addColorStop(1,dark);
    q.fillStyle=g;
    q.beginPath();q.ellipse(cx,cy,rx*.88,ry*.88,0,0,Math.PI*2);q.fill();
    q.beginPath();q.ellipse(cx-rx*.2,cy+ry*.06,rx*.6,ry*.6,.2,0,Math.PI*2);q.fill();
    q.fillStyle='rgba(200,215,130,.22)';q.beginPath();q.ellipse(cx-rx*.22,cy-ry*.22,rx*.28,ry*.22,0,0,Math.PI*2);q.fill();
  };
  const stump=(q,cx,base,s)=>{
    const w=s*.28,h=s*.18;
    q.fillStyle='#5a4030';q.strokeStyle='rgba(30,22,14,.9)';q.lineWidth=Math.max(.6,s*.04);
    q.beginPath();q.ellipse(cx,base,w,w*.45,0,0,Math.PI*2);q.fill();q.stroke();
    q.fillStyle='#6e5340';q.beginPath();q.moveTo(cx-w,base);q.lineTo(cx-w,base-h);q.lineTo(cx+w,base-h);q.lineTo(cx+w,base);q.closePath();q.fill();
    q.beginPath();q.ellipse(cx,base-h,w,w*.45,0,0,Math.PI*2);q.fillStyle='#c4a56a';q.fill();q.strokeStyle='rgba(70,50,28,.7)';q.stroke();
    q.strokeStyle='rgba(90,70,40,.45)';q.lineWidth=.6;q.beginPath();q.ellipse(cx,base-h,w*.55,w*.22,0,0,Math.PI*2);q.stroke();
    q.beginPath();q.ellipse(cx,base-h,w*.25,w*.1,0,0,Math.PI*2);q.stroke();
  };
  const log=(q,cx,base,s,ang)=>{
    q.save();q.translate(cx,base);q.rotate(ang||0);
    const L=s*.7,r=s*.1;
    q.fillStyle='#6a4e34';q.strokeStyle='rgba(30,22,14,.85)';q.lineWidth=Math.max(.6,s*.03);
    q.beginPath();q.moveTo(-L/2,0);q.lineTo(L/2,0);q.lineWidth=r*2;q.lineCap='round';q.strokeStyle='#6a4e34';q.stroke();
    q.strokeStyle='rgba(30,22,14,.8)';q.lineWidth=Math.max(.5,s*.025);q.beginPath();q.moveTo(-L/2,0);q.lineTo(L/2,0);q.stroke();
    q.beginPath();q.ellipse(L/2,0,r*.55,r,0,0,Math.PI*2);q.fillStyle='#c4a56a';q.fill();q.stroke();
    q.restore();
  };
  const pines=[],rounds=[],stumps=[],logs=[];
  for(let i=0;i<6;i++){
    const H=88+((i*13)%16);
    pines.push(mk(72,H+8,(q,w,h)=>pine(q,w/2,h-4,H*.92, (i+.3)/6)));
    rounds.push(mk(72,H+4,(q,w,h)=>round(q,w/2,h-3,H*.85,(i+.2)/6)));
    stumps.push(mk(40,28,(q,w,h)=>stump(q,w/2,h-6,22+(i%3)*3)));
    logs.push(mk(56,28,(q,w,h)=>log(q,w/2,h/2,28, (i-2.5)*.12)));
  }
  FS._art={pines,rounds,stumps,logs};return FS._art;
}
function fsLayout(t){
  if(FS._lay&&FS._lay.has(t))return FS._lay.get(t);
  if(!FS._lay)FS._lay=new Map();
  const S=TL.S,x0=(t%TL.W)*S,y0=Math.floor(t/TL.W)*S,st=fsStageOf(t);
  const a=siH('fsp',t),items=[];
  // woodland floor wash
  items.push({k:'wash',x:x0+S*.5,y:y0+S*.58,s:S,st});
  const nTree=st===3?7:st===2?3:0, nStump=st===3?0:st===2?2:4, nLog=st===1?1:(st===2&&a>.7?1:0);
  for(let i=0;i<nTree;i++){
    const u=siH('fst',t,i),v=siH('fsy',t,i),w=siH('fss',t,i);
    const x=x0+(0.08+u*0.84)*S+(u-.5)*6, y=y0+(0.18+v*0.70)*S;
    const kind=(siH('fsk',t,i)>.72)?'round':'pine';
    const spr=(kind==='round'?Math.floor(u*6):Math.floor(v*6))%6;
    const s=(st===3?16:13)*(0.78+w*0.4);
    items.push({k:kind,x,y,s,spr,z:y});
  }
  for(let i=0;i<nStump;i++){
    const u=siH('fssu',t,i),v=siH('fssv',t,i);
    items.push({k:'stump',x:x0+(0.15+u*0.7)*S,y:y0+(0.35+v*0.5)*S,s:6+u*3,spr:i%6,z:y0+S});
  }
  for(let i=0;i<nLog;i++){
    const u=siH('fsl',t,i);
    items.push({k:'log',x:x0+(0.25+u*0.5)*S,y:y0+(0.55+siH('fsly',t,i)*0.3)*S,s:10+u*4,spr:i%6,z:y0+S});
  }
  items.sort((p,q)=>(p.z||0)-(q.z||0));
  FS._lay.set(t,items);return items;
}
function fsPaint(q,x0,y0,w,h,k){if(!TL||!TL.ready)return;const S=TL.S;
  const i0=Math.max(0,Math.floor(x0/S)-1),j0=Math.max(0,Math.floor(y0/S)-1),i1=Math.min(TL.W-1,Math.floor((x0+w/k)/S)+1),j1=Math.min(TL.H-1,Math.floor((y0+h/k)/S)+1);
  q.save();q.scale(k,k);q.translate(-x0,-y0);
  const low=k<.45;
  const art=low?null:fsArt();
  const items=[];
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const t=tlIdx(i,j);if(TL.ter[t]!==TFS)continue;
    if(low){
      const st=fsStageOf(t),x=i*S,y=j*S,cx=x+S/2,cy=y+S*.55;
      const a=st===3?.38:st===2?.22:.1;
      q.fillStyle=`rgba(46,66,32,${a})`;
      q.beginPath();q.ellipse(cx,cy,S*(st===3?.48:.36),S*(st===3?.40:.30),0,0,Math.PI*2);q.fill();
      if(st>=2){q.fillStyle=`rgba(36,52,24,${.35+st*.1})`;const n=st===3?3:1;for(let m=0;m<n;m++){const u=siH('fsl',t,m);q.beginPath();q.ellipse(x+8+u*(S-16),y+10+siH('fsy',t,m)*(S-16),2.2,3.2,0,0,Math.PI*2);q.fill();}}
      continue;
    }
    for(const it of fsLayout(t))items.push(it);
  }
  if(!low){
    items.sort((a,b)=>(a.z||a.y||0)-(b.z||b.y||0));
    for(const it of items){
      if(it.k==='wash'){
        const st=it.st,a=st===3?.26:st===2?.14:.07;
        q.fillStyle=`rgba(42,62,30,${a})`;
        q.beginPath();q.ellipse(it.x,it.y,it.s*.46,it.s*.36,0,0,Math.PI*2);q.fill();
        if(st===1){q.fillStyle='rgba(90,74,50,.12)';q.beginPath();q.ellipse(it.x,it.y+2,it.s*.3,it.s*.2,0,0,Math.PI*2);q.fill();}
        continue;
      }
      const spr=art[it.k==='pine'?'pines':it.k==='round'?'rounds':it.k==='stump'?'stumps':'logs'][it.spr||0];
      if(!spr)continue;
      const sh=it.s, sw=sh*(spr.width/spr.height);
      q.drawImage(spr, it.x-sw/2, it.y-sh, sw, sh);
    }
  }
  q.restore();
}
function fsNote(t){if(!TL||!TL.ready)return '';if(TL.ter[t]!==TFS&&!(fsState()&&fsState().gone[t]!=null))return '';
  const st=fsStageOf(t),nm=fsStageName(st),w=fsWoodOf(t);return `${Ts(...nm)} · ${Ts('余材','wood left')} ${w}`;}
{const old=tlBuild;tlBuild=function(){const was=TL.ready,r=old.apply(this,arguments);try{if(r){if(TL.fs<FS.SEED||!TL.fs)fsSeed();fsApply();}}catch(e){console.error('fs seed',e);}return r;};}
{const old=tlPaintBase;tlPaintBase=function(q,x0,y0,w,h,k){old.apply(this,arguments);try{fsPaint(q,x0,y0,w,h,k);}catch(e){console.error('fs paint',e);}};}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const w=old.apply(this,arguments);try{const n=fsNote(t);if(n){const p=w.querySelector('.sw-p');if(p)p.insertAdjacentHTML('beforeend',`<br>${n}`);else w.appendChild(rsEl('div','sw-p',n));}}catch(e){}return w;};}
if(typeof drawHover==='function'){const old=drawHover;drawHover=function(g){old.apply(this,arguments);try{if(!TL||!TL.ready||!MOUSE)return;const w=typeof s2c==='function'?s2c(MOUSE.x,MOUSE.y):null;if(!w)return;const t=tlOf(w.x,w.y),n=fsNote(t);if(!n)return;
  g.font='13px serif';const s=n,tw=g.measureText(s).width+14,x=MOUSE.x+14,y=MOUSE.y+34;g.fillStyle='rgba(30,16,8,.9)';g.fillRect(x,y,tw,22);g.fillStyle='#ffe7a0';g.textAlign='left';g.fillText(s,x+7,y+15);}catch(e){}};}
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{if(TL&&TL.ver)k+='|fs'+TL.ver;}catch(e){}return k;};}
if(window.__tl){window.__tl.tlBuild=tlBuild;window.__tl.tlPaintBase=tlPaintBase;window.__tl.tlTileCard=tlTileCard;window.__tl.TFS=TFS;}

if(typeof campRefresh==='function'){const old=campRefresh;campRefresh=function(){const r=old.apply(this,arguments);try{if(CG&&TL.ready){if(!TL.fs||TL.fs<FS.SEED)fsSeed();if(FS.applied!==CG.fs)fsApply();fsClearRoads();}}catch(e){console.error('fs refresh',e);}return r;};}
window.__fs={FS,TFS,fsState,fsWood:fsWoodOf,fsStage:fsStageOf,fsStageName,fsHarvest,fsTimberMult,fsNearbyWood,fsMonth,fsSeed,fsApply,fsNote,fsSetTer,V:FS.V};
fsRoadCost();
