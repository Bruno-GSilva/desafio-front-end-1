import json, pathlib
import cv2, numpy as np
M = json.loads((pathlib.Path(__file__).parent.parent / 'data/mapa.json').read_text())

def dentro(p):
    c = np.array(M['contorno'], dtype=np.float32)
    return cv2.pointPolygonTest(c, (p['x'], p['y']), True) >= -0.02

def test_88_numeros():
    assert sorted(int(k) for k in M['pinos']) == list(range(1, 89))

def test_coordenadas_normalizadas():
    for lst in M['pinos'].values():
        for p in lst: assert 0 <= p['x'] <= 1 and 0 <= p['y'] <= 1
    for v in M['icones'].values():
        for p in (v if isinstance(v, list) else [v]): assert 0 <= p['x'] <= 1 and 0 <= p['y'] <= 1

def test_palcos_existem():
    for k in ['palco_thunder', 'palco_omelete', 'palco_blast', 'guilda', 'magic_market']: assert k in M['icones']

def test_estandes_dentro_do_contorno():
    for n in range(6, 89):
        for p in M['pinos'][str(n)]: assert dentro(p), (n, p)
