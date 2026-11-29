# t267: campaign-map resource nodes and their post overlays, built in the same scene as map_icons.py (same camera, sun, ink,
# palette and plate: W x H game px with the node centre on (AX, AY)). Overlays are split into a back half (drawn under the node)
# and a front half (drawn over it) so palisades and walls wrap around the node with correct depth.
saltW = mt('msalt', '#f1efe6', rough=.6, noise=.25, nscale=30.); brine = mt('mbrine', '#8fb0b8', rough=.15, noise=.2, nscale=12.)
brineD = mt('mbrined', '#c9d6d2', rough=.3, noise=.3, nscale=16.); glow = mt('mglow', '#e07a2a', rough=.5, emit='#ff8a2a', estr=4.)
furn = brickmat('mfurn', '#8a5a44', '#7a4c38', '#5a3a2a', bw=.6, rh=.25, mscale=.04, bump=.4); pit = mt('mpit', '#3a2e22', rough=1.)
cutA = mt('mcutA', '#c2aa86', rough=.95, noise=.25, nscale=60.); cutB = mt('mcutB', '#a48c6c', rough=.95, noise=.25, nscale=60.); cutC = mt('mcutC', '#d6c3a0', rough=.9, noise=.2, nscale=60.)
spoil = soil('mspoil', '#7a6e5e', '#5e5446', '#8e826e', .5, 3.); hayM = mt('mhayn', '#c8a85a', rough=1., noise=.5, nscale=14.)
def stump(x, y, s=1.):
    X, Y = at(x, y); cone('stump', root, (X, Y, 0), (X, Y, .22*s), .13*s, .11*s, bark, seg=8); cone('stumpt', root, (X, Y, .22*s), (X, Y, .23*s), .11*s, .11*s, wood, seg=8)
def logpile(x, y, n=3, rows=2, L=.9):
    X, Y = at(x, y)
    for r in range(rows):
        for i in range(n-r): cone('lg', root, (X-L/2, Y+(i-(n-r-1)/2)*.2, .1+r*.17), (X+L/2, Y+(i-(n-r-1)/2)*.2, .1+r*.17), .09, .09, wood if (i+r) % 2 else bark, seg=8)
def hutroof(x, y, w=40, d=30, h=.7, roof='thatch'):
    hall(x-w/2, y-d/2, x+w/2, y+d/2, h, roof, wm=earthwall if roof == 'thatch' else plaster, wins=0)
def fencebox(x0, y0, x1, y1, step=16, h=.42, gap=None):
    pts = []
    for (ax, ay, bx, by) in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
        n = max(1, int(math.hypot(bx-ax, by-ay)/step))
        for i in range(n):
            px, py = ax+(bx-ax)*i/n, ay+(by-ay)*i/n
            if gap and abs(px-gap[0]) < gap[1] and abs(py-gap[2]) < 4: continue
            post(px, py, h, dwood, .03)
        if not (gap and ay == by and abs(ay-gap[2]) < 4): rail(ax, ay, bx, by, h*.7, wood, .02); rail(ax, ay, bx, by, h*.35, wood, .02)
def derrick(x, y, h=1.6):
    for (dx, dy) in ((-8, -6), (8, -6), (-8, 6), (8, 6)):
        X, Y = at(x+dx*.3, y+dy*.3); X2, Y2 = at(x+dx, y+dy); cone('dl', root, (X2, Y2, 0), (X, Y, h), .035, .03, dwood, seg=5)
    X, Y = at(x, y); box('dtop', root, (X, Y, h), (.4, .3, .06), dwood); torus('dwheel', root, (X, Y, h+.18), .16, .025, wood, rot=(1.5708, 0, 0))
    cone('drope', root, (X, Y, h), (X, Y, .1), .01, .01, ROPEm, seg=4)
def watch(x, y, h=1.5, w=18):
    for (dx, dy) in ((-1, -1), (1, -1), (-1, 1), (1, 1)): post(x+dx*w/2, y+dy*w/2, h, dwood, .04)
    X, Y = at(x, y); box('deck', root, (X, Y, h), ((w+6)/32., (w+6)/32., .07), wood)
    for (dx, dy, ex, ey) in ((-1, -1, 1, -1), (1, -1, 1, 1), (-1, 1, -1, -1)): rail(x+dx*w/2, y+dy*w/2, x+ex*w/2, y+ey*w/2, h+.3, wood, .02)
    for sgn in (1, -1):
        sl = box('wroof', root, (X, Y+sgn*(w/32.)/4, h+.62), ((w+10)/32., (w/32.)/2*1.3, .06), thatch); sl.rotation_euler = (sgn*math.radians(28), 0, 0)
def tent(x, y, s=1., m=None):
    X, Y = at(x, y); m = m or felt
    cone('tent', root, (X, Y, 0), (X, Y, .78*s), .5*s, .015, m, seg=4); G('tentd', x-3*s, y+11*s, x+3*s, y+12*s, dwood, h=.38*s)
def campfire(x, y):
    X, Y = at(x, y); ell('cf', root, (X, Y, .06), (.12, .12, .1), glow)
    for a in (0, 2.1, 4.2): cone('cfl', root, (X+math.cos(a)*.16, Y+math.sin(a)*.16, .02), (X-math.cos(a)*.05, Y-math.sin(a)*.05, .12), .025, .02, dwood, seg=4)
def ring_seg(cx, cy, rx, ry, a0, a1, n, h, m, gap=None):
    # palisade stakes on the ellipse between angles a0..a1 (radians; +y is toward the viewer)
    for i in range(n+1):
        a = a0+(a1-a0)*i/n
        if gap is not None and abs(((a-gap+3.1416) % 6.2832)-3.1416) < .26: continue
        x, y = cx+math.cos(a)*rx, cy+math.sin(a)*ry; X, Y = at(x, y)
        cone('pal', root, (X, Y, 0), (X, Y, h), .07, .07, m, seg=6); cone('palt', root, (X, Y, h), (X, Y, h+.2), .07, .0, m, seg=6)
    xs = [(cx+math.cos(a0+(a1-a0)*i/n)*rx, cy+math.sin(a0+(a1-a0)*i/n)*ry) for i in range(n+1)]
    for j in range(len(xs)-1):
        a = a0+(a1-a0)*(j+.5)/n
        if gap is not None and abs(((a-gap+3.1416) % 6.2832)-3.1416) < .3: continue
        rail(xs[j][0], xs[j][1], xs[j+1][0], xs[j+1][1], h*.7, dwood, .025)
def node_build(k):
    R = RR(hash(k) % 991)
    if k == 'n_grain':     # grain fields: farmhouse and barn among crop panels, threshing floor, stacks
        patch(170, 96, grassP)
        plot(CX-160, CY-80, CX-70, CY-20, cropY); plot(CX-60, CY-92, CX+40, CY-46, cropG); plot(CX+60, CY-86, CX+160, CY-30, cropY)
        plot(CX-170, CY+0, CX-90, CY+56, cropG); plot(CX+90, CY+6, CX+168, CY+60, cropG)
        th(CX-24, CY-12, 78, 42); th(CX+40, CY+20, 54, 32); hayst(CX+86, CY-6, .9); hayst(CX-80, CY+64, .75)
        X, Y = at(CX-10, CY+52); cone('thr', root, (X, Y, 0), (X, Y, .04), .8, .8, earth, seg=24); heap(CX-10, CY+52, .3, hayM, .25)
        tr(CX+150, CY-70, .8, seed=61); tr(CX-176, CY-40, .75, leafB, 62)
    elif k == 'n_timber':  # timber camp: standing pines behind, stumps, a sawpit with a log on trestles, log stacks and a hut
        patch(170, 96, grassP); patch(110, 60, earth, CX+10, CY+16)
        for (x, y, s, sd) in ((CX-150, CY-60, 1.1, 1), (CX-110, CY-90, 1.25, 2), (CX-60, CY-100, 1.15, 3), (CX+0, CY-96, 1.3, 4), (CX+60, CY-104, 1.2, 5), (CX+120, CY-84, 1.15, 6), (CX+160, CY-46, 1.05, 7), (CX-170, CY+0, .95, 8)):
            X, Y = at(x, y); cone('ptr', root, (X, Y, 0), (X, Y, .5*s), .09*s, .07*s, bark, seg=6)
            for j in range(3): cone('pc', root, (X, Y, .35*s+j*.38*s), (X, Y, .95*s+j*.38*s), (.55-.13*j)*s, .02, leafC if (sd+j) % 2 else leafA, seg=9)
        for (x, y) in ((CX-80, CY-30), (CX+90, CY-40), (CX-130, CY+40), (CX+140, CY+30), (CX+30, CY-60)): stump(x, y, 1.1)
        G('sawpit', CX-34, CY+4, CX+26, CY+30, pit, z=-.02, h=.03)
        for xx in (CX-28, CX+20): post(xx, CY+10, .5, dwood, .04); post(xx, CY+24, .5, dwood, .04)
        X0, Y0 = at(CX-46, CY+17); X1, Y1 = at(CX+40, CY+17); cone('sawlog', root, (X0, Y0, .58), (X1, Y1, .58), .13, .12, wood, seg=10)
        logpile(CX+86, CY+36, 4, 3, 1.1); logpile(CX-96, CY+12, 3, 2, 1.0); logpile(CX+30, CY+62, 3, 2, .9)
        hutroof(CX+100, CY-6, 46, 30, .75)
    elif k == 'n_stone':   # stone quarry: a stepped cut face in a rocky bank, loose blocks, a derrick crane and a cart path
        patch(170, 96, soilP); patch(130, 60, spoil, CX+0, CY+20)
        for (x0, x1, y0, y1, h, m) in ((-130, 130, -116, -84, 1.7, cutB), (-110, 110, -84, -58, 1.2, cutA), (-84, 84, -58, -36, .8, cutC), (-56, 50, -36, -18, .42, cutA)):
            G('cut', CX+x0, CY+y0, CX+x1, CY+y1, m, h=h)
            for xx in range(int(CX+x0)+18, int(CX+x1)-8, R.randint(26, 40)): G('crack', xx, CY+y1-1, xx+2, CY+y1+.5, pit, h=h*R.uniform(.5, .95))
        rocks(CX-60, CY-112, 3, 40, 68, .8); rocks(CX+70, CY-114, 3, 40, 69, .7)
        for xx in (CX-150, CX+40): tr(xx, CY-128, .7, leafC, int(xx))
        rocks(CX-160, CY-80, 7, 34, 63, 1.5); rocks(CX+160, CY-84, 7, 34, 64, 1.5); rocks(CX, CY-128, 8, 120, 70, 1.3)
        for i in range(7):
            x, y = CX+R.uniform(-120, 120), CY+R.uniform(4, 60); X, Y = at(x, y); s = R.uniform(.22, .34)
            box('blk', root, (X, Y, s/2), (s*1.4, s, s), R.choice([cutA, cutC, cutB]), rot=(0, 0, R.uniform(-.4, .4)))
        X, Y = at(CX+96, CY+10); cone('cr1', root, (X, Y, 0), (X, Y, 1.7), .05, .04, dwood, seg=6); cone('cr2', root, (X, Y, 1.5), (X-.9, Y-.6, 1.1), .03, .03, dwood, seg=5)
        cone('crr', root, (X-.9, Y-.6, 1.1), (X-.9, Y-.6, .45), .01, .01, ROPEm, seg=4); box('crb', root, (X-.9, Y-.6, .3), (.35, .28, .28), cutC)
        hutroof(CX-110, CY+40, 40, 28, .65)
    elif k == 'n_iron':    # iron mine: an adit with timber frame in a dark hill, spoil heap, a smelting furnace with glow, charcoal
        patch(170, 96, soilP); patch(90, 50, spoil, CX+60, CY+30)
        X, Y = at(CX-40, CY-92); ell('hill', root, (X, Y, 0), (3.6, 1.5, 1.7), rockd, seg=16, rings=8)
        ell('hill2', root, (X+2.0, Y-.4, 0), (2.2, 1.5, 1.1), rockm, seg=14, rings=7)
        G('aditc', CX-62, CY-46, CX-18, CY-38, spoil, h=.95); G('adit', CX-54, CY-38, CX-26, CY-35, coal, h=.72)
        for xx in (CX-56, CX-24): post(xx, CY-34, .8, dwood, .05)
        X, Y = at(CX-40, CY-34); box('lintel', root, (X, Y, .84), (1.25, .12, .1), dwood)
        X0, Y0 = at(CX-40, CY-30); X1, Y1 = at(CX+20, CY+40)
        for t in (.1, .3, .5, .7, .9): box('rail', root, (X0+(X1-X0)*t, Y0+(Y1-Y0)*t, .02), (.36, .05, .03), dwood, rot=(0, 0, math.atan2(Y1-Y0, X1-X0)+1.5708))
        heap(CX+66, CY+34, 1.0, spoil, .45); heap(CX+120, CY-8, .55, coal, .3)
        X, Y = at(CX+110, CY+40); cone('furn', root, (X, Y, 0), (X, Y, 1.25), .55, .32, furn, seg=14); cone('furnt', root, (X, Y, 1.25), (X, Y, 1.32), .32, .26, glow, seg=14)
        G('furnmouth', CX+104, CY+57, CX+116, CY+59, glow, h=.3); ell('smoke', root, (X+.05, Y-.1, 1.9), (.26, .22, .4), mt('msmk2', '#bdb6aa', rough=1.))
        hutroof(CX+150, CY-36, 44, 28, .65, 'grey'); logpile(CX-130, CY+40, 3, 2, .8)
    elif k == 'n_salt':    # salt works: a grid of evaporation pans, a brine well derrick, salt heaps and a boiling shed
        patch(176, 98, soilP)
        for r in range(3):
            for c in range(4):
                x0 = CX-170+c*62; y0 = CY-80+r*44; m = [brine, brineD, saltW][(r+c) % 3]
                G('panr', x0, y0, x0+56, y0+38, earth, h=.08); G('pan', x0+3, y0+3, x0+53, y0+35, m, z=.02, h=.07)
        derrick(CX+120, CY-56, 1.7)
        for (x, y, s) in ((CX+110, CY+36, 1.0), (CX+144, CY+56, .8), (CX+84, CY+66, .7)):
            X, Y = at(x, y); cone('salth', root, (X, Y, 0), (X, Y, .6*s), .45*s, .02, saltW, seg=14)
        hutroof(CX+150, CY-6, 48, 30, .7, 'grey'); X, Y = at(CX+150, CY+20); ell('steam', root, (X, Y, 1.4), (.24, .2, .32), mt('mstm', '#e8e6e0', rough=1.))
    elif k == 'n_horse':   # horse pasture: two corrals with a grazing herd, a stable shed, water trough and haystack
        patch(176, 98, grassP)
        fencebox(CX-160, CY-80, CX-10, CY+40, gap=(CX-85, 14, CY+40)); fencebox(CX+20, CY-60, CX+160, CY+30)
        for (hx, hy, n, sp, sd) in ((CX-86, CY-20, 6, 50, 65), (CX+90, CY-16, 4, 44, 66)):
            rr = RR(sd)
            for i in range(n): horse_mini(hx+rr.uniform(-sp, sp), hy+rr.uniform(-sp*.5, sp*.5), rr.uniform(.85, .95), rr.choice([coatB, coatD, coatW, coatG]), rr.uniform(0, 6.28), rr.random() < .5)
        th(CX+90, CY+70, 70, 36); G('trough', CX-40, CY+52, CX+0, CY+60, wood, h=.22); G('water', CX-38, CY+53, CX-2, CY+59, brine, z=.2, h=.03)
        hayst(CX-120, CY+70, .8); tr(CX+170, CY-70, .8, seed=67)
    # ---- post overlays (b = behind the node, f = in front)
    elif k == 'o_1b':      # outpost: a timber watch platform at the back right
        watch(CX+124, CY-74, 1.9, 22)
    elif k == 'o_1f':      # outpost: a field tent and campfire at the front left
        tent(CX-134, CY+56, 1.25); tent(CX-170, CY+28, 1.05, feltd); campfire(CX-100, CY+76)
    elif k == 'o_2b':      # stockade: back half of the palisade, a corner tower
        ring_seg(CX, CY-4, 196, 112, math.pi, 2*math.pi, 30, 1.0, wood); watch(CX-150, CY-80, 1.8, 20)
    elif k == 'o_2f':      # stockade: front half with the gate
        ring_seg(CX, CY-4, 196, 112, 0, math.pi, 30, 1.0, wood, gap=math.pi/2)
        for xx in (CX-22, CX+22): post(xx, CY+108, 1.35, dwood, .06)
        X, Y = at(CX, CY+108); box('gbar', root, (X, Y, 1.32), (1.6, .1, .1), dwood)
    elif k == 'o_3b':      # fort: back wall, back halves of the side walls, two corner towers
        x0, x1, y0, y1, t, h = CX-200, CX+200, CY-118, CY+102, 10, 1.05
        G('fwn', x0, y0, x1, y0+t, earthwall, h=h); G('fwwb', x0, y0, x0+t, CY-8, earthwall, h=h); G('fweb', x1-t, y0, x1, CY-8, earthwall, h=h)
        for (a, b, c, d) in ((x0-1, y0-1, x1+1, y0+t+1),): G('fwc', a, b, c, d, roofG, z=h, h=.1)
        for xx in range(int(x0)+6, int(x1)-6, 14): G('fcr', xx, y0+1, xx+7, y0+t-1, earthwall, z=h, h=.22)
        tower(x0+4, y0+4, 24, 1.7); tower(x1-4, y0+4, 24, 1.7)
    elif k == 'o_3f':      # fort: front wall with the gatehouse, front halves of the side walls, front corner towers
        x0, x1, y0, y1, t, h = CX-200, CX+200, CY-118, CY+102, 10, 1.05
        G('fwwf', x0, CY-8, x0+t, y1, earthwall, h=h); G('fwef', x1-t, CY-8, x1, y1, earthwall, h=h)
        G('fwsL', x0, y1-t, CX-24, y1, earthwall, h=h*.8); G('fwsR', CX+24, y1-t, x1, y1, earthwall, h=h*.8)
        for xx in list(range(int(x0)+6, int(CX)-30, 14))+list(range(int(CX)+30, int(x1)-6, 14)): G('fcr', xx, y1-t+1, xx+7, y1-1, earthwall, z=h*.8, h=.2)
        gatehouse(CX, y1-4, 48, 1.3); tower(x0+4, y1-4, 24, 1.5); tower(x1-4, y1-4, 24, 1.5)
    else:
        raise Exception('unknown node key '+k)
