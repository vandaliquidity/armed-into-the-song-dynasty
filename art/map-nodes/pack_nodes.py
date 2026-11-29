# t267: pack out_t267 node + overlay icons into assets/{hi,md,lo}/nodeicons.webp (+ unclaimed '_u' variants) and print meta
import json, os
from PIL import Image, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'out_t267'); DST = '/workspace/song-war-main/assets'
NODES = ['n_grain', 'n_timber', 'n_stone', 'n_iron', 'n_salt', 'n_horse']; OVER = ['o_1b', 'o_1f', 'o_2b', 'o_2f', 'o_3b', 'o_3f']
PP, AX, AY = .5, 300, 280
src = {}
for k in NODES+OVER: src[k] = Image.open(os.path.join(SRC, k+'.png')).convert('RGBA')
for k in NODES:   # unclaimed: weathered and muted, the same silhouette
    im = src[k]; a = im.getchannel('A'); rgb = ImageEnhance.Color(im.convert('RGB')).enhance(.38); rgb = ImageEnhance.Brightness(rgb).enhance(1.04)
    u = rgb.convert('RGBA'); u.putalpha(a); src[k+'_u'] = u
KEYS = NODES+[k+'_u' for k in NODES]+OVER
from PIL import ImageDraw, ImageFilter, ImageChops
def vignette(im):
    # fade the faint shadow-catcher haze toward the plate edge so no rectangle shows on the parchment
    W, H = im.size; m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); d.ellipse((W*.04, H*.02, W*.96, H*1.02), fill=255); m = m.filter(ImageFilter.GaussianBlur(W*.06))
    a = im.getchannel('A'); haze = ImageChops.multiply(a, m).point(lambda v: 0 if v < 12 else v); solid = a.point(lambda v: v if v > 150 else 0); im = im.copy(); im.putalpha(ImageChops.lighter(haze, solid)); return im
for k in KEYS: src[k] = vignette(src[k])
ims = {}
for k in KEYS:
    im = src[k]; a = im.getchannel('A').point(lambda v: 255 if v > 10 else 0); bb = a.getbbox()
    bb = (max(0, bb[0]-2), max(0, bb[1]-2), min(im.width, bb[2]+2), min(im.height, bb[3]+2)); ims[k] = (im.crop(bb), bb)
meta = {'P': PP, 'k': {}, 't': {}, 'v': {}}
for tier, s in (('hi', 1.), ('md', .5), ('lo', .3)):
    x = y = rowh = 0; MAXW = 1024 if tier == 'hi' else 512; pos = {}
    for k in KEYS:
        im, bb = ims[k]; w, h = max(1, round(im.width*s)), max(1, round(im.height*s))
        if x+w > MAXW: x = 0; y += rowh+2; rowh = 0
        pos[k] = (x, y, w, h); x += w+2; rowh = max(rowh, h)
    A = Image.new('RGBA', (MAXW, y+rowh))
    for k in KEYS:
        im, bb = ims[k]; X, Y, w, h = pos[k]; A.alpha_composite(im.resize((w, h), Image.LANCZOS), (X, Y))
    os.makedirs(os.path.join(DST, tier), exist_ok=True); p = os.path.join(DST, tier, 'nodeicons.webp'); A.save(p, quality=88, method=6)
    meta['t'][tier] = {'s': s, 'r': {k: list(pos[k]) for k in KEYS}, 'w': A.width, 'h': A.height}; meta['v'][tier] = __import__('hashlib').md5(open(p,'rb').read()).hexdigest()[:8]
for k in KEYS:
    im, bb = ims[k]; meta['k'][k] = [im.width, im.height, round(AX*PP-bb[0], 1), round(AY*PP-bb[1], 1)]
print(json.dumps(meta, separators=(',', ':')))
