import asyncio, json, mimetypes, os
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'backend/src/main/resources/static'
async def main():
  async with async_playwright() as p:
    browser=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=await browser.new_page(viewport={'width':1800,'height':826})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    async def static(route):
      rel=urlparse(route.request.url).path.lstrip('/')
      f=STATIC/rel
      if f.is_file(): await route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
      else: await route.fulfill(status=404,body='Missing '+rel)
    async def api(route):
      path=urlparse(route.request.url).path
      if path.endswith('/inventory/alerts'):
        data={'lowStock':[{'medicine_id':1,'medicine_name':'Paracetamol','sku':'SKU-1','batch_number':'B-1','expiry_date':'2027-06-01','quantity_on_hand':2,'reorder_level':10,'reorder_quantity':8,'batch_quantity':2,'rack_shelf':'A1','supplier_name':'Supplier'}], 'nearExpiry':[], 'expired':[]}
      elif path.endswith('/opening-stock'):
        data=[]
      elif path.endswith('/medicines'):
        data=[]
      elif path.endswith('/blocked-stock'):
        data=[]
      elif path.endswith('/inventory/available-batches'):
        data=[]
      else: data=[]
      await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
    await page.route('http://app.local/**',static)
    await page.route('http://app.local/api/v1/pharmacy/**',api)
    html=(STATIC/'index.html').read_text()
    await page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
    # Opening Stock must render without the previous out-of-scope sizeRows exception.
    await page.evaluate('window.DLMOpeningStock.openLanding()')
    await page.wait_for_selector('.pharmacy-opening-stock .landing-pagination')
    await page.wait_for_timeout(50)
    assert not errors,errors
    opening={'pageTitle':await page.locator('#app h1').first.inner_text(),'pager':await page.locator('.pharmacy-opening-stock .landing-pagination').count(),'cards':await page.locator('.pharmacy-opening-stock .inventory-kpi').count()}
    assert opening['cards']==3,opening
    await page.screenshot(path=str(ROOT/'qa/evidence/PR451-OpeningStock-Runtime-Fix.png'),full_page=False)
    # Blocked Stock remains operational and does not gain the Opening Stock scope bug.
    await page.evaluate('window.DLMBlockedStock.openLanding()')
    await page.wait_for_selector('.pharmacy-blocked-stock .landing-pagination')
    assert not errors,errors
    blocked={'pageTitle':await page.locator('#app h1').first.inner_text(),'pager':await page.locator('.pharmacy-blocked-stock .landing-pagination').count(),'cards':await page.locator('.pharmacy-blocked-stock .inventory-kpi').count()}
    assert blocked['cards']==3,blocked
    await page.screenshot(path=str(ROOT/'qa/evidence/PR451-BlockedStock-Three-Cards.png'),full_page=False)
    # Stock Alerts pagination must lay out info and controls on one horizontal row and remain above footer.
    measurements=[]
    for width,height in [(1800,826),(1366,768),(1024,768),(768,1024),(480,900)]:
      await page.set_viewport_size({'width':width,'height':height})
      await page.evaluate('window.DLMStockAlerts.openLanding()')
      await page.wait_for_selector('.pharmacy-stockAlerts .landing-pagination')
      await page.wait_for_timeout(40)
      m=await page.evaluate('''()=>{const p=document.querySelector('.pharmacy-stockAlerts .landing-pagination'),i=p.firstElementChild,c=p.lastElementChild,f=document.querySelector('.application-footer'),r=x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom}};return {display:getComputedStyle(p).display,alignItems:getComputedStyle(p).alignItems,info:r(i),controls:r(c),pager:r(p),footer:r(f),infoControlsSameRow:Math.abs((i.getBoundingClientRect().top+i.getBoundingClientRect().height/2)-(c.getBoundingClientRect().top+c.getBoundingClientRect().height/2))<3,aboveFooter:p.getBoundingClientRect().bottom<=f.getBoundingClientRect().top+1}}''')
      assert m['display']=='flex',m
      assert m['infoControlsSameRow'],m
      assert m['aboveFooter'],m
      measurements.append({'viewport':f'{width}x{height}',**m})
      assert not errors,errors
    await page.set_viewport_size({'width':1800,'height':826})
    await page.evaluate('window.DLMStockAlerts.openLanding()')
    await page.screenshot(path=str(ROOT/'qa/evidence/PR451-StockAlerts-Pagination.png'),full_page=False)
    await browser.close()
    print(json.dumps({'opening':opening,'blocked':blocked,'stock_alert_pagination':measurements,'page_errors':errors},indent=2))
asyncio.run(main())
