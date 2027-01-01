import {chromium} from "playwright";
import pg from "pg";
import assert from "node:assert/strict";
import {mkdir,readdir} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
const base=process.env.BASE_URL,second=process.env.SECOND_INSTANCE_URL;
const pool=new pg.Pool({connectionString:process.env.TEST_DB_URL});
const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1440,height:1000}});
const username="pr472admin",password="PR472-CI-Only!Pass2026";let checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++;console.log("PASS:",m)};
const csrf=async()=>{const r=await page.request.get(base+"/api/v1/auth/csrf");assert.equal(r.status(),200);return r.json()};
const post=async(p,d)=>{const t=await csrf();return page.request.post(base+p,{data:d,headers:{[t.headerName]:t.token}})};
const put=async(p,d)=>{const t=await csrf();return page.request.put(base+p,{data:d,headers:{[t.headerName]:t.token}})};
try{
 const h1=await(await fetch(base+"/actuator/health")).json(),h2=await(await fetch(second+"/actuator/health")).json();
 check(h1.status==="UP"&&h2.status==="UP","both Spring Boot instances healthy");
 await page.goto(base+"/login.html",{waitUntil:"domcontentloaded"});
 const status=await page.request.get(base+"/api/v1/setup/status");assert.equal(status.status(),200);assert.equal((await status.json()).setupStatus,"NOT_CONFIGURED");
 const t=await csrf(),setup=await page.request.post(base+"/api/v1/setup/first-admin",{data:{businessName:"PR472 Requisition Preview",businessPhone:"9876543210",businessEmail:"business@pr472.invalid",branchName:"Main Branch",branchPhone:"9876543211",branchEmail:"branch@pr472.invalid",username,adminEmail:"admin@pr472.invalid",firstName:"PR472",lastName:"Administrator",adminPhone:"9876543212",password},headers:{[t.headerName]:t.token}});
 assert.equal(setup.status(),200,"isolated setup succeeds");const sd=await setup.json();check(sd.configured===true,"test business and branch created");
 const lt=await csrf(),login=await page.request.post(base+"/api/v1/auth/login",{data:{username,password,loginIdentifierType:"EMPLOYEE_ID"},headers:{[lt.headerName]:lt.token}});
 assert.equal(login.status(),200,"administrator login succeeds");check((await login.json()).authenticated===true,"administrator authenticated");
 // Create a second business administrator so payment approval is exercised by a different identity.
 const approverUser=await pool.query(`INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,active,account_status,password_change_required)
   SELECT business_id,'pr472approver','approver@pr472.invalid',password_hash,'PR472','Approver',TRUE,'ACTIVE',FALSE
   FROM app_users WHERE id=$1 RETURNING id,business_id`,[sd.superAdminUserId]);
 assert.equal(approverUser.rowCount,1,"independent payment approver account is created");
 const approverRole=await pool.query("SELECT id FROM roles WHERE business_id=$1 AND code='ADMIN' AND active=TRUE",[sd.businessId]);
 await pool.query("INSERT INTO user_roles(user_id,role_id) VALUES($1,$2)",[approverUser.rows[0].id,approverRole.rows[0].id]);
 // Give the independent approver explicit OPERATE access to the owning procurement page;
 // unlike the bootstrap super-admin, this identity must pass normal role-page authorization.
 await pool.query(`INSERT INTO role_page_permissions(role_id,page_id,access_level,created_by,updated_by)
   SELECT $1,id,'OPERATE',$2,$2 FROM security_pages WHERE page_code='PURCHASE_INVOICES'
   ON CONFLICT(role_id,page_id) DO UPDATE SET access_level='OPERATE',updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP`,
   [approverRole.rows[0].id,approverUser.rows[0].id]);
 await pool.query("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES($1,$2,TRUE,TRUE,TRUE)",[approverUser.rows[0].id,sd.branchId]);
 const approverContext=await browser.newContext();
 const approverPage=await approverContext.newPage();
 const approverCsrf=await approverPage.request.get(base+"/api/v1/auth/csrf");
 assert.equal(approverCsrf.status(),200,"independent approver CSRF endpoint succeeds");
 const approverCsrfData=await approverCsrf.json();
 const approverLogin=await approverPage.request.post(base+"/api/v1/auth/login",{data:{username:"pr472approver",password,loginIdentifierType:"EMPLOYEE_ID"},headers:{[approverCsrfData.headerName]:approverCsrfData.token}});
 assert.equal(approverLogin.status(),200,"independent payment approver can authenticate");
 check((await approverLogin.json()).authenticated===true,"payment approval uses a second authenticated business administrator");
 const postAsApprover=async(path,data)=>{const tokenResponse=await approverPage.request.get(base+"/api/v1/auth/csrf");const token=await tokenResponse.json();return approverPage.request.post(base+path,{data,headers:{[token.headerName]:token.token}});};

 const cookie=(await page.context().cookies()).find(c=>c.name==="JSESSIONID");assert.ok(cookie);
 const sid=Buffer.from(cookie.value,"base64url").toString("utf8"),sess=await pool.query("SELECT principal_name FROM spring_session WHERE session_id=$1",[sid]);
 check(sess.rowCount===1,"authenticated session persisted in PostgreSQL");
 const secondMe=await fetch(second+"/api/v1/auth/me",{headers:{Cookie:"JSESSIONID="+cookie.value}});assert.equal(secondMe.status,200);
 check((await secondMe.json()).username===username,"second app instance restores the same session");
 const st=await csrf(),sr=await page.request.post(base+"/api/v1/pharmacy/supplier-master/suppliers",{data:{supplierName:"PR472 Requisition Supplier",legalBusinessName:"PR472 Requisition Supplier Private Limited",contactPerson:"Test Contact",phone:"9876543210",email:"supplier@pr472.invalid",gstin:"29ABCDE1234F1Z5",pan:"ABCDE1234F",drugLicenseNumber:"DL-PR472-001",licenceType:"WHOLESALE",licenceValidFrom:"2026-01-01",licenceValidTo:"2028-12-31",supplierCategory:"DISTRIBUTOR",paymentTerms:"Net 30",creditPeriodDays:30,creditLimit:50000,openingBalance:0,addressLine1:"10 Test Market Road",city:"Bengaluru",state:"Karnataka",postalCode:"560001",country:"India"},headers:{[st.headerName]:st.token}});
 const sb=await sr.text();assert.equal(sr.status(),200,"supplier fixture created: "+sb.slice(0,300));const supplierId=Number(JSON.parse(sb).id);
 const m1=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'Requisition Medicine One',5,0) RETURNING id",[sd.businessId,"REQ1-"+Date.now()]);
 const m2=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'Requisition Medicine Two',2,0) RETURNING id",[sd.businessId,"REQ2-"+Date.now()]);
 const medicineId=Number(m1.rows[0].id),medicine2=Number(m2.rows[0].id);

 // PO medicine identity is deliberately one line per medicine. Verify both
 // creation and draft amendment enforce that invariant, and failed amendment
 // rolls back the delete/replace transaction without losing the original line.
 const duplicatePoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-DUP-PO-"+Date.now(),lines:[
  {medicineId,quantity:2,ptr:10,pts:9,discountPct:0,schemeAmount:0,gstRate:0},
  {medicineId,quantity:3,ptr:10,pts:9,discountPct:0,schemeAmount:0,gstRate:0}
 ]});
 check(duplicatePoResponse.status()===400&&(await duplicatePoResponse.text()).includes("A medicine can appear only once"),"PO creation rejects duplicate medicine lines before creating an ambiguous PO-line identity");
 const amendmentPoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-AMEND-PO-"+Date.now(),lines:[
  {medicineId,quantity:2,ptr:10,pts:9,discountPct:0,schemeAmount:0,gstRate:0},
  {medicineId:medicine2,quantity:1,ptr:12,pts:11,discountPct:0,schemeAmount:0,gstRate:0}
 ]});
 const amendmentPoText=await amendmentPoResponse.text();assert.equal(amendmentPoResponse.status(),200,"draft PO amendment rollback fixture created: "+amendmentPoText.slice(0,250));
 const amendmentPo=JSON.parse(amendmentPoText);
 const duplicateAmendment=await put("/api/v1/pharmacy/procurement/orders/"+amendmentPo.id,{expectedDeliveryDate:"2027-01-20",termsConditions:"duplicate-line rollback check",reason:"Verify duplicate medicine protection",lines:[
  {medicineId,quantity:4,ptr:10,pts:9,discountPct:0,schemeAmount:0,gstRate:0},
  {medicineId,quantity:1,ptr:10,pts:9,discountPct:0,schemeAmount:0,gstRate:0}
 ]});
 check(duplicateAmendment.status()===400&&(await duplicateAmendment.text()).includes("A medicine can appear only once"),"draft PO amendment rejects duplicate medicine lines");
 const preservedPo=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+amendmentPo.id)).json();
 check(preservedPo.lines.length===2&&preservedPo.lines.some(x=>Number(x.medicine_id)===medicineId&&Number(x.ordered_quantity)===2)&&preservedPo.lines.some(x=>Number(x.medicine_id)===medicine2&&Number(x.ordered_quantity)===1),"failed duplicate-line PO amendment rolls back and preserves both original lines");

 const foreignBusiness=await pool.query("INSERT INTO businesses(name,phone,email) VALUES('PR472 Foreign Business','9876543213','foreign@pr472.invalid') RETURNING id");
 const foreignMedicine=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name) VALUES($1,$2,'Foreign Business Medicine') RETURNING id",[foreignBusiness.rows[0].id,"FOREIGN-"+Date.now()]);
 const foreignMedicineInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-FOREIGN-MED-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId:Number(foreignMedicine.rows[0].id),quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
 check(foreignMedicineInvoice.status()===400&&(await foreignMedicineInvoice.text()).includes("active medicine from this business"),"supplier invoice rejects a medicine ID owned by another business before creating invoice rows");
 const foreignColdConfig=await put("/api/v1/pharmacy/medicines/"+Number(foreignMedicine.rows[0].id)+"/product-configuration",{coldChainRequired:true,coldChainMinTempC:2,coldChainMaxTempC:8,coldChainMaxExcursionMinutes:15});
 check(foreignColdConfig.status()===404,"F-201 product configuration cannot update a medicine owned by another business");
 const foreignColdConfigDb=await pool.query("SELECT cold_chain_required,cold_chain_min_temp_c,cold_chain_max_temp_c,cold_chain_max_excursion_minutes FROM pharmacy_medicines WHERE id=$1",[foreignMedicine.rows[0].id]);
 check(foreignColdConfigDb.rows[0].cold_chain_required!==true,"F-201 cross-business configuration attempt leaves the foreign medicine unchanged");
 const siblingBranch=await pool.query("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,$2,'PR472 Sibling Branch','9876543214','sibling@pr472.invalid') RETURNING id",[sd.businessId,"PR472-SIBLING-"+Date.now()]);

 // F-259: supplier ledger is supplier-wide; invoice outstanding is active-branch scoped.
 const supplierBalanceBeforeResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding");
 assert.equal(supplierBalanceBeforeResponse.status(),200,"F-259 supplier outstanding is available before sibling-branch posting");
 const supplierBalanceBefore=await supplierBalanceBeforeResponse.json();
 const siblingLedgerInvoice=await pool.query(
  "INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,CURRENT_DATE,'POSTED',20,20,$3,$4,20) RETURNING id",
  [supplierId,"PR472-F259-SIBLING-LEDGER-"+Date.now(),sd.businessId,siblingBranch.rows[0].id]
 );
 const priorSupplierLedger=await pool.query("SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 ORDER BY id DESC LIMIT 1",[supplierId]);
 const priorSupplierBalance=Number(priorSupplierLedger.rows[0]?.balance_after||0);
 await pool.query(
  "INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes,business_id,branch_id) VALUES($1,'PURCHASE','PURCHASE_INVOICE',$2,20,0,$3,'F-259 sibling-branch ledger aggregation acceptance',$4,$5)",
  [supplierId,siblingLedgerInvoice.rows[0].id,priorSupplierBalance+20,sd.businessId,siblingBranch.rows[0].id]
 );
 const supplierBalanceAfterResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding");
 assert.equal(supplierBalanceAfterResponse.status(),200,"F-259 supplier outstanding remains available after sibling-branch posting");
 const supplierBalanceAfter=await supplierBalanceAfterResponse.json();
 check(Math.abs(Number(supplierBalanceAfter.supplierWideLedgerBalance)-(priorSupplierBalance+20))<0.001,
  "F-259 supplier-wide ledger balance includes a posted transaction from a sibling branch");
 check(Math.abs(Number(supplierBalanceAfter.branchOutstanding)-Number(supplierBalanceBefore.branchOutstanding))<0.001
  && !supplierBalanceAfter.invoices.some(x=>Number(x.id)===Number(siblingLedgerInvoice.rows[0].id)),
  "F-259 active-branch outstanding and invoice list exclude the sibling-branch invoice");
 const foreignBranch=await pool.query("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,$2,'PR472 Foreign Branch','9876543215','foreign-branch@pr472.invalid') RETURNING id",[foreignBusiness.rows[0].id,"PR472-FOREIGN-"+Date.now()]);
 const siblingRequisition=await pool.query("INSERT INTO pharmacy_purchase_requisitions(business_id,branch_id,requisition_number,requested_by,status) VALUES($1,$2,$3,$4,'APPROVED') RETURNING id",[sd.businessId,siblingBranch.rows[0].id,"PR472-SIBLING-REQ-"+Date.now(),sd.superAdminUserId]);
 const siblingRequisitionLine=await pool.query("INSERT INTO pharmacy_purchase_requisition_lines(requisition_id,medicine_id,requested_quantity) VALUES($1,$2,1) RETURNING id",[siblingRequisition.rows[0].id,medicineId]);
 const foreignReqRead=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/"+Number(siblingRequisition.rows[0].id));
 check(!foreignReqRead.ok()&&!(await foreignReqRead.text()).includes("PR472-SIBLING-REQ-"),"requisition read does not disclose a sibling-branch requisition or its child lines");
  const foreignReqEditTarget=await pool.query("INSERT INTO pharmacy_purchase_requisitions(business_id,branch_id,requisition_number,requested_by,status) VALUES($1,$2,$3,$4,'DRAFT') RETURNING id",[sd.businessId,siblingBranch.rows[0].id,"PR472-SIBLING-DRAFT-"+Date.now(),sd.superAdminUserId]);
 await pool.query("INSERT INTO pharmacy_purchase_requisition_lines(requisition_id,medicine_id,requested_quantity) VALUES($1,$2,1)",[foreignReqEditTarget.rows[0].id,medicineId]);
 const foreignReqEdit=await put("/api/v1/pharmacy/procurement/requisitions/"+Number(foreignReqEditTarget.rows[0].id),{requiredByDate:"2027-02-01",notes:"Cross-branch edit attempt",lines:[{medicineId,requestedQuantity:2}]});
 check(!foreignReqEdit.ok(),"requisition edit rejects a sibling-branch draft ID");
 const foreignReqApprovalTarget=await pool.query("INSERT INTO pharmacy_purchase_requisitions(business_id,branch_id,requisition_number,requested_by,status) VALUES($1,$2,$3,$4,'SUBMITTED') RETURNING id",[sd.businessId,siblingBranch.rows[0].id,"PR472-SIBLING-SUBMITTED-"+Date.now(),sd.superAdminUserId]);
 await pool.query("INSERT INTO pharmacy_purchase_requisition_lines(requisition_id,medicine_id,requested_quantity) VALUES($1,$2,1)",[foreignReqApprovalTarget.rows[0].id,medicineId]);
 const foreignReqApproval=await post("/api/v1/pharmacy/procurement/requisitions/"+Number(foreignReqApprovalTarget.rows[0].id)+"/approve",{decision:"APPROVE"});
 check(!foreignReqApproval.ok(),"requisition approval rejects a sibling-branch submitted ID");
const foreignReqHistory=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/"+Number(siblingRequisition.rows[0].id)+"/history");
 check(!foreignReqHistory.ok(),"requisition history rejects a sibling-branch requisition ID");
 const foreignReqOrder=await post("/api/v1/pharmacy/procurement/orders",{supplierId,requisitionId:Number(siblingRequisition.rows[0].id),orderNumber:"PR472-FOREIGN-REQ-PO-"+Date.now(),lines:[{medicineId,quantity:1,ptr:10}]});
 check(foreignReqOrder.status()===400,"purchase-order creation rejects an approved requisition header owned by a sibling branch");

 const foreignSupplier=await pool.query("INSERT INTO pharmacy_suppliers(business_id,branch_id,supplier_code,supplier_name) VALUES($1,$2,$3,'PR472 Foreign Supplier') RETURNING id",[foreignBusiness.rows[0].id,foreignBranch.rows[0].id,"PR472-FS-"+Date.now()]);
 const siblingOrder=await pool.query("INSERT INTO pharmacy_purchase_orders(business_id,branch_id,supplier_id,order_number,status,created_by) VALUES($1,$2,$3,$4,'APPROVED',$5) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,supplierId,"PR472-SIBLING-PO-"+Date.now(),sd.superAdminUserId]);
 const siblingOrderLine=await pool.query("INSERT INTO pharmacy_purchase_order_lines(order_id,medicine_id,ordered_quantity,outstanding_quantity,ptr) VALUES($1,$2,1,1,10) RETURNING id",[siblingOrder.rows[0].id,medicineId]);
 const foreignInvoice=await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,CURRENT_DATE,'DRAFT',10,10,$3,$4,10) RETURNING id",[foreignSupplier.rows[0].id,"PR472-FOREIGN-INV-"+Date.now(),foreignBusiness.rows[0].id,foreignBranch.rows[0].id]);
 const foreignInvoiceLine=await pool.query("INSERT INTO pharmacy_purchase_lines(business_id,branch_id,purchase_id,medicine_id,quantity,purchase_rate,line_total) VALUES($1,$2,$3,$4,1,10,10) RETURNING id",[foreignBusiness.rows[0].id,foreignBranch.rows[0].id,foreignInvoice.rows[0].id,Number(foreignMedicine.rows[0].id)]);
 const siblingInvoice=await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,CURRENT_DATE,'DRAFT',10,10,$3,$4,10) RETURNING id",[supplierId,"PR472-SIBLING-INV-"+Date.now(),sd.businessId,siblingBranch.rows[0].id]);
 const siblingInvoiceLine=await pool.query("INSERT INTO pharmacy_purchase_lines(business_id,branch_id,purchase_id,medicine_id,quantity,purchase_rate,line_total) VALUES($1,$2,$3,$4,1,10,10) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,siblingInvoice.rows[0].id,medicineId]);
 const siblingGrn=await pool.query("INSERT INTO pharmacy_goods_receipts(business_id,branch_id,source_type,supplier_invoice_id,supplier_id,grn_number,status,received_by) VALUES($1,$2,'DIRECT_INVOICE',$3,$4,$5,'PENDING_INSPECTION',$6) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,siblingInvoice.rows[0].id,supplierId,"PR472-SIBLING-GRN-"+Date.now(),sd.superAdminUserId]);
 const siblingGrnLine=await pool.query("INSERT INTO pharmacy_goods_receipt_lines(grn_id,supplier_invoice_line_id,medicine_id,purchase_rate,received_quantity) VALUES($1,$2,$3,10,1) RETURNING id",[siblingGrn.rows[0].id,siblingInvoiceLine.rows[0].id,medicineId]);
 const siblingVoucher=await pool.query("INSERT INTO pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,voucher_number,payment_mode,amount,status,created_by) VALUES($1,$2,$3,$4,'CASH',1,'POSTED',$5) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,supplierId,"PR472-SIBLING-PAY-"+Date.now(),sd.superAdminUserId]);
 const siblingAttachment=await pool.query("INSERT INTO pharmacy_procurement_attachments(business_id,branch_id,kind,original_name,stored_name,mime_type,file_size,uploaded_by) VALUES($1,$2,'SUPPLIER_DOCUMENT','foreign.pdf',$3,'application/pdf',10,$4) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,"pr472-foreign-"+Date.now()+".pdf",sd.superAdminUserId]);
 const siblingPhotoAttachment=await pool.query("INSERT INTO pharmacy_procurement_attachments(business_id,branch_id,kind,original_name,stored_name,mime_type,file_size,uploaded_by) VALUES($1,$2,'INSPECTION_PHOTO','foreign.jpg',$3,'image/jpeg',10,$4) RETURNING id",[sd.businessId,siblingBranch.rows[0].id,"pr472-foreign-photo-"+Date.now()+".jpg",sd.superAdminUserId]);
 const siblingOrderHeader=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:Number(siblingOrder.rows[0].id),supplierId,lines:[{orderLineId:Number(siblingOrderLine.rows[0].id),receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:10}]});
 check(siblingOrderHeader.status()===400,"GRN creation rejects a purchase-order header owned by another branch of the same business");
 const foreignInvoiceHeader=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:Number(foreignInvoice.rows[0].id),lines:[{supplierInvoiceLineId:Number(foreignInvoiceLine.rows[0].id),receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:10}]});
 check(foreignInvoiceHeader.status()===400,"GRN creation rejects a supplier-invoice header owned by another business and branch");
 const foreignAttachmentInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-FOREIGN-ATTACH-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,invoiceAttachmentId:Number(siblingAttachment.rows[0].id),lines:[{medicineId,quantity:1,purchaseRate:10,mrp:15,gstRate:0}]});
 check(foreignAttachmentInvoice.status()===400,"supplier invoice rejects an attachment ID owned by another branch");
 const foreignAllocation=await post("/api/v1/pharmacy/procurement/payments",{supplierId,voucherNumber:"PR472-FOREIGN-ALLOC-"+Date.now(),paymentMode:"CASH",amount:1,allocations:[{invoiceId:Number(foreignInvoice.rows[0].id),amount:1}]});
 check(foreignAllocation.status()===400,"supplier payment rejects an invoice allocation ID owned by another business and branch");
 for(const [label,invoiceRef] of [["foreign-business",Number(foreignInvoice.rows[0].id)],["sibling-branch",Number(siblingInvoice.rows[0].id)]]){
  const tamperedVoucherResponse=await post("/api/v1/pharmacy/procurement/payments",{supplierId,voucherNumber:"TAMP-"+(label==="foreign-business"?"FB":"SB")+"-"+Date.now(),paymentMode:"CASH",amount:1,allocations:[]});
  assert.equal(tamperedVoucherResponse.status(),200,label+" allocation tamper voucher is created without allocations");
  const tamperedVoucher=await tamperedVoucherResponse.json();
  await pool.query("INSERT INTO pharmacy_supplier_payment_invoice_allocations(voucher_id,purchase_invoice_id,amount) VALUES($1,$2,1)",[tamperedVoucher.id,invoiceRef]);
  const tamperedApproval=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+tamperedVoucher.id+"/approve-and-post",{approve:true});
  const tamperedBody=await tamperedApproval.text();
  check(tamperedApproval.status()===400&&tamperedBody.includes("Every payment allocation must reference a posted invoice"),"payment approval rejects a persisted "+label+" invoice allocation and does not post it");
  const persistedVoucher=await pool.query("SELECT status FROM pharmacy_supplier_payment_vouchers WHERE id=$1",[tamperedVoucher.id]);
  check(persistedVoucher.rows[0].status==="PENDING_APPROVAL","rejected "+label+" allocation leaves payment voucher pending and unposted");
 }
 const foreignVoucherReverse=await post("/api/v1/pharmacy/procurement/payments/"+Number(siblingVoucher.rows[0].id)+"/reverse",{reason:"Cross-branch ID isolation test"});
 check(!foreignVoucherReverse.ok(),"payment reversal rejects a voucher ID owned by another branch");
 const foreignGrnRead=await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+Number(siblingGrn.rows[0].id));
 check(!foreignGrnRead.ok()&&!(await foreignGrnRead.text()).includes("PR472-SIBLING-GRN-"),"GRN read does not disclose a record owned by another branch");
 const foreignAttachmentRead=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+Number(siblingAttachment.rows[0].id));
 check(!foreignAttachmentRead.ok(),"attachment download rejects an attachment ID owned by another branch");

 const missingDirectInvoice=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,lines:[{receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:10}]});
  check(missingDirectInvoice.status()===400&&(await missingDirectInvoice.text()).includes("supplier invoice"),"direct-invoice GRN requires a supplier invoice header before line creation");
  const missingSource=await post("/api/v1/pharmacy/procurement/grns",{supplierId,lines:[{receivedQuantity:1,mrp:10}]});
  check(missingSource.status()===400&&(await missingSource.text()).includes("sourceType"),"GRN rejects requests that omit explicit source type");
  const directInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-DIRECT-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(directInvoiceResponse.status(),200,"draft supplier invoice can be created before physical receipt");
  const directInvoice=await directInvoiceResponse.json(),directInvoiceLine=directInvoice.lines[0];
   await pool.query("UPDATE pharmacy_medicines SET cold_chain_required=FALSE,cold_chain_min_temp_c=2,cold_chain_max_temp_c=8,cold_chain_max_excursion_minutes=15 WHERE id=$1",[directInvoiceLine.medicine_id]);

  const varianceInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-DIRECT-VARIANCE-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:30,lines:[{medicineId,quantity:3,freeQuantity:1,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(varianceInvoiceResponse.status(),200,"direct-invoice variance fixture created");
  const varianceInvoice=await varianceInvoiceResponse.json(),varianceLine=varianceInvoice.lines[0];
  const missingVariance=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:varianceInvoice.id,lines:[{supplierInvoiceLineId:varianceLine.id,receivedQuantity:2,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"DIRECT-SHORT-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  check(missingVariance.status()===400&&(await missingVariance.text()).includes("Short quantity"),"F-197 direct-invoice receipt requires exact short variance against invoice line quantity");
  const directShort=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:varianceInvoice.id,lines:[{supplierInvoiceLineId:varianceLine.id,receivedQuantity:2,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:1,excessQuantity:0,batchNumber:"DIRECT-SHORT-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  assert.equal(directShort.status(),200,"F-197 direct-invoice short quantity is reconciled and saved");
  const excessInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-DIRECT-EXCESS-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(excessInvoiceResponse.status(),200,"direct-invoice excess fixture created");
  const excessInvoice=await excessInvoiceResponse.json(),excessInvoiceLine=excessInvoice.lines[0];
  const directExcessResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:excessInvoice.id,lines:[{supplierInvoiceLineId:excessInvoiceLine.id,receivedQuantity:2,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:1,batchNumber:"DIRECT-EXCESS-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  assert.equal(directExcessResponse.status(),200,"F-198 direct-invoice excess quantity is reconciled and saved");
  const directExcess=await directExcessResponse.json(),directExcessLine=directExcess.lines[0];
  assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+directExcess.id+"/lines/"+directExcessLine.id+"/inspection",{barcode:"DIRECT-EXCESS-BC",batchNumber:directExcessLine.batch_number,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:2,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Direct invoice excess inspection"})).status(),200,"direct-invoice excess line inspected");
  const directExcessNoReason=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+directExcess.id+"/approve-and-post",{approve:true});
  check(directExcessNoReason.status()===400,"F-198 direct-invoice excess cannot post without an independent authorization reason");
  const directExcessPosted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+directExcess.id+"/approve-and-post",{approve:true,excessApprovalReason:"Supplier invoice shortage corrected by authorised extra delivery"});
  assert.equal(directExcessPosted.status(),200,"F-198 authorised direct-invoice excess posts successfully");

  const overFree=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:varianceInvoice.id,lines:[{supplierInvoiceLineId:varianceLine.id,receivedQuantity:1,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"DIRECT-FREE-OVER-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  check(overFree.status()===400&&(await overFree.text()).includes("Free quantity"),"direct-invoice free quantity cannot exceed invoice-line free quantity");

  // F-188: direct supplier-invoice line reservations across repeated and concurrent receipts.
  const directPartialInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-DIRECT-PARTIAL-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:50,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const directPartialInvoiceText=await directPartialInvoiceResponse.text();assert.equal(directPartialInvoiceResponse.status(),200,"F-188 direct-invoice repeated-partial fixture created: "+directPartialInvoiceText.slice(0,250));
  const directPartialInvoice=JSON.parse(directPartialInvoiceText),directPartialLine=directPartialInvoice.lines[0];
  const directPartialOne=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directPartialInvoice.id,lines:[{supplierInvoiceLineId:directPartialLine.id,receivedQuantity:2,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:3,excessQuantity:0,batchNumber:"DIRECT-PARTIAL-1-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  const directPartialOneText=await directPartialOne.text();assert.equal(directPartialOne.status(),200,"F-188 first direct-invoice partial receipt reserves two of five units: "+directPartialOneText.slice(0,250));
  const directPartialTwo=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directPartialInvoice.id,lines:[{supplierInvoiceLineId:directPartialLine.id,receivedQuantity:3,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"DIRECT-PARTIAL-2-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  const directPartialTwoText=await directPartialTwo.text();assert.equal(directPartialTwo.status(),200,"F-188 second direct-invoice partial receipt reserves the remaining three units: "+directPartialTwoText.slice(0,250));
  const directPartialOverrun=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directPartialInvoice.id,lines:[{supplierInvoiceLineId:directPartialLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"DIRECT-PARTIAL-OVER-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  check(directPartialOverrun.status()===400,"F-188 third direct-invoice receipt is rejected after two pending receipts reserve all five invoice units");
  const directPartialReservations=await pool.query("SELECT COUNT(*)::int AS grn_count,COALESCE(SUM(l.received_quantity),0) AS received FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts h ON h.id=l.grn_id WHERE h.supplier_invoice_id=$1 AND h.status='PENDING_INSPECTION' AND l.supplier_invoice_line_id=$2",[directPartialInvoice.id,directPartialLine.id]);
  check(directPartialReservations.rows[0].grn_count===2&&Number(directPartialReservations.rows[0].received)===5,"F-188 direct-invoice partial receipts reserve exactly the invoice-line quantity");
  const directRaceInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-DIRECT-RACE-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:50,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const directRaceInvoiceText=await directRaceInvoiceResponse.text();assert.equal(directRaceInvoiceResponse.status(),200,"F-188 direct-invoice concurrency fixture created: "+directRaceInvoiceText.slice(0,250));
  const directRaceInvoice=JSON.parse(directRaceInvoiceText),directRaceLine=directRaceInvoice.lines[0];
  const directRaceResults=await Promise.all([
    post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directRaceInvoice.id,lines:[{supplierInvoiceLineId:directRaceLine.id,receivedQuantity:4,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:1,excessQuantity:0,batchNumber:"DIRECT-RACE-1-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]}),
    post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directRaceInvoice.id,lines:[{supplierInvoiceLineId:directRaceLine.id,receivedQuantity:4,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:1,excessQuantity:0,batchNumber:"DIRECT-RACE-2-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]})
  ]);
  const directRaceBodies=await Promise.all(directRaceResults.map(r=>r.text()));
  check(directRaceResults.filter(r=>r.status()===200).length===1&&directRaceResults.filter(r=>r.status()===400).length===1,"F-188 concurrent four-unit direct-invoice receipts serialize to one success and one over-receipt rejection: "+JSON.stringify(directRaceResults.map((r,i)=>({status:r.status(),body:directRaceBodies[i].slice(0,180)}))));
  const directRaceReservations=await pool.query("SELECT COUNT(*)::int AS grn_count,COALESCE(SUM(l.received_quantity),0) AS received FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts h ON h.id=l.grn_id WHERE h.supplier_invoice_id=$1 AND h.status='PENDING_INSPECTION' AND l.supplier_invoice_line_id=$2",[directRaceInvoice.id,directRaceLine.id]);
  check(directRaceReservations.rows[0].grn_count===1&&Number(directRaceReservations.rows[0].received)===4,"F-188 direct-invoice concurrency race leaves one four-unit reservation and no over-receipt");

  // F-188: a rejected pending direct-invoice GRN must release its source-line reservation.
  const releaseInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"INV-RELEASE-"+Date.now(),invoiceDate:new Date().toISOString().slice(0,10),supplierDeclaredGrandTotal:50,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const releaseInvoiceText=await releaseInvoiceResponse.text();assert.equal(releaseInvoiceResponse.status(),200,"F-188 direct-invoice reservation-release fixture created: "+releaseInvoiceText.slice(0,250));
  const releaseInvoice=JSON.parse(releaseInvoiceText),releaseInvoiceLine=releaseInvoice.lines[0];
  const rejectedDirectGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:releaseInvoice.id,lines:[{supplierInvoiceLineId:releaseInvoiceLine.id,receivedQuantity:3,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:2,excessQuantity:0,mrp:15}]});
  const rejectedDirectGrnText=await rejectedDirectGrnResponse.text();assert.equal(rejectedDirectGrnResponse.status(),200,"F-188 direct-invoice pending reservation created: "+rejectedDirectGrnText.slice(0,250));
  const rejectedDirectGrn=JSON.parse(rejectedDirectGrnText);
  const rejectDirectGrn=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+rejectedDirectGrn.id+"/approve-and-post",{approve:false,reason:"Supplier delivered incorrect goods; reject and release reservation"});
  assert.equal(rejectDirectGrn.status(),200,"F-188 independent approver can reject a pending direct-invoice GRN");
  const rejectedDirectHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+rejectedDirectGrn.id+"/history")).json();
  const rejectedDirectEvent=rejectedDirectHistory.find(event=>event.action==="REJECTED");
  const parseGrnAuditState=value=>{const raw=value?.value??value;if(typeof raw==="string"){try{return JSON.parse(raw)}catch{return null}}return raw};
  check(rejectedDirectEvent?.reason==="Supplier delivered incorrect goods; reject and release reservation"&&rejectedDirectEvent.actor_name&&parseGrnAuditState(rejectedDirectEvent.before_state)?.status==="PENDING_INSPECTION"&&parseGrnAuditState(rejectedDirectEvent.after_state)?.status==="REJECTED","F-205 rejection history records independent approver, reason and actual pending-to-rejected state transition");
  const replacementDirectGrn=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:releaseInvoice.id,lines:[{supplierInvoiceLineId:releaseInvoiceLine.id,receivedQuantity:5,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
  const replacementDirectGrnText=await replacementDirectGrn.text();
  check(replacementDirectGrn.status()===200,"F-188 rejected direct-invoice GRN releases all five reserved units for a replacement receipt: "+replacementDirectGrnText.slice(0,250));
  const directReleaseState=await pool.query("SELECT status FROM pharmacy_goods_receipts WHERE id=$1",[rejectedDirectGrn.id]);
  check(directReleaseState.rows[0]?.status==="REJECTED","F-188 rejected direct-invoice GRN is terminal and no longer reserves invoice-line quantity");

  const directGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directInvoice.id,lines:[{supplierInvoiceLineId:directInvoiceLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"DIRECT-GRN-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  assert.equal(directGrnResponse.status(),200,"direct supplier-invoice GRN links to its draft invoice line");
  const directGrn=await directGrnResponse.json();
  check(directGrn.source_type==="DIRECT_INVOICE"&&Number(directGrn.supplier_invoice_id)===Number(directInvoice.id)&&Number(directGrn.lines[0].supplier_invoice_line_id)===Number(directInvoiceLine.id),"direct GRN persists invoice header and exact invoice-line lineage");
  const futureManufacture=await put("/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+directGrn.lines[0].id+"/inspection",{barcode:"FUTURE-MFG",batchNumber:"FUTURE-MFG",manufacturingDate:"2028-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false});
  check(futureManufacture.status()===400&&(await futureManufacture.text()).includes("Manufacturing date cannot be in the future"),"F-191 accepted stock rejects a future manufacturing date");
  const validManufacture=await put("/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+directGrn.lines[0].id+"/inspection",{barcode:"VALID-MFG",batchNumber:"VALID-MFG",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false});
  assert.equal(validManufacture.status(),200,"F-191 valid historical manufacturing date remains accepted");

  // F-187–F-206 adversarial inspection boundaries: every rejected correction must
  // leave the previously saved valid inspection unchanged.
  const inspectionPath="/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+directGrn.lines[0].id+"/inspection";
  const inspectionPayload={barcode:"VALID-MFG",batchNumber:"VALID-MFG",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Valid baseline before adversarial inspection cases"};
  const invalidInspectionCases=[
    ["negative accepted quantity",{...inspectionPayload,acceptedQuantity:-1,rejectedQuantity:2},"Inspection quantities cannot be negative"],
    ["unreconciled inspection quantities",{...inspectionPayload,acceptedQuantity:0,rejectedQuantity:0,damagedQuantity:0},"must exactly reconcile"],
    ["wrong medicine with accepted stock",{...inspectionPayload,wrongMedicine:true},"Wrong medicine cannot be accepted"],
    ["expired stock",{...inspectionPayload,expiryDate:"2020-01-01"},"future expiry date"],
    ["same-day manufacturing and expiry",{...inspectionPayload,manufacturingDate:"2026-01-01",expiryDate:"2026-01-01"},"future expiry date"],
    ["blank batch number",{...inspectionPayload,batchNumber:"   "},"requires a batch number"],
    ["zero MRP",{...inspectionPayload,mrp:0},"positive MRP"],
    ["negative MRP",{...inspectionPayload,mrp:-0.01},"positive MRP"]
  ];
  for(const [label,payload,expected] of invalidInspectionCases){
    const response=await put(inspectionPath,payload),body=await response.text();
    check(response.status()===400&&body.includes(expected),"F-190–F-204 rejects "+label+" without accepting invalid stock: "+body.slice(0,180));
  }
  const unchangedInspection=await pool.query("SELECT barcode,batch_number,manufacturing_date,expiry_date,mrp,accepted_quantity,rejected_quantity,damaged_quantity FROM pharmacy_goods_receipt_lines WHERE id=$1",[directGrn.lines[0].id]);
  check(unchangedInspection.rows[0].batch_number==="VALID-MFG"&&Number(unchangedInspection.rows[0].mrp)===15&&Number(unchangedInspection.rows[0].accepted_quantity)===1&&Number(unchangedInspection.rows[0].rejected_quantity)===0,"F-204 rejected inspection corrections leave the last valid persisted inspection unchanged");
  const reverseBatchNumber="GRN-REVERSAL-"+Date.now();
  const reverseInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-GRN-REVERSAL-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:40,lines:[{medicineId:medicine2,quantity:2,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0},{medicineId:medicine2,quantity:2,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(reverseInvoiceResponse.status(),200,"GRN reversal fixture invoice with two lines for one medicine created");
  const reverseInvoice=await reverseInvoiceResponse.json();
  const reverseGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:reverseInvoice.id,lines:reverseInvoice.lines.map(line=>({supplierInvoiceLineId:line.id,receivedQuantity:2,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:reverseBatchNumber,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:20}))});
  assert.equal(reverseGrnResponse.status(),200,"multi-line same-batch GRN reversal fixture receipt created");
  const reverseGrn=await reverseGrnResponse.json();
  for(const line of reverseGrn.lines){const inspection=await put("/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/lines/"+line.id+"/inspection",{barcode:"GRN-REVERSAL-BC",batchNumber:reverseBatchNumber,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:20,acceptedQuantity:2,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Same-batch aggregate reversal fixture"});assert.equal(inspection.status(),200,"each same-batch GRN reversal line inspected");}
  const reversePost=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/approve-and-post",{approve:true});
  assert.equal(reversePost.status(),200,"same-batch multi-line GRN posts before reversal checks");
  const reverseBatch=await pool.query("SELECT id,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3 AND batch_number=$4 AND expiry_date='2028-12-31'",[sd.businessId,sd.branchId,medicine2,reverseBatchNumber]);
  assert.equal(reverseBatch.rowCount,1,"both receipt lines resolve to one stock batch");
  assert.equal(Number(reverseBatch.rows[0].quantity_on_hand),4,"same-batch GRN posts the combined accepted quantity");
  await pool.query("INSERT INTO pharmacy_stock_blocks(business_id,branch_id,block_number,batch_id,quantity_blocked,reason) VALUES($1,$2,$3,$4,2,'QUALITY_HOLD')",[sd.businessId,sd.branchId,"GRN-REVERSAL-HOLD-"+Date.now(),reverseBatch.rows[0].id]);
  const selfReverse=await post("/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/reverse",{reason:"Self reversal must be blocked"});
  check(selfReverse.status()===409,"GRN receiver cannot reverse their own posted receipt");
  const blockedReverse=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/reverse",{reason:"Must not reverse stock reserved by a quality block"});
  check(blockedReverse.status()===409&&(await blockedReverse.text()).includes("blocked or otherwise unavailable"),"F-193 aggregate same-batch reversal cannot consume inventory already reserved by a quality block");
  const blockedStock=await pool.query("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=$1",[reverseBatch.rows[0].id]);
  check(Number(blockedStock.rows[0].quantity_on_hand)===4,"rejected aggregate reversal leaves the entire stock batch unchanged");
  await pool.query("UPDATE pharmacy_stock_blocks SET quantity_released=quantity_blocked WHERE batch_id=$1",[reverseBatch.rows[0].id]);
  const reversed=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/reverse",{reason:"Supplier confirmed return before invoice posting; reverse accepted stock"});
  const reversedText=await reversed.text();assert.equal(reversed.status(),200,"independent authorised user can reverse eligible same-batch GRN after hold release: "+reversedText.slice(0,250));
  const reversalState=await pool.query("SELECT status,reversal_reason FROM pharmacy_goods_receipts WHERE id=$1",[reverseGrn.id]);
  const remainingReverseStock=await pool.query("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=$1",[reverseBatch.rows[0].id]);
  check(reversalState.rows[0].status==="REVERSED"&&String(reversalState.rows[0].reversal_reason).includes("Supplier confirmed return")&&Number(remainingReverseStock.rows[0].quantity_on_hand)===0,"GRN reversal records its reason and removes only the accepted batch stock");
  const reversalLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(quantity_out),0) AS quantity FROM pharmacy_stock_ledger WHERE reference_type='GRN_REVERSAL' AND reference_id=$1",[reverseGrn.id]);
  check(reversalLedger.rows[0].n===1&&Number(reversalLedger.rows[0].quantity)===4,"GRN reversal writes one aggregated, exact and traceable stock-ledger reversal");
  const reversalHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+reverseGrn.id+"/history")).json(),reversedEvent=reversalHistory.find(event=>event.action==="REVERSED");
  check(parseGrnAuditState(reversedEvent?.before_state)?.status==="POSTED"&&parseGrnAuditState(reversedEvent?.after_state)?.status==="REVERSED"&&reversedEvent.reason==="Supplier confirmed return before invoice posting; reverse accepted stock"&&reversedEvent.actor_name,"F-205 reversal history records posted-to-reversed state, actor and mandatory reason");

  const duplicatePostInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-GRN-DUP-POST-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const duplicatePostInvoiceText=await duplicatePostInvoiceResponse.text();assert.equal(duplicatePostInvoiceResponse.status(),200,"F-206 concurrent duplicate-post invoice fixture created: "+duplicatePostInvoiceText.slice(0,250));
  const duplicatePostInvoice=JSON.parse(duplicatePostInvoiceText),duplicatePostLine=duplicatePostInvoice.lines[0],duplicatePostBatch="GRN-DUP-POST-"+Date.now();
  const duplicatePostGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:duplicatePostInvoice.id,lines:[{supplierInvoiceLineId:duplicatePostLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:duplicatePostBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15}]});
  const duplicatePostGrnText=await duplicatePostGrnResponse.text();assert.equal(duplicatePostGrnResponse.status(),200,"F-206 concurrent duplicate-post GRN created: "+duplicatePostGrnText.slice(0,250));
  const duplicatePostGrn=JSON.parse(duplicatePostGrnText),duplicatePostInspection=await put("/api/v1/pharmacy/procurement/grns/"+duplicatePostGrn.id+"/lines/"+duplicatePostGrn.lines[0].id+"/inspection",{barcode:"DUP-POST-BC",batchNumber:duplicatePostBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false});
  assert.equal(duplicatePostInspection.status(),200,"F-206 concurrent duplicate-post GRN line is fully inspected");
  const duplicatePostResults=await Promise.all([
    postAsApprover("/api/v1/pharmacy/procurement/grns/"+duplicatePostGrn.id+"/approve-and-post",{approve:true}),
    postAsApprover("/api/v1/pharmacy/procurement/grns/"+duplicatePostGrn.id+"/approve-and-post",{approve:true})
  ]);
  const duplicatePostBodies=await Promise.all(duplicatePostResults.map(response=>response.text()));
  check(duplicatePostResults.filter(response=>response.status()===200).length===1&&duplicatePostResults.filter(response=>response.status()===409).length===1,"F-206 concurrent duplicate GRN posting serializes to exactly one successful post and one conflict: "+JSON.stringify(duplicatePostResults.map((response,index)=>({status:response.status(),body:duplicatePostBodies[index].slice(0,180)}))));
  const duplicatePostLedger=await pool.query("SELECT COUNT(*)::int AS rows,COALESCE(SUM(quantity_in),0) AS quantity FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1",[duplicatePostGrn.id]);
  const duplicatePostBatchState=await pool.query("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3 AND batch_number=$4 AND expiry_date='2028-12-31'",[sd.businessId,sd.branchId,medicineId,duplicatePostBatch]);
  const duplicatePostHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+duplicatePostGrn.id+"/history")).json();
  check(duplicatePostLedger.rows[0].rows===1&&Number(duplicatePostLedger.rows[0].quantity)===1&&duplicatePostBatchState.rowCount===1&&Number(duplicatePostBatchState.rows[0].quantity_on_hand)===1&&duplicatePostHistory.filter(event=>event.action==="POSTED").length===1,"F-206 concurrent duplicate posting creates exactly one stock-ledger row, one stock unit and one POSTED audit event");
  const badPdfToken=await csrf();
  const badPdf=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"SUPPLIER_DOCUMENT",file:{name:"fake.pdf",mimeType:"application/pdf",buffer:Buffer.from("this is not a PDF")}},headers:{[badPdfToken.headerName]:badPdfToken.token}});
  check(badPdf.status()===400&&(await badPdf.text()).includes("content does not match"),"procurement upload rejects a renamed text file with a PDF extension and MIME type");

  const rollbackRoot=join(homedir(),".dlm-pharmacy","procurement");
  await mkdir(rollbackRoot,{recursive:true});
  const rollbackFilesBefore=new Set(await readdir(rollbackRoot));
  await pool.query("CREATE OR REPLACE FUNCTION pr472_reject_attachment_insert() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN RAISE EXCEPTION ''forced attachment persistence failure''; END;'");
  await pool.query("CREATE TRIGGER pr472_reject_attachment_insert BEFORE INSERT ON pharmacy_procurement_attachments FOR EACH ROW EXECUTE FUNCTION pr472_reject_attachment_insert()");
  let rollbackUpload;
  try{
    const rollbackToken=await csrf();
    rollbackUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"SUPPLIER_DOCUMENT",file:{name:"rollback-failure.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\n%EOF","utf8")}},headers:{[rollbackToken.headerName]:rollbackToken.token}});
  }finally{
    await pool.query("DROP TRIGGER IF EXISTS pr472_reject_attachment_insert ON pharmacy_procurement_attachments");
    await pool.query("DROP FUNCTION IF EXISTS pr472_reject_attachment_insert()");
  }
  const rollbackFilesAfter=await readdir(rollbackRoot);
  const rollbackOrphans=rollbackFilesAfter.filter(name=>!rollbackFilesBefore.has(name));
  const rollbackRows=await pool.query("SELECT COUNT(*)::int AS count FROM pharmacy_procurement_attachments WHERE original_name='rollback-failure.pdf'");
  check(rollbackUpload&&rollbackUpload.status()>=500&&rollbackOrphans.length===0&&rollbackRows.rows[0].count===0,
    "F-202/F-203 failed attachment metadata persistence removes the stored file and leaves no orphan record or file");

  const pdfBytes=Buffer.from("%PDF-1.4\\n%EOF","utf8"),pdfToken=await csrf();
  const pdfUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"SUPPLIER_DOCUMENT",file:{name:"supplier-invoice.pdf",mimeType:"application/pdf",buffer:pdfBytes}},headers:{[pdfToken.headerName]:pdfToken.token}});
  assert.equal(pdfUpload.status(),200,"valid PDF supplier document upload succeeds");
  const pdfAttachment=await pdfUpload.json(),pdfDownload=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+pdfAttachment.attachmentId);
  check(pdfDownload.status()===200&&Buffer.compare(await pdfDownload.body(),pdfBytes)===0,"uploaded supplier PDF is retrievable byte-for-byte from the active branch");
  const pngBytes=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/rWQAAAAASUVORK5CYII=","base64"),photoToken=await csrf();
  const photoUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"inspection.png",mimeType:"image/png",buffer:pngBytes}},headers:{[photoToken.headerName]:photoToken.token}});
  assert.equal(photoUpload.status(),200,"valid PNG inspection photo upload succeeds");
  const photoAttachment=await photoUpload.json();
  const photoInspection=await put("/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+directGrn.lines[0].id+"/inspection",{barcode:"ACTIVE-LINE",batchNumber:"ACTIVE-LINE",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,photoPaths:[photoAttachment.attachmentId]});
  assert.equal(photoInspection.status(),200,"active-branch inspection photo can be attached to its GRN line");
  const photoGrn=await photoInspection.json(),photoDownload=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+photoAttachment.attachmentId);
  check(photoGrn.lines[0].photo_paths.map(Number).includes(Number(photoAttachment.attachmentId))&&photoDownload.status()===200&&Buffer.compare(await photoDownload.body(),pngBytes)===0,"inspection photo reference persists on the GRN line and image retrieves byte-for-byte");
   const jpegDataUrl=await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=1;canvas.height=1;const context=canvas.getContext("2d");context.fillStyle="#ff0000";context.fillRect(0,0,1,1);return canvas.toDataURL("image/jpeg");});
   const jpegBytes=Buffer.from(jpegDataUrl.split(",")[1],"base64");
  const jpegToken=await csrf(),jpegUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"inspection.jpg",mimeType:"image/jpeg",buffer:jpegBytes}},headers:{[jpegToken.headerName]:jpegToken.token}});
  assert.equal(jpegUpload.status(),200,"valid JPEG inspection photo upload succeeds");
  const jpegMeta=await jpegUpload.json(),jpegDownload=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+jpegMeta.attachmentId);
  check(jpegDownload.status()===200&&Buffer.compare(await jpegDownload.body(),jpegBytes)===0,"JPEG inspection photo retrieves byte-for-byte");
  const badJpegToken=await csrf(),badJpeg=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"fake.jpg",mimeType:"image/jpeg",buffer:Buffer.from("not jpeg")}},headers:{[badJpegToken.headerName]:badJpegToken.token}});
  check(badJpeg.status()===400&&(await badJpeg.text()).includes("content does not match"),"JPEG extension and MIME cannot disguise non-JPEG content");
  const webpBytes=Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==","base64");
  const webpToken=await csrf(),webpUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"inspection.webp",mimeType:"image/webp",buffer:webpBytes}},headers:{[webpToken.headerName]:webpToken.token}});
  assert.equal(webpUpload.status(),200,"valid WebP inspection photo upload succeeds");
  const webpMeta=await webpUpload.json(),webpDownload=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+webpMeta.attachmentId);
  check(webpDownload.status()===200&&Buffer.compare(await webpDownload.body(),webpBytes)===0,"WebP inspection photo retrieves byte-for-byte");
  const badWebpToken=await csrf(),badWebp=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"fake.webp",mimeType:"image/webp",buffer:Buffer.from("not webp")}},headers:{[badWebpToken.headerName]:badWebpToken.token}});
  check(badWebp.status()===400&&(await badWebp.text()).includes("content does not match"),"WebP extension and MIME cannot disguise non-WebP content");
  const corruptPng=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.from("not a PNG image body")]);
  const corruptPngToken=await csrf(),corruptPngUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"corrupt.png",mimeType:"image/png",buffer:corruptPng}},headers:{[corruptPngToken.headerName]:corruptPngToken.token}});
  check(corruptPngUpload.status()===400&&(await corruptPngUpload.text()).includes("not a decodable image"),"signature-valid corrupt PNG is rejected by full image decoding");
  const corruptJpeg=Buffer.concat([Buffer.from([0xff,0xd8,0xff]),Buffer.from("not a JPEG image body")]);
  const corruptJpegToken=await csrf(),corruptJpegUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"corrupt.jpg",mimeType:"image/jpeg",buffer:corruptJpeg}},headers:{[corruptJpegToken.headerName]:corruptJpegToken.token}});
  check(corruptJpegUpload.status()===400&&(await corruptJpegUpload.text()).includes("not a decodable image"),"signature-valid corrupt JPEG is rejected by full image decoding");
  const corruptWebp=Buffer.concat([Buffer.from("RIFF"),Buffer.from([20,0,0,0]),Buffer.from("WEBPVP8 "),Buffer.from("not a WebP body")]);
  const corruptWebpToken=await csrf(),corruptWebpUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"corrupt.webp",mimeType:"image/webp",buffer:corruptWebp}},headers:{[corruptWebpToken.headerName]:corruptWebpToken.token}});
  check(corruptWebpUpload.status()===400&&(await corruptWebpUpload.text()).includes("not a decodable image"),"signature-valid corrupt WebP is rejected by full image decoding");


  const crossParentInvoiceLine=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:directInvoice.id,lines:[{supplierInvoiceLineId:Number(foreignInvoiceLine.rows[0].id),receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
  check(crossParentInvoiceLine.status()===400,"GRN rejects a supplier-invoice line ID belonging to a different invoice and business");
  const crossParentInspection=await put("/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+Number(siblingGrnLine.rows[0].id)+"/inspection",{barcode:"FOREIGN-LINE",batchNumber:"FOREIGN-LINE",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false});
  check(!crossParentInspection.ok(),"GRN inspection rejects a receipt-line ID belonging to a different GRN and branch");
  const foreignPhotoInspection=await put("/api/v1/pharmacy/procurement/grns/"+directGrn.id+"/lines/"+directGrn.lines[0].id+"/inspection",{barcode:"ACTIVE-LINE",batchNumber:"ACTIVE-LINE",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,photoPaths:[Number(siblingPhotoAttachment.rows[0].id)]});
  check(foreignPhotoInspection.status()===400,"GRN inspection rejects an inspection-photo attachment ID owned by another branch");

  const coldInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-COLD-CHAIN-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:20,lines:[{medicineId:directInvoiceLine.medicine_id,quantity:2,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(coldInvoiceResponse.status(),200,"isolated cold-chain supplier invoice fixture created");
  const coldInvoice=await coldInvoiceResponse.json(),coldInvoiceLine=coldInvoice.lines[0];
  const nonColdInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-NON-COLD-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId:medicine2,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  assert.equal(nonColdInvoiceResponse.status(),200,"non-cold-chain invoice fixture created");
  const nonColdInvoice=await nonColdInvoiceResponse.json();
  const invalidNonColdHold=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:nonColdInvoice.id,coldChainStatus:"BREACHED",lines:[{supplierInvoiceLineId:nonColdInvoice.lines[0].id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"NON-COLD-HOLD",expiryDate:"2028-12-31",mrp:15}]});
  check(invalidNonColdHold.status()===400&&(await invalidNonColdHold.text()).includes("at least one cold-chain-controlled medicine"),"F-201 rejects an unresolved cold-chain hold on a GRN with no cold-chain-controlled medicine");
  const invalidColdConfig=await put("/api/v1/pharmacy/medicines/"+coldInvoiceLine.medicine_id+"/product-configuration",{coldChainRequired:true,coldChainMinTempC:8,coldChainMaxTempC:2,coldChainMaxExcursionMinutes:15});
  check(invalidColdConfig.status()===400&&(await invalidColdConfig.text()).includes("minimum temperature cannot exceed maximum"),"F-201 rejects inverted cold-chain temperature thresholds");
  const incompleteColdConfig=await put("/api/v1/pharmacy/medicines/"+coldInvoiceLine.medicine_id+"/product-configuration",{coldChainRequired:true,coldChainMinTempC:2,coldChainMaxTempC:8});
  check(incompleteColdConfig.status()===400&&(await incompleteColdConfig.text()).includes("maximum excursion minutes"),"F-201 requires all medicine-specific cold-chain limits before enabling cold-chain control");
  const configuredCold=await put("/api/v1/pharmacy/medicines/"+coldInvoiceLine.medicine_id+"/product-configuration",{coldChainRequired:true,coldChainMinTempC:2,coldChainMaxTempC:8,coldChainMaxExcursionMinutes:15});
  assert.equal(configuredCold.status(),200,"F-201 medicine product configuration saves validated cold-chain thresholds");
  const configuredColdBody=await configuredCold.json();
  check(configuredColdBody.cold_chain_required===true&&Number(configuredColdBody.cold_chain_min_temp_c)===2&&Number(configuredColdBody.cold_chain_max_temp_c)===8&&Number(configuredColdBody.cold_chain_max_excursion_minutes)===15,"F-201 cold-chain thresholds persist on the medicine master");
  const coldConfigDb=await pool.query("SELECT cold_chain_required,cold_chain_min_temp_c,cold_chain_max_temp_c,cold_chain_max_excursion_minutes FROM pharmacy_medicines WHERE id=$1",[coldInvoiceLine.medicine_id]);
  check(coldConfigDb.rows[0].cold_chain_required===true&&Number(coldConfigDb.rows[0].cold_chain_min_temp_c)===2&&Number(coldConfigDb.rows[0].cold_chain_max_temp_c)===8&&Number(coldConfigDb.rows[0].cold_chain_max_excursion_minutes)===15,"F-201 cold-chain configuration persists in PostgreSQL");

  const invalidColdChain=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:coldInvoice.id,coldChainStatus:"UNVERIFIED_GUESS",lines:[{supplierInvoiceLineId:coldInvoiceLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"INVALID-COLD-CHAIN",expiryDate:"2028-12-31",mrp:15}]});
  check(invalidColdChain.status()===400&&(await invalidColdChain.text()).includes("Cold-chain status"),"F-201 rejects unsupported cold-chain status values instead of persisting arbitrary text");
  for(const coldStatus of ["BREACHED","PENDING_VERIFICATION"]){
   const coldGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:coldInvoice.id,coldChainStatus:coldStatus,inspectionNotes:"PR472 adversarial cold-chain hold",lines:[{supplierInvoiceLineId:coldInvoiceLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:coldStatus==="BREACHED"?1:0,excessQuantity:0,batchNumber:"COLD-HOLD-"+coldStatus+"-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
   assert.equal(coldGrnResponse.status(),200,coldStatus+" GRN fixture created");const coldGrn=await coldGrnResponse.json();
   const coldLine=coldGrn.lines[0];
   const coldInspection=await put("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/lines/"+coldLine.id+"/inspection",{barcode:"COLD-HOLD",batchNumber:"COLD-HOLD-"+coldStatus,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:15,acceptedQuantity:1,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false});
   assert.equal(coldInspection.status(),200,coldStatus+" GRN line can be inspected without releasing the cold-chain hold");
   const stockBefore=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,medicineId]);
   const coldApproval=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/approve-and-post",{approve:true});
   check(coldApproval.status()===409&&(await coldApproval.text()).includes("Cold-chain breach or pending verification"),coldStatus+" GRN cannot be posted while cold-chain status is unresolved");
   const stockAfter=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,medicineId]);
   check(String(stockAfter.rows[0].qty)===String(stockBefore.rows[0].qty),"cold-chain "+coldStatus+" rejection leaves branch stock unchanged");
   const coldPersisted=await pool.query("SELECT status,cold_chain_status FROM pharmacy_goods_receipts WHERE id=$1",[coldGrn.id]);
   check(coldPersisted.rows[0].status==="PENDING_INSPECTION"&&coldPersisted.rows[0].cold_chain_status===coldStatus,"cold-chain "+coldStatus+" GRN remains pending inspection and retains its hold status");
   const selfRelease=await post("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:2,observedMaxC:5,observedExcursionMinutes:5,evidenceReference:"TEMP-LOG-SELF-"+coldStatus,correctiveAction:"Moved to monitored quarantine and repeated temperature check",releaseReason:"Creator must not self-release"});
   check(selfRelease.status()===409&&(await selfRelease.text()).includes("independent authorised reviewer"),"F-201 rejects cold-chain release by the user who received the GRN");
   const invalidRelease=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:8,observedMaxC:2,evidenceReference:"TEMP-LOG-"+coldStatus,correctiveAction:"Moved to monitored quarantine and repeated temperature check",releaseReason:"Invalid temperature range test"});
   check(invalidRelease.status()===400,"cold-chain release rejects inverted observed temperature range");
    const outOfRangeRelease=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:2,observedMaxC:9,observedExcursionMinutes:5,evidenceReference:"TEMP-OUT-OF-RANGE-"+coldStatus,correctiveAction:"Quarantine and investigate",releaseReason:"Out-of-range acceptance must be blocked"});
    check(outOfRangeRelease.status()===409,"F-201 rejects observed temperatures outside medicine-specific validated limits");
    const excessiveExcursion=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:2,observedMaxC:5,observedExcursionMinutes:16,evidenceReference:"TEMP-EXCURSION-"+coldStatus,correctiveAction:"Quarantine and investigate",releaseReason:"Excursion duration exceeds validated policy"});
    check(excessiveExcursion.status()===409,"F-201 rejects excursion duration above the medicine-specific validated limit");
   const missingDuration=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:2,observedMaxC:5,evidenceReference:"TEMP-LOG-MISSING-"+coldStatus,correctiveAction:"Missing duration negative test",releaseReason:"Duration must be mandatory"});
   check(missingDuration.status()===400,"F-201 rejects cold-chain release when observed excursion duration is omitted");

   const releasedResponse=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+coldGrn.id+"/cold-chain-release",{observedMinC:2,observedMaxC:5,observedExcursionMinutes:5,evidenceReference:"TEMP-LOG-"+coldStatus,correctiveAction:"Moved to monitored quarantine; repeated temperature check and documented stable readings",releaseReason:"Authorised quality review confirms corrective action and permits release"});
   const releasedText=await releasedResponse.text();assert.equal(releasedResponse.status(),200,"authorised cold-chain remediation release: "+releasedText.slice(0,300));
   const released=JSON.parse(releasedText);
   check(released.cold_chain_status==="MAINTAINED"&&released.cold_chain_releases?.length===1,"F-201 stores the authorised cold-chain release and clears the posting hold");
   check(released.cold_chain_releases[0].evidence_reference==="TEMP-LOG-"+coldStatus&&released.cold_chain_releases[0].corrective_action.includes("monitored quarantine"),"F-201 persists temperature evidence reference and corrective action");
   check(Number(released.cold_chain_releases[0].observed_excursion_minutes)===5,"F-201 persists the observed excursion duration as a structured cold-chain release field");
   const releaseAudit=await pool.query("SELECT action,reason FROM pharmacy_procurement_audit WHERE entity_type='GRN' AND entity_id=$1 AND action='COLD_CHAIN_RELEASED'",[coldGrn.id]);
   check(releaseAudit.rowCount===1&&releaseAudit.rows[0].reason.includes("Authorised quality review"),"F-201 release decision is recorded in procurement audit");

  }
  await pool.query("UPDATE pharmacy_medicines SET cold_chain_required=FALSE WHERE id=$1",[coldInvoiceLine.medicine_id]);

  const schemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-SCHEME-"+Date.now(),schemeName:"Medicine-specific percentage promotion",schemeType:"PERCENT_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:5,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
  const schemeText=await schemeResponse.text();assert.equal(schemeResponse.status(),200,"medicine-specific supplier scheme created: "+schemeText.slice(0,300));const scheme=JSON.parse(schemeText);
  check(Number(scheme.medicine_id)===medicineId&&scheme.promotion_source==="MANUFACTURER"&&+scheme.discount_value===5,"F-232/F-236 scheme master persists medicine scope, percentage benefit and manufacturer source");
  const schemeList=await page.request.get(base+"/api/v1/pharmacy/procurement/schemes");assert.equal(schemeList.status(),200);check((await schemeList.json()).some(x=>Number(x.id)===Number(scheme.id)),"saved supplier scheme is returned by the business-scoped scheme register");
  const invalidScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:999999999,schemeCode:"PR472-INVALID-"+Date.now(),schemeName:"Invalid medicine scope",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2026-01-01",promotionSource:"DISTRIBUTOR"});
  check(invalidScheme.status()===400,"scheme creation rejects a medicine that is not active in the current business");
  const expiredSchemeCode="PR472-EXPIRED-"+Date.now();
  const expiredScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:expiredSchemeCode,schemeName:"Expired scheme must fail closed",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2025-01-01",validTo:"2025-12-31",promotionSource:"MANUFACTURER"});
  assert.equal(expiredScheme.status(),200,"expired scheme fixture is retained as historical scheme master data");
  const expiredSchemeOrder=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-EXPIRED-SCHEME-"+Date.now(),supplierId,termsConditions:"Expired scheme must not be applied",lines:[{medicineId,quantity:1,ptr:10,discountPct:0,schemeCode:expiredSchemeCode,schemeAmount:0,gstRate:5}]});
  check(expiredSchemeOrder.status()===400,"purchase order rejects an explicitly selected expired supplier scheme");
  const scopedSchemeCode="PR472-SCOPED-"+Date.now();
  const scopedScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:scopedSchemeCode,schemeName:"Medicine scoped scheme",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
  assert.equal(scopedScheme.status(),200,"medicine-scoped scheme fixture is created");
  const wrongMedicineScheme=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-WRONG-MED-SCHEME-"+Date.now(),supplierId,termsConditions:"Medicine-scoped scheme must not leak",lines:[{medicineId:medicine2,quantity:1,ptr:10,discountPct:0,schemeCode:scopedSchemeCode,schemeAmount:0,gstRate:5}]});
  check(wrongMedicineScheme.status()===400,"purchase order rejects a supplier scheme scoped to a different medicine");
  const percentSchemeCode="PR472-PERCENT-"+Date.now();
  const percentSchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:percentSchemeCode,schemeName:"Automatic percentage discount",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
  assert.equal(percentSchemeResponse.status(),200,"percentage scheme is created");
  const percentPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-PERCENT-SCHEME-"+Date.now(),supplierId,termsConditions:"Automatic percentage scheme acceptance",lines:[{medicineId,quantity:10,ptr:10,discountPct:0,schemeCode:percentSchemeCode,schemeAmount:0,gstRate:0}]});
  assert.equal(percentPoResponse.status(),200,"eligible percentage scheme is applied to a purchase order");
  const percentPo=await percentPoResponse.json();
  check(percentPo.lines.length===1&&+percentPo.lines[0].discount_pct===5&&+percentPo.lines[0].line_total===95,"F-232 percentage scheme applies the configured 5 percent discount to the line");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+percentPo.id+"/cancel",{reason:"Percentage scheme acceptance fixture cleanup"})).status(),200,"percentage scheme fixture order is cancelled");
  const quantitySchemeCode="PR472-BUYGET-"+Date.now();
  const quantitySchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:quantitySchemeCode,schemeName:"Buy five get one free",schemeType:"BUY_X_GET_Y",buyQuantity:5,freeQuantity:1,discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(quantitySchemeResponse.status(),200,"Buy X Get Y scheme is created");
  const quantityPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-BUYGET-SCHEME-"+Date.now(),supplierId,termsConditions:"Automatic free quantity scheme acceptance",lines:[{medicineId,quantity:10,ptr:10,freeQuantity:0,discountPct:0,schemeCode:quantitySchemeCode,schemeAmount:0,gstRate:0}]});
  assert.equal(quantityPoResponse.status(),200,"eligible Buy X Get Y scheme is applied to a purchase order");
  const quantityPo=await quantityPoResponse.json();
  check(quantityPo.lines.length===1&&+quantityPo.lines[0].ordered_quantity===10&&+quantityPo.lines[0].free_quantity===2,"F-173/F-174 Buy five get one free grants two free units for ten purchased units");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+quantityPo.id+"/cancel",{reason:"Buy X Get Y acceptance fixture cleanup"})).status(),200,"quantity scheme fixture order is cancelled");
  const fixedSchemeCode="PR472-FIXED-"+Date.now();
  const fixedSchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:fixedSchemeCode,schemeName:"Fixed discount once per purchase line",schemeType:"FIXED_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:2,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(fixedSchemeResponse.status(),200,"fixed supplier discount scheme is created");
  const unknownSchemeResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-UNKNOWN-SCHEME-"+Date.now(),supplierId,termsConditions:"Unknown scheme must fail closed",lines:[{medicineId,quantity:1,ptr:10,discountPct:0,schemeCode:"UNKNOWN-"+Date.now(),schemeAmount:0,gstRate:5}]});
  check(unknownSchemeResponse.status()===400,"explicit unknown supplier scheme code is rejected instead of falling back to manual values");
  const wrongTypeSchemeResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-WRONG-TYPE-SCHEME-"+Date.now(),supplierId,termsConditions:"Scheme type mismatch must fail closed",lines:[{medicineId,quantity:10,ptr:12.5,discountPct:5,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:5}]});
  check(wrongTypeSchemeResponse.status()===400,"manual percentage cannot be combined with an explicitly selected fixed-discount scheme");
  const fixedPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-FIXED-SCHEME-"+Date.now(),supplierId,termsConditions:"Fixed discount line-basis acceptance",lines:[{medicineId,quantity:10,ptr:12.5,discountPct:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:5}]});
  assert.equal(fixedPoResponse.status(),200,"eligible fixed scheme is applied to a purchase order line");
  const fixedPo=await fixedPoResponse.json();
  check(fixedPo.lines.length===1&&+fixedPo.lines[0].ordered_quantity===10&&+fixedPo.lines[0].scheme_amount===2,"F-233 fixed discount of ₹2 is applied once to the 10-unit purchase line, not multiplied by quantity");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+fixedPo.id+"/cancel",{reason:"Fixed discount acceptance fixture cleanup"})).status(),200,"fixed scheme acceptance fixture order is cancelled");




 const bonusSchemeCode="PR472-BONUS-"+Date.now();
 const bonusSchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:medicine2,schemeCode:bonusSchemeCode,schemeName:"Bonus stock two free for ten",schemeType:"BONUS_STOCK",buyQuantity:5,freeQuantity:1,discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
 assert.equal(bonusSchemeResponse.status(),200,"BONUS_STOCK supplier scheme is created");
 const bonusPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-BONUS-STOCK-"+Date.now(),supplierId,termsConditions:"Bonus stock end-to-end acceptance",lines:[{medicineId:medicine2,quantity:10,ptr:10,freeQuantity:0,discountPct:0,schemeCode:bonusSchemeCode,schemeAmount:0,gstRate:0}]});
 const bonusPoText=await bonusPoResponse.text();assert.equal(bonusPoResponse.status(),200,"BONUS_STOCK scheme is applied to a purchase order: "+bonusPoText.slice(0,250));
 const bonusPo=JSON.parse(bonusPoText),bonusPoLine=bonusPo.lines[0];
 check(Number(bonusPoLine.ordered_quantity)===10&&Number(bonusPoLine.free_quantity)===2,"F-238 BONUS_STOCK calculates two free units for ten paid units");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+bonusPo.id+"/submit",{})).status(),200,"BONUS_STOCK purchase order submitted");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+bonusPo.id+"/approve",{decision:"APPROVE"})).status(),200,"BONUS_STOCK purchase order approved");
 const bonusBatch="BONUS-STOCK-"+Date.now();
 const bonusGrnOneResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:bonusPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:bonusPoLine.id,receivedQuantity:4,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:6,excessQuantity:0,batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25}]});
 const bonusGrnOneText=await bonusGrnOneResponse.text();assert.equal(bonusGrnOneResponse.status(),200,"F-195 first partial GRN records four paid and one free unit: "+bonusGrnOneText.slice(0,250));
 const bonusGrnOne=JSON.parse(bonusGrnOneText),bonusGrnOneLine=bonusGrnOne.lines[0];
 assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+bonusGrnOne.id+"/lines/"+bonusGrnOneLine.id+"/inspection",{barcode:"BONUS-BC-1",batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25,acceptedQuantity:4,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"First partial bonus receipt"})).status(),200,"F-195 first partial free receipt inspection accepted");
 assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+bonusGrnOne.id+"/approve-and-post",{approve:true})).status(),200,"F-195 first partial free receipt posted");
 const bonusOverFreeResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:bonusPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:bonusPoLine.id,receivedQuantity:6,freeQuantity:2,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25}]});
 check(bonusOverFreeResponse.status()===400&&(await bonusOverFreeResponse.text()).includes("Free quantity received across GRNs cannot exceed"),"F-195 cumulative free quantity above the approved PO-line entitlement is rejected");
 const bonusGrnTwoResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:bonusPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:bonusPoLine.id,receivedQuantity:6,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25}]});
 const bonusGrnTwoText=await bonusGrnTwoResponse.text();assert.equal(bonusGrnTwoResponse.status(),200,"F-195 second partial GRN records remaining six paid and one free unit: "+bonusGrnTwoText.slice(0,250));
 const bonusGrnTwo=JSON.parse(bonusGrnTwoText),bonusGrnTwoLine=bonusGrnTwo.lines[0];
 assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+bonusGrnTwo.id+"/lines/"+bonusGrnTwoLine.id+"/inspection",{barcode:"BONUS-BC-2",batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25,acceptedQuantity:6,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Second partial bonus receipt"})).status(),200,"F-195 second partial free receipt inspection accepted");
 assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+bonusGrnTwo.id+"/approve-and-post",{approve:true})).status(),200,"F-195 second partial free receipt posted");
 const bonusStock=await pool.query("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3 AND batch_number=$4",[sd.businessId,sd.branchId,medicine2,bonusBatch]);
 const bonusLedger=await pool.query("SELECT COALESCE(SUM(quantity_in),0) AS quantity FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=ANY($1::bigint[])",[[bonusGrnOne.id,bonusGrnTwo.id]]);
 const bonusPoAfter=await pool.query("SELECT received_quantity,free_quantity FROM pharmacy_purchase_order_lines WHERE id=$1",[bonusPoLine.id]);
 check(bonusStock.rowCount===1&&Number(bonusStock.rows[0].quantity_on_hand)===12&&Number(bonusLedger.rows[0].quantity)===12,"F-195/F-238 split GRNs post ten accepted paid plus two free units exactly once to stock and ledger");
 check(Number(bonusPoAfter.rows[0].received_quantity)===10&&Number(bonusPoAfter.rows[0].free_quantity)===2,"F-195 split free receipts preserve the paid received quantity and the original two-unit free entitlement");
 const wrongPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-WRONG-MED-"+Date.now(),supplierId,termsConditions:"Wrong medicine rejection acceptance",lines:[{medicineId:medicine2,quantity:1,ptr:10,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
 const wrongPoText=await wrongPoResponse.text();assert.equal(wrongPoResponse.status(),200,"F-199 wrong-medicine PO fixture is created: "+wrongPoText.slice(0,200));
 const wrongPo=JSON.parse(wrongPoText),wrongPoLine=wrongPo.lines[0];
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+wrongPo.id+"/submit",{})).status(),200,"F-199 wrong-medicine PO submitted");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+wrongPo.id+"/approve",{decision:"APPROVE"})).status(),200,"F-199 wrong-medicine PO approved");
 const wrongBatch="WRONG-MED-"+Date.now();
 const wrongGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:wrongPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:wrongPoLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,wrongMedicine:true,batchNumber:wrongBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25}]});
 const wrongGrnText=await wrongGrnResponse.text();assert.equal(wrongGrnResponse.status(),200,"F-199 wrong-medicine GRN is created for inspection: "+wrongGrnText.slice(0,200));
 const wrongGrn=JSON.parse(wrongGrnText),wrongGrnLine=wrongGrn.lines[0];
 const wrongInspection=await put("/api/v1/pharmacy/procurement/grns/"+wrongGrn.id+"/lines/"+wrongGrnLine.id+"/inspection",{barcode:"WRONG-MED-BC",batchNumber:wrongBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25,acceptedQuantity:0,rejectedQuantity:1,damagedQuantity:0,wrongMedicine:true,notes:"Supplier delivered a different medicine"});
 const wrongInspectionText=await wrongInspection.text();assert.equal(wrongInspection.status(),200,"F-199 wrong medicine is recorded as fully rejected: "+wrongInspectionText.slice(0,200));
 const wrongInspected=JSON.parse(wrongInspectionText).lines.find(x=>Number(x.id)===Number(wrongGrnLine.id));
 check(Number(wrongInspected.accepted_quantity)===0&&Number(wrongInspected.rejected_quantity)===1&&wrongInspected.wrong_medicine===true,"F-199 wrong-medicine inspection persists zero accepted and one rejected unit");
 const wrongPost=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+wrongGrn.id+"/approve-and-post",{approve:true});
 assert.equal(wrongPost.status(),200,"F-199 fully rejected wrong-medicine GRN can be closed without posting stock");
 const wrongStock=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3 AND batch_number=$4",[sd.businessId,sd.branchId,medicine2,wrongBatch]);
 const wrongLedger=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1",[wrongGrn.id]);
 check(Number(wrongStock.rows[0].n)===0&&Number(wrongStock.rows[0].qty)===0&&Number(wrongLedger.rows[0].n)===0,"F-199 rejected wrong medicine creates no stock batch or stock ledger entry");

 const estimateMedicine=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'Isolated Requisition Estimate Medicine',5,0) RETURNING id",[sd.businessId,"REQ-EST-"+Date.now()]);
 const estimateMedicineId=Number(estimateMedicine.rows[0].id);
 const liveBatch=await pool.query("INSERT INTO pharmacy_stock_batches(business_id,branch_id,medicine_id,batch_number,expiry_date,quantity_on_hand) VALUES($1,$2,$3,$4,CURRENT_DATE+INTERVAL '180 days',2) RETURNING id",[sd.businessId,sd.branchId,estimateMedicineId,"REQ-LIVE-"+estimateMedicineId]);
 const expiredBatch=await pool.query("INSERT INTO pharmacy_stock_batches(business_id,branch_id,medicine_id,batch_number,expiry_date,quantity_on_hand) VALUES($1,$2,$3,$4,CURRENT_DATE-INTERVAL '1 day',20) RETURNING id",[sd.businessId,sd.branchId,estimateMedicineId,"REQ-EXPIRED-"+estimateMedicineId]);
 await pool.query("INSERT INTO pharmacy_stock_blocks(business_id,branch_id,block_number,batch_id,quantity_blocked,reason) VALUES($1,$2,'REQ-BLOCK-'||$3,$4,0.5,'QUALITY_HOLD')",[sd.businessId,sd.branchId,estimateMedicineId,liveBatch.rows[0].id]);
 const sale=await pool.query("INSERT INTO pharmacy_sales(invoice_number,business_id,branch_id,invoice_date,tax_type,subtotal,taxable_total,grand_total,status) VALUES('REQ-SALE-'||$1,$2,$3,CURRENT_TIMESTAMP,'EXEMPT',10,10,10,'POSTED') RETURNING id",[estimateMedicineId,sd.businessId,sd.branchId]);
 const saleLine=await pool.query("INSERT INTO pharmacy_sale_lines(sale_id,business_id,branch_id,medicine_id,batch_id,quantity,unit_price,taxable_amount,line_total) VALUES($1,$2,$3,$4,$5,10,1,10,10) RETURNING id",[sale.rows[0].id,sd.businessId,sd.branchId,estimateMedicineId,liveBatch.rows[0].id]);
 const returned=await pool.query("INSERT INTO pharmacy_sales_returns(sale_id,business_id,branch_id,return_number,reason,return_date,subtotal,grand_total,status) VALUES($1,$2,$3,'REQ-RETURN-'||$4,'Acceptance fixture',CURRENT_TIMESTAMP,3,3,'POSTED') RETURNING id",[sale.rows[0].id,sd.businessId,sd.branchId,estimateMedicineId]);
 await pool.query("INSERT INTO pharmacy_sales_return_lines(return_id,sale_line_id,business_id,branch_id,medicine_id,batch_id,quantity,taxable_amount,line_total) VALUES($1,$2,$3,$4,$5,$6,3,3,3)",[returned.rows[0].id,saleLine.rows[0].id,sd.businessId,sd.branchId,estimateMedicineId,liveBatch.rows[0].id]);
 const ignoredSale=await pool.query("INSERT INTO pharmacy_sales(invoice_number,business_id,branch_id,invoice_date,tax_type,subtotal,taxable_total,grand_total,status) VALUES('REQ-VOID-'||$1,$2,$3,CURRENT_TIMESTAMP,'EXEMPT',100,100,100,'CANCELLED') RETURNING id",[estimateMedicineId,sd.businessId,sd.branchId]);
 await pool.query("INSERT INTO pharmacy_sale_lines(sale_id,business_id,branch_id,medicine_id,batch_id,quantity,unit_price,taxable_amount,line_total) VALUES($1,$2,$3,$4,$5,100,1,100,100)",[ignoredSale.rows[0].id,sd.businessId,sd.branchId,estimateMedicineId,liveBatch.rows[0].id]);
 const er=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/estimate/"+estimateMedicineId),et=await er.text();assert.equal(er.status(),200,"requisition estimate: "+et.slice(0,300));const estimate=JSON.parse(et);
 check(+estimate.availableStock===1.5&&+estimate.netSales===7&&+estimate.minimumStock===5&&+estimate.suggestedReorderQuantity===10.5,"F-156-F160 exact estimate uses isolated medicine and verifies expiry, returns, cancelled sales and blocked stock (7 + 5 - 1.5 = 10.5)");
 const inventoryBaseline=await pool.query("SELECT (SELECT COUNT(*)::int FROM pharmacy_stock_batches) AS stock_count,(SELECT COUNT(*)::int FROM pharmacy_sales) AS sales_count");
 const cr=await post("/api/v1/pharmacy/procurement/requisitions",{requiredByDate:"2027-01-15",notes:"F156-F166 isolated",lines:[{medicineId:estimateMedicineId,preferredSupplierId:supplierId,requestedQuantity:8,demandAdjustment:0},{medicineId:medicine2,requestedQuantity:4,demandAdjustment:0}]});
 const cb=await cr.text();assert.equal(cr.status(),200,"multi-line requisition created: "+cb.slice(0,300));const req=JSON.parse(cb),id=Number(req.id);
 check(/^PR-\d{4}-\d{6}$/.test(req.requisition_number)&&req.required_by_date?.startsWith("2027-01-15"),"requisition number is system-generated and required-by date persists");
  check(req.lines.length===2&&+req.lines[0].available_stock===1.5&&+req.lines[0].system_expected_demand===7&&+req.lines[0].demand_sales_quantity===7&&+req.lines[0].reorder_quantity===10.5,"F-156-F162 persist exact branch stock, net demand and reorder calculation (7 + 5 - 1.5 = 10.5)");
 const reopened=await(await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/"+id)).json();
 check(reopened.lines.length===2&&reopened.lines[0].medicine_id===estimateMedicineId&&reopened.lines[1].medicine_id===medicine2&&reopened.requested_by_name===username&&reopened.branch_name==="Main Branch","saved multi-line requisition reloads with actual requester and branch names");
 assert.equal((await post("/api/v1/pharmacy/procurement/requisitions/"+id+"/submit",{})).status(),200,"draft submits");
 const ret=await post("/api/v1/pharmacy/procurement/requisitions/"+id+"/approve",{decision:"RETURN",reason:"Correct requested quantity"});assert.equal(ret.status(),200,"return decision succeeds");const rd=await ret.json();
 check(rd.status==="RETURNED"&&rd.decision_reason==="Correct requested quantity"&&rd.approved_by_name===username&&rd.approved_at,"F-165 return reason, approver name and persisted decision timestamp are returned");
 const edit=await put("/api/v1/pharmacy/procurement/requisitions/"+id,{requiredByDate:"2027-01-20",notes:"Corrected",lines:[{medicineId:estimateMedicineId,preferredSupplierId:supplierId,requestedQuantity:9,demandAdjustment:2},{medicineId:medicine2,requestedQuantity:5,demandAdjustment:0}]});
 const eb=await edit.text();assert.equal(edit.status(),200,"returned requisition editable: "+eb.slice(0,300));const ed=JSON.parse(eb);
 check(+ed.revision_number===2&&+ed.lines[0].system_expected_demand===7&&+ed.lines[0].expected_demand===9&&+ed.lines[0].reorder_quantity===12.5,"revision preserves system demand, adds adjustment to demand and recalculates reorder quantity");
 assert.equal((await post("/api/v1/pharmacy/procurement/requisitions/"+id+"/submit",{})).status(),200,"corrected requisition resubmits");
 const ap=await post("/api/v1/pharmacy/procurement/requisitions/"+id+"/approve",{decision:"APPROVE"});assert.equal(ap.status(),200,"approval succeeds");check((await ap.json()).status==="APPROVED","F-165 approval recorded");
 const buy10Scheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:"BUY10",schemeName:"PO fixed discount acceptance fixture",schemeType:"FIXED_DISCOUNT",discountValue:2,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
 assert.equal(buy10Scheme.status(),200,"BUY10 scheme is registered before the PO references it");
 const amendedScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:"AMENDED-SCHEME",schemeName:"Invoice scheme profitability fixture",schemeType:"FIXED_DISCOUNT",discountValue:3,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
 assert.equal(amendedScheme.status(),200,"AMENDED-SCHEME is registered before PO amendment and invoice use");
 const poNumber="PO-PR472-REJECT-"+Date.now();
 const poBody={orderNumber:poNumber,requisitionId:id,supplierId,orderDate:"2027-01-05",expectedDeliveryDate:"2027-01-25",termsConditions:"F167-F186 rejection/reissue acceptance",lines:[{medicineId:estimateMedicineId,quantity:9,ptr:12.5,pts:10.5,batchNumber:"BATCH-REQ-1",freeQuantity:0,discountPct:0,schemeCode:"BUY10",schemeAmount:2,gstRate:5},{medicineId:medicine2,quantity:5,ptr:8,pts:7,batchNumber:"BATCH-REQ-2",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:5}]};
 const poCreate=await post("/api/v1/pharmacy/procurement/orders",poBody),poText=await poCreate.text();assert.equal(poCreate.status(),200,"multi-line PO created from approved requisition: "+poText.slice(0,300));const po=JSON.parse(poText);
 check(po.order_number===poNumber&&String(po.order_date).startsWith("2027-01-05")&&po.supplier_id===supplierId,"F-167-F170 PO persists its unique number, supplier, explicit order date and expected delivery date");
  check(po.terms_conditions==="F167-F186 rejection/reissue acceptance"&&Number(po.expected_total)>0&&Math.abs(Number(po.expected_total)-158.03)<0.001,"F-179/F-180 PO persists calculated GST-inclusive expected total and terms and conditions: "+JSON.stringify({terms_conditions:po.terms_conditions,expected_total:po.expected_total,lines:po.lines}));
  const duplicatePoNumber=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:poNumber,supplierId,termsConditions:"Duplicate number guard",lines:[{medicineId,quantity:1,ptr:10,pts:9,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:5}]});check(duplicatePoNumber.status()>=400,"F-167 duplicate purchase order number is rejected within the same branch");
  check(po.lines.length===2&&+po.lines[0].ordered_quantity===9&&+po.lines[0].outstanding_quantity===9&&+po.lines[1].ordered_quantity===5&&+po.lines[1].outstanding_quantity===5,"F-171/F-173/F-183 PO persists both medicine lines, ordered quantities and initial outstanding quantities");
 check(+po.lines[0].pts===10.5&&po.lines[0].batch_number==="BATCH-REQ-1"&&po.lines[0].scheme_code==="BUY10"&&+po.lines[0].scheme_amount===2,"F-172/F-175/F-177 PO persists batch requirement, PTR/PTS and scheme code/value");
  check(Number(po.lines[0].discount_pct)===0&&Number(po.lines[0].gst_rate)===5&&Math.abs(Number(po.lines[0].line_total)-116.03)<0.001,"F-176/F-178 PO persists line discount and GST calculation");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+po.id+"/submit",{})).status(),200,"PO submits for approval");
 const noReason=await post("/api/v1/pharmacy/procurement/orders/"+po.id+"/approve",{decision:"REJECT"});check(noReason.status()===400,"F-171 rejection without mandatory reason is blocked");
 const rejected=await post("/api/v1/pharmacy/procurement/orders/"+po.id+"/approve",{decision:"REJECT",reason:"Supplier quote needs correction"});assert.equal(rejected.status(),200,"PO rejection with reason succeeds");check((await rejected.json()).status==="REJECTED","F-171 rejected PO has distinct REJECTED status");
 const poHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+po.id+"/history")).json();
 check(poHistory.some(e=>e.action==="REJECTED"&&e.reason==="Supplier quote needs correction"&&e.actor_name===username),"F-181/F-186 PO rejection history exposes decision reason and actor");
  const auditState=v=>{const raw=v?.value??v;if(typeof raw==="string"){try{return JSON.parse(raw)}catch{return null}}return raw};check(poHistory.some(e=>e.action==="SUBMITTED"&&auditState(e.before_state)?.status==="DRAFT"&&auditState(e.after_state)?.status==="PENDING_APPROVAL")&&poHistory.some(e=>e.action==="REJECTED"&&auditState(e.before_state)?.status==="PENDING_APPROVAL"&&auditState(e.after_state)?.status==="REJECTED"),"F-181/F-186 submission and rejection audit retain actual before/after PO snapshots");
 const reissue=await post("/api/v1/pharmacy/procurement/orders",{...poBody,orderNumber:"PO-PR472-REISSUE-"+Date.now()});const reissueText=await reissue.text();assert.equal(reissue.status(),200,"rejected PO quantities are released back to approved requisition: "+reissueText.slice(0,300));check(JSON.parse(reissueText).lines.length===2,"F-177-F186 replacement PO can re-use all rejected requisition quantities");
  const reissuedPo=JSON.parse(reissueText);
  const amendedPo=await put("/api/v1/pharmacy/procurement/orders/"+reissuedPo.id,{
   expectedDeliveryDate:"2027-02-02",
   termsConditions:"Amended delivery and commercial terms",
   reason:"Supplier confirmed revised delivery",
   lines:[
    {medicineId:estimateMedicineId,quantity:8,ptr:13,pts:11,batchNumber:"BATCH-AMENDED-1",freeQuantity:0,discountPct:0,schemeCode:"AMENDED-SCHEME",schemeAmount:3,gstRate:5},
    {medicineId:medicine2,quantity:5,ptr:8,pts:7,batchNumber:"BATCH-AMENDED-2",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:5}
   ]
  });
  const amendedPoText=await amendedPo.text();assert.equal(amendedPo.status(),200,"F-177-F182 draft PO amendment updates commercial lines: "+amendedPoText.slice(0,300));
  const amendedPoData=JSON.parse(amendedPoText);
  check(amendedPoData.expected_delivery_date?.startsWith("2027-02-02")&&amendedPoData.terms_conditions==="Amended delivery and commercial terms"&&amendedPoData.lines.length===2&&+amendedPoData.lines[0].ordered_quantity===8&&+amendedPoData.lines[0].ptr===13&&+amendedPoData.lines[0].line_total===106.05,"PO amendment persists delivery date, terms and multi-line commercial snapshot with registered fixed scheme deducted before GST");
  check(+amendedPoData.lines[0].pts===11&&amendedPoData.lines[0].batch_number==="BATCH-AMENDED-1"&&amendedPoData.lines[0].scheme_code==="AMENDED-SCHEME"&&+amendedPoData.lines[0].scheme_amount===3,"PO amendment persists updated PTS, batch requirement and scheme details");
  const overLimitAmendment=await put("/api/v1/pharmacy/procurement/orders/"+reissuedPo.id,{expectedDeliveryDate:"2027-02-03",termsConditions:"Must not persist invalid quantity",reason:"Attempt quantity above approved requisition",lines:[{medicineId:estimateMedicineId,quantity:10,ptr:13,pts:11,batchNumber:"OVER-LIMIT",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:5},{medicineId:medicine2,quantity:5,ptr:8,pts:7,batchNumber:"BATCH-AMENDED-2",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:5}]});
  check(overLimitAmendment.status()===400,"F-185 amendment rejects a line quantity above the remaining approved requisition quantity");
  const afterRejectedAmendment=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+reissuedPo.id)).json();
  check(afterRejectedAmendment.lines.length===2&&Number(afterRejectedAmendment.lines[0].ordered_quantity)===8&&afterRejectedAmendment.expected_delivery_date?.startsWith("2027-02-02"),"F-185 rejected amendment rolls back all header and line changes atomically");
  const amendmentHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+reissuedPo.id+"/history")).json();
  check(amendmentHistory.some(e=>e.action==="AMENDED"&&e.reason==="Supplier confirmed revised delivery"&&e.actor_name===username),"PO amendment history records reason and actor");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+reissuedPo.id+"/submit",{})).status(),200,"replacement PO submits for approval");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+reissuedPo.id+"/approve",{decision:"APPROVE"})).status(),200,"replacement PO approval succeeds");
   const crossBranchOrderLine=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:reissuedPo.id,supplierId,lines:[{orderLineId:Number(siblingOrderLine.rows[0].id),receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
   check(crossBranchOrderLine.status()===400,"GRN rejects a PO line ID owned by a different branch even when the PO header belongs to the active branch");
  const approvalHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+reissuedPo.id+"/history")).json();
  check(approvalHistory.some(e=>e.action==="APPROVED"&&e.actor_name===username),"F-181/F-186 PO approval history records the approving actor and timestamp");
  check(approvalHistory.some(e=>e.action==="APPROVED"&&auditState(e.before_state)?.status==="PENDING_APPROVAL"&&auditState(e.after_state)?.status==="APPROVED"&&auditState(e.after_state)?.approved_by),"F-181/F-186 approval audit stores actual before/after PO state and approver identity");

  // F-188: reserve source-line quantities across repeated partial receipts and
  // serialize concurrent GRN creation against the same PO line.
  const partialPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-PR472-PARTIAL-"+Date.now(),supplierId,termsConditions:"F188 repeated partial receipt fixture",lines:[{medicineId:medicine2,quantity:5,ptr:10,pts:9,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
  const partialPoText=await partialPoResponse.text();assert.equal(partialPoResponse.status(),200,"F-188 repeated partial PO fixture created: "+partialPoText.slice(0,250));
  const partialPo=JSON.parse(partialPoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+partialPo.id+"/submit",{})).status(),200,"F-188 repeated partial PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+partialPo.id+"/approve",{decision:"APPROVE"})).status(),200,"F-188 repeated partial PO approved");
  const partialLine=partialPo.lines[0];
  const partialOne=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:partialPo.id,supplierId,lines:[{orderLineId:partialLine.id,receivedQuantity:2,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:3,excessQuantity:0,mrp:15}]});
  const partialOneText=await partialOne.text();assert.equal(partialOne.status(),200,"F-188 first partial receipt reserves two of five PO units: "+partialOneText.slice(0,250));
  const partialTwo=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:partialPo.id,supplierId,lines:[{orderLineId:partialLine.id,receivedQuantity:3,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
  const partialTwoText=await partialTwo.text();assert.equal(partialTwo.status(),200,"F-188 second partial receipt can reserve exactly the remaining three units: "+partialTwoText.slice(0,250));
  const partialOverrun=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:partialPo.id,supplierId,lines:[{orderLineId:partialLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
  check(partialOverrun.status()===400,"F-188 third partial receipt cannot exceed the PO line after two pending partial GRNs reserve all five units");
  const partialReservations=await pool.query("SELECT COUNT(*)::int AS grn_count,COALESCE(SUM(l.received_quantity),0) AS received FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts h ON h.id=l.grn_id WHERE h.order_id=$1 AND h.status='PENDING_INSPECTION' AND l.order_line_id=$2",[partialPo.id,partialLine.id]);
  check(partialReservations.rows[0].grn_count===2&&Number(partialReservations.rows[0].received)===5,"F-188 both pending partial GRNs remain reserved against the exact PO line without an over-receipt row");
  const racePoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-PR472-RACE-"+Date.now(),supplierId,termsConditions:"F188 concurrent receipt fixture",lines:[{medicineId:medicine2,quantity:5,ptr:10,pts:9,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
  const racePoText=await racePoResponse.text();assert.equal(racePoResponse.status(),200,"F-188 concurrent receipt PO fixture created: "+racePoText.slice(0,250));
  const racePo=JSON.parse(racePoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+racePo.id+"/submit",{})).status(),200,"F-188 concurrent receipt PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+racePo.id+"/approve",{decision:"APPROVE"})).status(),200,"F-188 concurrent receipt PO approved");
  const raceLine=racePo.lines[0];
  const raceResults=await Promise.all([
    post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:racePo.id,supplierId,lines:[{orderLineId:raceLine.id,receivedQuantity:4,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:1,excessQuantity:0,mrp:15}]}),
    post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:racePo.id,supplierId,lines:[{orderLineId:raceLine.id,receivedQuantity:4,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:1,excessQuantity:0,mrp:15}]})
  ]);
  const raceBodies=await Promise.all(raceResults.map(r=>r.text()));
  check(raceResults.filter(r=>r.status()===200).length===1&&raceResults.filter(r=>r.status()===400).length===1,"F-188 concurrent four-unit receipts against a five-unit PO line serialize to one success and one over-receipt conflict: "+JSON.stringify(raceResults.map((r,i)=>({status:r.status(),body:raceBodies[i].slice(0,180)}))));
  const raceReservations=await pool.query("SELECT COUNT(*)::int AS grn_count,COALESCE(SUM(l.received_quantity),0) AS received FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts h ON h.id=l.grn_id WHERE h.order_id=$1 AND h.status='PENDING_INSPECTION' AND l.order_line_id=$2",[racePo.id,raceLine.id]);
  check(raceReservations.rows[0].grn_count===1&&Number(raceReservations.rows[0].received)===4,"F-188 concurrent receipt race leaves exactly one four-unit reservation and no oversubscribed GRN");

  // F-188: rejecting a pending PO-backed GRN must release the PO-line reservation.
  const releasePoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-RELEASE-"+Date.now(),supplierId,termsConditions:"F188 rejected receipt reservation-release fixture",lines:[{medicineId,quantity:5,ptr:10,pts:9,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
  const releasePoText=await releasePoResponse.text();assert.equal(releasePoResponse.status(),200,"F-188 PO reservation-release fixture created: "+releasePoText.slice(0,250));
  const releasePo=JSON.parse(releasePoText),releasePoLine=releasePo.lines[0];
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+releasePo.id+"/submit",{})).status(),200,"F-188 reservation-release PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+releasePo.id+"/approve",{decision:"APPROVE"})).status(),200,"F-188 reservation-release PO approved");
  const rejectedPoGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:releasePo.id,supplierId,lines:[{orderLineId:releasePoLine.id,receivedQuantity:3,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:2,excessQuantity:0,mrp:15}]});
  const rejectedPoGrnText=await rejectedPoGrnResponse.text();assert.equal(rejectedPoGrnResponse.status(),200,"F-188 pending PO GRN reservation created: "+rejectedPoGrnText.slice(0,250));
  const rejectedPoGrn=JSON.parse(rejectedPoGrnText);
  const rejectPoGrn=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+rejectedPoGrn.id+"/approve-and-post",{approve:false,reason:"Supplier delivered incorrect goods; reject and release reservation"});
  assert.equal(rejectPoGrn.status(),200,"F-188 independent approver can reject a pending PO-backed GRN");
  const replacementPoGrn=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:releasePo.id,supplierId,lines:[{orderLineId:releasePoLine.id,receivedQuantity:5,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,mrp:15}]});
  const replacementPoGrnText=await replacementPoGrn.text();
  check(replacementPoGrn.status()===200,"F-188 rejected PO-backed GRN releases all five reserved units for a replacement receipt: "+replacementPoGrnText.slice(0,250));
  const poReleaseState=await pool.query("SELECT status FROM pharmacy_goods_receipts WHERE id=$1",[rejectedPoGrn.id]);
  check(poReleaseState.rows[0]?.status==="REJECTED","F-188 rejected PO-backed GRN is terminal and no longer reserves PO-line quantity");

  const returnPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-RETURN-"+Date.now(),supplierId,termsConditions:"PO return workflow fixture",lines:[{medicineId,quantity:3,ptr:12,pts:10,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:5}]});
  const returnPoText=await returnPoResponse.text();assert.equal(returnPoResponse.status(),200,"PO return workflow fixture created: "+returnPoText.slice(0,250));
  const returnPo=JSON.parse(returnPoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/submit",{})).status(),200,"PO return workflow fixture submitted");
  const missingReturnReason=await post("/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/approve",{decision:"RETURN"});
  check(missingReturnReason.status()===400,"F-171 PO return without a correction reason is blocked");
  const returnedPoResponse=await post("/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/approve",{decision:"RETURN",reason:"Correct supplier pricing and delivery date"});
  const returnedPoText=await returnedPoResponse.text();assert.equal(returnedPoResponse.status(),200,"pending PO can be returned for correction: "+returnedPoText.slice(0,250));
  check(JSON.parse(returnedPoText).status==="RETURNED","F-171 PO return is stored as a distinct RETURNED lifecycle state");
  const returnedEdit=await put("/api/v1/pharmacy/procurement/orders/"+returnPo.id,{expectedDeliveryDate:"2027-02-10",termsConditions:"Corrected supplier pricing and delivery",reason:"Supplier sent corrected quotation",lines:[{medicineId,quantity:3,ptr:11.5,pts:10,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:5}]});
  const returnedEditText=await returnedEdit.text();assert.equal(returnedEdit.status(),200,"returned PO can be amended transactionally: "+returnedEditText.slice(0,250));
  check(JSON.parse(returnedEditText).status==="RETURNED"&&Number(JSON.parse(returnedEditText).lines[0].ptr)===11.5,"returned PO amendment persists corrected commercial terms without prematurely resubmitting");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/submit",{})).status(),200,"corrected returned PO can be resubmitted");
  const returnedApproval=await post("/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/approve",{decision:"APPROVE"});
  assert.equal(returnedApproval.status(),200,"resubmitted returned PO can be approved");
  const returnedHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+returnPo.id+"/history")).json();
  check(returnedHistory.some(e=>e.action==="RETURNED"&&e.reason==="Correct supplier pricing and delivery date")&&returnedHistory.some(e=>e.action==="AMENDED"&&e.reason==="Supplier sent corrected quotation")&&returnedHistory.some(e=>e.action==="APPROVED"),"F-181/F-185/F-186 PO return, amendment and final approval are retained in actor-attributed audit history");
  check(returnedHistory.some(e=>e.action==="RETURNED"&&auditState(e.before_state)?.status==="PENDING_APPROVAL"&&auditState(e.after_state)?.status==="RETURNED")&&returnedHistory.some(e=>e.action==="APPROVED"&&auditState(e.before_state)?.status==="PENDING_APPROVAL"&&auditState(e.after_state)?.status==="APPROVED"),"F-181/F-186 return and final approval retain before/after status snapshots");


 const hr=await page.request.get(base+"/api/v1/pharmacy/procurement/requisitions/"+id+"/history"),hb=await hr.text();assert.equal(hr.status(),200,"history endpoint succeeds");const events=JSON.parse(hb);
 check(["CREATED","SUBMITTED","RETURNED","AMENDED","SUBMITTED","APPROVED"].every(a=>events.some(e=>e.action===a)),"F-166 complete decision and revision history persists");
 check(events.every(e=>!!e.actor_name&&!!e.created_at&&!!e.action),"F-166 history resolves actor, action and persisted timestamp for every event");
 check(events.find(e=>e.action==="RETURNED")?.reason==="Correct requested quantity","F-166 history exposes the actual decision reason");
 check(!!events.find(e=>e.action==="AMENDED")?.before_state&&!!events.find(e=>e.action==="AMENDED")?.after_state,"F-166 amendment history retains before and after revision payloads");
 const amendedEvent=events.find(e=>e.action==="AMENDED");
 const auditAfter=typeof amendedEvent.after_state?.value==="string"?JSON.parse(amendedEvent.after_state.value):amendedEvent.after_state;
 const auditBefore=typeof amendedEvent.before_state?.value==="string"?JSON.parse(amendedEvent.before_state.value):amendedEvent.before_state;
 check(amendedEvent.reason==="Corrected"&&auditAfter?.lines?.length===2&&+auditAfter.lines[0].requested_quantity===9&&auditBefore?.lines?.length===2,
   "F-166 amendment audit stores the actual amendment reason and complete post-amendment line snapshot");
 const auditId=Number(events[0].id);
 let updateBlocked=false,deleteBlocked=false;
 try{await pool.query("UPDATE pharmacy_procurement_audit SET reason='tampered' WHERE id=$1",[auditId]);}
 catch(error){updateBlocked=error.code==="55000";}
 try{await pool.query("DELETE FROM pharmacy_procurement_audit WHERE id=$1",[auditId]);}
 catch(error){deleteBlocked=error.code==="55000";}
 check(updateBlocked&&deleteBlocked,"F-166 database trigger rejects UPDATE and DELETE against procurement audit history");
 const auditCount=await pool.query("SELECT COUNT(*)::int AS count FROM pharmacy_procurement_audit WHERE entity_type='REQUISITION' AND entity_id=$1",[id]);
 check(auditCount.rows[0].count===6,"F-166 append-only audit retains every requisition lifecycle event");
 const rejectDraft=await post("/api/v1/pharmacy/procurement/requisitions",{lines:[{medicineId,requestedQuantity:1}]});assert.equal(rejectDraft.status(),200);const rejectId=Number((await rejectDraft.json()).id);
 assert.equal((await post("/api/v1/pharmacy/procurement/requisitions/"+rejectId+"/submit",{})).status(),200);
 check((await post("/api/v1/pharmacy/procurement/requisitions/"+rejectId+"/approve",{decision:"REJECT"})).status()===400,"reject without mandatory reason is blocked");
 const rej=await post("/api/v1/pharmacy/procurement/requisitions/"+rejectId+"/approve",{decision:"REJECT",reason:"Demand not justified"});
 check(rej.status()===200&&(await rej.json()).status==="REJECTED","reject with reason is recorded");
 const inv=await pool.query("SELECT (SELECT COUNT(*) FROM pharmacy_stock_batches) a,(SELECT COUNT(*) FROM pharmacy_sales) b");
 check(+inv.rows[0].a===inventoryBaseline.rows[0].stock_count&&+inv.rows[0].b===inventoryBaseline.rows[0].sales_count,"requisition lifecycle creates no additional stock or sales records");
 await page.goto(base+"/",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>typeof window.DLMApplicationRouter?.navigate==="function"&&window.EFFECTIVE_ACCESS?.username==="pr472admin"&&window.__DLMRouterReady===true,{timeout:30000});
 const accessDiagnostic=await page.evaluate(()=>({superAdmin:window.EFFECTIVE_ACCESS?.superAdmin,procurementLevel:window.EFFECTIVE_ACCESS?.pages?.PURCHASE_INVOICES?.accessLevel,moduleLoaded:typeof window.DLMProcurement?.openLanding}));
 assert.equal(accessDiagnostic.superAdmin,true,"first-run administrator must retain Platform Super Admin authority: "+JSON.stringify(accessDiagnostic));
 assert.equal(accessDiagnostic.moduleLoaded,"function","existing Procurement module must be loaded: "+JSON.stringify(accessDiagnostic));
 const pageErrors=[];const consoleErrors=[];
 page.on("pageerror",e=>pageErrors.push(e.message));
 page.on("console",m=>{if(m.type()==="error")consoleErrors.push(m.text())});
 await page.evaluate(async()=>await window.DLMApplicationRouter.navigate("procurement"));
 try {
  await page.getByRole("heading",{name:"Procurement Lifecycle"}).waitFor({timeout:10000});
 } catch(error) {
  const diagnostic=await page.evaluate(()=>({appText:document.querySelector("#app")?.innerText||"",appHtml:document.querySelector("#app")?.innerHTML?.slice(0,10000)||"",pageAccess:document.querySelector("#app")?.dataset.pageAccess,procurementModule:typeof window.DLMProcurement?.openLanding}));
  console.error("PR472 PROCUREMENT UI DIAGNOSTIC:",JSON.stringify({...diagnostic,pageErrors,consoleErrors},null,2));
  throw error;
 }
 assert.equal(await page.locator("#app").getAttribute("data-page-access"),"OPERATE","Procurement route opens with normal router authorization");
 await page.getByRole("button",{name:"Requisitions"}).click();
 await page.getByRole("heading",{name:"Purchase Requisitions"}).waitFor({timeout:15000});await page.getByRole("button",{name:"New Requisition"}).click();
 await page.getByRole("heading",{name:"New Purchase Requisition"}).waitFor({timeout:15000});
 check(await page.locator(".proc-req-lines .proc-req-line").count()===1&&await page.locator("#addReqLine").count()===1,"requisition editor starts with one line and add-line control");
 await page.locator(".proc-req-line input[data-medicine-search]").first().fill("Requisition Medicine One");await page.locator(".proc-req-line select[name=medicineId]").first().selectOption(String(medicineId));await page.locator(".proc-req-line input[name=requestedQuantity]").first().fill("6");
 await page.getByRole("button",{name:"Add medicine"}).click();await page.locator(".proc-req-line select[name=medicineId]").nth(1).selectOption(String(medicine2));await page.locator(".proc-req-line input[name=requestedQuantity]").nth(1).fill("3");
 await page.locator(".proc-req-line input[data-system-demand]").first().waitFor();check(await page.locator(".proc-req-line input[data-stock]").count()===2&&await page.locator(".proc-req-line input[data-minimum]").count()===2&&await page.locator(".proc-req-line input[data-system-demand]").count()===2&&await page.locator(".proc-req-line input[data-reorder]").count()===2,"UI renders stock, minimum, system demand and reorder as separate read-only fields");
  check(await page.locator(".proc-req-header-grid input").count()===7
    && await page.locator("input[name=requisitionNumber]").isDisabled()===false
    && await page.locator("input[name=requisitionNumber]").isEditable()===false,
    "UI displays all six requisition header fields with a read-only generated number");
  check(await page.locator("input[name=businessDisplay]").inputValue()==="PR472 Requisition Preview"&&await page.locator("input[name=branchDisplay]").inputValue()==="Main Branch"&&await page.locator("input[name=requestedByDisplay]").inputValue()===username,"Business, Branch and Requested By headers show actual authenticated context values");
  const headerFields=await page.locator(".proc-req-header-grid label").allTextContents();
  check(["Requisition Number","Branch","Requested By","Request Date","Required By Date","Justification / Notes"].every(x=>headerFields.some(v=>v.includes(x))),
    "requisition header contains number, branch, requester, request date, required date and justification");
  const medicineFieldNames=await page.locator(".proc-req-line").first().locator(".proc-req-line-grid label").allTextContents();
  check(["Search medicine","Medicine","Preferred supplier (optional)","Requested quantity","Demand adjustment","Forecast demand (optional)","Current Available Stock","Minimum Stock Level","System Expected Demand","Reorder Quantity","Line notes"].every(x=>medicineFieldNames.some(v=>v.includes(x))),
    "all eleven required medicine-line fields are present");
  const rowGeometry=await page.locator(".proc-req-line-grid").first().evaluate(el=>({height:el.getBoundingClientRect().height,children:[...el.children].map(x=>({top:x.getBoundingClientRect().top,height:x.getBoundingClientRect().height}))}));
  check(rowGeometry.children.length===11&&rowGeometry.children.every(x=>Math.abs(x.top-rowGeometry.children[0].top)<1),
    "all medicine fields render on one horizontal row without wrapping");
 check(await page.locator(".proc-req-line [data-remove-line]").count()===2&&await page.locator(".proc-req-line [data-remove-line]").first().isVisible(),"each medicine row exposes a visible remove control");
 // Exercise the browser form save path and reopen the persisted two-line requisition.
 await page.locator("input[name=requiredByDate]").fill("2027-01-28");
 const browserCreateResponse=page.waitForResponse(r=>r.url().includes("/api/v1/pharmacy/procurement/requisitions")&&r.request().method()==="POST");
 await page.getByRole("button",{name:"Save Draft"}).click();
 const browserCreated=await browserCreateResponse;
 const browserCreatedBody=await browserCreated.json();
 assert.equal(browserCreated.status(),200,"browser form saves a multi-line purchase requisition");
 check(browserCreatedBody.lines.length===2&&browserCreatedBody.lines.some(l=>Number(l.medicine_id)===medicineId)&&browserCreatedBody.lines.some(l=>Number(l.medicine_id)===medicine2),"browser save persists both selected medicines and requested quantities");
 await page.getByRole("heading",{name:"Purchase Requisitions"}).waitFor({timeout:15000});
 await page.locator('[data-proc-action="requisition-history"][data-id="'+browserCreatedBody.id+'"]').click();
 await page.getByRole("heading",{name:/Requisition Approval & Tracking/}).waitFor({timeout:10000});
 const browserReloaded=await page.getByRole("heading",{name:/Requisition Approval & Tracking/}).innerText();
 const browserDetail=await page.evaluate(async id=>{const response=await fetch("/api/v1/pharmacy/procurement/requisitions/"+id,{credentials:"same-origin"});return {status:response.status,body:await response.json()};},browserCreatedBody.id);
 const persistedLines=browserDetail.body?.lines||browserDetail.body?.requisition?.lines||[];
 const lineQty=line=>Number(line.requested_quantity??line.requestedQuantity??line.quantity);
 check(browserReloaded.includes(browserCreatedBody.requisition_number)&&browserDetail.status===200&&persistedLines.length===2&&persistedLines.some(l=>Number(l.medicine_id??l.medicineId)===medicineId&&lineQty(l)===6)&&persistedLines.some(l=>Number(l.medicine_id??l.medicineId)===medicine2&&lineQty(l)===3),"browser-opened requisition reloads saved header and persisted medicine quantities from detail API; detail="+JSON.stringify(browserDetail));
 await mkdir("artifacts",{recursive:true});await page.screenshot({path:"artifacts/pr472-requisition-f156-f166.png",fullPage:false});
 await page.locator("#procHistoryDone").click();
 await page.locator('[data-proc-action="requisition-history"][data-id="'+id+'"]').click();
 await page.getByRole("heading",{name:/Requisition Approval & Tracking/}).waitFor({timeout:10000});
 const trackingText=await page.locator(".proc-tracking-content").innerText();
 check(["Approval Status","Approver","Approval / Rejection / Return Decision","Decision Reason","Submission Timestamp","Approval Timestamp","Revision Number","Created Timestamp","Updated Timestamp","Complete requisition history"].every(label=>trackingText.includes(label))&&!(await page.locator(".proc-tracking-grid label").filter({hasText:"Submission Timestamp"}).innerText()).trim().endsWith("—"),
   "approval and tracking preview displays all nine required tracking fields and complete history");
 await page.screenshot({path:"artifacts/pr472-requisition-approval-tracking.png",fullPage:false});
 const registerResponses=[];page.on("response",r=>{if(r.url().includes("/ProcurementRegister/")||r.url().includes("/api/v1/pharmacy/procurement/"))registerResponses.push({status:r.status(),url:r.url()})});
 await page.evaluate(async()=>await window.DLMApplicationRouter.navigate("procurementRegister"));
 try{await page.getByRole("heading",{name:"Procurement Register",level:1}).waitFor({timeout:15000});}
 catch(error){const diagnostic=await page.evaluate(()=>({appText:document.querySelector("#app")?.innerText||"",appHtml:document.querySelector("#app")?.innerHTML?.slice(0,12000)||"",registerModule:typeof window.DLMProcurementRegister?.openLanding,scriptPresent:[...document.scripts].some(s=>s.src.includes("/ProcurementRegister/ProcurementRegister.js")),scriptState:performance.getEntriesByType("resource").filter(x=>x.name.includes("/ProcurementRegister/")).map(x=>x.name)}));console.error("PR472 REGISTER FAILURE DIAGNOSTIC:",JSON.stringify({...diagnostic,registerResponses,pageErrors,consoleErrors},null,2));throw error;}
 await page.getByRole("heading",{name:"Procurement Records"}).waitFor({timeout:10000});
 const registerHeaders=await page.locator(".procurement-table thead th").allTextContents();
 check(["Procurement ID","Requisition","Purchase Order","Invoice","GRN","History"].every(h=>registerHeaders.some(actual=>actual.replace(/[↑↓↕]/g,"").trim().startsWith(h))),"Procurement Register renders all six required columns");
 check(await page.locator("#prRows tr").count()>=1,"Procurement Register displays branch-scoped requisition record");
 const blankRows=await page.locator("#prRows tr.procurement-empty-row").evaluateAll(rows=>rows.map(row=>{const cell=row.querySelector("td");const style=getComputedStyle(cell);return {height:row.getBoundingClientRect().height,borderTop:style.borderTopWidth,borderBottom:style.borderBottomWidth,shadow:style.boxShadow}}));
 const renderedRegisterRows=await page.locator("#prRows tr").count();
 check(blankRows.length>0||renderedRegisterRows>=10,"Procurement Register pads a partial page with blank rows and fills a full page with records");
 check(blankRows.every(row=>row.borderTop==="0px"&&row.borderBottom==="0px"&&row.shadow==="none"),"Blank pagination rows render without separators");
 const pageRows=await page.locator("#prRows tr").evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().height));
 check(pageRows.every(height=>Math.abs(height-pageRows[0])<1),"All populated and blank pagination rows have equal height");

 await page.screenshot({path:"artifacts/pr472-procurement-register.png",fullPage:false});
  const badInvoiceDate=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-BAD-DATE-"+Date.now(),invoiceDate:"2026-02-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,purchaseRate:10,mrp:15,gstRate:0}]});
  check(badInvoiceDate.status()===400,"F-207 malformed calendar invoice date returns a controlled validation error");
  const badSupplierGstin=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-BAD-GSTIN-"+Date.now(),invoiceDate:"2026-12-30",supplierGstin:"29INVALID",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,purchaseRate:10,mrp:15,gstRate:0}]});
  check(badSupplierGstin.status()===400,"F-208 malformed supplier GSTIN is rejected before invoice persistence");
  const invoiceDocCsrf=await csrf();
  const invoiceDocUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"SUPPLIER_DOCUMENT",file:{name:"invoice-source.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\\nPR472 invoice attachment fixture\\n%%EOF")}},headers:{[invoiceDocCsrf.headerName]:invoiceDocCsrf.token}});
  assert.equal(invoiceDocUpload.status(),200,"F-210 supplier invoice PDF upload is accepted and stored");
  const invoiceDocument=await invoiceDocUpload.json();
  const invoiceNumber="M5-INV-"+Date.now();
  const overValueSchemeInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber+"-OVER-SCHEME",invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:0,lines:[{medicineId,quantity:1,purchaseRate:1,discountPct:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:0}]});
  check(overValueSchemeInvoice.status()===400&&(await overValueSchemeInvoice.text()).includes("Scheme amount cannot exceed"),"invoice intake rejects a fixed supplier scheme amount greater than the discounted medicine line value");
  const invoiceSchemeCode="PR472-INVOICE-SCHEME-"+Date.now();
  const invoiceScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:invoiceSchemeCode,schemeName:"Invoice line fixed discount acceptance",schemeType:"FIXED_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:3,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
  assert.equal(invoiceScheme.status(),200,"invoice-specific fixed scheme is registered for the invoice medicine");
  const invoiceMismatch=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:invoiceNumber+"-BAD",invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:99.99,freightAmount:25,otherLandedCost:10,lines:[{medicineId:estimateMedicineId,batchNumber:"GRN-MULTI-BATCH-1",expiryDate:"2028-12-31",quantity:5,freeQuantity:0,purchaseRate:13,mrp:30,discountPct:0,schemeCode:invoiceSchemeCode,schemeAmount:3,gstRate:5,hsnCode:"300490"}]});check(invoiceMismatch.status()===400,"F-221 supplier-declared invoice total mismatch is rejected before draft creation");
   const invoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:invoiceNumber,invoiceDate:"2026-12-30",supplierGstin:"29ABCDE1234F1Z5",invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,freightAmount:25,otherLandedCost:10,supplierDeclaredGrandTotal:100.10,invoiceAttachmentId:Number(invoiceDocument.attachmentId),lines:[{medicineId:estimateMedicineId,batchNumber:"GRN-MULTI-BATCH-1",expiryDate:"2028-12-31",quantity:5,freeQuantity:0,purchaseRate:13,mrp:30,discountPct:0,schemeCode:invoiceSchemeCode,schemeAmount:3,gstRate:5,hsnCode:"300490"}]});
  const invoiceText=await invoiceResponse.text();assert.equal(invoiceResponse.status(),200,"supplier invoice draft saves: "+invoiceText.slice(0,300));const invoice=JSON.parse(invoiceText),invoiceId=Number(invoice.id);
  check(invoice.intake_status==="DRAFT"&&invoice.lines.length===1&&invoice.lines[0].hsn_code==="300490","invoice captures supplier details, HSN, medicine quantity, discount, scheme and GST line data");
  check(invoice.supplier_drug_license_snapshot==="DL-PR472-001"&&invoice.supplier_licence_type_snapshot==="WHOLESALE"&&String(invoice.supplier_licence_valid_to_snapshot).startsWith("2028-12-31"),"F-209 invoice persists supplier drug-licence number, type and validity snapshot");
  check(String(invoice.invoice_file_path)===String(invoiceDocument.attachmentId),"F-210 invoice persists the exact uploaded supplier document reference");
  const linkedInvoiceDocument=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+invoiceDocument.attachmentId);
  check(linkedInvoiceDocument.status()===200,"F-210 linked invoice attachment is downloadable within its branch");
  check(Number(invoice.grand_total)===100.10&&Number(invoice.supplier_declared_grand_total)===100.10&&Number(invoice.freight_amount)===25&&Number(invoice.other_landed_cost)===10,"calculated payable reconciles to persisted supplier-declared total including fixed scheme, tax and landed costs");
  const duplicateInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber,invoiceDate:"2026-12-30",lines:[{medicineId,quantity:1,purchaseRate:1}]});
  check(duplicateInvoice.status()===409,"duplicate supplier invoice number is rejected within the active branch");
  const caseDuplicateInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber.toLowerCase(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:1,lines:[{medicineId,quantity:1,purchaseRate:1}]});
  check(caseDuplicateInvoice.status()===409,"F-207 case-insensitive duplicate invoice number returns conflict, not a database error");
  const reviewed=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/review",{ocrPayload:{reviewedManually:true,source:"M5 runtime acceptance"}});
  assert.equal(reviewed.status(),200,"invoice review saves");check((await reviewed.json()).intake_status==="REVIEW","invoice moves to review state with review metadata");
   const stockBeforeInvoice=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,medicineId]);
   const prematureInvoicePost=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/post",{});
   check(prematureInvoicePost.status()===400,"invoice posting is blocked until a posted GRN is linked and all line quantities are matched");


  const uiReturnPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-UI-RETURN-"+Date.now(),supplierId,termsConditions:"Browser return lifecycle",lines:[{medicineId,quantity:2,ptr:10,pts:9,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:5}]});
  const uiReturnPoText=await uiReturnPoResponse.text();assert.equal(uiReturnPoResponse.status(),200,"browser PO lifecycle fixture created: "+uiReturnPoText.slice(0,250));
  const uiReturnPo=JSON.parse(uiReturnPoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+uiReturnPo.id+"/submit",{})).status(),200,"browser PO lifecycle fixture submitted");
  await page.evaluate(async()=>await window.DLMApplicationRouter.navigate("procurement"));
  await page.getByRole("button",{name:"Purchase Orders"}).click();
  await page.getByRole("heading",{name:"Purchase Orders"}).waitFor({timeout:15000});
  const uiPoRow=page.locator('[data-proc-action="return-order"][data-id="'+uiReturnPo.id+'"]');
  check(await uiPoRow.count()===1,"Purchase Orders UI exposes Return for a pending PO");
  await uiPoRow.click();
  await page.getByRole("heading",{name:"Return Purchase Order for Correction"}).waitFor({timeout:10000});
  await page.locator("#procForm input[name=reason]").fill("Browser verified correction required");
  await page.getByRole("button",{name:"Confirm"}).click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).status==="RETURNED",uiReturnPo.id,{timeout:10000});
  const uiReturnedEdit=page.locator('[data-proc-action="amend-order"][data-id="'+uiReturnPo.id+'"]');
  await uiReturnedEdit.waitFor({state:"visible",timeout:10000});
  check(await uiReturnedEdit.count()===1,"Purchase Orders UI exposes Edit for a returned PO after the refreshed order list loads");
  await uiReturnedEdit.click();
  await page.getByRole("heading",{name:/Edit Draft Purchase Order/}).waitFor({timeout:10000});
  await page.locator("#procForm input[name=expectedDeliveryDate]").fill("2027-02-12");
  await page.locator("#procForm input[name=termsConditions]").fill("Browser corrected supplier terms");
  await page.locator("#procForm input[name=reason]").fill("Supplier corrected quote in browser");
  await page.locator("#editPoLines [name=ptr]").first().fill("9.5");
  await page.getByRole("button",{name:"Save Changes"}).click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).lines[0].ptr===9.5,uiReturnPo.id,{timeout:10000});
  await page.locator('[data-proc-action="submit-order"][data-id="'+uiReturnPo.id+'"]').click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).status==="PENDING_APPROVAL",uiReturnPo.id,{timeout:10000});
  await page.locator('[data-proc-action="approve-order"][data-id="'+uiReturnPo.id+'"]').click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).status==="APPROVED",uiReturnPo.id,{timeout:10000});
  const uiPoHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+uiReturnPo.id+"/history")).json();
  check(uiPoHistory.some(e=>e.action==="RETURNED"&&e.reason==="Browser verified correction required")&&uiPoHistory.some(e=>e.action==="AMENDED"&&e.reason==="Supplier corrected quote in browser")&&uiPoHistory.some(e=>e.action==="APPROVED"),"browser PO return, amendment, resubmission and approval persist in the audit history; actual history="+JSON.stringify(uiPoHistory));
  await page.getByRole("button",{name:"Goods Receipt"}).click();
  await page.getByRole("heading",{name:"Goods Receipt Notes"}).waitFor({timeout:15000});
  const grnHeaders=await page.locator(".proc-table-wrap thead th").allTextContents();
  check(grnHeaders.some(h=>h.trim()==="Actions"),"GRN register exposes inspection and approval actions");
  await page.getByRole("button",{name:"Receive Purchase Order"}).click();
  await page.getByRole("heading",{name:"Receive Purchase Order"}).waitFor({timeout:15000});
  check(await page.locator("#grnLines .proc-grn-line").count()===1&&await page.locator("#addGrnLine").count()===1,"GRN editor starts with one medicine line and Add another medicine control");
  check(await page.locator("[name=orderedQuantityDisplay]").count()===1&&await page.locator("[name=outstandingQuantityDisplay]").count()===1,"GRN line displays PO ordered and outstanding quantities separately");
  const poSelect=page.locator("#procForm select[name=orderId]");check(await poSelect.locator("option").count()>1,"GRN source selector lists approved purchase orders");await page.locator("#procForm input[name=sourceType][value=PO]").check();
  await page.locator("#procForm select[name=coldChainStatus]").selectOption("MAINTAINED");
  await poSelect.selectOption(String(reissuedPo.id));
  await page.waitForFunction(()=>Boolean(document.querySelector("#procForm select[name=supplierId]")?.value),"GRN supplier synchronizes from selected purchase order",{timeout:10000});
  check(Boolean(await page.locator("#procForm select[name=supplierId]").inputValue()),"selected purchase order populates its supplier before GRN submission");
  const firstOrderLine=page.locator("#grnLines .proc-grn-line").first().locator("[name=orderLineId]");await page.waitForFunction(()=>{const s=document.querySelector("#grnLines .proc-grn-line [name=orderLineId]");return !!s&&s.options.length>1;},{timeout:10000});await firstOrderLine.selectOption({index:1});
  await page.locator("#grnLines .proc-grn-line").first().locator("[name=receivedQuantity]").fill("7");
  check(await page.locator("#grnLines .proc-grn-line").first().locator("[name=shortQuantity]").inputValue()==="1.000","GRN short quantity recalculates from selected PO outstanding quantity after the amended PO quantity");

  await page.getByRole("button",{name:"Add another medicine"}).click();
  check(await page.locator("#grnLines .proc-grn-line").count()===2,"one GRN editor adds a second medicine line without creating another GRN");
  check(await page.locator("#grnLines .proc-grn-line").nth(1).locator("[name=orderLineId] option").count()===3,"new GRN medicine lines inherit the selected PO's available line options");
  const secondLine=page.locator("#grnLines .proc-grn-line").nth(1);
  await secondLine.locator("[name=orderLineId]").selectOption({index:2});
  await secondLine.locator("[name=receivedQuantity]").fill("4");
  await secondLine.locator("[name=batchNumber]").fill("GRN-MULTI-BATCH-2");
  await secondLine.locator("[name=manufacturingDate]").fill("2026-01-01");
  await secondLine.locator("[name=expiryDate]").fill("2028-12-31");
  await secondLine.locator("[name=mrp]").fill("35.50");
  await secondLine.locator("[name=barcode]").fill("GRN-BARCODE-2");
  await secondLine.locator("[name=damagedQuantity]").fill("1");
  check(await secondLine.locator("[name=acceptedQuantity]").inputValue()==="3.000"&&await secondLine.locator("[name=shortQuantity]").inputValue()==="1.000","second medicine independently calculates accepted and short quantities");
  const firstLine=page.locator("#grnLines .proc-grn-line").first();
  await firstLine.locator("[name=batchNumber]").fill("GRN-MULTI-BATCH-1");
  await firstLine.locator("[name=manufacturingDate]").fill("2026-01-01");
  await firstLine.locator("[name=expiryDate]").fill("2028-12-31");
  await firstLine.locator("[name=mrp]").fill("25.50");
  await firstLine.locator("[name=barcode]").fill("GRN-BARCODE-1");
  await firstLine.locator("[name=rejectedQuantity]").fill("1");
  await firstLine.locator("[name=damagedQuantity]").fill("1");
  check(await firstLine.locator("[name=acceptedQuantity]").inputValue()==="5.000","first medicine independently calculates accepted quantity after rejected and damaged units");
  const grnResponsePromise=page.waitForResponse(r=>r.url().includes("/api/v1/pharmacy/procurement/grns")&&r.request().method()==="POST");
  await page.getByRole("button",{name:"Save for Inspection"}).click();
  const grnResponse=await grnResponsePromise,grnText=await grnResponse.text();
  assert.equal(grnResponse.status(),200,"multi-line GRN saves: "+grnText.slice(0,300));
  const grn=JSON.parse(grnText),grnId=Number(grn.id);
  check(grn.lines.length===2&&grn.status==="PENDING_INSPECTION","one GRN persists both medicine lines under one header");
  check(grn.cold_chain_status==="MAINTAINED","F-201 persists the explicitly recorded maintained cold-chain condition on the GRN header");
  check(+grn.lines[0].received_quantity===7&&+grn.lines[0].short_quantity===1&&+grn.lines[1].received_quantity===4&&+grn.lines[1].short_quantity===1,"each GRN line preserves its own received and short quantities");
  await page.screenshot({path:"artifacts/pr472-multiline-grn-pending-inspection.png",fullPage:false});
  for(const [index,line] of grn.lines.entries()){
    const received=Number(line.received_quantity),damaged=index===0?1:1,rejected=index===0?1:0,accepted=received-damaged-rejected;
    const inspected=await put("/api/v1/pharmacy/procurement/grns/"+grnId+"/lines/"+line.id+"/inspection",{
      barcode:index===0?"GRN-BARCODE-1":"GRN-BARCODE-2",
      batchNumber:index===0?"GRN-MULTI-BATCH-1":"GRN-MULTI-BATCH-2",
      manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:index===0?25.5:35.5,
      acceptedQuantity:accepted,rejectedQuantity:rejected,damagedQuantity:damaged,wrongMedicine:false,
      notes:"Independent line inspection acceptance"
    });
    const inspectedText=await inspected.text();assert.equal(inspected.status(),200,"GRN line "+(index+1)+" inspection saves: "+inspectedText.slice(0,300));
    const inspectedGrn=JSON.parse(inspectedText),saved=inspectedGrn.lines.find(x=>Number(x.id)===Number(line.id));
    check(saved.inspection_status==="ACCEPTED"&&+saved.accepted_quantity===accepted&&+saved.rejected_quantity===rejected&&+saved.damaged_quantity===damaged,"GRN line "+(index+1)+" inspection quantities reconcile exactly");
  }
  const correctedFirstInspection=await put("/api/v1/pharmacy/procurement/grns/"+grnId+"/lines/"+grn.lines[0].id+"/inspection",{barcode:"GRN-BARCODE-1",batchNumber:"GRN-MULTI-BATCH-1",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25.5,acceptedQuantity:5,rejectedQuantity:2,damagedQuantity:0,wrongMedicine:false,notes:"Corrected inspection after recount"});
  const correctedFirstBody=await correctedFirstInspection.text();assert.equal(correctedFirstInspection.status(),200,"F-204 pending inspection can be corrected before posting: "+correctedFirstBody.slice(0,300));
  const correctedFirstGrn=JSON.parse(correctedFirstBody),correctedFirstLine=correctedFirstGrn.lines.find(x=>Number(x.id)===Number(grn.lines[0].id));
  check(Number(correctedFirstLine.accepted_quantity)===5&&Number(correctedFirstLine.rejected_quantity)===2&&Number(correctedFirstLine.damaged_quantity)===0&&correctedFirstLine.notes==="Corrected inspection after recount","F-204 correction persists the latest exact reconciliation before posting");
  const inspectionAudit=await pool.query("SELECT before_state,after_state,actor_id FROM pharmacy_procurement_audit WHERE entity_type='GRN' AND entity_id=$1 AND action='LINE_INSPECTED' ORDER BY id",[grnId]);
  check(inspectionAudit.rowCount===3&&Number(inspectionAudit.rows[2].before_state.rejected_quantity)===1&&Number(inspectionAudit.rows[2].before_state.damaged_quantity)===1&&Number(inspectionAudit.rows[2].after_state.rejectedQuantity)===2&&Number(inspectionAudit.rows[2].after_state.damagedQuantity)===0&&inspectionAudit.rows[2].actor_id!==null,"F-204 repeated inspection preserves prior values, corrected values and acting user in append-only audit history");
  const uiPhotoToken=await csrf(),uiPhotoUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"INSPECTION_PHOTO",file:{name:"ui-inspection.png",mimeType:"image/png",buffer:pngBytes}},headers:{[uiPhotoToken.headerName]:uiPhotoToken.token}});
  assert.equal(uiPhotoUpload.status(),200,"F-204 UI photo-preservation fixture uploads");
  const uiPhotoMeta=await uiPhotoUpload.json();
  const attachUiPhoto=await put("/api/v1/pharmacy/procurement/grns/"+grnId+"/lines/"+grn.lines[0].id+"/inspection",{barcode:"GRN-BARCODE-1",batchNumber:"GRN-MULTI-BATCH-1",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25.5,acceptedQuantity:5,rejectedQuantity:2,damagedQuantity:0,wrongMedicine:false,photoPaths:[uiPhotoMeta.attachmentId],notes:"Photo retained through UI save"});
  assert.equal(attachUiPhoto.status(),200,"F-204 existing inspection photo is attached before UI correction");
  await page.locator('button[data-proc-action="inspect-grn"][data-id="'+grnId+'"]').click();
  const uiInspectionLine=page.locator('.proc-inspection-line[data-line-id="'+grn.lines[0].id+'"]');
  const uiSaveResponse=page.waitForResponse(response=>response.url().includes("/api/v1/pharmacy/procurement/grns/"+grnId+"/lines/"+grn.lines[0].id+"/inspection")&&response.request().method()==="PUT");
  await uiInspectionLine.locator("[data-save-inspection]").click();
  const uiSavedResponse=await uiSaveResponse;
  assert.equal(uiSavedResponse.status(),200,"F-204 inspection form saves without uploading a replacement photo");
  const uiSavedGrnResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+grnId),uiSavedGrn=await uiSavedGrnResponse.json();
  check(uiSavedResponse.ok()&&uiSavedGrn.lines.find(x=>Number(x.id)===Number(grn.lines[0].id)).photo_paths.map(String).includes(String(uiPhotoMeta.attachmentId)),"F-204 UI correction preserves previously attached inspection photo when no new file is selected");
  await page.locator("#procInspectDone").click();
  const selfApproveGrn=await post("/api/v1/pharmacy/procurement/grns/"+grnId+"/approve-and-post",{approve:true});
  check(selfApproveGrn.status()===409,"GRN receiver cannot approve and post their own receipt");
  const approveGrn=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+grnId+"/approve-and-post",{approve:true});
  const approveText=await approveGrn.text();assert.equal(approveGrn.status(),200,"inspected multi-line GRN approves and posts: "+approveText.slice(0,300));
  check(JSON.parse(approveText).status==="POSTED","single multi-line GRN is approved and posted");
  const stockCheck=await pool.query(`
    SELECT l.id,l.medicine_id,l.accepted_quantity,l.rejected_quantity,l.damaged_quantity,
      COALESCE((SELECT SUM(sl.quantity_in) FROM pharmacy_stock_ledger sl WHERE sl.reference_type='GRN' AND sl.reference_id=$1 AND sl.medicine_id=l.medicine_id),0) AS posted_quantity,
      COALESCE((SELECT SUM(b.quantity_on_hand) FROM pharmacy_stock_batches b WHERE b.business_id=$2 AND b.branch_id=$3 AND b.medicine_id=l.medicine_id AND b.batch_number=l.batch_number),0) AS batch_quantity
    FROM pharmacy_goods_receipt_lines l WHERE l.grn_id=$1 ORDER BY l.id`,[grnId,sd.businessId,sd.branchId]);
  check(stockCheck.rowCount===2&&stockCheck.rows.every(x=>Number(x.posted_quantity)===Number(x.accepted_quantity)&&Number(x.batch_quantity)===Number(x.accepted_quantity)),"only accepted quantities from both inspected lines enter stock ledger and batch balances; rejected and damaged units are excluded");
  const poLines=await pool.query("SELECT id,ordered_quantity,received_quantity,rejected_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE order_id=$1 ORDER BY id",[reissuedPo.id]);
  check(poLines.rowCount===2&&poLines.rows.every(x=>Number(x.outstanding_quantity)===1),"PO outstanding quantities are independently reduced by each line's received/rejected/damaged reconciliation");
  const grnHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+grnId+"/history")).json();
  check(grnHistory.some(x=>x.action==="CREATED")&&grnHistory.filter(x=>x.action==="LINE_INSPECTED").length===5&&grnHistory.some(x=>x.action==="POSTED"),"GRN audit history records creation, both initial line inspections, the corrected inspection, photo attachment, UI save and posting");
  const postedAuditEvent=grnHistory.find(event=>event.action==="POSTED");
  check(parseGrnAuditState(postedAuditEvent?.before_state)?.status==="PENDING_INSPECTION"&&parseGrnAuditState(postedAuditEvent?.after_state)?.status==="POSTED"&&postedAuditEvent.actor_name,"F-205 posting history records the actual pending-to-posted state transition and approving actor");
  const excessGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:reissuedPo.id,supplierId,lines:[{orderLineId:poLines.rows[0].id,receivedQuantity:2,shortQuantity:0,excessQuantity:1,batchNumber:"GRN-EXCESS-BATCH",expiryDate:"2028-12-31",mrp:25.5}]});
  const excessGrn=await excessGrnResponse.json();assert.equal(excessGrnResponse.status(),200,"F-198 excess quantity can be recorded against an order line when it exactly reconciles above outstanding quantity");
  check(Number(excessGrn.lines[0].excess_quantity)===1,"GRN persists the exact excess quantity independently from the ordered balance");
  const excessLine=excessGrn.lines[0];
  const excessInspection=await put("/api/v1/pharmacy/procurement/grns/"+excessGrn.id+"/lines/"+excessLine.id+"/inspection",{barcode:"EXCESS-BARCODE",batchNumber:"GRN-EXCESS-BATCH",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25.5,acceptedQuantity:2,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Excess quantity inspection"});
  assert.equal(excessInspection.status(),200,"excess GRN line can be inspected before approval");
  const excessWithoutReason=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+excessGrn.id+"/approve-and-post",{approve:true});
  check(excessWithoutReason.status()===400,"F-198 excess receipt cannot post without a separate authorization reason");
  const excessApproved=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+excessGrn.id+"/approve-and-post",{approve:true,excessApprovalReason:"Supplier delivered an additional unit; accepted after authorized inspection"});
  assert.equal(excessApproved.status(),200,"authorized excess GRN quantity is approved and posted");
  const excessLedger=await pool.query("SELECT quantity_in FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1",[excessGrn.id]);
  check(excessLedger.rowCount===1&&Number(excessLedger.rows[0].quantity_in)===2,"approved excess quantity enters stock exactly once after explicit authorization");
  const excessHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/grns/"+excessGrn.id+"/history")).json();
  check(excessHistory.some(x=>x.action==="POSTED"&&x.reason==="Supplier delivered an additional unit; accepted after authorized inspection"),"GRN audit trail retains the excess approval reason");


   await page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));
   const invoiceLinkRow=page.locator("#procContent tr").filter({has:page.getByText(invoiceNumber,{exact:true})});
   await invoiceLinkRow.getByRole("button",{name:"Link GRN"}).click();
   await page.getByRole("heading",{name:/Link Posted GRN to Supplier Invoice/}).waitFor({timeout:10000});
   await page.locator('#procContent select[name="grnId"]').selectOption(String(grnId));
   await page.getByRole("button",{name:"Link GRN",exact:true}).click();
   const allocationTable=page.locator("#procContent .proc-table-wrap").nth(1);
   await allocationTable.getByText("GRN-MULTI-BATCH-1",{exact:true}).waitFor({timeout:10000});
   const uiGrnAllocation=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(allocated_quantity),0) AS qty FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=$1",[invoiceId]);
   check(uiGrnAllocation.rows[0].n===1&&Number(uiGrnAllocation.rows[0].qty)===5,"Supplier Invoice UI links the posted GRN and persists the accepted five-unit allocation; DB rows="+JSON.stringify(uiGrnAllocation.rows));
   check((await page.locator("#procContent").innerText()).includes("Remaining Qty"),"Supplier Invoice GRN matching UI displays invoice-line remaining quantities and existing allocation details");
   const invoicePosted=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/post",{});
   const invoicePostedText=await invoicePosted.text();assert.equal(invoicePosted.status(),200,"fully reconciled supplier invoice posts without posting stock: "+invoicePostedText.slice(0,300));
   check(JSON.parse(invoicePostedText).intake_status==="POSTED","supplier invoice posts only after accepted GRN matching and does not post stock again");
   const postedCancel=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/cancel",{reason:"Attempted cancellation after posting"});
   check(postedCancel.status()===409&&(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId)).json()).intake_status==="POSTED","F-230 posted invoice cancellation is rejected until stock and finance reversal workflow is available; posted payable remains unchanged");
  const landedCostResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/landed-cost");
  assert.equal(landedCostResponse.status(),200,"posted invoice exposes persisted landed-cost allocation");
  const landedCost=await landedCostResponse.json();
  check(landedCost.allocations.length===1&&Number(landedCost.allocations[0].accepted_quantity)===5,"F-240 landed-cost allocation uses five accepted units, including accepted quantity basis");
  check(Number(landedCost.allocations[0].freight_allocated)===25&&Number(landedCost.allocations[0].other_cost_allocated)===10&&Number(landedCost.allocations[0].total_landed_cost)===35,"F-240 allocates all freight and other landed charges exactly once");
  check(Math.abs(Number(landedCost.allocations[0].effective_cost_per_unit)-19.4)<0.000001,"F-242 effective pre-GST unit cost includes net line value and allocated landed charges across accepted units");
  const analyticsResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/analytics/medicine/"+estimateMedicineId);
  assert.equal(analyticsResponse.status(),200,"medicine procurement analytics endpoint is available");
  const analytics=await analyticsResponse.json();
  check(analytics.purchasePriceHistory.length>=1&&analytics.supplierPriceComparison.length>=1,"F-239/F-243 purchase price history and supplier-wise comparison are returned");
  check(Number(analytics.supplierPriceComparison[0].effective_cost_per_unit)>0&&Number(analytics.supplierPriceComparison[0].purchase_margin_per_unit)>0,"F-241 purchase margin is calculated from MRP and effective landed unit cost");
  check(Math.abs(Number(analytics.schemeProfitability.grossMarginAfterScheme)-53)<0.000001,"F-244 scheme profitability reports gross margin after supplier discounts and landed costs");
  check(Math.abs(Number(analytics.schemeBenefitTotal)-3)<0.000001&&analytics.purchasePriceHistory[0].promotion_source==="MANUFACTURER","F-244 attributes fixed and percentage supplier scheme benefits to the manufacturer promotion");


  const stockAfterInvoice=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,medicineId]);
  check(Number(stockAfterInvoice.rows[0].qty)===Number(stockBeforeInvoice.rows[0].qty),"invoice posting does not create or change inventory stock");
  const invoiceLedger=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE' AND reference_id=$1",[invoiceId]);

  check(invoiceLedger.rows[0].n===1,"invoice posting creates exactly one supplier payable ledger entry");
  const paymentNumber="PAY-PR472-"+Date.now();
  const missingUpiReference=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-UPI-MISSING",supplierId,paymentMode:"UPI",amount:1,allocations:[]});
  check(missingUpiReference.status()===400&&(await missingUpiReference.text()).includes("transaction reference or UTR"),"F-253 UPI voucher requires a transaction reference or UTR");
  const missingChequeNumber=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-CHEQUE-MISSING",supplierId,paymentMode:"CHEQUE",amount:1,allocations:[]});
  check(missingChequeNumber.status()===400&&(await missingChequeNumber.text()).includes("cheque number"),"F-255 cheque voucher requires a cheque number");
  const unsupportedMode=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-INVALID",supplierId,paymentMode:"WALLET",amount:1,allocations:[]});
  check(unsupportedMode.status()===400&&(await unsupportedMode.text()).includes("Unsupported supplier payment mode"),"supplier payment API rejects unsupported payment modes");
  for(const mode of ["UPI","NEFT","RTGS","IMPS"]){
    const ref="PR472-"+mode+"-"+Date.now();
    const response=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-"+mode,supplierId,paymentMode:mode,amount:1,referenceNumber:ref,allocations:[]});
    const body=await response.json();
    assert.equal(response.status(),200,mode+" payment voucher accepts its transaction reference");
    check(body.payment_mode===mode&&body.reference_number===ref&&body.status==="PENDING_APPROVAL","F-253/F-254 "+mode+" payment persists its mode and reference pending approval");
    const rejected=await post("/api/v1/pharmacy/procurement/payments/"+body.id+"/approve-and-post",{approve:false,reason:"Unallocated payment-mode validation fixture"});
    assert.equal(rejected.status(),200,mode+" validation voucher can be rejected with a reason");
  }
  const paymentResponse=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber,supplierId,paymentDate:"2026-12-31",paymentMode:"CHEQUE",amount:60,referenceNumber:"PR472-CHQ-001",chequeNumber:"CHQ-PR472-001",notes:"Partial supplier settlement acceptance",allocations:[{invoiceId,amount:60}]});
  const paymentText=await paymentResponse.text();assert.equal(paymentResponse.status(),200,"partial supplier payment voucher is created: "+paymentText.slice(0,300));const payment=JSON.parse(paymentText),paymentId=Number(payment.id);
  check(payment.status==="PENDING_APPROVAL"&&payment.payment_mode==="CHEQUE"&&payment.cheque_number==="CHQ-PR472-001","F-245/F-246 payment voucher persists cheque mode and cheque reference pending approval");
  const selfApproval=await post("/api/v1/pharmacy/procurement/payments/"+paymentId+"/approve-and-post",{approve:true});
  check(selfApproval.status()===409&&(await selfApproval.text()).includes("creator cannot approve"),"F-257 maker-checker rejects payment voucher self-approval and keeps it pending");
  const paymentPosted=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+paymentId+"/approve-and-post",{approve:true});
  const paymentPostedText=await paymentPosted.text();assert.equal(paymentPosted.status(),200,"partial supplier payment is approved and posted: "+paymentPostedText.slice(0,300));
  check(JSON.parse(paymentPostedText).status==="POSTED","F-247/F-248 approved supplier payment posts to the supplier subledger");
  const outstandingAfterPayment=await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding");
  assert.equal(outstandingAfterPayment.status(),200,"supplier outstanding and ageing endpoint responds");
  const outstandingData=await outstandingAfterPayment.json();
  const invoiceAgeRows=await pool.query("SELECT id,(CURRENT_DATE-invoice_date)::integer AS age_days FROM pharmacy_purchase_invoices WHERE supplier_id=$1 AND business_id=$2 AND branch_id=$3 AND intake_status='POSTED'",[supplierId,sd.businessId,sd.branchId]);
  const apiAgeById=new Map((outstandingData.invoices||[]).map(x=>[Number(x.id),Number(x.age_days)]));
  check(invoiceAgeRows.rows.every(x=>apiAgeById.get(Number(x.id))===Number(x.age_days)),"F-260 invoice-ageing days match PostgreSQL calendar-day calculation for every posted supplier invoice");
  const expectedAgeing={current:0,days1to30:0,days31to60:0,days61to90:0,over90:0,totalOutstanding:0};
  for(const inv of outstandingData.invoices||[]){const amount=Number(inv.outstanding),age=Number(inv.age_days);expectedAgeing.totalOutstanding+=amount;const bucket=age<=0?"current":age<=30?"days1to30":age<=60?"days31to60":age<=90?"days61to90":"over90";expectedAgeing[bucket]+=amount;}
  check(Object.keys(expectedAgeing).every(k=>Math.abs(Number(outstandingData.ageing[k])-expectedAgeing[k])<0.001),"F-260 all five invoice-ageing buckets reconcile to each posted invoice outstanding balance");
  check(outstandingData.ageing&&["current","days1to30","days31to60","days61to90","over90","totalOutstanding"].every(k=>outstandingData.ageing[k]!==undefined),"F-260 supplier ageing returns all five ageing buckets and a total");
  const invalidSupplierOutstanding=await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+(supplierId+999999)+"/outstanding");
  check(invalidSupplierOutstanding.status()===400,"supplier outstanding lookup rejects a supplier outside the active business/branch");
  check(Math.abs(Number(outstandingData.branchOutstanding)-40.10)<0.001&&Math.abs(Number(outstandingData.ageing.totalOutstanding)-40.10)<0.001,"F-249/F-250 partial payment reduces branch invoice outstanding and ageing by the posted allocation");
  const excessPayment=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-EXCESS",supplierId,paymentMode:"BANK",amount:40.11,referenceNumber:"PR472-EXCESS-REF",allocations:[{invoiceId,amount:40.11}]});
  const excessPaymentText=await excessPayment.text();
  check(excessPayment.status()===400&&excessPaymentText.includes("outstanding balance"),"F-250 payment creation blocks an allocation exceeding the invoice's remaining outstanding balance");
  const paymentReversal=await post("/api/v1/pharmacy/procurement/payments/"+paymentId+"/reverse",{reason:"PR472 payment reversal acceptance"});
  const paymentReversalText=await paymentReversal.text();assert.equal(paymentReversal.status(),200,"posted supplier payment reverses with a mandatory reason: "+paymentReversalText.slice(0,300));
  check(JSON.parse(paymentReversalText).status==="REVERSED","F-251/F-252 supplier payment reversal is persisted");
  const outstandingAfterReversal=await(await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding")).json();
  check(Math.abs(Number(outstandingAfterReversal.branchOutstanding)-100.10)<0.001,"payment reversal restores invoice outstanding without deleting the original allocation history");
  const paymentLedger=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_supplier_ledger WHERE supplier_id=$1 AND reference_type IN ('PAYMENT_VOUCHER','PAYMENT_REVERSAL') AND reference_id=$2",[supplierId,paymentId]);

  const concurrentPaymentRequests=await Promise.all([
    post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-RACE-A",supplierId,paymentMode:"NEFT",amount:60,referenceNumber:"PR472-RACE-A",allocations:[{invoiceId,amount:60}]}),
    post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-RACE-B",supplierId,paymentMode:"NEFT",amount:50,referenceNumber:"PR472-RACE-B",allocations:[{invoiceId,amount:50}]})
  ]);
  const concurrentBodies=await Promise.all(concurrentPaymentRequests.map(async response=>({status:response.status(),body:await response.text()})));
  check(concurrentBodies.filter(x=>x.status===200).length===1&&concurrentBodies.filter(x=>x.status===400&&x.body.includes("outstanding balance")).length===1,"concurrent payment voucher creation serializes invoice allocations and prevents aggregate over-allocation");
  const acceptedRace=concurrentBodies.find(x=>x.status===200);
  if(acceptedRace){const raceVoucher=JSON.parse(acceptedRace.body);const raceReject=await post("/api/v1/pharmacy/procurement/payments/"+raceVoucher.id+"/approve-and-post",{approve:false,reason:"Concurrent allocation test cleanup"});assert.equal(raceReject.status(),200,"concurrent allocation fixture voucher is rejected after its race assertion");}  check(paymentLedger.rows[0].n===2,"payment and its reversal remain as two traceable supplier-ledger entries");


  for(const [mode,reference] of [["CASH",""],["BANK","PR472-BANK-REF"]]){
    const response=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-"+mode,supplierId,paymentMode:mode,amount:5,referenceNumber:reference,allocations:[]});
    const body=await response.json();assert.equal(response.status(),200,mode+" payment voucher is accepted");
    check(body.payment_mode===mode&&body.status==="PENDING_APPROVAL", "F-251/F-252 "+mode+" payment voucher is persisted pending approval");
    const rejected=await post("/api/v1/pharmacy/procurement/payments/"+body.id+"/approve-and-post",{approve:false,reason:"Payment mode acceptance fixture"});
    assert.equal(rejected.status(),200,mode+" payment fixture is rejected without ledger posting");
  }
  const secondInvoiceNumber=invoiceNumber+"-SECOND";
  const secondInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:secondInvoiceNumber,invoiceDate:"2026-12-30",supplierGstin:"29ABCDE1234F1Z5",invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,supplierDeclaredGrandTotal:25.20,lines:[{medicineId:medicine2,batchNumber:"GRN-MULTI-BATCH-2",expiryDate:"2028-12-31",quantity:3,freeQuantity:0,purchaseRate:8,mrp:35.5,discountPct:0,schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
  const secondInvoiceText=await secondInvoiceResponse.text();assert.equal(secondInvoiceResponse.status(),200,"second supplier invoice for the second GRN medicine line is created: "+secondInvoiceText.slice(0,300));
  const secondInvoice=JSON.parse(secondInvoiceText),secondInvoiceId=Number(secondInvoice.id);
  const secondLink=await post("/api/v1/pharmacy/procurement/invoices/"+secondInvoiceId+"/link-grn",{grnId});
  assert.equal(secondLink.status(),200,"second invoice allocates the remaining accepted quantity from the same multi-line GRN");
  const secondPost=await post("/api/v1/pharmacy/procurement/invoices/"+secondInvoiceId+"/post",{});
  assert.equal(secondPost.status(),200,"second invoice posts against the second accepted GRN line");
  // A second partial invoice must not let cumulative invoicing exceed the PO line, even when a further excess GRN is accepted.
  const extraSecondMedicineGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:reissuedPo.id,supplierId,lines:[{orderLineId:poLines.rows[1].id,receivedQuantity:3,shortQuantity:0,excessQuantity:2,batchNumber:"GRN-PO-OVER-INVOICE",expiryDate:"2028-12-31",mrp:35.5}]});
  const extraSecondMedicineGrn=await extraSecondMedicineGrnResponse.json();
  assert.equal(extraSecondMedicineGrnResponse.status(),200,"additional accepted receipt can be recorded for cumulative PO invoice guard acceptance");
  const extraSecondMedicineLine=extraSecondMedicineGrn.lines[0];
  const extraSecondMedicineInspection=await put("/api/v1/pharmacy/procurement/grns/"+extraSecondMedicineGrn.id+"/lines/"+extraSecondMedicineLine.id+"/inspection",{barcode:"GRN-PO-OVER-INVOICE",batchNumber:"GRN-PO-OVER-INVOICE",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:35.5,acceptedQuantity:3,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Cumulative PO invoice quantity guard fixture"});
  assert.equal(extraSecondMedicineInspection.status(),200,"additional medicine receipt inspection saves");
  const extraSecondMedicinePosted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+extraSecondMedicineGrn.id+"/approve-and-post",{approve:true,excessApprovalReason:"Authorized excess receipt for cumulative invoice control test"});
  assert.equal(extraSecondMedicinePosted.status(),200,"authorized excess receipt posts before cumulative invoice guard test");
  const overInvoicedNumber=invoiceNumber+"-CUMULATIVE-OVER";
  const overInvoicedResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:overInvoicedNumber,invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:25.20,lines:[{medicineId:medicine2,batchNumber:"GRN-PO-OVER-INVOICE",expiryDate:"2028-12-31",quantity:3,freeQuantity:0,purchaseRate:8,mrp:35.5,discountPct:0,schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
  const overInvoicedText=await overInvoicedResponse.text();
  assert.equal(overInvoicedResponse.status(),200,"second partial invoice draft is retained for cumulative PO quantity validation");
  const overInvoiced=JSON.parse(overInvoicedText);
  const overInvoiceLink=await post("/api/v1/pharmacy/procurement/invoices/"+overInvoiced.id+"/link-grn",{grnId:extraSecondMedicineGrn.id});
  assert.equal(overInvoiceLink.status(),200,"over-quantity invoice can be matched to its own accepted GRN before PO cumulative validation");
  const overInvoicePost=await post("/api/v1/pharmacy/procurement/invoices/"+overInvoiced.id+"/post",{});
  const overInvoicePostText=await overInvoicePost.text();
  check(overInvoicePost.status()===400&&overInvoicePostText.includes("Cumulative posted and current invoice quantities"),"PO posting guard rejects partial invoices whose cumulative posted and current quantities exceed the ordered quantity");
  const advanceResponse=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-ADVANCE",supplierId,paymentMode:"CASH",amount:5,allocations:[]});
  const advance=await advanceResponse.json();assert.equal(advanceResponse.status(),200,"supplier advance voucher can be created without invoice allocations");
  const advancePosted=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+advance.id+"/approve-and-post",{approve:true});
  assert.equal(advancePosted.status(),200,"supplier advance can be approved and posted");
  const afterAdvance=await(await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding")).json();
  check(Math.abs(Number(afterAdvance.branchOutstanding)-125.30)<0.001,"F-248/F-249 unallocated supplier advance posts to supplier ledger without reducing invoice-specific outstanding or ageing");
  const fullPaymentResponse=await post("/api/v1/pharmacy/procurement/payments",{voucherNumber:paymentNumber+"-FULL",supplierId,paymentMode:"BANK",amount:125.30,referenceNumber:"PR472-FULL-SETTLEMENT",allocations:[{invoiceId,amount:100.10},{invoiceId:secondInvoiceId,amount:25.20}]});
  const fullPayment=await fullPaymentResponse.json();assert.equal(fullPaymentResponse.status(),200,"full multi-invoice settlement voucher is created");
  check((await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_supplier_payment_invoice_allocations WHERE voucher_id=$1",[fullPayment.id])).rows[0].n===2,"F-247 one payment voucher allocates against two separate posted supplier invoices");
  const fullPosted=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+fullPayment.id+"/approve-and-post",{approve:true});
  assert.equal(fullPosted.status(),200,"full multi-invoice settlement voucher posts");
  const afterFull=await(await page.request.get(base+"/api/v1/pharmacy/procurement/suppliers/"+supplierId+"/outstanding")).json();
  check(Math.abs(Number(afterFull.branchOutstanding))<0.001&&Math.abs(Number(afterFull.ageing.totalOutstanding))<0.001,"F-245 full payment clears both invoice outstanding balances and ageing");
  await page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));
  await page.getByRole("heading",{name:"Procurement Lifecycle"}).waitFor({timeout:10000});
  await page.waitForSelector(".proc-table-wrap");
  const invoiceUiCount=await page.getByText(invoiceNumber,{exact:true}).count();const invoiceApiRows=await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices")).json();check(invoiceUiCount===1,"Procurement Supplier Invoices landing page shows the saved invoice; exact UI matches="+invoiceUiCount+"; API rows="+JSON.stringify(invoiceApiRows.map(x=>({id:x.id,number:x.supplier_invoice_number,status:x.intake_status})))+"; rendered="+(await page.locator("#procContent").innerText()).slice(0,1200));check((await page.locator("#procContent").innerText()).includes("100.1"),"Supplier Invoices register displays the calculated and supplier-declared invoice totals");
  const invoiceRow=page.locator("#procContent tr").filter({has:page.getByText(invoiceNumber,{exact:true})});const costDetailButton=invoiceRow.getByRole("button",{name:"Cost Detail"});
  await costDetailButton.click();
  await page.getByRole("heading",{name:"Invoice Landed Cost Allocation"}).waitFor({timeout:10000});
  check((await page.locator("#procContent").innerText()).includes("19.4"),"supplier invoice UI exposes the calculated effective landed unit cost");
  await page.getByRole("button",{name:"Close"}).last().click();
  await page.waitForSelector(".proc-table-wrap");
  await page.getByRole("button",{name:"Cost Analysis"}).click();
  await page.locator("#procAnalyticsMedicine").selectOption(String(estimateMedicineId));
  await page.getByText("Purchase Rate",{exact:true}).waitFor({timeout:10000});
  check((await page.locator("#procAnalyticsResult").innerText()).includes("19.4"),"Cost Analysis UI shows the persisted effective landed unit cost");
  await page.evaluate(async()=>await window.DLMProcurement.openLanding("grns"));
  await page.getByRole("button",{name:"Receive Purchase Order"}).click();
  const scannerBarcode=page.locator('#procContent .proc-grn-line [name="barcode"]').first();
  const scannerBatch=page.locator('#procContent .proc-grn-line [name="batchNumber"]').first();
  await scannerBarcode.waitFor({state:"visible",timeout:10000});
  await scannerBarcode.focus();
  await page.keyboard.type("  SCAN-PR189-001  ");
  await page.keyboard.press("Enter");
  check(await scannerBarcode.inputValue()==="SCAN-PR189-001","F-189 keyboard-wedge barcode input trims scanner terminator whitespace");
  check(await scannerBatch.evaluate(el=>el===document.activeElement),"F-189 scanner Enter moves focus directly to the matching batch-number field");
  check(await page.locator('#procContent #procForm').count()===1&&await page.getByRole("heading",{name:"Receive Purchase Order"}).count()===1,"F-189 scanner Enter does not submit or navigate away from the GRN form");
  await page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));
  await page.getByRole("button",{name:"Capture Supplier Invoice"}).click();
  await page.waitForFunction(()=>document.querySelector('#procContent input[name="invoiceFile"]')||document.querySelector("#procContent .proc-error"),{timeout:15000}).catch(()=>{});
  if(!(await page.locator('#procContent input[name="invoiceFile"]').count())) throw new Error("Supplier invoice form did not render after Capture Supplier Invoice: "+(await page.locator("#procContent").innerText()).slice(0,1600));
  const ocrCsrf=await csrf();
  const invalidOcrContent=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"not-a-real-invoice.pdf",mimeType:"application/pdf",buffer:Buffer.from("this is not a PDF document")}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  check(invalidOcrContent.status()===400&&(await invalidOcrContent.text()).includes("content does not match"),"F-211/F-212 OCR upload rejects a file whose bytes do not match its PDF extension and MIME type");
  const realOcrFallback=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"ocr-engine-fallback.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\\nDLM OCR fallback acceptance fixture\\n%%EOF")}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  const realOcrFallbackText=await realOcrFallback.text();assert.equal(realOcrFallback.status(),200,"real OCR endpoint retains uploaded document when local OCR engine is unavailable: "+realOcrFallbackText.slice(0,300));
  const realOcrFallbackBody=JSON.parse(realOcrFallbackText);
  check(Number(realOcrFallbackBody.attachmentId)>0&&["ENGINE_ERROR","NOT_INSTALLED"].includes(realOcrFallbackBody.ocrStatus),"F-212 real OCR endpoint reports a controlled engine-unavailable fallback instead of losing the invoice attachment");
  const unsupportedInvoiceFile=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"invoice.txt",mimeType:"text/plain",buffer:Buffer.from("invoice")}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  check(unsupportedInvoiceFile.status()===400,"F-211 unsupported invoice document format is rejected");
  const oversizedInvoiceFile=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"oversized.pdf",mimeType:"application/pdf",buffer:Buffer.alloc(10*1024*1024+1,65)}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  check(oversizedInvoiceFile.status()===400,"F-211 invoice document above 10 MB is rejected");
  const pngSignature=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8//8/AwMDEwMDAwMDAwAkBgMB/DXemwAAAABJRU5ErkJggg==','base64');
  const jpegSignature=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0NERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6pooooA//2Q==','base64');
  const malformedPng=Buffer.concat([pngSignature.subarray(0,8),Buffer.from("not-a-decodable-png")]);
  const malformedJpeg=Buffer.from([0xff,0xd8,0xff,0x00,0x01,0x02,0x03]);
  const rejectedMalformedPng=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"broken.png",mimeType:"image/png",buffer:malformedPng}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  check(rejectedMalformedPng.status()===400,"F-211 OCR upload rejects a PNG with a valid signature but invalid image data");
  const rejectedMalformedJpeg=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name:"broken.jpg",mimeType:"image/jpeg",buffer:malformedJpeg}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
  check(rejectedMalformedJpeg.status()===400,"F-211 OCR upload rejects a JPEG with a valid signature but invalid image data");
  for(const [label,name,mime,buffer] of [["PNG","supplier.png","image/png",pngSignature],["JPEG","supplier.jpg","image/jpeg",jpegSignature]]){
    const acceptedImage=await page.request.post(base+"/api/v1/pharmacy/purchases/ocr-upload",{multipart:{file:{name,mimeType:mime,buffer}},headers:{[ocrCsrf.headerName]:ocrCsrf.token}});
    check(acceptedImage.status()===200,label+" invoice image passes F-211 type/signature validation and is retained for review");
  }
  const storedOcrAttachment=await pool.query("SELECT business_id,branch_id,kind FROM pharmacy_procurement_attachments WHERE id=$1",[realOcrFallbackBody.attachmentId]);
  check(storedOcrAttachment.rowCount===1&&Number(storedOcrAttachment.rows[0].business_id)===Number(sd.businessId)&&Number(storedOcrAttachment.rows[0].branch_id)===Number(sd.branchId)&&storedOcrAttachment.rows[0].kind==="SUPPLIER_DOCUMENT","OCR fallback upload persists the source document under the authenticated business and branch");
  await page.route("**/api/v1/pharmacy/purchases/ocr-upload",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({attachmentId:9876,fileName:"ocr-sample.pdf",ocr:{extracted:{supplierInvoiceNumber:"OCR-INV-001",invoiceDate:"30/12/2026",supplierGstin:"29ABCDE1234F1Z5",grandTotal:"125.50",interState:true,lines:[{medicineName:"OCR Medicine Candidate",quantity:5,freeQuantity:1,purchaseRate:20,mrp:30,discountPct:2,gstRate:5,hsnCode:"300490",schemeCode:"OCR-SCHEME-10",schemeType:"PERCENT_DISCOUNT",batchNumber:"OCRBATCH1",expiryDate:"2028-12-31",rawText:"OCR Medicine Candidate OCRBATCH1 5 1 20 30 2 5 125.50",confidence:0.91}]}}})}));
  await page.locator('input[name="invoiceFile"]').setInputFiles({name:"ocr-sample.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4 OCR acceptance fixture")});
  await page.getByRole("button",{name:"Extract Invoice Fields (OCR)"}).click();
  await page.getByText("OCR completed.",{exact:false}).waitFor({timeout:10000});
  check(await page.locator('input[name="supplierInvoiceNumber"]').inputValue()==="OCR-INV-001"&&await page.locator('input[name="supplierDeclaredGrandTotal"]').inputValue()==="125.50","OCR header candidates populate editable invoice number and declared total fields");
  check(await page.locator(".proc-ocr-candidate").count()===1&&await page.getByText("OCR Medicine Candidate",{exact:true}).count()===1,"OCR medicine candidate is shown with raw text and confidence for manual review");
  const ocrCard=page.locator(".proc-ocr-candidate").first();
  await ocrCard.locator("[data-candidate-medicine]").selectOption(String(medicineId));
  await ocrCard.getByRole("button",{name:"Use reviewed candidate"}).click();
  check(await page.locator('#invoiceLines .proc-req-line').count()===1&&await page.locator('#invoiceLines select[name="medicineId"]').last().inputValue()===String(medicineId)&&await page.locator('#invoiceLines input[name="quantity"]').last().inputValue()==="5","F-213 OCR candidate is added only after explicit Medicine Master selection, replaces the unused blank line and preserves editable extracted quantities");
  check(await page.locator('#invoiceLines input[name="discountPct"]').last().inputValue()==="2"&&await page.locator('#invoiceLines input[name="schemeCode"]').last().inputValue()==="OCR-SCHEME-10"&&await page.locator('#invoiceLines input[name="hsnCode"]').last().inputValue()==="300490","F-217/F-218/F-220 discount, scheme code and HSN survive OCR candidate review");
  check(await page.locator('select[name="interState"]').inputValue()==="true","F-219 OCR IGST detection selects inter-state tax treatment for invoice review");
  await page.locator('input[name="invoiceFile"]').setInputFiles({name:"replacement.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4 replacement")});
  check((await page.locator("#invoiceOcrStatus").innerText()).includes("document changed"),"F-210 changing the selected file invalidates the prior OCR attachment reference");
  await page.unroute("**/api/v1/pharmacy/purchases/ocr-upload");
  await page.getByRole("button",{name:"Back"}).click();
  const pendingGrnInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber+"-PENDING-GRN-CANCEL",invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const pendingGrnInvoice=await pendingGrnInvoiceResponse.json();assert.equal(pendingGrnInvoiceResponse.status(),200,"draft invoice for pending direct-GRN cancellation guard is created");
  const pendingGrnLine=pendingGrnInvoice.lines[0];
  const pendingDirectGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:pendingGrnInvoice.id,lines:[{supplierInvoiceLineId:pendingGrnLine.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"PENDING-CANCEL-GRN-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  const pendingDirectGrn=await pendingDirectGrnResponse.json();assert.equal(pendingDirectGrnResponse.status(),200,"pending direct-invoice GRN is created");
  const blockedPendingInvoiceCancel=await post("/api/v1/pharmacy/procurement/invoices/"+pendingGrnInvoice.id+"/cancel",{reason:"Attempt cancellation while receipt is pending"});
  check(blockedPendingInvoiceCancel.status()===409&&(await blockedPendingInvoiceCancel.text()).includes("pending direct-invoice GRN"),"F-230 invoice cancellation is blocked while a direct-invoice GRN is still pending inspection");
  const rejectPendingDirectGrn=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+pendingDirectGrn.id+"/approve-and-post",{approve:false,reason:"Reject pending GRN before cancelling its source invoice"});
  assert.equal(rejectPendingDirectGrn.status(),200,"pending direct-invoice GRN can be rejected before invoice cancellation");
  const cancelAfterGrnReject=await post("/api/v1/pharmacy/procurement/invoices/"+pendingGrnInvoice.id+"/cancel",{reason:"Supplier invoice cancelled after pending GRN rejection"});
  check(cancelAfterGrnReject.status()===200&&(await cancelAfterGrnReject.json()).intake_status==="CANCELLED","F-230 draft invoice can be cancelled after its pending direct-invoice GRN is rejected");
  const staleInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber+"-STALE-GRN-SOURCE",invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,gstRate:0}]});
  const staleInvoice=await staleInvoiceResponse.json();assert.equal(staleInvoiceResponse.status(),200,"draft invoice for stale direct-GRN source guard is created");
  const staleGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:staleInvoice.id,lines:[{supplierInvoiceLineId:staleInvoice.lines[0].id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:"STALE-SOURCE-GRN-"+Date.now(),expiryDate:"2028-12-31",mrp:15}]});
  const staleGrn=await staleGrnResponse.json();assert.equal(staleGrnResponse.status(),200,"pending GRN for stale source guard is created");
  await pool.query("UPDATE pharmacy_purchase_invoices SET intake_status='CANCELLED' WHERE id=$1",[staleInvoice.id]);
  const staleSourcePost=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+staleGrn.id+"/approve-and-post",{approve:true});
  check(staleSourcePost.status()===409&&(await staleSourcePost.text()).includes("source supplier invoice is cancelled"),"GRN posting independently rejects a direct-invoice receipt whose source invoice is no longer editable");
  const staleSourceStock=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=$1",[staleGrn.id]);
  check(staleSourceStock.rows[0].n===0,"cancelled source invoice guard prevents stock and stock-ledger posting from its pending GRN");
  const cancellableInvoiceNumber=invoiceNumber+"-CANCEL-DRAFT";
  const cancellableInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:cancellableInvoiceNumber,invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:1,lines:[{medicineId,quantity:1,purchaseRate:1}]});
  const cancellableInvoice=await cancellableInvoiceResponse.json();assert.equal(cancellableInvoiceResponse.status(),200,"draft supplier invoice is created for cancellation acceptance");
  await page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));
  const cancellableRow=page.locator("#procContent tr").filter({has:page.getByText(cancellableInvoiceNumber,{exact:true})});
  await cancellableRow.getByRole("button",{name:"Cancel"}).click();
  await page.getByLabel("Enter cancellation reason").fill("Duplicate supplier draft entered in error");
  await page.getByRole("button",{name:"Confirm"}).click();
  await cancellableRow.getByText("CANCELLED",{exact:true}).waitFor({timeout:10000});
  const cancelledInvoice=await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+cancellableInvoice.id)).json();
  check(cancelledInvoice.intake_status==="CANCELLED"&&cancelledInvoice.cancellation_reason==="Duplicate supplier draft entered in error","F-230 draft invoice cancellation requires a reason, is exposed in the existing UI and persists the authorized cancellation audit reason");
  await page.screenshot({path:"artifacts/pr472-supplier-invoice-f207-f229.png",fullPage:false});
  await page.evaluate(async()=>await window.DLMProcurement.openLanding("payments"));
  await page.getByRole("heading",{name:"Supplier Payments"}).waitFor({timeout:10000});
  await page.getByRole("button",{name:"Create Payment Voucher"}).click();
  await page.getByLabel("Payment Mode").selectOption("CHEQUE");
  check(await page.locator("#chequeNumberWrap").isVisible(),"F-255 payment voucher UI exposes a dedicated cheque number field for cheque payments");
  await page.getByLabel("Payment Mode").selectOption("UPI");
  check(await page.getByLabel("Transaction Reference / UTR").getAttribute("required")!==null&&!(await page.locator("#chequeNumberWrap").isVisible()),"F-253/F-254 payment voucher UI requires UPI/electronic transaction reference and hides cheque-only input");
  await page.getByRole("button",{name:"Back"}).click().catch(()=>{});
 // Exercise the same supplier-row serialization point used by invoice and payment posting.
 const ledgerClientA=await pool.connect(),ledgerClientB=await pool.connect();
 try{
  const before=await pool.query("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 ORDER BY id DESC LIMIT 1),0) AS balance",[supplierId]);
  const startingBalance=Number(before.rows[0].balance);
  await ledgerClientA.query("BEGIN");
  await ledgerClientA.query("SELECT id FROM pharmacy_suppliers WHERE id=$1 FOR UPDATE",[supplierId]);
  const priorA=await ledgerClientA.query("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 ORDER BY id DESC LIMIT 1),0) AS balance",[supplierId]);
  await ledgerClientB.query("BEGIN");
  const secondLock=ledgerClientB.query("SELECT id FROM pharmacy_suppliers WHERE id=$1 FOR UPDATE",[supplierId]);
  await new Promise(resolve=>setTimeout(resolve,100));
  const refA=Date.now()*10+1,refB=Date.now()*10+2;
  await ledgerClientA.query("INSERT INTO pharmacy_supplier_ledger(business_id,branch_id,supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES($1,$2,$3,'ADJUSTMENT','PR472_CONCURRENCY_TEST',$4,10,0,$5,'serialized test A')",[sd.businessId,sd.branchId,supplierId,refA,Number(priorA.rows[0].balance)+10]);
  await ledgerClientA.query("COMMIT");
  await secondLock;
  const priorB=await ledgerClientB.query("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 ORDER BY id DESC LIMIT 1),0) AS balance",[supplierId]);
  await ledgerClientB.query("INSERT INTO pharmacy_supplier_ledger(business_id,branch_id,supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES($1,$2,$3,'ADJUSTMENT','PR472_CONCURRENCY_TEST',$4,20,0,$5,'serialized test B')",[sd.businessId,sd.branchId,supplierId,refB,Number(priorB.rows[0].balance)+20]);
  await ledgerClientB.query("COMMIT");
  const after=await pool.query("SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 ORDER BY id DESC LIMIT 1",[supplierId]);
  const rows=await pool.query("SELECT debit,balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=$1 AND reference_type='PR472_CONCURRENCY_TEST' AND reference_id=ANY($2::bigint[]) ORDER BY id",[supplierId,[refA,refB]]);
  check(rows.rowCount===2&&Number(rows.rows[0].debit)===10&&Number(rows.rows[1].debit)===20&&Number(rows.rows[1].balance_after)===Number(rows.rows[0].balance_after)+20,"concurrent supplier ledger writers serialize on the supplier row and preserve sequential running balances");
  check(Number(after.rows[0].balance_after)===startingBalance+30,"concurrent supplier ledger postings retain the exact combined debit of 30");
 }catch(error){
  await ledgerClientA.query("ROLLBACK").catch(()=>{});
  await ledgerClientB.query("ROLLBACK").catch(()=>{});
  throw error;
 }finally{ledgerClientA.release();ledgerClientB.release();}
 // Posted invoice reversal is exercised after all payment-allocation scenarios.
 const blockedInvoiceReversal=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"Must first reverse shared settlement"});
 check(blockedInvoiceReversal.status()===409&&(await blockedInvoiceReversal.text()).includes("payment voucher"),"F-230 prevents invoice reversal while a posted shared payment voucher is still allocated");
 const stockBeforeInvoiceReversal=await pool.query("SELECT batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number IN ('GRN-MULTI-BATCH-1','GRN-MULTI-BATCH-2')",[sd.businessId,sd.branchId]);
 const fullPaymentReversal=await post("/api/v1/pharmacy/procurement/payments/"+fullPayment.id+"/reverse",{reason:"Reverse shared settlement before supplier invoice reversal"});
 assert.equal(fullPaymentReversal.status(),200,"shared multi-invoice payment can be reversed before invoice reversal");
 check((await fullPaymentReversal.json()).status==="REVERSED","shared payment voucher reversal preserves the payment's reversal state");
 const invoiceReversal=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"Supplier invoice duplicate and receipt reversal acceptance"});
 const invoiceReversalText=await invoiceReversal.text();
 assert.equal(invoiceReversal.status(),200,"F-230 posted supplier invoice reverses its linked GRN stock and supplier payable: "+invoiceReversalText.slice(0,300));
 check(JSON.parse(invoiceReversalText).intake_status==="CANCELLED"&&JSON.parse(invoiceReversalText).cancellation_reason==="Supplier invoice duplicate and receipt reversal acceptance","posted invoice reversal records cancelled status and mandatory reason");
 const invoiceReversalRepeat=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"Duplicate reversal must be blocked"});
 check(invoiceReversalRepeat.status()===409,"F-230 repeated posted invoice reversal is rejected without duplicate ledger or stock movements");
 const stockAfterFirstInvoiceReversal=await pool.query("SELECT batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number='GRN-MULTI-BATCH-1'",[sd.businessId,sd.branchId]);
 const beforeFirst=stockBeforeInvoiceReversal.rows.find(x=>x.batch_number==="GRN-MULTI-BATCH-1");
 check(beforeFirst&&stockAfterFirstInvoiceReversal.rowCount===1&&Number(stockAfterFirstInvoiceReversal.rows[0].quantity_on_hand)===Number(beforeFirst.quantity_on_hand)-5,"F-230 reverses exactly five accepted paid units from the linked GRN batch");
 const invoiceReversalLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[invoiceId]);
 const invoiceReversalStockLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(quantity_out),0) AS quantity FROM pharmacy_stock_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[invoiceId]);
 check(invoiceReversalLedger.rows[0].n===1&&Math.abs(Number(invoiceReversalLedger.rows[0].credit)-100.10)<0.001,"F-230 writes one traceable supplier payable credit for the reversed invoice");
 check(invoiceReversalStockLedger.rows[0].n===1&&Number(invoiceReversalStockLedger.rows[0].quantity)===5,"F-230 writes one traceable stock-out reversal ledger entry for the invoice's five units");
 const secondBatch=await pool.query("SELECT id FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number='GRN-MULTI-BATCH-2'",[sd.businessId,sd.branchId]);
 assert.equal(secondBatch.rowCount,1,"second invoice's posted GRN batch is uniquely traceable before reversal");
 const stockHold=await pool.query("INSERT INTO pharmacy_stock_blocks(business_id,branch_id,block_number,batch_id,quantity_blocked,reason) VALUES($1,$2,$3,$4,3,'QUALITY_HOLD') RETURNING id",[sd.businessId,sd.branchId,"REVHOLD-"+Date.now(),secondBatch.rows[0].id]);
 const blockedSecondReverse=await post("/api/v1/pharmacy/procurement/invoices/"+secondInvoiceId+"/reverse",{reason:"Stock is under quality hold"});
 check(blockedSecondReverse.status()===409&&(await blockedSecondReverse.text()).includes("unavailable"),"F-230 refuses invoice reversal while its GRN stock is actively blocked");
 const blockedReversalLedger=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[secondInvoiceId]);
 check(blockedReversalLedger.rows[0].n===0,"blocked-stock rejection leaves the supplier ledger unchanged");
 await pool.query("UPDATE pharmacy_stock_blocks SET quantity_released=quantity_blocked WHERE id=$1",[stockHold.rows[0].id]);
 const secondInvoiceReversal=await post("/api/v1/pharmacy/procurement/invoices/"+secondInvoiceId+"/reverse",{reason:"Reverse second invoice after shared payment reversal and hold release"});
 const secondInvoiceReversalText=await secondInvoiceReversal.text();
 assert.equal(secondInvoiceReversal.status(),200,"second invoice in the shared GRN can be reversed independently after shared payment reversal: "+secondInvoiceReversalText.slice(0,300));
 const stockAfterSecondInvoiceReversal=await pool.query("SELECT batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number='GRN-MULTI-BATCH-2'",[sd.businessId,sd.branchId]);
 const beforeSecond=stockBeforeInvoiceReversal.rows.find(x=>x.batch_number==="GRN-MULTI-BATCH-2");
 check(beforeSecond&&stockAfterSecondInvoiceReversal.rowCount===1&&Number(stockAfterSecondInvoiceReversal.rows[0].quantity_on_hand)===Number(beforeSecond.quantity_on_hand)-3,"F-230 independently reverses the second invoice's three accepted units without duplicating or reversing the first line");
 const secondReversalLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[secondInvoiceId]);
 check(secondReversalLedger.rows[0].n===1&&Math.abs(Number(secondReversalLedger.rows[0].credit)-25.20)<0.001,"second invoice reversal creates exactly one supplier payable credit for its own amount");
   // Split one invoice line across two posted GRNs and verify multi-line landed-cost rounding.
  const splitPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-SPLIT-GRN-"+Date.now(),supplierId,termsConditions:"Split GRN and landed-cost acceptance",lines:[
    {medicineId,quantity:4,ptr:10,pts:9,batchNumber:"SPLIT-GRN-BATCH",freeQuantity:2,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:medicine2,quantity:2,ptr:20,pts:18,batchNumber:"SPLIT-GRN-BATCH-2",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]});
  const splitPoText=await splitPoResponse.text();assert.equal(splitPoResponse.status(),200,"split-GRN PO created: "+splitPoText.slice(0,250));
  const splitPo=JSON.parse(splitPoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+splitPo.id+"/submit",{})).status(),200,"split-GRN PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+splitPo.id+"/approve",{decision:"APPROVE"})).status(),200,"split-GRN PO approved");
  const createAndPostSplitGrn=async(label,lines)=>{
    const created=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:splitPo.id,supplierId,lines});
    const createdText=await created.text();assert.equal(created.status(),200,label+" GRN saved: "+createdText.slice(0,250));
    const grnBody=JSON.parse(createdText);
    for(const line of grnBody.lines){
      const inspected=await put("/api/v1/pharmacy/procurement/grns/"+grnBody.id+"/lines/"+line.id+"/inspection",{
        barcode:line.barcode,batchNumber:line.batch_number,manufacturingDate:"2026-01-01",expiryDate:line.expiry_date,mrp:line.mrp,
        acceptedQuantity:Number(line.received_quantity)-Number(line.damaged_quantity)-Number(line.rejected_quantity),
        rejectedQuantity:line.rejected_quantity,damagedQuantity:line.damaged_quantity,wrongMedicine:false,notes:label+" inspection"
      });
      const inspectedText=await inspected.text();assert.equal(inspected.status(),200,label+" GRN line inspected: "+inspectedText.slice(0,200));
    }
    const posted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+grnBody.id+"/approve-and-post",{approve:true});
    const postedText=await posted.text();assert.equal(posted.status(),200,label+" GRN posted: "+postedText.slice(0,250));
    return grnBody;
  };
  const splitGrnOne=await createAndPostSplitGrn("first partial",[
    {orderLineId:splitPo.lines[0].id,receivedQuantity:2,shortQuantity:2,excessQuantity:0,freeQuantity:1,damagedQuantity:0,rejectedQuantity:0,barcode:"SPLIT-BC-1",batchNumber:"SPLIT-GRN-BATCH",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:20},
    {orderLineId:splitPo.lines[1].id,receivedQuantity:2,shortQuantity:0,excessQuantity:0,freeQuantity:0,damagedQuantity:0,rejectedQuantity:0,barcode:"SPLIT-BC-2",batchNumber:"SPLIT-GRN-BATCH-2",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:35}
  ]);
  const splitGrnTwo=await createAndPostSplitGrn("second partial",[
    {orderLineId:splitPo.lines[0].id,receivedQuantity:2,shortQuantity:0,excessQuantity:0,freeQuantity:1,damagedQuantity:0,rejectedQuantity:0,barcode:"SPLIT-BC-1B",batchNumber:"SPLIT-GRN-BATCH",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:20}
  ]);
  const splitInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:splitPo.id,supplierInvoiceNumber:"SPLIT-GRN-INV-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:95.02,freightAmount:10.01,otherLandedCost:5.01,lines:[
    {medicineId,batchNumber:"SPLIT-GRN-BATCH",expiryDate:"2028-12-31",quantity:4,freeQuantity:2,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"},
    {medicineId:medicine2,batchNumber:"SPLIT-GRN-BATCH-2",expiryDate:"2028-12-31",quantity:2,freeQuantity:0,purchaseRate:20,mrp:35,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"}
  ]});
  const splitInvoiceText=await splitInvoiceResponse.text();assert.equal(splitInvoiceResponse.status(),200,"split-GRN multi-line invoice draft saved: "+splitInvoiceText.slice(0,250));
  const splitInvoice=JSON.parse(splitInvoiceText),splitInvoiceId=Number(splitInvoice.id);
  assert.equal((await post("/api/v1/pharmacy/procurement/invoices/"+splitInvoiceId+"/link-grn",{grnId:splitGrnOne.id})).status(),200,"first posted GRN linked to multi-line invoice");
  assert.equal((await post("/api/v1/pharmacy/procurement/invoices/"+splitInvoiceId+"/link-grn",{grnId:splitGrnTwo.id})).status(),200,"second posted GRN linked to the same invoice line");
  const splitAllocations=await pool.query("SELECT pl.id,COUNT(a.id)::int AS allocation_count,COALESCE(SUM(a.allocated_quantity),0) AS allocated_quantity,COALESCE(SUM(a.allocated_free_quantity),0) AS allocated_free_quantity FROM pharmacy_purchase_lines pl LEFT JOIN pharmacy_purchase_invoice_grn_allocations a ON a.purchase_line_id=pl.id WHERE pl.purchase_id=$1 GROUP BY pl.id ORDER BY pl.id",[splitInvoiceId]);
  check(splitAllocations.rowCount===2&&splitAllocations.rows[0].allocation_count===2&&Number(splitAllocations.rows[0].allocated_quantity)===4&&Number(splitAllocations.rows[0].allocated_free_quantity)===2&&splitAllocations.rows[1].allocation_count===1&&Number(splitAllocations.rows[1].allocated_quantity)===2,"F-223 one invoice line allocates paid and free quantities across two GRNs while the second line remains matched");
  const splitStockBefore=await pool.query("SELECT medicine_id,batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number IN ('SPLIT-GRN-BATCH','SPLIT-GRN-BATCH-2') ORDER BY batch_number",[sd.businessId,sd.branchId]);
  const splitPosted=await post("/api/v1/pharmacy/procurement/invoices/"+splitInvoiceId+"/post",{});
  const splitPostedText=await splitPosted.text();assert.equal(splitPosted.status(),200,"invoice with one line split over two GRNs posts: "+splitPostedText.slice(0,250));
  const splitLandedResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+splitInvoiceId+"/landed-cost");
  assert.equal(splitLandedResponse.status(),200,"multi-line landed-cost allocation is available");
  const splitLanded=await splitLandedResponse.json();
  const splitLandedRows=splitLanded.allocations.sort((a,b)=>Number(a.purchase_line_id)-Number(b.purchase_line_id));
  check(splitLandedRows.length===2&&Math.abs(splitLandedRows.reduce((n,x)=>n+Number(x.freight_allocated),0)-10.01)<0.001&&Math.abs(splitLandedRows.reduce((n,x)=>n+Number(x.other_cost_allocated),0)-5.01)<0.001,"F-240 multi-line landed cost reconciles every cent of freight and other charges");
  check(Number(splitLandedRows[0].freight_allocated)===5&&Number(splitLandedRows[1].freight_allocated)===5.01&&Number(splitLandedRows[0].other_cost_allocated)===2.5&&Number(splitLandedRows[1].other_cost_allocated)===2.51,"F-240 proportional allocation assigns residual cents to final invoice line");
  check(Math.abs(Number(splitLandedRows[0].effective_cost_per_unit)-(47.5/6))<0.000001&&Math.abs(Number(splitLandedRows[1].effective_cost_per_unit)-23.76)<0.000001,"F-242 multi-line effective unit cost includes each line's allocated landed charges");
  const splitInvoiceReversal=await post("/api/v1/pharmacy/procurement/invoices/"+splitInvoiceId+"/reverse",{reason:"Split-GRN allocation and landed-cost reversal acceptance"});
  const splitInvoiceReversalText=await splitInvoiceReversal.text();assert.equal(splitInvoiceReversal.status(),200,"invoice split across two GRNs reverses atomically: "+splitInvoiceReversalText.slice(0,250));
  const splitStockAfter=await pool.query("SELECT medicine_id,batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number IN ('SPLIT-GRN-BATCH','SPLIT-GRN-BATCH-2') ORDER BY batch_number",[sd.businessId,sd.branchId]);
  check(splitStockBefore.rowCount===2&&splitStockAfter.rowCount===2&&splitStockBefore.rows.every(before=>{
    const after=splitStockAfter.rows.find(x=>Number(x.medicine_id)===Number(before.medicine_id)&&x.batch_number===before.batch_number);
    const expectedOut=before.batch_number==="SPLIT-GRN-BATCH"?6:2;
    return after&&Math.abs(Number(after.quantity_on_hand)-(Number(before.quantity_on_hand)-expectedOut))<0.001;
  }),"F-230 split-GRN reversal removes exact accepted quantities from both stock batches");
  const splitReverseLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[splitInvoiceId]);
  const splitReverseStockLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(quantity_out),0) AS quantity FROM pharmacy_stock_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[splitInvoiceId]);
  check(splitReverseLedger.rows[0].n===1&&Math.abs(Number(splitReverseLedger.rows[0].credit)-95.02)<0.001&&splitReverseStockLedger.rows[0].n===2&&Number(splitReverseStockLedger.rows[0].quantity)===8,"F-230 split-GRN reversal writes one exact payable credit and two stock reversal entries");

  // Distinct batches and expiry dates for repeated medicine invoice lines must remain separately matched.
  const batchExpiryInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"BATCH-EXPIRY-INV-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:20,freightAmount:0,otherLandedCost:0,lines:[
    {medicineId,batchNumber:"BATCH-EXPIRY-A",expiryDate:"2028-12-31",quantity:1,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"},
    {medicineId,batchNumber:"BATCH-EXPIRY-B",expiryDate:"2029-12-31",quantity:1,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"}
  ]});
  const batchExpiryInvoiceText=await batchExpiryInvoiceResponse.text();assert.equal(batchExpiryInvoiceResponse.status(),200,"same-medicine different-batch invoice draft saved: "+batchExpiryInvoiceText.slice(0,250));
  const batchExpiryInvoice=JSON.parse(batchExpiryInvoiceText);
  const batchExpiryGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:batchExpiryInvoice.id,lines:batchExpiryInvoice.lines.map((line,i)=>({supplierInvoiceLineId:line.id,receivedQuantity:1,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:i===0?"BATCH-EXPIRY-A":"BATCH-EXPIRY-B",manufacturingDate:"2026-01-01",expiryDate:i===0?"2028-12-31":"2029-12-31",mrp:20}))});
  const batchExpiryGrnText=await batchExpiryGrnResponse.text();assert.equal(batchExpiryGrnResponse.status(),200,"different-batch/expiry direct GRN saved: "+batchExpiryGrnText.slice(0,250));
  const batchExpiryGrn=JSON.parse(batchExpiryGrnText);
  for(const line of batchExpiryGrn.lines){
    const inspected=await put("/api/v1/pharmacy/procurement/grns/"+batchExpiryGrn.id+"/lines/"+line.id+"/inspection",{barcode:line.barcode,batchNumber:line.batch_number,manufacturingDate:"2026-01-01",expiryDate:line.expiry_date,mrp:line.mrp,acceptedQuantity:line.received_quantity,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"distinct batch and expiry acceptance"});
    assert.equal(inspected.status(),200,"different-batch/expiry GRN line inspected");
  }
  const batchExpiryPosted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+batchExpiryGrn.id+"/approve-and-post",{approve:true});
  assert.equal(batchExpiryPosted.status(),200,"different-batch/expiry GRN posted");
  const batchExpiryLinked=await post("/api/v1/pharmacy/procurement/invoices/"+batchExpiryInvoice.id+"/link-grn",{grnId:batchExpiryGrn.id});
  assert.equal(batchExpiryLinked.status(),200,"different-batch/expiry GRN linked to invoice");
  const batchExpiryAllocations=await pool.query("SELECT pl.batch_number AS invoice_batch,pl.expiry_date AS invoice_expiry,gl.batch_number AS grn_batch,gl.expiry_date AS grn_expiry,a.allocated_quantity FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoice_grn_allocations a ON a.purchase_line_id=pl.id JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id WHERE pl.purchase_id=$1 ORDER BY pl.id",[batchExpiryInvoice.id]);
  check(batchExpiryAllocations.rowCount===2&&batchExpiryAllocations.rows.every(x=>x.invoice_batch===x.grn_batch&&String(x.invoice_expiry).slice(0,10)===String(x.grn_expiry).slice(0,10)&&Number(x.allocated_quantity)===1)&&batchExpiryAllocations.rows[0].invoice_batch!==batchExpiryAllocations.rows[1].invoice_batch,"F-223 repeated medicine invoice lines remain separately allocated by exact batch and expiry");

  // An invoice may split a medicine across batch lines, but every repeated line must retain the PO's commercial terms.
  const termsPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-TERMS-GUARD-"+Date.now(),supplierId,termsConditions:"F-224 repeated medicine commercial terms guard",lines:[
    {medicineId,quantity:2,ptr:10,pts:9,batchNumber:"TERMS-PO-BATCH",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]});
  const termsPoText=await termsPoResponse.text();assert.equal(termsPoResponse.status(),200,"F-224 commercial guard PO created: "+termsPoText.slice(0,250));
  const termsPo=JSON.parse(termsPoText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+termsPo.id+"/submit",{})).status(),200,"F-224 commercial guard PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+termsPo.id+"/approve",{decision:"APPROVE"})).status(),200,"F-224 commercial guard PO approved");
  const termsGrns=[];
  for(const [suffix,batch,expiry,shortQuantity] of [["A","TERMS-BATCH-A","2028-12-31",1],["B","TERMS-BATCH-B","2029-12-31",0]]){
    const termsGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:termsPo.id,supplierId,lines:[
      {orderLineId:termsPo.lines[0].id,receivedQuantity:1,shortQuantity,excessQuantity:0,freeQuantity:0,damagedQuantity:0,rejectedQuantity:0,barcode:"TERMS-BC-"+suffix,batchNumber:batch,manufacturingDate:"2026-01-01",expiryDate:expiry,mrp:20}
    ]});
    const termsGrnText=await termsGrnResponse.text();assert.equal(termsGrnResponse.status(),200,"F-224 "+suffix+" batch GRN saved: "+termsGrnText.slice(0,250));
    const termsGrn=JSON.parse(termsGrnText),line=termsGrn.lines[0];
    const inspected=await put("/api/v1/pharmacy/procurement/grns/"+termsGrn.id+"/lines/"+line.id+"/inspection",{barcode:line.barcode,batchNumber:line.batch_number,manufacturingDate:"2026-01-01",expiryDate:line.expiry_date,mrp:line.mrp,acceptedQuantity:line.received_quantity,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"F-224 commercial term guard"});
    assert.equal(inspected.status(),200,"F-224 "+suffix+" GRN line inspected");
    const posted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+termsGrn.id+"/approve-and-post",{approve:true});
    assert.equal(posted.status(),200,"F-224 "+suffix+" GRN posted");
    termsGrns.push(termsGrn);
  }
  const termsInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:termsPo.id,supplierInvoiceNumber:"TERMS-GUARD-INV-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:21,freightAmount:0,otherLandedCost:0,lines:[
    {medicineId,batchNumber:"TERMS-BATCH-A",expiryDate:"2028-12-31",quantity:1,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"},
    {medicineId,batchNumber:"TERMS-BATCH-B",expiryDate:"2029-12-31",quantity:1,freeQuantity:0,purchaseRate:11,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"}
  ]});
  const termsInvoiceText=await termsInvoiceResponse.text();assert.equal(termsInvoiceResponse.status(),200,"F-224 adversarial invoice draft with a mismatched repeated medicine line saved for review: "+termsInvoiceText.slice(0,250));
  const termsInvoice=JSON.parse(termsInvoiceText);
  for(const termsGrn of termsGrns){
    const termsLinked=await post("/api/v1/pharmacy/procurement/invoices/"+termsInvoice.id+"/link-grn",{grnId:termsGrn.id});
    assert.equal(termsLinked.status(),200,"F-224 "+termsGrn.grn_number+" linked to repeated medicine invoice lines");
  }
  const termsPost=await post("/api/v1/pharmacy/procurement/invoices/"+termsInvoice.id+"/post",{});
  const termsPostText=await termsPost.text();
  check(termsPost.status()>=400&&/match the linked purchase order/i.test(termsPostText),"F-224 invoice posting rejects a repeated medicine line whose PTR differs from the approved PO commercial terms");
  const termsCancel=await post("/api/v1/pharmacy/procurement/invoices/"+termsInvoice.id+"/cancel",{reason:"Release GRN reservations after commercial mismatch rejection"});
  assert.equal(termsCancel.status(),200,"cancelled unposted PO invoice releases its GRN reservations");
  const releasedAllocations=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=$1",[termsInvoice.id]);
  const releasedLinks=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_purchase_invoice_grns WHERE purchase_invoice_id=$1",[termsInvoice.id]);
  check(releasedAllocations.rows[0].n===0&&releasedLinks.rows[0].n===0,"F-224 cancellation removes invoice-to-GRN allocation and link reservations");
  const validTermsInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:termsPo.id,supplierInvoiceNumber:"TERMS-VALID-INV-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:20,freightAmount:0,otherLandedCost:0,lines:[
    {medicineId,batchNumber:"TERMS-BATCH-A",expiryDate:"2028-12-31",quantity:1,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"},
    {medicineId,batchNumber:"TERMS-BATCH-B",expiryDate:"2029-12-31",quantity:1,freeQuantity:0,purchaseRate:10,mrp:20,discountPct:0,schemeAmount:0,gstRate:0,hsnCode:"300490"}
  ]});
  const validTermsInvoiceText=await validTermsInvoiceResponse.text();assert.equal(validTermsInvoiceResponse.status(),200,"F-224 repeated medicine invoice with matching PO terms is saved: "+validTermsInvoiceText.slice(0,250));
  const validTermsInvoice=JSON.parse(validTermsInvoiceText);
  for(const termsGrn of termsGrns){
    const termsLinked=await post("/api/v1/pharmacy/procurement/invoices/"+validTermsInvoice.id+"/link-grn",{grnId:termsGrn.id});
    assert.equal(termsLinked.status(),200,"F-224 released GRN can be reallocated to valid replacement invoice");
  }
  const validTermsAllocations=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(allocated_quantity),0) AS quantity FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=$1",[validTermsInvoice.id]);
  check(validTermsAllocations.rows[0].n===2&&Number(validTermsAllocations.rows[0].quantity)===2,"F-224 repeated same-medicine invoice lines allocate independently by batch after cancelled reservation is released");
  const validTermsPost=await post("/api/v1/pharmacy/procurement/invoices/"+validTermsInvoice.id+"/post",{});
  const validTermsPostText=await validTermsPost.text();
  assert.equal(validTermsPost.status(),200,"F-224 repeated medicine invoice with matching PO terms and distinct batches posts: "+validTermsPostText.slice(0,250));


  const runLandedCostCase=async(label,quantities,rates,freight,other,expectedBasis,expectedFreight,expectedOther,expectedEffective)=>{
    const caseLines=quantities.map((quantity,i)=>({medicineId:i===0?medicineId:medicine2,quantity,freeQuantity:0,purchaseRate:rates[i],mrp:Math.max(20,rates[i]+10),discountPct:0,schemeAmount:0,gstRate:0,batchNumber:label+"-BATCH-"+i,expiryDate:"2028-12-31"}));
    const declared=quantities.reduce((sum,q,i)=>sum+q*rates[i],0)+freight+other;
    const invoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:label+"-INV-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:declared,freightAmount:freight,otherLandedCost:other,lines:caseLines});
    const invoiceText=await invoiceResponse.text();assert.equal(invoiceResponse.status(),200,label+" invoice draft saved: "+invoiceText.slice(0,250));
    const caseInvoice=JSON.parse(invoiceText);
    const grnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"DIRECT_INVOICE",supplierId,supplierInvoiceId:caseInvoice.id,lines:caseInvoice.lines.map((line,i)=>({supplierInvoiceLineId:line.id,receivedQuantity:quantities[i],freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:label+"-BATCH-"+i,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:Math.max(20,rates[i]+10)}))});
    const grnText=await grnResponse.text();assert.equal(grnResponse.status(),200,label+" direct invoice GRN saved: "+grnText.slice(0,250));
    const caseGrn=JSON.parse(grnText);
    for(const line of caseGrn.lines){
      const inspected=await put("/api/v1/pharmacy/procurement/grns/"+caseGrn.id+"/lines/"+line.id+"/inspection",{barcode:label+"-BC",batchNumber:line.batch_number,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:line.mrp,acceptedQuantity:line.received_quantity,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:label+" landed-cost inspection"});
      assert.equal(inspected.status(),200,label+" GRN line inspected");
    }
    const postedGrn=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+caseGrn.id+"/approve-and-post",{approve:true});
    assert.equal(postedGrn.status(),200,label+" GRN posted");
    const linked=await post("/api/v1/pharmacy/procurement/invoices/"+caseInvoice.id+"/link-grn",{grnId:caseGrn.id});
    assert.equal(linked.status(),200,label+" posted GRN linked to invoice");
    const postedInvoice=await post("/api/v1/pharmacy/procurement/invoices/"+caseInvoice.id+"/post",{});
    const postedText=await postedInvoice.text();assert.equal(postedInvoice.status(),200,label+" invoice posts: "+postedText.slice(0,250));
    const costResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+caseInvoice.id+"/landed-cost");
    assert.equal(costResponse.status(),200,label+" landed-cost allocation available");
    const allocations=(await costResponse.json()).allocations.sort((a,b)=>Number(a.purchase_line_id)-Number(b.purchase_line_id));
    check(allocations.length===2&&allocations.every((x,i)=>Math.abs(Number(x.freight_allocated)-expectedFreight[i])<0.001&&Math.abs(Number(x.other_cost_allocated)-expectedOther[i])<0.001),label+" allocates freight and other charges using "+expectedBasis+" weights: "+JSON.stringify(allocations.map(x=>({freight:x.freight_allocated,other:x.other_cost_allocated,basis:x.allocation_basis}))));
    check(allocations.every((x,i)=>Math.abs(Number(x.effective_cost_per_unit)-expectedEffective[i])<0.000001),label+" effective unit cost matches the expected landed cost for each line");
    return caseInvoice.id;
  };
  await runLandedCostCase("UNEQUAL-WEIGHT",[1,1],[10,30],10,5,"NET_LINE_VALUE",[2.5,7.5],[1.25,3.75],[13.75,41.25]);
  await runLandedCostCase("ZERO-VALUE-FALLBACK",[1,3],[0,0],10,5,"ACCEPTED_QUANTITY",[2.5,7.5],[1.25,3.75],[3.75,3.75]);
  await runLandedCostCase("ZERO-WEIGHT-LAST-LINE",[1,1],[10,0],0.01,0.01,"NET_LINE_VALUE",[0.01,0],[0.01,0],[10.02,0]);
  const cancelFixtureResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-F184-PARTIAL-CANCEL-"+Date.now(),supplierId,expectedDeliveryDate:"2027-01-25",termsConditions:"F-184 partial receipt cancellation acceptance",lines:[{medicineId,quantity:4,ptr:12.5,pts:10.5,batchNumber:"F184-PARTIAL-CANCEL-BATCH",freeQuantity:0,discountPct:0,schemeCode:"",schemeAmount:0,gstRate:5}]});
  const cancelFixtureText=await cancelFixtureResponse.text();assert.equal(cancelFixtureResponse.status(),200,"F-184 isolated partial-cancellation PO is created: "+cancelFixtureText.slice(0,250));
  const cancelFixture=JSON.parse(cancelFixtureText);
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+cancelFixture.id+"/submit",{})).status(),200,"F-184 cancellation fixture PO submits");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+cancelFixture.id+"/approve",{decision:"APPROVE"})).status(),200,"F-184 cancellation fixture PO is approved");
  const cancelGrnResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",orderId:cancelFixture.id,supplierId,lines:[{orderLineId:cancelFixture.lines[0].id,receivedQuantity:2,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:2,excessQuantity:0,batchNumber:"F184-PARTIAL-CANCEL-BATCH",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25.5}]});
  const cancelGrnText=await cancelGrnResponse.text();assert.equal(cancelGrnResponse.status(),200,"F-184 partial-cancellation GRN is created: "+cancelGrnText.slice(0,250));
  const cancelGrn=JSON.parse(cancelGrnText),cancelGrnLine=cancelGrn.lines[0];
  const cancelInspection=await put("/api/v1/pharmacy/procurement/grns/"+cancelGrn.id+"/lines/"+cancelGrnLine.id+"/inspection",{barcode:"F184-CANCEL-BC",batchNumber:"F184-PARTIAL-CANCEL-BATCH",manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:25.5,acceptedQuantity:2,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"F-184 partial receipt before cancellation"});
  assert.equal(cancelInspection.status(),200,"F-184 partial-cancellation GRN line inspection succeeds");
  assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+cancelGrn.id+"/approve-and-post",{approve:true})).status(),200,"F-184 partial-cancellation GRN posts accepted stock");
  const poBeforePartialCancel=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+cancelFixture.id)).json();
  check(poBeforePartialCancel.status==="PARTIALLY_RECEIVED"&&Number(poBeforePartialCancel.lines[0].received_quantity)===2&&Number(poBeforePartialCancel.lines[0].outstanding_quantity)===2,"F-184 fixture reaches a genuine partially received state with two units outstanding");
  const stockBeforePartialCancel=await pool.query("SELECT medicine_id,batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number='F184-PARTIAL-CANCEL-BATCH'",[sd.businessId,sd.branchId]);
  const ledgerBeforePartialCancel=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(debit),0) AS debit,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE supplier_id=$1",[supplierId]);
  const partialCancel=await post("/api/v1/pharmacy/procurement/orders/"+cancelFixture.id+"/cancel",{reason:"Supplier confirmed no further delivery; close remaining balance after accepted partial receipt"});
  const partialCancelText=await partialCancel.text();assert.equal(partialCancel.status(),200,"F-184 cancels only the remaining PO balance after posted partial receipt: "+partialCancelText.slice(0,300));
  const cancelledPo=JSON.parse(partialCancelText);
  check(cancelledPo.status==="CANCELLED"&&cancelledPo.lines.every(line=>Number(line.outstanding_quantity)===0),"F-184 cancellation closes all remaining PO line balances while retaining the cancelled state");
  check(Number(cancelledPo.lines[0].received_quantity)===2,"F-184 cancellation preserves previously received quantity");
  const stockAfterPartialCancel=await pool.query("SELECT medicine_id,batch_number,quantity_on_hand FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND batch_number='F184-PARTIAL-CANCEL-BATCH'",[sd.businessId,sd.branchId]);
  check(stockBeforePartialCancel.rowCount===1&&stockAfterPartialCancel.rowCount===1&&Number(stockBeforePartialCancel.rows[0].quantity_on_hand)===Number(stockAfterPartialCancel.rows[0].quantity_on_hand),"F-184 PO cancellation does not reverse stock already posted from its GRN");
  const ledgerAfterPartialCancel=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(debit),0) AS debit,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE supplier_id=$1",[supplierId]);
  check(ledgerBeforePartialCancel.rows[0].n===ledgerAfterPartialCancel.rows[0].n&&Number(ledgerBeforePartialCancel.rows[0].debit)===Number(ledgerAfterPartialCancel.rows[0].debit)&&Number(ledgerBeforePartialCancel.rows[0].credit)===Number(ledgerAfterPartialCancel.rows[0].credit),"F-184 PO cancellation does not create or reverse supplier payable ledger entries");
  const partialCancelHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+cancelFixture.id+"/history")).json();
  check(partialCancelHistory.some(x=>x.action==="CANCELLED"&&x.reason==="Supplier confirmed no further delivery; close remaining balance after accepted partial receipt"),"F-184 cancellation reason and decision are retained in PO audit history");
  check(partialCancelHistory.some(x=>x.action==="CANCELLED"&&auditState(x.before_state)?.status==="PARTIALLY_RECEIVED"&&auditState(x.after_state)?.status==="CANCELLED"&&Number(auditState(x.after_state)?.lines?.[0]?.outstanding_quantity)===0),"F-184/F-186 cancellation history preserves before/after PO and line balances");const db=await pool.query("SELECT status,revision_number,business_id,branch_id FROM pharmacy_purchase_requisitions WHERE id=$1",[id]);
 check(db.rowCount===1&&db.rows[0].status==="APPROVED"&&+db.rows[0].revision_number===2&&+db.rows[0].business_id===+sd.businessId&&+db.rows[0].branch_id===+sd.branchId,"approved requisition and branch ownership persisted");
 console.log("F-156-F166 focused requisition acceptance passed: "+checks+" assertions.");
}finally{await browser.close();await pool.end();}
