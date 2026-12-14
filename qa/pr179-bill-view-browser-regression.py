#!/usr/bin/env python3
"""Chromium browser regression for the production HTML bill renderer and alignment."""
from pathlib import Path
import subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with tempfile.NamedTemporaryFile(suffix='.html',delete=False) as fixture:
    fixture_path=Path(fixture.name)
try:
    subprocess.run(['node',str(ROOT/'qa/pr179-bill-html-renderer-runtime.js'),str(fixture_path)],check=True,capture_output=True,text=True)
    html=fixture_path.read_text(encoding='utf-8')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        try:
            for width,height in [(1365,768),(1024,768),(820,900),(620,900),(390,844)]:
                page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
                page.set_content(html)
                metrics=page.evaluate('''() => {const box=e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}};const item=document.querySelector('.bill-items tbody tr td:last-child').getBoundingClientRect().left;const totals=[...document.querySelectorAll('.bill-totals td:last-child')].map(e=>e.getBoundingClientRect().left);return {documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,heading:box(document.querySelector('.bill-clinic-name')),table:box(document.querySelector('.bill-items')),alignmentDiff:Math.max(...totals.map(x=>Math.abs(x-item)))}}''')
                assert metrics['documentWidth'] <= width, f'horizontal page overflow at {width}px: {metrics}'
                assert metrics['alignmentDiff'] < 1.5, f'summary amounts misaligned at {width}px: {metrics}'
                assert metrics['heading']['height'] < 75, f'clinic header wrapping is excessive at {width}px: {metrics}'
                assert metrics['table']['scrollWidth'] <= metrics['table']['clientWidth']+2, f'table clips horizontally at {width}px: {metrics}'
                print(f"PASS: {width}px — header {metrics['heading']['height']:.1f}px, summary alignment delta {metrics['alignmentDiff']:.2f}px, no horizontal clipping")
                page.close()
        finally:
            browser.close()
finally:
    fixture_path.unlink(missing_ok=True)
print('PASS: PR-179 Chromium HTML Bill View regression')
