from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONT = ROOT / "frontend/Billing/Billing.css"
RUNTIME = ROOT / "backend/src/main/resources/static/Billing/Billing.css"
FRONT_HTML = ROOT / "frontend/index.html"
RUNTIME_HTML = ROOT / "backend/src/main/resources/static/index.html"

EXPECTED = "grid-template-columns:max-content 260px 260px max-content;grid-auto-flow:row;justify-content:start;align-items:start;width:100%;min-width:0;max-width:100%;margin:0 0 5px;padding:0;column-gap:0;row-gap:6px"
SELECTOR = ".patient-registration-page.dlm-bill-send-page #dlmBillShareBody .share-grid.dlm-share-recipient-row"

for path in (FRONT, RUNTIME):
    css = path.read_text(encoding="utf-8")
    rules = [line for line in css.splitlines() if line.startswith(SELECTOR + "{")]
    assert len(rules) == 1 and EXPECTED in rules[0], f"Authoritative zero-gap rule missing or duplicated: {path}"
    assert "grid-template-columns:260px 280px 280px 180px" not in css, f"Old fixed grid remains: {path}"

assert FRONT.read_bytes() == RUNTIME.read_bytes(), "Frontend/runtime Billing.css copies differ"
assert (ROOT / "frontend/Billing/Billing.js").read_bytes() == (ROOT / "backend/src/main/resources/static/Billing/Billing.js").read_bytes(), "Frontend/runtime Billing.js copies differ"
assert FRONT_HTML.read_bytes() == RUNTIME_HTML.read_bytes(), "Frontend/runtime index.html copies differ"
for path in (FRONT_HTML, RUNTIME_HTML):
    html = path.read_text(encoding="utf-8")
    assert "pr171-sendbill-zero-gap-recipient-grid" in html, f"PR-171 cache-buster missing: {path}"

print("PASS: authoritative recipient grid is zero-gap and intrinsic-width; source/runtime CSS, JS, and index copies match.")
