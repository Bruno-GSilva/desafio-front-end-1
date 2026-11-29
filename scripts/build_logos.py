"""Baixa os logos da página oficial de marcas e liga cada um ao número do estande.
Uso: python3 -I scripts/build_logos.py data/logos-marcas.json /pasta/de/download"""
import sys, json, subprocess, os, pathlib
import cv2, numpy as np

logos = json.load(open(sys.argv[1])); tmp = pathlib.Path(sys.argv[2]); tmp.mkdir(exist_ok=True)
ESTANDE = {18:'3 Corações',19:'ADV Tattoo',20:'Albany',21:'BB Visa',24:'Fundación Mapfre',25:'Cup Noodles',26:'Dan dan dan',27:'Patties Burger',
 28:'Fanta',29:'Funko',30:'Honda',31:'Instituto Ayrton Senna',32:'Iron Studios',33:'JBL',34:'Jeep',36:'Lego',37:'Mentos',39:'Pokemon',41:'Pringles',
 42:'Rádio Disney',44:'Red Dragon',45:'Sato Company',46:'Seara',47:'Sebrae',48:'Sesi',49:'SOS Mata Atlântica',50:'SP Invisível',52:'Audible',
 53:'Amazon Prime',55:'Crunchyroll',56:'Garena',57:'HBO Max',58:'Paramount+',59:'Pokemon',60:'Warner Bros Pictures',
 61:'Editora Aleph',62:'Big Head',63:'Blokees',64:'Dark Lab',65:'Sylvanian Families',66:'Fandom Box',67:'Geekiosque',68:'Grok',69:'Hasbro',
 70:'Heineken Zero',71:'Sanrio',72:'Editora Jambô',73:'Editora JBC',74:'Krispy Kreme',79:'Mundo dos Colecionáveis',80:'Panini',81:'Piovesan',
 82:'Piticas',83:'Rovani Pops',84:'Shein',85:'Shopee',86:'The Blind Box',87:'Topps',88:'Zona Criativa',11:'Universidade Cruzeiro do Sul',13:'Universidade Cruzeiro do Sul'}
out_dir = pathlib.Path('public/data/logos'); out_dir.mkdir(parents=True, exist_ok=True)
feitos = {}
for n, marca in ESTANDE.items():
    url = logos.get(marca)
    if not url: print('sem logo:', n, marca); continue
    ext = url.rsplit('.', 1)[-1].lower(); bruto = tmp / f'{n}.{ext}'
    if not bruto.exists():
        r = subprocess.run(['curl', '-sSL', '-o', str(bruto), url], capture_output=True)
        if r.returncode: print('falhou', n, marca); continue
    png = tmp / f'{n}.png'
    if ext == 'svg': subprocess.run(['rsvg-convert', '-h', '240', '-o', str(png), str(bruto)], check=True)
    else: png = bruto
    im = cv2.imread(str(png), cv2.IMREAD_UNCHANGED)
    if im is None: print('ilegível', n, marca); continue
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGRA)
    if im.shape[2] == 3: im = cv2.cvtColor(im, cv2.COLOR_BGR2BGRA)
    a = im[..., 3]; ys, xs = np.where(a > 10)
    if len(xs): im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]   # corta a borda transparente
    k = min(1, 320 / im.shape[1], 140 / im.shape[0]); im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else im
    claro = float(np.mean(im[..., :3][im[..., 3] > 10])) > 170 if (im[..., 3] > 10).any() else False
    cv2.imwrite(str(out_dir / f'{n}.png'), im, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    feitos[str(n)] = {'logo': f'data/logos/{n}.png', 'marca': marca, 'claro': claro and n != 54}
mapa = json.load(open('data/mapa.json'))
for n, v in feitos.items(): mapa['nomes'][n].update(v)
json.dump(mapa, open('data/mapa.json', 'w'), ensure_ascii=False, indent=0)
print(len(feitos), 'logos;', sum(os.path.getsize(out_dir / f'{n}.png') for n in feitos) // 1024, 'KB')
