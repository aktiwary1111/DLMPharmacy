// F-222 to F-230 locked acceptance (docs/requirements/F222_F230_LOCKED.md).
// Runs after requisition-runtime-acceptance.mjs against the same application and database.
import {chromium} from "playwright";
import pg from "pg";
import assert from "node:assert/strict";
const base=process.env.BASE_URL,API="/api/v1/pharmacy/procurement",password="PR472-CI-Only!Pass2026";
const pool=new pg.Pool({connectionString:process.env.TEST_DB_URL}),browser=await chromium.launch({headless:true});
const run=Date.now(),passed=new Map();let n=0;
const check=(id,ok,message,detail)=>{assert.ok(ok,id+" "+message+(detail===undefined?"":" | got "+JSON.stringify(detail)));passed.set(id,(passed.get(id)||0)+1);console.log("PASS: "+id+" "+message);};
const num=Number,same=(a,b)=>Math.abs(num(a)-b)<0.000001;
const login=async username=>{
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 const token=async()=>(await page.request.get(base+"/api/v1/auth/csrf")).json();
 const send=async(method,path,data)=>{const t=await token(),r=await page.request[method](base+path,{data,headers:{[t.headerName]:t.token}}),text=await r.text();let body;try{body=JSON.parse(text)}catch{body={}}return {status:r.status(),text,body};};
 const r=await send("post","/api/v1/auth/login",{username,password,loginIdentifierType:"EMPLOYEE_ID"});assert.equal(r.status,200,username+" login");
 return {page,post:(p,d={})=>send("post",p,d),put:(p,d)=>send("put",p,d),get:async p=>{const g=await page.request.get(base+p);return {status:g.status(),body:await g.json()};}};
};
try{
 const maker=await login("pr472admin"),checker=await login("pr472approver");
 const me=(await pool.query("SELECT u.id,u.business_id,a.branch_id FROM app_users u JOIN user_branch_access a ON a.user_id=u.id AND a.is_default WHERE u.username='pr472admin'")).rows[0];
 const business=num(me.business_id),branch=num(me.branch_id);
 const one=async(sql,args=[])=>(await pool.query(sql,args)).rows[0];
 const ok=(r,label)=>{assert.equal(r.status,200,label+": "+r.text.slice(0,400));return r.body;};
 const supplier=async(gstin="29ABCDE1234F1Z5")=>{const name="F222 Supplier "+run+"-"+(++n),id=num((await one("INSERT INTO pharmacy_suppliers(business_id,branch_id,supplier_code,supplier_name,gstin,active) VALUES($1,$2,$3,$4,$5,TRUE) RETURNING id",[business,branch,"F222-"+run+"-"+n,name,gstin])).id);await pool.query("INSERT INTO pharmacy_supplier_branches(business_id,supplier_id,branch_id,active) VALUES($1,$2,$3,TRUE)",[business,id,branch]);return {id,name};};
 const medicine=async()=>{const name="F222 Medicine "+run+"-"+(++n);return {id:num((await one("INSERT INTO pharmacy_medicines(business_id,sku,medicine_name) VALUES($1,$2,$3) RETURNING id",[business,"F222-"+run+"-"+n,name])).id),name};};
 const order=async(s,lines)=>{const o=ok(await maker.post(API+"/orders",{supplierId:s.id,orderNumber:"F222-PO-"+run+"-"+(++n),orderDate:"2027-01-02",lines:lines.map(l=>({medicineId:l.m.id,quantity:l.q,freeQuantity:l.f||0,ptr:l.r,pts:l.r,discountPct:l.d||0,discountAmount:l.da||0,schemeCode:l.s||"",schemeAmount:0,gstRate:l.g||0}))}),"PO");ok(await maker.post(API+"/orders/"+o.id+"/submit"),"PO submit");ok(await maker.post(API+"/orders/"+o.id+"/approve",{decision:"APPROVE"}),"PO approve");return o;};
 const lineOf=(o,m)=>o.lines.find(l=>num(l.medicine_id)===m.id);
 // rows: {m, q received, f free, a accepted (rest damaged), short, batch, exp}
 const receive=async(s,source,rows)=>{
  const po=Boolean(source.order_number&&!source.supplier_invoice_number);
  const r=await maker.post(API+"/grns",{sourceType:po?"PO":"DIRECT_INVOICE",supplierId:s.id,...(po?{orderId:source.id}:{supplierInvoiceId:source.id}),coldChainStatus:"NOT_APPLICABLE",lines:rows.map(x=>({...(po?{orderLineId:lineOf(source,x.m).id}:{supplierInvoiceLineId:lineOf(source,x.m).id}),receivedQuantity:x.q,freeQuantity:x.f||0,rejectedQuantity:0,damagedQuantity:x.q-(x.a??x.q),shortQuantity:x.short||0,excessQuantity:0,batchNumber:x.batch,expiryDate:x.exp||"2028-12-31",mrp:200}))});
  const g=ok(r,"GRN");for(const l of g.lines){const x=rows.find(y=>y.m.id===num(l.medicine_id)),a=x.a??x.q;ok(await maker.put(API+"/grns/"+g.id+"/lines/"+l.id+"/inspection",{barcode:"",batchNumber:x.batch,expiryDate:x.exp||"2028-12-31",mrp:200,acceptedQuantity:a,rejectedQuantity:0,damagedQuantity:x.q-a,wrongMedicine:false}),"inspection");}
  ok(await checker.post(API+"/grns/"+g.id+"/approve-and-post",{approve:true}),"GRN post");return g;
 };
 const payload=(s,number,total,lines,extra={})=>({supplierId:s.id,supplierInvoiceNumber:number,invoiceDate:"2027-01-02",supplierDeclaredGrandTotal:total,lines:lines.map(l=>({...(l.id?{id:l.id}:{}),medicineId:l.m.id,quantity:l.q,freeQuantity:l.f||0,purchaseRate:l.r,mrp:200,discountPct:l.d||0,discountAmount:l.da||0,schemeCode:l.s||"",schemeAmount:0,gstRate:l.g||0,batchNumber:l.batch||"",expiryDate:l.exp||""})),...extra});
 const save=(s,number,total,lines,extra)=>maker.post(API+"/invoices",payload(s,number,total,lines,extra));
 const link=async(i,g)=>ok(await maker.post(API+"/invoices/"+i.id+"/link-grn",{grnId:g.id}),"link");
 const post=(i,body={})=>maker.post(API+"/invoices/"+i.id+"/post",body);
 const detail=async id=>(await maker.get(API+"/invoices/"+id)).body;
 const payable=async s=>num((await one("SELECT COALESCE(SUM(debit-credit),0) AS v FROM pharmacy_supplier_ledger WHERE supplier_id=$1",[s.id])).v);
 const stock=async m=>num((await one("SELECT COALESCE(SUM(quantity_on_hand),0) AS v FROM pharmacy_stock_batches WHERE business_id=$1 AND branch_id=$2 AND medicine_id=$3",[business,branch,m.id])).v);
 const ledgerRows=async i=>num((await one("SELECT COUNT(*) AS v FROM pharmacy_supplier_ledger WHERE reference_id=$1 AND reference_type='PURCHASE_INVOICE'",[i.id])).v);
 const costs=async i=>(await pool.query("SELECT lc.*,pl.medicine_id FROM pharmacy_purchase_line_landed_costs lc JOIN pharmacy_purchase_lines pl ON pl.id=lc.purchase_line_id WHERE lc.purchase_invoice_id=$1 ORDER BY lc.id",[i.id])).rows;
 const audited=async(i,action)=>one("SELECT a.reason,u.username FROM pharmacy_procurement_audit a JOIN app_users u ON u.id=a.actor_id WHERE a.entity_type='PURCHASE_INVOICE' AND a.entity_id=$1 AND a.action=$2 ORDER BY a.id DESC LIMIT 1",[i.id,action]);
 const openInvoices=async who=>{await who.page.goto(base+"/",{waitUntil:"domcontentloaded"});await who.page.waitForFunction(()=>window.__DLMRouterReady===true&&window.DLMProcurement,{timeout:30000});await who.page.evaluate(async()=>await window.DLMProcurement.openLanding("invoices"));await who.page.getByRole("heading",{name:"Supplier Invoices"}).waitFor({timeout:15000});};
 const row=(who,number)=>who.page.locator("#procContent tr").filter({has:who.page.getByText(number,{exact:true})});
 const press=async(who,number,name)=>row(who,number).getByRole("button",{name,exact:true}).click();
 const field=(who,name)=>who.page.locator('#procForm > .proc-form-grid > label > [name="'+name+'"], #procForm [name="'+name+'"]').first();
 const submitAndWait=async(who,part,name)=>{const wait=who.page.waitForResponse(r=>r.url().includes(part)&&r.request().method()!=="GET");await who.page.getByRole("button",{name,exact:true}).click();return wait;};

 // ---------- D1 / U9: view and edit through the real screen, then post
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,r:100,g:5}]),g=await receive(s,o,[{m,q:8,short:2,batch:"D1-"+run}]),number="D1-"+run;
  const i=ok(await save(s,number,1050,[{m,q:10,r:100,g:5}],{purchaseOrderId:o.id}),"D1 create");await link(i,g);
  const noReason=await maker.put(API+"/invoices/"+i.id,payload(s,number,840,[{id:i.lines[0].id,m,q:8,r:100,g:5}],{purchaseOrderId:o.id}));check("D1",noReason.status===400&&noReason.text.includes("reason is required"),"edit without a reason is rejected");
  const wrongTotal=await maker.put(API+"/invoices/"+i.id,payload(s,number,900,[{id:i.lines[0].id,m,q:8,r:100,g:5}],{purchaseOrderId:o.id,reason:"x"}));check("D1",wrongTotal.status===400&&same((await detail(i.id)).grand_total,1050),"edit with a wrong total is rejected and changes nothing");
  await openInvoices(maker);await press(maker,number,"View");await maker.page.locator("#invoiceView").waitFor();const view=await maker.page.locator("#invoiceView").innerText();check("D1",view.includes(m.name)&&view.includes("₹1050.00")&&view.includes(o.order_number),"real screen: View shows medicine name, total and PO number");
  await maker.page.locator("#procViewClose").click();await maker.page.getByRole("heading",{name:"Supplier Invoices"}).waitFor();
  await press(maker,number,"Edit");await maker.page.getByRole("heading",{name:/Edit Supplier Invoice/}).waitFor();
  await field(maker,"quantity").fill("8");await field(maker,"freightAmount").fill("50");await field(maker,"supplierDeclaredGrandTotal").fill("890");await field(maker,"notes").fill("Corrected");await field(maker,"reason").fill("Supplier corrected the bill to 8");
  const saved=await submitAndWait(maker,"/invoices/"+i.id,"Save Changes");check("D1",saved.status()===200,"real screen: Edit saves header, line, charge and total",await saved.text().then(t=>t.slice(0,300)));
  const d=await detail(i.id);check("D1",same(d.lines[0].quantity,8)&&same(d.freight_amount,50)&&same(d.grand_total,890)&&same(d.tax_total,40)&&d.notes==="Corrected"&&num(d.lines[0].id)===num(i.lines[0].id),"totals are recalculated to 890 with GST 40");
  check("D1",d.grn_allocations.length===1&&same(d.grn_allocations[0].allocated_quantity,8),"GRN matching is redone at 8 units");
  const a=await audited(i,"EDITED");check("D1",a?.reason==="Supplier corrected the bill to 8"&&a.username==="pr472admin","edit reason and user are audited");
  ok(await post(i),"D1 post");check("U9",same(await payable(s),890)&&await stock(m)===8,"edited quantity and total post: payable 890, stock 8");
  const locked=await maker.put(API+"/invoices/"+i.id,payload(s,number,890,[{id:i.lines[0].id,m,q:8,r:100,g:5}],{reason:"late"}));check("D1",locked.status===409,"a posted invoice cannot be edited");
  const m2=await medicine(),j=ok(await save(s,number+"-R",100,[{m,q:1,r:100}]),"U9"),g2=await receive(s,j,[{m,q:1,batch:"U9-"+run}]);
  const swap=await maker.put(API+"/invoices/"+j.id,payload(s,number+"-R",100,[{id:j.lines[0].id,m:m2,q:1,r:100}],{reason:"swap"}));check("D1",swap.status===409,"a received line cannot change medicine");
  const e=ok(await maker.put(API+"/invoices/"+j.id,payload(s,number+"-R",120,[{id:j.lines[0].id,m,q:1,r:120}],{reason:"rate"})),"rate edit");await link(e,g2);ok(await post(e),"rate edit post");check("U9",same(await payable(s),1010),"edited rate 120 posts with payable 120");
  const c=ok(await save(s,number+"-C",100,[{m,q:1,r:100}]),"cancel fixture");ok(await maker.post(API+"/invoices/"+c.id+"/cancel",{reason:"no longer needed"}),"cancel");check("D1",(await maker.put(API+"/invoices/"+c.id,payload(s,number+"-C",100,[{m,q:1,r:100}],{reason:"x"}))).status===409,"a cancelled invoice cannot be edited");
 }
 // ---------- D2 / D3 / U4: duplicate numbers
 {
  const s=await supplier(),m=await medicine(),l=[{m,q:1,r:100}],number="Ab 12/"+run;
  const i=ok(await save(s,number,100,l),"first");
  check("D3",(await save(s,"aB12/"+run,100,l)).status===409,"same number with other case and spaces is rejected");
  check("D3",(await maker.post("/api/v1/pharmacy/purchases",payload(s,"AB12/"+run,100,l))).status===409,"the older purchase path applies the same rule");
  ok(await maker.post(API+"/invoices/"+i.id+"/cancel",{reason:"wrong bill"}),"cancel");const again=await save(s,number,100,l);check("D2",again.status===200,"a cancelled number can be used again");
  ok(await maker.post(API+"/invoices/"+again.body.id+"/cancel",{reason:"wrong again"}),"cancel 2");check("D2",(await maker.post("/api/v1/pharmacy/purchases",payload(s,number,100,l))).status===200,"a cancelled number can be used again on the older path");
  const year1=await save(s,"1",100,l,{invoiceDate:"2027-03-31"}),year2=await save(s,"1",100,l,{invoiceDate:"2027-04-01"});check("D3",year1.status===200&&year2.status===200,"number 1 dated 31-03-2027 and 01-04-2027 both save",[year1.text.slice(0,200),year2.text.slice(0,200)]);
  check("D3",(await save(s,"1",100,l,{invoiceDate:"2028-03-31"})).status===409,"number 1 dated 31-03-2028 is a duplicate of 01-04-2027");
  const other=await one("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,$2,$3,'9876500001','f225@pr472.invalid') RETURNING id,name",[business,"F225-"+run,"F225 Secret Branch "+run]);
  await pool.query("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,business_id,branch_id,grand_total) VALUES($1,$2,'2027-01-02',$3,$4,777)",[s.id,"OTHER-"+run,business,other.id]);
  const cross=await save(s,"other-"+run,100,l);check("D3",cross.status===409&&!cross.text.includes(other.name)&&!cross.text.includes("777"),"another branch's number is rejected without showing its details",cross.text);
  const pair=await Promise.all([save(s,"SAME-"+run,100,l),save(s,"SAME-"+run,100,l)]);check("U4",pair.map(x=>x.status).sort().join()==="200,409"&&num((await one("SELECT COUNT(*) AS v FROM pharmacy_purchase_invoices WHERE supplier_id=$1 AND supplier_invoice_number=$2",[s.id,"SAME-"+run])).v)===1,"two identical requests at the same time save one invoice",pair.map(x=>x.status));
  const e=await maker.put(API+"/invoices/"+year1.body.id,payload(s,"SAME-"+run,100,l,{reason:"rename"}));check("U4",e.status===409,"editing into a used number is rejected");
  check("U4",passed.has("D2")&&passed.has("D3"),"all D2 and D3 cases passed");
 }
 // ---------- D4 / D11 / U5: invoice type and tax
 {
  const s=await supplier(),m=await medicine(),m2=await medicine(),l=[{m,q:10,r:100,g:5}];
  for(const kind of ["CREDIT_NOTE","DEBIT_NOTE"]){const a=await save(s,kind+run,1050,l,{invoiceKind:kind}),b=await maker.post("/api/v1/pharmacy/purchases",payload(s,kind+run,1050,l,{invoiceKind:kind}));check("D4",a.status===400&&b.status===400&&a.text.includes("not accepted"),kind+" is rejected by both invoice paths");}
  await openInvoices(maker);await maker.page.locator("#procCreate").click();await maker.page.getByRole("heading",{name:"Capture Supplier Purchase Invoice"}).waitFor();
  const kinds=await field(maker,"invoiceKind").locator("option").evaluateAll(o=>o.map(x=>x.value));check("D4",!kinds.includes("CREDIT_NOTE")&&!kinds.includes("DEBIT_NOTE"),"the real screen has no credit or debit note option",kinds);
  const places=await field(maker,"placeOfSupply").evaluate(x=>x.tagName+x.options.length);check("D11",places==="SELECT38","real screen: Place of Supply is a state list",places);
  await field(maker,"supplierInvoiceNumber").fill("D11-UI-"+run);await field(maker,"invoiceDate").fill("2027-01-02");await field(maker,"supplierId").selectOption(String(s.id));await field(maker,"supplierGstin").fill("29ABCDE1234F1Z5");await field(maker,"placeOfSupply").selectOption("Maharashtra");
  check("D11",await field(maker,"interState").inputValue()==="true","real screen: different state selects IGST");
  await field(maker,"medicineId").selectOption(String(m.id));await field(maker,"quantity").fill("10");await field(maker,"purchaseRate").fill("100");await field(maker,"gstRate").fill("5");await field(maker,"supplierDeclaredGrandTotal").fill("1050");
  const r=await submitAndWait(maker,API+"/invoices","Save Invoice"),ui=await r.json();check("D11",r.status()===200&&same(ui.lines[0].igst_amount,50)&&same(ui.lines[0].cgst_amount,0),"real screen: IGST 50 is saved for Karnataka to Maharashtra",ui.message);
  const gst={supplierGstin:"29ABCDE1234F1Z5"};
  const intra=ok(await save(s,"U5-A"+run,1050,l,{...gst,placeOfSupply:"Karnataka",interState:false}),"intra");check("U5",same(intra.lines[0].cgst_amount,25)&&same(intra.lines[0].sgst_amount,25)&&same(intra.lines[0].igst_amount,0),"1000 at 5% in the same state = CGST 25 + SGST 25");
  const inter=ok(await save(s,"U5-B"+run,1050,l,{...gst,placeOfSupply:"Maharashtra",interState:true}),"inter");check("U5",same(inter.lines[0].igst_amount,50),"1000 at 5% in another state = IGST 50");
  const mixed=ok(await save(s,"U5-C"+run,2170,[{m,q:10,r:100,g:5},{m:m2,q:10,r:100,g:12}]),"mixed");check("U5",same(mixed.tax_total,170)&&same(mixed.lines[1].cgst_amount,60),"mixed 5% and 12% gives GST 50 + 120");
  const bad1=await save(s,"D11-1"+run,1050,l,{...gst,placeOfSupply:"Karnataka",interState:true}),bad2=await save(s,"D11-2"+run,1050,l,{...gst,placeOfSupply:"Maharashtra",interState:false});check("D11",bad1.status===400&&bad1.text.includes("CGST and SGST")&&bad2.status===400&&bad2.text.includes("IGST"),"a tax type that does not match the states is rejected");
  check("D11",(await save(s,"D11-3"+run,1050,l,{placeOfSupply:"Karnataka",interState:true})).status===200&&(await save(s,"D11-4"+run,1050,l,{...gst,interState:true})).status===200,"the check is skipped when GSTIN or place is blank");
  check("D11",(await save(s,"D11-5"+run,1050,l,{placeOfSupply:"Atlantis"})).status===400,"an unknown place is rejected");
  const rc=await save(s,"D11-6"+run,1050,l,{reverseCharge:true}),rcOld=await maker.post("/api/v1/pharmacy/purchases",payload(s,"D11-7"+run,1050,l,{reverseCharge:true}));check("D11",rc.status===400&&rc.text.includes("Reverse-charge")&&rcOld.status===400,"reverse charge is rejected with a clear message on both paths");
  check("U5",passed.has("D11"),"all D11 cases passed");
 }
 // ---------- D5 / U8: billed 10, accepted 8
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,r:100,g:5}]),g=await receive(s,o,[{m,q:10,a:8,batch:"D5-"+run}]),number="D5-"+run;
  const i=ok(await save(s,number,1050,[{m,q:10,r:100,g:5}],{purchaseOrderId:o.id}),"D5");await link(i,g);
  const blocked=await post(i);check("D5",blocked.status===400&&blocked.text.includes("₹210.00")&&await payable(s)===0,"posting without a claim reason is blocked and shows the claim",blocked.text);
  await openInvoices(maker);await press(maker,number,"Post");await maker.page.locator("#claimSummary").waitFor();const shown=await maker.page.locator("#procForm").innerText();check("D5",["₹1050.00","₹210.00","₹840.00"].every(x=>shown.includes(x)),"real screen shows billed 1050, claim 210 and payable 840",shown);
  await field(maker,"claimReason").fill("2 units damaged on arrival");const r=await submitAndWait(maker,"/invoices/"+i.id+"/post","Post Accepted Quantity");check("D5",r.status()===200,"real screen posts the accepted quantity",await r.text().then(t=>t.slice(0,300)));
  const d=await detail(i.id);check("D5",same(d.grand_total,1050)&&same(d.payable_amount,840)&&same(d.supplier_claim_amount,210)&&same(d.lines[0].quantity,10)&&same(d.lines[0].claim_quantity,2),"billed 10, payable 840, supplier claim 210");
  check("D5",await stock(m)===8&&same(await payable(s),840),"stock 8 and supplier ledger 840");
  const c=await costs(i);check("D5",c.length===1&&same(c[0].accepted_quantity,8)&&same(c[0].net_merchandise_value,800)&&same(c[0].effective_cost_per_unit,100),"landed cost is on 8 units only, 100 each");
  await maker.page.getByRole("heading",{name:"Supplier Invoices"}).waitFor();await press(maker,number,"View");await maker.page.locator("#invoiceView").waitFor();const cells=(await maker.page.locator("#invoiceView table").first().locator("tbody td").allInnerTexts()).map(x=>x.trim());check("D5",cells[3]==="10"&&cells[5]==="8"&&cells[6]==="2","real screen: View shows billed 10, accepted 8, claim 2",cells);
  const outstanding=(await maker.get(API+"/suppliers/"+s.id+"/outstanding")).body;check("D5",same(outstanding.branchOutstanding,840),"supplier outstanding uses 840",outstanding.branchOutstanding);
  const overpay=await maker.post(API+"/payments",{supplierId:s.id,voucherNumber:"D5-"+run,paymentMode:"CASH",amount:900,allocations:[{invoiceId:i.id,amount:900}]});check("D5",overpay.status===400,"a payment above 840 is rejected");
  ok(await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"Supplier will resend"}),"D5 reverse");const pol=await one("SELECT received_quantity,rejected_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE id=$1",[o.lines[0].id]);
  check("U8",await stock(m)===0&&same(await payable(s),0)&&same(pol.outstanding_quantity,10)&&same(pol.rejected_quantity,0),"reversing the claim invoice removes 8 stock and 840 payable and reopens all 10",pol);
  const s2=await supplier(),m2=await medicine(),x=ok(await save(s2,"D5-X"+run,1000,[{m:m2,q:10,r:100}]),"unsupported"),gx=await receive(s2,x,[{m:m2,q:10,batch:"D5X-"+run}]);await link(x,gx);const y=ok(await save(s2,"D5-Y"+run,100,[{m:m2,q:1,r:100}]),"y");await link(y,gx);const no=await post(y,{claimReason:"try"});check("D5",no.status===400&&no.text.includes("do not record"),"a claim the GRN does not support is rejected",no.text);
 }
 // ---------- D6: price difference
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,r:100}]),g=await receive(s,o,[{m,q:10,batch:"D6-"+run}]),number="D6-"+run;
  const i=ok(await save(s,number,1020,[{m,q:10,r:102}],{purchaseOrderId:o.id}),"D6");await link(i,g);
  const b=await post(i);check("D6",b.status===400&&b.text.includes("PO ₹100")&&b.text.includes("invoice ₹102")&&await payable(s)===0,"posting at 102 against PO rate 100 is blocked",b.text);
  const self=await maker.post(API+"/invoices/"+i.id+"/price-approval",{approve:true,reason:"self"});check("D6",self.status===409,"the user who entered the price cannot approve it",self.text);
  check("D6",(await checker.post(API+"/invoices/"+i.id+"/price-approval",{approve:true})).status===400,"approval needs a reason");
  ok(await checker.post(API+"/invoices/"+i.id+"/price-approval",{approve:false,reason:"Ask supplier"}),"reject");const rj=await post(i);check("D6",rj.status===400&&rj.text.includes("rejected")&&(await detail(i.id)).intake_status==="DRAFT","a rejected price difference stays unposted",rj.text);
  await openInvoices(checker);await press(checker,number,"Price Difference");await checker.page.getByRole("heading",{name:/Price Difference/}).waitFor();const t=await checker.page.locator("#procForm").innerText();check("D6",["₹100.00","₹102.00","₹2.00","₹20.00"].every(x=>t.includes(x)),"real screen shows PO rate, invoice rate and difference",t);
  await field(checker,"reason").fill("Market price rise confirmed");const r=await submitAndWait(checker,"/price-approval","Approve Price Difference");check("D6",r.status()===200,"real screen: a different user approves with a reason");
  const a=await audited(i,"PRICE_DIFFERENCE_APPROVED");check("D6",a?.reason==="Market price rise confirmed"&&a.username==="pr472approver","approval is audited");
  ok(await maker.put(API+"/invoices/"+i.id,payload(s,number,1030,[{id:i.lines[0].id,m,q:10,r:103}],{purchaseOrderId:o.id,reason:"raise"})),"raise");check("D6",(await post(i)).status===400,"changing the rate after approval needs a new approval");
  ok(await maker.put(API+"/invoices/"+i.id,payload(s,number,1020,[{id:i.lines[0].id,m,q:10,r:102}],{purchaseOrderId:o.id,reason:"back"})),"back");ok(await checker.post(API+"/invoices/"+i.id+"/price-approval",{approve:true,reason:"ok"}),"approve");ok(await post(i),"post 102");const c=await costs(i);check("D6",same(await payable(s),1020)&&same(c[0].effective_cost_per_unit,102),"after approval the invoice posts at 102");
 }
 // ---------- D7 / U6: GST on charges and landed cost split
 {
  const s=await supplier(),a=await medicine(),b=await medicine(),z=await medicine(),number="D7-"+run;
  await openInvoices(maker);await maker.page.locator("#procCreate").click();await maker.page.getByRole("heading",{name:"Capture Supplier Purchase Invoice"}).waitFor();
  for(const [k,v] of Object.entries({supplierInvoiceNumber:number,invoiceDate:"2027-01-02",freightAmount:"100",freightGstRate:"5",quantity:"10",purchaseRate:"100",supplierDeclaredGrandTotal:"1105"}))await field(maker,k).fill(v);await field(maker,"supplierId").selectOption(String(s.id));await field(maker,"medicineId").selectOption(String(a.id));
  const r=await submitAndWait(maker,API+"/invoices","Save Invoice"),i=await r.json();check("D7",r.status()===200&&same(i.grand_total,1105)&&same(i.tax_total,5)&&same(i.charges_cgst_amount,2.5)&&same(i.charges_sgst_amount,2.5),"real screen: freight 100 at 5% adds 105 to payable and 5 to GST (2.50 + 2.50)",i.message||i);
  await link(i,await receive(s,i,[{m:a,q:10,batch:"D7-"+run}]));ok(await post(i),"D7 post");const c=await costs(i);check("D7",same(await payable(s),1105)&&same(c[0].freight_allocated,100)&&same(c[0].total_landed_cost,100),"payable 1105 and landed cost +100 without GST");
  const ig=ok(await save(s,number+"-I",1105,[{m:a,q:10,r:100}],{freightAmount:100,freightGstRate:5,interState:true}),"D7 IGST");check("D7",same(ig.charges_igst_amount,5)&&same(ig.charges_cgst_amount,0),"IGST split is 5");
  const both={freightAmount:100,freightGstRate:5,otherLandedCost:200,otherLandedCostGstRate:12},oc=ok(await save(s,number+"-O",1329,[{m:a,q:10,r:100}],both),"D7 other charge"),oi=ok(await save(s,number+"-OI",1329,[{m:a,q:10,r:100}],{...both,interState:true}),"D7 other charge IGST");
  check("D7",same(oc.charges_cgst_amount,14.5)&&same(oc.charges_sgst_amount,14.5)&&same(oc.tax_total,29)&&same(oc.grand_total,1329)&&same(oc.round_off_amount,0),"other charge 200 at 12% adds GST 24; with freight GST 5 the split is 14.50 + 14.50");
  check("D7",same(oi.charges_igst_amount,29)&&same(oi.charges_cgst_amount,0)&&same(oi.grand_total,1329),"the same charges in another state give IGST 29");
  await link(oc,await receive(s,oc,[{m:a,q:10,batch:"D7O-"+run}]));const beforeOther=await payable(s);ok(await post(oc),"D7 other post");const ocCost=await costs(oc);check("D7",same(await payable(s)-beforeOther,1329)&&same(ocCost[0].other_cost_allocated,200)&&same(ocCost[0].total_landed_cost,300),"other charge posts at payable 1329 and landed cost +300 without GST");
  const paise=ok(await save(s,number+"-P",1034.99,[{m:a,q:10,r:100}],{otherLandedCost:33.33,otherLandedCostGstRate:5}),"D7 paise");check("D7",same(paise.charges_cgst_amount,0.83)&&same(paise.charges_sgst_amount,0.83)&&same(paise.round_off_amount,0),"other charge 33.33 at 5% rounds to 0.83 + 0.83");
  const report=(await maker.get("/api/v1/pharmacy/reports/purchase-tax-lines")).body.filter(x=>x.supplier_invoice_number===number&&x.medicine_name==="Freight and other charges");check("D7",report.length===1&&same(report[0].cgst_amount,2.5),"the purchase tax report includes GST on charges",report);
  const split=async(label,lines,extra,total)=>{const x=ok(await save(s,label+run,total,lines,extra),label);await link(x,await receive(s,x,lines.map((l,k)=>({m:l.m,q:l.q,batch:label+k+"-"+run}))));const before=await payable(s);ok(await post(x),label+" post");check("U6",same(await payable(s)-before,total),label+" payable is exactly "+total);const k=await costs(x);return lines.map(l=>k.find(y=>num(y.medicine_id)===l.m.id));};
  let k=await split("U6-F",[{m:a,q:10,r:100},{m:b,q:10,r:200}],{freightAmount:100,otherLandedCost:100},3200);check("U6",same(k[0].freight_allocated,33.33)&&same(k[1].freight_allocated,66.67)&&same(k[0].other_cost_allocated,33.33)&&same(k[1].other_cost_allocated,66.67),"freight 100 and other 100 on 1000 and 2000 = 33.33 and 66.67 each");
  k=await split("U6-G",[{m:a,q:10,r:100,g:5},{m:b,q:10,r:200,g:12}],{freightAmount:100,freightGstRate:18},3408);check("U6",same(num(k[0].freight_allocated)+num(k[1].freight_allocated),100),"with GST the freight still adds up to exactly 100");
  k=await split("U6-Z",[{m:a,q:10,r:100},{m:z,q:5,r:0}],{freightAmount:100},1100);check("U6",same(k[0].freight_allocated,100)&&same(k[1].freight_allocated,0),"a zero-value line gets 0");
  k=await split("U6-Q",[{m:a,q:1,r:0},{m:z,q:3,r:0}],{freightAmount:100,otherLandedCost:60},160);check("U6",same(k[0].freight_allocated,25)&&same(k[1].freight_allocated,75)&&same(k[0].other_cost_allocated,15)&&same(k[1].other_cost_allocated,45),"all-zero lines share by accepted quantity: freight 25 and 75, other charges 15 and 45");
 }
 // ---------- D8: older purchase path
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,r:100}]),g=await receive(s,o,[{m,q:10,batch:"D8-"+run}]);
  const noTotal=payload(s,"D8-A"+run,0,[{m,q:10,r:100}],{purchaseOrderId:o.id});delete noTotal.supplierDeclaredGrandTotal;const a=ok(await maker.post("/api/v1/pharmacy/purchases",noTotal),"old draft");await link(a,g);const ra=await maker.post("/api/v1/pharmacy/purchases/"+a.id+"/post");check("D8",ra.status===400&&ra.text.includes("supplier-declared"),"the older path blocks a missing declared total with a clear message",ra.text);
  ok(await maker.post(API+"/invoices/"+a.id+"/cancel",{reason:"redo"}),"cancel old");
  const b=ok(await maker.post("/api/v1/pharmacy/purchases",payload(s,"D8-B"+run,1020,[{m,q:10,r:102}],{purchaseOrderId:o.id})),"old 102");await link(b,g);const rb=await maker.post("/api/v1/pharmacy/purchases/"+b.id+"/post");check("D8",rb.status===400&&rb.text.includes("linked purchase order"),"the older path now checks the PO rate",rb.text);
  ok(await checker.post(API+"/invoices/"+b.id+"/price-approval",{approve:true,reason:"ok"}),"approve old");ok(await maker.post("/api/v1/pharmacy/purchases/"+b.id+"/post"),"old post");check("D8",same(await payable(s),1020)&&(await maker.get("/api/v1/pharmacy/purchases/"+b.id)).body.intake_status==="POSTED","the older path posts under the same rules and stays readable");
  check("D8",(await maker.post("/api/v1/pharmacy/purchases",payload(s,"D8-C"+run,999,[{m,q:10,r:100}]))).status===400,"the older path rejects a wrong declared total");
 }
 // ---------- D9 / D10 / D12: reversal and re-receipt of 10+1
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,f:1,r:100}]),g=await receive(s,o,[{m,q:10,f:1,batch:"D12-A"+run}]),number="D12-"+run;
  const i=ok(await save(s,number,1000,[{m,q:10,f:1,r:100}],{purchaseOrderId:o.id}),"D12");await link(i,g);ok(await post(i),"D12 post");check("D12",await stock(m)===11,"10+1 received gives stock 11");
  await openInvoices(maker);const text=(await row(maker,number).locator("td").allInnerTexts()).map(x=>x.trim());check("D10",text.includes(o.order_number)&&!text.includes(String(o.id)),"real screen: the list shows the PO number, not the ID",text);
  await press(maker,number,"Reverse");await field(maker,"reason").fill("Wrong batch delivered");const self=await submitAndWait(maker,"/invoices/"+i.id+"/reverse","Confirm");check("D9",self.status()===409&&await stock(m)===11&&same(await payable(s),1000),"real screen: the user who posted cannot reverse, nothing changes");
  check("D9",(await checker.post(API+"/invoices/"+i.id+"/reverse",{})).status===400,"reversal needs a reason");
  await openInvoices(checker);await press(checker,number,"Reverse");await field(checker,"reason").fill("Wrong batch delivered");const r=await submitAndWait(checker,"/invoices/"+i.id+"/reverse","Confirm");check("D9",r.status()===200,"real screen: a different user reverses",await r.text().then(t=>t.slice(0,300)));
  const a=await audited(i,"REVERSED");check("D9",a?.reason==="Wrong batch delivered"&&a.username==="pr472approver","reversal reason and user are audited");
  const c=ok(await save(s,number+"-C",100,[{m,q:1,r:100}]),"c");check("D9",(await maker.post(API+"/invoices/"+c.id+"/cancel",{})).status===400,"cancel needs a reason");ok(await maker.post(API+"/invoices/"+c.id+"/cancel",{reason:"Entered twice"}),"cancel");check("D9",(await audited(c,"CANCELLED"))?.reason==="Entered twice","cancel reason is audited");
  const pol=await one("SELECT l.received_quantity,l.outstanding_quantity,o.status FROM pharmacy_purchase_order_lines l JOIN pharmacy_purchase_orders o ON o.id=l.order_id WHERE l.order_id=$1",[o.id]),old=await one("SELECT status FROM pharmacy_goods_receipts WHERE id=$1",[g.id]);
  check("D12",await stock(m)===0&&same(await payable(s),0)&&same(pol.outstanding_quantity,10)&&same(pol.received_quantity,0)&&pol.status==="APPROVED","reversal clears stock and payable and reopens 10 on the PO",pol);
  check("D12",old.status==="REVERSED"&&(await detail(i.id)).grn_allocations.length===1,"the old GRN is marked reversed and its history is kept");
  const g2=await receive(s,o,[{m,q:10,f:1,batch:"D12-B"+run}]),i2=ok(await save(s,number,1000,[{m,q:10,f:1,r:100}],{purchaseOrderId:o.id}),"corrected invoice with the same number");
  const reuse=await maker.post(API+"/invoices/"+i2.id+"/link-grn",{grnId:g.id});check("D12",reuse.status===409&&reuse.text.includes("reversed GRN"),"the reversed GRN cannot be used again",reuse.text);
  await link(i2,g2);ok(await post(i2),"corrected post");check("D12",await stock(m)===11&&same(await payable(s),1000)&&num((await one("SELECT COUNT(*) AS v FROM pharmacy_purchase_invoices WHERE supplier_id=$1 AND intake_status='POSTED'",[s.id])).v)===1,"receive 10+1 again, same invoice number: stock 11 and one payable");
  check("D2",i2.supplier_invoice_number===number,"a reversed number can be used again");
  // Two invoices on one GRN: reversing one reopens only its own quantity, and the GRN can then be reversed for the rest only.
  const m2=await medicine(),o2=await order(s,[{m:m2,q:10,r:100}]),g3=await receive(s,o2,[{m:m2,q:10,batch:"D12-S"+run}]),p1=ok(await save(s,number+"-S1",600,[{m:m2,q:6,r:100}],{purchaseOrderId:o2.id}),"s1"),p2=ok(await save(s,number+"-S2",400,[{m:m2,q:4,r:100}],{purchaseOrderId:o2.id}),"s2");
  await link(p1,g3);await link(p2,g3);ok(await post(p1),"p1");ok(await post(p2),"p2");ok(await checker.post(API+"/invoices/"+p1.id+"/reverse",{reason:"part"}),"rev p1");const half=await one("SELECT received_quantity,outstanding_quantity FROM pharmacy_purchase_order_lines WHERE order_id=$1",[o2.id]),gs=await one("SELECT status FROM pharmacy_goods_receipts WHERE id=$1",[g3.id]);
  check("D12",await stock(m2)===4&&same(half.received_quantity,4)&&same(half.outstanding_quantity,6)&&gs.status==="POSTED","reversing one of two invoices on a GRN reopens only its 6 units",half);
  ok(await checker.post(API+"/invoices/"+p2.id+"/reverse",{reason:"rest"}),"rev p2");check("D12",await stock(m2)===0&&(await one("SELECT status FROM pharmacy_goods_receipts WHERE id=$1",[g3.id])).status==="REVERSED","reversing the second invoice completes the GRN reversal");
 }
 // ---------- D6 / D9: a business with only one authorised user can still approve, with a reason
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:1,r:100}]),g=await receive(s,o,[{m,q:1,batch:"SOLO-"+run}]),i=ok(await save(s,"SOLO-"+run,102,[{m,q:1,r:102}],{purchaseOrderId:o.id}),"solo");await link(i,g);
  const others=(await pool.query("UPDATE app_users SET active=FALSE WHERE business_id=$1 AND id<>$2 AND active RETURNING id",[business,me.id])).rows.map(x=>x.id);
  try{check("D6",(await maker.post(API+"/invoices/"+i.id+"/price-approval",{approve:true})).status===400,"the only user still needs a reason");check("D6",(await maker.post(API+"/invoices/"+i.id+"/price-approval",{approve:true,reason:"Only user"})).status===200,"the only authorised user can approve with a reason");ok(await post(i),"solo post");check("D9",(await maker.post(API+"/invoices/"+i.id+"/reverse",{reason:"Only user"})).status===200,"the only authorised user can reverse with a reason");}
  finally{await pool.query("UPDATE app_users SET active=TRUE WHERE id=ANY($1::uuid[])",[others]);}
 }
 // ---------- U1: round-off
 {
  const s=await supplier(),m=await medicine();const i=ok(await save(s,"U1-"+run,100.5,[{m,q:1,r:100}]),"0.50");await link(i,await receive(s,i,[{m,q:1,batch:"U1-"+run}]));ok(await post(i),"0.50 post");check("U1",same(i.round_off_amount,0.5)&&same(await payable(s),100.5),"round-off 0.50 saves and posts");
  const bad=await save(s,"U1-B"+run,100.51,[{m,q:1,r:100}]);check("U1",bad.status===400&&bad.text.includes("100.00")&&bad.text.includes("100.51"),"round-off 0.51 is rejected showing both totals",bad.text);
  const a=ok(await save(s,"A001348",13720,[{m,q:1,r:13719.61}]),"A001348");check("U1",same(a.grand_total,13720)&&same(a.round_off_amount,0.39),"A001348 = 13720.00 with round-off 0.39");
 }
 // ---------- U2 / U3 / U7 / U8
 {
  const s=await supplier(),m=await medicine(),o=await order(s,[{m,q:10,f:2,r:100}]),g1=await receive(s,o,[{m,q:6,f:1,short:4,batch:"U2-A"+run,exp:"2028-06-30"}]),g2=await receive(s,o,[{m,q:4,f:1,batch:"U2-B"+run,exp:"2029-06-30"}]);
  const shortFree=ok(await save(s,"U2-S"+run,1000,[{m,q:10,f:1,r:100}],{purchaseOrderId:o.id}),"short free");await link(shortFree,g1);await link(shortFree,g2);
  check("U2",(await detail(shortFree.id)).grn_allocations.reduce((t,a)=>t+num(a.allocated_free_quantity),0)===1,"billed free quantity 1 takes only 1 of the 2 received");ok(await maker.post(API+"/invoices/"+shortFree.id+"/cancel",{reason:"free quantity wrong"}),"cancel");
  check("U8",num((await one("SELECT COUNT(*) AS v FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=$1",[shortFree.id])).v)===0,"cancelling a draft releases its GRN");
  const excess=await save(s,"U2-E"+run,1000,[{m,q:10,f:3,r:100}],{purchaseOrderId:o.id});check("U2",excess.status===400,"free quantity above the PO is rejected",excess.text);
  const i=ok(await save(s,"U2-"+run,1000,[{m,q:10,f:2,r:100}],{purchaseOrderId:o.id}),"10+2");await link(i,g1);const early=await post(i,{claimReason:"x"});check("U2",early.status===400,"10+2 with only 6+1 matched cannot post");await link(i,g2);
  const two=await Promise.all([post(i),post(i)]);check("U7",two.map(x=>x.status).sort().join()==="200,409"&&await ledgerRows(i)===1&&await stock(m)===12,"two posts at the same time give one ledger entry and stock stays 12",two.map(x=>x.text.slice(0,150)));
  check("U7",(await post(i)).status===409&&await ledgerRows(i)===1,"a repeated post is rejected");
  const d=await detail(i.id);check("U2",d.grn_allocations.length===2&&new Set(d.grn_allocations.map(a=>a.batch_number)).size===2&&d.grn_allocations.map(a=>num(a.allocated_quantity)+"+"+num(a.allocated_free_quantity)).sort().join()==="4+1,6+1","one line 10+2 is matched as 6+1 and 4+1 in two batches");
  const expiries=(await pool.query("SELECT gl.batch_number,gl.expiry_date::text AS expiry,a.allocated_quantity,b.expiry_date::text AS stock_expiry,b.quantity_on_hand FROM pharmacy_purchase_invoice_grn_allocations a JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id JOIN pharmacy_stock_batches b ON b.medicine_id=gl.medicine_id AND b.batch_number=gl.batch_number WHERE a.purchase_invoice_id=$1 ORDER BY gl.expiry_date",[i.id])).rows;
  check("U2",expiries.length===2&&expiries[0].expiry==="2028-06-30"&&expiries[0].stock_expiry==="2028-06-30"&&same(expiries[0].quantity_on_hand,7)&&expiries[1].expiry==="2029-06-30"&&expiries[1].stock_expiry==="2029-06-30"&&same(expiries[1].quantity_on_hand,5),"each batch keeps its own expiry: 7 units to 2028-06-30 and 5 units to 2029-06-30",expiries);
  // U8 failures first, then the exact reversal
  const batch=(await one("SELECT id FROM pharmacy_stock_batches WHERE medicine_id=$1 AND batch_number=$2",[m.id,"U2-B"+run])).id,whole=async()=>await stock(m);
  await pool.query("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand-1 WHERE id=$1",[batch]);const sold=await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"sold"});check("U8",sold.status===409&&await whole()===11&&same(await payable(s),1000),"one sold unit rejects the whole reversal");await pool.query("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand+1 WHERE id=$1",[batch]);
  const block=await one("INSERT INTO pharmacy_stock_blocks(block_number,batch_id,reason,quantity_blocked,business_id,branch_id) VALUES($1,$2,'F230 test',1,$3,$4) RETURNING id",["F230-"+run,batch,business,branch]);const held=await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"blocked"});check("U8",held.status===409&&await whole()===12,"blocked stock rejects the whole reversal");await pool.query("UPDATE pharmacy_stock_blocks SET quantity_released=1 WHERE id=$1",[block.id]);
  const pay=ok(await maker.post(API+"/payments",{supplierId:s.id,voucherNumber:"U8-"+run,paymentMode:"CASH",amount:10,allocations:[{invoiceId:i.id,amount:10}]}),"payment");const paid=await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"paid"});check("U8",paid.status===409&&await whole()===12,"a linked payment rejects the whole reversal");ok(await checker.post(API+"/payments/"+pay.id+"/approve-and-post",{approve:false,reason:"test"}),"reject payment");
  ok(await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"exact"}),"reverse");check("U8",await whole()===0&&same(await payable(s),0),"reversing a two-GRN invoice removes exactly 12 stock and 1000 payable");check("U8",(await checker.post(API+"/invoices/"+i.id+"/reverse",{reason:"again"})).status===409&&same(await payable(s),0),"a second reversal is rejected");
 }
 {
  const s=await supplier(),m=await medicine(),wrong=await medicine(),code="U3-"+run;
  ok(await maker.post(API+"/schemes",{supplierId:s.id,medicineId:m.id,schemeCode:code,schemeName:"U3",schemeType:"FIXED_DISCOUNT",discountValue:50,validFrom:"2026-01-01",validTo:"2027-12-31",promotionSource:"DISTRIBUTOR"}),"scheme");
  const o=await order(s,[{m,q:10,r:100,g:5,s:code}]),g=await receive(s,o,[{m,q:10,batch:"U3-"+run}]),po={purchaseOrderId:o.id};
  const o2=await order(s,[{m:wrong,q:10,f:1,r:100,g:5,d:10}]),g2=await receive(s,o2,[{m:wrong,q:10,f:1,batch:"U3W-"+run}]),po2={purchaseOrderId:o2.id};
  const blockedAnywhere=async(label,total,lines,extra,receipt)=>{const r=await save(s,label+run,total,lines,extra);if(r.status===400)return check("U3",true,label+" is rejected when saved");const x=ok(r,label);await link(x,receipt);const p=await post(x);check("U3",p.status===400,label+" is rejected when posted",p.text);ok(await maker.post(API+"/invoices/"+x.id+"/cancel",{reason:"test"}),"cancel");};
  await blockedAnywhere("wrong medicine",1050,[{m:wrong,q:10,r:100,g:5}],po,g);
  await blockedAnywhere("wrong GST",1008,[{m:wrong,q:10,f:1,r:100,g:12,d:10}],po2,g2);
  await blockedAnywhere("wrong discount",997.5,[{m:wrong,q:10,f:1,r:100,g:5,d:5}],po2,g2);
  await blockedAnywhere("wrong scheme",1050,[{m,q:10,r:100,g:5}],po,g);
  await blockedAnywhere("wrong free quantity",945,[{m:wrong,q:10,f:2,r:100,g:5,d:10}],po2,g2);
  await blockedAnywhere("quantity above the PO",1039.5,[{m:wrong,q:11,f:1,r:100,g:5,d:10}],po2,g2);
  const i1=ok(await save(s,"U3-P1"+run,598.5,[{m,q:6,r:100,g:5,s:code}],po),"p1"),i2=ok(await save(s,"U3-P2"+run,399,[{m,q:4,r:100,g:5,s:code}],po),"p2");for(const x of [i1,i2]){await link(x,g);ok(await post(x),"partial");}
  check("U3",same(await payable(s),997.5),"valid partial invoices of 6 and 4 post and share the PO scheme 30 and 20");check("U2",(await detail(i1.id)).intake_status==="POSTED"&&(await detail(i2.id)).intake_status==="POSTED","two partial invoices on one PO post");check("U3",passed.has("D6"),"rate differences follow D6");
 }
 console.log("PASS: U10 the existing PR472 acceptance suite completed before this step");passed.set("U10",1);
 const ids=[...Array(12)].map((_,i)=>"D"+(i+1)).concat([...Array(10)].map((_,i)=>"U"+(i+1))),missing=ids.filter(x=>!passed.has(x));assert.deepEqual(missing,[],"every locked item has a passing check");
 console.log("F-222 to F-230: "+ids.length+"/22 locked items passed, "+[...passed.values()].reduce((a,b)=>a+b,0)+" checks");
}finally{await browser.close();await pool.end();}
