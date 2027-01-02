import { chromium } from "playwright";
import pg from "pg";
import assert from "node:assert/strict";

const base = process.env.BASE_URL;
const second = process.env.SECOND_INSTANCE_URL;
const pool = new pg.Pool({ connectionString: process.env.TEST_DB_URL });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const password = "PR471-CI-Only!Pass2026";
const username = "pr471admin";
let checks = 0;
let approverContext;
const check = (condition, message) => { assert.ok(condition, message); checks++; console.log("PASS:", message); };

try {
  const health1 = await (await fetch(base + "/actuator/health")).json();
  const health2 = await (await fetch(second + "/actuator/health")).json();
  check(health1.status === "UP" && health2.status === "UP", "both Spring Boot instances are healthy");

  await page.goto(base + "/login.html", { waitUntil: "domcontentloaded" });
  const setupStatus = await page.request.get(base + "/api/v1/setup/status");
  assert.equal(setupStatus.status(), 200);
  assert.equal((await setupStatus.json()).setupStatus, "NOT_CONFIGURED");

  const csrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(csrfResponse.status(), 200);
  const csrf = await csrfResponse.json();
  const cookies = await page.context().cookies();
  const xsrf = cookies.find(c => c.name === "XSRF-TOKEN");
  check(Boolean(xsrf && csrf.token), "anonymous CSRF token issued to browser");

  const setupPayload = {
    businessName: "PR471 Runtime Pharmacy",
    businessPhone: "9876543210",
    businessEmail: "business@pr471.invalid",
    branchName: "Main Branch",
    branchPhone: "9876543211",
    branchEmail: "branch@pr471.invalid",
    username,
    adminEmail: "admin@pr471.invalid",
    firstName: "PR471",
    lastName: "Administrator",
    adminPhone: "9876543212",
    password
  };
  const setup = await page.request.post(base + "/api/v1/setup/first-admin", {
    data: setupPayload,
    headers: { [csrf.headerName]: csrf.token }
  });
  assert.equal(setup.status(), 200, "first-run bootstrap must succeed");
  const setupData = await setup.json();
  check(setupData.configured === true, "first-run setup creates business, branch and initial administrator");

  const freshCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const freshCsrf = await freshCsrfResponse.json();
  const login = await page.request.post(base + "/api/v1/auth/login", {
    data: { username, password, loginIdentifierType: "EMPLOYEE_ID" },
    headers: { [freshCsrf.headerName]: freshCsrf.token }
  });
  assert.equal(login.status(), 200, "administrator login must succeed");
  const loginData = await login.json();
  check(loginData.authenticated === true && loginData.activeBranch?.id === setupData.branchId,
    "authenticated administrator receives the expected active branch");
  const approverUser=await pool.query(`INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,active,account_status,password_change_required)
    SELECT business_id,'pr471approver','approver@pr471.invalid',password_hash,'PR471','Approver',TRUE,'ACTIVE',FALSE
    FROM app_users WHERE username=$1 RETURNING id,business_id`,[username]);
  assert.equal(approverUser.rowCount,1,"independent GRN approver account is created");
  const approverRole=await pool.query("SELECT id FROM roles WHERE business_id=$1 AND code='ADMIN' AND active=TRUE",[setupData.businessId]);
  await pool.query("INSERT INTO user_roles(user_id,role_id) VALUES($1,$2)",[approverUser.rows[0].id,approverRole.rows[0].id]);
  await pool.query(`INSERT INTO role_page_permissions(role_id,page_id,access_level,created_by,updated_by)
    SELECT $1,id,'OPERATE',$2,$2 FROM security_pages WHERE page_code='PURCHASE_INVOICES'
    ON CONFLICT(role_id,page_id) DO UPDATE SET access_level='OPERATE',updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP`,
    [approverRole.rows[0].id,approverUser.rows[0].id]);
  await pool.query("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES($1,$2,TRUE,TRUE,TRUE)",[approverUser.rows[0].id,setupData.branchId]);
  approverContext=await browser.newContext();
  const approverPage=await approverContext.newPage();
  const approverCsrf=await approverPage.request.get(base+"/api/v1/auth/csrf"),approverCsrfData=await approverCsrf.json();
  const approverLogin=await approverPage.request.post(base+"/api/v1/auth/login",{data:{username:"pr471approver",password,loginIdentifierType:"EMPLOYEE_ID"},headers:{[approverCsrfData.headerName]:approverCsrfData.token}});
  assert.equal(approverLogin.status(),200,"independent GRN approver authenticates");


  const sessionCookies = (await page.context().cookies()).filter(c => ["JSESSIONID", "XSRF-TOKEN"].includes(c.name));
  const sessionCookie = sessionCookies.find(c => c.name === "JSESSIONID");
  check(Boolean(sessionCookie), "authenticated session cookie established");
  // Spring Session URL-safe Base64-encodes the session identifier in JSESSIONID.
  const persistedSessionId = Buffer.from(sessionCookie.value, "base64url").toString("utf8");
  const sessionProbe = await pool.query(
    "SELECT primary_id, session_id, principal_name, expiry_time FROM spring_session WHERE session_id=$1",
    [persistedSessionId]
  );
  check(sessionProbe.rowCount === 1, "authenticated session is persisted in the shared PostgreSQL session store");
  console.log("SESSION DIAGNOSTIC:", JSON.stringify({
    cookieName: sessionCookie.name,
    cookieSecure: sessionCookie.secure,
    cookieSameSite: sessionCookie.sameSite,
    persistedSessionRows: sessionProbe.rowCount,
    persistedPrincipal: sessionProbe.rows[0]?.principal_name ?? null,
    sessionExpiry: sessionProbe.rows[0]?.expiry_time ?? null
  }));
  const secondMe = await fetch(second + "/api/v1/auth/me", {
    headers: { Cookie: "JSESSIONID=" + sessionCookie.value }
  });
  const secondMeBody = await secondMe.text();
  console.log("SECOND INSTANCE SESSION RESPONSE:", JSON.stringify({
    status: secondMe.status,
    body: secondMeBody.slice(0, 1000)
  }));
  check(secondMe.status === 200, "second Spring Boot instance restores authenticated session");
  const secondIdentity = JSON.parse(secondMeBody);
  check(secondIdentity.username === username && Number(secondIdentity.activeBranchId) === Number(setupData.branchId),
    "second instance restores same user and active branch context");

  const me = await page.request.get(base + "/api/v1/auth/me");
  assert.equal(me.status(), 200);
  check((await me.json()).username === username, "browser-authenticated /auth/me returns expected identity");

  const supplierCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const supplierCsrf = await supplierCsrfResponse.json();
  const supplierPayload = {
    supplierName: "PR471 Verified Supplier",
    legalBusinessName: "PR471 Verified Supplier Private Limited",
    contactPerson: "Test Contact",
    phone: "9876543210",
    email: "supplier@pr471.invalid",
    gstin: "29ABCDE1234F1Z5",
    pan: "ABCDE1234F",
    drugLicenseNumber: "DL-PR471-001",
    licenceType: "WHOLESALE",
    licenceValidFrom: "2026-01-01",
    licenceValidTo: "2028-12-31",
    supplierCategory: "DISTRIBUTOR",
    paymentTerms: "Net 30",
    creditPeriodDays: 30,
    creditLimit: 50000,
    openingBalance: 1200,
    addressLine1: "10 Test Market Road",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560001",
    country: "India"
  };
  const supplierCreate = await page.request.post(base + "/api/v1/pharmacy/supplier-master/suppliers", {
    data: supplierPayload,
    headers: { [supplierCsrf.headerName]: supplierCsrf.token }
  });
  const supplierCreateBody = await supplierCreate.text();
  assert.equal(supplierCreate.status(), 200, "supplier master creation must succeed: " + supplierCreateBody.slice(0, 500));
  const supplier = JSON.parse(supplierCreateBody);
  check(supplier.supplier_name === supplierPayload.supplierName
    && supplier.legal_business_name === supplierPayload.legalBusinessName
    && supplier.pan === supplierPayload.pan
    && supplier.licence_type === "WHOLESALE"
    && Number(supplier.credit_period_days) === 30,
    "supplier master persists business identity, tax, licence and payment terms");
  const supplierId = Number(supplier.id);
  const supplierDb = await pool.query(
    "SELECT business_id,supplier_status,opening_balance FROM pharmacy_suppliers WHERE id=$1",
    [supplierId]
  );
  check(supplierDb.rowCount === 1 && Number(supplierDb.rows[0].business_id) === Number(setupData.businessId)
    && supplierDb.rows[0].supplier_status === "ACTIVE",
    "supplier identity is owned by the authenticated business");
  const supplierBranch = await pool.query(
    "SELECT active FROM pharmacy_supplier_branches WHERE business_id=$1 AND supplier_id=$2 AND branch_id=$3",
    [setupData.businessId,supplierId,setupData.branchId]
  );
  check(supplierBranch.rowCount === 1 && supplierBranch.rows[0].active === true,
    "new supplier is activated at the current branch only");
  const openingLedger = await pool.query(
    "SELECT debit,credit,balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 AND transaction_type='OPENING' AND reference_type='PR471_OPENING_BALANCE'",
    [supplierId]
  );
  check(openingLedger.rowCount === 1 && Number(openingLedger.rows[0].credit) === 1200
    && Number(openingLedger.rows[0].balance_after) === 1200,
    "opening balance is posted once to the existing supplier ledger");

  const documentCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const documentCsrf = await documentCsrfResponse.json();
  const documentBytes = Buffer.from("PR471 supplier document acceptance fixture", "utf8");
  const documentUpload = await page.request.post(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/documents", {
    data: {
      fileName: "supplier-licence-test.txt",
      contentType: "text/plain",
      documentType: "DRUG_LICENCE",
      contentBase64: documentBytes.toString("base64")
    },
    headers: { [documentCsrf.headerName]: documentCsrf.token }
  });
  assert.equal(documentUpload.status(), 200, "supplier document upload must succeed");
  const uploadedDocument = await documentUpload.json();
  check(uploadedDocument.original_file_name === "supplier-licence-test.txt",
    "supplier document metadata and bytes are persisted");
  const documentList = await page.request.get(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/documents");
  check(documentList.status() === 200 && (await documentList.json()).length === 1,
    "supplier documents are retrievable within the owning business");

  const medicine = await pool.query(
    "INSERT INTO pharmacy_medicines(business_id,sku,medicine_name) VALUES($1,$2,'PR471 Supplier Test Medicine') RETURNING id",
    [setupData.businessId,"PR471-SUPPLIER-TEST-" + Date.now()]
  );
  const medicineId = Number(medicine.rows[0].id);
  const catalogueCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const catalogueCsrf = await catalogueCsrfResponse.json();
  const catalogueAdd = await page.request.post(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/catalogue", {
    data: { medicineId, supplierItemCode: "PR471-ITEM-01", preferred: true },
    headers: { [catalogueCsrf.headerName]: catalogueCsrf.token }
  });
  assert.equal(catalogueAdd.status(), 200, "supplier catalogue membership must save");
  check((await catalogueAdd.json()).preferred === true, "supplier catalogue membership is business-wide");

  const today = new Date().toISOString().slice(0,10);
  const tomorrow = new Date(Date.now()+86400000).toISOString().slice(0,10);
  const rateCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const rateCsrf = await rateCsrfResponse.json();
  const rateOne = await page.request.post(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/rates", {
    data: { medicineId, purchaseRate: 42.5, taxPercent: 5, effectiveFrom: today },
    headers: { [rateCsrf.headerName]: rateCsrf.token }
  });
  assert.equal(rateOne.status(), 200, "first branch-specific supplier rate must save");
  const rateCsrfTwoResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const rateCsrfTwo = await rateCsrfTwoResponse.json();
  const rateTwo = await page.request.post(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/rates", {
    data: { medicineId, purchaseRate: 44, taxPercent: 5, effectiveFrom: tomorrow },
    headers: { [rateCsrfTwo.headerName]: rateCsrfTwo.token }
  });
  const rateTwoBody = await rateTwo.text();
  assert.equal(rateTwo.status(), 200, "replacement supplier rate must save: " + rateTwoBody.slice(0, 500));
  const rateEvents = await pool.query(
    "SELECT event_type,purchase_rate FROM pharmacy_supplier_rate_history WHERE business_id=$1 AND supplier_id=$2 AND branch_id=$3 AND medicine_id=$4 ORDER BY id",
    [setupData.businessId,supplierId,setupData.branchId,medicineId]
  );
  check(rateEvents.rowCount === 3 && rateEvents.rows[1].event_type === "SUPERSEDED"
    && Number(rateEvents.rows[2].purchase_rate) === 44,
    "supplier rate changes preserve immutable append-only history");
  const performance = await page.request.get(base + "/api/v1/pharmacy/supplier-master/suppliers/" + supplierId + "/performance");
  check(performance.status() === 200 && Number((await performance.json()).current_payable_balance) === 1200,
    "supplier performance is derived from the supplier ledger");


  // PR472 GRN API and persisted inventory acceptance.
  const procurementCsrf = async () => {
    const response = await page.request.get(base + "/api/v1/auth/csrf");
    assert.equal(response.status(), 200, "procurement CSRF token must be available");
    return response.json();
  };
  const procurementPostAsApprover = async (path,data) => { const tokenResponse=await approverPage.request.get(base+"/api/v1/auth/csrf"); const token=await tokenResponse.json(); return approverPage.request.post(base+path,{data,headers:{[token.headerName]:token.token}}); };
  const procurementPost = async (path, data) => {
    const token = await procurementCsrf();
    return page.request.post(base + path, { data, headers: { [token.headerName]: token.token } });
  };
  const procurementPut = async (path, data) => {
    const token = await procurementCsrf();
    return page.request.put(base + path, { data, headers: { [token.headerName]: token.token } });
  };
  const createApprovedOrder = async (orderNumber, quantity, medicineIds = [medicineId]) => {
    const created = await procurementPost("/api/v1/pharmacy/procurement/orders", {
      supplierId, orderNumber, orderDate: today,
      lines: [{ medicineId, quantity, ptr: 42.5, pts: 45, gstRate: 5 }]
    });
    const body = await created.text();
    assert.equal(created.status(), 200, "purchase order must be created: " + body.slice(0, 500));
    const order = JSON.parse(body);
    const historyResponse = await page.request.get(base + "/api/v1/pharmacy/procurement/orders/" + order.id + "/history");
    const historyBody = await historyResponse.text();
    assert.equal(historyResponse.status(), 200, "purchase order history must be branch-authorized: " + historyBody.slice(0, 300));
    const initialHistory = JSON.parse(historyBody);
    check(initialHistory.some(event => event.action === "CREATED"), "purchase order history includes its creation audit event");
    const amended = await procurementPut("/api/v1/pharmacy/procurement/orders/" + order.id, {
      expectedDeliveryDate: today, termsConditions: "Runtime amendment verification",
      reason: "Verify editable draft line pricing and quantity",
      lines: medicineIds.map(id => ({ medicineId: id, quantity: quantity + 5, freeQuantity: 2, ptr: 43.5, pts: 45,
        discountPct: 2, schemeCode: "", schemeAmount: 1, gstRate: 5 }))
    });
    const amendedBody = await amended.text();
    assert.equal(amended.status(), 200, "draft PO line amendment must persist: " + amendedBody.slice(0, 500));
    const amendedOrder = JSON.parse(amendedBody);
    check(amendedOrder.lines.length === medicineIds.length && amendedOrder.lines.every(line => Number(line.ordered_quantity) === quantity + 5), "PO amendment persists every medicine line and revised ordered quantity");
    check(Number(amendedOrder.lines[0].ptr) === 43.5, "PO amendment persists revised PTR");
    const submitted = await procurementPost("/api/v1/pharmacy/procurement/orders/" + order.id + "/submit", {});
    const submitBody = await submitted.text();
    assert.equal(submitted.status(), 200, "purchase order must be submitted for approval: " + submitBody.slice(0, 500));
    const approved = await procurementPost("/api/v1/pharmacy/procurement/orders/" + order.id + "/approve", { approve: true });
    assert.equal(approved.status(), 200, "purchase order must be approved");
    return { orderId: Number(order.id), lineId: Number(amendedOrder.lines[0].id), secondLineId: Number(amendedOrder.lines[1]?.id), thirdLineId: Number(amendedOrder.lines[2]?.id), lineIds: amendedOrder.lines.map(line => Number(line.id)) };
  };

  const rejectedPoOrderResponse = await procurementPost("/api/v1/pharmacy/procurement/orders", {
    supplierId, orderNumber: "PR472-REJECTED-PO-" + Date.now(), orderDate: today,
    lines: [{ medicineId, quantity: 3, ptr: 42.5, pts: 45, gstRate: 5 }]
  });
  const rejectedPoOrderBody = await rejectedPoOrderResponse.text();
  assert.equal(rejectedPoOrderResponse.status(), 200, "rejection test purchase order must be created: " + rejectedPoOrderBody.slice(0, 300));
  const rejectedPoOrder = JSON.parse(rejectedPoOrderBody);
  const rejectedSubmit = await procurementPost("/api/v1/pharmacy/procurement/orders/" + rejectedPoOrder.id + "/submit", {});
  assert.equal(rejectedSubmit.status(), 200, "rejection test purchase order must be submitted");
  const rejectedDecision = await procurementPost("/api/v1/pharmacy/procurement/orders/" + rejectedPoOrder.id + "/approve", { decision: "REJECT", reason: "Runtime rejection-state verification" });
  assert.equal(rejectedDecision.status(), 200, "purchase order rejection must be accepted");
  const rejectedPoOrderResult = await rejectedDecision.json();
  check(rejectedPoOrderResult.status === "REJECTED", "rejected purchase order remains distinct from cancellation");
  const rejectedAuditResponse = await page.request.get(base + "/api/v1/pharmacy/procurement/orders/" + rejectedPoOrder.id + "/history");
  const rejectedAudit = await rejectedAuditResponse.json();
  check(rejectedAudit.some(event => event.action === "REJECTED" && event.reason === "Runtime rejection-state verification"), "purchase order rejection reason is retained in audit history");
  const directInvoiceNumber = "PR472-INVOICE-FIRST-" + Date.now();
  const directInvoiceResponse = await procurementPost("/api/v1/pharmacy/purchases", {
    supplierId, supplierInvoiceNumber: directInvoiceNumber, invoiceDate: today,
    invoiceKind: "TAX_INVOICE", notes: "Invoice-first draft must remain pending receipt",
    lines: [{ medicineId, batchNumber: "PR472-INVOICE-FIRST-BATCH", expiryDate: "2028-12-31",
      quantity: 4, freeQuantity: 0, purchaseRate: 12.5, mrp: 20, gstRate: 5 }]
  });
  const directInvoiceBody = await directInvoiceResponse.text();
  assert.equal(directInvoiceResponse.status(), 200, "direct invoice can be saved before a GRN exists: " + directInvoiceBody.slice(0, 500));
  const directInvoice = JSON.parse(directInvoiceBody);
  check(directInvoice.intake_status === "DRAFT" && directInvoice.goods_receipt_id === null,
    "invoice-first draft persists without a premature GRN link");
  const directInvoiceDb = await pool.query(
    "SELECT goods_receipt_id,intake_status FROM pharmacy_purchase_invoices WHERE id=$1 AND business_id=$2 AND branch_id=$3",
    [directInvoice.id, setupData.businessId, setupData.branchId]);
  const prematurePayable = await pool.query(
    "SELECT COUNT(*)::int AS count FROM pharmacy_supplier_ledger WHERE reference_id=$1 AND transaction_type='PURCHASE'",
    [directInvoice.id]);
  check(directInvoiceDb.rowCount === 1 && directInvoiceDb.rows[0].goods_receipt_id === null
    && directInvoiceDb.rows[0].intake_status === "DRAFT" && prematurePayable.rows[0].count === 0,
    "invoice-first draft is persisted in branch scope without recognising supplier payable");

  // The API checks above use page.request while the browser remains on login.html.
  // Return to the authenticated application shell before exercising its navigation.
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.locator("#nav .dlm-pharmacy-purchases > summary").waitFor({ state: "visible", timeout: 15000 });
  await page.locator("#nav .dlm-pharmacy-purchases > summary").click();
  await page.locator('#nav [data-pharmacy-page="purchases"]').click();
  await page.getByRole("heading", { name: "Purchase Invoices" }).waitFor({ timeout: 15000 });
  const invoiceRow = page.locator("#purchaseRegisterTable tbody tr").filter({ hasText: directInvoiceNumber });
  await invoiceRow.getByRole("button", { name: "View" }).click();
  await page.getByRole("heading", { name: "Purchase Review" }).waitFor({ timeout: 15000 });
  check(await page.getByRole("button", { name: "Create GRN for this invoice" }).count() === 1,
    "saved invoice draft offers navigation to the dedicated GRN workflow");
  await page.getByRole("button", { name: "Create GRN for this invoice" }).click();
  try {
    await page.locator(".proc-tabs button[data-proc-tab='grns'].active").waitFor({ timeout: 15000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      appText: document.querySelector("#app")?.innerText?.slice(0, 5000) || "",
      tabs: [...document.querySelectorAll(".proc-tabs button[data-proc-tab]")].map(b => ({tab:b.dataset.procTab,active:b.classList.contains("active")})),
      procurementModule: typeof window.DLMProcurement,
      routerModule: typeof window.DLMApplicationRouter?.navigate,
      access: window.EFFECTIVE_ACCESS?.pages?.PURCHASE_INVOICES?.accessLevel || "missing"
    }));
    console.error("GRN NAVIGATION DIAGNOSTIC:", JSON.stringify(diagnostic));
    throw error;
  }
  await page.getByRole("heading", { name: "Goods Receipt Notes" }).waitFor({ state: "visible", timeout: 15000 });
  check(await page.getByRole("heading", { name: "Goods Receipt Notes" }).count() === 1,
    "invoice-first workflow opens the existing Goods Receipt module without losing the saved invoice draft");


  const partialMedicineRows = await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name) VALUES($1,$2,'PR472 GRN Medicine Two'),($1,$3,'PR472 GRN Medicine Three') RETURNING id", [setupData.businessId, "PR472-GRN-MED-2-" + Date.now(), "PR472-GRN-MED-3-" + Date.now()]);
  const partialMedicineIds = [medicineId, ...partialMedicineRows.rows.map(row => Number(row.id))];
  const partialOrder = await createApprovedOrder("PR472-GRN-PARTIAL-" + Date.now(), 100, partialMedicineIds);
  const partialBatch = "PR472-BATCH-PARTIAL-" + Date.now();
  const partialGrnResponse = await procurementPost("/api/v1/pharmacy/procurement/grns", {
    sourceType: "PO", orderId: partialOrder.orderId, supplierId,
    lines: [{ orderLineId: partialOrder.lineId, receivedQuantity: 10, rejectedQuantity: 2,
      damagedQuantity: 2, shortQuantity: 95, excessQuantity: 0, wrongMedicine: false,
      batchNumber: partialBatch, manufacturingDate: today,
      expiryDate: "2028-12-31", mrp: 60 },
      { orderLineId: partialOrder.secondLineId, receivedQuantity: 3, rejectedQuantity: 0,
        damagedQuantity: 0, shortQuantity: 102, excessQuantity: 0, wrongMedicine: false,
        batchNumber: partialBatch + "-2", manufacturingDate: today,
        expiryDate: "2028-12-31", mrp: 60 },
      { orderLineId: partialOrder.thirdLineId, receivedQuantity: 4, rejectedQuantity: 1,
        damagedQuantity: 1, shortQuantity: 101, excessQuantity: 0, wrongMedicine: false,
        batchNumber: partialBatch + "-3", manufacturingDate: today,
        expiryDate: "2028-12-31", mrp: 60 }]
  });
  const partialGrnBody = await partialGrnResponse.text();
  assert.equal(partialGrnResponse.status(), 200, "partial GRN must be created: " + partialGrnBody.slice(0, 500));
  const partialGrn = JSON.parse(partialGrnBody);
  check(partialGrn.status === "PENDING_INSPECTION", "newly created GRN enters pending inspection before any posting attempt");
  check(/^GRN-BR\d{2,}-\d{4}-\d{6}$/.test(partialGrn.grn_number), "GRN number is generated by the system in branch/year sequence");
  check(partialGrn.lines.length === 3 && partialGrn.lines.every(line => Number(line.grn_id) === Number(partialGrn.id)), "one GRN stores three medicine lines under one receipt header");
  const unpostedGrnInvoiceNumber = "PR472-UNPOSTED-GRN-INVOICE-" + Date.now();
  const unpostedGrnInvoiceResponse = await procurementPost("/api/v1/pharmacy/purchases", {
    supplierId, supplierInvoiceNumber: unpostedGrnInvoiceNumber, invoiceDate: today,
    goodsReceiptId: Number(partialGrn.id), supplierDeclaredGrandTotal: 409.75,
    lines: [
      { medicineId: partialMedicineIds[0], batchNumber: partialBatch,
        expiryDate: "2028-12-31", quantity: 6, freeQuantity: 0, purchaseRate: 37.25, mrp: 60, gstRate: 0 },
      { medicineId: partialMedicineIds[1], batchNumber: partialBatch + "-2",
        expiryDate: "2028-12-31", quantity: 3, freeQuantity: 0, purchaseRate: 37.25, mrp: 60, gstRate: 0 },
      { medicineId: partialMedicineIds[2], batchNumber: partialBatch + "-3",
        expiryDate: "2028-12-31", quantity: 2, freeQuantity: 0, purchaseRate: 37.25, mrp: 60, gstRate: 0 }
    ]
  });
  const unpostedGrnInvoiceBody = await unpostedGrnInvoiceResponse.text();
  assert.equal(unpostedGrnInvoiceResponse.status(), 200,
    "invoice draft creation must accept an existing unposted GRN: " + unpostedGrnInvoiceBody.slice(0, 500));
  const unpostedGrnInvoice = JSON.parse(unpostedGrnInvoiceBody);
  check(unpostedGrnInvoice.intake_status === "DRAFT"
    && Number(unpostedGrnInvoice.goods_receipt_id) === Number(partialGrn.id),
    "invoice is saved as a draft against the unposted GRN");
  const prematureInvoicePost = await procurementPost(
    "/api/v1/pharmacy/purchases/" + unpostedGrnInvoice.id + "/post", {});
  check(prematureInvoicePost.status() === 400,
    "invoice posting remains blocked while its linked GRN is unposted");
  const prematureFinancialRows = await pool.query(
    "SELECT (SELECT COUNT(*)::int FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE' AND reference_id=$1) AS payable_rows, (SELECT COUNT(*)::int FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$2) AS stock_rows",
    [unpostedGrnInvoice.id, partialGrn.id]
  );
  check(prematureFinancialRows.rows[0].payable_rows === 0
    && prematureFinancialRows.rows[0].stock_rows === 0,
    "unposted GRN and invoice draft create neither stock nor supplier payable");
  const pendingPost = await procurementPostAsApprover("/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/approve-and-post", { approve: true });
  check(pendingPost.status() === 409, "GRN posting is blocked while inspection remains pending");
  const partialLineId = Number(partialGrn.lines[0].id);
  const partialSecondLineId = Number(partialGrn.lines[1].id);
  const partialThirdLineId = Number(partialGrn.lines[2].id);
  const wrongMedicineAttempt = await procurementPut(
    "/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/lines/" + partialLineId + "/inspection",
    { acceptedQuantity: 6, rejectedQuantity: 2, damagedQuantity: 2, wrongMedicine: true,
      batchNumber: "PR472-BATCH-WRONG", expiryDate: "2028-12-31", mrp: 60 }
  );
  const wrongMedicineBody = await wrongMedicineAttempt.text();
  check(wrongMedicineAttempt.status() === 400 && wrongMedicineBody.includes("Wrong medicine cannot be accepted"),
    "wrong medicine is specifically rejected after complete quantity reconciliation; actual HTTP " + wrongMedicineAttempt.status() + ": " + wrongMedicineBody.slice(0, 1000));
  const inspectedPartial = await procurementPut(
    "/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/lines/" + partialLineId + "/inspection",
    { acceptedQuantity: 6, rejectedQuantity: 2, damagedQuantity: 2, wrongMedicine: false,
      batchNumber: partialBatch, manufacturingDate: today, expiryDate: "2028-12-31", mrp: 60 }
  );
  const inspectedPartialBody = await inspectedPartial.text();
  assert.equal(inspectedPartial.status(), 200, "partial GRN inspection must save: " + inspectedPartialBody.slice(0, 500));
  const inspectedSecondPartial = await procurementPut(
    "/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/lines/" + partialSecondLineId + "/inspection",
    { acceptedQuantity: 3, rejectedQuantity: 0, damagedQuantity: 0, wrongMedicine: false,
      batchNumber: partialBatch + "-2", manufacturingDate: today, expiryDate: "2028-12-31", mrp: 60 });
  assert.equal(inspectedSecondPartial.status(), 200, "second medicine line in the same GRN can be inspected independently");
  const inspectedThirdPartial = await procurementPut(
    "/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/lines/" + partialThirdLineId + "/inspection",
    { acceptedQuantity: 2, rejectedQuantity: 1, damagedQuantity: 1, wrongMedicine: false,
      batchNumber: partialBatch + "-3", manufacturingDate: today, expiryDate: "2028-12-31", mrp: 60 });
  assert.equal(inspectedThirdPartial.status(), 200, "third medicine line in the same GRN can be inspected independently");
  const postedPartial = await procurementPostAsApprover("/api/v1/pharmacy/procurement/grns/" + partialGrn.id + "/approve-and-post", { approve: true });
  const postedPartialBody = await postedPartial.text();
  assert.equal(postedPartial.status(), 200, "inspected partial GRN must post: " + postedPartialBody.slice(0, 500));
  await page.evaluate(() => window.go("procurement"));
  await page.getByRole("heading", { name: "Procurement Lifecycle" }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Goods Receipt" }).click();
  await page.getByRole("heading", { name: "Goods Receipt Notes" }).waitFor({ timeout: 15000 });
  const postedGrnRow=page.locator("#procContent tr").filter({hasText:partialGrn.grn_number});
  await postedGrnRow.getByRole("button",{name:"History"}).click();
  await page.getByRole("heading",{name:/GRN History/}).waitFor({timeout:10000});
  check(await page.locator("#procContent").getByText("POSTED",{exact:true}).count()>=1,
    "F-205 GRN History UI opens and displays the persisted POSTED audit event");
  const inspectionHistoryRow=page.locator("#procContent tr").filter({hasText:"LINE_INSPECTED"}).first();
  const inspectionHistoryText=await inspectionHistoryRow.innerText();
  console.log("F-204 inspection history row: "+inspectionHistoryText);
  check(inspectionHistoryText.includes("Accepted")&&inspectionHistoryText.includes("Rejected")&&inspectionHistoryText.includes("Damaged"),
    "F-204 GRN History UI displays persisted before/after accepted, rejected and damaged inspection quantities");
  await page.getByRole("button",{name:"Close"}).first().click();
  await page.getByRole("heading",{name:"Goods Receipt Notes"}).waitFor({timeout:10000});

  const linkedInvoiceResponse = await procurementPost(
    "/api/v1/pharmacy/procurement/invoices/" + unpostedGrnInvoice.id + "/link-grn",
    { grnId: Number(partialGrn.id) });
  const linkedInvoiceBody = await linkedInvoiceResponse.text();
  assert.equal(linkedInvoiceResponse.status(), 200,
    "posted GRN must be linked and allocated to its invoice: " + linkedInvoiceBody.slice(0, 500));
  // F-229: the older posting path now checks the purchase-order terms too.
  const mismatchedInvoicePost = await procurementPost(
    "/api/v1/pharmacy/purchases/" + unpostedGrnInvoice.id + "/post", {});
  check(mismatchedInvoicePost.status() === 400
    && (await mismatchedInvoicePost.text()).includes("linked purchase order"),
    "older purchase path blocks an invoice whose rate, discount and GST differ from its purchase order");
  // PO terms: PTR 43.50, 2% discount, fixed amount 1.00 per 105 units, GST 5%.
  const correctedInvoice = await procurementPut("/api/v1/pharmacy/procurement/invoices/" + unpostedGrnInvoice.id, {
    supplierId, supplierInvoiceNumber: unpostedGrnInvoiceNumber, invoiceDate: today,
    purchaseOrderId: partialOrder.orderId, supplierDeclaredGrandTotal: 492.26, reason: "Correct the lines to the purchase order terms",
    lines: [[6, 0.06, ""], [3, 0.03, "-2"], [2, 0.02, "-3"]].map(([quantity, schemeAmount, suffix], index) => ({
      id: unpostedGrnInvoice.lines[index].id, medicineId: partialMedicineIds[index], batchNumber: partialBatch + suffix,
      expiryDate: "2028-12-31", quantity, freeQuantity: 0, purchaseRate: 43.5, mrp: 60, discountPct: 2, schemeAmount, gstRate: 5 }))
  });
  const correctedInvoiceBody = await correctedInvoice.text();
  assert.equal(correctedInvoice.status(), 200, "draft invoice can be corrected to the purchase order terms: " + correctedInvoiceBody.slice(0, 500));
  const releasedInvoice = await procurementPost(
    "/api/v1/pharmacy/purchases/" + unpostedGrnInvoice.id + "/post", {});
  const releasedInvoiceBody = await releasedInvoice.text();
  assert.equal(releasedInvoice.status(), 200,
    "invoice can post after its linked GRN is posted: " + releasedInvoiceBody.slice(0, 500));
  const releasedInvoiceLedger = await pool.query(
    "SELECT COUNT(*)::int AS count FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE' AND reference_id=$1",
    [unpostedGrnInvoice.id]);
  check(releasedInvoiceLedger.rows[0].count === 1,
    "supplier payable is recognised exactly once after invoice posting");
  const partialOrderDb = await pool.query(
    "SELECT received_quantity,rejected_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE id=$1",
    [partialOrder.lineId]
  );
  check(partialOrderDb.rowCount === 1 && Number(partialOrderDb.rows[0].received_quantity) === 6
    && Number(partialOrderDb.rows[0].rejected_quantity) === 4
    && Number(partialOrderDb.rows[0].outstanding_quantity) === 95,
    "partial GRN reconciles accepted, rejected/damaged and outstanding PO quantities");
  const secondOrderLineDb = await pool.query("SELECT received_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE id=$1", [partialOrder.secondLineId]);
  check(secondOrderLineDb.rowCount === 1 && Number(secondOrderLineDb.rows[0].received_quantity) === 3
    && Number(secondOrderLineDb.rows[0].outstanding_quantity) === 102,
    "second line in the same GRN independently preserves its remaining PO quantity");
  const thirdOrderLineDb = await pool.query("SELECT received_quantity,rejected_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE id=$1", [partialOrder.thirdLineId]);
  check(thirdOrderLineDb.rowCount === 1 && Number(thirdOrderLineDb.rows[0].received_quantity) === 2
    && Number(thirdOrderLineDb.rows[0].rejected_quantity) === 2 && Number(thirdOrderLineDb.rows[0].outstanding_quantity) === 101,
    "third line independently reconciles accepted, rejected/damaged and outstanding quantities");
  const partialStock = await pool.query(
    "SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE medicine_id=$1 AND batch_number=$2",
    [medicineId, partialBatch]
  );
  check(partialStock.rowCount === 1 && Number(partialStock.rows[0].quantity_on_hand) === 6,
    "only accepted GRN quantity is added to the stock batch");
  const partialLedger = await pool.query(
    "SELECT quantity_in,balance_after FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1 AND medicine_id=$2",
    [partialGrn.id, medicineId]
  );
  check(partialLedger.rowCount === 1 && Number(partialLedger.rows[0].quantity_in) === 6
    && Number(partialLedger.rows[0].balance_after) === 6,
    "GRN stock ledger records only accepted quantity");

  const rejectedOrder = await createApprovedOrder("PR472-GRN-REJECTED-" + Date.now(), 20);
  const rejectedGrnResponse = await procurementPost("/api/v1/pharmacy/procurement/grns", {
    sourceType: "PO", orderId: rejectedOrder.orderId, supplierId, grnNumber: "PR472-GRN-REJECTED-" + Date.now(),
    lines: [{ orderLineId: rejectedOrder.lineId, receivedQuantity: 5, rejectedQuantity: 5,
      damagedQuantity: 0, shortQuantity: 20, excessQuantity: 0, wrongMedicine: true,
      batchNumber: "PR472-BATCH-REJECTED", expiryDate: "2028-12-31", mrp: 60 }]
  });
  const rejectedGrnBody = await rejectedGrnResponse.text();
  assert.equal(rejectedGrnResponse.status(), 200, "fully rejected GRN must be created: " + rejectedGrnBody.slice(0, 500));
  const rejectedGrn = JSON.parse(rejectedGrnBody);
  const rejectedLineId = Number(rejectedGrn.lines[0].id);
  const inspectedRejected = await procurementPut(
    "/api/v1/pharmacy/procurement/grns/" + rejectedGrn.id + "/lines/" + rejectedLineId + "/inspection",
    { acceptedQuantity: 0, rejectedQuantity: 5, damagedQuantity: 0, wrongMedicine: true,
      batchNumber: "PR472-BATCH-REJECTED", expiryDate: "2028-12-31", mrp: 60 }
  );
  assert.equal(inspectedRejected.status(), 200, "fully rejected line inspection must save");
  const postedRejected = await procurementPostAsApprover("/api/v1/pharmacy/procurement/grns/" + rejectedGrn.id + "/approve-and-post", { approve: true });
  const postedRejectedBody = await postedRejected.text();
  assert.equal(postedRejected.status(), 200, "fully rejected inspected GRN must post: " + postedRejectedBody.slice(0, 500));
  const rejectedOrderDb = await pool.query(
    "SELECT received_quantity,rejected_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE id=$1",
    [rejectedOrder.lineId]
  );
  check(rejectedOrderDb.rowCount === 1 && Number(rejectedOrderDb.rows[0].received_quantity) === 0
    && Number(rejectedOrderDb.rows[0].rejected_quantity) === 5
    && Number(rejectedOrderDb.rows[0].outstanding_quantity) === 20,
    "fully rejected GRN reconciles PO quantities without recording accepted stock");
  const rejectedStock = await pool.query(
    "SELECT COUNT(*)::int AS count FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1",
    [rejectedGrn.id]
  );
  check(rejectedStock.rows[0].count === 0, "fully rejected GRN creates no stock ledger entry");


  const directCsrf = await procurementCsrf();
  const docBytes = Buffer.from("%PDF-1.4 PR472 secure attachment fixture", "utf8");
  const docUpload = await page.request.post(base + "/api/v1/pharmacy/procurement/attachments", {
    multipart: { kind: "SUPPLIER_DOCUMENT", file: { name: "supplier-invoice.pdf", mimeType: "application/pdf", buffer: docBytes } },
    headers: { [directCsrf.headerName]: directCsrf.token }
  });
  const docBody = await docUpload.text();
  assert.equal(docUpload.status(), 200, "secure supplier document upload must succeed: " + docBody.slice(0, 300));
  const documentAttachmentId = Number(JSON.parse(docBody).attachmentId);
  const photoCsrf = await procurementCsrf();
  const photoDataUrl = await page.evaluate(() => { const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1; const context = canvas.getContext("2d"); context.fillStyle = "#ff0000"; context.fillRect(0, 0, 1, 1); return canvas.toDataURL("image/jpeg"); });
  const photoBytes = Buffer.from(photoDataUrl.split(",")[1], "base64");
  const photoUpload = await page.request.post(base + "/api/v1/pharmacy/procurement/attachments", {
    multipart: { kind: "INSPECTION_PHOTO", file: { name: "receipt-photo.jpg", mimeType: "image/jpeg", buffer: photoBytes } },
    headers: { [photoCsrf.headerName]: photoCsrf.token }
  });
  const photoBody = await photoUpload.text();
  assert.equal(photoUpload.status(), 200, "secure inspection photo upload must succeed: " + photoBody.slice(0, 300));
  const photoAttachmentId = Number(JSON.parse(photoBody).attachmentId);
  const directGrnInvoiceDraftResponse = await procurementPost("/api/v1/pharmacy/procurement/invoices", {
    supplierId, supplierInvoiceNumber: "PR472-DIRECT-GRN-INVOICE-" + Date.now(), invoiceDate: today,
    supplierDeclaredGrandTotal: 149, lines: [{ medicineId, quantity: 4, freeQuantity: 0,
      purchaseRate: 37.25, mrp: 55, discountPct: 0, schemeAmount: 0, gstRate: 0 }]
  });
  const directGrnInvoiceDraftBody = await directGrnInvoiceDraftResponse.text();
  assert.equal(directGrnInvoiceDraftResponse.status(), 200, "direct GRN invoice draft must be created: " + directGrnInvoiceDraftBody.slice(0, 300));
  const directGrnInvoiceDraft = JSON.parse(directGrnInvoiceDraftBody), directGrnInvoiceDraftLine = directGrnInvoiceDraft.lines[0];
  const directGrnResponse = await procurementPost("/api/v1/pharmacy/procurement/grns", {
    sourceType: "DIRECT_INVOICE", supplierId, supplierInvoiceId: directGrnInvoiceDraft.id,
    supplierDocumentAttachmentId: documentAttachmentId,
    grnNumber: "PR472-GRN-DIRECT-" + Date.now(),
    lines: [{ supplierInvoiceLineId: directGrnInvoiceDraftLine.id, receivedQuantity: 4, rejectedQuantity: 1,
      damagedQuantity: 1, shortQuantity: 0, excessQuantity: 0, wrongMedicine: false,
      batchNumber: "PR472-BATCH-DIRECT", manufacturingDate: today,
      expiryDate: "2028-12-31", mrp: 55 }]
  });
  const directGrnBody = await directGrnResponse.text();
  assert.equal(directGrnResponse.status(), 200, "direct supplier GRN must be created without a PO: " + directGrnBody.slice(0, 300));
  const directGrn = JSON.parse(directGrnBody);
  check(directGrn.order_id == null && directGrn.source_type === "DIRECT_INVOICE"
    && Number(directGrn.supplier_invoice_id) === Number(directGrnInvoiceDraft.id)
    && Number(directGrn.lines[0].supplier_invoice_line_id) === Number(directGrnInvoiceDraftLine.id)
    && Number(directGrn.supplier_id) === supplierId
    && String(directGrn.supplier_document_path) === String(documentAttachmentId),
    "direct GRN retains supplier and secure document attachment");
  const directLineId = Number(directGrn.lines[0].id);
  const incompleteDirect = await procurementPut("/api/v1/pharmacy/procurement/grns/" + directGrn.id + "/lines/" + directLineId + "/inspection",
    { acceptedQuantity: 2, rejectedQuantity: 0, damagedQuantity: 1, wrongMedicine: false, batchNumber: "PR472-BATCH-DIRECT", expiryDate: "2028-12-31", mrp: 55 });
  check(incompleteDirect.status() === 400, "inspection blocks unaccounted received quantity");
  const directInspection = await procurementPut("/api/v1/pharmacy/procurement/grns/" + directGrn.id + "/lines/" + directLineId + "/inspection",
    { acceptedQuantity: 2, rejectedQuantity: 1, damagedQuantity: 1, wrongMedicine: false, batchNumber: "PR472-BATCH-DIRECT", manufacturingDate: today, expiryDate: "2028-12-31", mrp: 55, photoPaths: [photoAttachmentId] });
  const directInspectionBody = await directInspection.text();
  assert.equal(directInspection.status(), 200, "direct GRN inspection must save: " + directInspectionBody.slice(0, 300));
  const directPost = await procurementPostAsApprover("/api/v1/pharmacy/procurement/grns/" + directGrn.id + "/approve-and-post", { approve: true });
  const directPostBody = await directPost.text();
  assert.equal(directPost.status(), 200, "direct GRN must post: " + directPostBody.slice(0, 300));
  const directStock = await pool.query("SELECT quantity_on_hand,purchase_rate FROM pharmacy_stock_batches WHERE medicine_id=$1 AND batch_number=$2", [medicineId, "PR472-BATCH-DIRECT"]);
  check(directStock.rowCount === 1 && Number(directStock.rows[0].quantity_on_hand) === 2
    && Number(directStock.rows[0].purchase_rate) === 37.25, "direct GRN posts accepted quantity at the stored purchase rate");
  const attachmentDb = await pool.query("SELECT COUNT(*)::int AS count FROM pharmacy_procurement_attachments WHERE business_id=$1 AND branch_id=$2 AND id=ANY($3::bigint[])", [setupData.businessId, setupData.branchId, [documentAttachmentId, photoAttachmentId]]);
  check(attachmentDb.rows[0].count === 2, "supplier document and inspection photo metadata are branch scoped");
  const invoiceNumber = "PR472-INVOICE-" + Date.now();
  const purchaseInvoiceResponse = await procurementPost("/api/v1/pharmacy/purchases", {
    supplierId, supplierInvoiceNumber: invoiceNumber, invoiceDate: today,
    goodsReceiptId: Number(directGrn.id), freightAmount: 10, otherLandedCost: 5, supplierDeclaredGrandTotal: 89.5,
    invoiceKind: "TAX_INVOICE", placeOfSupply: "Karnataka",
    lines: [{ medicineId, batchNumber: "PR472-BATCH-DIRECT", expiryDate: "2028-12-31",
      quantity: 2, freeQuantity: 0, purchaseRate: 37.25, mrp: 55, gstRate: 0 }]
  });
  const purchaseInvoiceBody = await purchaseInvoiceResponse.text();
  assert.equal(purchaseInvoiceResponse.status(), 200, "branch-authorized invoice creation succeeds: " + purchaseInvoiceBody.slice(0, 500));
  const purchaseInvoice = JSON.parse(purchaseInvoiceBody);
  check(Number(purchaseInvoice.business_id) === Number(setupData.businessId)
    && Number(purchaseInvoice.branch_id) === Number(setupData.branchId)
    && Number(purchaseInvoice.goods_receipt_id) === Number(directGrn.id),
    "purchase invoice is persisted with authenticated business, branch and posted GRN");
  check(Number(purchaseInvoice.grand_total) === 89.5,
    "freight and other landed costs are included in invoice payable total");
  const duplicateInvoice = await procurementPost("/api/v1/pharmacy/purchases", {
    supplierId, supplierInvoiceNumber: invoiceNumber, invoiceDate: today,
    goodsReceiptId: Number(directGrn.id),
    lines: [{ medicineId, batchNumber: "PR472-BATCH-DIRECT", expiryDate: "2028-12-31", quantity: 2, purchaseRate: 37.25 }]
  });
  check(duplicateInvoice.status() === 409, "duplicate supplier invoice number is rejected within the same branch");
  const directGrnInvoiceDraftLink = await procurementPost(
    "/api/v1/pharmacy/procurement/invoices/" + purchaseInvoice.id + "/link-grn",
    { grnId: Number(directGrn.id) });
  const directGrnInvoiceDraftLinkBody = await directGrnInvoiceDraftLink.text();
  assert.equal(directGrnInvoiceDraftLink.status(), 200,
    "direct posted GRN must be explicitly linked and allocated: " + directGrnInvoiceDraftLinkBody.slice(0, 500));
  const postedInvoiceResponse = await procurementPost("/api/v1/pharmacy/purchases/" + purchaseInvoice.id + "/post", {});
  const postedInvoiceBody = await postedInvoiceResponse.text();
  assert.equal(postedInvoiceResponse.status(), 200, "reconciled purchase invoice posts against a direct posted GRN: " + postedInvoiceBody.slice(0, 500));
  const invoiceDb = await pool.query("SELECT intake_status,grand_total,invoice_posted_by,business_id,branch_id FROM pharmacy_purchase_invoices WHERE id=$1", [purchaseInvoice.id]);
  check(invoiceDb.rowCount === 1 && invoiceDb.rows[0].intake_status === "POSTED"
    && Number(invoiceDb.rows[0].grand_total) === 89.5
    && invoiceDb.rows[0].invoice_posted_by !== null
    && Number(invoiceDb.rows[0].business_id) === Number(setupData.businessId)
    && Number(invoiceDb.rows[0].branch_id) === Number(setupData.branchId),
    "posted invoice persists payable total and authenticated posting actor");
  const supplierLedger = await pool.query("SELECT transaction_type,debit,reference_id FROM pharmacy_supplier_ledger WHERE supplier_id=$1 AND reference_type='PURCHASE' AND reference_id=$2", [supplierId, purchaseInvoice.id]);
  check(supplierLedger.rowCount === 1 && supplierLedger.rows[0].transaction_type === "PURCHASE"
    && Number(supplierLedger.rows[0].debit) === 89.5,
    "supplier ledger records the reconciled invoice payable exactly once");
  const secondGrnInvoice = await procurementPost("/api/v1/pharmacy/purchases", {
    supplierId, supplierInvoiceNumber: "PR472-SECOND-" + Date.now(), invoiceDate: today,
    goodsReceiptId: Number(directGrn.id), supplierDeclaredGrandTotal: 74.5,
    lines: [{ medicineId, batchNumber: "PR472-BATCH-DIRECT", expiryDate: "2028-12-31",
      quantity: 2, freeQuantity: 0, purchaseRate: 37.25, mrp: 55, gstRate: 0 }]
  });
  assert.equal(secondGrnInvoice.status(), 200, "second draft can be prepared for explicit duplicate-posting validation");
  const secondGrnInvoiceBody = await secondGrnInvoice.json();
  const secondGrnLink = await procurementPost(
    "/api/v1/pharmacy/procurement/invoices/" + secondGrnInvoiceBody.id + "/link-grn",
    { grnId: Number(directGrn.id) });
  const secondGrnLinkBody = await secondGrnLink.text();
  assert.equal(secondGrnLink.status(), 200,
    "a second invoice may link to the same GRN only when unallocated accepted quantities remain: " + secondGrnLinkBody.slice(0, 500));
  const duplicateGrnPost = await procurementPost("/api/v1/pharmacy/purchases/" + secondGrnInvoiceBody.id + "/post", {});
  const duplicateGrnPostBody = await duplicateGrnPost.text();
  check(duplicateGrnPost.status() === 400
    && duplicateGrnPostBody.includes("fully reconciled to accepted quantities"),
    "a second invoice cannot post against a GRN whose accepted quantity is already fully allocated");



  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__DLMRouterReady === true && window.EFFECTIVE_ACCESS?.username === "pr471admin", { timeout: 30000 });
  await page.evaluate(async () => { await window.DLMApplicationRouter.navigate("suppliers"); });
  try {
    await page.locator(".supplier-register h1").waitFor({ timeout: 30000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      url: location.href,
      appText: document.querySelector("#app")?.innerText || "",
      appHtml: document.querySelector("#app")?.innerHTML?.slice(0, 10000) || "",
      supplierModule: typeof window.DLMSuppliers,
      access: window.EFFECTIVE_ACCESS,
      router: typeof window.DLMApplicationRouter
    }));
    console.error("SUPPLIER ROUTE RENDER DIAGNOSTIC:", JSON.stringify(diagnostic, null, 2));
    throw error;
  }
  await page.getByRole("button", { name: /Edit/ }).first().click();
  await page.getByRole("heading", { name: "Edit Supplier" }).waitFor();
  await page.locator(".pharmacy-address-grid").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll(".pharmacy-address-grid input")].every(el => { const r=el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }));
  await page.screenshot({ path: "artifacts/pr471-supplier-registration.png", fullPage: false });
  check(await page.locator(".supplier-info-grid").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length) === 4,
    "integrated supplier registration renders four fields per row");
  check(await page.locator(".pharmacy-address-grid .patient-field:first-child").evaluate(el => getComputedStyle(el).gridColumnStart) === "1" && await page.locator(".pharmacy-address-grid .patient-field:first-child").evaluate(el => getComputedStyle(el).gridColumnEnd) === "-1",
    "Address Information retains its separate full-width address row");
  const addressLayout = await page.locator(".pharmacy-address-grid").evaluate(el => {
    const section = el.closest(".patient-section");
    const fields = [...el.querySelectorAll(".patient-field")].map(field => {
      const input = field.querySelector("input,select");
      const rect = input.getBoundingClientRect();
      const style = getComputedStyle(input);
      return {
        id: input.id,
        visible: style.display !== "none" && style.visibility !== "hidden"
          && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0,
        insideSection: rect.top >= section.getBoundingClientRect().top
          && rect.bottom <= section.getBoundingClientRect().bottom + 1,
        top: Math.round(rect.top), bottom: Math.round(rect.bottom)
      };
    });
    const sectionRect = section.getBoundingClientRect();
    const gridRect = el.getBoundingClientRect();
    return {
      sectionHeight: Math.round(sectionRect.height),
      gridHeight: Math.round(gridRect.height),
      sectionScrollHeight: section.scrollHeight,
      sectionClientHeight: section.clientHeight,
      fields
    };
  });
  console.log("SUPPLIER ADDRESS LAYOUT:", JSON.stringify(addressLayout));
  check(addressLayout.fields.length === 5
    && addressLayout.fields.every(field => field.visible && field.insideSection)
    && addressLayout.sectionHeight >= 170
    && addressLayout.gridHeight >= 130
    && addressLayout.sectionScrollHeight <= addressLayout.sectionClientHeight + 1,
    "Edit Supplier visibly renders all five Address Information inputs within the expanded section");
  await page.getByRole("button", { name: "Branch Activation" }).click();
  await page.getByText("Main Branch", { exact: true }).first().waitFor();
  check(true, "branch activation tab renders authorized branch state");
  await page.getByRole("button", { name: "Rate History" }).click();
  await page.getByText("SUPERSEDED").waitFor();
  check(true, "integrated supplier rate history tab renders persisted history");

  const loyaltyUrl = base + "/api/v1/pharmacy/business-admin/loyalty-settings";
  const initialLoyaltyResponse = await page.request.get(loyaltyUrl);
  assert.equal(initialLoyaltyResponse.status(), 200, "loyalty settings API is authorized for business profile administrators");
  const initialLoyalty = await initialLoyaltyResponse.json();
  check(initialLoyalty.enabled === false
    && initialLoyalty.earning_points_per_currency == null
    && initialLoyalty.redemption_value_per_point == null
    && initialLoyalty.maximum_redemption_percent == null,
    "new business loyalty remains disabled with no assumed rates");

  const loyaltyCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(loyaltyCsrfResponse.status(), 200);
  const loyaltyCsrf = await loyaltyCsrfResponse.json();
  const loyaltySave = await page.request.put(loyaltyUrl, {
    data: {
      enabled: true,
      earningPointsPerCurrency: "2.5",
      redemptionValuePerPoint: "0.10",
      maximumRedemptionPercent: "25"
    },
    headers: { [loyaltyCsrf.headerName]: loyaltyCsrf.token }
  });
  assert.equal(loyaltySave.status(), 200, "valid loyalty rates can be saved with CSRF protection");
  const savedLoyalty = await loyaltySave.json();
  check(savedLoyalty.enabled === true
    && Number(savedLoyalty.earning_points_per_currency) === 2.5
    && Number(savedLoyalty.redemption_value_per_point) === 0.1
    && Number(savedLoyalty.maximum_redemption_percent) === 25,
    "business loyalty rates persist and are returned by the API");

  const incompleteCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const incompleteCsrf = await incompleteCsrfResponse.json();
  const incompleteLoyalty = await page.request.put(loyaltyUrl, {
    data: { enabled: true, earningPointsPerCurrency: null, redemptionValuePerPoint: "0.10", maximumRedemptionPercent: "25" },
    headers: { [incompleteCsrf.headerName]: incompleteCsrf.token }
  });
  check(incompleteLoyalty.status() === 400, "loyalty cannot be enabled with a missing earning rate");

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  // The router is defined before its asynchronous effective-access request completes.
  // Wait for the authenticated access profile before navigating, otherwise requireRoute
  // correctly rejects the route while EFFECTIVE_ACCESS is still undefined.
  await page.waitForFunction(() => typeof window.go === "function"
    && window.EFFECTIVE_ACCESS?.username === "pr471admin"
    && window.__DLMRouterReady === true, { timeout: 30000 });
  check(await page.evaluate(() => window.DLMLoyaltySettings && typeof window.DLMLoyaltySettings.open === "function"),
    "loyalty settings page module is loaded in the application shell");
  check(await page.evaluate(() => window.DLMApplicationRouter.canView("BUSINESS_PROFILE")),
    "administrator has business profile page access before loyalty navigation");
  const loyaltyPageErrors = [];
  const loyaltyConsoleErrors = [];
  page.on("pageerror", error => loyaltyPageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") loyaltyConsoleErrors.push(message.text()); });
  await page.evaluate(async () => await window.DLMApplicationRouter.navigate("loyaltySettings"));
  try {
    await page.getByRole("heading", { name: "Loyalty Programme Settings" }).waitFor({ state: "visible", timeout: 10000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      url: location.href,
      pageText: document.querySelector("#app")?.innerText || "",
      pageHtml: document.querySelector("#app")?.innerHTML?.slice(0, 12000) || "",
      loyaltyModule: typeof window.DLMLoyaltySettings?.open,
      access: window.EFFECTIVE_ACCESS,
      appPageAccess: document.querySelector("#app")?.dataset.pageAccess
    }));
    console.error("LOYALTY PAGE RENDER DIAGNOSTIC:", JSON.stringify({
      ...diagnostic, pageErrors: loyaltyPageErrors, consoleErrors: loyaltyConsoleErrors
    }, null, 2));
    throw error;
  }
  check(await page.locator("#loyalty-earningPointsPerCurrency").inputValue() === "2.5",
    "Administration loyalty settings page renders persisted business rates");

  const dbLoyalty = await pool.query(
    "SELECT enabled,earning_points_per_currency,redemption_value_per_point,maximum_redemption_percent FROM pharmacy_loyalty_settings WHERE business_id=$1",
    [setupData.businessId]
  );
  check(dbLoyalty.rowCount === 1 && dbLoyalty.rows[0].enabled === true
    && Number(dbLoyalty.rows[0].earning_points_per_currency) === 2.5
    && Number(dbLoyalty.rows[0].redemption_value_per_point) === 0.1
    && Number(dbLoyalty.rows[0].maximum_redemption_percent) === 25,
    "loyalty configuration is persisted in the business-scoped PostgreSQL row");

  await page.evaluate(() => window.go("procurement"));
  await page.getByRole("heading", { name: "Procurement Lifecycle" }).waitFor({ timeout: 30000 });
  const procurementTabs = await page.locator(".proc-tabs button").allTextContents();
  const expectedProcurementTabs = ["Requisitions", "Purchase Orders", "Goods Receipt", "Supplier Invoices", "Schemes", "Supplier Payments"];
  check(expectedProcurementTabs.every(label => procurementTabs.some(actual => actual.trim() === label))
    && procurementTabs.includes("Cost Analysis"),
    "Procurement Lifecycle preserves the six established work areas and includes the additional Cost Analysis work area");
  await page.getByRole("button", { name: "Goods Receipt" }).click();
  await page.getByRole("heading", { name: "Goods Receipt Notes" }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Receive Purchase Order" }).click();
  await page.getByRole("heading", { name: "Receive Purchase Order" }).waitFor({ timeout: 15000 });
  check(await page.locator(".proc-workspace input[name=receivedQuantity]").count() === 1, "GRN receipt form starts with one receipt line");
  check(await page.locator(".proc-workspace input[name=batchNumber]").count() === 1, "GRN receipt form renders per-line batch capture");
  check(await page.locator(".proc-workspace input[name=manufacturingDate]").count() === 1
    && await page.locator(".proc-workspace input[name=expiryDate]").count() === 1
    && await page.locator(".proc-workspace input[name=mrp]").count() === 1,
    "GRN receipt line renders manufacturing, expiry and MRP fields");
  await page.getByRole("button", { name: "Add another medicine" }).click();
  check(await page.locator(".proc-workspace input[name=receivedQuantity]").count() === 2
    && await page.locator(".proc-workspace input[name=batchNumber]").count() === 2
    && await page.locator(".proc-workspace input[name=inspectionNotes], .proc-workspace input[name=notes]").count() >= 2,
    "one GRN form supports independent receipt, batch and inspection details for multiple medicine lines");
  const grnRows=page.locator(".proc-workspace .proc-grn-line");
  await grnRows.nth(0).locator('[name=receivedQuantity]').fill("10");
  await grnRows.nth(0).locator('[name=rejectedQuantity]').fill("2");
  await grnRows.nth(0).locator('[name=damagedQuantity]').fill("1");
  await grnRows.nth(1).locator('[name=receivedQuantity]').fill("7");
  await grnRows.nth(1).locator('[name=rejectedQuantity]').fill("1");
  await grnRows.nth(1).locator('[name=damagedQuantity]').fill("2");
  check(await page.locator(".proc-workspace input[name=acceptedQuantity][readonly]").count() === 2
    && await grnRows.nth(0).locator('[name=acceptedQuantity]').inputValue() === "7.000"
    && await grnRows.nth(1).locator('[name=acceptedQuantity]').inputValue() === "4.000",
    "accepted quantity is calculated independently for each GRN line");
  // PR472 F-156-F166: branch-derived requisitions, multi-line lifecycle and UI preview.
  const requisitionStockBaseline=await pool.query("SELECT (SELECT COUNT(*) FROM pharmacy_stock_batches) AS stock_rows,(SELECT COUNT(*) FROM pharmacy_sales) AS sales_rows");
  const firstReqMedicine=await pool.query(
    "INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'PR472 Requisition Test Medicine 1',5,0) RETURNING id",
    [setupData.businessId,"PR472-REQ-TEST-1-"+Date.now()]
  );
  const requisitionMedicineId=Number(firstReqMedicine.rows[0].id);
  const secondMedicine = await pool.query(
    "INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'PR472 Requisition Test Medicine 2',2,0) RETURNING id",
    [setupData.businessId,"PR472-REQ-TEST-2-"+Date.now()]
  );
  const secondMedicineId=Number(secondMedicine.rows[0].id);
  const estimateResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/estimate/"+requisitionMedicineId);
  assert.equal(estimateResponse.status(),200,"branch-specific requisition estimate must be available");
  const estimate=await estimateResponse.json();
  check(Number(estimate.availableStock)===0 && Number(estimate.netSales)===0
    && Number(estimate.minimumStock)===5 && Number(estimate.suggestedReorderQuantity)===5,
    "requisition estimate uses zero branch stock and zero 60-day sales without inventing opening data");
  const requisitionCreate=await procurementPost("/api/v1/pharmacy/procurement/requisitions",{
    requisitionNumber:"PR472-REQ-"+Date.now(),notes:"F-156-F166 runtime acceptance",
    lines:[
      {medicineId:requisitionMedicineId,preferredSupplierId:supplierId,requestedQuantity:8,demandAdjustment:0},
      {medicineId:secondMedicineId,preferredSupplierId:null,requestedQuantity:4,demandAdjustment:0}
    ]
  });
  const requisitionBody=await requisitionCreate.text();
  assert.equal(requisitionCreate.status(),200,"multi-line requisition must be created: "+requisitionBody.slice(0,500));
  const requisition=JSON.parse(requisitionBody),requisitionId=Number(requisition.id);
  check(requisition.lines.length===2 && Number(requisition.lines[0].available_stock)===0
    && Number(requisition.lines[0].system_expected_demand)===0
    && Number(requisition.lines[0].reorder_quantity)===5,
    "F-156-F162 persist multiple lines with server-derived stock, demand and suggested reorder");
  const returned=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+requisitionId+"/submit",{});
  assert.equal(returned.status(),200,"draft requisition submits");
  const returnDecision=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+requisitionId+"/approve",{
    decision:"RETURN",reason:"Correct requested quantity before approval"
  });
  assert.equal(returnDecision.status(),200,"approver can return a requisition for correction");
  const returnedBody=await returnDecision.json();
  check(returnedBody.status==="RETURNED" && returnedBody.decision_reason==="Correct requested quantity before approval",
    "return-for-correction records status and mandatory reason");
  const amended=await procurementPut("/api/v1/pharmacy/procurement/requisitions/"+requisitionId,{
    notes:"Corrected and resubmitted",lines:[
      {medicineId:requisitionMedicineId,preferredSupplierId:supplierId,requestedQuantity:9,demandAdjustment:2},
      {medicineId:secondMedicineId,preferredSupplierId:null,requestedQuantity:5,demandAdjustment:0}
    ]
  });
  const amendedBody=await amended.text();
  assert.equal(amended.status(),200,"returned requisition can be edited: "+amendedBody.slice(0,500));
  const amendedData=JSON.parse(amendedBody);
  check(Number(amendedData.revision_number)===2 && Number(amendedData.lines[0].system_expected_demand)===0
    && Number(amendedData.lines[0].expected_demand)===2 && Number(amendedData.lines[0].reorder_quantity)===7,
    "amended requisition retains system demand snapshot and calculates adjusted reorder quantity");
  const resubmitted=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+requisitionId+"/submit",{});
  assert.equal(resubmitted.status(),200,"corrected requisition can be resubmitted");
  const approved=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+requisitionId+"/approve",{decision:"APPROVE"});
  assert.equal(approved.status(),200,"approver can approve resubmitted requisition");
  check((await approved.json()).status==="APPROVED","requisition completes approve lifecycle after correction");
  const reqHistory=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/"+requisitionId+"/history");
  const reqEvents=await reqHistory.json();
  check(reqHistory.status()===200 && ["CREATED","SUBMITTED","RETURNED","AMENDED","SUBMITTED","APPROVED"].every(a=>reqEvents.some(e=>e.action===a)),
    "requisition history preserves creation, return, amendment, resubmission and approval decisions");
  const rejectionDraft=await procurementPost("/api/v1/pharmacy/procurement/requisitions",{
    requisitionNumber:"PR472-REJECT-"+Date.now(),
    lines:[{medicineId:requisitionMedicineId,requestedQuantity:1}]
  });
  assert.equal(rejectionDraft.status(),200,"rejection test requisition is created");
  const rejectionId=Number((await rejectionDraft.json()).id);
  const missingReason=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+rejectionId+"/submit",{});
  assert.equal(missingReason.status(),200,"rejection test requisition submits");
  const rejectedWithoutReason=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+rejectionId+"/approve",{decision:"REJECT"});
  check(rejectedWithoutReason.status()===400,"rejection without a reason is rejected");
  const rejected=await procurementPost("/api/v1/pharmacy/procurement/requisitions/"+rejectionId+"/approve",{
    decision:"REJECT",reason:"Demand is not justified"
  });
  check(rejected.status()===200 && (await rejected.json()).status==="REJECTED",
    "approver can reject with a mandatory recorded reason");
  const stockAndSales=await pool.query("SELECT (SELECT COUNT(*) FROM pharmacy_stock_batches) AS stock_rows,(SELECT COUNT(*) FROM pharmacy_sales) AS sales_rows");
  check(Number(stockAndSales.rows[0].stock_rows)===Number(requisitionStockBaseline.rows[0].stock_rows)
    && Number(stockAndSales.rows[0].sales_rows)===Number(requisitionStockBaseline.rows[0].sales_rows),
    "requisition acceptance creates no additional stock batches or sales records");

  await page.getByRole("button",{name:"Requisitions"}).click();
  await page.getByRole("heading",{name:"Purchase Requisitions"}).waitFor({timeout:15000});
  await page.getByRole("button",{name:"New Requisition"}).click();
  await page.getByRole("heading",{name:"New Purchase Requisition"}).waitFor({timeout:15000});
  check(await page.locator(".proc-req-lines .proc-req-line").count()===1
    && await page.locator("#addReqLine").count()===1,
    "Requisitions UI starts with one medicine line and supports adding more lines");
  await page.locator(".proc-req-line select[name=medicineId]").first().selectOption(String(requisitionMedicineId));
  await page.locator(".proc-req-line input[name=requestedQuantity]").first().fill("6");
  await page.getByRole("button",{name:"Add medicine"}).click();
  await page.locator(".proc-req-line select[name=medicineId]").nth(1).selectOption(String(secondMedicineId));
  await page.locator(".proc-req-line input[name=requestedQuantity]").nth(1).fill("3");
  await page.locator(".proc-req-line [data-stock]").first().waitFor();
  check(await page.locator(".proc-req-line [data-stock]").count()===2
    && await page.locator(".proc-req-line [data-minimum]").count()===2
    && await page.locator(".proc-req-line [data-system-demand]").count()===2
    && await page.locator(".proc-req-line [data-reorder]").count()===2,
    "Requisitions UI renders independent branch stock and 60-day demand estimates for each line");
  await page.screenshot({path:"artifacts/pr472-procurement.png",fullPage:false});
  // Keep the PR472 artifact focused on the Purchase Requisitions UI preview captured above.

  const dbSetup = await pool.query("SELECT setup_status FROM platform_setup_state WHERE singleton_id=1");
  check(dbSetup.rows[0]?.setup_status === "CONFIGURED", "setup state persisted in PostgreSQL");
  const dbBusiness = await pool.query("SELECT id FROM businesses WHERE id=$1", [setupData.businessId]);
  check(dbBusiness.rowCount === 1, "business row persisted");
  const dbBranch = await pool.query("SELECT id,business_id FROM branches WHERE id=$1", [setupData.branchId]);
  check(dbBranch.rowCount === 1 && Number(dbBranch.rows[0].business_id) === Number(setupData.businessId),
    "branch persisted under the created business");
  const dbAdmin = await pool.query("SELECT id,business_id FROM app_users WHERE username=$1", [username]);
  check(dbAdmin.rowCount === 1 && Number(dbAdmin.rows[0].business_id) === Number(setupData.businessId),
    "administrator persisted under the created business");
  const dbAccess = await pool.query("SELECT branch_id FROM user_branch_access WHERE user_id=$1", [dbAdmin.rows[0].id]);
  check(dbAccess.rowCount === 1 && Number(dbAccess.rows[0].branch_id) === Number(setupData.branchId),
    "administrator branch access persisted");

  // Login deliberately clears the anonymous CSRF token. Obtain a new token
  // before testing the one-time setup guard so this assertion reaches the API.
  const replayCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(replayCsrfResponse.status(), 200, "authenticated CSRF token refresh must succeed");
  const replayCsrf = await replayCsrfResponse.json();
  const replay = await page.request.post(base + "/api/v1/setup/first-admin", {
    data: setupPayload,
    headers: { [replayCsrf.headerName]: replayCsrf.token }
  });
  const replayBody = await replay.text();
  check(replay.status() === 409,
    "one-time setup rejects replay without creating another administrator (HTTP " + replay.status() + ": " + replayBody.slice(0, 300) + ")");

  const logs = await pool.query("SELECT COUNT(*)::int AS count FROM audit_events WHERE action='FIRST_SUPER_ADMIN_CREATED'");
  check(logs.rows[0].count === 1, "one bootstrap audit event persisted");
  console.log(`PR471 runtime acceptance passed: ${checks} assertions.`);
} finally {
  await approverContext.close();
  await browser.close();
  await pool.end();
}
