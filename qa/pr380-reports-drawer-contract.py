from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'frontend/Reports/Reports.js').read_text()
css=(root/'frontend/Reports/Reports.css').read_text()
checks={
 'More Filters has a dedicated backdrop': 'gstDrawerBackdrop' in js and 'dlm-gst-drawer-backdrop' in css,
 'Drawer is anchored to viewport right': '.dlm-gst-drawer{position:fixed' in css and 'right:0' in css,
 'Backdrop closes the drawer': "el('gstDrawerBackdrop').onclick=closeDrawer" in js,
 'Escape closes the drawer': "e.key==='Escape'" in js,
 'Focus returns to More Filters': "el('gstMore').focus()" in js,
 'Drawer header remains visible while scrolling': '.dlm-gst-drawer header{position:sticky' in css,
 'Drawer actions remain visible while scrolling': '.dlm-gst-drawer>div{position:sticky' in css,
 'Frontend/backend JS parity': (root/'backend/src/main/resources/static/Reports/Reports.js').read_bytes()==(root/'frontend/Reports/Reports.js').read_bytes(),
 'Frontend/backend CSS parity': (root/'backend/src/main/resources/static/Reports/Reports.css').read_bytes()==(root/'frontend/Reports/Reports.css').read_bytes(),
}
for label,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+label)
print(f'RESULT: {sum(checks.values())}/{len(checks)} checks passed')
raise SystemExit(0 if all(checks.values()) else 1)
