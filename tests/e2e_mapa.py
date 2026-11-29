def rodar(p, URL, ok):
    import os
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(URL + '#mapa'); pg.wait_for_selector('[data-view=mapa] canvas'); pg.wait_for_timeout(2500)
    cor = pg.evaluate("""() => { const c = document.querySelector('[data-view=mapa] canvas'); const g = c.getContext('webgl2') || c.getContext('webgl');
        const px = new Uint8Array(4); g.readPixels(c.width/2|0, c.height/2|0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [...px]; }""")
    ok(cor[:3] != [169, 207, 224] and sum(cor[:3]) > 0, f'mapa desenhado (pixel central {cor})')
    if os.environ.get('SHOTS'): pg.screenshot(path=os.environ['SHOTS'] + '/mapa.png')
    f1 = pg.evaluate('window.__mapaFrames'); pg.wait_for_timeout(500); f2 = pg.evaluate('window.__mapaFrames')
    ok(f2 > f1, 'mapa anima quando visível')
    pos = pg.evaluate("window.__mapaProjetar(35)")
    pg.mouse.click(pos['x'], pos['y']); pg.wait_for_timeout(300)
    ok(pg.locator('.detalhe', has_text='KFC').count() == 1, 'tocar no estande 35 abre KFC')
    pg.keyboard.press('Escape')
    pg.click('nav a[href="#hoje"]'); pg.wait_for_timeout(300)
    f3 = pg.evaluate('window.__mapaFrames'); pg.wait_for_timeout(500); f4 = pg.evaluate('window.__mapaFrames')
    ok(f3 == f4, 'mapa pausa fora da aba')
    pg.goto(URL + '#caca'); pg.wait_for_selector('.cartao'); pg.fill('#busca', 'Crunchyroll Station'); pg.wait_for_timeout(200)
    pg.locator('.cartao').first.click(); pg.click('.vermapa'); pg.wait_for_timeout(1500)
    ok(pg.evaluate("location.hash") == '#mapa', 'Ver no mapa leva ao mapa')
    ok(not erros, f'sem erros JS no mapa {erros[:2]}')
    b.close()
