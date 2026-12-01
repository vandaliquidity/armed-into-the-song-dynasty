'use strict';
function edictVillageZoom(){return (mobNarrow()?1:1.15)/Math.min((mobNarrow()?VW:VW-360)/VWW,VH/VWH);}
function edictRemoveControls(){$('cEdictControls')?.remove();$('cEdictB')?.remove();$('cEdictText')?.remove();}
function edictDismiss(){const E=EDICT;if(E?.camera)Object.assign(CVIL,E.camera);EDICT=null;edictRemoveControls();if(typeof VWX!=='undefined'&&VWX.bar)VWX.bar.o.hidden=false;}
function edictTextVisibility(){const d=$('cEdictText');if(d)d.hidden=!EDICT||EDICT.t<ED_READ;}
function edictMountControls(){
 edictRemoveControls();if(!EDICT||MODE!=='cvil')return;
 const scroll=document.createElement('article');scroll.id='cEdictText';scroll.setAttribute('aria-label',Tz('圣旨','Imperial edict'));
 const title=document.createElement('h2');title.textContent=Tz('圣旨','Imperial edict');scroll.appendChild(title);
 const tx=EDICT.tx;if(LANG!=='en')for(const line of tx.zh){const p=document.createElement('p');p.className='edict-zh';p.textContent=line;scroll.appendChild(p);}
 if(LANG!=='zh'){const p=document.createElement('p');p.lang='en';p.textContent=tx.en;scroll.appendChild(p);}
 const date=document.createElement('p');date.className='edict-date';date.textContent=tx.date;scroll.appendChild(date);campEl().appendChild(scroll);
 const box=document.createElement('div');box.id='cEdictControls';const ack=document.createElement('button');ack.id='cEdictB';ack.type='button';ack.className='btn';ack.textContent=Tz('接旨谢恩 · 继续','Acknowledge edict · Continue');ack.onclick=()=>edictEnd();
 ack.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();ack.click();}};
 box.appendChild(ack);campEl().appendChild(box);edictTextVisibility();ack.focus({preventScroll:true});
}
{const old=edictStart;edictStart=function(){if(EDICT)return;const r=old();if(EDICT){const G=townScene().square;EDICT.camera={z:CVIL.z,fx:CVIL.fx,fy:CVIL.fy};CVIL.z=edictVillageZoom();CVIL.fx=G.x;CVIL.fy=G.y-35;if(typeof VWX!=='undefined')VWX.cam=null;edictMountControls();}return r;};}
edictEnd=function(){const E=EDICT;if(!E)return;const queue=CG.fav.q,index=queue.indexOf(E.rec);edictDismiss();if(index>=0)queue.splice(index,1);sfx('win');saveGame();cvilUI();};
{const old=cvilUI;cvilUI=function(...args){const r=old(...args);if(EDICT)edictMountControls();return r;};}
{const old=edictDraw;edictDraw=function(...args){const E=EDICT,r=old(...args);if(E&&EDICT!==E){if(E.camera)Object.assign(CVIL,E.camera);edictRemoveControls();}return r;};}
{const old=showCamp;showCamp=function(...args){edictDismiss();return old(...args);};}
{const old=showCVil;showCVil=function(id,...args){if(id!==HOME)edictDismiss();return old(id,...args);};}
{const old=show;show=function(...args){if(MODE!=='cvil')edictDismiss();return old(...args);};}
{const old=campStart;campStart=function(...args){edictDismiss();return old(...args);};}
{const old=campLoad;campLoad=function(...args){edictDismiss();return old(...args);};}
