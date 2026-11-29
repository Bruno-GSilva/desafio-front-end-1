import cv2, numpy as np, json, sys
im = cv2.imread('/tmp/m/p-1.png')
MAP = (180, 600, 6050, 2450)  # x0,y0,x1,y1 região do pergaminho (pts @72dpi)
names = ['artists_valley','ccxp_store','ccxplay','cosplay_universe','fotos_autografos','fotos_creators','guilda','lounge_creators','magic_market','palco_blast','palco_omelete','palco_omni','palco_thunder']
cx = [65,222,378,534,690,846,1002,1158,1314,1470,1626,1782,1937]
region = im[MAP[1]:MAP[3], MAP[0]:MAP[2]]
gray_r = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY)
out = {}
for n, c in zip(names, cx):
    x0 = 2450 + int((c-45)*1.8); x1 = 2450 + int((c+45)*1.8)
    tpl = im[2500+int(22*1.8):2500+int(120*1.8), x0:x1]
    best = []
    for s in np.arange(0.22, 0.6, 0.02):
        t = cv2.resize(tpl, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        r = cv2.matchTemplate(region, t, cv2.TM_CCOEFF_NORMED)
        ys, xs = np.where(r >= 0.62)
        for y, x in zip(ys, xs):
            best.append((float(r[y, x]), x + t.shape[1]/2 + MAP[0], y + t.shape[0]*0.45 + MAP[1], s))
    best.sort(reverse=True)
    picks = []
    for sc, x, y, s in best:
        if all((x-px)**2 + (y-py)**2 > 40**2 for _, px, py, _ in picks): picks.append((sc, x, y, s))
    out[n] = [dict(score=round(sc,3), x=round(x), y=round(y), s=round(s,2)) for sc, x, y, s in picks[:4]]
    print(n, out[n][:3])
json.dump(out, open('/tmp/m/icons_raw.json', 'w'))
