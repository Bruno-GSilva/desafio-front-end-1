import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(proxy={'server': __import__('os').environ['HTTPS_PROXY']})
        pg = await b.new_page(viewport={'width':1280,'height':900})
        await pg.goto('https://ccxp.com.br/programacao', wait_until='load', timeout=60000)
        await pg.wait_for_timeout(9000)
        open('prog_text.txt','w').write(await pg.inner_text('body'))
        await pg.screenshot(path='prog.png')
        await b.close()
asyncio.run(main())
