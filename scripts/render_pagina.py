import asyncio, os, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]; OUT = sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(proxy={'server': os.environ['HTTPS_PROXY']})
        pg = await b.new_page(viewport={'width':1280,'height':900})
        await pg.goto(URL, wait_until='load', timeout=90000)
        await pg.wait_for_timeout(8000)
        for btn in ['text=CONCORDO']:
            try: await pg.click(btn, timeout=2000)
            except: pass
        cliques = 0
        for _ in range(200):
            bt = pg.locator('text=/^\\s*CARREGAR MAIS\\s*$/i')
            n = await bt.count()
            vis = [i for i in range(n) if await bt.nth(i).is_visible()]
            if not vis: break
            try:
                await bt.nth(vis[0]).scroll_into_view_if_needed(); await bt.nth(vis[0]).click(timeout=5000)
            except Exception as e:
                print('erro', e); break
            cliques += 1
            await pg.wait_for_timeout(1500)
        print('cliques', cliques)
        open(OUT + '.txt','w').write(await pg.inner_text('body'))
        open(OUT + '.html','w').write(await pg.content())
        await b.close()
asyncio.run(main())
