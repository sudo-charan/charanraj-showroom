"""Check museum navigation with and without WebGL."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    for w,h,flat in [(320,568,True),(844,390,True),(390,840,False),(1200,760,False)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
        page.set_default_timeout(90000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        if flat:
            page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        if os.getenv('SNAPSHOT'):
            page.route('**/api/content',lambda r:r.fulfill(json=json.load(open(os.environ['SNAPSHOT']))))
        page.goto(os.getenv('LOCAL_TEST_URL','http://127.0.0.1:4173/')+'museum.html')
        page.wait_for_selector('#loading',state='hidden')
        assert page.locator('#fx').is_visible()!=flat
        def snap(n):
            if os.getenv('CAPTURE'):
                page.screenshot(path=os.path.join(os.environ['CAPTURE'],f'mus{w}-{n}.jpg'))
        page.wait_for_timeout(900)
        snap(0)
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        page.keyboard.press("ArrowRight")
        name=page.inner_text('#name')
        page.locator('#rooms button').last.click()
        page.wait_for_timeout(650)
        snap(1)
        page.locator('#rooms button').first.click()
        assert page.inner_text('#name')==name
        page.click('#help')
        page.keyboard.press("ArrowRight")
        assert page.inner_text('#name')==name
        page.keyboard.press("Escape")
        if not flat:
            page.click('#move')
            page.wait_for_selector('#pad')
            page.click('#move')
            page.click('#reset')
            page.keyboard.down('w')
            page.wait_for_timeout(200)
            page.keyboard.up('w')
            page.click('#reset')
        page.click('#prev')
        assert page.locator('#stops button').first.get_attribute('aria-current')=='step'
        assert not errors,errors
        print('PASS',w,h)
        page.close()
    browser.close()
