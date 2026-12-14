from pathlib import Path
root=Path(__file__).resolve().parents[2]
f=root/'frontend/StockAlerts/StockAlerts.css'
b=root/'backend/src/main/resources/static/StockAlerts/StockAlerts.css'
css=f.read_text()
checks={
 'frontend_backend_css_identical': f.read_bytes()==b.read_bytes(),
 'pagination_full_width_border_box': 'width:100%;box-sizing:border-box' in css,
 'record_count_flexes': '.landing-pagination>span{flex:1 1 auto;min-width:0}' in css,
 'controls_group_right_aligned': '.landing-pagination>div{display:flex;flex:0 0 auto;align-items:center;justify-content:flex-end' in css,
 'rows_label_inline': '.landing-pagination>div>label{display:inline-flex' in css,
 'rows_dropdown_fixed_width': 'width:64px;min-width:64px;max-width:64px' in css,
 'desktop_pagination_min_height': 'min-height:max(var(--dlm-pagination-row,26px),30px)' in css,
 'mobile_pagination_expands': 'min-height:54px!important;max-height:none!important' in css,
}
for k,v in checks.items(): print(('PASS' if v else 'FAIL'),k)
assert all(checks.values())
print(f'{sum(checks.values())}/{len(checks)} checks passed')
