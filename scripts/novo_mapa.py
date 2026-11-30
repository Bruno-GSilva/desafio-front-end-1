"""Troca o fundo do mapa pelo mapa simplificado (mapa_ccxp_2026.pdf, de @luanamiyuki e @mamyn3rd).

Uso: python3 scripts/novo_mapa.py data/mapa_ccxp_2026.pdf
   grava em data/plano/ (mapa.json e mapa.jpg). Para ativar: cp data/plano/mapa.json data/mapa.json &&
   cp data/plano/mapa.jpg public/data/mapa.jpg && npm run build. Lê o data/mapa.json do mapa ILUSTRADO como origem.

- Gera public/data/mapa.jpg recortando o pavilhão do PDF (com legenda e crédito).
- Recalcula todas as posições de data/mapa.json no novo desenho:
  * estandes e áreas que têm nome no PDF vão para o centro do nome (tabela NOVOS, em px do PDF a 150 dpi);
  * o resto (banheiros, água, entradas…) é levado pela grade de ruas: as ruas A–O e Rua 4/Epic/Rua 2/Rua 1
    existem nos dois mapas, então cada eixo é convertido em partes lineares entre as ruas.
- Refaz a grade de onde dá para andar (`andar`): tudo o que é branco/cinza claro dentro do contorno do pavilhão.
"""
import base64, json, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

PDF = sys.argv[1]
# recorte do pavilhão no PDF a 150 dpi
X0, Y0, X1, Y1 = 30, 370, 1752, 880
LARG = 4096
ESC = LARG / (X1 - X0)
ALT = round((Y1 - Y0) * ESC)
nx = lambda px: round((px - X0) / (X1 - X0), 4)
ny = lambda py: round((py - Y0) / (Y1 - Y0), 4)

# ---- imagem
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['pdftoppm', '-r', str(150 * ESC), '-png', PDF, f'{d}/p'], check=True)
    im = Image.open(f'{d}/p-1.png').convert('RGB')
im = im.crop((round(X0 * ESC), round(Y0 * ESC), round(X0 * ESC) + LARG, round(Y0 * ESC) + ALT))
# tira o logo CCXP26 do canto (o app já tem nome); legenda e crédito ficam
ImageDraw.Draw(im).rectangle([round((40 - X0) * ESC), round((385 - Y0) * ESC), round((315 - X0) * ESC), round((455 - Y0) * ESC)], fill=(255, 255, 255))
import os; os.makedirs('data/plano', exist_ok=True)
im.save('data/plano/mapa.jpg', quality=88, optimize=True)

# ---- ruas no desenho novo (centro dos rótulos "RUA X" e das faixas)
NOVO_V = {'O': 430, 'N': 506, 'M': 577, 'L': 645.5, 'K': 715, 'J': 783, 'I': 851, 'H': 918.5, 'G': 984, 'F': 1079, 'E': 1173,
          'D': 1263, 'C': 1356, 'B': 1448, 'A': 1540}
NOVO_H = {'Rua 4': 549, 'Epic Street': 629.5, 'Rua 2': 708.5, 'Rua 1': 787.5}
CONTORNO = [(452, 838), (1707, 838), (1707, 438), (1660, 438), (1660, 381), (1305, 381), (1305, 481), (386, 481), (386, 541),
            (111, 541), (111, 602), (47, 602), (47, 727), (405, 727), (452, 773)]

# Centro do nome de cada estande/área no PDF (px a 150 dpi). Listas seguem a ordem dos pinos antigos.
NOVOS = {
    '6': [(152, 640)], '7': [(452, 508)], '9': [(152, 657)], '10': [(152, 675)], '11': [(152, 693)], '12': [(152, 711)],
    '14': [(1215, 656)], '15': [(642, 652)], '16': [(600, 578)], '17': [(527, 745)], '18': [(827, 655)], '19': [(666, 733)],
    '20': [(1206, 678)], '21': [(1307, 668)], '22': [(1110, 579)], '23': [(734, 678)], '24': [(758, 760)],
    '25': [(679, 510), (1110, 600)], '26': [(678, 600)], '27': [(690, 808)], '28': [(1043, 511)], '29': [(1042, 589)],
    '30': [(1149, 589)], '31': [(1559, 808)], '32': [(1122, 669)], '33': [(1054, 658)], '34': [(1188, 678)], '35': [(1225, 678)],
    '36': [(895, 600)], '37': [(1016, 658)], '38': [(1399, 590)], '39': [(747, 579)], '40': [(828, 808)], '41': [(908, 511)],
    '42': [(869, 577)], '43': [(1202, 511), (540, 668)], '44': [(814, 589)], '45': [(1005, 589)], '46': [(882, 658)],
    '47': [(937, 578)], '48': [(962, 578)], '49': [(1240, 808)], '51': [(870, 598)], '52': [(552, 578)], '53': [(1307, 589)],
    '54': [(1030, 679)], '55': [(1399, 669)], '56': [(609, 600)], '57': [(1445, 746)], '58': [(1491, 669)], '59': [(470, 668)],
    '60': [(1491, 590)], '61': [(734, 757)], '62': [(691, 735)], '63': [(802, 678)], '64': [(552, 598)], '65': [(747, 736)],
    '66': [(734, 655)], '67': [(690, 758)], '68': [(802, 655)], '69': [(950, 600), (1244, 678)], '70': [(833, 511)],
    '71': [(759, 655)], '72': [(827, 678)], '73': [(747, 600)], '74': [(1385, 511), (968, 511), (610, 511)], '75': [(643, 679)],
    '76': [(1330, 746)], '77': [(621, 578)], '78': [(1215, 578)], '79': [(665, 578)], '80': [(950, 668)], '81': [(662, 758)],
    '82': [(882, 679)], '83': [(690, 578)], '84': [(609, 656)], '85': [(895, 578)], '86': [(678, 659)], '87': [(1191, 599)],
    '88': [(759, 678)],
}
ICONES_NOVOS = {'artists_valley': (1021, 746), 'ccxp_store': (1283, 746), 'cosplay_universe': (340, 566), 'fotos_autografos': (1474, 431),
                'lounge_creators': (469, 589), 'magic_market': (152, 622), 'palco_blast': (1554, 431), 'palco_omelete': (1566, 628),
                'palco_omni': (238, 702), 'palco_thunder': (1645, 628)}

velho = json.load(open('data/mapa.json'))
assert velho.get('estilo') != 'plano', 'data/mapa.json já é o plano: rode a partir do mapa ilustrado'
vV = {r['nome']: r['x'] for r in velho['ruasV']}
vH = {r['nome']: r['y'] for r in velho['ruasH']}
# eixo x: ruas + âncoras de fora (Magic Market à esquerda, Thunder e estacionamento à direita)
ax = sorted([(vV[k], NOVO_V[k]) for k in NOVO_V] + [(0.0, 30), (0.079, 90), (0.1189, 152), (0.8467, 1645), (0.967, 1730), (1.0, 1755)])
ay = sorted([(vH[k], NOVO_H[k]) for k in NOVO_H] + [(0.0, 380), (0.2373, 490), (0.278, 510), (0.786, 830), (1.0, 875)])
conv = lambda p: {'x': nx(np.interp(p['x'], *zip(*ax))), 'y': ny(np.interp(p['y'], *zip(*ay)))}
ponto = lambda xy: {'x': nx(xy[0]), 'y': ny(xy[1])}

pinos = {}
for k, lista in velho['pinos'].items():
    novos = NOVOS.get(k)
    pinos[k] = [ponto(novos[i]) if novos and i < len(novos) else conv(p) for i, p in enumerate(lista)]
icones = {}
for k, v in velho['icones'].items():
    if isinstance(v, list): icones[k] = [conv(p) for p in v]
    else: icones[k] = ponto(ICONES_NOVOS[k]) if k in ICONES_NOVOS else conv(v)

contorno = [[nx(x), ny(y)] for x, y in CONTORNO]

# ---- onde dá para andar: claro e sem cor (ruas cinza e corredores brancos) dentro do contorno
CEL = 8
a = np.asarray(im).astype(int)
claro = (a.min(axis=2) > 150) & (a.max(axis=2) - a.min(axis=2) < 20)
gw, gh = LARG // CEL, ALT // CEL
anda = claro[:gh * CEL, :gw * CEL].reshape(gh, CEL, gw, CEL).mean(axis=(1, 3)) >= 0.6
viz = ndimage.uniform_filter(anda.astype(float), size=3, mode='constant')
anda = np.where(viz >= 0.6, True, np.where(viz <= 0.3, False, anda))
cont = Image.new('L', (gw, gh), 0)
ImageDraw.Draw(cont).polygon([(x * gw, y * gh) for x, y in contorno], fill=1)
dentro = ndimage.binary_erosion(np.asarray(cont).astype(bool), iterations=1)
anda &= dentro
rot, n = ndimage.label(anda)
anda = rot == (1 + int(np.argmax(ndimage.sum(anda, rot, range(1, n + 1)))))
# ---- portas: cada estande é um retângulo colorido no PDF. A porta é o meio de cada lado do PRÓPRIO
# retângulo que dá para a rua (sem cair em outro retângulo). Assim a linha nunca atravessa o vizinho.
import pdfplumber
S = 150 / 72
pg = pdfplumber.open(PDF).pages[0]
def cor_ok(c):
    return isinstance(c, (list, tuple)) and len(c) == 3 and (max(c) - min(c)) > 0.05
retang = [(r['x0'] * S, r['top'] * S, r['x1'] * S, r['bottom'] * S) for r in pg.rects + pg.curves if r.get('fill') and cor_ok(r.get('non_stroking_color'))]
retang = [r for r in retang if (r[2] - r[0]) * (r[3] - r[1]) < 300000]  # sem o fundo
dentro_de = lambda x, y, r, m=0: r[0] - m <= x <= r[2] + m and r[1] - m <= y <= r[3] + m
def anda_px150(x, y):
    cx, cy = int((x - X0) * ESC // CEL), int((y - Y0) * ESC // CEL)
    return 0 <= cx < gw and 0 <= cy < gh and anda[cy, cx] and not any(dentro_de(x, y, r) for r in retang)
portas, sem = [], []
alvos = [(k, p) for k, l in pinos.items() for p in l] + [(k, v) for k, v in icones.items() if not isinstance(v, list)]
for k, p in alvos:
    x, y = X0 + p['x'] * (X1 - X0), Y0 + p['y'] * (Y1 - Y0)
    cands = sorted([r for r in retang if dentro_de(x, y, r, 6)], key=lambda r: (r[2] - r[0]) * (r[3] - r[1]))
    for r in cands:
        # porta na frente do ponto (importa nos retângulos compridos: faixa de comida, Artists' Valley)
        mx, my = min(max(x, r[0] + 4), r[2] - 4), min(max(y, r[1] + 4), r[3] - 4)
        ok = [[nx(px), ny(py)] for px, py in ((mx, r[1] - 7), (mx, r[3] + 7), (r[0] - 7, my), (r[2] + 7, my)) if anda_px150(px, py)]
        if ok: portas.append({'x': p['x'], 'y': p['y'], 'portas': ok}); break
    else: sem.append(k)
print('portas para', len(portas), 'de', len(alvos), 'lugares; sem retângulo/porta:', sorted(set(sem)))
pack = lambda m: base64.b64encode(np.packbits(m.astype(np.uint8).ravel()).tobytes()).decode()

novo = {**velho, 'fonte': 'mapa_ccxp_2026.pdf (@luanamiyuki e @mamyn3rd)', 'largura': LARG, 'altura': ALT, 'contorno': contorno,
        'ruasH': [{'nome': k, 'y': ny(v)} for k, v in NOVO_H.items()],
        'ruasV': [{'nome': k, 'x': nx(NOVO_V[k])} for k in sorted(NOVO_V)],
        'pinos': pinos, 'icones': icones,
        # sem 'dentro': no mapa plano só se anda pelas ruas (o resto do pavilhão é estande)
        'andar': {'w': gw, 'h': gh, 'b64': pack(anda)},
        'portas': portas,
        'estilo': 'plano', 'fatorY': round(ALT / LARG, 3),
        'limites': {'portoes': ny(812), 'ruaTol': 0.04, 'vMin': ny(538), 'vMax': ny(798)}}
json.dump(novo, open('data/plano/mapa.json', 'w'), ensure_ascii=False)
print('imagem', LARG, 'x', ALT, '| grade', gw, 'x', gh, 'ruas', round(anda.mean() * 100, 1), '%')

# ---- conferência: pinos e ícones desenhados por cima, e a grade de andar
ver = im.copy().convert('RGBA'); dr = ImageDraw.Draw(ver)
over = Image.fromarray(np.kron(anda, np.ones((CEL, CEL))).astype(np.uint8) * 60).resize(ver.size)
ver = Image.composite(Image.new('RGBA', ver.size, (0, 160, 255, 255)), ver, over.point(lambda v: v)); dr = ImageDraw.Draw(ver)
for k, l in pinos.items():
    for p in l:
        x, y = p['x'] * LARG, p['y'] * ALT; dr.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(220, 0, 0)); dr.text((x + 10, y - 8), k, fill=(200, 0, 0))
for k, v in icones.items():
    for p in (v if isinstance(v, list) else [v]):
        x, y = p['x'] * LARG, p['y'] * ALT; dr.rectangle([x - 6, y - 6, x + 6, y + 6], fill=(0, 120, 0)); dr.text((x + 8, y + 2), k[:8], fill=(0, 100, 0))
ver.convert('RGB').save('/tmp/mapa_conferir.png')
