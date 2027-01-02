// F-245 to F-260 supplier payments: locked acceptance (docs/requirements/F245_F260_LOCKED.md).
// Runs after f222-f230-acceptance.mjs against the same application and database.
import {chromium} from "playwright";
import pg from "pg";
import assert from "node:assert/strict";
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
  const a=ok(await pay(maker,s,10,[],{paymentMode:"UPI",referenceNumber:"REJ"+run}),"x");ok(await checker.post(API+"/payments/"+a.id+"/approve-and-post",{approve:false,reason:"typo"}),"reject");check("P7",(await pay(maker,s,10,[],{paymentMode:"UPI",referenceNumber:"REJ"+run})).status===200,"the UTR can be used again after a rejection");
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
 // ---------- P11 / V10
 {
  const s=await supplier(30);const expect={current:0,days1to30:0,days31to60:0,days61to90:0,over90:0};let v=1;for(const [late,group] of [[0,"current"],[1,"days1to30"],[30,"days1to30"],[31,"days31to60"],[60,"days31to60"],[61,"days61to90"],[90,"days61to90"],[91,"over90"]]){await invoice(s,v,await daysAgo(30+late));expect[group]+=v;v*=2;}
  let d=await due(s);check("V10 P11",Object.keys(expect).every(k=>same(d.ageing[k],expect[k]))&&d.ageing.basis==="DUE_DATE"&&d.invoices.map(x=>num(x.days_overdue)).sort((a,b)=>a-b).join()==="0,1,30,31,60,61,90,91","with 30 credit days, 0, 1, 30, 31, 60, 61, 90 and 91 days overdue fall in the right groups",d.ageing);
  const t=await supplier();await invoice(t,10,await daysAgo(31));await invoice(t,20,await daysAgo(30));d=await due(t);check("P11",d.ageing.basis==="INVOICE_DATE"&&same(d.ageing.days31to60,10)&&same(d.ageing.days1to30,20),"without credit days the invoice date is used",d.ageing);
 }
 //UI
 const ids=[...Array(12)].map((_,i)=>"P"+(i+1)).concat([...Array(12)].map((_,i)=>"V"+(i+1))),missing=ids.filter(x=>!passed.has(x));assert.deepEqual(missing,[],"every locked item has a passing check");
 console.log("F-245 to F-260: P1 to P12 and V1 to V12 passed, "+[...passed.values()].reduce((a,b)=>a+b,0)+" checks");

 async function thirdUser(){
  if(globalThis.__third)return globalThis.__third;
  const u=await one("INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,active,account_status,password_change_required) SELECT business_id,$1,$2,password_hash,'Third','User',TRUE,'ACTIVE',FALSE FROM app_users WHERE id=$3 RETURNING id",["pr472third"+run,"third"+run+"@pr472.invalid",me.id]);
  await pool.query("INSERT INTO user_roles(user_id,role_id) SELECT $1,role_id FROM user_roles WHERE user_id=$2",[u.id,other.id]);await pool.query("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES($1,$2,TRUE,TRUE,TRUE)",[u.id,branch]);
  if(!num((await one("SELECT COUNT(*) AS v FROM user_roles WHERE user_id=$1",[u.id])).v))await pool.query("INSERT INTO platform_super_admins(user_id,active) VALUES($1,TRUE)",[u.id]);
  return globalThis.__third=await login("pr472third"+run);
 }
}finally{await browser.close();await pool.end();}
