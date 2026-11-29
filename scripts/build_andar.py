"""Gera a grade de onde dá para andar (as ruas de terra do mapa oficial) e grava em mapa.json como `andar`.

Cada célula tem 8 px da textura (public/data/mapa.jpg). Uma célula é rua quando a maior parte dela tem a cor
de terra das ruas; um filtro de maioria tira os ícones e barracas pequenos que ficam em cima das ruas.
O caminho no app (guia.js) anda só por essas células, então não corta mais os quarteirões desenhados.
"""
import base64, json
import numpy as np
from PIL import Image
from scipy import ndimage

CEL = 8
im = np.asarray(Image.open('public/data/mapa.jpg').convert('RGB')).astype(int)
H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
terra = (r > 190) & (g > 165) & (b > 110) & (r - b > 40) & (r - b < 110) & (g < 235) & (r >= g + 8)

gw, gh = W // CEL, H // CEL
frac = terra[:gh * CEL, :gw * CEL].reshape(gh, CEL, gw, CEL).mean(axis=(1, 3))
anda = frac >= 0.45
# Filtro de maioria: tira pontinhos isolados e fecha furos de ícones em cima da rua.
viz = ndimage.uniform_filter(anda.astype(float), size=3, mode='constant')
anda = np.where(viz >= 0.6, True, np.where(viz <= 0.3, False, anda))
anda = ndimage.binary_closing(anda, structure=np.ones((3, 3)), iterations=1)
# Fica só com a maior região conectada (o pavilhão), sem pedaços soltos fora dele.
rot, n = ndimage.label(anda)
tam = ndimage.sum(anda, rot, range(1, n + 1))
anda = rot == (1 + int(np.argmax(tam)))

# Dentro do pavilhão (contorno do mapa): dá para atravessar praças e gramados, mas custa mais que a rua.
from PIL import ImageDraw
m0 = json.load(open('data/mapa.json'))
cont = Image.new('L', (gw, gh), 0)
ImageDraw.Draw(cont).polygon([(x * gw, y * gh) for x, y in m0['contorno']], fill=1)
dentro = ndimage.binary_erosion(np.asarray(cont).astype(bool), iterations=1)
anda &= dentro
pack = lambda a: base64.b64encode(np.packbits(a.astype(np.uint8).ravel()).tobytes()).decode()
andar = {'w': int(gw), 'h': int(gh), 'b64': pack(anda), 'dentro': pack(dentro)}
print('grade', gw, 'x', gh, 'ruas', round(anda.mean() * 100, 1), '%', len(andar['b64']) // 1024, 'KB')

for caminho, ind in (('data/mapa.json', 0), ('public/data/mapa.json', None)):
    m = json.load(open(caminho))
    m['andar'] = andar
    json.dump(m, open(caminho, 'w'), ensure_ascii=False, indent=ind, separators=None if ind is not None else (',', ':'))

Image.fromarray((anda * 255).astype(np.uint8)).resize((gw * 2, gh * 2), Image.NEAREST).save('/tmp/andar.png')
