from playwright.sync_api import sync_playwright
pfile='http://127.0.0.1:8765/typeahead_test.html'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium')
    page=browser.new_page(viewport={'width':1920,'height':900}, device_scale_factor=1)
    page.goto(pfile)
    page.wait_for_timeout(500)
    vals=page.evaluate('''() => ({input: document.getElementById('blDoctorSearch').getBoundingClientRect().toJSON(), box: document.getElementById('blDoctorSuggestions').getBoundingClientRect().toJSON(), css:{left:getComputedStyle(document.getElementById('blDoctorSuggestions')).left,top:getComputedStyle(document.getElementById('blDoctorSuggestions')).top,width:getComputedStyle(document.getElementById('blDoctorSuggestions')).width,position:getComputedStyle(document.getElementById('blDoctorSuggestions')).position}})''')
    print(vals)
    page.screenshot(path='/mnt/data/r27audit/typeahead_test.png', full_page=False)
    browser.close()
