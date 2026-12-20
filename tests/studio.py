import subprocess,json,os
from playwright.sync_api import sync_playwright
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {defaults} from './content.js';console.log(JSON.stringify(defaults))"]))
def mock(r):
 a=r.request.post_data_json.get('action') if r.request.method=='POST' else None
 if a=='analytics':return r.fulfill(json={})
 if a=='begin':return r.fulfill(json={'uri':'otpauth://totp/Studio?secret=DEMO','seed':'DEMO'})
 if a=='blog':return r.fulfill(json={'data':[],'version':''})
 if a=='saveBlog':return r.fulfill(json={'data':r.request.post_data_json['data'],'version':'x'})
 if a=='library':return r.fulfill(json=[])
 if a=='backups':return r.fulfill(json=[dict(time='2026-12-20',data=data)])
 return r.fulfill(json={'data':data,'version':'','messages':[]})
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--disable-gpu'])
 for w in [390,1240]:
  page=b.new_page(viewport={'width':w,'height':860})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(16000)
  page.route('**/api/admin',mock)
  page.goto(os.getenv('LOCAL_TEST_URL','http://127.0.0.1:4173/')+'admin.html')
  page.fill('#login [name=key]','test');page.click('#login button')
  page.wait_for_selector('.numbers')
  if os.getenv('CAPTURE'):page.screenshot(path='../dash'+str(w)+'.png')
  def click(s):page.get_by_role('button',name=s,exact=True).click()
  click('Light theme');click('Projects');click('Preview')
  page.locator('#editor select').first.select_option('bright')
  page.locator('#editor select').last.select_option('gentle')
  assert page.locator('#draft .draftFrame img').first.evaluate('img=>img.style.filter')=='brightness(1.18)'
  assert page.locator('#editor input[accept=".mp4"]').count()==len(data['projects'])
  page.locator('#editor input').nth(1).fill('Private draft')
  page.locator('#draft').get_by_text('Private draft',exact=True).wait_for()
  click('Media');page.wait_for_selector('text=Media library')
  click('Blog');click('New article')
  page.fill('#editor textarea','**Private example**')
  page.wait_for_selector('.markdown strong')
  click('Save articles');page.wait_for_selector('text=Saved. Public updates')
  click('Security')
  click('View portfolio backups')
  page.wait_for_selector('summary')
  page.fill('[placeholder^="Backup password"]','Example test password')
  with page.expect_download() as download:click('Download encrypted ZIP')
  raw=download.value.path().read_bytes()
  assert raw.startswith(b'PK') and b'Private draft' not in raw
  click('Set up two-factor authentication')
  page.wait_for_selector('canvas')
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  assert not errors,errors
  print('PASS studio',w)
  page.close()
