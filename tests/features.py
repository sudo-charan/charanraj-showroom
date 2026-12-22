"""Run against a local production build, with public data mocked."""
import os
from playwright.sync_api import sync_playwright

url=os.environ.get('LOCAL_TEST_URL','http://127.0.0.1:4173/')
def mock(route):
    if route.request.url.endswith('/activity'):
        return route.fulfill(json=[['2026-12-19',2],['2026-12-20',0]])
    if route.request.url.endswith('/repos'):
        return route.fulfill(json=[{'name':'example','stars':2,'forks':1}])
    return route.fulfill(status=503,json={})

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-gpu'])
    for w,h in [(320,568),(1366,840),(390,844)]:
        page=b.new_page(viewport={'width':w,'height':h})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(8000)
        page.route('**/api/*',mock)
        page.goto(url+'showroom/?lite=1')
        page.add_style_tag(content=':root{scroll-behavior:auto}')
        page.wait_for_selector('.tile')
        page.evaluate("document.fonts.ready")
        def check(label):
            if os.getenv('CAPTURE'):
                page.screenshot(path=os.path.join(os.getenv('CAPTURE'),label+str(w)+'.png'))
            assert page.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth)"),label
            assert not errors,errors
        page.wait_for_timeout(1100)
        check('front')
        page.click('#tour')
        page.click('#pause')
        assert page.locator('#pause').inner_text()=='Resume'
        page.click('#pause')
        page.wait_for_function("document.querySelector('#guide span').innerText.includes('GuardGPT')")
        page.click('#stop')
        page.keyboard.press('Control+k')
        page.select_option('#theme','modern')
        page.select_option('#light','day')
        check('palette')
        page.fill('#query','compare')
        page.keyboard.press('Enter')
        page.select_option('.comparison select >> nth=0','studio')
        page.select_option('.comparison select >> nth=1','study')
        assert 'React' in page.locator('.comparison>p').inner_text()
        check('comparison')
        page.keyboard.press('Escape')
        page.click('#education button')
        page.click('.route button:last-of-type')
        assert 'Elevate' in page.locator('.milestone').inner_text()
        check('journey')
        page.keyboard.press('Escape')
        page.click('#card')
        page.wait_for_function("document.querySelector('.digital img').naturalWidth>0")
        check('card')
        with page.expect_download() as download:
            page.click('.digital a')
        assert b'BEGIN:VCARD' in download.value.path().read_bytes()
        page.keyboard.press('Escape')
        page.locator('#activity').scroll_into_view_if_needed()
        page.wait_for_selector('#calendar span')
        assert '2 stars' in page.inner_text('#stats')
        page.locator('.resume').first.click()
        page.wait_for_selector('#paper canvas')
        page.keyboard.press('Escape')
        page.locator('.tile').first.click()
        page.click('#caseLink')
        for current in ['vibin','guard','studio','search','study']:
            page.wait_for_url('**/projects/'+current+'/')
            page.wait_for_selector('.chapter')
            page.evaluate('document.fonts.ready')
            assert page.locator('.lead h1').is_visible()
            check(current)
            page.click('.following')
        assert page.url.endswith('/projects/vibin/')
        page.close()
        print('PASS',w,h)
    b.close()
