"""Rendered Reports layout regression test. Requires Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
FRONT = ROOT / 'frontend'
HTML = '''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><strong>DLM Pharmacy</strong></div><nav class="dlm-main-nav"><button>Dashboard</button><button>Medicine Master</button><button>Suppliers</button><button>Customers</button><button>Billing</button><button>Reports</button></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div></body></html>'''
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1790, 'height': 900}, device_scale_factor=1)
    page.set_content(HTML)
    for css in ['ApplicationCore.css','ApplicationFeatureStyles.css','PageShell.css','Pharmacy.css','core/ApplicationShell.css','Reports/Reports.css']:
        page.add_style_tag(content=(FRONT / css).read_text())
    page.add_script_tag(content="window.fetch=async()=>new Response('[]',{status:200,headers:{'Content-Type':'application/json'}});")
    page.add_script_tag(content=(FRONT / 'Reports/Reports.js').read_text())
    page.evaluate('DLMReports.openLanding()')
    page.wait_for_timeout(100)
    desktop = page.evaluate('''() => {const s=document.querySelector('.dlm-report-sidebar'),m=document.querySelector('.dlm-report-main'),l=document.querySelector('.dlm-report-layout');return {viewport:innerWidth,document:document.documentElement.scrollWidth,overlap:m.getBoundingClientRect().left<s.getBoundingClientRect().right,sideClient:s.clientWidth,sideScroll:s.scrollWidth,grid:getComputedStyle(l).gridTemplateColumns,empty:!!document.querySelector('.dlm-gstr1-empty')}}''')
    assert desktop['document'] == desktop['viewport'], desktop
    assert not desktop['overlap'], desktop
    assert desktop['sideScroll'] <= desktop['sideClient'] + 1, desktop
    assert desktop['empty'], desktop
    page.locator('[data-report-group="sales"]').click()
    assert page.locator('#reportTitle').inner_text() == 'GST Sales Register'
    page.set_viewport_size({'width':390,'height':844})
    mobile = page.evaluate('''() => ({viewport:innerWidth,document:document.documentElement.scrollWidth,columns:getComputedStyle(document.querySelector('.dlm-report-layout')).gridTemplateColumns})''')
    assert mobile['document'] == mobile['viewport'], mobile
    print('PASS desktop catalogue/workspace non-overlap:', desktop)
    print('PASS sales report navigation')
    print('PASS mobile stacked layout/no horizontal overflow:', mobile)
    browser.close()
