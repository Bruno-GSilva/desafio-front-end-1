"""Teste de ponta a ponta. Uso: python3 tests/e2e.py [url]  (padrão: serve public/ em :8765)"""
import sys, subprocess, time, os, datetime
from playwright.sync_api import sync_playwright

URL = next((a for a in sys.argv[1:] if a.startswith('http')), None)
srv = None
if not URL:
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', 'public'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1); URL = 'http://localhost:8765/'
SHOTS = os.environ.get('SHOTS')
falhas = []
def ok(c, msg):
    if not c: falhas.append(msg); print('FALHOU:', msg)
    else: print('ok:', msg)

def fluxo_basico(p):
    b = p.chromium.launch(proxy=({'server': os.environ['HTTPS_PROXY']} if URL.startswith('https') else None)); ctx = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='America/Sao_Paulo')
    ctx.add_init_script("localStorage.setItem('cacador-tutorial-2','1');localStorage.setItem('cacador-teste','1');localStorage.setItem('cacador-sem-fim','1')")
    pg = ctx.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and erros.append(m.text))
    # relógio fixo: depois do horário as paradas vão para um bloco recolhido
    pg.clock.install(time=datetime.datetime(2026, 12, 3, 11, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=-3))))
    pg.goto(URL); pg.wait_for_selector('[data-view=hoje]')
    ok(pg.locator('[data-dia="03"][aria-pressed=true]').count() == 1, 'Hoje abre na quinta')
    primeiro = pg.locator('.parada .t').first.inner_text()
    pg.locator('.parada button.check').first.click(); pg.wait_for_timeout(200)
    ok(pg.locator('.parada .t').first.inner_text() != primeiro, 'check rápido no roteiro marca feito e avança')
    ok('1/' in pg.locator('#placar').inner_text(), 'placar conta o feito')
    ok(pg.evaluate("document.fonts.check('16px Overpass')"), 'fonte Overpass carregada')
    ok(pg.locator('.ondeestou [data-aqui]').count() == 1, 'Hoje tem o atalho Onde estou visível')
    if SHOTS: pg.screenshot(path=f'{SHOTS}/hoje.png', full_page=True)
    pg.click('nav a[href="#caca"]'); pg.wait_for_selector('[data-view=caca]')
    pg.fill('#busca', 'KFC'); pg.wait_for_timeout(200)
    ok(pg.locator('.cartao').count() == 1, 'busca KFC acha 1 cartão')
    if SHOTS: pg.fill('#busca', ''); pg.wait_for_timeout(100); pg.screenshot(path=f'{SHOTS}/caca.png'); pg.fill('#busca', 'KFC'); pg.wait_for_timeout(100)
    pg.locator('.cartao .abrir').first.click(); pg.wait_for_selector('.detalhe')
    if SHOTS: pg.screenshot(path=f'{SHOTS}/detalhe.png')
    pg.click('button[data-st=feito]')
    ok(pg.locator('button[data-st=feito][aria-pressed=true]').count() == 1, 'marca Feito')
    pg.reload(); pg.wait_for_selector('[data-view]')
    pg.goto(URL + '#caca'); pg.wait_for_selector('[data-view=caca]'); pg.fill('#busca', 'KFC'); pg.wait_for_timeout(200)
    ok(pg.locator('.cartao.feito').count() == 1, 'Feito continua após recarregar')
    pg.click('nav a[href="#palcos"]'); pg.wait_for_selector('[data-view=palcos]')
    pg.click('[data-dia="04"]'); pg.click('[data-palco=thunder]')
    linha = pg.locator('.sessao', has_text='Todd McFarlane'); linha.locator('button.estrela').click()
    linha.locator('button[data-modo=garantir]').click()
    if SHOTS: pg.screenshot(path=f'{SHOTS}/palcos.png')
    pg.click('nav a[href="#hoje"]'); pg.click('[data-dia="04"]')
    ok(pg.locator('.parada.painel', has_text='Todd McFarlane').count() == 1, 'Hoje mostra o bloco do painel garantido')
    larg = pg.evaluate('document.documentElement.scrollWidth')
    pg.set_viewport_size({'width': 360, 'height': 780}); pg.wait_for_timeout(200)
    for aba in ['#hoje', '#caca', '#palcos']:
        pg.goto(URL + aba); pg.wait_for_timeout(300)
        ok(pg.evaluate('document.documentElement.scrollWidth') <= 360, f'sem rolagem lateral em 360px ({aba})')
    ok(not erros, f'sem erros no console {erros[:3]}')
    b.close()

def offline(p):
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], proxy=({'server': os.environ['HTTPS_PROXY']} if URL.startswith('https') else None)); ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.add_init_script("localStorage.setItem('cacador-tutorial-2','1');localStorage.setItem('cacador-teste','1');localStorage.setItem('cacador-sem-fim','1')")
    pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_selector('[data-view=hoje]')
    pg.evaluate("navigator.serviceWorker.ready.then(() => true)"); pg.reload(); pg.wait_for_selector('[data-view=hoje]')
    pg.wait_for_function("navigator.serviceWorker.controller !== null", timeout=15000)
    pg.wait_for_timeout(1500)
    ctx.set_offline(True)
    pg.reload(); pg.wait_for_selector('[data-view=hoje]', timeout=10000)
    ok(pg.locator('.parada').count() > 5, 'offline: Hoje abre com o roteiro')
    pg.goto(URL + '#mapa'); pg.wait_for_selector('[data-view=mapa] canvas', timeout=10000); pg.wait_for_timeout(2000)
    ok(pg.evaluate("window.__mapaFrames") > 0, 'offline: mapa abre')
    ok(pg.evaluate("document.fonts.check('16px Overpass')"), 'offline: fontes locais')
    b.close()

def tutorial(p):
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], proxy=({'server': os.environ['HTTPS_PROXY']} if URL.startswith('https') else None))
    pg = b.new_page(viewport={'width': 390, 'height': 844}); erros = []
    pg.add_init_script("localStorage.setItem('cacador-sem-fim','1')")
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.goto(URL); pg.wait_for_selector('.tutorial', timeout=8000)
    ok(pg.locator('.tutorial .balao').count() == 1, 'tutorial aparece na primeira visita')
    if SHOTS: pg.wait_for_timeout(500); pg.screenshot(path=f'{SHOTS}/tutorial-1.png')
    passos = 0
    while pg.locator('.tutorial').count() and passos < 15:
        pg.click('.tutorial [data-tut=prox]'); pg.wait_for_timeout(700); passos += 1
        if SHOTS and passos == 4: pg.screenshot(path=f'{SHOTS}/tutorial-mapa.png')
    ok(pg.locator('.tutorial').count() == 0 and passos >= 5, f'tutorial vai até o fim ({passos} passos)')
    ok(pg.evaluate('location.hash') in ('#hoje', ''), 'tutorial termina na aba Hoje')
    pg.reload(); pg.wait_for_selector('[data-view=hoje]'); pg.wait_for_timeout(800)
    ok(pg.locator('.tutorial').count() == 0, 'tutorial não volta depois de visto')
    pg.click('[data-tutorial]'); pg.wait_for_timeout(500)
    ok(pg.locator('.tutorial').count() == 1, 'botão Ver tutorial reabre')
    pg.click('.tutorial [data-tut=pular]'); pg.wait_for_timeout(300)
    ok(pg.locator('.tutorial').count() == 0, 'Pular fecha o tutorial')
    pg.goto(URL + '#palcos'); pg.wait_for_selector('[data-view=palcos]'); pg.click('.estrela >> nth=0'); pg.wait_for_timeout(200)
    est = lambda: pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('cacador-ccxp26-v1')||'{}').estrelas||{}).length")
    ok(est() == 1, 'estrela marcada antes do reset')
    pg.click('[data-ajustes]'); pg.wait_for_selector('.ajustes')
    ok(pg.locator('.ajustes [data-bk=copiar]').count() == 1 and pg.locator('.backup').count() == 0, 'backup só nos ajustes')
    pg.click('.ajustes [data-reset=estrelas]'); pg.wait_for_timeout(200)
    ok(est() == 1, 'primeiro toque só pede confirmação')
    pg.click('.ajustes [data-reset=estrelas]'); pg.wait_for_timeout(300)
    ok(est() == 0 and pg.locator('.ajustes').count() == 0, 'segundo toque limpa as estrelas e fecha')
    ok(not erros, f'tutorial sem erros {erros[:2]}')
    b.close()

def agora(p):
    import datetime
    b = p.chromium.launch(proxy=({'server': os.environ['HTTPS_PROXY']} if URL.startswith('https') else None))
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='America/Sao_Paulo'); c.add_init_script("localStorage.setItem('cacador-tutorial-2','1');localStorage.setItem('cacador-teste','1');localStorage.setItem('cacador-sem-fim','1')")
    pg = c.new_page()
    pg.clock.install(time=datetime.datetime(2026, 12, 5, 16, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=-3))))
    pg.goto(URL); pg.wait_for_selector('[data-view=hoje]')
    ok(pg.locator('.agora-bloco', has_text='Guilda Quadrinhos').count() == 1, 'Acontecendo agora mostra a missão da Guilda em andamento')
    ok(pg.locator('.agora-bloco [data-lembrar]').count() >= 1, 'Acontecendo agora oferece Lembrar')
    if SHOTS: pg.screenshot(path=f'{SHOTS}/agora.png')
    b.close()

def fim(p):
    b = p.chromium.launch(proxy=({'server': os.environ['HTTPS_PROXY']} if URL.startswith('https') else None))
    c = b.new_context(viewport={'width': 360, 'height': 740}, timezone_id='America/Sao_Paulo'); pg = c.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.clock.install(time=datetime.datetime(2026, 12, 6, 19, 59, 40, tzinfo=datetime.timezone(datetime.timedelta(hours=-3))))
    pg.goto(URL); pg.wait_for_selector('[data-view=hoje]', timeout=8000)
    ok(pg.locator('.fim-aviso').count() == 0, 'antes das 20h de domingo o app abre normal')
    pg.clock.run_for(60000); pg.wait_for_selector('.fim-aviso', timeout=5000)
    ok(pg.locator('.abas').count() == 0 and 'Obrigado por usar o meu site da CCXP' in pg.inner_text('body'), 'às 20h de domingo vira só o aviso de agradecimento')
    pg.goto(URL + '#mapa'); pg.wait_for_selector('.fim-aviso', timeout=5000)
    ok(pg.get_attribute('.fim-tel', 'href') == 'https://wa.me/5585997489130', 'aviso tem o contato (85) 99748-9130')
    box = pg.locator('.fim-card').bounding_box(); ok(box and box['x'] >= 0 and box['x'] + box['width'] <= 360, 'aviso cabe em 360 px')
    if SHOTS: pg.screenshot(path=f'{SHOTS}/fim.png')
    ok(not erros, f'aviso sem erros {erros[:2]}')
    b.close()

with sync_playwright() as p:
    fim(p)
    agora(p)
    tutorial(p)
    fluxo_basico(p)
    offline(p)
    if 'mapa' in sys.argv or os.environ.get('E2E_MAPA'): __import__('sys').path.insert(0, __import__('os').path.dirname(__file__)) or __import__('e2e_mapa').rodar(p, URL, ok)
if srv: srv.terminate()
print('FALHAS:', len(falhas)); sys.exit(1 if falhas else 0)
