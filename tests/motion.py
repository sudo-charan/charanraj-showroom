"""Verify a fast wheel gesture cannot skip gallery stops."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-gpu"])
    page = b.new_page(viewport={"width":1280,"height":800})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/api/*",lambda r:r.fulfill(status=503,json={}))
    page.goto(os.getenv("LOCAL_TEST_URL","http://127.0.0.1:4173/")+"showroom/?lite=1")
    page.wait_for_selector("#loading",state="hidden")
    page.mouse.move(600,400)
    for _ in range(8):
        page.mouse.wheel(0,2400)
        page.wait_for_timeout(40)
    step=page.evaluate("(document.querySelector('.hall').offsetHeight-innerHeight)/(document.querySelectorAll('.rail a').length+1)")
    assert page.evaluate("scrollY") <= step+3
    page.wait_for_timeout(1500)
    assert abs(page.evaluate("scrollY")-step)<3
    assert page.locator("#placard h2").count()==0
    assert page.locator("#placard p").is_visible()
    page.mouse.wheel(0,4000)
    page.wait_for_timeout(1650)
    assert abs(page.evaluate("scrollY")-2*step)<3
    page.keyboard.press("PageUp")
    page.wait_for_timeout(1650)
    assert abs(page.evaluate("scrollY")-step)<3
    assert not errors,errors
    print("PASS high-speed wheel burst, single-step navigation and compact information")
    b.close()
