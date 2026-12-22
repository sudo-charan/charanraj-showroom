"""Gallery controls and settings, run against vite preview."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--disable-gpu"])
    page = b.new_page(viewport={"width":1280,"height":800})
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/api/*",lambda r:r.fulfill(status=503,json={}))
    page.goto(os.getenv("LOCAL_TEST_URL","http://127.0.0.1:4173/")+"showroom/?lite=1")
    page.set_default_timeout(5500)
    page.click("#mood")
    for season in ["night","dawn","zen"]:
        page.select_option("#season",season)
        assert page.get_attribute("body","data-season")==season
    page.check("#eco")
    if page.is_visible("#cinema"):
        page.click("#cinema")
        page.wait_for_function("!!document.fullscreenElement")
        page.evaluate("document.exitFullscreen()")
    page.reload()
    page.wait_for_selector("body.saving[data-season=zen]")
    page.wait_for_selector("#loading",state="hidden")
    page.mouse.move(610,515)
    page.mouse.down()
    page.mouse.move(430,515,steps=8)
    page.mouse.up()
    page.wait_for_selector("#placard.west:not([inert])")
    page.click("#placard button")
    page.wait_for_selector("#project[open]")
    page.keyboard.press("Escape")
    page.locator(".rail a").nth(1).click()
    page.wait_for_selector("#placard:not(.west):not([inert])")
    page.emulate_media(reduced_motion="reduce")
    page.reload()
    page.wait_for_selector(".tile")
    assert not page.is_visible(".petals")
    assert not errors,errors
    print("PASS gallery controls, drag, preferences, alternating exhibits and reduced motion")
    b.close()
