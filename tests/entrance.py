"""Hold the published record until the first paint, then compare hero positions."""
import os
from playwright.sync_api import sync_playwright

base = os.environ.get("LOCAL_TEST_URL", "http://127.0.0.1:4173/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"])
    for w, h, mode in [(390, 820, "?lite=1"), (912, 608, "?full=1"), (390, 820, "?full=1")]:
        page = browser.new_page(viewport={"width":w, "height":h}, has_touch=w < 500)
        page.set_default_timeout(90000)
        errors, pending = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/api/content", lambda r: pending.append(r))
        page.goto(base + "showroom/" + mode, wait_until="commit")
        page.wait_for_selector(".arrival")
        page.evaluate("document.fonts.ready")
        def positions():
            return [page.locator(k).bounding_box() for k in (".intro h1", ".heroActions", "#mast")]
        def capture(phase):
            if os.getenv("CAPTURE"):
                page.screenshot(path=os.path.join(os.getenv("CAPTURE"),phase+str(w)+mode[1:5]+".jpg"))
        before = positions()
        capture("before")
        pending[0].fulfill(status=503,json={})
        page.wait_for_selector("#loading",state="detached")
        if "full" in mode:
            page.wait_for_selector(".immersive .webgl")
        else:
            page.wait_for_selector(".frame")
        capture("after")
        after = positions()
        print(w,mode,errors,before,after)
        assert not errors and before == after
        page.close()
    browser.close()
