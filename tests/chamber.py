"""Check the real WebGL end wall (not the lite gallery approximation)."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("LOCAL_TEST_URL", "http://127.0.0.1:4173/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=[
        "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w,h in [(1440,900),(390,844)]:
        touch=w<500
        page=browser.new_page(viewport={"width":w,"height":h},has_touch=touch,is_mobile=touch)
        errors=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m:errors.append(m.text) if m.type=="error" and ("shader" in m.text.lower() or "webgl" in m.text.lower()) else None)
        page.route("**/api/*",lambda r:r.fulfill(status=503,json={}))
        page.goto(url)
        page.wait_for_selector(".stage.immersive",timeout=35000)
        page.wait_for_selector("#loading",state="hidden",timeout=12000)
        page.wait_for_function("document.querySelector('.webgl').dataset.wallReady==='true'")
        end=page.evaluate("document.querySelector('.hall').offsetHeight-document.querySelector('.stage').clientHeight")
        step=end/(page.locator(".rail a").count()+1)
        page.evaluate("(y)=>scrollTo({top:y,behavior:'instant'})",end-step*.57)
        page.wait_for_timeout(500)
        page.screenshot(path=f"/tmp/chamber-approach-{w}.jpg",type="jpeg",quality=88)
        page.evaluate("(y)=>scrollTo({top:y,behavior:'instant'})",end)
        page.wait_for_selector("#chamberControls")
        assert page.locator("#finale").count()==0
        assert not page.locator("#dragonWallPreview").is_visible()
        assert page.locator(".webgl").is_visible()
        page.wait_for_timeout(600)
        rect=page.locator(".webgl").bounding_box()
        assert rect["height"]>=h-3,(w,rect)
        page.screenshot(path=f"/tmp/chamber-before-{w}.jpg",type="jpeg",quality=88)
        if touch:page.touchscreen.tap(w*.39,h*.48)
        else:page.mouse.move(w*.39,h*.40)
        page.wait_for_function("document.querySelector('.webgl').dataset.wallHit==='true'")
        page.screenshot(path=f"/tmp/chamber-wall-{w}.jpg",type="jpeg",quality=90)
        page.locator("#inkToggle").click()
        assert page.locator("#inkToggle").get_attribute("aria-pressed")=="true"
        page.wait_for_timeout(400)
        page.screenshot(path=f"/tmp/chamber-color-{w}.jpg",type="jpeg",quality=90)
        page.locator("#inkToggle").click()
        assert page.locator("#inkToggle").get_attribute("aria-pressed")=="false"
        page.locator("#chamberControls a").click()
        page.wait_for_function("location.hash==='#work' && document.querySelector('#collection').getBoundingClientRect().top<innerHeight")
        page.wait_for_function("!document.body.classList.contains('at-dragon-wall')")
        assert not errors,errors
        page.close()
        print("PASS WebGL chamber",w,h)
    browser.close()
