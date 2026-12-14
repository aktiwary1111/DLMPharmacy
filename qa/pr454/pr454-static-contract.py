from pathlib import Path
root=Path(__file__).resolve().parents[2]
checks={}
for module in ('OpeningStock','BlockedStock'):
    front_js=root/f'frontend/{module}/{module}.js'
    front_css=root/f'frontend/{module}/{module}.css'
    back_js=root/f'backend/src/main/resources/static/{module}/{module}.js'
    back_css=root/f'backend/src/main/resources/static/{module}/{module}.css'
    js=front_js.read_text(); css=front_css.read_text()
    checks[f'{module}_frontend_backend_js_identical']=front_js.read_bytes()==back_js.read_bytes()
    checks[f'{module}_frontend_backend_css_identical']=front_css.read_bytes()==back_css.read_bytes()
    checks[f'{module}_page_owned_css_only']=f'.{ "os-form-page" if module=="OpeningStock" else "bs-form-page" }' in css and '.patient-registration-page' not in css and '.doctor-registration-page' not in css and '.customer-registration-page' not in css
    checks[f'{module}_no_cross_page_js_dependency']=not any(token in js for token in ('DLMDoctors.','DLMCust','DLMCustomers.','import('))
    checks[f'{module}_page_specific_export']=f'window.DLM{module}' in js
os_js=(root/'frontend/OpeningStock/OpeningStock.js').read_text()
bs_js=(root/'frontend/BlockedStock/BlockedStock.js').read_text()
checks['opening_stock_existing_create_endpoint_preserved']="api('/opening-stock',{method:'POST'" in os_js
checks['opening_stock_existing_detail_and_post_flow_preserved']="api('/opening-stock/'+id)" in os_js and "api(`/opening-stock/${id}/post`" in os_js
checks['blocked_stock_existing_create_endpoint_preserved']="api('/blocked-stock',{method:'POST'" in bs_js
checks['blocked_stock_release_disposal_flow_preserved']="api(`/blocked-stock/${id}/${kind}`" in bs_js
checks['no_css_imports_between_pages']=not any('@import' in (root/f'frontend/{m}/{m}.css').read_text() for m in ('OpeningStock','BlockedStock'))
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL'),name)
assert all(checks.values()), [k for k,v in checks.items() if not v]
print(f'{sum(checks.values())}/{len(checks)} checks passed')
