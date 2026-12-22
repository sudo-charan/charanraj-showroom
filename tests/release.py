import os
from playwright.sync_api import sync_playwright
base=os.getenv("LOCAL_TEST_URL","http://127.0.0.1:4173/")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-gpu'])
 for w in [390,1240]:
  page=b.new_page(viewport={"width":w,"height":850})
  page.set_default_timeout(12000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'showroom/?lite=1')
  page.wait_for_selector('.tile')
  page.click('#directory')
  assert page.locator('#floorplan button').count()>=4
  page.click('#floorplan button:nth-child(2)')
  page.wait_for_function("document.querySelector('#inspect').innerText.length>0")
  page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  page.context.set_offline(True)
  page.reload()
  page.wait_for_selector('.tile')
  page.goto(base+'recruiter/')
  page.wait_for_selector('#interview')
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  page.context.set_offline(False)
  page.fill('#interview input','2031-01-02T09:30')
  page.click('#interview button')
  page.wait_for_function("document.querySelector('#message textarea')?.value.includes('IST')")
  page.route('**/api/blog',lambda r:r.fulfill(json=[dict(slug='first',title='First post',body='Example',date='2026-12-20')]))
  page.goto(base+'blog/')
  page.wait_for_selector('article h2')
  assert page.locator('article h2 a').get_attribute('href')=='/blog/first'
  assert not errors,errors
  page.close()
  print('PASS overview, map, offline, blog and interview',w)
 b.close()
