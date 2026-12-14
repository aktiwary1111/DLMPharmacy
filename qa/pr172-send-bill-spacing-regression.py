from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
FRONT = ROOT / 'frontend/Billing/Billing.css'
RUNTIME = ROOT / 'backend/src/main/resources/static/Billing/Billing.css'
FRONT_JS = ROOT / 'frontend/Billing/Billing.js'
RUNTIME_JS = ROOT / 'backend/src/main/resources/static/Billing/Billing.js'
FRONT_HTML = ROOT / 'frontend/index.html'
RUNTIME_HTML = ROOT / 'backend/src/main/resources/static/index.html'
GRID = '.patient-registration-page.dlm-bill-send-page #dlmBillShareBody .share-grid.dlm-share-recipient-row'
MAIN = '.patient-registration-page.dlm-bill-send-page>.patient-registration-main'
for path in (FRONT, RUNTIME):
    css = path.read_text(encoding='utf-8')
    grid_rules = [line for line in css.splitlines() if line.startswith(GRID + '{')]
    main_rules = [line for line in css.splitlines() if line.startswith(MAIN + '{')]
    assert len(grid_rules) == 1, f'Expected one authoritative recipient grid rule: {path}'
    assert 'column-gap:12px' in grid_rules[0], f'Expected 12px control gutter: {path}'
    assert 'grid-template-columns:max-content 260px 260px max-content' in grid_rules[0]
    assert len(main_rules) == 1 and 'padding:0;overflow:hidden' in main_rules[0], f'Workspace padding rule incorrect: {path}'
    assert 'column-gap:0;row-gap:6px' not in grid_rules[0], f'Zero-gap recipient grid remains: {path}'
assert FRONT.read_bytes() == RUNTIME.read_bytes(), 'CSS source/runtime mismatch'
assert FRONT_JS.read_bytes() == RUNTIME_JS.read_bytes(), 'JS source/runtime mismatch'
assert FRONT_HTML.read_bytes() == RUNTIME_HTML.read_bytes(), 'HTML source/runtime mismatch'
for path in (FRONT_HTML, RUNTIME_HTML):
    assert 'pr179-html-view-pdf-export-fix' in path.read_text(encoding='utf-8')
print('PASS: one authoritative 12px recipient gutter, zero workspace padding, synchronized CSS/JS/HTML.')
