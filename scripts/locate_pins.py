"""Gera data/mapa.json a partir do PDF oficial (renderizado a 72 dpi = coordenadas em pt).
Uso: python3 -I scripts/locate_pins.py sources/mapa.pdf /tmp/m/p-1.png /tmp/m/icons_raw.json /tmp/m/serv_raw.json
"""
import sys, re, json, subprocess, collections
import cv2, numpy as np

pdf, png, icons_raw, serv_raw = sys.argv[1:5]
X0, Y0, X1, Y1 = 180, 600, 6050, 2450          # pergaminho do mapa
W, H = X1 - X0, Y1 - Y0
nx = lambda x: round((x - X0) / W, 4)
ny = lambda y: round((y - Y0) / H, 4)

# ---- palavras com posição
html = subprocess.run(['pdftotext', '-bbox', pdf, '-'], capture_output=True, text=True).stdout
words = [(float(a), float(b), float(c), float(d), t) for a, b, c, d, t in
         re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<', html)]
words = [w for w in words if X0 < w[0] < X1 and Y0 < w[1] < Y1]

# rótulos de rua: "RUA" seguido de letra/número logo abaixo (vertical) ou ao lado (horizontal)
ruasH, ruasV, usados = collections.defaultdict(list), collections.defaultdict(list), set()
for i, (a, b, c, d, t) in enumerate(words):
    if t == 'RUA':
        for j, (a2, b2, c2, d2, t2) in enumerate(words):
            if j == i: continue
            if abs(a2 - a) < 4 and 0 < b - b2 < 30 and re.fullmatch(r'[A-O]', t2):   # vertical (letra acima, como no PDF)
                ruasV[t2].append((a + c) / 2); usados.add(j)
            elif abs(b2 - b) < 3 and 0 < a2 - c < 20 and re.fullmatch(r'\d', t2):
                ruasH['Rua ' + t2].append((b + d) / 2); usados.add(j)
    if t == 'EPIC' and i + 1 < len(words) and words[i + 1][4] == 'STREET':
        ruasH['Epic Street'].append((b + d) / 2)

pinos = collections.defaultdict(list)
for j, (a, b, c, d, t) in enumerate(words):
    if j in usados or not re.fullmatch(r'\d{1,2}', t): continue
    n = int(t)
    if 1 <= n <= 88:
        pinos[str(n)].append({'x': nx((a + c) / 2), 'y': ny((b + d) / 2)})

# ---- contorno da terra (areia + grama), sem pergaminho nem água
im = cv2.imread(png)[Y0:Y1, X0:X1]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
terra = ((s > 45) & ~((h > 80) & (h < 110))).astype(np.uint8) * 255
terra = cv2.morphologyEx(terra, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
terra = cv2.morphologyEx(terra, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
cs, _ = cv2.findContours(terra, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
c = max(cs, key=cv2.contourArea)
c = cv2.approxPolyDP(c, 12, True)[:, 0, :]
contorno = [[nx(x + X0), ny(y + Y0)] for x, y in c]

# ---- ícones
icones = {}
for k, lst in json.load(open(icons_raw)).items():
    p = lst[0]; icones[k] = {'x': nx(p['x']), 'y': ny(p['y'])}
for k, lst in json.load(open(serv_raw)).items():
    if k == 'fumantes': lst = lst[:1]
    lst = [p for p in lst if X0 < p['x'] < X1 and Y0 < p['y'] < Y1]
    if lst: icones[k] = [{'x': nx(p['x']), 'y': ny(p['y'])} for p in lst]
# guarda-volumes: lidos visualmente no mapa (o template não casa por causa do fundo escuro da legenda)
icones['guarda_volumes'] = [{'x': nx(x), 'y': ny(y)} for x, y in [(2840, 1944), (3444, 1882), (3960, 1882), (4483, 1883)]]

out = {
    'fonte': 'MAPA_SITE_CCXP_26.pdf', 'largura': W, 'altura': H,
    'contorno': contorno,
    'ruasH': [{'nome': k, 'y': ny(sum(v) / len(v))} for k, v in ruasH.items()],
    'ruasV': [{'nome': k, 'x': nx(sum(v) / len(v))} for k, v in sorted(ruasV.items())],
    'pinos': dict(sorted(pinos.items(), key=lambda kv: int(kv[0]))),
    'icones': icones,
}
json.dump(out, open('data/mapa.json', 'w'), ensure_ascii=False, indent=0)
print(len(out['pinos']), 'números;', len(contorno), 'pontos no contorno;', len(icones), 'tipos de ícone;',
      [r['nome'] for r in out['ruasH']], [r['nome'] for r in out['ruasV']])
