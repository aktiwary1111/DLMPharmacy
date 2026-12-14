from pathlib import Path
import base64, json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FRONT = ROOT / 'frontend'
EVIDENCE = Path(__file__).resolve().parent / 'evidence'
EVIDENCE.mkdir(parents=True, exist_ok=True)
state = {'login_payload': None}
css = (FRONT / 'LoginPage.css').read_text()
js = (FRONT / 'LoginPage.js').read_text()
html = (FRONT / 'login.html').read_text()
background = base64.b64encode((FRONT / 'login-pharmacy-bg.png').read_bytes()).decode()
logo = base64.b64encode((FRONT / 'dlm-leaf-logo.png').read_bytes()).decode()
css = css.replace("url('/login-pharmacy-bg.png')", f"url('data:image/png;base64,{background}')")
html = html.replace('<link rel="stylesheet" href="/LoginPage.css?v=pr457">', f'<style>{css}</style>')
# Keep navigation side effects observable in this isolated preview harness.
js = js.replace("location.href = 'change-password.html'", "window.__redirect = 'change-password.html'")
js = js.replace("location.href = 'active-branch.html'", "window.__redirect = 'active-branch.html'")
js = js.replace("location.href = 'index.html'", "window.__redirect = 'index.html'")
html = html.replace('<script src="/LoginPage.js?v=pr457"></script>', f'<script>{js}</script>')
html = html.replace('src="/dlm-leaf-logo.png"', f'src="data:image/png;base64,{logo}"')
mock = """<script>
window.__loginPayload = null; window.__redirect = null;
window.fetch = async (url, options={}) => {
  if (String(url).includes('/api/public/branding')) return {ok:true,json:async()=>({clinic_name:'DLM Pharmacy',login_show_password_label:'Show',login_hide_password_label:'Hide',login_remember_label:'Remember me'})};
  if (String(url).includes('/api/v1/setup/status')) return {ok:true,json:async()=>({configured:true})};
  if (String(url).includes('/api/v1/auth/login')) { window.__loginPayload=JSON.parse(options.body); return {ok:true,json:async()=>({authenticated:true,passwordChangeRequired:false,activeBranchSelectionRequired:false})}; }
  return {ok:false,json:async()=>({})};
};
</script>"""
html = html.replace('</head>', '<script>Object.defineProperty(window, \"sessionStorage\", {value:{setItem(){},removeItem(){},getItem(){return null;}}});</script></head>')
html = html.replace('</body>', mock + '</body>')

results = {}
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1600,'height':900}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.screenshot(path=str(EVIDENCE/'PR457-Login-Desktop.png'), full_page=True)
    results['desktop_title'] = page.locator('#loginTitle').inner_text()
    results['desktop_no_horizontal_overflow'] = page.evaluate('document.documentElement.scrollWidth === window.innerWidth')
    results['background_loaded'] = 'data:image/png;base64' in page.evaluate("getComputedStyle(document.querySelector('.login-scene')).backgroundImage")
    results['password_eye_icon_present'] = page.locator('#togglePwd svg').count() == 1
    page.locator('#loginIdentifierType').select_option('MOBILE')
    results['mobile_label'] = page.locator('#loginUsernameLabel').inner_text()
    results['mobile_placeholder'] = page.locator('#username').get_attribute('placeholder')
    results['mobile_input_mode'] = page.locator('#username').get_attribute('inputmode')
    page.locator('#username').fill('9876543210')
    page.locator('#pwd').fill('TemporaryPassword123!')
    page.locator('#togglePwd').click()
    results['password_toggle_reveals'] = page.locator('#pwd').get_attribute('type') == 'text'
    page.locator('#togglePwd').click()
    page.locator('button[type="submit"]').click()
    page.wait_for_function('window.__loginPayload !== null')
    results['submitted_identifier_type'] = page.evaluate('window.__loginPayload.loginIdentifierType')
    results['submitted_identifier'] = page.evaluate('window.__loginPayload.username')
    results['successful_login_redirect'] = page.evaluate('window.__redirect === \"index.html\"')

    page.evaluate('window.__loginPayload = null; window.__redirect = null')
    page.locator('#loginIdentifierType').select_option('EMPLOYEE_ID')
    page.locator('#username').fill('EMP-0001')
    page.locator('button[type=submit]').click()
    page.wait_for_function('window.__loginPayload !== null')
    results['employee_id_payload_type'] = page.evaluate('window.__loginPayload.loginIdentifierType')
    results['employee_id_payload_value'] = page.evaluate('window.__loginPayload.username')

    mobile = browser.new_page(viewport={'width':390,'height':844}, device_scale_factor=1)
    mobile.set_content(html, wait_until='load')
    mobile.screenshot(path=str(EVIDENCE/'PR457-Login-Mobile.png'), full_page=True)
    results['mobile_viewport_no_horizontal_overflow'] = mobile.evaluate('document.documentElement.scrollWidth === window.innerWidth')
    results['mobile_card_fits'] = mobile.locator('.login-card').bounding_box()['width'] <= 390
    mobile.locator('#loginIdentifierType').select_option('MOBILE')
    results['mobile_dropdown_switches_label'] = mobile.locator('#loginUsernameLabel').inner_text() == 'Mobile Number *'

    responsive = {}
    for width, height in [(1366,768),(1024,768),(768,1024),(320,700)]:
        probe = browser.new_page(viewport={'width':width,'height':height}, device_scale_factor=1)
        probe.set_content(html, wait_until='load')
        responsive[f'{width}x{height}_no_horizontal_overflow'] = probe.evaluate('document.documentElement.scrollWidth === window.innerWidth')
        responsive[f'{width}x{height}_card_fits'] = probe.locator('.login-card').bounding_box()['width'] <= width
        probe.close()
    results['responsive_viewports'] = responsive
    browser.close()

for key, value in results.items(): print(f'{key}={value}')
expected = ['desktop_no_horizontal_overflow','background_loaded','password_eye_icon_present','password_toggle_reveals','successful_login_redirect','mobile_viewport_no_horizontal_overflow','mobile_card_fits','mobile_dropdown_switches_label']
assert all(results[k] for k in expected), results
assert results['mobile_label'] == 'Mobile Number *'
assert results['mobile_placeholder'] == 'Enter Mobile Number'
assert results['mobile_input_mode'] == 'tel'
assert results['submitted_identifier_type'] == 'MOBILE'
assert results['submitted_identifier'] == '9876543210'
assert results['employee_id_payload_type'] == 'EMPLOYEE_ID'
assert results['employee_id_payload_value'] == 'EMP-0001'
assert all(responsive.values()), responsive
print(f'RESULT {15 + len(responsive)}/{15 + len(responsive)} browser assertions passed')
(EVIDENCE/'browser-results.json').write_text(json.dumps(results, indent=2))
