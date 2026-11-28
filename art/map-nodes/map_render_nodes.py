# t248 driver: render the campaign-map settlement icons (one Blender run each) into out_map/<k>.png
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out_t267'); os.makedirs(OUT, exist_ok=True)
B = os.path.expanduser('~/tools/blender-4.2.3-linux-x64/blender')
KEYS = ['n_grain','n_timber','n_stone','n_iron','n_salt','n_horse','o_1b','o_1f','o_2b','o_2f','o_3b','o_3f']
W, H, AX, AY = 600, 460, 300, 280
def job(k):
    out = os.path.join(OUT, k+'.png')
    env = dict(os.environ, PLATE='vu:map_'+k, VW=str(W), VH=str(H), VAX=str(AX), VAY=str(AY), PP=os.environ.get('PP', '.5'), PS=os.environ.get('PS', '20'),
               OUT=out, VU_INKC='map', BTHREADS=os.environ.get('BT', '4'), SC='.8')
    t = time.time(); r = subprocess.run([B, '-b', '-P', os.path.join(HERE, 'vyards.py')], env=env, capture_output=True, text=True)
    ok = os.path.exists(out) and 'DONE' in r.stdout
    err = '' if ok else '\n'.join(l for l in (r.stdout+r.stderr).splitlines() if 'Error' in l or 'line' in l or 'rror' in l)[-900:]
    print('%s %s %.1fs %s' % ('OK' if ok else 'FAIL', k, time.time()-t, err), flush=True)
ks = sys.argv[1:] or KEYS
with ThreadPoolExecutor(int(os.environ.get('J', '2'))) as ex: list(ex.map(job, ks))
