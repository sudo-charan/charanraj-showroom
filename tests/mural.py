"""Exercise the lite gallery wall, scroll-driven divider, touch and reduced motion."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("LOCAL_TEST_URL", "http://127.0.0.1:4173/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--disable-gpu"])
    for width, height in [(1440, 900), (1920, 1080), (390, 844), (320, 568), (844, 390)]:
        touch = width < 500
        page = browser.new_page(viewport={"width":width,"height":height}, has_touch=touch, is_mobile=touch)
        errors=[]
        page.on("pageerror", lambda e:errors.append(str(e)))
        page.route("**/api/*", lambda r:r.fulfill(status=503,json={}))
        page.goto(url+"?lite=1")
        page.wait_for_selector(".rail a")
        page.evaluate("document.fonts.ready")
        page.evaluate("""() => scrollTo({top:document.querySelector('.hall').offsetHeight-document.querySelector('.stage').clientHeight,behavior:'instant'})""")
        controls=page.locator("#chamberControls")
        controls.wait_for()
        page.wait_for_function("Array.from(document.querySelectorAll('#dragonWallPreview img')).every(i=>i.complete&&i.naturalWidth>0)")
        assert controls.is_visible()
        assert page.locator("#finale").count()==0
        assert page.locator("body").evaluate("el=>el.classList.contains('at-dragon-wall')")
        assert page.locator("#mast").evaluate("el=>getComputedStyle(el).opacity")!="1" or page.locator("#mast").evaluate("el=>getComputedStyle(el).pointerEvents")=="none"
        mural=page.locator("#dragonWallPreview")
        box=mural.bounding_box()
        point=(box["x"]+box["width"]*.25, box["y"]+box["height"]*.43)
        if touch:page.touchscreen.tap(*point)
        else:page.mouse.move(*point)
        page.wait_for_function("""() => {let el=document.querySelector('#dragonWallPreview'); return Math.abs(parseFloat(el.style.getPropertyValue('--ink-x'))-25)<3}""")
        assert 39 < float(mural.evaluate("el=>parseFloat(el.style.getPropertyValue('--ink-y'))")) < 47
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        for el in controls.locator("a, button").all():
            rect=el.bounding_box()
            assert rect and rect['x']>=-1 and rect['y']>=-1 and rect['x']+rect['width']<=width+1 and rect['y']+rect['height']<=height+1,(width,height,rect,el.inner_text())
        page.screenshot(path=f"/tmp/mural-end-{width}.jpg",type="jpeg",quality=88)
        toggle=page.locator("#inkToggle")
        toggle.focus()
        page.keyboard.press("Enter")
        assert toggle.get_attribute("aria-pressed")=="true"
        assert mural.evaluate("el=>el.classList.contains('ink-all')")
        assert mural.locator(".ink-color").evaluate("el=>getComputedStyle(el).clipPath")=="none"
        assert not mural.locator(".ink-lens").is_visible()
        toggle.click()
        assert toggle.get_attribute("aria-pressed")=="false"
        assert mural.locator(".ink-lens").is_visible()
        assert mural.locator(".ink-color").evaluate("el=>getComputedStyle(el).clipPath")!="none"
        passage=page.locator("#inkPassage")
        passage.scroll_into_view_if_needed()
        page.wait_for_function("document.querySelector('#inkPassage').classList.contains('ink-visible')")
        page.wait_for_function("Array.from(document.querySelectorAll('#inkPassage img')).every(i=>i.complete&&i.naturalWidth>0)")
        first=passage.evaluate("el=>parseFloat(el.style.getPropertyValue('--ink-x'))")
        page.evaluate("scrollBy({top:120,behavior:'instant'})")
        page.wait_for_function("(first) => Math.abs(parseFloat(document.querySelector('#inkPassage').style.getPropertyValue('--ink-x'))-first)>1",arg=first)
        page.screenshot(path=f"/tmp/mural-passage-{width}.jpg",type="jpeg",quality=85)
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("getComputedStyle(document.querySelector('#inkPassage .ink-current')).display==='none'")
        page.locator("#recruiter").click()
        assert not passage.is_visible()
        assert not errors,errors
        page.close()
        print("PASS mural",width,height, "touch" if touch else "pointer")
    browser.close()
