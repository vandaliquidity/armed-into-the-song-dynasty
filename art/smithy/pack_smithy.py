"""Pack the geometry baker's registered layers; no painted input assets."""
from pathlib import Path
import json
from PIL import Image
ROOT=Path(__file__).resolve().parents[2];src=ROOT/'.devtools/smithy-renders';out=ROOT/'assets/song/smithy';out.mkdir(parents=True,exist_ok=True)
meta=json.loads((src/'contract.json').read_text(encoding='utf-8'));frames={};images=[]
for piece in meta.pop('pieces'):
 im=Image.open(src/(piece['name']+'.png')).convert('RGBA')
 if im.size!=(760,680):im=im.resize((760,680),Image.Resampling.LANCZOS)
 box=im.getbbox()
 if not box:raise ValueError('Empty model '+piece['name'])
 crop=im.crop(box);images.append((piece,crop,box))
width=2048;x=y=row=0
for piece,im,box in images:
 if x+im.width+4>width:x=0;y+=row+4;row=0
 frames[piece['name']]={**piece,'rect':[x,y,im.width,im.height],'offset':[box[0]/4-95,box[1]/4-170],'size':[im.width/4,im.height/4]};x+=im.width+4;row=max(row,im.height)
atlas=Image.new('RGBA',(width,y+row))
for piece,im,_ in images:atlas.alpha_composite(im,tuple(frames[piece['name']]['rect'][:2]))
atlas.save(out/'smithy.webp',quality=92,method=6);meta['pieces']=frames
(out/'smithy.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf-8')
print('SMITHY_PACKED',atlas.size,(out/'smithy.webp').stat().st_size)
