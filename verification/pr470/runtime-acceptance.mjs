import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import XLSX from 'xlsx';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const base = process.env.BASE_URL || 'http://127.0.0.1:8081';
const db = new pg.Client({ connectionString: process.env.TEST_DB_URL });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const password = 'TestOnly!Passw0rd-469';
const username = 'pr469-admin';
const email = 'pr469-admin@example.invalid';
const suffix = randomUUID();
const common = {
  genericName: 'Paracetamol', productCategory: 'Medicine', productType: 'Allopathic', categoryName: 'Analgesics', subcategoryName: 'Antipyretics',
  dosageForm: 'Tablet', strength: '500 mg', packSize: '10 tablets',
  purchaseUnit: 'STRIP', baseStockUnit: 'TABLET', saleUnit: 'TABLET', unitOfMeasure: 'TABLET',
  unitsPerPurchasePack: 10, gstRate: 5, gstType: 'TAXABLE', active: true,
  ingredients: [{ ingredientName: 'Paracetamol', strengthValue: 500, strengthUnit: 'mg', strengthText: '', ingredientRole: 'ACTIVE' }],
  identifiers: [{ scheme: 'LOCAL', value: 'PR470-' + suffix, packagingLevel: 'EACH', primary: true, verified: false }],
  packages: [
    { packageCode: 'PURCHASE', packageName: 'STRIP', containedQuantity: 10, containedUnitCode: 'TABLET', basePackage: false },
    { packageCode: 'BASE', packageName: 'TABLET', containedQuantity: 1, containedUnitCode: 'TABLET', basePackage: true }
  ]
};
try {
  await db.connect();
  const setup = await context.request.get(base + '/api/v1/setup/status');
  assert.equal(setup.status(), 200, await setup.text());
  assert.equal((await setup.json()).configured, false);
  const csrf0 = await (await context.request.get(base + '/api/v1/auth/csrf')).json();
  const bootstrap = await context.request.post(base + '/api/v1/setup/first-admin', {
    headers: { [csrf0.headerName]: csrf0.token },
    data: {
      businessName: 'PR470 Test Pharmacy', businessPhone: '+910000000001',
      businessEmail: 'business@example.invalid', branchName: 'CI Main Branch',
      branchPhone: '+910000000002', branchEmail: 'branch@example.invalid',
      username, adminEmail: email, firstName: 'PR470', lastName: 'Admin',
      adminPhone: '+910000000003', password
    }
  });
  assert.equal(bootstrap.status(), 200, await bootstrap.text());
  const setupResult = await bootstrap.json();
  const branchId = Number(setupResult.branchId);
  assert.ok(Number.isSafeInteger(branchId) && branchId > 0, 'First-run setup must return the created MAIN branch ID for branch-owned stock fixtures.');

  await page.goto(base + '/login.html');
  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(password);
  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForURL('**/index.html', { timeout: 20000 });
  // Prove login succeeded on instance one before checking replication to instance two.
  const firstInstance = await page.evaluate(async () => {
    const response = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
    return { status: response.status, body: await response.json() };
  });
  assert.equal(firstInstance.status, 200, 'First instance must establish the authenticated browser session: ' + JSON.stringify(firstInstance.body));
  assert.equal(firstInstance.body.username, username);
  const sessionCookies = await context.cookies();
  assert.ok(sessionCookies.length > 0, 'Authenticated browser must hold its session cookie; browser URL=' + page.url() + '; cookies=' + JSON.stringify(sessionCookies.map(({name,domain,path,secure}) => ({name,domain,path,secure}))));
  const sessionCookieHeader = sessionCookies.map(cookie => `${cookie.name}=${cookie.value}`).join('; ');
  // Send the exact browser session cookie to the second JVM on the same host.
  const secondInstance = await context.request.get('http://127.0.0.1:8082/api/v1/auth/me', { headers: { Cookie: sessionCookieHeader } });
  assert.equal(secondInstance.status(), 200, 'Second Spring Boot instance must restore the shared authenticated session: ' + await secondInstance.text());
  assert.equal((await secondInstance.json()).username, username, 'Second instance must restore the same authenticated user from the shared session store.');
  const csrf = await page.evaluate(async () => {
    const response = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin' });
    return await response.json();
  });
  // Login invalidates the pre-authentication CSRF token. Capture the cookie jar
  // again after /csrf issues the authenticated token so the header and cookie match.
  const authenticatedCookies = await context.cookies();
  const csrfCookie = authenticatedCookies.find(cookie => cookie.name === 'XSRF-TOKEN');
  assert.ok(csrfCookie?.value, 'Authenticated CSRF cookie must be present after fetching /api/v1/auth/csrf.');
  const cookieHeader = authenticatedCookies.map(cookie => `${cookie.name}=${cookie.value}`).join('; ');
  const headers = { [csrf.headerName]: csrf.token, Cookie: cookieHeader };

  // Confirm the generated fixture identifier is unused before creating a medicine.
  // Keep the catalogue's global identifier uniqueness constraint intact.
  const fixtureIdentifiers = ['PR470-' + suffix, 'PR470-IMPORT-' + suffix];
  for (const fixtureIdentifier of fixtureIdentifiers) {
    const identifierCollision = await db.query(
      'SELECT catalogue_id, identifier_scheme, identifier_value, packaging_level FROM medicine_catalogue_identifiers WHERE identifier_scheme=$1 AND identifier_value=$2 AND packaging_level=$3',
      ['LOCAL', fixtureIdentifier, 'EACH']
    );
    assert.equal(
      identifierCollision.rowCount,
      0,
      'Generated PR470 fixture identifier is already assigned; refusing to continue: ' + JSON.stringify(identifierCollision.rows)
    );
  }

  const addPayload = {
    ...common,
    medicineName: 'PR470 Add Product ' + suffix,
    brandName: 'PR470 Brand ' + suffix, manufacturer: 'PR470 Manufacturer',
    marketer: 'PR470 Marketer', concentration: '500 mg', routeOfAdministration: 'Oral',
    dosageFormDetails: 'Immediate release', packagingType: 'Strip', packQuantity: 10,
    packQuantityUnit: 'TABLET', canSellLoose: true, hsnCode: '30049099',
    prescriptionRequired: false, controlledMedicine: false, drugLicenseDetails: 'DL-PR470',
    dpcoPriceControlled: false, priceControlReference: 'DPCO-TEST',
    reorderLevel: 20, maximumStockLevel: 200, reorderQuantity: 50,
    defaultSellingPrice: 12.5, defaultDiscountPct: 0, storageCondition: 'ROOM_TEMPERATURE',
    coldChainRequired: false, sterile: false, warranty: 'N/A',
    description: 'Synthetic acceptance fixture', notes: 'PR470 runtime test'
  };
  const add = await context.request.post(base + '/api/v1/pharmacy/medicines', { headers, data: addPayload });
  assert.equal(add.status(), 200, await add.text());

  const added = await add.json();

  // Create a synthetic received batch directly in the disposable CI database.
  // No production or user database is used by this acceptance workflow.
  const batchInsert = await db.query(
    "INSERT INTO pharmacy_stock_batches(branch_id,medicine_id,batch_number,expiry_date,purchase_rate,mrp,quantity_on_hand) VALUES($1,$2,$3,'2099-12-31',5,12,5) RETURNING id",
    [branchId, added.id, 'PR470-BATCH-' + suffix]
  );
  const batchId = batchInsert.rows[0].id;
  const salePayload = {
    pharmacyState: 'Karnataka', placeOfSupplyState: 'Karnataka',
    billingFor: 'Self', paymentMode: 'Cash', fulfilment: 'Counter pickup',
    lines: [{ medicineId: added.id, quantity: 1, unitPrice: 10, discountPct: 0, gstRate: 5 }]
  };
  const compliance = async batchStatus => context.request.put(base + '/api/v1/pharmacy/batches/' + batchId + '/compliance', { headers, data: {
    batchStatus, purchaseRate: 5, batchMrp: 12, gstRate: 5, gstAmount: 0,
    coldChainVerified: false, recallReference: batchStatus === 'RECALLED' ? 'CI-RECALL-470' : null,
    quarantineReason: batchStatus === 'QUARANTINED' ? 'CI quarantine test' : null
  }});
  const recalled = await compliance('RECALLED');
  assert.equal(recalled.status(), 200, await recalled.text());
  const recalledFlags = await db.query('SELECT recalled,quarantined FROM pharmacy_stock_batches WHERE id=$1',[batchId]);
  assert.equal(recalledFlags.rows[0].recalled,true,'Recall decision must set the canonical batch sale-block flag.');
  const recalledSale = await context.request.post(base + '/api/v1/pharmacy/sales', { headers, data: salePayload });
  assert.equal(recalledSale.status(), 400, 'A recalled batch must be excluded from sale allocation.');
  assert.match(await recalledSale.text(), /Insufficient eligible stock|recalled and quarantined/i);

  const quarantined = await compliance('QUARANTINED');
  assert.equal(quarantined.status(), 200, await quarantined.text());
  const quarantineFlags = await db.query('SELECT recalled,quarantined FROM pharmacy_stock_batches WHERE id=$1',[batchId]);
  assert.equal(quarantineFlags.rows[0].recalled,false);
  assert.equal(quarantineFlags.rows[0].quarantined,true,'Quarantine decision must set the canonical batch sale-block flag.');
  const quarantinedSale = await context.request.post(base + '/api/v1/pharmacy/sales', { headers, data: salePayload });
  assert.equal(quarantinedSale.status(), 400, 'A quarantined batch must be excluded from sale allocation.');
  assert.match(await quarantinedSale.text(), /Insufficient eligible stock|recalled and quarantined/i);

  const released = await compliance('AVAILABLE');
  assert.equal(released.status(), 200, await released.text());
  const availableSale = await context.request.post(base + '/api/v1/pharmacy/sales', { headers, data: salePayload });
  assert.equal(availableSale.status(), 200, 'An available batch with stock must remain saleable after release.');
  const remainingBatch = await db.query('SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=$1',[batchId]);
  assert.equal(Number(remainingBatch.rows[0].quantity_on_hand),4,'Successful sale must deduct exactly one unit.');


  // Open the actual bulk-registration module in the authenticated browser.
  await page.evaluate(() => {
    if (!window.DLMMedicineBulk?.open) throw new Error('Medicine bulk registration module is not loaded by the application');
    window.DLMMedicineBulk.open();
  });
  await page.locator('#mbFile').waitFor();
  const template = await context.request.get(base + '/api/v1/pharmacy/medicine-bulk/template', { headers: { Cookie: cookieHeader } });
  assert.equal(template.status(), 200);
  const workbook = XLSX.read(await template.body(), { type: 'buffer' });
  const sheet = workbook.Sheets['Medicine Registration'];
  assert.ok(sheet);
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const fieldValues = {
    'Product Name *': 'PR470 Excel Import ' + suffix,
    'Generic Name': common.genericName, 'Brand Name': addPayload.brandName,
    'Manufacturer': addPayload.manufacturer, 'Marketer': addPayload.marketer,
    'Product Category *': common.productCategory, 'Product Type *': common.productType, 'Category *': common.categoryName, 'Subcategory': common.subcategoryName,
    'Dosage Form': common.dosageForm, 'Strength': common.strength,
    'Concentration': addPayload.concentration, 'Route of Administration': addPayload.routeOfAdministration,
    'Dosage Form Details': addPayload.dosageFormDetails, 'Pack Description *': common.packSize,
    'Packaging Type': 'Strip', 'Pack Quantity': 10, 'Pack Quantity Unit': 'TABLET',
    'Purchase Unit': common.purchaseUnit, 'Base Stock Unit *': common.baseStockUnit, 'Sale Unit *': common.saleUnit,
    'Units per Purchase Pack': 10, 'Allow Loose Sale (TRUE/FALSE)': 'TRUE',
    'HSN Code': '30049099', 'GST Rate': 5, 'GST Treatment': 'TAXABLE',
    'Prescription Required (TRUE/FALSE)': 'FALSE', 'Controlled Medicine (TRUE/FALSE)': 'FALSE',
    'Drug Licence Details': 'DL-PR470', 'DPCO Price Controlled (TRUE/FALSE)': 'FALSE',
    'Price Control Reference': 'DPCO-TEST', 'Minimum Stock Level': 20,
    'Maximum Stock Level': 200, 'Reorder Quantity': 50,
    'Storage Condition': 'ROOM_TEMPERATURE', 'Cold-chain Required (TRUE/FALSE)': 'FALSE',
    'Default Selling Price': 12.5, 'Default Discount (%)': 0,
    'Sterile (TRUE/FALSE)': 'FALSE', 'Warranty': 'N/A',
    'Product Description': 'Synthetic acceptance fixture', 'Internal Notes': 'PR470 runtime test',
    'Active (TRUE/FALSE)': 'TRUE', 'Ingredients JSON': JSON.stringify(common.ingredients),
    'Product Identifiers JSON': JSON.stringify([{ scheme: 'LOCAL', value: 'PR470-IMPORT-' + suffix, packagingLevel: 'EACH', primary: true, verified: false }]), 'Packages JSON': JSON.stringify(common.packages), 'Product Image Gallery JSON': ''
  };
  matrix.push(matrix[0].map(label => Object.hasOwn(fieldValues, label) ? fieldValues[label] : ''));
  workbook.Sheets['Medicine Registration'] = XLSX.utils.aoa_to_sheet(matrix);
  const fileBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  await page.locator('#mbFile').setInputFiles({ name: 'pr469-acceptance.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: fileBuffer });
  await page.locator('#mbPreview').click();
  await page.waitForFunction(() => document.querySelector('#mbResults')?.innerText?.length > 0);
  assert.match(await page.locator('#mbResults').innerText(), /valid|preview/i);

  const multipart = { file: { name: 'pr469-acceptance.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: fileBuffer } };
  const preview = await context.request.post(base + '/api/v1/pharmacy/medicine-bulk/preview', { headers, multipart });
  assert.equal(preview.status(), 200, await preview.text());
  const previewJson = await preview.json();
  assert.equal(previewJson.totalRows, 1);
  assert.equal(previewJson.validRows, 1);
  const imported = await context.request.post(base + '/api/v1/pharmacy/medicine-bulk/import', { headers, multipart });
  assert.equal(imported.status(), 200, await imported.text());
  const result = await imported.json();
  assert.equal(result.createdCount, 1);
  const importedId = result.medicineIds[0];

  const scalarKeys = ['generic_name','brand_name','manufacturer','marketer','product_category','product_type','dosage_form','strength','concentration','route_of_administration','dosage_form_details','pack_size','packaging_type','pack_quantity','pack_quantity_unit','purchase_unit','base_stock_unit','sale_unit','category_name','subcategory_name','units_per_purchase_pack','can_sell_loose','hsn_code','gst_rate','gst_type','prescription_required','controlled_medicine','drug_license_details','dpco_price_controlled','price_control_reference','reorder_level','maximum_stock_level','reorder_quantity','storage_condition','cold_chain_required','default_selling_price','default_discount_pct','sterile','warranty','description','notes','active'];
  const persisted = await db.query('SELECT * FROM pharmacy_medicines WHERE id = ANY($1::bigint[]) ORDER BY id', [[added.id, importedId]]);
  assert.equal(persisted.rowCount, 2);
  // node-postgres returns PostgreSQL BIGINT values as strings; API JSON IDs may be numbers.
  // Normalize IDs before locating rows so the parity assertions compare the intended records.
  const a = persisted.rows.find(r => String(r.id) === String(added.id));
  const b = persisted.rows.find(r => String(r.id) === String(importedId));
  assert.ok(a, 'Add Product row must be present in the persisted acceptance results.');
  assert.ok(b, 'Excel-imported row must be present in the persisted acceptance results.');
  for (const key of scalarKeys) assert.deepEqual(b[key], a[key], 'Add Product and Excel values differ for ' + key);
  const nested = async id => {
    const catalogue = '(SELECT catalogue_id FROM pharmacy_medicines WHERE id=$1)';
    const ingredients = await db.query('SELECT ingredient_name,strength_value,strength_unit_code,strength_text,ingredient_role,sort_order FROM medicine_catalogue_ingredients WHERE catalogue_id=' + catalogue + ' ORDER BY sort_order,id', [id]);
    const identifiers = await db.query('SELECT identifier_scheme,identifier_value,packaging_level,is_primary,verified FROM medicine_catalogue_identifiers WHERE catalogue_id=' + catalogue + ' ORDER BY is_primary DESC,id', [id]);
    const packages = await db.query('SELECT package_code,package_name,contained_quantity,contained_unit_code,is_base_package FROM medicine_catalogue_packages WHERE catalogue_id=' + catalogue + ' ORDER BY package_code', [id]);
    return { ingredients: ingredients.rows, identifiers: identifiers.rows, packages: packages.rows };
  };
  const addNested = await nested(added.id);
  const importNested = await nested(importedId);
  assert.deepEqual(importNested.ingredients, addNested.ingredients, 'Ingredient data must match between Add Product and Excel import');
  assert.deepEqual(importNested.packages, addNested.packages, 'Package data must match between Add Product and Excel import');
  assert.equal(addNested.identifiers.length, 1);
  assert.equal(importNested.identifiers.length, 1);
  assert.equal(addNested.identifiers[0].identifier_scheme, importNested.identifiers[0].identifier_scheme);
  assert.equal(addNested.identifiers[0].packaging_level, importNested.identifiers[0].packaging_level);
  assert.notEqual(addNested.identifiers[0].identifier_value, importNested.identifiers[0].identifier_value,
    'Separate products must retain distinct globally unique identifiers');
  const master = await context.request.get(base + '/api/v1/pharmacy/medicines?q=' + encodeURIComponent('PR470 Excel Import ' + suffix), { headers: { Cookie: cookieHeader } });
  assert.equal(master.status(), 200);
  const masterRows = await master.json();
  assert.equal(masterRows.length, 1);
  assert.match(masterRows[0].ingredients_summary, /Paracetamol/);
  assert.match(masterRows[0].identifiers_summary, /PR470-/);

  const supplier = await context.request.post(base + '/api/v1/pharmacy/suppliers', {
    headers, data: {
      supplierName: 'PR470 Supplier ' + suffix, stateName: 'Karnataka',
      gstin: '29ABCDE1234F1Z5', bankName: 'Test Bank', accountHolderName: 'PR470 Test',
      accountNumber: '000123456789', ifscCode: 'TEST0000123', upiId: 'pr469@example.invalid'
    }
  });
  assert.equal(supplier.status(), 200, await supplier.text());
  const supplierRow = await supplier.json();
  assert.match(supplierRow.supplier_code, /^SUP-\d{6}$/);
  assert.equal(supplierRow.state_name, 'Karnataka');
  const removedLegacyStateCode = await db.query("SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='pharmacy_suppliers' AND column_name='state_code'");
  assert.equal(removedLegacyStateCode.rowCount, 0, 'PR470 must retire the legacy supplier state_code column');
  assert.equal(supplierRow.bank_name, 'Test Bank');
  assert.equal(supplierRow.upi_id, 'pr469@example.invalid');

  console.log('PR470 runtime acceptance passed: disposable PostgreSQL, authenticated Chromium, medicine bulk registration, catalogue parity, and recall/quarantine sale-block enforcement.');
} finally {
  await db.end().catch(() => {});
  await browser.close();
}
