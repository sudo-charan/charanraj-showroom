"""Smoke tests of editorial portfolio plus preserved 3D experience."""
import os
from playwright.sync_api import sync_playwright
base=os.getenv("LOCAL_TEST_URL","http://127.0.0.1:8034/")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/tmp/chromium"), args=["--no-sandbox","--disable-gpu"])
 for w,h in [(1440,900),(390,844),(320,568),(844,390)]:
  page=b.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
  errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.route("**/api/content",lambda r:r.fulfill(status=503,json={}))
  page.route("**/api/repos",lambda r:r.fulfill(json=[]))
  page.route("**/api/contributions",lambda r:r.fulfill(status=503,json={}))
  page.goto(base+"portfolio/")
  page.wait_for_selector(".work-card")
  assert page.locator("h1").inner_text()=="Charanraj M"
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (w,page.evaluate("document.documentElement.scrollWidth"))
  assert page.locator(".hero-visual img").evaluate("i=>i.complete&&i.naturalWidth>0")
  page.screenshot(path=f"/tmp/redesign-{w}.jpg",type="jpeg",quality=85)
  page.locator("#collection").scroll_into_view_if_needed()
  page.screenshot(path=f"/tmp/redesign-work-{w}.jpg",type="jpeg",quality=85)
  page.locator(".filter-bar button").nth(1).click()
  assert page.locator(".work-card:visible").count() < page.locator(".work-card").count()
  page.locator(".work-card:visible .project-image").first.click()
  page.wait_for_selector("#project[open]")
  assert page.locator("#caseLink").get_attribute("href").startswith("/projects/")
  page.keyboard.press("Escape")
  page.locator(".filter-bar button").first.click()
  page.locator("#askButton").click()
  page.locator("#quick button").first.click()
  assert page.locator("#conversation .answer").count()>=2
  page.keyboard.press("Escape")
  page.locator("#find").click()
  page.locator("#theme").select_option("midnight")
  assert page.get_attribute("body","data-theme")=="midnight"
  page.keyboard.press("Escape")
  if page.locator("#menu").is_visible():
   page.locator("#menu").click()
   assert page.locator("#primary").is_visible()
  if page.locator("#recruiter").is_visible():
   page.locator("#recruiter").click()
   assert page.locator("#summary").is_visible()
   page.locator("#recruiter").click()
  assert not errors,errors
  page.close()
  print("PASS",w,h)
 b.close()
