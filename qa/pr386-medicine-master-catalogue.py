from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
sql=(root/'backend/src/main/resources/db/migrations/PR386_INVOICE_MEDICINE_MASTER_CATALOGUE.sql').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
js=(root/'frontend/MedicineMaster.js').read_text()
# Exactly 20 source product rows in the CTE.
block=sql.split(') AS (VALUES',1)[1].split('\n)\nINSERT INTO pharmacy_medicines',1)[0]
rows=re.findall(r"^ \('([^']+)'",block,re.M)
assert len(rows)==20,(len(rows),rows)
assert len(set(rows))==20
# Master-only scope: no purchase, batch, inventory, stock, supplier or ledger writes.
executable_sql='\n'.join(line for line in sql.splitlines() if not line.lstrip().startswith('--'))
for forbidden in ['INSERT INTO pharmacy_purchase','UPDATE pharmacy_purchase','DELETE FROM pharmacy_purchase','INSERT INTO pharmacy_stock','UPDATE pharmacy_stock','INSERT INTO pharmacy_suppliers','INSERT INTO pharmacy_purchase_invoices','pharmacy_stock_batches','pharmacy_purchase_invoices']:
    assert forbidden.lower() not in executable_sql.lower(),forbidden
assert 'INSERT INTO pharmacy_medicines' in sql
assert 'INSERT INTO medicine_catalogue' in sql
assert 'INSERT INTO medicine_catalogue_ingredients' in sql
assert 'ON CONFLICT(identity_key) DO NOTHING' in sql
assert "'PR386_VERIFIED'" in sql
assert 'batch_number' not in executable_sql.lower() and 'expiry_date' not in executable_sql.lower()
assert 'purchase_rate' not in executable_sql.lower()
assert 'Composition / Ingredients' in js and 'route_of_administration' in js and 'hsn_code' in js
assert 'x.active_ingredient_details' in js and 'x.hsn_code' in js
assert 'PR386: seed Medicine & Product Master' in schema
# Migration appended once only to startup schema.
assert schema.count('-- PR386: seed Medicine & Product Master')==1
# Exact static parity for the changed Medicine Master module.
for name in ['MedicineMaster.js','MedicineMaster.css']:
    assert (root/'frontend'/name).read_bytes()==(root/'backend/src/main/resources/static'/name).read_bytes(),name
print('PASS PR386: 20 invoice products, idempotent master-only seed, no purchase/batch/stock writes, ingredient catalogue, new Medicine Master fields, schema inclusion and static parity.')
