import os,json,subprocess
from playwright.sync_api import sync_playwright
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {defaults} from './content.js';console.log(JSON.stringify(defaults))"]))
url=os.environ.get('LOCAL_TEST_URL','http://127.0.0.1:4173/')
def mock(route):
 r=route.request
 if r.url.endswith('/api/admin'):
  if r.method=='POST' and r.post_data_json['action']=='analytics':return route.fulfill(json={})
  if r.method=='GET':return route.fulfill(json={'data':data,'version':'','messages':[]})
  assert r.post_data_json['action']=='publish'
  return route.fulfill(json={'version':'test','data':r.post_data_json['data']})
 if r.url.endswith('/api/content'):return route.fulfill(json=data)
 if r.url.endswith('/api/contact'):return route.fulfill(status=201,json={'ok':True})
 return route.fulfill(json=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-gpu'])
 for w,h in [(390,844),(1440,900),(320,568),(820,1060),(844,390),(1920,1080)]:
  page=b.new_page(viewport={'width':w,'height':h})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(4500)
  page.route('**/api/*',mock)
  page.goto(url+'showroom/?lite=1')
  page.add_style_tag(content=':root{scroll-behavior:auto}')
  page.locator('.tile').first.wait_for()
  page.evaluate('document.fonts.ready')
  def check():
   assert page.evaluate('document.body.scrollWidth<=innerWidth')
   assert not errors,errors
  check()
  page.locator('#askButton').click()
  page.get_by_role('button',name='Résumé',exact=True).click()
  assert page.locator('.answer a').is_visible()
  page.fill('#ask input','Explain GuardGPT')
  page.keyboard.press('Enter')
  page.locator('.answer button').click()
  assert page.locator('#detailTitle').inner_text()=='GuardGPT'
  page.keyboard.press('ArrowRight')
  assert page.locator('#demo').is_visible()
  page.keyboard.press('Escape')
  page.locator('#recruiter').click()
  assert page.locator('#summary article').count()==5
  check()
  page.locator('#recruiter').click()
  page.locator('.rail a').nth(1).click()
  page.locator('#inspect').click()
  page.keyboard.press('Escape')
  page.locator('.tile').last.click()
  assert page.locator('#detailTitle').inner_text()=='StudyHub'
  page.keyboard.press('Escape')
  page.locator('#consoleButton').click()
  page.fill('#terminal input','vault')
  page.keyboard.press('Enter')
  assert page.locator('#vault').is_visible()
  page.keyboard.press('Escape')
  page.fill('#message [name=name]','Example')
  page.fill('#message [name=email]','visitor@example.org')
  page.fill('#message textarea','Example message.')
  page.locator('#message button').click()
  page.get_by_text('Your message was delivered to my inbox.').wait_for()
  check()
  page.emulate_media(reduced_motion='reduce')
  page.wait_for_function("document.querySelector('.hall').offsetHeight===innerHeight")
  page.goto(url+'admin.html')
  page.fill('#login input','test-credential')
  page.locator('#login button').click()
  page.locator('#tabs button').nth(1).click()
  assert page.locator('#editor article').count()==5
  page.locator('#editor input').nth(1).fill('Draft title')
  page.locator('#save').click()
  page.get_by_text('Published.',exact=False).first.wait_for()
  check()
  page.close()
  print('PASS',w,h)
