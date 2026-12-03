"""Troca o fundo do mapa pelo "Mapa simplificado" do GA ao Quadrado (data/ga/*.pdf, não oficial).

Uso: python3 scripts/mapa_ga.py data/ga/MAPA_GA_AO_QUADRADO_CCXP26_A3.pdf
   lê o mapa ILUSTRADO de data/ilustrado/mapa.json (origem das posições) e grava data/mapa.json e
   public/data/mapa.jpg. Para voltar ao ilustrado: cp data/ilustrado/mapa.json data/mapa.json &&
   cp data/ilustrado/mapa.jpg public/data/mapa.jpg && npm run build.

- O PDF é uma imagem de 300 dpi. Recorta o pavilhão (coordenadas "pav" = px da página a 300 dpi menos PAV0).
- Estandes e áreas vão para o centro do nome no desenho novo (tabela NOVOS, em px "pav").
- O resto (banheiros, água, entradas…) é levado pela grade de ruas: ruas A–O e as 4 avenidas existem nos
  dois mapas, então cada eixo é convertido em partes lineares entre elas.
- Onde dá para andar: a cor cinza das ruas (com os rótulos brancos em cima fechados).
"""
import base64, json, subprocess, sys, tempfile
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

PDF = sys.argv[1]
PAV0 = (60, 1060)            # canto do recorte na página a 300 dpi
PW, PH = 4880, 1480          # tamanho do recorte em px "pav"
LARG = 4096
ESC = LARG / PW
ALT = round(PH * ESC)
nx = lambda px: round(px / PW, 4)
ny = lambda py: round(py / PH, 4)

with tempfile.TemporaryDirectory() as d:
    subprocess.run(['pdftoppm', '-r', '300', '-png', PDF, f'{d}/p'], check=True)
    pag = Image.open(f'{d}/p-1.png').convert('RGB')
pav = pag.crop((PAV0[0], PAV0[1], PAV0[0] + PW, PAV0[1] + PH))
a = np.asarray(pav).astype(int)

# ---- ruas no desenho novo (centro das faixas cinza, medido na imagem)
NOVO_V = {'O': 385, 'N': 630, 'M': 751, 'L': 984, 'K': 1220, 'J': 1504, 'I': 1789, 'H': 2109, 'G': 2431, 'F': 2690,
          'E': 3011, 'D': 3331, 'C': 3591, 'B': 3851, 'A': 4126}
NOVO_H = {'Avenida 4': 608, 'Avenida 3': 799, 'Avenida 2': 989, 'Avenida 1': 1190}
VELHO_H = {'Avenida 4': 'Rua 4', 'Avenida 3': 'Epic Street', 'Avenida 2': 'Rua 2', 'Avenida 1': 'Rua 1'}

# centro do nome de cada estande/área (px pav); listas na ordem dos pinos antigos
NOVOS = {
    '6': [(180, 747)], '7': [(755, 487)], '9': [(180, 775)], '10': [(180, 803)], '11': [(180, 831)], '12': [(180, 859)],
    '13': [(475, 565)], '14': [(3145, 867)], '15': [(945, 934)], '16': [(822, 663)], '17': [(847, 1053)], '18': [(1713, 866)],
    '19': [(1053, 1040)], '20': [(3140, 917)], '21': [(3466, 901)], '22': [(2811, 666)], '23': [(1300, 933)],
    '24': [(1415, 1099)], '25': [(1095, 405), (2812, 730)], '26': [(1102, 738)], '27': [(1036, 1239)], '28': [(2608, 556)],
    '29': [(2608, 723)], '30': [(2950, 695)], '31': [(4270, 1240)], '32': [(2851, 902)], '33': [(2613, 870)],
    '34': [(3068, 951)], '35': [(3210, 951)], '36': [(2022, 738)], '37': [(2507, 870)], '38': [(3721, 698)],
    '39': [(1357, 662)], '40': [(1413, 1153)], '41': [(2200, 550)], '42': [(1880, 660)], '43': [(3065, 556), (706, 900)],
    '44': [(1620, 695)], '45': [(2496, 663)], '46': [(1943, 870)], '47': [(2206, 666)], '48': [(2344, 666)],
    '49': [(3165, 1225)], '50': [(2046, 1220)], '51': [(1880, 717)], '52': [(690, 650)], '53': [(3462, 701)],
    '54': [(2561, 936)], '55': [(3725, 901)], '56': [(868, 738)], '57': [(3866, 1072)], '58': [(3981, 901)],
    '59': [(470, 900)], '60': [(3981, 701)], '61': [(1300, 1099)], '62': [(1150, 1040)], '63': [(1585, 934)],
    '64': [(690, 738)], '65': [(1363, 1040)], '66': [(1300, 867)], '67': [(1147, 1090)], '68': [(1572, 867)],
    '69': [(2266, 733), (3280, 917)], '70': [(1781, 550)], '71': [(1413, 867)], '72': [(1710, 933)],
    '73': [(1357, 730)], '74': [(3645, 550), (2428, 550), (922, 550)], '75': [(1163, 934)], '76': [(3531, 1070)],
    '77': [(915, 645)], '78': [(3160, 666)], '79': [(1045, 677)], '80': [(2266, 901)], '81': [(1056, 1138)],
    '82': [(1943, 933)], '83': [(1170, 640)], '84': [(868, 867)], '85': [(2020, 678)], '86': [(1103, 867)],
    '87': [(3105, 730)], '88': [(1413, 933)],
}
ICONES_NOVOS = {'artists_valley': (2370, 1085), 'ccxp_store': (3392, 1070), 'ccxplay': (620, 900),
                'cosplay_universe': (665, 565), 'fotos_autografos': (3935, 180), 'fotos_creators': (589, 695),
                'lounge_creators': (495, 695), 'magic_market': (180, 720), 'palco_blast': (4130, 180),
                'palco_omelete': (4276, 735), 'palco_omni': (280, 945), 'palco_thunder': (4604, 670)}

# serviços e entradas do desenho novo, em px da imagem final (4096 de largura)
SERVICOS = {
    'banheiro': [(124, 550), (1814, 306), (644, 916), (1426, 1056), (2088, 1034), (2514, 306), (2902, 306), (3018, 90),
                 (4008, 140), (2838, 1030), (3250, 1030), (3650, 1030), (3998, 790)],
    'hidratacao': [(176, 490), (2208, 1056), (2808, 994), (3318, 1054)],
    'posto_medico': [(50, 550), (2824, 306)],
    'alimentacao': [(1054, 420), (1660, 420), (2718, 420), (444, 840), (1050, 1040), (2192, 1020), (3158, 1030), (3712, 1000)],
    'informacoes': [(3738, 966), (2044, 1030)],
    'achados_perdidos': [(2088, 1110)], 'acolhimento': [(2088, 1156)], 'espaco_familia': [(2098, 1210)],
    'guarda_volumes': [(2748, 1110), (3318, 1000), (1824, 1110)],
    'fumantes': [(2248, 306)], 'descompressao': [(70, 830)],
}
ENTRADAS = {'1': [(3474, 1040)], '2': [(2508, 1040), (2964, 1040)], '3': [(3832, 1040)]}
img = lambda xy: {'x': round(xy[0] / LARG, 4), 'y': round(xy[1] / ALT, 4)}

velho = json.load(open('data/ilustrado/mapa.json'))
assert velho.get('estilo') is None, 'origem precisa ser o mapa ilustrado'
vV = {r['nome']: r['x'] for r in velho['ruasV']}
vH = {r['nome']: r['y'] for r in velho['ruasH']}
oi = velho['icones']
# eixos: ruas + âncoras fora delas (áreas do lado esquerdo e os palcos da direita)
ax = sorted([(vV[k], NOVO_V[k]) for k in NOVO_V] + [(0.0, 0), (oi['magic_market']['x'], 180),
            (oi['palco_omelete']['x'], 4276), (oi['palco_thunder']['x'], 4604), (1.0, PW)])
ay = sorted([(vH[VELHO_H[k]], NOVO_H[k]) for k in NOVO_H] + [(0.0, 0), (oi['fotos_autografos']['y'], 180), (1.0, PH)])
conv = lambda p: {'x': nx(np.interp(p['x'], *zip(*ax))), 'y': ny(np.interp(p['y'], *zip(*ay)))}
ponto = lambda xy: {'x': nx(xy[0]), 'y': ny(xy[1])}

pinos = {}
for k, lista in velho['pinos'].items():
    novos = NOVOS.get(k)
    pinos[k] = [ponto(novos[i]) if novos and i < len(novos) else conv(p) for i, p in enumerate(lista)]
for k, l in ENTRADAS.items(): pinos[k] = [img(p) for p in l]
icones = {}
for k, v in oi.items():
    if isinstance(v, list): icones[k] = [img(p) for p in SERVICOS[k]] if k in SERVICOS else [conv(p) for p in v]
    else: icones[k] = ponto(ICONES_NOVOS[k]) if k in ICONES_NOVOS else conv(v)

# ---- pavilhão (contorno): tudo o que não é o fundo creme do papel
fundo = (a.min(axis=2) > 236) & (a.max(axis=2) - a.min(axis=2) < 16) & (a[..., 2] < 250)
papel = (a[..., 0] > 244) & (a[..., 1] > 240) & (a[..., 2] > 225) & (a[..., 0] - a[..., 2] > 3)
pavm = ~papel
pavm = ndimage.binary_opening(pavm, iterations=3)
rot, n = ndimage.label(pavm)
pavm = rot == (1 + int(np.argmax(ndimage.sum(pavm, rot, range(1, n + 1)))))
pavm = ndimage.binary_fill_holes(ndimage.binary_closing(pavm, iterations=8))
cs, _ = cv2.findContours(pavm.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
c = max(cs, key=cv2.contourArea)
c = cv2.approxPolyDP(c, 6, True)[:, 0, :]
contorno = [[nx(x), ny(y)] for x, y in c]

# ---- onde dá para andar: cinza das ruas; rótulos brancos sobre a rua fecham com o filtro de maioria
CEL = 8
rua = (np.abs(a[..., 0] - 228) < 9) & (np.abs(a[..., 1] - 228) < 9) & (np.abs(a[..., 2] - 216) < 9)
rotulo = (a.min(axis=2) > 245) | (a.max(axis=2) < 90)          # caixinha branca e letra preta
img_s = np.asarray(pav.resize((LARG, ALT), Image.LANCZOS)).astype(int)
rua_s = cv2.resize(rua.astype(np.uint8), (LARG, ALT), interpolation=cv2.INTER_AREA) > 0
rot_s = cv2.resize(rotulo.astype(np.uint8), (LARG, ALT), interpolation=cv2.INTER_AREA) > 0
gw, gh = LARG // CEL, ALT // CEL
blk = lambda m: m[:gh * CEL, :gw * CEL].reshape(gh, CEL, gw, CEL).mean(axis=(1, 3))
fr, fl = blk(rua_s), blk(rot_s)
anda = fr >= 0.5
# célula de rótulo cercada de rua vira rua (letras de "AVENIDA 3", "RUA I" em cima do chão)
viz = ndimage.uniform_filter(anda.astype(float), size=5, mode='constant')
anda |= (fl > 0.2) & (fr > 0.05) & (viz >= 0.45)
viz = ndimage.uniform_filter(anda.astype(float), size=3, mode='constant')
anda = np.where(viz >= 0.67, True, np.where(viz <= 0.3, False, anda))
rot, n = ndimage.label(anda)
anda = rot == (1 + int(np.argmax(ndimage.sum(anda, rot, range(1, n + 1)))))

pack = lambda m: base64.b64encode(np.packbits(m.astype(np.uint8).ravel()).tobytes()).decode()
novo = {**velho, 'fonte': 'Mapa simplificado GA ao Quadrado (não oficial)', 'largura': LARG, 'altura': ALT,
        'contorno': contorno,
        'ruasH': [{'nome': k, 'y': ny(v)} for k, v in NOVO_H.items()],
        'ruasV': [{'nome': k, 'x': nx(NOVO_V[k])} for k in sorted(NOVO_V)],
        'pinos': pinos, 'icones': icones,
        'andar': {'w': gw, 'h': gh, 'b64': pack(anda)},
        # 3D normal (hastes, 2D/3D); a rota anda só pela rua cinza, saindo pela porta do estande
        'soRua': True, 'fatorY': round(ALT / LARG, 3),
        'limites': {'portoes': ny(1235), 'ruaTol': 0.04, 'vMin': ny(560), 'vMax': ny(1170)}}
json.dump(novo, open('data/mapa.json', 'w'), ensure_ascii=False)

# ---- imagem: o pavilhão com o crédito do autor do mapa
im = pav.resize((LARG, ALT), Image.LANCZOS)
dr = ImageDraw.Draw(im)
try: fonte = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
except OSError: fonte = ImageFont.load_default()
dr.text((24, 18), 'Mapa: GA ao Quadrado (não oficial, sujeito a alterações)', fill=(90, 80, 60), font=fonte)
im.save('public/data/mapa.jpg', quality=86, optimize=True)
print('imagem', LARG, 'x', ALT, '| grade', gw, 'x', gh, 'ruas', round(anda.mean() * 100, 1), '% | contorno', len(contorno), 'pontos')

# ---- conferência: grade de andar em azul, pinos em vermelho, ícones em verde
ver = im.convert('RGBA')
over = Image.fromarray((np.kron(anda, np.ones((CEL, CEL))) * 90).astype(np.uint8)).resize(ver.size)
ver = Image.composite(Image.new('RGBA', ver.size, (0, 140, 255, 255)), ver, over)
dr = ImageDraw.Draw(ver)
dr.line([(x * LARG, y * ALT) for x, y in contorno + [contorno[0]]], fill=(255, 0, 255), width=4)
for k, l in pinos.items():
    for p in l:
        x, y = p['x'] * LARG, p['y'] * ALT; dr.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(220, 0, 0)); dr.text((x + 10, y - 8), k, fill=(200, 0, 0), font=ImageFont.load_default())
for k, v in icones.items():
    for p in (v if isinstance(v, list) else [v]):
        x, y = p['x'] * LARG, p['y'] * ALT; dr.rectangle([x - 6, y - 6, x + 6, y + 6], fill=(0, 140, 0))
ver.convert('RGB').save('/tmp/mapa_conferir.png')
