"""Gallery travel, keyboard, ending, and layout checks."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("LOCAL_TEST_URL", "http://127.0.0.1:4173/")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-gpu"])
    for w,h in [(1440,900),(390,844),(320,568),(844,390)]:
        page = b.new_page(viewport={"width":w,"height":h})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.route("**/api/*",lambda r:r.fulfill(status=503,json={}))
        page.goto(url+"?lite=1")
        page.wait_for_selector(".rail a")
        step=page.evaluate("(document.querySelector('.hall').offsetHeight-document.querySelector('.stage').clientHeight)/(document.querySelectorAll('.rail a').length+1)")
        page.mouse.move(w/2,h/2)
        page.mouse.wheel(0,100)
        page.wait_for_timeout(850)
        partial=page.evaluate("scrollY")
        assert 0.04*step<partial<0.30*step,(w,partial,step)
        # A large burst is limited, but it does not snap automatically to an exhibit.
        page.evaluate("""() => {
            for (let i=0;i<24;i++) window.dispatchEvent(new WheelEvent('wheel',{deltaY:3000,cancelable:true}));
        }""")
        page.wait_for_timeout(1950)
        burst=page.evaluate("scrollY")
        assert partial<burst<partial+.52*step,(w,burst,step)
        page.mouse.wheel(0,-100)
        page.wait_for_timeout(850)
        assert page.evaluate("scrollY")<burst
        page.locator(".rail a").first.click()
        page.wait_for_timeout(1700)
        assert abs(page.evaluate("scrollY")-step)<3,(w,page.evaluate("scrollY"),step)
        assert page.locator("#placard").is_visible()
        assert page.locator("#placard h2").count()==0
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        page.locator("#placard button").click()
        page.wait_for_selector("#project[open]")
        page.keyboard.press("Escape")
        page.keyboard.press("PageDown")
        page.wait_for_timeout(1850)
        assert abs(page.evaluate("scrollY")-2*step)<3
        page.evaluate("scrollTo({top: " + str(step*(page.locator('.rail a').count()+1)) + ",behavior:'instant'})")
        page.locator("#chamberControls a").first.wait_for()
        assert page.locator("#dragonWallPreview").is_visible()
        assert page.locator("#finale").count()==0
        page.screenshot(path=f"/tmp/ink-end-{w}.jpg",type="jpeg",quality=85)
        assert not errors,errors
        page.close()
        print("PASS",w,h)
    b.close()
