#!/usr/bin/env python3
"""PR-236 browser regression for colon fidelity, action placement, footer reserve and shared borders."""
from pathlib import Path
import subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with tempfile.NamedTemporaryFile(suffix='.html',delete=False) as f:
    fixture=Path(f.name)
try:
    subprocess.run(['node',str(ROOT/'qa/pr179-bill-html-renderer-runtime.js'),str(fixture)],check=True,capture_output=True,text=True)
    html=fixture.read_text(encoding='utf-8')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        try:
            page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
            page.set_content(html,wait_until='load')
            result=page.evaluate('''() => {
              const style=e=>getComputedStyle(e), box=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}};
              const header=document.querySelector('.bill-clinic-header');
              const serviceRule=document.querySelector('.bill-header-rule');
              const titleRule=document.querySelector('.bill-title-rule');
              const th=document.querySelector('.bill-items thead th');
              const lastCells=[...document.querySelectorAll('.bill-items tbody tr:last-child td')];
              const finalRowBottomBorders=lastCells.map(e=>style(e).borderBottomWidth);
              document.querySelectorAll('.bill-items tbody tr').forEach((row,i)=>{if(i>0)row.remove();});
              const tagline=document.querySelector('.bill-tagline');
              const bill=document.querySelector('.dlm-service-bill');
              const action=document.querySelector('.dlm-bill-document-actionbar');
              const workspace=document.querySelector('.dlm-bill-html-workspace');
              return {
                headerDisplay:style(header).display, headerBorderBottom:style(header).borderBottomWidth,
                headerRuleTop:style(serviceRule).borderTopWidth, titleRuleTop:style(titleRule).borderTopWidth,
                thBorderTop:style(th).borderTopWidth, thBorderBottom:style(th).borderBottomWidth,
                finalRowBottomBorders,
                bill:box(bill),tagline:box(tagline),action:box(action),workspace:box(workspace),
                actionBottomGap:innerHeight-box(action).bottom,
                actionButtons:[...action.querySelectorAll('button')].map(e=>Math.round(e.getBoundingClientRect().height)), topBack:!!document.querySelector('.dlm-bill-back-top'), topBackText:document.querySelector('.dlm-bill-back-top')?.textContent.trim(), infoColons:document.querySelectorAll('.bill-info-colon').length, footerText:[...document.querySelectorAll('.bill-get-well,.bill-tagline')].map(e=>e.textContent.trim()), preparedColon:!!document.querySelector('.bill-prepared-colon'), printDateColon:!!document.querySelector('.bill-print-date-colon'),
                horizontalOverflow:document.documentElement.scrollWidth>innerWidth
              };
            }''')
            assert result['headerDisplay']=='block', result
            assert float(result['headerBorderBottom'].replace('px',''))==0, result
            assert result['thBorderTop']=='0px', result
            assert float(result['thBorderBottom'].replace('px',''))>0, result
            assert all(v=='0px' for v in result['finalRowBottomBorders']), result
            assert result['actionBottomGap'] < 3, result
            assert result['actionButtons'] == [30,30,30], result
            assert result['topBack'] and result['topBackText'] == '← Back to Billing', result
            assert result['infoColons'] == 10 and result['preparedColon'] and result['printDateColon'], result
            assert result['footerText'] == ['Get Well Soon', 'आपका स्वास्थ्य, हमारी प्राथमिकता'], result
            assert not result['horizontalOverflow'], result
            assert result['tagline']['bottom'] <= result['bill']['bottom'], result
            assert result['bill']['bottom'] - result['tagline']['bottom'] >= 20, result
            print('PASS: single intended header separator; no extra table-header top border; final row has no bottom border')
            print('PASS: Bill Details action row is pinned at bottom; buttons remain compact at 30px; no horizontal overflow')
            print('METRICS:', result)
            page.screenshot(path='/tmp/pr235-bill-details.png',full_page=True)
            page.close()
        finally:
            browser.close()
finally:
    fixture.unlink(missing_ok=True)
# Active frontend/runtime source parity and cache-buster checks.
for rel in ['Billing/Billing.js','Billing/Billing.css']:
    assert (ROOT/'frontend'/rel).read_bytes()==(ROOT/'backend/src/main/resources/static'/rel).read_bytes(), f'frontend/runtime mismatch: {rel}'
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
    text=(ROOT/rel).read_text(encoding='utf-8')
    assert 'pr236-bill-details-colons-top-back-jpg-footer' in text, f'cache-buster not updated: {rel}'
print('PASS: frontend/runtime parity and active cache-busters')
