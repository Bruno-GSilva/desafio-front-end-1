import cv2, numpy as np, json
im = cv2.imread('/tmp/m/p-1.png')
MAP = (180, 600, 6050, 2450); F = 0.5
reg = cv2.resize(im[MAP[1]:MAP[3], MAP[0]:MAP[2]], None, fx=F, fy=F, interpolation=cv2.INTER_AREA)
S = {'banheiro':(160,245),'hidratacao':(746,425),'posto_medico':(942,425),'alimentacao':(160,605),'guarda_volumes':(355,425),
     'informacoes':(942,65),'achados_perdidos':(160,65),'acolhimento':(550,425),'banheiro_sem_genero':(1240,245),'atendimento':(550,65),
     'bilheteria':(355,245),'espaco_familia':(942,245),'descompressao':(355,605),'fumantes':(355,65)}
out = {}
for n,(cx,cy) in S.items():
    tpl = im[3350+cy-24:3350+cy+16, 3550+cx-20:3550+cx+20]
    hits = []
    for s in np.arange(0.5, 0.95, 0.05):
        t = cv2.resize(tpl, None, fx=s*F, fy=s*F, interpolation=cv2.INTER_AREA)
        r = cv2.matchTemplate(reg, t, cv2.TM_CCOEFF_NORMED)
        ys, xs = np.where(r >= 0.78)
        for y, x in zip(ys, xs): hits.append((float(r[y,x]), (x+t.shape[1]/2)/F+MAP[0], (y+t.shape[0]/2)/F+MAP[1]))
    hits.sort(reverse=True); picks=[]
    for h in hits:
        if all((h[1]-p[1])**2+(h[2]-p[2])**2 > 30**2 for p in picks): picks.append(h)
    out[n] = [dict(score=round(a,3), x=round(b), y=round(c)) for a,b,c in picks]
    print(n, len(picks), out[n][:3], flush=True)
json.dump(out, open('/tmp/m/serv_raw.json','w'))
