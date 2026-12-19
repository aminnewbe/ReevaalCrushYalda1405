from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(360,800),(1440,900)]:
  page=b.new_page(viewport={'width':w,'height':h})
  page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri()+'?design',wait_until='domcontentloaded',timeout=10000)
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
   for sel,expected in [('html','rtl'),('#board','ltr'),('#tm','ltr'),('#ph-in','ltr'),('.cap span','rtl'),('#designer','rtl')]:
    assert page.locator(sel).evaluate('(e)=>getComputedStyle(e).direction')==expected,sel
   assert page.locator('.cap span').inner_text()=='رواله!'
   assert page.locator('.cap').get_attribute('href')=='https://reevaal.ir'
   assert page.locator('.cat-link').count()==2
   page.evaluate("document.querySelectorAll('.screen').forEach(e=>e.classList.remove('on'));document.querySelector('#s-spin').classList.add('on')")
   positions=page.locator('.cap span').evaluate('''e=>{let t=e.firstChild,r=document.createRange();r.setStart(t,0);r.setEnd(t,1);let first=r.getBoundingClientRect().x;r.setStart(t,t.length-1);r.setEnd(t,t.length);return [first,r.getBoundingClientRect().x]}''')
   assert positions[1]<positions[0],positions
   print(w,theme,'RTL and punctuation PASS',flush=True)
  page.close()
 b.close()
