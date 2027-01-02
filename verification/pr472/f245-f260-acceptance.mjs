// F-245 to F-260 supplier payments: locked acceptance (docs/requirements/F245_F260_LOCKED.md).
// Runs after f222-f230-acceptance.mjs against the same application and database.
import {chromium} from "playwright";
import pg from "pg";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const base=process.env.BASE_URL,API="/api/v1/pharmacy/procurement",OLD="/api/v1/pharmacy/suppliers/",password="PR472-CI-Only!Pass2026";
const pool=new pg.Pool({connectionString:process.env.TEST_DB_URL}),browser=await chromium.launch({headless:true});
const run=Date.now(),passed=new Map();let n=0;
const check=(ids,ok,message,detail)=>{assert.ok(ok,ids+" "+message+(detail===undefined?"":" | got "+JSON.stringify(detail)));for(const id of ids.split(" ")){passed.set(id,(passed.get(id)||0)+1);console.log("PASS: "+id+" "+message);}};
const num=Number,same=(a,b)=>Math.abs(num(a)-b)<0.000001;
const login=async username=>{
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
 const send=async(method,path,data)=>{const t=await(await page.request.get(base+"/api/v1/auth/csrf")).json(),r=await page.request[method](base+path,{data,headers:{[t.headerName]:t.token}}),text=await r.text();let body;try{body=JSON.parse(text)}catch{body={}}return {status:r.status(),text,body};};
 assert.equal((await send("post","/api/v1/auth/login",{username,password,loginIdentifierType:"EMPLOYEE_ID"})).status,200,username+" login");
 return {page,post:(p,d={})=>send("post",p,d),get:async p=>{const g=await page.request.get(base+p),text=await g.text();let body;try{body=JSON.parse(text)}catch{body={}}return {status:g.status(),text,body};}};
};
try{
 const maker=await login("pr472admin"),checker=await login("pr472approver");
 const one=async(sql,args=[])=>(await pool.query(sql,args)).rows[0];
 const me=await one("SELECT u.id,u.business_id,a.branch_id FROM app_users u JOIN user_branch_access a ON a.user_id=u.id AND a.is_default WHERE u.username='pr472admin'"),other=await one("SELECT id FROM app_users WHERE username='pr472approver'");
 const business=num(me.business_id),branch=num(me.branch_id),today=(await one("SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date::text AS d")).d;
 const ok=(r,label)=>{assert.equal(r.status,200,label+": "+r.text.slice(0,400));return r.body;};
 const daysAgo=async d=>(await one("SELECT ($1::date-$2::int)::text AS d",[today,d])).d;
 const supplier=async(creditDays=null,branches=[branch])=>{const name="F245 Supplier "+run+"-"+(++n),id=num((await one("INSERT INTO pharmacy_suppliers(business_id,branch_id,supplier_code,supplier_name,credit_period_days) VALUES($1,$2,$3,$4,$5) RETURNING id",[business,branch,"F245-"+run+"-"+n,name,creditDays])).id);for(const b of branches)await pool.query("INSERT INTO pharmacy_supplier_branches(business_id,supplier_id,branch_id,active) VALUES($1,$2,$3,TRUE)",[business,id,b]);return {id,name};};
 const invoice=async(s,amount,date=today,at=branch)=>{const number="F245-INV-"+run+"-"+(++n),id=num((await one("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,intake_status,grand_total,business_id,branch_id,invoice_posted_by) VALUES($1,$2,$3,'POSTED',$4,$5,$6,$7) RETURNING id",[s.id,number,date,amount,business,at,me.id])).id);await pool.query("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,business_id,branch_id) VALUES($1,'PURCHASE','PURCHASE_INVOICE',$2,$3,$4,$5)",[s.id,id,amount,business,at]);return {id,number};};
 const goodsReturn=async(s,i,amount)=>{const id=num((await one("INSERT INTO pharmacy_purchase_returns(purchase_id,supplier_id,return_number,reason,total_amount,business_id,branch_id) VALUES($1,$2,$3,'Damaged',$4,$5,$6) RETURNING id",[i.id,s.id,"F245-R-"+run+"-"+(++n),amount,business,branch])).id);await pool.query("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,credit,business_id,branch_id) VALUES($1,'PURCHASE_RETURN','PURCHASE_RETURN',$2,$3,$4,$5)",[s.id,id,amount,business,branch]);};
 const pay=(who,s,amount,allocations=[],extra={})=>who.post(API+"/payments",{supplierId:s.id,paymentMode:"CASH",amount,allocations:allocations.map(([i,a])=>i==="OPENING"?{opening:true,amount:a}:{invoiceId:i.id,amount:a}),...extra});
 const approve=(who,p,extra={})=>who.post(API+"/payments/"+p.id+"/approve-and-post",{approve:true,...extra});
 const paid=async(s,amount,allocations=[],extra={})=>{const p=ok(await pay(maker,s,amount,allocations,extra),"voucher");return ok(await approve(checker,p),"approve");};
 const due=async s=>ok(await maker.get(API+"/suppliers/"+s.id+"/outstanding"),"outstanding");
 const ledgerCount=async p=>num((await one("SELECT COUNT(*) AS v FROM pharmacy_supplier_ledger WHERE reference_type='PAYMENT_VOUCHER' AND reference_id=$1",[p.id])).v);

 // ---------- P1: employee sign-in, which a live install refused before a business was known
 {
  const u=await one("INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,active,account_status,password_change_required) SELECT business_id,$1,$2,password_hash,'Sign','In',TRUE,'ACTIVE',FALSE FROM app_users WHERE id=$3 RETURNING id",["f245staff"+run,"staff"+run+"@pr472.invalid",me.id]),code="EMP-F245-"+run,mobile="7"+String(run).slice(-9);
  await pool.query("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES($1,$2,TRUE,TRUE,TRUE)",[u.id,branch]);
  await pool.query("INSERT INTO pharmacy_staff(full_name,employee_id,mobile,is_salesperson,business_id,branch_id,login_user_id) VALUES('Sign In',$1,$2,TRUE,$3,$4,$5)",[code,mobile,business,branch,u.id]);
  const signIn=async(username,type)=>{const c=await browser.newContext(),t=await(await c.request.get(base+"/api/v1/auth/csrf")).json(),r=await c.request.post(base+"/api/v1/auth/login",{data:{username,password,loginIdentifierType:type},headers:{[t.headerName]:t.token}});await c.close();return r.status();};
  check("P1",await signIn(code,"EMPLOYEE_ID")===200,"an employee can sign in with the employee ID on a live install");check("P1",await signIn(mobile,"MOBILE")===200,"an employee can sign in with the mobile number on a live install");
  await pool.query("UPDATE app_users SET active=FALSE WHERE id=$1",[u.id]);
 }
 // ---------- V1 to V3
 {
  let s=await supplier(),i=await invoice(s,1000);await paid(s,1000,[[i,1000]]);let d=await due(s);check("V1",same(d.branchOutstanding,0)&&same(d.supplierWideLedgerBalance,0),"1000 paid in full leaves 0 due",d.branchOutstanding);
  s=await supplier();i=await invoice(s,1000);await paid(s,400,[[i,400]]);d=await due(s);check("V2",same(d.branchOutstanding,600),"after 400, 600 is due",d.branchOutstanding);await paid(s,600,[[i,600]]);d=await due(s);check("V2",same(d.branchOutstanding,0),"a second voucher of 600 leaves 0 due",d.branchOutstanding);
  s=await supplier();const a=await invoice(s,1000),b=await invoice(s,500),p=await paid(s,1500,[[a,1000],[b,500]]);d=await due(s);check("V3",same(d.branchOutstanding,0)&&p.allocations.length===2,"one 1500 voucher pays 1000 and 500",d.branchOutstanding);
 }
 // ---------- P2: older path
 {
  const s=await supplier(),i=await invoice(s,1000),p=ok(await maker.post(OLD+s.id+"/payments",{amount:1000,paymentMode:"NEFT",referenceNumber:"P2-"+run,allocations:[{purchaseId:i.id,amount:1000}]}),"older path");let d=await due(s);
  check("P2",p.status==="PENDING_APPROVAL"&&same(d.supplierWideLedgerBalance,1000)&&same(d.branchOutstanding,0),"the older path creates a voucher that waits for approval and reserves the invoice",p.status);
  check("P2",(await approve(maker,p)).status===409,"its creator cannot approve it");
  const again=await pay(maker,s,1000,[[i,1000]]);check("P2",again.status===400,"the same invoice cannot be paid again on the new screen",again.text);ok(await approve(checker,p),"P2 approve");d=await due(s);check("P2",same(d.supplierWideLedgerBalance,0),"after approval the supplier is owed 0, not minus 1000",d.supplierWideLedgerBalance);
  check("P2",(await maker.post(OLD+s.id+"/payments",{amount:5,paymentMode:"NEFT"})).status===400&&(await maker.post(OLD+s.id+"/payments",{amount:5,paymentMode:"BANANA"})).status===400,"the older path also needs a reference and a valid mode");
 }
 // ---------- P3 / V12: branches and businesses
 {
  const b=num((await one("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,$2,$3,'9876500002','f245@pr472.invalid') RETURNING id",[business,"F245-"+run,"F245 Branch "+run])).id),s=await supplier(null,[branch,b]),i=await invoice(s,1000),j=await invoice(s,400,today,b);
  const d=await due(s);check("P3",same(d.supplierWideLedgerBalance,1400)&&same(d.branchOutstanding,1000),"1000 in this branch and 400 in another show a supplier total of 1400",[d.supplierWideLedgerBalance,d.branchOutstanding]);
  const st=ok(await maker.get(API+"/suppliers/"+s.id+"/statement"),"statement");check("P3 V11",same(st.supplierWideBalance,1400)&&same(st.branchBalance,1000)&&same(st.otherBranchesBalance,400),"the statement shows 1000 here, 400 in other branches, 1400 in total",st);
  const ob=await one("INSERT INTO businesses(name,phone,email) VALUES($1,'9876500003','x@pr472.invalid') RETURNING id",["F245 Other Business "+run]),obr=await one("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,'X','X','9876500004','x@pr472.invalid') RETURNING id",[ob.id]),os=await one("INSERT INTO pharmacy_suppliers(business_id,branch_id,supplier_code,supplier_name) VALUES($1,$2,$3,'X') RETURNING id",[ob.id,obr.id,"FX-"+run]);
  const foreign=async(bus,br,sup,status)=>num((await one("INSERT INTO pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,voucher_number,payment_mode,amount,status,created_by) VALUES($1,$2,$3,$4,'CASH',50,$5,$6) RETURNING id",[bus,br,sup,"V12-"+(++n)+"-"+run,status,me.id])).id);
  for(const [label,bus,br,sup] of [["another branch",business,b,s.id],["another business",ob.id,obr.id,os.id]]){
   const pending=await foreign(bus,br,sup,"PENDING_APPROVAL"),posted=await foreign(bus,br,sup,"POSTED");
   const r=[await checker.get(API+"/payments/"+posted),await checker.get(API+"/payments/"+posted+"/history"),await approve(checker,{id:pending}),await checker.post(API+"/payments/"+posted+"/reverse",{reason:"x"}),await checker.post(API+"/payments/"+posted+"/allocate",{allocations:[{invoiceId:i.id,amount:10}]}),await checker.post(API+"/payments/"+posted+"/move",{fromInvoiceId:i.id,amount:1,reason:"x"})].map(x=>x.status);
   check("V12",r.every(x=>x===404),"a payment of "+label+" cannot be viewed, approved, reversed, used or moved",r);
   check("V12",!ok(await checker.get(API+"/payments"),"list").some(x=>[pending,posted].includes(num(x.id))),"a payment of "+label+" is not listed");
   const state=(await pool.query("SELECT status FROM pharmacy_supplier_payment_vouchers WHERE id=ANY($1::bigint[]) ORDER BY id",[[pending,posted]])).rows.map(x=>x.status).join();check("V12",state==="PENDING_APPROVAL,POSTED","and it stays unchanged",state);
  }
  check("V12",(await pay(maker,s,10,[[j,10]])).status===400,"an invoice of another branch cannot be paid here");check("V12",(await maker.get(API+"/suppliers/"+os.id+"/outstanding")).status===400&&(await maker.get(API+"/suppliers/"+os.id+"/statement")).status===400,"another business's supplier balance cannot be opened");
 }
 // ---------- P4: returned goods
 {
  const s=await supplier(),i=await invoice(s,1000);await goodsReturn(s,i,300);const d=await due(s);check("P4",same(d.branchOutstanding,700)&&same(d.invoices[0].returned_amount,300)&&same(d.supplierWideLedgerBalance,700),"1000 less 300 returned shows 700 due",d.branchOutstanding);
  const too=await pay(maker,s,1000,[[i,700.01]]);check("P4",too.status===400&&too.text.includes("700.00"),"more than 700 is rejected and the message says 700.00",too.text);await paid(s,700,[[i,700]]);check("P4",same((await due(s)).branchOutstanding,0),"700 clears the invoice");
 }
 // ---------- P5 / V4 / V9 / V11: advances, moves, opening balance, reversal
 {
  let s=await supplier();const p=await paid(s,500);let d=await due(s);check("P5",same(d.advanceTotal,500)&&d.advances[0]?.voucher_number===p.voucher_number&&same(d.supplierWideLedgerBalance,-500),"an advance of 500 is shown",d.advances);
  const i=await invoice(s,1000);const over=await maker.post(API+"/payments/"+p.id+"/allocate",{allocations:[{invoiceId:i.id,amount:500.01}]});check("P5",over.status===400,"more than the unused 500 cannot be applied",over.text);
  ok(await maker.post(API+"/payments/"+p.id+"/allocate",{allocations:[{invoiceId:i.id,amount:500}]}),"allocate");d=await due(s);check("V4 P5",same(d.branchOutstanding,500)&&same(d.advanceTotal,0)&&same(d.supplierWideLedgerBalance,500),"500 advance applied to a later 1000 invoice leaves 500 due",d);
  check("P5",num((await one("SELECT COUNT(*) AS v FROM pharmacy_supplier_ledger WHERE supplier_id=$1 AND transaction_type='PAYMENT'",[s.id])).v)===1,"applying an advance adds no second payment to the ledger");
  const j=await invoice(s,300);check("P5",(await maker.post(API+"/payments/"+p.id+"/move",{fromInvoiceId:i.id,toInvoiceId:j.id,amount:200})).status===400,"moving an amount needs a reason");
  check("P5",(await maker.post(API+"/payments/"+p.id+"/move",{fromInvoiceId:i.id,toInvoiceId:j.id,amount:300.01,reason:"x"})).status===400,"more than is due cannot be moved to the other invoice");
  ok(await maker.post(API+"/payments/"+p.id+"/move",{fromInvoiceId:i.id,toInvoiceId:j.id,amount:200,reason:"Applied to the wrong bill"}),"move");d=await due(s);const dueOf=x=>num(d.invoices.find(y=>num(y.id)===x.id).outstanding);check("P5",dueOf(i)===700&&dueOf(j)===100,"200 moved: the invoices now need 700 and 100",d.invoices.map(x=>x.outstanding));
  ok(await maker.post(API+"/payments/"+p.id+"/move",{fromInvoiceId:j.id,amount:200,reason:"Keep as advance"}),"back to advance");d=await due(s);check("P5",same(d.advanceTotal,200)&&dueOf(j)===300,"an amount can be moved back to the unused advance",d.advanceTotal);
  const h=ok(await maker.get(API+"/payments/"+p.id+"/history"),"history").map(x=>x.action+":"+(x.reason||""));check("P5 P9",h.includes("ADVANCE_ALLOCATED:")&&h.includes("ALLOCATION_MOVED:Applied to the wrong bill")&&h[0].startsWith("CREATED")&&h[1].startsWith("POSTED"),"history shows each step with its reason",h);
  // V9: reverse a voucher whose advance was applied
  const before=await due(s);const third=await thirdUser();ok(await third.post(API+"/payments/"+p.id+"/reverse",{reason:"Bank returned it"}),"reverse");d=await due(s);check("V9",same(before.branchOutstanding,1000)&&same(d.branchOutstanding,1300)&&same(d.advanceTotal,0)&&same(d.supplierWideLedgerBalance,1300),"reversal makes 1000 and 300 due again and removes the unused advance",d);
  check("V9",(await third.post(API+"/payments/"+p.id+"/reverse",{reason:"again"})).status===409,"a second reversal is rejected");
  // opening balance
  s=await supplier();await pool.query("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,business_id,branch_id) VALUES($1,'OPENING','PR471_OPENING_BALANCE',$1,500,$2,$3)",[s.id,business,branch]);d=await due(s);check("P5",same(d.openingBalance.outstanding,500)&&same(d.branchOutstanding,500),"an opening balance of 500 is shown as due",d.openingBalance);
  check("P5",(await pay(maker,s,600,[["OPENING",500.5]])).status===400,"more than the opening balance cannot be allocated");await paid(s,500,[["OPENING",500]]);d=await due(s);check("P5",same(d.openingBalance.outstanding,0)&&same(d.supplierWideLedgerBalance,0),"the opening balance can be paid off",d.openingBalance);
  const created=ok(await maker.post("/api/v1/pharmacy/supplier-master/suppliers",{supplierName:"F245 Opening "+run,legalBusinessName:"F245 Opening",contactPerson:"T",phone:"9876543210",email:"o@pr472.invalid",gstin:"",pan:"",drugLicenseNumber:"DL-F245-"+run,licenceType:"WHOLESALE",licenceValidFrom:"2026-01-01",licenceValidTo:"2028-12-31",supplierCategory:"DISTRIBUTOR",openingBalance:1200,addressLine1:"1 Road",city:"Bengaluru",state:"Karnataka",postalCode:"560001",country:"India"}),"supplier with opening");d=await due({id:created.id});check("P5",same(d.openingBalance.outstanding,1200)&&same(d.supplierWideLedgerBalance,1200),"an opening balance entered in Supplier Master can be paid",d.openingBalance);
  // V11: full statement
  s=await supplier();const k=await invoice(s,1000);await goodsReturn(s,k,300);const q=await paid(s,500,[[k,400]]);const r=await paid(s,50);ok(await third.post(API+"/payments/"+r.id+"/reverse",{reason:"Entered twice"}),"reverse");ok(await maker.post(API+"/payments/"+q.id+"/allocate",{allocations:[{invoiceId:k.id,amount:100}]}),"use advance");
  const st=ok(await maker.get(API+"/suppliers/"+s.id+"/statement"),"statement");d=await due(s);check("V11",st.entries.map(x=>num(x.balance)).join()==="1000,700,200,150,200"&&same(st.branchBalance,200)&&same(d.supplierWideLedgerBalance,200)&&same(d.branchOutstanding,200)&&same(d.advanceTotal,0),"statement 1000, 700, 200, 150, 200 agrees with the balance and the invoices",st.entries.map(x=>x.balance));
 }
 // ---------- P6 / P9 / V8: approval and reversal people
 {
  const s=await supplier(),p=ok(await pay(maker,s,100),"p6");check("P9",(await checker.post(API+"/payments/"+p.id+"/approve-and-post",{})).status===400&&(await checker.post(API+"/payments/"+p.id+"/approve-and-post",{approve:"true"})).status===400&&await ledgerCount(p)===0,"an empty or unclear approval does not post");
  const two=await Promise.all([approve(checker,p),approve(checker,p)]);check("V8",two.map(x=>x.status).sort().join()==="200,409"&&await ledgerCount(p)===1,"two approvals at the same time give one ledger entry",two.map(x=>x.status));check("V8",(await approve(checker,p)).status===409&&await ledgerCount(p)===1,"a repeated approval is rejected");
  const third=await thirdUser();check("P6",(await maker.post(API+"/payments/"+p.id+"/reverse",{reason:"x"})).status===409,"the creator cannot reverse the payment");check("P6",(await checker.post(API+"/payments/"+p.id+"/reverse",{reason:"x"})).status===409,"the approver cannot reverse the payment");check("P6",(await third.post(API+"/payments/"+p.id+"/reverse",{})).status===400,"reversal needs a reason");
  check("P9",(await checker.get(API+"/payments/"+p.id)).body.created_by_name==="pr472admin"&&(await checker.get(API+"/payments/"+p.id)).body.approved_by_name==="pr472approver","View shows who created and who approved it");ok(await third.post(API+"/payments/"+p.id+"/reverse",{reason:"Third person"}),"third reverses");check("P6",(await maker.get(API+"/payments/"+p.id)).body.status==="REVERSED","a third user can reverse it");
  const rej=ok(await pay(maker,s,100),"rej");check("P9",(await checker.post(API+"/payments/"+rej.id+"/approve-and-post",{approve:false})).status===400,"rejection needs a reason");ok(await checker.post(API+"/payments/"+rej.id+"/approve-and-post",{approve:false,reason:"Wrong supplier"}),"reject");check("P9",(await maker.get(API+"/payments/"+rej.id)).body.cancellation_reason==="Wrong supplier"&&await ledgerCount(rej)===0,"a rejected payment keeps its reason and never posts");
  const active=(await pool.query("SELECT id FROM app_users WHERE business_id=$1 AND active",[business])).rows.map(x=>x.id),only=async ids=>pool.query("UPDATE app_users SET active=(id=ANY($2::uuid[])) WHERE id=ANY($1::uuid[])",[active,ids]);
  try{
   await only([me.id,other.id]);const t=await paid(s,20);check("P6",(await maker.post(API+"/payments/"+t.id+"/reverse",{reason:"x"})).status===409,"with two users the creator still cannot reverse");check("P6",(await checker.post(API+"/payments/"+t.id+"/reverse",{reason:"Only two of us"})).status===200,"with only two users the approver can reverse, so the payment is not stuck");
   await only([me.id]);const u=ok(await pay(maker,s,30),"sole");check("P6",(await approve(maker,u)).status===400,"a sole user needs a reason to approve");check("P6",(await approve(maker,u,{reason:"Only user"})).status===200,"a sole user can approve with a reason");check("P6",(await maker.post(API+"/payments/"+u.id+"/reverse",{reason:"Only user"})).status===200,"a sole user can reverse with a reason");
  }finally{await only(active);}
 }
 // ---------- V5 / V6 / P7
 {
  const s=await supplier();let ref=0;
  for(const mode of ["CASH","BANK","UPI","NEFT","RTGS","IMPS"]){if(mode!=="CASH")check("V5",(await pay(maker,s,10,[],{paymentMode:mode})).status===400,mode+" without a reference is rejected");const r="UTR "+run+" "+(++ref),p=await paid(s,10,[],{paymentMode:mode,...(mode==="CASH"?{}:{referenceNumber:r})});check("V5",p.status==="POSTED"&&p.payment_mode===mode&&(mode==="CASH"||p.reference_number===r),mode+" posts");}
  const dup=await pay(maker,s,10,[],{paymentMode:"IMPS",referenceNumber:("utr"+run+"2").toUpperCase()});check("P7",dup.status===409&&dup.text.includes("already used"),"a repeated UTR is rejected, ignoring case, spaces and mode",dup.text);
  const i=await invoice(s,1000),third=await thirdUser(),ch={paymentMode:"CHEQUE",chequeNumber:"CH"+run};check("V6",(await pay(maker,s,1000,[[i,1000]],{paymentMode:"CHEQUE"})).status===400,"a cheque without a number is rejected");const c=await paid(s,1000,[[i,1000]],ch);let d=await due(s);const left=()=>num(d.invoices.find(x=>num(x.id)===i.id).outstanding);check("V6",left()===0,"a posted cheque clears the invoice");
  check("P7",(await pay(maker,s,10,[],ch)).status===409,"a repeated cheque number is rejected");ok(await third.post(API+"/payments/"+c.id+"/reverse",{reason:"Cheque bounced"}),"bounce");d=await due(s);check("V6",left()===1000,"a bounced cheque is reversed and 1000 is due again");check("P7",(await pay(maker,s,10,[],ch)).status===200,"the number can be used again after the reversal");
  const a=ok(await pay(maker,s,10,[],{paymentMode:"UPI",referenceNumber:"REJ"+run}),"x");ok(await checker.post(API+"/payments/"+a.id+"/approve-and-post",{approve:false,reason:"typo"}),"reject");check("P7",(await pay(maker,s,10,[],{paymentMode:"UPI",referenceNumber:"REJ"+run})).status===200,"the UTR can be used again after a rejection, which cancels the first payment");
 }
 // ---------- V7
 {const s=await supplier(),i=await invoice(s,1000),two=await Promise.all([pay(maker,s,600,[[i,600]]),pay(checker,s,600,[[i,600]])]);check("V7",two.map(x=>x.status).sort().join()==="200,400"&&same((await due(s)).branchOutstanding,400),"two people paying 600 on one 1000 invoice at once: one is accepted",two.map(x=>x.status));}
 // ---------- P8 / P12
 {
  const s=await supplier(),bad=async(label,status,word,amount,extra)=>{const r=await pay(maker,s,amount,[],extra);check("P8",r.status===status&&r.text.toLowerCase().includes(word),label+" gives a clear message",r.text);};
  await bad("a future date",400,"future",10,{paymentDate:await daysAgo(-1)});await bad("an invalid date",400,"valid date",10,{paymentDate:"2026-02-31"});await bad("an amount of 0.001",400,"0.01",0.001);await bad("an amount of 10.005",400,"2 decimal",10.005);await bad("an amount of 0",400,"greater than zero",0);await bad("a 41 character voucher number",400,"40 characters",10,{voucherNumber:"V".repeat(41)});
  ok(await pay(maker,s,10,[],{voucherNumber:"OWN-"+run}),"own number");await bad("a repeated voucher number",409,"already used",10,{voucherNumber:"own-"+run});ok(await pay(maker,s,0.01),"smallest");check("P8",true,"0.01 is accepted");
  const i=await invoice(s,5),r=await pay(maker,s,5,[[i,0.004]]);check("P8",r.status===400&&r.text.includes("Allocation amount"),"an allocation of 0.004 gives a clear message",r.text);
  await pool.query("UPDATE pharmacy_suppliers SET active=FALSE WHERE id=$1",[s.id]);await bad("an inactive supplier",400,"inactive",10);await pool.query("UPDATE pharmacy_suppliers SET active=TRUE WHERE id=$1",[s.id]);
  const numbers=(await Promise.all([1,2,3].map(()=>pay(maker,s,1)))).map(x=>ok(x,"auto").voucher_number),year=today.slice(0,4),pattern=new RegExp("^PV-BR\\d{2,}-"+year+"-\\d{6}$");check("P12",numbers.every(x=>pattern.test(x))&&new Set(numbers).size===3,"voucher numbers are automatic per branch and year, with no repeats",numbers);
 }
 // ---------- P10
 {
  const s=await supplier(),p=await paid(s,75),q=ok(await pay(maker,s,25),"pending"),rows=ok(await maker.get("/api/v1/pharmacy/reports/supplier-payments"),"report");check("P10",rows.some(x=>x.voucher_number===p.voucher_number&&same(x.amount,75))&&!rows.some(x=>x.voucher_number===q.voucher_number),"the payment report lists the posted voucher and not the pending one");
  const perf=ok(await maker.get("/api/v1/pharmacy/supplier-master/suppliers/"+s.id+"/performance"),"performance");check("P10",same(perf.total_payments,75)&&same(perf.current_payable_balance,-75),"supplier totals include the posted voucher",perf);
 }
 // ---------- P7: payments from the older path, brought in by the real update
 {
  const b=num((await one("INSERT INTO branches(business_id,code,name,phone,email) VALUES($1,$2,$3,'9876500003','f245b@pr472.invalid') RETURNING id",[business,"F253-"+run,"F253 Branch "+run])).id),s=await supplier(null,[branch,b]),third=await thirdUser();
  const old=async(at,mode,ref)=>num((await one("INSERT INTO pharmacy_supplier_payments(business_id,branch_id,supplier_id,voucher_number,payment_date,payment_mode,amount,reference_number) VALUES($1,$2,$3,$4,$5,$6,10,$7) RETURNING id",[business,at,s.id,"OLD-"+run+"-"+(++n),today,mode,ref])).id);
  const here=await old(branch,"NEFT","Legacy "+run+"A");await old(branch,"NEFT","LEGACY"+run+"A");await old(b,"UPI","LEGACY"+run+"B");await old(branch,"Cheque","LC"+run);await old(branch,"Cash","LEGACY"+run+"C");
  const update=await readFile("backend/src/main/resources/db/migrations/PR472_F245_F260_SUPPLIER_PAYMENTS.sql","utf8");await pool.query(update);await pool.query(update);
  const fresh=(ref,extra={})=>pay(maker,s,10,[],{paymentMode:"IMPS",referenceNumber:ref,...extra}),refused=r=>r.status===409&&r.text.includes("already used");
  let r=await fresh("legacy "+run+"a");check("P7",refused(r),"a UTR on an older posted payment is rejected",r.text);r=await fresh("LEGACY"+run+"B");check("P7",refused(r),"a UTR on an older payment of another branch is rejected",r.text);
  r=await fresh("",{paymentMode:"CHEQUE",chequeNumber:"lc"+run});check("P7",refused(r),"a cheque number on an older posted payment is rejected",r.text);check("P7",(await fresh("LEGACY"+run+"C")).status===200,"a note on an older cash payment does not block a UTR");
  const both=(await pool.query("SELECT id FROM pharmacy_supplier_payment_vouchers WHERE legacy_payment_id IN ($1::bigint,$1::bigint+1) ORDER BY id",[here])).rows;assert.equal(both.length,2);
  ok(await third.post(API+"/payments/"+both[0].id+"/reverse",{reason:"Returned"}),"reverse older payment");check("P7",refused(await fresh("LEGACY"+run+"A")),"the UTR stays blocked while a second older payment with it is still posted");
  ok(await third.post(API+"/payments/"+both[1].id+"/reverse",{reason:"Returned"}),"reverse second older payment");check("P7",(await fresh("LEGACY"+run+"A")).status===200,"the UTR can be used again after the older payments are reversed");
 }
 // ---------- P11 / V10
 {
  const s=await supplier(30);const expect={current:0,days1to30:0,days31to60:0,days61to90:0,over90:0};let v=1;for(const [late,group] of [[0,"current"],[1,"days1to30"],[30,"days1to30"],[31,"days31to60"],[60,"days31to60"],[61,"days61to90"],[90,"days61to90"],[91,"over90"]]){await invoice(s,v,await daysAgo(30+late));expect[group]+=v;v*=2;}
  let d=await due(s);check("V10 P11",Object.keys(expect).every(k=>same(d.ageing[k],expect[k]))&&d.ageing.basis==="DUE_DATE"&&d.invoices.map(x=>num(x.days_overdue)).sort((a,b)=>a-b).join()==="0,1,30,31,60,61,90,91","with 30 credit days, 0, 1, 30, 31, 60, 61, 90 and 91 days overdue fall in the right groups",d.ageing);
  const t=await supplier();await invoice(t,10,await daysAgo(31));await invoice(t,20,await daysAgo(30));d=await due(t);check("P11",d.ageing.basis==="INVOICE_DATE"&&same(d.ageing.days31to60,10)&&same(d.ageing.days1to30,20),"without credit days the invoice date is used",d.ageing);
 }
 // ---------- Real screens: P5, P6, P9, P11, P12, then P13 to P15 and V14
 const TABS={requisitions:["ProcurementRequisitions","Purchase Requisitions"],orders:["ProcurementOrders","Purchase Orders"],grns:["ProcurementGoodsReceipt","Goods Receipt Notes"],invoices:["ProcurementInvoices","Supplier Invoices"],schemes:["ProcurementSchemes","Bulk Purchase & Schemes"],analytics:["ProcurementCostAnalysis","Purchase Cost & Margin Analysis"],payments:["ProcurementPayments","Supplier Payments"]};
 const openApp=async page=>{await page.goto(base+"/",{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>window.__DLMRouterReady===true&&window.DLMProcurement,{timeout:30000});};
 const openTab=async(page,tab)=>{await page.evaluate(async t=>{await window.DLMProcurement.openLanding(t)},tab);await page.locator("#procContent").getByRole("heading",{name:TABS[tab][1],exact:true}).waitFor({timeout:15000}).catch(async e=>{throw Error(tab+" tab did not open. Screen shows: "+(await page.locator("body").innerText()).slice(0,1500)+" | "+e.message)});};
 const row=(who,number)=>who.page.locator("#procContent tbody tr").filter({has:who.page.getByText(number,{exact:true})});
 const press=(who,number,name)=>row(who,number).getByRole("button",{name,exact:true}).click();
 const fill=(who,name,value)=>who.page.locator('#procForm [name="'+name+'"]').fill(String(value));
 const submit=async(who,part)=>{const wait=who.page.waitForResponse(r=>r.url().includes(part)&&r.request().method()==="POST");await who.page.locator("#procForm [type=submit]").click();const r=await wait;return {status:r.status(),text:await r.text()};};
 const content=async who=>{await who.page.locator(".proc-detail").waitFor({timeout:15000});return who.page.locator("#procContent").innerText();};
 const back=who=>who.page.locator("#procContent").getByRole("heading",{name:"Supplier Payments",exact:true}).waitFor({timeout:15000});
 {
  await openApp(maker.page);await openApp(checker.page);
  const s=await supplier(30),old=await invoice(s,1000,await daysAgo(61)),fresh=await invoice(s,500);await pool.query("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,business_id,branch_id) VALUES($1,'OPENING','PR471_OPENING_BALANCE',$1,200,$2,$3)",[s.id,business,branch]);
  const dueDate=(await one("SELECT ($1::date+30)::text AS d",[await daysAgo(61)])).d;
  // create
  await openTab(maker.page,"payments");await maker.page.locator("#procCreate").click();await maker.page.getByRole("heading",{name:"Create Supplier Payment Voucher"}).waitFor();
  const box=maker.page.locator('#procForm [name="voucherDisplay"]');check("P12",!(await box.isEditable())&&(await box.inputValue()).includes("automatically"),"real screen: the voucher number cannot be typed");
  await maker.page.locator('#procForm [name="supplierId"]').selectOption(String(s.id));await maker.page.locator("#allocationRows tbody tr").first().waitFor();
  const dues=await maker.page.locator("#allocationRows").innerText(),age=await maker.page.locator("#supplierBalance").innerText();
  check("P11",dues.includes("Due "+dueDate)&&dues.includes("31 days overdue")&&dues.includes("Not due yet")&&age.includes("Due date (30 credit days)")&&/31–60 DAYS\s*₹1000\.00/i.test(age),"real screen: due date, days overdue and the ageing group are shown",[dues,age]);
  check("P5",dues.includes("Opening balance")&&dues.includes("₹200.00"),"real screen: the opening balance can be chosen for payment",dues);
  await maker.page.locator('#procForm [name="paymentMode"]').selectOption("NEFT");await fill(maker,"amount",1600);await fill(maker,"referenceNumber","UI-"+run);await maker.page.locator('[data-allocate="OPENING"]').fill("200");await maker.page.locator('[data-allocate="'+old.id+'"]').fill("1000");
  const made=await submit(maker,"/payments");assert.equal(made.status,200,made.text);const p=JSON.parse(made.text),number=p.voucher_number;await back(maker);await row(maker,number).waitFor();
  check("P12",/^PV-.+-\d{4}-\d{6}$/.test(number),"real screen: the new voucher has an automatic number",number);
  // approve
  await press(maker,number,"Approve");check("P6",(await submit(maker,"/approve-and-post")).status===409,"real screen: the creator cannot approve when a second user exists");
  await openTab(checker.page,"payments");await press(checker,number,"Approve");assert.equal((await submit(checker,"/approve-and-post")).status,200);await back(checker);check("P9",(await row(checker,number).innerText()).includes("POSTED"),"real screen: a second user approves and the list shows POSTED");
  check("P5",(await row(checker,number).innerText()).includes("₹400.00"),"real screen: the unused advance of 400 is shown in the list");
  // use advance, move
  await press(checker,number,"Use Advance");await checker.page.locator('[data-allocate="'+fresh.id+'"]').fill("400");assert.equal((await submit(checker,"/allocate")).status,200);let d=await due(s);check("P5",same(d.branchOutstanding,100)&&same(d.advanceTotal,0),"real screen: the advance is applied to a later invoice, 100 due",d.branchOutstanding);
  await back(checker);await press(checker,number,"Move");await checker.page.locator('#procForm [name="from"]').selectOption(String(old.id));await checker.page.locator('#procForm [name="to"]').selectOption(String(fresh.id));await fill(checker,"amount",100);await fill(checker,"reason","Paid against the wrong bill");assert.equal((await submit(checker,"/move")).status,200);d=await due(s);
  check("P5",d.invoices.every(x=>num(x.id)!==num(fresh.id)||same(x.outstanding,0))&&same(d.invoices.find(x=>num(x.id)===num(old.id)).outstanding,100),"real screen: an amount is moved to another invoice with a reason",d.invoices);
  // view, history, statement
  await back(checker);await press(checker,number,"View");let t=await content(checker);check("P9",[number,s.name,"UI-"+run,"₹1600.00","POSTED","Opening"].every(x=>t.includes(x)),"real screen: View shows the voucher, supplier, reference, amount and allocations",t);
  await checker.page.locator("#procClose").click();await back(checker);await press(checker,number,"History");t=await content(checker);check("P9",t.includes("Paid against the wrong bill")&&t.includes("pr472"),"real screen: History shows who did what and why",t);
  await checker.page.locator("#procClose").click();await back(checker);await press(checker,number,"Statement");t=await content(checker);check("P11",t.includes("Supplier Statement")&&/SUPPLIER BALANCE, ALL BRANCHES\s*₹100\.00/i.test(t),"real screen: the statement shows the supplier is owed 100",t);
  // reverse
  await checker.page.locator("#procClose").click();await back(checker);const third=await thirdUser();await openTab(maker.page,"payments");await press(maker,number,"Reverse");await fill(maker,"reason","Mistake");check("P6",(await submit(maker,"/reverse")).status===409,"real screen: the creator cannot reverse");
  await openApp(third.page);await openTab(third.page,"payments");await press(third,number,"Reverse");await fill(third,"reason","Bank returned the money");assert.equal((await submit(third,"/reverse")).status,200);d=await due(s);check("P6",same(d.branchOutstanding,1700),"real screen: a third user reverses and all 1700 is due again",d.branchOutstanding);
  // reject
  const r=ok(await pay(maker,s,50),"to reject");await openTab(checker.page,"payments");await press(checker,r.voucher_number,"Reject");await fill(checker,"reason","Wrong supplier");assert.equal((await submit(checker,"/approve-and-post")).status,200);d=await due(s);await back(checker);check("P9",same(d.branchOutstanding,1700)&&await ledgerCount(r)===0&&!(await row(checker,r.voucher_number).innerText()).includes("PENDING"),"real screen: Reject closes the voucher and posts nothing");
 }
 {
  const page=maker.page,html=await(await page.request.get(base+"/")).text(),folders=Object.values(TABS).map(x=>x[0]);
  for(const [tab,[folder]] of Object.entries(TABS)){
   const js=await page.request.get(base+"/"+folder+"/"+folder+".js"),css=await page.request.get(base+"/"+folder+"/"+folder+".css"),code=await js.text(),style=(await css.text()).replace(/\/\*[\s\S]*?\*\//g,"");
   check("P15 V14",js.ok()&&css.ok()&&html.includes("/"+folder+"/"+folder+".js")&&html.includes("/"+folder+"/"+folder+".css"),folder+" has its own JS and CSS file");
   const rootClass=(code.match(/ROOT='([^']+)'/)||[])[1],globals=[...new Set(code.match(/DLM[A-Z][A-Za-z]+/g)||[])].filter(x=>x!=="DLM"+folder),others=[...folders,"Procurement","Customers","Purchases"].filter(x=>x!==folder&&(code.includes("/"+x+"/")||style.includes("/"+x+"/")));
   check("P15 V14",globals.length===0&&others.length===0&&!/@import|\bimport\s|require\(/.test(code+style),folder+".js and .css use no other page's file or methods",[globals,others]);
   const selectors=[...style.matchAll(/(^|[{}])\s*([^{}@]+)\{/g)].flatMap(x=>x[2].split(/,(?![^(]*\))/)).map(x=>x.trim()).filter(x=>x&&!x.startsWith("#app ."+rootClass));
   check("P15 V14",Boolean(rootClass)&&selectors.length===0,folder+".css styles only its own page",selectors.slice(0,5));
  }
  // each tab still opens when the other six tabs' files are missing
  for(const [tab,[folder]] of Object.entries(TABS)){await page.route(u=>folders.some(x=>x!==folder&&u.pathname.startsWith("/"+x+"/")),r=>r.abort());await openApp(page);await openTab(page,tab);await page.unrouteAll({behavior:"ignoreErrors"});check("P15 V14",true,folder+" opens without the other tabs' files");}

  // look and feel: same computed styles as the Customer List and Register Customer pages
  await openApp(page);
  const read=(selector,keys)=>page.evaluate(([q,k])=>{const e=[...document.querySelectorAll(q)].find(x=>x.offsetParent);return e?Object.fromEntries(k.map(y=>[y,getComputedStyle(e)[y]])):null},[selector,keys]);
  const text=["fontSize","fontWeight","fontFamily","color"],control=["height",...text,"backgroundColor","borderTopColor","borderTopLeftRadius"];
  const LIST=[["list title",".v091-list-title b",".proc-list-title h2",text],["record total",".v091-list-title small",".proc-list-title small",["fontSize","color"]],["tool button",".v091-tool-btn",".proc-tool",control],["new button","#masterAdd","#procCreate",["height","fontSize","fontWeight","color","backgroundColor","borderTopLeftRadius"]],["column heading",".v091-column-heading",".proc-list-table th",["height","fontSize","fontWeight","color"]],["filter button",".v091-column-filter-trigger",".proc-filter",["width","height","color"]],["page button",".v091-page-btn.active",".proc-page.active",control],["rows box",".v091-page-size-select",".proc-pager select",["height","fontSize","borderTopLeftRadius"]]];
  const FORM=[["section heading bar",".patient-section-header",".proc-section-header",["height","backgroundColor"]],["section title",".patient-section-header h2",".proc-section-header h2",text],["section icon",".patient-section-icon",".proc-section-icon",["width","height","backgroundColor","borderTopLeftRadius"]],["field label",".patient-field label","#procForm .proc-form-grid label:has(>select,>input:not([type=radio]))",text],["text box","[name=firstName]","#procForm .proc-form-grid label>input:not([readonly]):not([type=file]):not([type=radio]):not([type=date])",control],["date box",".patient-field input[type=date]","#procForm .proc-form-grid label>input[type=date]:not([readonly])",control],["drop-down","[name=gender]","#procForm .proc-form-grid label>select:not(:disabled)",control],["save button","#customerSave","#procForm footer [type=submit]",control],["cancel button","#customerClear","#procCancel",control]];
  const wanted={};await page.evaluate(()=>window.DLMApplicationRouter.navigate("customers"));await page.locator("#masterAdd").waitFor({timeout:20000});await page.waitForTimeout(500);for(const [name,q,,keys] of LIST)wanted[name]=await read(q,keys);await page.locator("#masterAdd").click();await page.locator("#customerSave").waitFor({timeout:20000});for(const [name,q,,keys] of FORM)wanted[name]=await read(q,keys);
  assert.ok(Object.values(wanted).every(Boolean),"the Customer pages were measured: "+JSON.stringify(wanted));
  const differs=async(list,tab)=>{const out=[];for(const [name,,q,keys] of list){const got=await read(q,keys);if(!got)out.push(name+" missing");else for(const k of keys)if(got[k]!==wanted[name][k])out.push(name+" "+k+": "+got[k]+" instead of "+wanted[name][k]);}return out;};
  for(const tab of Object.keys(TABS)){
   await openTab(page,tab);
   if(tab==="analytics"){const m=ok(await maker.get("/api/v1/pharmacy/medicines"),"medicines")[0];await page.locator("#procAnalyticsMedicine").selectOption(String(m.id));await page.locator(".proc-list-table").waitFor();const bad=await differs(LIST.filter(x=>x[0]!=="new button"),tab);check("P13 V14",bad.length===0,"Cost Analysis list matches the Customer List page",bad);}
   else{const bad=await differs(LIST,tab);check("P13 V14",bad.length===0,TABS[tab][1]+" list matches the Customer List page",bad);}
   const parts=await page.evaluate(()=>{const q=s=>document.querySelector("#procContent "+s);return [q("#procClearFilters"),q("#procExport"),q("#procColumns"),q("[data-filter]"),q("[data-sort]"),q(".proc-pager select"),/Total [\d,]+ records/.test(q(".proc-list-title small").innerText)].every(Boolean)});check("P13",parts,TABS[tab][1]+" has filters, sort, columns, export, total records and page numbers");
   if(tab==="analytics")continue;
   await page.locator("#procCreate").click();await page.locator("#procForm .proc-section").first().waitFor({timeout:15000});const bad=await differs(FORM,tab);check("P14 V14",bad.length===0,TABS[tab][1]+" form matches the Register Customer page",bad);
   const stars=await page.evaluate(()=>{const miss=[];for(const l of document.querySelectorAll("#procForm label")){const f=l.querySelector("input,select,textarea");if(!f||["radio","checkbox"].includes(f.type))continue;const need=f.required&&!f.readOnly,star=l.querySelector(".proc-star");if(need!==Boolean(star))miss.push(l.innerText.trim().slice(0,40));else if(star&&!/\*/.test(getComputedStyle(star,"::before").content+getComputedStyle(star,"::after").content+star.textContent))miss.push("blank star")}return miss});check("P14",stars.length===0,TABS[tab][1]+" form: a red * is on required fields only",stars);
  }
  // a user with only the Purchase Invoices page (no Suppliers page) can open every form
  await openApp(checker.page);for(const tab of Object.keys(TABS)){await openTab(checker.page,tab);if(tab==="analytics")continue;await checker.page.locator("#procCreate").click();await checker.page.locator("#procForm .proc-section").first().waitFor({timeout:15000});}
  const list=ok(await checker.get(API+"/suppliers"),"supplier list");check("P1",list.length>0&&list.every(x=>!("account_number" in x)&&!("upi_id" in x)),"purchase staff without the Suppliers page can open all forms, and see no supplier bank details");
  // list tools really work
  const s=await supplier();for(let k=0;k<12;k++)ok(await pay(maker,s,k+1),"list voucher");await openTab(page,"payments");const names=()=>page.locator("#procContent tbody tr td:nth-child(2)").allInnerTexts(),amounts=async()=>(await page.locator("#procContent tbody tr td:nth-child(6)").allInnerTexts()).map(x=>num(x.replace("₹","")));
  await page.locator('[data-filter="supplier_name"]').click();await page.locator("#procFilterValue").fill(s.name);await page.locator(".proc-filter-apply").click();check("P13",(await names()).length===10&&(await names()).every(x=>x===s.name)&&(await page.locator(".proc-list-title small").innerText()).includes("12"),"the filter finds 12 records and shows 10 on the first page");
  await page.locator('[data-sort="amount"]').click();check("P13",(await amounts()).join()==="1,2,3,4,5,6,7,8,9,10","sorting by amount works");await page.locator("#procNextPage").click();check("P13",(await amounts()).join()==="11,12","the second page shows the last 2 records");
  const wait=page.waitForEvent("download");await page.locator("#procExport").click();const stream=await(await wait).createReadStream();let csv="";for await(const chunk of stream)csv+=chunk;check("P13",csv.trim().split("\n").length===13&&csv.includes("Voucher Number"),"export saves the 12 filtered records");
  await page.locator("#procColumns").click();await page.locator('[data-column="payment_mode"]').uncheck();check("P13",!(await page.locator("#procContent thead").innerText()).includes("Mode"),"a column can be hidden");await page.locator("#procClearFilters").click();check("P13",!(await page.locator(".proc-list-title small").innerText()).includes("(Total 12 "),"Clear Filters shows all records again");
 }
 const ids=[...Array(15)].map((_,i)=>"P"+(i+1)).concat([...Array(12)].map((_,i)=>"V"+(i+1)),"V14"),missing=ids.filter(x=>!passed.has(x));assert.deepEqual(missing,[],"every locked item has a passing check");
 console.log("F-245 to F-260: P1 to P15, V1 to V12 and V14 passed, "+[...passed.values()].reduce((a,b)=>a+b,0)+" checks");

 async function thirdUser(){
  if(globalThis.__third)return globalThis.__third;
  const u=await one("INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,active,account_status,password_change_required) SELECT business_id,$1,$2,password_hash,'Third','User',TRUE,'ACTIVE',FALSE FROM app_users WHERE id=$3 RETURNING id",["pr472third"+run,"third"+run+"@pr472.invalid",me.id]);
  await pool.query("INSERT INTO user_roles(user_id,role_id) SELECT $1,role_id FROM user_roles WHERE user_id=$2",[u.id,other.id]);await pool.query("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES($1,$2,TRUE,TRUE,TRUE)",[u.id,branch]);
  if(!num((await one("SELECT COUNT(*) AS v FROM user_roles WHERE user_id=$1",[u.id])).v))await pool.query("INSERT INTO platform_super_admins(user_id,active) VALUES($1,TRUE)",[u.id]);
  return globalThis.__third=await login("pr472third"+run);
 }
}finally{await browser.close();await pool.end();}
