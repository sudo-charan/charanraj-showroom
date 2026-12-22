"""Run against the static build with local project data."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--disable-gpu"])
    for w, h in [(320, 568), (1440, 900), (844, 390)]:
        page = browser.new_page(viewport={"width": w, "height": h})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/api/*", lambda r: r.fulfill(status=503, json={}))
        page.goto(os.getenv("LOCAL_TEST_URL", "http://127.0.0.1:4173/") + "showroom/?lite=1")
        page.add_style_tag(content=":root{scroll-behavior:auto}")
        page.wait_for_selector(".tile")
        page.keyboard.press("PageDown")
        page.wait_for_selector("#labelCard")
        page.wait_for_function("!document.querySelector('#labelCard').inert")
        frame = page.locator(".frame").first.bounding_box()
        label = page.locator("#labelCard strong").bounding_box()
        note = page.locator("#labelCard span").bounding_box()
        assert label["y"] + label["height"] <= frame["y"] + 1, (w, label, frame)
        assert note["y"] >= frame["y"] + frame["height"] - 1, (w, note, frame)
        assert page.locator("#labelCard strong").inner_text() == page.locator("#inspect").inner_text()
        page.click("#labelCard")
        assert page.locator("#project").evaluate("d=>d.clientWidth>=innerWidth-24")
        assert page.locator("#tech span").count() > 1
        page.keyboard.press("Escape")
        page.locator(".rail a").last.click()
        page.wait_for_function("document.querySelector('#inspect').textContent==='StudyHub'")
        page.click('[data-step="1"]')
        page.wait_for_selector("#finale:not([inert])")
        for link in page.locator("#finale a").all():
            box = link.bounding_box()
            assert box["y"] >= 0 and box["y"] + box["height"] <= h, (w, box)
        page.click("#replay")
        page.wait_for_function("scrollY===0")
        assert not errors, errors
        page.close()
        print("PASS exhibition", w, h)
    browser.close()
