import {chromium} from "playwright";
import pg from "pg";
import assert from "node:assert/strict";
import {mkdir,readdir,readFile} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
const base=process.env.BASE_URL,second=process.env.SECOND_INSTANCE_URL;
const pool=new pg.Pool({connectionString:process.env.TEST_DB_URL});
const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1440,height:1000}});
const username="pr472admin",password="PR472-CI-Only!Pass2026";let checks=0;
const bugTestIds=[
 ["B1",["T4_fixed_scheme_split_partial_invoice_and_no_stacking"]],
 ["B2",["T2_buy10_get1_po_grn_invoice_partial_receipts"]],
 ["B4",["T12_indicative_margin_excludes_output_gst"]],
 ["B5",["T1_scheme_eligibility_by_transaction_date"]],
 ["B7",["T1_all_medicines_scheme_real_screen"]],
 ["B8",["T1_decimal_scheme_value_real_screen"]],
 ["B9",["T13_cost_analysis_two_supplier_comparison_real_screen"]],
 ["B10",["T1_zero_percent_scheme_rejected_on_save"]],
 ["B12",["T5_po_scheme_snapshot_survives_scheme_edit_and_end"]],
 ["B13",["T4_invoice_scheme_must_match_po_terms_at_posting"]],
 ["B14",["T4_invoice_scheme_and_manual_discount_rejected"]],
 ["B15",["B15_real_scheme_screen_displays_supplier_name_not_supplier_id","B15_real_landed_cost_screen_displays_medicine_name_not_medicine_id"]]
];
const check=(v,m)=>{assert.ok(v,m);checks++;console.log("PASS:",m);for(const [id,names] of bugTestIds)if(names.includes(m))console.log("PASS:",id);if(m.startsWith("B6 real screen"))console.log("PASS: B6");};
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
  const creatorSelfApproval=await post("/api/v1/pharmacy/procurement/payments/"+tamperedVoucher.id+"/approve-and-post",{approve:true});
  const creatorSelfApprovalText=await creatorSelfApproval.text();
  check(creatorSelfApproval.status()===409&&creatorSelfApprovalText.includes("creator cannot approve their own voucher"),"supplier payment maker-checker blocks the voucher creator from approving their own pending voucher");
  const selfApprovalState=await pool.query("SELECT status,approved_by FROM pharmacy_supplier_payment_vouchers WHERE id=$1",[tamperedVoucher.id]);
  check(selfApprovalState.rows[0].status==="PENDING_APPROVAL"&&selfApprovalState.rows[0].approved_by===null,"rejected payment self-approval leaves the voucher pending with no approver recorded");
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
  const roundingInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-ROUNDING-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:0.18,interState:false,lines:[0,1,2].map(()=>({medicineId,quantity:7,freeQuantity:0,purchaseRate:0.01,mrp:0.02,discountPct:7.5,discountAmount:0,schemeAmount:0,gstRate:5}))});
  const roundingInvoiceText=await roundingInvoiceResponse.text();assert.equal(roundingInvoiceResponse.status(),200,"fractional multi-line invoice is accepted using currency-rounded line calculations: "+roundingInvoiceText.slice(0,250));
  const roundingInvoice=JSON.parse(roundingInvoiceText);
  const roundingTotals=await pool.query("SELECT i.grand_total,COALESCE(SUM(l.amount),0) AS line_total,COALESCE(SUM(l.cgst_amount+l.sgst_amount+l.igst_amount),0) AS split_tax,COALESCE(SUM(l.taxable_value),0) AS taxable_total FROM pharmacy_purchase_invoices i JOIN pharmacy_purchase_lines l ON l.purchase_id=i.id WHERE i.id=$1 GROUP BY i.id",[roundingInvoice.id]);
  check(Number(roundingTotals.rows[0].grand_total)===0.18&&Number(roundingTotals.rows[0].line_total)===0.18,"invoice header grand total equals the sum of persisted two-decimal line amounts after per-line rounding");
  check(Number(roundingTotals.rows[0].split_tax)===0&&Number(roundingTotals.rows[0].taxable_total)===0.18,"CGST/SGST/IGST split exactly reconciles to rounded line tax without creating a one-paise split variance");
  const photographedInvoiceRows=[[12,28],[6,29.5],[20,18.25],[20,29.34],[31,28.5],[20,75],[10,25],[50,18.14],[20,51],[20,18],[40,20],[20,24],[20,28],[12,34.5],[20,49],[20,75],[20,22],[10,32],[30,53],[20,12.5]];
  const photographedInvoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-PHOTO-TOTAL-"+Date.now(),invoiceDate:"2026-11-13",supplierDeclaredGrandTotal:13720,interState:false,lines:photographedInvoiceRows.map(([quantity,purchaseRate])=>({medicineId,quantity,freeQuantity:0,purchaseRate,mrp:purchaseRate,discountPct:4.76,discountAmount:0,schemeAmount:0,gstRate:5}))});
  const photographedInvoiceText=await photographedInvoiceResponse.text();assert.equal(photographedInvoiceResponse.status(),200,"20-line photographed supplier invoice reconciles using line-level discount and CGST/SGST rounding: "+photographedInvoiceText.slice(0,250));
  const photographedInvoice=JSON.parse(photographedInvoiceText);
  const photographedTotals=await pool.query("SELECT i.grand_total,i.round_off_amount,i.supplier_declared_grand_total,i.subtotal,i.discount_total,i.tax_total,COALESCE(SUM(l.amount),0) AS line_total,COALESCE(SUM(l.cgst_amount),0) AS cgst_total,COALESCE(SUM(l.sgst_amount),0) AS sgst_total FROM pharmacy_purchase_invoices i JOIN pharmacy_purchase_lines l ON l.purchase_id=i.id WHERE i.id=$1 GROUP BY i.id",[photographedInvoice.id]);
  const photoTotals=photographedTotals.rows[0];
  check(Number(photoTotals.subtotal)===13719.30&&Number(photoTotals.discount_total)===653.03&&Number(photoTotals.tax_total)===653.34,"20-line invoice matches the photographed subtotal, per-line 4.76% discount and separate CGST/SGST tax summary");
  check(Number(photoTotals.line_total)===13719.61&&Number(photoTotals.cgst_total)===326.67&&Number(photoTotals.sgst_total)===326.67,"20-line persisted amounts and split GST reconcile to ₹13,719.61 before supplier round-off");
  check(Number(photoTotals.round_off_amount)===0.39&&Number(photoTotals.grand_total)===13720&&Number(photoTotals.supplier_declared_grand_total)===13720,"₹0.39 supplier round-off is stored explicitly and reconciles the calculated amount to the printed ₹13,720.00 grand total");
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
   const pr472GeneratedJpegDataUrl=await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=1;canvas.height=1;const context=canvas.getContext("2d");context.fillStyle="#ff0000";context.fillRect(0,0,1,1);return canvas.toDataURL("image/jpeg");});
   const jpegBytes=Buffer.from(pr472GeneratedJpegDataUrl.split(",")[1],"base64");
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
  const dateBoundSchemeCode="T1-DATE-BOUND-"+Date.now();
  const dateBoundScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:dateBoundSchemeCode,schemeName:"PO date eligibility snapshot",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2026-01-01",validTo:"2026-01-31",promotionSource:"MANUFACTURER"});
  assert.equal(dateBoundScheme.status(),200,"T1 date-bound scheme fixture is created");
  const dateBoundPoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T1-DATE-PO-"+Date.now(),orderDate:"2026-01-30",lines:[{medicineId,quantity:1,ptr:100,discountPct:0,schemeCode:dateBoundSchemeCode,schemeAmount:0,gstRate:0}]});
  assert.equal(dateBoundPoResponse.status(),200,"T1 PO dated inside the scheme validity window is eligible");
  const dateBoundPo=await dateBoundPoResponse.json();
  const b5AmendAfterExpiry=await put("/api/v1/pharmacy/procurement/orders/"+dateBoundPo.id,{expectedDeliveryDate:"2027-02-15",termsConditions:"B5 amendment after scheme expiry",reason:"Retain scheme eligibility from saved PO order date",lines:[{medicineId,quantity:1,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:dateBoundSchemeCode,schemeAmount:0,gstRate:0}]});
  const b5AmendText=await b5AmendAfterExpiry.text();
  check(b5AmendAfterExpiry.status()===200&&JSON.parse(b5AmendText).lines[0].scheme_code===dateBoundSchemeCode,"B5_po_amend_uses_saved_order_date_after_scheme_valid_to");
  const dateBoundPoInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:dateBoundPo.id,supplierInvoiceNumber:"T1-DATE-PO-INV-"+Date.now(),invoiceDate:"2026-02-03",supplierDeclaredGrandTotal:95,lines:[{medicineId,quantity:1,purchaseRate:100,mrp:120,discountPct:0,schemeCode:dateBoundSchemeCode,schemeAmount:0,gstRate:0}]});
  const dateBoundDirectInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"T1-DATE-DIRECT-INV-"+Date.now(),invoiceDate:"2026-02-03",supplierDeclaredGrandTotal:100,lines:[{medicineId,quantity:1,purchaseRate:100,mrp:120,discountPct:0,schemeCode:dateBoundSchemeCode,schemeAmount:0,gstRate:0}]});
  check(dateBoundPoInvoice.status()===200&&Number((await dateBoundPoInvoice.json()).lines[0].discount_pct)===5&&dateBoundDirectInvoice.status()===400,"T1_scheme_eligibility_by_transaction_date");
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
  const manualFreePo=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T4-MANUAL-FREE-PO-"+Date.now(),lines:[{medicineId,quantity:1,ptr:100,freeQuantity:1,discountPct:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:0}]});
  check(manualFreePo.status()===400,"T4_fixed_scheme_split_partial_invoice_and_no_stacking");
  const manualFreeInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"T4-MANUAL-FREE-INV-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:100,lines:[{medicineId,quantity:1,freeQuantity:1,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:0}]});
  check(manualFreeInvoice.status()===400,"T4_fixed_scheme_split_partial_invoice_and_no_stacking");
  const fixedPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-FIXED-SCHEME-"+Date.now(),supplierId,termsConditions:"Fixed discount line-basis acceptance",lines:[{medicineId,quantity:10,ptr:12.5,discountPct:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:5}]});
  assert.equal(fixedPoResponse.status(),200,"eligible fixed scheme is applied to a purchase order line");
  const fixedPo=await fixedPoResponse.json();
  check(fixedPo.lines.length===1&&+fixedPo.lines[0].ordered_quantity===10&&+fixedPo.lines[0].scheme_amount===2,"F-233 fixed discount of ₹2 is applied once to the 10-unit purchase line, not multiplied by quantity");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+fixedPo.id+"/cancel",{reason:"Fixed discount acceptance fixture cleanup"})).status(),200,"fixed scheme acceptance fixture order is cancelled");
  const fixedTaxScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-FIXED-TAX-"+Date.now(),schemeName:"Fixed discount tax base",schemeType:"FIXED_DISCOUNT",discountValue:100,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(fixedTaxScheme.status(),200);const fixedTaxCode=(await fixedTaxScheme.json()).scheme_code;
  const fixedTaxPoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-FIXED-TAX-"+Date.now(),orderDate:"2027-01-02",lines:[{medicineId,quantity:10,ptr:100,schemeCode:fixedTaxCode,schemeAmount:0,discountPct:0,freeQuantity:0,gstRate:5}]});
  assert.equal(fixedTaxPoResponse.status(),200,"B3 fixed scheme PO is created");const fixedTaxPo=await fixedTaxPoResponse.json();
  check(Math.abs(Number(fixedTaxPo.tax_total)-45)<0.001&&Math.abs(Number(fixedTaxPo.expected_total)-945)<0.001,"B3 PO creation computes ₹45 GST on ₹900 taxable value after ₹100 fixed scheme discount");
  const fixedTaxAmend=await put("/api/v1/pharmacy/procurement/orders/"+fixedTaxPo.id,{reason:"Verify fixed scheme tax after amendment",orderDate:"2027-01-02",lines:[{medicineId,quantity:10,ptr:100,schemeCode:fixedTaxCode,schemeAmount:0,discountPct:0,freeQuantity:0,gstRate:5}]});
  assert.equal(fixedTaxAmend.status(),200,"B3 fixed scheme PO amendment succeeds");
  const fixedTaxAmended=await fixedTaxAmend.json();check(Math.abs(Number(fixedTaxAmended.tax_total)-45)<0.001&&Math.abs(Number(fixedTaxAmended.expected_total)-945)<0.001,"B3 PO amendment preserves ₹45 GST and ₹945 total after fixed scheme discount");
  await post("/api/v1/pharmacy/procurement/orders/"+fixedTaxPo.id+"/cancel",{reason:"B3 tax fixture cleanup"});
  const splitFixedScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-SPLIT-FIXED-"+Date.now(),schemeName:"Split fixed discount",schemeType:"FIXED_DISCOUNT",discountValue:100,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(splitFixedScheme.status(),200);const splitFixedCode=(await splitFixedScheme.json()).scheme_code;
  const splitFixedPoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-SPLIT-FIXED-PO-"+Date.now(),orderDate:"2027-01-02",lines:[{medicineId,quantity:10,ptr:100,schemeCode:splitFixedCode,schemeAmount:0,discountPct:0,freeQuantity:0,gstRate:0}]});
  assert.equal(splitFixedPoResponse.status(),200);const splitFixedPo=await splitFixedPoResponse.json();
  const splitInvoiceOne=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:splitFixedPo.id,supplierInvoiceNumber:"PR472-SPLIT-INV-1-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:450,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:100,mrp:120,discountPct:0,schemeAmount:0,schemeCode:splitFixedCode,gstRate:0}]});
  assert.equal(splitInvoiceOne.status(),200,"B1 first partial invoice is accepted");const splitOne=await splitInvoiceOne.json();
  const splitInvoiceTwo=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:splitFixedPo.id,supplierInvoiceNumber:"PR472-SPLIT-INV-2-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:450,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:100,mrp:120,discountPct:0,schemeAmount:0,schemeCode:splitFixedCode,gstRate:0}]});
  assert.equal(splitInvoiceTwo.status(),200,"B1 second partial invoice is accepted");const splitTwo=await splitInvoiceTwo.json();
  check(Number(splitOne.lines[0].scheme_amount)===50&&Number(splitTwo.lines[0].scheme_amount)===50&&Number(splitOne.grand_total)+Number(splitTwo.grand_total)===900&&wrongTypeSchemeResponse.status()===400,"T4_fixed_scheme_split_partial_invoice_and_no_stacking");
  const buyPartialScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-PARTIAL-BUY10-"+Date.now(),schemeName:"Buy ten get one across receipts",schemeType:"BUY_X_GET_Y",buyQuantity:10,freeQuantity:1,discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(buyPartialScheme.status(),200);const buyPartialCode=(await buyPartialScheme.json()).scheme_code;
  const buyPartialPoResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-PARTIAL-BUY10-PO-"+Date.now(),orderDate:"2027-01-02",lines:[{medicineId,quantity:10,ptr:100,schemeCode:buyPartialCode,schemeAmount:0,discountPct:0,freeQuantity:0,gstRate:0}]});
  assert.equal(buyPartialPoResponse.status(),200);const buyPartialPo=await buyPartialPoResponse.json();
  const buyPartialInv1=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:buyPartialPo.id,supplierInvoiceNumber:"PR472-PARTIAL-BUY10-INV1-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:500,lines:[{medicineId,quantity:5,freeQuantity:0,purchaseRate:100,mrp:120,discountPct:0,schemeAmount:0,schemeCode:buyPartialCode,gstRate:0}]});
  const buyPartialInv2=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:buyPartialPo.id,supplierInvoiceNumber:"PR472-PARTIAL-BUY10-INV2-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:500,lines:[{medicineId,quantity:5,freeQuantity:1,purchaseRate:100,mrp:120,discountPct:0,schemeAmount:0,schemeCode:buyPartialCode,gstRate:0}]});
  check(buyPartialInv1.status()===200&&buyPartialInv2.status()===200&&Number((await buyPartialInv2.json()).lines[0].free_quantity)===1,"T2_buy10_get1_po_grn_invoice_partial_receipts");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+buyPartialPo.id+"/submit",{})).status(),200,"T2 Buy 10 Get 1 partial PO submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+buyPartialPo.id+"/approve",{decision:"APPROVE"})).status(),200,"T2 Buy 10 Get 1 partial PO approved");
  const buyPartialBatchA="T2-BUY10-A-"+Date.now(),buyPartialBatchB="T2-BUY10-B-"+Date.now();
  const buyPartialGrnOneResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:buyPartialPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:buyPartialPo.lines[0].id,receivedQuantity:5,freeQuantity:0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:5,excessQuantity:0,batchNumber:buyPartialBatchA,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:120}]});
  const buyPartialGrnOneText=await buyPartialGrnOneResponse.text();assert.equal(buyPartialGrnOneResponse.status(),200,"T2 first partial GRN accepted: "+buyPartialGrnOneText.slice(0,200));
  const buyPartialGrnOne=JSON.parse(buyPartialGrnOneText),buyPartialGrnOneLine=buyPartialGrnOne.lines[0];
  assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+buyPartialGrnOne.id+"/lines/"+buyPartialGrnOneLine.id+"/inspection",{barcode:"T2-A",batchNumber:buyPartialBatchA,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:120,acceptedQuantity:5,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"First partial Buy 10 Get 1 receipt"})).status(),200,"T2 first partial GRN inspected");
  assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+buyPartialGrnOne.id+"/approve-and-post",{approve:true})).status(),200,"T2 first partial GRN posted");
  const buyPartialGrnTwoResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:buyPartialPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:buyPartialPo.lines[0].id,receivedQuantity:5,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:buyPartialBatchB,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:120}]});
  const buyPartialGrnTwoText=await buyPartialGrnTwoResponse.text();assert.equal(buyPartialGrnTwoResponse.status(),200,"T2 second partial GRN accepted: "+buyPartialGrnTwoText.slice(0,200));
  const buyPartialGrnTwo=JSON.parse(buyPartialGrnTwoText),buyPartialGrnTwoLine=buyPartialGrnTwo.lines[0];
  assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+buyPartialGrnTwo.id+"/lines/"+buyPartialGrnTwoLine.id+"/inspection",{barcode:"T2-B",batchNumber:buyPartialBatchB,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:120,acceptedQuantity:5,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"Second partial Buy 10 Get 1 receipt"})).status(),200,"T2 second partial GRN inspected");
  assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+buyPartialGrnTwo.id+"/approve-and-post",{approve:true})).status(),200,"T2 second partial GRN posted");
  const buyPartialStock=await pool.query("SELECT COALESCE(SUM(quantity_in),0) AS qty FROM pharmacy_stock_ledger WHERE reference_type='GRN' AND reference_id=ANY($1::bigint[])",[[buyPartialGrnOne.id,buyPartialGrnTwo.id]]);
  check(Number(buyPartialStock.rows[0].qty)===11&&Number(buyPartialPo.lines[0].free_quantity)===1,"T2_buy10_get1_po_grn_invoice_partial_receipts");
  const zeroPercentScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-ZERO-PCT-"+Date.now(),schemeName:"Invalid zero percentage",schemeType:"PERCENT_DISCOUNT",discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  check(zeroPercentScheme.status()===400,"T1_zero_percent_scheme_rejected_on_save");
  const overlengthSchemeCode="X".repeat(41);
  const overlengthScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:overlengthSchemeCode,schemeName:"Overlength scheme code must be rejected",schemeType:"PERCENT_DISCOUNT",discountValue:5,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  const overlengthSchemeText=await overlengthScheme.text();
  check(overlengthScheme.status()===400&&overlengthSchemeText.includes("Scheme code must be 40 characters or fewer"),"C2_scheme_code_over_40_returns_clear_400_validation");
  const overlengthPo=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"C2-LONG-CODE-"+Date.now(),lines:[{medicineId,quantity:1,ptr:10,schemeCode:overlengthSchemeCode,discountPct:0,schemeAmount:0,gstRate:0}]});
  const overlengthPoText=await overlengthPo.text();
  check(overlengthPo.status()===400&&overlengthPoText.includes("Supplier scheme code must be 40 characters or fewer"),"C2_po_scheme_code_over_40_returns_clear_400_validation");
  const overlengthInvoiceNumber="I".repeat(41);
  const overlengthInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:overlengthInvoiceNumber,invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,purchaseRate:10,mrp:15,discountPct:0,gstRate:0}]});
  const overlengthInvoiceText=await overlengthInvoice.text();
  check(overlengthInvoice.status()===400&&overlengthInvoiceText.includes("Supplier invoice number must be 40 characters or fewer"),"C2_invoice_number_over_40_returns_clear_400_validation");
  const schemeTypes=[
   {type:"PERCENT_DISCOUNT",value:4.76,buy:0,free:0,expected:95.24,expectedFree:0},
   {type:"FIXED_DISCOUNT",value:2,buy:0,free:0,expected:98,expectedFree:0},
   {type:"BUY_X_GET_Y",value:0,buy:5,free:1,expected:100,expectedFree:2},
   {type:"FREE_QUANTITY",value:0,buy:5,free:1,expected:100,expectedFree:2},
   {type:"BONUS_STOCK",value:0,buy:5,free:1,expected:100,expectedFree:2}
  ];
  for(const spec of schemeTypes){
   const code="T1-"+spec.type+"-"+Date.now();
   const created=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:code,schemeName:"All scheme types "+spec.type,schemeType:spec.type,buyQuantity:spec.buy,freeQuantity:spec.free,discountValue:spec.value,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
   assert.equal(created.status(),200,"T1 "+spec.type+" scheme master created");
   const poResponse=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T1-"+spec.type.slice(0,3)+"-"+Date.now(),lines:[{medicineId,quantity:10,ptr:10,freeQuantity:0,discountPct:0,schemeAmount:0,schemeCode:code,gstRate:0}]});
   const poText=await poResponse.text();assert.equal(poResponse.status(),200,"T1 "+spec.type+" applies to PO: "+poText.slice(0,200));
   const poData=JSON.parse(poText);check(Number(poData.lines[0].free_quantity)===spec.expectedFree,"T1 "+spec.type+" PO free quantity matches its entitlement");
   const invoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"T1-"+spec.type.slice(0,3)+"-"+Date.now(),invoiceDate:"2026-12-31",supplierDeclaredGrandTotal:spec.expected,lines:[{medicineId,quantity:10,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,schemeAmount:0,schemeCode:code,gstRate:0}]});
   const invoiceText=await invoice.text();assert.equal(invoice.status(),200,"T1 "+spec.type+" applies to invoice: "+invoiceText.slice(0,200));
   const invoiceData=JSON.parse(invoiceText);check(Number(invoiceData.lines[0].free_quantity)===spec.expectedFree,"T1 "+spec.type+" invoice free quantity matches its entitlement");
   await post("/api/v1/pharmacy/procurement/orders/"+poData.id+"/cancel",{reason:"T1 scheme type fixture cleanup"});
  }
  const wrongSupplierScheme=await post("/api/v1/pharmacy/procurement/orders",{supplierId:supplierId+999999,orderNumber:"PR472-WRONG-SUP-"+Date.now(),lines:[{medicineId,quantity:1,ptr:10,schemeCode:percentSchemeCode,discountPct:0,schemeAmount:0,gstRate:0}]});
  check(wrongSupplierScheme.status()>=400,"T1 scheme use with a supplier other than the scheme owner is rejected");
  const buy10Get1=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId,schemeCode:"PR472-BUY10GET1-"+Date.now(),schemeName:"Buy ten get one",schemeType:"BUY_X_GET_Y",buyQuantity:10,freeQuantity:1,discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
  assert.equal(buy10Get1.status(),200);const buy10Code=(await buy10Get1.json()).scheme_code;
  const underThreshold=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-BUY10-UNDER-"+Date.now(),lines:[{medicineId,quantity:9,ptr:10,schemeCode:buy10Code,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
  check(underThreshold.status()===400,"T2 Buy 10 Get 1 rejects a PO quantity of 9 below the qualifying threshold");
  for(const [paid,free] of [[10,1],[25,2],[100,10]]){
   const response=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"PR472-BUY10-"+paid+"-"+Date.now(),lines:[{medicineId,quantity:paid,ptr:10,schemeCode:buy10Code,freeQuantity:0,discountPct:0,schemeAmount:0,gstRate:0}]});
   const data=await response.json();assert.equal(response.status(),200,"T2 Buy 10 Get 1 accepts "+paid);check(Number(data.lines[0].free_quantity)===free,"T2 Buy 10 Get 1 maps "+paid+" paid units to "+free+" free units");
   await post("/api/v1/pharmacy/procurement/orders/"+data.id+"/cancel",{reason:"T2 threshold fixture cleanup"});
  }





 const bonusSchemeCode="PR472-BONUS-"+Date.now();
 const bonusSchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:medicine2,schemeCode:bonusSchemeCode,schemeName:"Bonus stock two free for ten",schemeType:"BONUS_STOCK",buyQuantity:5,freeQuantity:1,discountValue:0,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
 assert.equal(bonusSchemeResponse.status(),200,"BONUS_STOCK supplier scheme is created");
 const bonusPoResponse=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-BONUS-STOCK-"+Date.now(),supplierId,termsConditions:"Bonus stock end-to-end acceptance",lines:[{medicineId:medicine2,quantity:10,ptr:100,freeQuantity:0,discountPct:0,schemeCode:bonusSchemeCode,schemeAmount:0,gstRate:0}]});
 const bonusPoText=await bonusPoResponse.text();assert.equal(bonusPoResponse.status(),200,"BONUS_STOCK scheme is applied to a purchase order: "+bonusPoText.slice(0,250));
 const bonusPo=JSON.parse(bonusPoText),bonusPoLine=bonusPo.lines[0];
 check(Number(bonusPoLine.ordered_quantity)===10&&Number(bonusPoLine.free_quantity)===2,"F-238 BONUS_STOCK calculates two free units for ten paid units");
 check(Number(bonusPo.expected_total)===1000&&Number(bonusPoLine.free_quantity)*100===200,"T3_bonus_stock_payable_stock_and_benefit_once");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+bonusPo.id+"/submit",{})).status(),200,"BONUS_STOCK purchase order submitted");
 assert.equal((await post("/api/v1/pharmacy/procurement/orders/"+bonusPo.id+"/approve",{decision:"APPROVE"})).status(),200,"BONUS_STOCK purchase order approved");
 const bonusBatch="BONUS-STOCK-"+Date.now();
 const bonusGrnOneResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:bonusPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:bonusPoLine.id,receivedQuantity:4,freeQuantity:1,rejectedQuantity:0,damagedQuantity:0,shortQuantity:6,excessQuantity:0,batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:250}]});
 const bonusGrnOneText=await bonusGrnOneResponse.text();assert.equal(bonusGrnOneResponse.status(),200,"F-195 first partial GRN records four paid and one free unit: "+bonusGrnOneText.slice(0,250));
 const bonusGrnOne=JSON.parse(bonusGrnOneText),bonusGrnOneLine=bonusGrnOne.lines[0];
 assert.equal((await put("/api/v1/pharmacy/procurement/grns/"+bonusGrnOne.id+"/lines/"+bonusGrnOneLine.id+"/inspection",{barcode:"BONUS-BC-1",batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:250,acceptedQuantity:4,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:"First partial bonus receipt"})).status(),200,"F-195 first partial free receipt inspection accepted");
 assert.equal((await postAsApprover("/api/v1/pharmacy/procurement/grns/"+bonusGrnOne.id+"/approve-and-post",{approve:true})).status(),200,"F-195 first partial free receipt posted");
 const bonusOverFreeResponse=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId:bonusPo.id,coldChainStatus:"MAINTAINED",lines:[{orderLineId:bonusPoLine.id,receivedQuantity:6,freeQuantity:2,rejectedQuantity:0,damagedQuantity:0,shortQuantity:0,excessQuantity:0,batchNumber:bonusBatch,manufacturingDate:"2026-01-01",expiryDate:"2028-12-31",mrp:250}]});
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
 const registeredAmendedScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:"AMENDED-SCHEME",schemeName:"Invoice scheme profitability fixture",schemeType:"FIXED_DISCOUNT",discountValue:3,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
 assert.equal(registeredAmendedScheme.status(),200,"AMENDED-SCHEME is registered before PO amendment and invoice use");

 const manualDiscountOrder=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-B11-MANUAL-"+Date.now(),supplierId,termsConditions:"B11 fixed manual discount acceptance",lines:[{medicineId:estimateMedicineId,quantity:10,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:50,schemeCode:"",schemeAmount:0,gstRate:5,batchNumber:"B11-MANUAL"}]});
 const manualDiscountOrderText=await manualDiscountOrder.text();assert.equal(manualDiscountOrder.status(),200,"B11 purchase order saves a manual fixed discount: "+manualDiscountOrderText.slice(0,250));
 const manualDiscountPo=JSON.parse(manualDiscountOrderText),manualDiscountPoLine=await pool.query("SELECT discount_amount,line_total FROM pharmacy_purchase_order_lines WHERE order_id=$1",[manualDiscountPo.id]);
 check(manualDiscountPoLine.rowCount===1&&Number(manualDiscountPoLine.rows[0].discount_amount)===50&&Number(manualDiscountPoLine.rows[0].line_total)===997.5,"B11 PO persists Rs 50 discount on 10 x Rs 100 and calculates Rs 997.50 including GST");
 const manualInvoice1=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:manualDiscountPo.id,supplierInvoiceNumber:"B11-PART-1-"+Date.now(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:498.75,invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,lines:[{medicineId:estimateMedicineId,quantity:5,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
 const manualInvoice1Text=await manualInvoice1.text();assert.equal(manualInvoice1.status(),200,"B11 first partial invoice applies half of the PO manual discount: "+manualInvoice1Text.slice(0,250));
 const manualInvoice1Id=Number(JSON.parse(manualInvoice1Text).id);
 const manualInvoice2=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:manualDiscountPo.id,supplierInvoiceNumber:"B11-PART-2-"+Date.now(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:498.75,invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,lines:[{medicineId:estimateMedicineId,quantity:5,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
 const manualInvoice2Text=await manualInvoice2.text();assert.equal(manualInvoice2.status(),200,"B11 second partial invoice receives the remaining PO manual discount: "+manualInvoice2Text.slice(0,250));
 const manualInvoice2Id=Number(JSON.parse(manualInvoice2Text).id);
 const manualInvoiceDiscounts=await pool.query("SELECT p.grand_total,p.round_off_amount,pl.purchase_id,pl.discount_amount,pl.line_total FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices p ON p.id=pl.purchase_id WHERE pl.purchase_id IN ($1,$2) ORDER BY pl.purchase_id",[manualInvoice1Id,manualInvoice2Id]);
 console.log("B11 partial invoice persisted rows: "+JSON.stringify(manualInvoiceDiscounts.rows));check(manualInvoiceDiscounts.rowCount===2&&manualInvoiceDiscounts.rows.every(x=>Number(x.discount_amount)===25&&Number(x.line_total)===498.76&&Number(x.grand_total)===498.75&&Number(x.round_off_amount)===-0.01)&&manualInvoiceDiscounts.rows.reduce((sum,x)=>sum+Number(x.discount_amount),0)===50,"T4_po_manual_fixed_discount_amount_and_partial_invoice_split");

 const b12SchemeCode="B12-PERCENT-"+Date.now();
 const b12SchemeResponse=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:b12SchemeCode,schemeName:"PO snapshot percent scheme",schemeType:"PERCENT_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:5,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
 const b12Scheme=await b12SchemeResponse.json();assert.equal(b12SchemeResponse.status(),200,"B12 five-percent scheme fixture is registered");
 const b12Po1Response=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-B12-EDIT-"+Date.now(),supplierId,termsConditions:"B12 scheme edit snapshot",lines:[{medicineId:estimateMedicineId,quantity:10,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:b12SchemeCode,schemeAmount:0,gstRate:5}]});
 const b12Po1=await b12Po1Response.json();assert.equal(b12Po1Response.status(),200,"B12 PO snapshots five-percent scheme before master edit");
 const b12Po2Response=await post("/api/v1/pharmacy/procurement/orders",{orderNumber:"PO-B12-END-"+Date.now(),supplierId,termsConditions:"B12 scheme end snapshot",lines:[{medicineId:estimateMedicineId,quantity:10,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:b12SchemeCode,schemeAmount:0,gstRate:5}]});
 const b12Po2=await b12Po2Response.json();assert.equal(b12Po2Response.status(),200,"B12 second PO snapshots five-percent scheme before master end");
 const b12Edit=await put("/api/v1/pharmacy/procurement/schemes/"+b12Scheme.id,{schemeName:"PO snapshot percent scheme edited",supplierId,medicineId:estimateMedicineId,schemeType:"PERCENT_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:6,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR",reason:"Supplier changed current promotion to six percent"});
 assert.equal(b12Edit.status(),200,"B12 supplier scheme can be edited after purchase orders snapshot the five-percent terms");
 const b12InvoiceAfterEdit=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:b12Po1.id,supplierInvoiceNumber:"B12-EDIT-INV-"+Date.now(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:997.5,invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,lines:[{medicineId:estimateMedicineId,quantity:10,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:b12SchemeCode,schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
 const b12InvoiceAfterEditText=await b12InvoiceAfterEdit.text();assert.equal(b12InvoiceAfterEdit.status(),200,"B12 linked invoice still applies PO five-percent terms after scheme master is edited: "+b12InvoiceAfterEditText.slice(0,250));
 const b12End=await post("/api/v1/pharmacy/procurement/schemes/"+b12Scheme.id+"/end",{reason:"Supplier ended the current promotion"});
 assert.equal(b12End.status(),200,"B12 supplier scheme can be ended after another purchase order snapshots it");
 const b12InvoiceAfterEnd=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:b12Po2.id,supplierInvoiceNumber:"B12-END-INV-"+Date.now(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:997.5,invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,lines:[{medicineId:estimateMedicineId,quantity:10,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:b12SchemeCode,schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
 const b12InvoiceAfterEndText=await b12InvoiceAfterEnd.text();assert.equal(b12InvoiceAfterEnd.status(),200,"B12 linked invoice still applies PO five-percent terms after scheme master is ended: "+b12InvoiceAfterEndText.slice(0,250));
 const b12SnapshotRows=await pool.query("SELECT pl.discount_pct,pl.scheme_promotion_source_snapshot FROM pharmacy_purchase_lines pl WHERE pl.purchase_id IN ($1,$2) ORDER BY pl.purchase_id",[Number(JSON.parse(b12InvoiceAfterEditText).id),Number(JSON.parse(b12InvoiceAfterEndText).id)]);
 check(b12SnapshotRows.rowCount===2&&b12SnapshotRows.rows.every(x=>Number(x.discount_pct)===5&&x.scheme_promotion_source_snapshot==="MANUFACTURER"),"T5_scheme_source_and_historical_snapshot_after_edit");
  check(b12SnapshotRows.rowCount===2&&b12SnapshotRows.rows.every(x=>Number(x.discount_pct)===5&&x.scheme_promotion_source_snapshot==="MANUFACTURER"),"T5_po_scheme_snapshot_survives_scheme_edit_and_end");
 check(b12SnapshotRows.rowCount===2&&b12SnapshotRows.rows.every(x=>Number(x.discount_pct)===5&&x.scheme_promotion_source_snapshot==="MANUFACTURER"),"T5_po_scheme_snapshot_survives_scheme_edit_and_end");

 const t4SchemeCode="T4-PO-MANUAL-SCHEME-"+Date.now();
 const t4Scheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:t4SchemeCode,schemeName:"T4 PO manual discount conflict",schemeType:"FIXED_DISCOUNT",discountValue:2,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"});
 assert.equal(t4Scheme.status(),200,"T4 PO conflict scheme fixture is registered");
 const t4PoCreate=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T4-PO-CREATE-CONFLICT-"+Date.now(),lines:[{medicineId:estimateMedicineId,quantity:1,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:5,schemeCode:t4SchemeCode,schemeAmount:2,gstRate:5}]});
 const t4PoCreateText=await t4PoCreate.text();
 check(t4PoCreate.status()===400&&t4PoCreateText.includes("Manual Discount Amount cannot be combined with a supplier scheme"),"T4_po_create_scheme_and_manual_discount_rejected");
 const t4PoAmendBase=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T4-PO-AMEND-BASE-"+Date.now(),lines:[{medicineId:estimateMedicineId,quantity:1,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:5}]});
 const t4PoAmendBaseText=await t4PoAmendBase.text();assert.equal(t4PoAmendBase.status(),200,"T4 PO amendment base order is created");
 const t4PoAmend=await put("/api/v1/pharmacy/procurement/orders/"+JSON.parse(t4PoAmendBaseText).id,{expectedDeliveryDate:"2027-02-20",termsConditions:"T4 conflict amendment",reason:"Reject incompatible supplier scheme and manual discount",lines:[{medicineId:estimateMedicineId,quantity:1,ptr:100,pts:100,freeQuantity:0,discountPct:0,discountAmount:5,schemeCode:t4SchemeCode,schemeAmount:2,gstRate:5}]});
 const t4PoAmendText=await t4PoAmend.text();
 check(t4PoAmend.status()===400&&t4PoAmendText.includes("Manual Discount Amount cannot be combined with a supplier scheme"),"T4_po_amend_scheme_and_manual_discount_rejected");

 const b14Invoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"B14-MANUAL-AND-SCHEME-"+Date.now(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:100,lines:[{medicineId:estimateMedicineId,quantity:1,purchaseRate:100,mrp:150,discountPct:0,discountAmount:5,schemeCode:"AMENDED-SCHEME",schemeAmount:0,gstRate:5}]});
 const b14Text=await b14Invoice.text();check(b14Invoice.status()===400&&b14Text.includes("Manual Discount Amount cannot be combined"),"T4_invoice_scheme_and_manual_discount_rejected");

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
  check(badInvoiceDate.status()===400,"F-208 malformed calendar invoice date returns a controlled validation error");
  const badSupplierGstin=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"PR472-BAD-GSTIN-"+Date.now(),invoiceDate:"2026-12-30",supplierGstin:"29INVALID",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,purchaseRate:10,mrp:15,gstRate:0}]});
  check(badSupplierGstin.status()===400,"F-209 malformed supplier GSTIN is rejected before invoice persistence");
  const invoiceDocCsrf=await csrf();
  const invoiceDocUpload=await page.request.post(base+"/api/v1/pharmacy/procurement/attachments",{multipart:{kind:"SUPPLIER_DOCUMENT",file:{name:"invoice-source.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\\nPR472 invoice attachment fixture\\n%%EOF")}},headers:{[invoiceDocCsrf.headerName]:invoiceDocCsrf.token}});
  assert.equal(invoiceDocUpload.status(),200,"F-211 supplier invoice PDF upload is accepted and stored");
  const invoiceDocument=await invoiceDocUpload.json();
  const invoiceNumber="M5-INV-"+Date.now();
  const overValueSchemeInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber+"-OVER-SCHEME",invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:0,lines:[{medicineId,quantity:1,purchaseRate:1,discountPct:0,schemeCode:fixedSchemeCode,schemeAmount:0,gstRate:0}]});
  const overValueSchemeMessage=await overValueSchemeInvoice.text();check(overValueSchemeInvoice.status()===400&&overValueSchemeMessage.includes("Combined percentage, fixed and scheme discounts cannot exceed the invoice line value"),"invoice intake rejects a fixed supplier scheme amount greater than the medicine line value");
  const invoiceSchemeCode="PR472-INVOICE-SCHEME-"+Date.now();
  const invoiceScheme=await post("/api/v1/pharmacy/procurement/schemes",{supplierId,medicineId:estimateMedicineId,schemeCode:invoiceSchemeCode,schemeName:"Invoice line fixed discount acceptance",schemeType:"FIXED_DISCOUNT",buyQuantity:0,freeQuantity:0,discountValue:3,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"MANUFACTURER"});
  assert.equal(invoiceScheme.status(),200,"invoice-specific fixed scheme is registered for the invoice medicine");
  const wrongPoSchemeCode=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:invoiceNumber+"-WRONG-SCHEME",invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:101.28,lines:[{medicineId:estimateMedicineId,quantity:5,purchaseRate:13,mrp:30,schemeCode:invoiceSchemeCode,schemeAmount:3,gstRate:5}]});
  const wrongPoSchemeText=await wrongPoSchemeCode.text();check(wrongPoSchemeCode.status()===400&&wrongPoSchemeText.includes("Invoice scheme code must match"),"B13_invoice_scheme_code_must_match_po_line_at_intake");
  const invoiceMismatch=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:invoiceNumber+"-BAD",invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:99.49,freightAmount:25,otherLandedCost:10,lines:[{medicineId:estimateMedicineId,batchNumber:"GRN-MULTI-BATCH-1",expiryDate:"2028-12-31",quantity:5,freeQuantity:0,purchaseRate:13,mrp:30,discountPct:0,schemeCode:"AMENDED-SCHEME",schemeAmount:0,gstRate:5,hsnCode:"300490"}]});check(invoiceMismatch.status()===400,"F-221 supplier-declared invoice total mismatch is rejected before draft creation");
  const reviewedOcrPayload={reviewedManually:true,source:"PADDLEOCR",confidencePolicy:"ROW_LEVEL_ONLY_MANUAL_CONFIRMATION_REQUIRED",raw:{extracted:{supplierGstin:null,supplierGstinRawCandidate:"J0AOAPXZI5OPIZH",supplierGstinConfidence:0.7973,supplierGstinConfidenceBasis:"PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED"}},correctedHeader:{supplierInvoiceNumber:invoiceNumber,invoiceDate:"2026-12-30",supplierGstin:"29ABCDE1234F1Z5",supplierDeclaredGrandTotal:101.28},correctedLines:[{medicineId:estimateMedicineId,medicineName:"Paracetamol 500mg",batchNumber:"FHYBY005",expiryDate:"2028-12-31",quantity:5,freeQuantity:0,purchaseRate:10,mrp:15,discountAmount:0,gstRate:5,hsnCode:"300490"}]};
  const invoiceResponse=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:reissuedPo.id,supplierInvoiceNumber:invoiceNumber,invoiceDate:"2026-12-30",supplierGstin:"29ABCDE1234F1Z5",invoiceKind:"TAX_INVOICE",placeOfSupply:"Karnataka",interState:false,freightAmount:25,otherLandedCost:10,supplierDeclaredGrandTotal:101.28,invoiceAttachmentId:Number(invoiceDocument.attachmentId),ocrPayload:reviewedOcrPayload,lines:[{medicineId:estimateMedicineId,batchNumber:"GRN-MULTI-BATCH-1",expiryDate:"2028-12-31",quantity:5,freeQuantity:0,purchaseRate:13,mrp:30,discountPct:0,schemeCode:"AMENDED-SCHEME",schemeAmount:0,gstRate:5,hsnCode:"300490"}]});
  const invoiceText=await invoiceResponse.text();assert.equal(invoiceResponse.status(),200,"supplier invoice and OCR review save atomically: "+invoiceText.slice(0,300));const invoice=JSON.parse(invoiceText),invoiceId=Number(invoice.id);
  check(invoice.intake_status==="REVIEW"&&invoice.lines.length===1&&invoice.lines[0].hsn_code==="300490","invoice and reviewed OCR metadata persist together in review state");
  const originalCommercialSnapshot=await pool.query("SELECT ordered_quantity,ptr,discount_pct,free_quantity,scheme_amount,scheme_code FROM pharmacy_purchase_order_lines WHERE order_id=$1 AND medicine_id=$2",[reissuedPo.id,estimateMedicineId]);
  check(originalCommercialSnapshot.rowCount===1&&Number(originalCommercialSnapshot.rows[0].ordered_quantity)===8&&Number(originalCommercialSnapshot.rows[0].ptr)===13&&Number(originalCommercialSnapshot.rows[0].discount_pct)===0&&Number(originalCommercialSnapshot.rows[0].free_quantity)===0&&Number(originalCommercialSnapshot.rows[0].scheme_amount)===3&&originalCommercialSnapshot.rows[0].scheme_code==="AMENDED-SCHEME","T6_supplier_commercial_snapshot_is_immutable");
 check(originalCommercialSnapshot.rowCount===1&&Number(originalCommercialSnapshot.rows[0].scheme_amount)===3&&Number(bonusPo.expected_total)===1000&&Number(bonusPoLine.free_quantity)*100===200,"T6_supplier_commercial_snapshot_and_T3_bonus_payable");
  check(invoice.supplier_drug_license_snapshot==="DL-PR472-001"&&invoice.supplier_licence_type_snapshot==="WHOLESALE"&&String(invoice.supplier_licence_valid_from_snapshot).startsWith("2026-01-01")&&String(invoice.supplier_licence_valid_to_snapshot).startsWith("2028-12-31"),"F-210 invoice persists supplier drug-licence number, licence type, valid-from and valid-to snapshot");
  const licenceMutation=await pool.query("UPDATE pharmacy_suppliers SET drug_license_number='DL-CHANGED-AFTER-INVOICE',licence_type='RETAIL',licence_valid_from='2027-01-01',licence_valid_to='2027-12-31' WHERE id=$1 RETURNING id",[supplierId]);
  assert.equal(licenceMutation.rowCount,1,"supplier master licence mutation fixture updated");
  const invoiceAfterSupplierLicenceChange=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId);
  const invoiceAfterSupplierLicenceChangeBody=await invoiceAfterSupplierLicenceChange.json();
  check(invoiceAfterSupplierLicenceChange.status()===200&&invoiceAfterSupplierLicenceChangeBody.supplier_drug_license_snapshot==="DL-PR472-001"&&invoiceAfterSupplierLicenceChangeBody.supplier_licence_type_snapshot==="WHOLESALE"&&String(invoiceAfterSupplierLicenceChangeBody.supplier_licence_valid_from_snapshot).startsWith("2026-01-01")&&String(invoiceAfterSupplierLicenceChangeBody.supplier_licence_valid_to_snapshot).startsWith("2028-12-31"),"F-210 invoice licence snapshot remains unchanged after supplier master licence details change");
  await pool.query("UPDATE pharmacy_suppliers SET drug_license_number='DL-PR472-001',licence_type='WHOLESALE',licence_valid_from='2026-01-01',licence_valid_to='2028-12-31' WHERE id=$1",[supplierId]);
  check(String(invoice.invoice_file_path)===String(invoiceDocument.attachmentId),"F-211 invoice persists the exact uploaded supplier document reference");
  const linkedInvoiceDocument=await page.request.get(base+"/api/v1/pharmacy/procurement/attachments/"+invoiceDocument.attachmentId);
  check(linkedInvoiceDocument.status()===200,"F-211 linked invoice attachment is downloadable within its branch");
  check(Number(invoice.grand_total)===101.28&&Number(invoice.supplier_declared_grand_total)===101.28&&Number(invoice.freight_amount)===25&&Number(invoice.other_landed_cost)===10,"calculated payable reconciles to persisted supplier-declared total including allocated PO fixed scheme, tax and landed costs");
  const duplicateInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber,invoiceDate:"2026-12-30",lines:[{medicineId,quantity:1,purchaseRate:1}]});
  check(duplicateInvoice.status()===409,"duplicate supplier invoice number is rejected within the active branch");
  const caseDuplicateInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:invoiceNumber.toLowerCase(),invoiceDate:"2026-12-30",supplierDeclaredGrandTotal:1,lines:[{medicineId,quantity:1,purchaseRate:1}]});
  check(caseDuplicateInvoice.status()===409,"F-207 case-insensitive duplicate invoice number returns conflict, not a database error");
  check(invoice.ocr_payload?.source==="PADDLEOCR"&&invoice.ocr_payload?.correctedLines?.[0]?.batchNumber==="FHYBY005","operator-corrected photographed batch value is included in the atomic invoice-create response");
  check(invoice.ocr_payload?.raw?.extracted?.supplierGstinRawCandidate==="J0AOAPXZI5OPIZH"&&invoice.ocr_payload?.correctedHeader?.supplierGstin==="29ABCDE1234F1Z5","raw malformed GSTIN and independently operator-corrected GSTIN are persisted separately");
  const persistedOcrRow=await pool.query("SELECT ocr_payload->>'source' AS source,ocr_payload->'correctedLines'->0->>'batchNumber' AS batch,ocr_payload->'correctedLines'->0->>'quantity' AS quantity FROM pharmacy_purchase_invoices WHERE id=$1",[invoiceId]);
  check(persistedOcrRow.rows[0]?.source==="PADDLEOCR"&&persistedOcrRow.rows[0]?.batch==="FHYBY005"&&Number(persistedOcrRow.rows[0]?.quantity)===5,"F-218/F-221 OCR correction payload is persisted in PostgreSQL JSONB");
  const persistedOcr=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId);const persistedOcrBody=await persistedOcr.json();const persistedOcrJson=JSON.stringify(persistedOcrBody.ocr_payload);check(persistedOcrJson.includes(invoiceNumber)&&persistedOcrJson.includes("FHYBY005")&&persistedOcrJson.includes(String(estimateMedicineId)),"F-221 reviewed OCR header and medicine-master mapping survive a separate GET");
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
  await page.locator("#editPoLines [name=discountAmount]").first().fill("0.75");
  await page.getByRole("button",{name:"Save Changes"}).click();
  await page.waitForFunction(async id=>{const order=await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json();return order.lines[0].ptr===9.5&&Number(order.lines[0].discount_amount)===0.75;},uiReturnPo.id,{timeout:10000});
  check(true,"B11_real_purchase_order_amendment_screen_preserves_fixed_discount_amount");
  await page.locator('[data-proc-action="submit-order"][data-id="'+uiReturnPo.id+'"]').click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).status==="PENDING_APPROVAL",uiReturnPo.id,{timeout:10000});
  await page.locator('[data-proc-action="approve-order"][data-id="'+uiReturnPo.id+'"]').click();
  await page.waitForFunction(async id=>(await(await fetch("/api/v1/pharmacy/procurement/orders/"+id)).json()).status==="APPROVED",uiReturnPo.id,{timeout:10000});
  await page.waitForFunction(async id=>{const r=await fetch("/api/v1/pharmacy/procurement/orders/"+id+"/history");const events=await r.json();return events.some(e=>e.action==="APPROVED");},uiReturnPo.id,{timeout:10000});
  const uiPoHistory=await(await page.request.get(base+"/api/v1/pharmacy/procurement/orders/"+uiReturnPo.id+"/history")).json();
  check(uiPoHistory.some(e=>e.action==="RETURNED"&&e.reason==="Browser verified correction required")&&uiPoHistory.some(e=>e.action==="AMENDED"&&e.reason==="Supplier corrected quote in browser")&&uiPoHistory.some(e=>e.action==="APPROVED"),"browser PO return, amendment, resubmission and approval persist in the audit history; actual history="+JSON.stringify(uiPoHistory));
  // Exercise the actual Purchase Order form with a two-line approved requisition.
  const multiPoReqResponse=await post("/api/v1/pharmacy/procurement/requisitions",{requiredByDate:"2027-02-15",notes:"Two-line PO browser acceptance",lines:[
    {medicineId,preferredSupplierId:supplierId,requestedQuantity:3,demandAdjustment:0,notes:"PO browser line one"},
    {medicineId:medicine2,preferredSupplierId:supplierId,requestedQuantity:4,demandAdjustment:0,notes:"PO browser line two"}
  ]});
  const multiPoReqText=await multiPoReqResponse.text();assert.equal(multiPoReqResponse.status(),200,"two-line requisition fixture created for PO browser workflow: "+multiPoReqText.slice(0,250));
  const multiPoReq=JSON.parse(multiPoReqText);
  assert.equal((await post("/api/v1/pharmacy/procurement/requisitions/"+multiPoReq.id+"/submit",{})).status(),200,"two-line requisition submitted");
  assert.equal((await post("/api/v1/pharmacy/procurement/requisitions/"+multiPoReq.id+"/approve",{decision:"APPROVE"})).status(),200,"two-line requisition approved");
  await page.getByRole("button",{name:"Purchase Orders"}).click();
  await page.getByRole("heading",{name:"Purchase Orders"}).waitFor({timeout:15000});
  await page.locator("#procCreate").click();
  await page.getByRole("heading",{name:"New Purchase Order"}).waitFor({timeout:10000});
  await page.locator("#procForm select[name=requisitionId]").selectOption(String(multiPoReq.id));
  await page.waitForFunction(()=>document.querySelectorAll("#poLines .proc-req-line").length===2,{timeout:10000});
  await page.locator("#procForm select[name=supplierId]").selectOption(String(supplierId));
  await page.locator("#procForm input[name=expectedDeliveryDate]").fill("2027-02-15");
  const poEditorLines=page.locator("#poLines .proc-req-line");
  check(await poEditorLines.count()===2,"Purchase Order UI expands both approved requisition medicines into separate editable PO lines");
  await poEditorLines.nth(0).locator("[name=ptr]").fill("10");
  await poEditorLines.nth(0).locator("[name=pts]").fill("9");
  await poEditorLines.nth(0).locator("[name=discountAmount]").fill("1.25");
  await poEditorLines.nth(1).locator("[name=ptr]").fill("12");
  await poEditorLines.nth(1).locator("[name=pts]").fill("11");
  const multiPoSave=page.waitForResponse(r=>r.url().includes("/api/v1/pharmacy/procurement/orders")&&r.request().method()==="POST");
  await page.locator("#procForm button[type=submit]").click();
  const multiPoSaveResponse=await multiPoSave,multiPoSaveText=await multiPoSaveResponse.text();
  assert.equal(multiPoSaveResponse.status(),200,"two-line Purchase Order saves through the actual UI: "+multiPoSaveText.slice(0,300));
  const multiPo=JSON.parse(multiPoSaveText);
  check(multiPo.lines.length===2&&multiPo.lines.some(l=>Number(l.medicine_id)===medicineId&&Number(l.ordered_quantity)===3)&&multiPo.lines.some(l=>Number(l.medicine_id)===medicine2&&Number(l.ordered_quantity)===4),"Purchase Order UI persists both medicine identities and their independent requested quantities");
  check(multiPo.lines.some(l=>Number(l.medicine_id)===medicineId&&Number(l.discount_amount)===1.25),"B11_real_purchase_order_screen_persists_fixed_discount_amount");
  check(Number(multiPo.expected_total)>0,"two-line Purchase Order calculates and persists a non-zero expected total");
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


   const photographedMedicineIds=new Map();
   const photographedMedicineNames=["CYPOLACTIN SYP","KOFCLEAR LS SYP","P40DSRCAP","CIPCALHD12","ALKEMVIT CEE TAB 20*15","DR EXCEL D3 NANO SHOT","GABAVILE 100 TAB","PREDNIKEM-4MG 1*10","SITASURE-MS0","ARTIFLEX SPFORT TAB","ARTIFLEX-MR TAB","ETORIS-90","HEMOGLEN-XT TAB","MULTIVOTOL TOTAL 200ML","D3 GREAT 60K TAB","LINEZO-ACTION TAB","PANTAPOINT-40 TAB","PANTAPOINT-DSR CAP","GEMSOLIN-D3MAX","P40MG"];
   for(let i=0;i<photographedMedicineNames.length;i++){const created=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,$3,0,0) RETURNING id",[sd.businessId,"A001348-"+String(i+1).padStart(2,"0"),photographedMedicineNames[i]]);photographedMedicineIds.set(photographedMedicineNames[i],Number(created.rows[0].id));}
   await page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));
   // Exercise the real Supplier Invoice browser form against the original two-page A001348 supplier photographs.
   const browserOcrInvoiceNumber="A001348-BROWSER-"+Date.now();
   await page.locator("#procContent #procCreate").click();
   await page.getByRole("heading",{name:"Capture Supplier Purchase Invoice"}).waitFor({timeout:10000});
   await page.locator('#procContent select[name="supplierId"]').selectOption(String(supplierId));
   const supplierLicenceHint=await page.locator("#supplierLicenceSnapshot").innerText();
   check(supplierLicenceHint.includes("DL-PR472-001")&&supplierLicenceHint.includes("WHOLESALE")&&supplierLicenceHint.includes("2026-01-01")&&supplierLicenceHint.includes("2028-12-31")&&supplierLicenceHint.includes("historical snapshot"),"F-210 invoice form displays supplier drug-licence identity and validity with historical-snapshot guidance");
   const originalPhotoPdf=await readFile("artifacts/A001348-original-two-page.pdf");
   await page.locator('#procContent input[name="invoiceFile"]').setInputFiles({name:"A001348-original-two-page.pdf",mimeType:"application/pdf",buffer:originalPhotoPdf});
   const browserOcrRequest=page.waitForResponse(response=>response.url().includes("/api/v1/pharmacy/purchases/ocr-upload")&&response.request().method()==="POST",{timeout:240000});
   await page.locator("#runInvoiceOcr").click();
   const browserOcrResponse=await browserOcrRequest;
   const browserOcrResponseText=await browserOcrResponse.text();
   assert.equal(browserOcrResponse.status(),200,"browser uploads original two-page supplier invoice to the live OCR endpoint: "+browserOcrResponseText.slice(0,300));
   const livePhotoOcr=JSON.parse(browserOcrResponseText);
   check(livePhotoOcr.ocrStatus!=="ENGINE_ERROR"&&livePhotoOcr.ocrStatus!=="TIMEOUT"&&Array.isArray(livePhotoOcr.ocr?.extracted?.lines),"live browser upload receives a successful PaddleOCR result for the original supplier photographs: "+JSON.stringify(livePhotoOcr).slice(0,1800));
   check(livePhotoOcr.ocr.extracted.lines.length===20,"live browser OCR returns all 20 medicine candidates from the original two-page invoice");
   check(livePhotoOcr.ocr.extracted.supplierInvoiceNumber==="A001348","live browser OCR extracts original supplier invoice number A001348");
   check(String(livePhotoOcr.ocr.extracted.invoiceDate||"").includes("2026-11-13"),"live browser OCR extracts and normalizes the photographed invoice date");
   check(new Set(livePhotoOcr.ocr.extracted.lines.map(line=>Number(line.sourcePage))).size===2,"live browser OCR retains both source-page values for the 20 candidates");
   await page.locator(".proc-ocr-candidate").first().waitFor({timeout:15000});
   check(await page.locator(".proc-ocr-candidate").count()===20,"browser renders all 20 real-photo OCR candidates for operator review");
   const firstLiveCandidate=page.locator(".proc-ocr-candidate").first();
   check(await firstLiveCandidate.locator("[data-candidate-medicine]").inputValue()==="","real-photo browser candidates require explicit Medicine Master selection");
   const liveCandidateCards=page.locator(".proc-ocr-candidate"); for(let i=0;i<livePhotoOcr.ocr.extracted.lines.length;i++){const card=liveCandidateCards.nth(i),masterId=photographedMedicineIds.get(livePhotoOcr.ocr.extracted.lines[i].medicineName);assert.ok(masterId,"Exact original-photo medicine master exists: "+livePhotoOcr.ocr.extracted.lines[i].medicineName);await card.locator("[data-candidate-medicine]").selectOption(String(masterId));if(i===0)await card.locator("[data-candidate-field=\"batchNumber\"]").fill("KL26D1039");await card.locator("[data-apply-ocr]").click();}
   check(await page.locator("#invoiceLines .proc-req-line").count()===20,"operator reviews and transfers all 20 original-photo candidates into invoice lines");
   check(await page.locator("#invoiceLines input[name=\"batchNumber\"]").first().inputValue()==="KL26D1039","browser operator correction of an original-photo batch candidate transfers into the editable invoice line");
   await page.locator('input[name="supplierInvoiceNumber"]').fill(browserOcrInvoiceNumber);
   await page.locator('input[name="invoiceDate"]').fill("2026-11-13");
   await page.locator('input[name="supplierGstin"]').fill("10AQAPY7150P1ZH");
   const calculatedPhotoTotal=livePhotoOcr.ocr.extracted.lines.reduce((sum,line)=>{const gross=Number(line.quantity||0)*Number(line.purchaseRate||0),discount=gross*Number(line.discountPct||0)/100+Number(line.discountValue||0),taxable=gross-discount;return sum+taxable+taxable*Number(line.gstRate||0)/100;},0); await page.locator('input[name="supplierDeclaredGrandTotal"]').fill(calculatedPhotoTotal.toFixed(2));
   const browserOcrValidity=await page.locator("#procForm").evaluate(form=>({valid:form.checkValidity(),invalid:[...form.querySelectorAll(":invalid")].map(el=>({name:el.name,value:el.value,required:el.required,type:el.type}))}));
   assert.equal(browserOcrValidity.valid,true,"original-photo Supplier Invoice review form is valid before save: "+JSON.stringify(browserOcrValidity));
   const browserOcrSave=page.waitForResponse(response=>response.url().includes("/api/v1/pharmacy/procurement/invoices")&&response.request().method()==="POST");
   await page.getByRole("button",{name:"Save Invoice"}).click();
   const browserOcrSavedResponse=await browserOcrSave;
   const browserOcrSavedText=await browserOcrSavedResponse.text();
   assert.equal(browserOcrSavedResponse.status(),200,"browser saves invoice after reviewing original-photo OCR and operator corrections: "+browserOcrSavedText.slice(0,300));
   const browserOcrSaved=JSON.parse(browserOcrSavedText),browserOcrSavedId=Number(browserOcrSaved.id);
   check(browserOcrSaved.ocr_payload?.source==="PADDLEOCR"&&browserOcrSaved.ocr_payload?.raw?.extracted?.lines?.length===20,"saved invoice retains the complete 20-line original-photo OCR payload");
   check(browserOcrSaved.ocr_payload?.correctedLines?.[0]?.batchNumber==="KL26D1039"&&browserOcrSaved.lines?.[0]?.batch_number==="KL26D1039","saved invoice persists the operator-corrected original-photo batch value");
   const browserOcrReload=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+browserOcrSavedId);
   const browserOcrReloadBody=await browserOcrReload.json();
   check(browserOcrReload.status()===200&&browserOcrReloadBody.ocr_payload?.raw?.extracted?.lines?.length===20&&browserOcrReloadBody.ocr_payload?.correctedLines?.[0]?.batchNumber==="KL26D1039","separate invoice GET preserves all original-photo OCR candidates and operator correction");
   const browserOcrCancel=await post("/api/v1/pharmacy/procurement/invoices/"+browserOcrSavedId+"/cancel",{reason:"Original-photo browser OCR integration acceptance cleanup"});
   check(browserOcrCancel.status()===200,"original-photo browser OCR review fixture is cancelled after persistence assertions");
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
   const b13SavedScheme=await pool.query("SELECT scheme_code,scheme_amount FROM pharmacy_purchase_lines WHERE purchase_id=$1",[invoiceId]);
   assert.equal(b13SavedScheme.rowCount,1,"B13 posting tamper fixture has one linked PO invoice line");
   await pool.query("UPDATE pharmacy_purchase_lines SET scheme_code='',scheme_amount=0 WHERE purchase_id=$1",[invoiceId]);
   const b13TamperedPost=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/post",{});
   const b13TamperedPostText=await b13TamperedPost.text();
   check(b13TamperedPost.status()===400&&b13TamperedPostText.includes("linked purchase order"),"T4_invoice_scheme_must_match_po_terms_at_posting");
   await pool.query("UPDATE pharmacy_purchase_lines SET scheme_code=$1,scheme_amount=$2 WHERE purchase_id=$3",[b13SavedScheme.rows[0].scheme_code,b13SavedScheme.rows[0].scheme_amount,invoiceId]);
   const invoicePosted=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/post",{});
   const invoicePostedText=await invoicePosted.text();assert.equal(invoicePosted.status(),200,"fully reconciled supplier invoice posts without posting stock: "+invoicePostedText.slice(0,300));
   const duplicateInvoicePost=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/post",{});
   check(duplicateInvoicePost.status()===409,"T9_landed_cost_accepted_units_idempotency_and_reversal");
   check(JSON.parse(invoicePostedText).intake_status==="POSTED","supplier invoice posts only after accepted GRN matching and does not post stock again");
   const postedCancel=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/cancel",{reason:"Attempted cancellation after posting"});
   check(postedCancel.status()===409&&(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId)).json()).intake_status==="POSTED","F-230 posted invoice cannot use the draft cancellation endpoint; the dedicated stock-and-finance reversal endpoint is required");
  const landedCostResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/landed-cost");
  assert.equal(landedCostResponse.status(),200,"posted invoice exposes persisted landed-cost allocation");
  const landedCost=await landedCostResponse.json();
  check(landedCost.allocations.length===1&&Number(landedCost.allocations[0].accepted_quantity)===5,"F-240 landed-cost allocation uses five accepted units, including accepted quantity basis");
  const t9GrnDisposition=await pool.query("SELECT accepted_quantity,rejected_quantity,damaged_quantity FROM pharmacy_goods_receipt_lines WHERE grn_id=$1 ORDER BY id",[grnId]);
  check(t9GrnDisposition.rowCount===2&&Number(t9GrnDisposition.rows[0].accepted_quantity)===5&&Number(t9GrnDisposition.rows[0].rejected_quantity)===2&&Number(t9GrnDisposition.rows[1].damaged_quantity)===1&&Number(landedCost.allocations[0].accepted_quantity)===5,"T9_landed_cost_accepted_units_idempotency_and_reversal");
  check(Number(landedCost.allocations[0].freight_allocated)===25&&Number(landedCost.allocations[0].other_cost_allocated)===10&&Number(landedCost.allocations[0].total_landed_cost)===35,"F-240 allocates all freight and other landed charges exactly once");
  check(Math.abs(Number(landedCost.allocations[0].effective_cost_per_unit)-19.624)<0.000001,"F-242 effective pre-GST unit cost includes the allocated PO scheme discount and landed charges across accepted units");
  // F-231–F-244: real-screen scheme edit/end, all-medicines and decimal-value acceptance.
  await page.getByRole("button",{name:"Schemes",exact:true}).click();
  await page.getByRole("heading",{name:"Bulk Purchase & Schemes"}).waitFor({timeout:10000});
  await page.getByRole("button",{name:"Add Scheme"}).click();
  await page.getByRole("heading",{name:"Add Supplier Scheme"}).waitFor({timeout:10000});
  const allMedicineSchemeCode="PR472-ALL-DECIMAL-"+Date.now();
  await page.locator('#procForm [name="schemeCode"]').fill(allMedicineSchemeCode);
  await page.locator('#procForm [name="schemeName"]').fill("All medicines decimal scheme");
  await page.locator('#procForm [name="supplierId"]').selectOption(String(supplierId));
  await page.locator('#procForm [name="medicineId"]').selectOption("");
  await page.locator('#procForm [name="schemeType"]').selectOption("PERCENT_DISCOUNT");
  await page.locator('#procForm [name="discountValue"]').fill("4.76");
  await page.locator('#procForm [name="validFrom"]').fill("2026-01-01");
  await page.locator('#procForm [name="validTo"]').fill("2027-12-31");
  await page.locator('#procForm [name="promotionSource"]').selectOption("MANUFACTURER");
  await page.getByRole("button",{name:"Save Scheme"}).click();
  await page.getByText(allMedicineSchemeCode,{exact:true}).waitFor({timeout:10000});
  const allMedicineSaved=await pool.query("SELECT id,medicine_id,discount_value FROM pharmacy_supplier_schemes WHERE business_id=$1 AND scheme_code=$2",[sd.businessId,allMedicineSchemeCode]);
  check(allMedicineSaved.rowCount===1&&allMedicineSaved.rows[0].medicine_id===null&&Number(allMedicineSaved.rows[0].discount_value)===4.76,"T1 real Schemes screen saves All medicines and decimal 4.76% without coercion");
  check(allMedicineSaved.rows[0].medicine_id===null,"T1_all_medicines_scheme_real_screen");
  check(Number(allMedicineSaved.rows[0].discount_value)===4.76,"T1_decimal_scheme_value_real_screen");
  const editSchemeRow=page.locator("#procContent tr").filter({has:page.getByText(allMedicineSchemeCode,{exact:true})});
  await editSchemeRow.getByRole("button",{name:"Edit"}).click();
  await page.getByRole("heading",{name:new RegExp("Edit Supplier Scheme")}).waitFor({timeout:10000});
  await page.locator('#procForm [name="discountValue"]').fill("5.25");
  await page.locator('#procForm [name="reason"]').fill("Corrected supplier promotion percentage");
  const schemeUpdateResponse=page.waitForResponse(response=>response.url().includes("/api/v1/pharmacy/procurement/schemes/"+allMedicineSaved.rows[0].id)&&response.request().method()==="PUT");
  await page.getByRole("button",{name:"Save Changes"}).click();
  const schemeUpdateResult=await schemeUpdateResponse;assert.equal(schemeUpdateResult.status(),200,"B6 real-screen scheme amendment returns HTTP 200");
  const editedScheme=await pool.query("SELECT discount_value,promotion_source,active FROM pharmacy_supplier_schemes WHERE business_id=$1 AND scheme_code=$2",[sd.businessId,allMedicineSchemeCode]);
  const editAudit=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_procurement_audit WHERE business_id=$1 AND entity_type='SUPPLIER_SCHEME' AND action='UPDATED' AND entity_id=$2",[sd.businessId,allMedicineSaved.rows[0].id]);
  console.log("B6 scheme edit persisted verification: "+JSON.stringify({discountValue:editedScheme.rows[0].discount_value,auditCount:editAudit.rows[0].n}));
  check(Number(editedScheme.rows[0].discount_value)===5.25&&editAudit.rows[0].n===1,"B6 real screen edits a scheme with a reason and records audit history");
  const endSchemeRow=page.locator("#procContent tr").filter({has:page.getByText(allMedicineSchemeCode,{exact:true})});
  await endSchemeRow.getByRole("button",{name:"End"}).click();
  await page.getByRole("heading",{name:"End Supplier Scheme"}).waitFor({timeout:10000});
  await page.locator('#procForm [name="reason"]').fill("Promotion ended by supplier");
  const schemeEndResponse=page.waitForResponse(response=>response.url().includes("/api/v1/pharmacy/procurement/schemes/"+allMedicineSaved.rows[0].id+"/end")&&response.request().method()==="POST");
  await page.getByRole("button",{name:"Confirm"}).click();
  const schemeEndResult=await schemeEndResponse;assert.equal(schemeEndResult.status(),200,"B6 real-screen scheme end returns HTTP 200");
  const endedScheme=await pool.query("SELECT active FROM pharmacy_supplier_schemes WHERE business_id=$1 AND scheme_code=$2",[sd.businessId,allMedicineSchemeCode]);
  check(endedScheme.rows[0].active===false,"B6 real screen ends a scheme with a reason and persists inactive status");
  const endedSchemePo=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber:"T1-ENDED-SCHEME-PO-"+Date.now(),lines:[{medicineId,quantity:1,ptr:10,freeQuantity:0,discountPct:0,schemeCode:allMedicineSchemeCode,schemeAmount:0,gstRate:0}]});
  const endedSchemeDirectInvoice=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,supplierInvoiceNumber:"T1-ENDED-SCHEME-INV-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:10,lines:[{medicineId,quantity:1,freeQuantity:0,purchaseRate:10,mrp:15,discountPct:0,discountAmount:0,schemeCode:allMedicineSchemeCode,schemeAmount:0,gstRate:0}]});
  check(endedSchemePo.status()===400&&endedSchemeDirectInvoice.status()===400,"T1_scheme_eligibility_by_transaction_date");


  const analyticsResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/analytics/medicine/"+estimateMedicineId);
  assert.equal(analyticsResponse.status(),200,"medicine procurement analytics endpoint is available");
  const analytics=await analyticsResponse.json();
  const b15SupplierRow=await pool.query("SELECT supplier_name FROM pharmacy_suppliers WHERE id=$1",[supplierId]);
  const b15MedicineRow=await pool.query("SELECT medicine_name FROM pharmacy_medicines WHERE id=$1",[estimateMedicineId]);
  await page.getByRole("button",{name:"Schemes",exact:true}).click();
  await page.getByRole("heading",{name:"Bulk Purchase & Schemes"}).waitFor({timeout:10000});
  // Lists now show 10 rows per page, like the Customer List, so older records are found with the column filter.
  const filterList=async(key,value)=>{await page.locator('#procContent [data-filter="'+key+'"]').click();await page.locator("#procFilterValue").fill(value);await page.locator(".proc-filter-apply").click();};
  await filterList("scheme_code",allMedicineSchemeCode);
  const b15SchemeRow=page.locator("#procContent tr").filter({hasText:allMedicineSchemeCode});
  const b15SupplierCell=(await b15SchemeRow.locator("td").nth(3).innerText()).trim();
  check(b15SupplierRow.rowCount===1&&await b15SchemeRow.count()===1&&b15SupplierCell===b15SupplierRow.rows[0].supplier_name&&b15SupplierCell!==String(supplierId),"B15_real_scheme_screen_displays_supplier_name_not_supplier_id");
  await page.getByRole("button",{name:"Supplier Invoices",exact:true}).click();
  await page.getByRole("heading",{name:"Supplier Invoices"}).waitFor({timeout:10000});
  await filterList("supplier_invoice_number",invoiceNumber);
  const b15InvoiceRow=page.locator("#procContent tr").filter({hasText:invoiceNumber});
  await b15InvoiceRow.getByRole("button",{name:"Cost Detail"}).click();
  await page.getByRole("heading",{name:"Invoice Landed Cost Allocation"}).waitFor({timeout:10000});
  const b15LandedMedicineCells=(await page.locator("#procContent tr td:first-child").allTextContents()).map(x=>x.trim()).filter(Boolean);
  check(b15MedicineRow.rowCount===1&&b15LandedMedicineCells.includes(b15MedicineRow.rows[0].medicine_name)&&!b15LandedMedicineCells.includes(String(estimateMedicineId)),"B15_real_landed_cost_screen_displays_medicine_name_not_medicine_id");
  check(b15SupplierCell===b15SupplierRow.rows[0].supplier_name&&b15LandedMedicineCells.includes(b15MedicineRow.rows[0].medicine_name),"T13_scheme_supplier_and_landed_cost_medicine_names_real_screen");
 check(b15SupplierCell===b15SupplierRow.rows[0].supplier_name&&b15LandedMedicineCells.includes(b15MedicineRow.rows[0].medicine_name),"T13_scheme_supplier_and_landed_cost_medicine_names_real_screen");

  check(analytics.purchasePriceHistory.length>=1&&analytics.supplierPriceComparison.length>=1,"F-239/F-243 purchase price history and supplier-wise comparison are returned");
  check(Number(analytics.supplierPriceComparison[0].effective_cost_per_unit)>0&&Number(analytics.supplierPriceComparison[0].purchase_margin_per_unit)>0,"F-241 purchase margin is calculated from MRP and effective landed unit cost");
  const marginRow=analytics.purchasePriceHistory.find(x=>x.effective_cost_per_unit!=null&&Number(x.mrp)>0);
  if(marginRow){const preGstMrp=Number(marginRow.mrp)/(1+Number(marginRow.gst_rate||0)/100),expectedMargin=preGstMrp-Number(marginRow.effective_cost_per_unit);check(Math.abs(Number(marginRow.purchase_margin_per_unit)-expectedMargin)<0.00001&&String(marginRow.margin_basis||"").includes("pre-GST"),"T12_indicative_margin_excludes_output_gst");}

  check(Math.abs(Number(analytics.schemeProfitability.grossMarginAfterScheme)-44.737145)<0.000001,"F-244 scheme profitability reports GST-exclusive gross margin after allocated PO scheme discount and landed costs");
  check(Math.abs(Number(analytics.schemeBenefitTotal)-1.88)<0.000001&&analytics.purchasePriceHistory[0].promotion_source==="MANUFACTURER","B12_F244 attributes the partial-invoice PO scheme allocation to its saved manufacturer promotion source");


  const stockAfterInvoice=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,medicineId]);

  check(Number(stockAfterInvoice.rows[0].qty)===Number(stockBeforeInvoice.rows[0].qty),"invoice posting does not create or change inventory stock");
  const paymentVoucherResponse=await post("/api/v1/pharmacy/procurement/payments",{supplierId,voucherNumber:"PR472-PAYMENT-ROUNDTRIP-"+Date.now(),paymentDate:"2027-01-01",paymentMode:"BANK",amount:5,referenceNumber:"PR472-UTR-"+Date.now(),allocations:[{invoiceId,amount:5}]});
  const paymentVoucherText=await paymentVoucherResponse.text();assert.equal(paymentVoucherResponse.status(),200,"F-245–F-260 supplier payment voucher with posted-invoice allocation is created: "+paymentVoucherText.slice(0,250));
  const paymentVoucher=JSON.parse(paymentVoucherText);
  const paymentSelfApproval=await post("/api/v1/pharmacy/procurement/payments/"+paymentVoucher.id+"/approve-and-post",{approve:true});
  check(paymentSelfApproval.status()===409,"supplier payment creator cannot self-approve the valid allocated payment voucher");
  const paymentApproval=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+paymentVoucher.id+"/approve-and-post",{approve:true});
  const paymentApprovalText=await paymentApproval.text();assert.equal(paymentApproval.status(),200,"independent authorised approver posts supplier payment: "+paymentApprovalText.slice(0,250));
  check(JSON.parse(paymentApprovalText).status==="POSTED","supplier payment transitions to POSTED after independent approval");
  const paymentLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE reference_type='PAYMENT_VOUCHER' AND reference_id=$1",[paymentVoucher.id]);
  check(paymentLedger.rows[0].n===1&&Number(paymentLedger.rows[0].credit)===5,"posted payment creates exactly one supplier-ledger credit for the voucher amount");
  const paymentCreatorReverse=await post("/api/v1/pharmacy/procurement/payments/"+paymentVoucher.id+"/reverse",{reason:"The creator must not reverse"});
  check(paymentCreatorReverse.status()===409,"F-258 the user who created a payment cannot reverse it");
  const paymentReverse=await postAsApprover("/api/v1/pharmacy/procurement/payments/"+paymentVoucher.id+"/reverse",{reason:"PR472 payment round-trip reversal acceptance"});
  const paymentReverseText=await paymentReverse.text();assert.equal(paymentReverse.status(),200,"posted supplier payment can be reversed with a mandatory reason: "+paymentReverseText.slice(0,250));
  check(JSON.parse(paymentReverseText).status==="REVERSED","supplier payment reversal changes the voucher status to REVERSED");
  const paymentReverseLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(debit),0) AS debit FROM pharmacy_supplier_ledger WHERE reference_type='PAYMENT_REVERSAL' AND reference_id=$1",[paymentVoucher.id]);
  check(paymentReverseLedger.rows[0].n===1&&Number(paymentReverseLedger.rows[0].debit)===5,"payment reversal creates exactly one compensating supplier-ledger debit");
  const invoiceStockBeforeReverse=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,estimateMedicineId]);
  const invoiceSelfReverse=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"The user who posted must not reverse"});
  check(invoiceSelfReverse.status()===409,"F-230 the user who posted an invoice cannot reverse it");
  const invoiceReverse=await postAsApprover("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"PR472 posted invoice stock and payable reversal acceptance"});
  const invoiceReverseText=await invoiceReverse.text();assert.equal(invoiceReverse.status(),200,"F-230 posted supplier invoice reverses only after its payment allocation has been reversed: "+invoiceReverseText.slice(0,300));
  check(JSON.parse(invoiceReverseText).intake_status==="CANCELLED","posted supplier invoice reaches CANCELLED through the dedicated audited reversal workflow");
  const invoiceStockAfterReverse=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[sd.businessId,sd.branchId,estimateMedicineId]);
  const invoiceReverseAllocations=await pool.query("SELECT a.allocated_quantity,a.allocated_free_quantity,gl.medicine_id,gl.batch_number,gl.expiry_date FROM pharmacy_purchase_invoice_grn_allocations a JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id WHERE a.purchase_invoice_id=$1",[invoiceId]);
  const invoiceReverseStockDelta=Number(invoiceStockBeforeReverse.rows[0].qty)-Number(invoiceStockAfterReverse.rows[0].qty);
  check(invoiceReverseStockDelta===5,"posted invoice reversal removes exactly the five allocated accepted units from batch stock; delta="+invoiceReverseStockDelta+" before="+invoiceStockBeforeReverse.rows[0].qty+" after="+invoiceStockAfterReverse.rows[0].qty+" allocations="+JSON.stringify(invoiceReverseAllocations.rows));
  const invoiceReverseLedger=await pool.query("SELECT COUNT(*)::int AS n,COALESCE(SUM(credit),0) AS credit FROM pharmacy_supplier_ledger WHERE reference_type='PURCHASE_INVOICE_REVERSAL' AND reference_id=$1",[invoiceId]);
  check(invoiceReverseLedger.rows[0].n===1&&Number(invoiceReverseLedger.rows[0].credit)>0,"posted invoice reversal creates exactly one compensating supplier-ledger entry");
  const invoiceReverseAgain=await post("/api/v1/pharmacy/procurement/invoices/"+invoiceId+"/reverse",{reason:"Duplicate invoice reversal must fail"});
  check(invoiceReverseAgain.status()===409,"posted invoice reversal is not repeatable after the invoice is cancelled");
  const analyticsAfterInvoiceReverse=await page.request.get(base+"/api/v1/pharmacy/procurement/analytics/medicine/"+estimateMedicineId);
  const analyticsAfterInvoiceReverseBody=await analyticsAfterInvoiceReverse.json();
  check(analyticsAfterInvoiceReverse.status()===200&&!analyticsAfterInvoiceReverseBody.purchasePriceHistory.some(row=>Number(row.invoice_id)===invoiceId)&&analyticsAfterInvoiceReverseBody.supplierPriceComparison.length===0&&Number(analyticsAfterInvoiceReverseBody.schemeBenefitTotal)===0&&Number(analyticsAfterInvoiceReverseBody.schemeProfitability.grossMarginAfterScheme)===0,"T9_landed_cost_accepted_units_idempotency_and_reversal");
  check(invoiceReverseStockDelta===5&&invoiceReverseLedger.rows[0].n===1&&invoiceReverseAgain.status()===409&&persistedOcrJson.includes("FHYBY005"),"T14_existing_procurement_stock_payable_and_ocr_regression");

  // T13 real-screen fixture runs after the T9 reversal invariant so its new posted records do not contaminate that regression.
  // T13 real-screen fixture: retain the existing supplier's posted landed-cost
  // history and add a second named supplier with a posted invoice whose landed
  // cost has not yet been allocated, so the UI must display Pending.
  const t13BaselineInvoice=await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,'2027-01-01','POSTED',100,100,$3,$4,100) RETURNING id",[supplierId,"T13-RATE-BASE-"+Date.now(),sd.businessId,sd.branchId]);
  await pool.query("INSERT INTO pharmacy_purchase_lines(business_id,branch_id,purchase_id,medicine_id,quantity,free_quantity,purchase_rate,discount_pct,scheme_amount,scheme_code,scheme_promotion_source_snapshot,mrp,gst_rate,line_total) VALUES($1,$2,$3,$4,1,0,100,0,0,$5,'MANUFACTURER',150,0,100)",[sd.businessId,sd.branchId,t13BaselineInvoice.rows[0].id,estimateMedicineId,allMedicineSchemeCode]);
  const t13ChangedRate=110;
  const t13ChangedInvoice=await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,'2027-01-02','POSTED',$3,$3,$4,$5,$3) RETURNING id",[supplierId,"T13-RATE-CHANGE-"+Date.now(),t13ChangedRate,sd.businessId,sd.branchId]);
  const t13ChangedLine=await pool.query("INSERT INTO pharmacy_purchase_lines(business_id,branch_id,purchase_id,medicine_id,quantity,free_quantity,purchase_rate,discount_pct,scheme_amount,scheme_code,scheme_promotion_source_snapshot,mrp,gst_rate,line_total) VALUES($1,$2,$3,$4,1,0,$5,0,0,$6,'MANUFACTURER',150,0,$5) RETURNING id",[sd.businessId,sd.branchId,t13ChangedInvoice.rows[0].id,estimateMedicineId,t13ChangedRate,allMedicineSchemeCode]);
  await pool.query("INSERT INTO pharmacy_purchase_line_landed_costs(business_id,branch_id,purchase_invoice_id,purchase_line_id,accepted_quantity,net_merchandise_value,freight_allocated,other_cost_allocated,total_landed_cost,effective_cost_per_unit,allocation_basis) VALUES($1,$2,$3,$4,1,$5,20,0,20,$6,'ACCEPTED_QUANTITY')",[sd.businessId,sd.branchId,t13ChangedInvoice.rows[0].id,t13ChangedLine.rows[0].id,t13ChangedRate,t13ChangedRate+20]);

  const t13SupplierToken=await csrf();
  const t13SupplierResponse=await page.request.post(base+"/api/v1/pharmacy/supplier-master/suppliers",{data:{supplierName:"PR472 T13 Pending Supplier",legalBusinessName:"PR472 T13 Pending Supplier Private Limited",contactPerson:"T13 Contact",phone:"9876543216",email:"t13-pending-"+Date.now()+"@pr472.invalid",gstin:"29FGHIJ5678K1Z5",pan:"FGHIJ5678K",drugLicenseNumber:"DL-T13-"+Date.now(),licenceType:"WHOLESALE",licenceValidFrom:"2026-01-01",licenceValidTo:"2028-12-31",supplierCategory:"DISTRIBUTOR",paymentTerms:"Net 30",creditPeriodDays:30,creditLimit:50000,openingBalance:0,addressLine1:"T13 Supplier Road",city:"Bengaluru",state:"Karnataka",postalCode:"560002",country:"India"},headers:{[t13SupplierToken.headerName]:t13SupplierToken.token}});
  const t13SupplierText=await t13SupplierResponse.text();assert.equal(t13SupplierResponse.status(),200,"T13 second named supplier fixture created: "+t13SupplierText.slice(0,250));
  const t13SupplierId=Number(JSON.parse(t13SupplierText).id);
  const t13PendingInvoice=await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,subtotal,grand_total,business_id,branch_id,supplier_declared_grand_total) VALUES($1,$2,'2027-01-02','POSTED',100,100,$3,$4,100) RETURNING id",[t13SupplierId,"T13-PENDING-"+Date.now(),sd.businessId,sd.branchId]);
  await pool.query("INSERT INTO pharmacy_purchase_lines(business_id,branch_id,purchase_id,medicine_id,quantity,free_quantity,purchase_rate,discount_pct,scheme_amount,scheme_code,mrp,gst_rate,line_total) VALUES($1,$2,$3,$4,1,0,100,0,0,'',150,0,100)",[sd.businessId,sd.branchId,t13PendingInvoice.rows[0].id,estimateMedicineId]);

  const t13AnalyticsResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/analytics/medicine/"+estimateMedicineId);
  assert.equal(t13AnalyticsResponse.status(),200,"T13 supplier comparison analytics reloads after second supplier fixture");
  const t13Analytics=await t13AnalyticsResponse.json();
  const t13SupplierNames=t13Analytics.supplierPriceComparison.map(x=>x.supplier_name);
  check(t13SupplierNames.includes("PR472 Requisition Supplier")&&t13SupplierNames.includes("PR472 T13 Pending Supplier")&&t13Analytics.supplierPriceComparison.length===2&&t13Analytics.supplierPriceComparison[0].effective_cost_per_unit!==null&&t13Analytics.supplierPriceComparison[1].effective_cost_per_unit===null,"T13_two_named_suppliers_lowest_known_effective_cost_first_and_missing_cost_pending");
  check(t13Analytics.purchasePriceHistory.some(x=>x.promotion_source==="MANUFACTURER"&&Number(x.total_landed_cost)===20&&Number(x.effective_cost_per_unit)===t13ChangedRate+20&&Number(x.purchase_price_variance)===10&&Number(x.purchase_price_variance_pct)>0),"T13_actual_scheme_source_price_change_and_landed_cost_values");

  await page.getByRole("button",{name:"Cost Analysis",exact:true}).click();
  await page.getByRole("heading",{name:"Purchase Cost & Margin Analysis"}).waitFor({timeout:10000});
  await page.locator("#procAnalyticsMedicine").selectOption(String(estimateMedicineId));
  await page.getByText("Supplier-wise effective cost comparison (lowest first)",{exact:true}).waitFor({timeout:10000});
  const costScreen=await page.locator("#procContent").innerText();
  const t13FirstSupplierPosition=costScreen.indexOf("PR472 Requisition Supplier"),t13PendingSupplierPosition=costScreen.indexOf("PR472 T13 Pending Supplier");
  check(costScreen.includes("Supplier-wise effective cost comparison")&&costScreen.includes("Purchase history")&&costScreen.includes("Promotion Source")&&costScreen.includes("MANUFACTURER")&&costScreen.includes(String(t13ChangedRate))&&costScreen.includes(String(t13ChangedRate+20))&&t13FirstSupplierPosition>=0&&t13PendingSupplierPosition>t13FirstSupplierPosition&&costScreen.includes("Pending"),"T13_cost_analysis_two_supplier_comparison_real_screen");



  // Locked T7/T8/T10/T11 runtime acceptance: use real PO, posted GRN,
  // invoice-to-GRN allocations and landed-cost analytics.
  const makeApprovedOrder=async(orderNumber,lines)=>{
    const response=await post("/api/v1/pharmacy/procurement/orders",{supplierId,orderNumber,orderDate:"2027-01-02",termsConditions:"Locked landed-cost acceptance",lines});
    const responseText=await response.text();assert.equal(response.status(),200,orderNumber+" PO creation: "+responseText.slice(0,250));
    const order=JSON.parse(responseText);
    const submitted=await post("/api/v1/pharmacy/procurement/orders/"+order.id+"/submit",{});
    assert.equal(submitted.status(),200,orderNumber+" PO submission");
    const approved=await post("/api/v1/pharmacy/procurement/orders/"+order.id+"/approve",{decision:"APPROVE"});
    assert.equal(approved.status(),200,orderNumber+" PO approval");
    return order;
  };
  const makePostedGrn=async(orderId,specs,label)=>{
    const response=await post("/api/v1/pharmacy/procurement/grns",{sourceType:"PO",supplierId,orderId,coldChainStatus:"MAINTAINED",lines:specs.map(x=>({orderLineId:x.orderLineId,receivedQuantity:x.receivedQuantity,freeQuantity:x.freeQuantity||0,rejectedQuantity:0,damagedQuantity:0,shortQuantity:x.shortQuantity||0,excessQuantity:0,batchNumber:x.batchNumber,manufacturingDate:"2026-01-01",expiryDate:x.expiryDate||"2028-12-31",mrp:x.mrp}))});
    const responseText=await response.text();assert.equal(response.status(),200,label+" GRN creation: "+responseText.slice(0,250));
    const grn=JSON.parse(responseText);
    for(let i=0;i<grn.lines.length;i++){
      const line=grn.lines[i],spec=specs[i];
      const inspected=await put("/api/v1/pharmacy/procurement/grns/"+grn.id+"/lines/"+line.id+"/inspection",{barcode:label+"-"+i,batchNumber:spec.batchNumber,manufacturingDate:"2026-01-01",expiryDate:spec.expiryDate||"2028-12-31",mrp:spec.mrp,acceptedQuantity:spec.receivedQuantity,rejectedQuantity:0,damagedQuantity:0,wrongMedicine:false,notes:label+" accepted inspection"});
      assert.equal(inspected.status(),200,label+" GRN line inspection");
    }
    const posted=await postAsApprover("/api/v1/pharmacy/procurement/grns/"+grn.id+"/approve-and-post",{approve:true});
    const postedText=await posted.text();assert.equal(posted.status(),200,label+" GRN posting: "+postedText.slice(0,250));
    return grn;
  };
  const makePostedInvoice=async(order,invoiceNumber,invoiceDate,declaredTotal,freight,lines,grns)=>{
    const response=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:order.id,supplierInvoiceNumber:invoiceNumber,invoiceDate,supplierDeclaredGrandTotal:declaredTotal,freightAmount:freight,otherLandedCost:0,lines});
    const responseText=await response.text();assert.equal(response.status(),200,invoiceNumber+" invoice creation: "+responseText.slice(0,250));
    const invoice=JSON.parse(responseText);
    for(const grn of grns){
      const linked=await post("/api/v1/pharmacy/procurement/invoices/"+invoice.id+"/link-grn",{grnId:grn.id});
      const linkedText=await linked.text();assert.equal(linked.status(),200,invoiceNumber+" GRN link: "+linkedText.slice(0,250));
    }
    const posted=await post("/api/v1/pharmacy/procurement/invoices/"+invoice.id+"/post",{});
    const postedText=await posted.text();assert.equal(posted.status(),200,invoiceNumber+" invoice posting: "+postedText.slice(0,250));
    return invoice;
  };


  // B2/T2 locked partial-free invoice scenarios: free goods are declared only
  // when physically received, may be invoiced on either partial invoice, and
  // are never forced onto an invoice when the supplier did not deliver them.
  const b2OrderA=await makeApprovedOrder("B2-100-10-"+Date.now(),[{medicineId,quantity:100,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}]);
  assert.equal(Number(b2OrderA.lines[0].free_quantity),10,"B2 100+10 PO entitlement");
  const b2GrnA1=await makePostedGrn(b2OrderA.id,[{orderLineId:b2OrderA.lines[0].id,receivedQuantity:50,freeQuantity:5,shortQuantity:50,batchNumber:"B2-A1-"+Date.now(),mrp:120}],"B2-A1");
  const b2InvA1=await makePostedInvoice(b2OrderA,"B2-A-INV-1-"+Date.now(),"2027-01-02",5000,0,[{medicineId,quantity:50,freeQuantity:5,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}],[b2GrnA1]);
  const b2GrnA2=await makePostedGrn(b2OrderA.id,[{orderLineId:b2OrderA.lines[0].id,receivedQuantity:50,freeQuantity:5,shortQuantity:0,batchNumber:"B2-A2-"+Date.now(),mrp:120}],"B2-A2");
  const b2InvA2=await makePostedInvoice(b2OrderA,"B2-A-INV-2-"+Date.now(),"2027-01-02",5000,0,[{medicineId,quantity:50,freeQuantity:5,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}],[b2GrnA2]);
  const b2StockA=await pool.query("SELECT COALESCE(SUM(quantity_on_hand),0) AS qty FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3 AND batch_number LIKE 'B2-A%'",[sd.businessId,sd.branchId,medicineId]);
  const b2PostedA=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_purchase_invoices WHERE id=ANY($1::bigint[]) AND intake_status='POSTED'",[[b2InvA1.id,b2InvA2.id]]);
  check(b2PostedA.rows[0].n===2&&Number(b2StockA.rows[0].qty)===110,"B2_T2_100_plus_10_two_50_plus_5_invoices_post_stock_110");

  const b2OrderB=await makeApprovedOrder("B2-10-1-"+Date.now(),[{medicineId,quantity:10,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}]);
  const b2GrnB1=await makePostedGrn(b2OrderB.id,[{orderLineId:b2OrderB.lines[0].id,receivedQuantity:5,freeQuantity:1,shortQuantity:5,batchNumber:"B2-B1-"+Date.now(),mrp:120}],"B2-B1");
  const b2InvB1=await makePostedInvoice(b2OrderB,"B2-B-INV-1-"+Date.now(),"2027-01-02",500,0,[{medicineId,quantity:5,freeQuantity:1,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}],[b2GrnB1]);
  const b2GrnB2=await makePostedGrn(b2OrderB.id,[{orderLineId:b2OrderB.lines[0].id,receivedQuantity:5,freeQuantity:0,shortQuantity:0,batchNumber:"B2-B2-"+Date.now(),mrp:120}],"B2-B2");
  const b2InvB2=await makePostedInvoice(b2OrderB,"B2-B-INV-2-"+Date.now(),"2027-01-02",500,0,[{medicineId,quantity:5,freeQuantity:0,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}],[b2GrnB2]);
  const b2PostedB=await pool.query("SELECT COUNT(*)::int AS n FROM pharmacy_purchase_invoices WHERE id=ANY($1::bigint[]) AND intake_status='POSTED'",[[b2InvB1.id,b2InvB2.id]]);
  check(b2PostedB.rows[0].n===2,"B2_T2_10_plus_1_first_5_plus_1_then_5_plus_0");

  const b2OrderC=await makeApprovedOrder("B2-100-NO-FREE-"+Date.now(),[{medicineId,quantity:100,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}]);
  const b2GrnC=await makePostedGrn(b2OrderC.id,[{orderLineId:b2OrderC.lines[0].id,receivedQuantity:100,freeQuantity:0,shortQuantity:0,batchNumber:"B2-C-"+Date.now(),mrp:120}],"B2-C");
  const b2InvC=await makePostedInvoice(b2OrderC,"B2-C-INV-"+Date.now(),"2027-01-02",10000,0,[{medicineId,quantity:100,freeQuantity:0,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}],[b2GrnC]);
  const b2PostedC=await pool.query("SELECT intake_status FROM pharmacy_purchase_invoices WHERE id=$1",[b2InvC.id]);
  check(b2PostedC.rows[0]?.intake_status==="POSTED"&&Number(b2InvC.lines[0].free_quantity)===0,"B2_T2_100_paid_zero_free_goods_invoice_posts");

  const b2OrderD=await makeApprovedOrder("B2-OVER-FREE-"+Date.now(),[{medicineId,quantity:100,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}]);
  const b2OverFree=await post("/api/v1/pharmacy/procurement/invoices",{supplierId,purchaseOrderId:b2OrderD.id,supplierInvoiceNumber:"B2-OVER-FREE-INV-"+Date.now(),invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:10000,lines:[{medicineId,quantity:50,freeQuantity:11,purchaseRate:100,mrp:120,discountPct:0,discountAmount:0,schemeCode:buyPartialCode,schemeAmount:0,gstRate:0}]});
  const b2OverFreeText=await b2OverFree.text();
  check(b2OverFree.status()===400&&b2OverFreeText.toLowerCase().includes("free"),"B2_T2_free_quantity_above_remaining_po_entitlement_rejected");

  const t7ZeroMedicineRow=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'T7 Zero Value Medicine',0,0) RETURNING id",[sd.businessId,"T7-ZERO-"+Date.now()]);
  const t7ZeroMedicineId=Number(t7ZeroMedicineRow.rows[0].id);
  const t7Order=await makeApprovedOrder("T7-MULTI-VALUE-"+Date.now(),[
    {medicineId,quantity:10,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:medicine2,quantity:10,ptr:200,pts:180,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:t7ZeroMedicineId,quantity:10,ptr:100,pts:90,freeQuantity:0,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]);
  const t7Grn=await makePostedGrn(t7Order.id,[
    {orderLineId:t7Order.lines.find(x=>Number(x.medicine_id)===medicineId).id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T7-M1-"+Date.now(),mrp:150},
    {orderLineId:t7Order.lines.find(x=>Number(x.medicine_id)===medicine2).id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T7-M2-"+Date.now(),mrp:250},
    {orderLineId:t7Order.lines.find(x=>Number(x.medicine_id)===t7ZeroMedicineId).id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T7-M3-"+Date.now(),mrp:150}
  ],"T7-MULTI");
  const t7Invoice=await makePostedInvoice(t7Order,"T7-MULTI-INV-"+Date.now(),"2027-01-02",3100,100,[
    {medicineId,batchNumber:t7Grn.lines[0].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:medicine2,batchNumber:t7Grn.lines[1].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:200,mrp:250,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:t7ZeroMedicineId,batchNumber:t7Grn.lines[2].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:100,mrp:150,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ],[t7Grn]);
  const t7CostResponse=await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+t7Invoice.id+"/landed-cost");
  const t7Cost=(await t7CostResponse.json()).allocations.sort((a,b)=>Number(a.net_merchandise_value)-Number(b.net_merchandise_value));
  check(t7CostResponse.status()===200&&t7Cost.length===3&&Number(t7Cost[0].net_merchandise_value)===0&&Number(t7Cost[0].freight_allocated)===0&&Number(t7Cost[1].net_merchandise_value)===1000&&Number(t7Cost[1].freight_allocated)===33.33&&Number(t7Cost[2].net_merchandise_value)===2000&&Number(t7Cost[2].freight_allocated)===66.67&&t7Cost.reduce((sum,x)=>sum+Number(x.freight_allocated),0)===100,"T7_multi_line_freight_value_and_quantity_fallback");

  const t7FallbackOrder=await makeApprovedOrder("T7-QUANTITY-FALLBACK-"+Date.now(),[
    {medicineId,quantity:10,ptr:100,pts:90,freeQuantity:0,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:medicine2,quantity:10,ptr:200,pts:180,freeQuantity:0,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]);
  const t7FallbackGrn=await makePostedGrn(t7FallbackOrder.id,[
    {orderLineId:t7FallbackOrder.lines.find(x=>Number(x.medicine_id)===medicineId).id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T7-FB-M1-"+Date.now(),mrp:150},
    {orderLineId:t7FallbackOrder.lines.find(x=>Number(x.medicine_id)===medicine2).id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T7-FB-M2-"+Date.now(),mrp:250}
  ],"T7-FALLBACK");
  const t7FallbackInvoice=await makePostedInvoice(t7FallbackOrder,"T7-FALLBACK-INV-"+Date.now(),"2027-01-02",100,100,[
    {medicineId,batchNumber:t7FallbackGrn.lines[0].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:100,mrp:150,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0},
    {medicineId:medicine2,batchNumber:t7FallbackGrn.lines[1].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:200,mrp:250,discountPct:100,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ],[t7FallbackGrn]);
  const t7FallbackCost=(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+t7FallbackInvoice.id+"/landed-cost")).json()).allocations;
  check(t7FallbackCost.length===2&&t7FallbackCost.every(x=>Number(x.freight_allocated)===50),"T7_multi_line_freight_value_and_quantity_fallback");

  const t8Order=await makeApprovedOrder("T8-MULTI-GRN-"+Date.now(),[
    {medicineId,quantity:10,ptr:100,pts:90,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]);
  const t8OrderLine=t8Order.lines[0];
  const t8GrnOne=await makePostedGrn(t8Order.id,[{orderLineId:t8OrderLine.id,receivedQuantity:6,freeQuantity:0,shortQuantity:4,batchNumber:"T8-BATCH-A-"+Date.now(),mrp:150}],"T8-GRN-A");
  const t8GrnTwo=await makePostedGrn(t8Order.id,[{orderLineId:t8OrderLine.id,receivedQuantity:4,freeQuantity:0,shortQuantity:0,batchNumber:"T8-BATCH-B-"+Date.now(),mrp:150}],"T8-GRN-B");
  const t8Invoice=await makePostedInvoice(t8Order,"T8-MULTI-GRN-INV-"+Date.now(),"2027-01-02",1100,100,[
    {medicineId,batchNumber:"",expiryDate:null,quantity:10,freeQuantity:0,purchaseRate:100,mrp:150,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ],[t8GrnOne,t8GrnTwo]);
  const t8Cost=(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+t8Invoice.id+"/landed-cost")).json()).allocations.sort((a,b)=>Number(a.accepted_quantity)-Number(b.accepted_quantity));
  check(t8Cost.length===2&&Number(t8Cost[0].accepted_quantity)===4&&Number(t8Cost[0].freight_allocated)===40&&Number(t8Cost[1].accepted_quantity)===6&&Number(t8Cost[1].freight_allocated)===60&&t8Cost.reduce((sum,x)=>sum+Number(x.freight_allocated),0)===100,"T8_multi_grn_batch_allocation_is_reproducible");
  const t8CostAgain=(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+t8Invoice.id+"/landed-cost")).json()).allocations.sort((a,b)=>Number(a.accepted_quantity)-Number(b.accepted_quantity));
  check(t8CostAgain.length===2&&Number(t8CostAgain[0].freight_allocated)===40&&Number(t8CostAgain[1].freight_allocated)===60,"T8_multi_grn_batch_allocation_is_reproducible");

  const t10MedicineRow=await pool.query("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name,reorder_level,reorder_quantity) VALUES($1,$2,'T10 Landed Cost Scenario Medicine',0,0) RETURNING id",[sd.businessId,"T10-T11-"+Date.now()]);
  const t10MedicineId=Number(t10MedicineRow.rows[0].id);
  const t10Order=await makeApprovedOrder("T10-FREE-DISCOUNT-FREIGHT-"+Date.now(),[
    {medicineId:t10MedicineId,quantity:10,ptr:100,pts:90,freeQuantity:2,discountPct:10,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:5}
  ]);
  const t10Grn=await makePostedGrn(t10Order.id,[{orderLineId:t10Order.lines[0].id,receivedQuantity:10,freeQuantity:2,shortQuantity:0,batchNumber:"T10-BATCH-"+Date.now(),mrp:105}],"T10-GRN");
  const t10Invoice=await makePostedInvoice(t10Order,"T10-FREIGHT-"+Date.now(),"2026-12-30",1005,60,[
    {medicineId:t10MedicineId,batchNumber:t10Grn.lines[0].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:2,purchaseRate:100,mrp:105,discountPct:10,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:5}
  ],[t10Grn]);
  const t10Cost=(await(await page.request.get(base+"/api/v1/pharmacy/procurement/invoices/"+t10Invoice.id+"/landed-cost")).json()).allocations;
  check(t10Cost.length===1&&Number(t10Cost[0].accepted_quantity)===12&&Number(t10Cost[0].net_merchandise_value)===900&&Number(t10Cost[0].total_landed_cost)===60&&Number(t10Cost[0].effective_cost_per_unit)===80,"T10_effective_cost_includes_free_units_discount_and_freight");

  const t11Order=await makeApprovedOrder("T11-SUPPLIER-RATE-MOVEMENT-"+Date.now(),[
    {medicineId:t10MedicineId,quantity:10,ptr:110,pts:100,freeQuantity:0,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ]);
  const t11Grn=await makePostedGrn(t11Order.id,[{orderLineId:t11Order.lines[0].id,receivedQuantity:10,freeQuantity:0,shortQuantity:0,batchNumber:"T11-BATCH-"+Date.now(),mrp:160}],"T11-GRN");
  const t11Invoice=await makePostedInvoice(t11Order,"T11-RATE-"+Date.now(),"2027-01-01",1100,0,[
    {medicineId:t10MedicineId,batchNumber:t11Grn.lines[0].batch_number,expiryDate:"2028-12-31",quantity:10,freeQuantity:0,purchaseRate:110,mrp:160,discountPct:0,discountAmount:0,schemeCode:"",schemeAmount:0,gstRate:0}
  ],[t11Grn]);
  const t11Analytics=await(await page.request.get(base+"/api/v1/pharmacy/procurement/analytics/medicine/"+t10MedicineId)).json();
  const t11Movement=t11Analytics.purchasePriceHistory.find(x=>Number(x.invoice_id)===Number(t11Invoice.id));
  const t10Movement=t11Analytics.purchasePriceHistory.find(x=>Number(x.invoice_id)===Number(t10Invoice.id));
  check(t10Movement&&t10Movement.previous_purchase_rate===null&&t11Movement&&Number(t11Movement.previous_purchase_rate)===100&&Number(t11Movement.purchase_rate)===110&&Number(t11Movement.purchase_price_variance)===10&&Number(t11Movement.purchase_price_variance_pct)===10&&Number(t11Movement.landed_cost_variance)===30,"T11_supplier_rate_and_landed_cost_movements");
  check(Number(t10Movement.pre_gst_mrp_per_unit)===100&&Number(t10Movement.purchase_margin_per_unit)===20&&Number(t10Movement.purchase_margin_pct)===20&&String(t10Movement.margin_basis).includes("pre-GST"),"T12_indicative_margin_excludes_output_gst");
  await page.locator('[data-proc-tab="analytics"]').click();
  await page.getByRole("heading",{name:"Purchase Cost & Margin Analysis"}).waitFor({timeout:10000});
  await page.locator("#procAnalyticsMedicine").selectOption(String(t10MedicineId));
  await page.waitForFunction(()=>document.querySelector("#procAnalyticsResult")?.innerText.includes("Purchase history"));
  const t11Screen=await page.locator("#procAnalyticsResult").innerText();
  check(t11Screen.includes("—")&&t11Screen.includes("10")&&t11Screen.includes("30"),"T11_supplier_rate_and_landed_cost_movements");
} finally {
  await browser.close();
  await pool.end();
}
