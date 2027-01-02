package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * F-245 to F-260 supplier payments: vouchers, approval, allocation, advances, reversal, outstanding, ageing and statement.
 * Lock order is always voucher, then invoices by id, then supplier.
 */
@RestController
@RequestMapping("/api/v1/pharmacy/procurement")
public class SupplierPaymentController {
 private static final String PAGE="PURCHASE_INVOICES";
 private static final ZoneId INDIA=ZoneId.of("Asia/Kolkata");
 private static final Set<String> MODES=Set.of("CASH","BANK","UPI","NEFT","RTGS","IMPS","CHEQUE");
 private static final String VOUCHER_SELECT="""
  SELECT p.*,s.supplier_name,maker.username AS created_by_name,checker.username AS approved_by_name,ender.username AS cancelled_by_name,
   COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a WHERE a.voucher_id=p.id),0) AS allocated_amount,
   CASE WHEN p.status='POSTED' THEN p.amount-COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a WHERE a.voucher_id=p.id),0) ELSE 0 END AS advance_amount
  FROM pharmacy_supplier_payment_vouchers p JOIN pharmacy_suppliers s ON s.id=p.supplier_id
  LEFT JOIN app_users maker ON maker.id=p.created_by LEFT JOIN app_users checker ON checker.id=p.approved_by LEFT JOIN app_users ender ON ender.id=p.cancelled_by
  WHERE p.business_id=? AND p.branch_id=?""";
 private final JdbcTemplate db;
 private final AuthorizationService auth;
 private final ObjectMapper mapper=new ObjectMapper().findAndRegisterModules().disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

 public SupplierPaymentController(JdbcTemplate db,AuthorizationService auth){this.db=db;this.auth=auth;}

 private record Scope(long business,long branch,UUID actor){}
 /** One requested allocation. invoiceId is null when the supplier's opening balance is being paid. */
 private record Target(Long invoiceId,BigDecimal amount){}

 @GetMapping("/payments") public List<Map<String,Object>> listPayments(HttpServletRequest req){
  Scope s=viewer(req);return db.queryForList(VOUCHER_SELECT+" ORDER BY p.created_at DESC,p.id DESC",s.business(),s.branch());
 }
 @GetMapping("/payments/{id}") public Map<String,Object> getPayment(HttpServletRequest req,@PathVariable long id){return voucher(viewer(req),id);}
 @GetMapping("/payments/{id}/history") public List<Map<String,Object>> paymentHistory(HttpServletRequest req,@PathVariable long id){
  Scope s=viewer(req);voucher(s,id);
  return db.queryForList("SELECT a.id,a.action,a.reason,a.created_at,u.username AS actor_name FROM pharmacy_procurement_audit a LEFT JOIN app_users u ON u.id=a.actor_id WHERE a.entity_type='SUPPLIER_PAYMENT' AND a.entity_id=? AND a.business_id=? AND a.branch_id=? ORDER BY a.created_at,a.id",id,s.business(),s.branch());
 }

 @PostMapping("/payments") @Transactional public Map<String,Object> createPayment(HttpServletRequest req,@RequestBody Map<String,Object> body){
  Scope s=operator(req);BigDecimal amount=money(body.get("amount"),"Payment amount");long supplier=id(body.get("supplierId"),"Supplier");
  String mode=text(body,"paymentMode").toUpperCase(Locale.ROOT),reference=text(body,"referenceNumber"),cheque=text(body,"chequeNumber"),notes=text(body,"notes");
  if(mode.isBlank())bad("Payment mode is required");if(!MODES.contains(mode))bad("Unsupported supplier payment mode");
  boolean electronic=!"CASH".equals(mode)&&!"CHEQUE".equals(mode);
  if(electronic&&reference.isBlank())bad("Bank transfer, UPI and electronic payment require a transaction reference or UTR");
  if("CHEQUE".equals(mode)&&cheque.isBlank())bad("Cheque payment requires a cheque number");if(!"CHEQUE".equals(mode))cheque="";
  limit(reference,120,"Transaction reference");limit(cheque,80,"Cheque number");limit(notes,500,"Notes");
  LocalDate date=paymentDate(text(body,"paymentDate"));List<Target> targets=targets(body.get("allocations"));
  if(total(targets).compareTo(amount)>0)bad("Payment allocations cannot exceed voucher amount");
  lockInvoices(s,supplier,targets);lockSupplier(supplier);
  List<Map<String,Object>> found=db.queryForList("SELECT s.active FROM pharmacy_suppliers s JOIN pharmacy_supplier_branches b ON b.supplier_id=s.id AND b.business_id=s.business_id AND b.branch_id=? AND b.active WHERE s.id=? AND s.business_id=?",s.branch(),supplier,s.business());
  if(found.isEmpty())bad("Supplier is not active for the current branch");if(!Boolean.TRUE.equals(found.get(0).get("active")))bad("This supplier is inactive. Activate the supplier before recording a payment");
  requireWithinDue(s,supplier,targets,0);
  String number=text(body,"voucherNumber");if(number.isBlank())number=nextVoucherNumber(s,date.getYear());limit(number,40,"Voucher number");
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_payment_vouchers WHERE business_id=? AND branch_id=? AND UPPER(voucher_number)=UPPER(?))",s.business(),s.branch(),number))conflict("Voucher number "+number+" is already used in this branch");
  long id;
  try{id=db.queryForObject("INSERT INTO pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,voucher_number,payment_date,payment_mode,amount,reference_number,cheque_number,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?) RETURNING id",Long.class,s.business(),s.branch(),supplier,number,Date.valueOf(date),mode,amount,reference,cheque,notes,s.actor());}
  catch(DataIntegrityViolationException ex){String cause=String.valueOf(ex.getMessage());
   if(cause.contains("uq_f253_payment_reference"))conflict("This transaction reference or UTR is already used by another payment");
   if(cause.contains("uq_f255_cheque_number"))conflict("This cheque number is already used by another payment");throw ex;}
  for(Target target:targets)addAllocation(id,target);
  Map<String,Object> after=voucher(s,id);audit(s,id,"CREATED",null,after,null);return after;
 }

 @PostMapping("/payments/{id}/approve-and-post") @Transactional public Map<String,Object> approvePayment(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  Scope s=operator(req);Map<String,Object> p=lockVoucher(s,id);if(!"PENDING_APPROVAL".equals(p.get("status")))conflict("Payment is not pending approval");
  if(!(body.get("approve") instanceof Boolean approve)){bad("Choose clearly whether to approve or reject this payment");return Map.of();}
  Map<String,Object> before=voucher(s,id);String reason=text(body,"reason");limit(reason,500,"Reason");
  if(!approve){if(reason.isBlank())bad("A reason is required to reject a payment");
   db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='CANCELLED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=?",s.actor(),reason,id);
   Map<String,Object> after=voucher(s,id);audit(s,id,"REJECTED",before,after,reason);return after;}
  if(s.actor().equals(p.get("created_by"))){
   if(anotherUserCanOperate(s,Set.of(s.actor())))conflict("The payment voucher creator cannot approve their own voucher. A different authorized user must approve it.");
   if(reason.isBlank())bad("You are the only authorised user, so a reason is required to approve your own payment");}
  long supplier=((Number)p.get("supplier_id")).longValue();List<Target> targets=saved(id);
  Integer invalid=db.queryForObject("""
   SELECT COUNT(*) FROM pharmacy_supplier_payment_invoice_allocations a LEFT JOIN pharmacy_purchase_invoices i ON i.id=a.purchase_invoice_id
   WHERE a.voucher_id=? AND NOT a.against_opening AND (i.id IS NULL OR i.supplier_id<>? OR i.business_id<>? OR i.branch_id<>? OR i.intake_status<>'POSTED')
   """,Integer.class,id,supplier,s.business(),s.branch());
  if(invalid==null||invalid>0)bad("Every payment allocation must reference a posted invoice for the voucher supplier and active business and branch");
  if(total(targets).compareTo((BigDecimal)p.get("amount"))>0)bad("Payment allocations exceed payment amount");
  lockInvoices(s,supplier,targets);lockSupplier(supplier);requireWithinDue(s,supplier,targets,id);
  ledger(supplier,"PAYMENT","PAYMENT_VOUCHER",id,BigDecimal.ZERO,(BigDecimal)p.get("amount"),"Supplier payment voucher "+p.get("voucher_number"));
  db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='POSTED',approved_by=?,approved_at=CURRENT_TIMESTAMP WHERE id=?",s.actor(),id);
  Map<String,Object> after=voucher(s,id);audit(s,id,"POSTED",before,after,reason.isBlank()?null:reason);return after;
 }

 @PostMapping("/payments/{id}/reverse") @Transactional public Map<String,Object> reversePayment(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  Scope s=operator(req);Map<String,Object> p=lockVoucher(s,id);if(!"POSTED".equals(p.get("status")))conflict("Only posted payments can be reversed");String reason=reason(body);
  Object creator=p.get("created_by"),approver=p.get("approved_by");
  if(s.actor().equals(creator)||s.actor().equals(approver)){
   Set<UUID> involved=new java.util.HashSet<>();if(creator!=null)involved.add((UUID)creator);if(approver!=null)involved.add((UUID)approver);
   if(anotherUserCanOperate(s,involved))conflict("The user who created or approved this payment cannot reverse it. A different authorised user must reverse it.");
   // Only two authorised users exist: the approver may reverse, never the creator.
   if(s.actor().equals(creator)&&anotherUserCanOperate(s,Set.of(s.actor())))conflict("The user who created this payment cannot reverse it. A different authorised user must reverse it.");}
  Map<String,Object> before=voucher(s,id);long supplier=((Number)p.get("supplier_id")).longValue();lockSupplier(supplier);
  ledger(supplier,"ADJUSTMENT","PAYMENT_REVERSAL",id,(BigDecimal)p.get("amount"),BigDecimal.ZERO,"Reversal: "+reason);
  db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='REVERSED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=?",s.actor(),reason,id);
  Map<String,Object> after=voucher(s,id);audit(s,id,"REVERSED",before,after,reason);return after;
 }

 /** F-248 to F-250: uses the unallocated part of a posted payment for invoices or the opening balance. */
 @PostMapping("/payments/{id}/allocate") @Transactional public Map<String,Object> allocateAdvance(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  Scope s=operator(req);Map<String,Object> p=lockVoucher(s,id);if(!"POSTED".equals(p.get("status")))conflict("Only a posted payment has an advance that can be used");
  List<Target> targets=targets(body.get("allocations"));if(targets.isEmpty())bad("Choose at least one invoice and amount");
  Map<String,Object> before=voucher(s,id);if(total(targets).compareTo((BigDecimal)before.get("advance_amount"))>0)bad("Only ₹"+before.get("advance_amount")+" of this payment is unused");
  long supplier=((Number)p.get("supplier_id")).longValue();lockInvoices(s,supplier,targets);lockSupplier(supplier);requireWithinDue(s,supplier,targets,0);
  for(Target target:targets)addAllocation(id,target);
  Map<String,Object> after=voucher(s,id);audit(s,id,"ADVANCE_ALLOCATED",before,after,text(body,"reason").isBlank()?null:text(body,"reason"));return after;
 }

 /** F-250: moves an allocated amount to another invoice, to the opening balance, or back to an unused advance. */
 @PostMapping("/payments/{id}/move") @Transactional public Map<String,Object> moveAllocation(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  Scope s=operator(req);Map<String,Object> p=lockVoucher(s,id);if(!"POSTED".equals(p.get("status")))conflict("Only a posted payment can be moved");String reason=reason(body);
  BigDecimal amount=money(body.get("amount"),"Amount to move");Long from=isTrue(body.get("fromOpening"))?null:Long.valueOf(id(body.get("fromInvoiceId"),"Invoice to move from"));
  boolean toOpening=isTrue(body.get("toOpening")),toInvoice=body.get("toInvoiceId")!=null&&!String.valueOf(body.get("toInvoiceId")).isBlank();
  List<Target> to=toOpening?List.of(new Target(null,amount)):toInvoice?List.of(new Target(id(body.get("toInvoiceId"),"Invoice to move to"),amount)):List.of();
  if(!to.isEmpty()&&java.util.Objects.equals(to.get(0).invoiceId(),from))bad("Choose a different invoice to move the amount to");
  Map<String,Object> before=voucher(s,id);long supplier=((Number)p.get("supplier_id")).longValue();lockInvoices(s,supplier,to);lockSupplier(supplier);
  List<Map<String,Object>> source=from==null?db.queryForList("SELECT id,amount FROM pharmacy_supplier_payment_invoice_allocations WHERE voucher_id=? AND against_opening",id):db.queryForList("SELECT id,amount FROM pharmacy_supplier_payment_invoice_allocations WHERE voucher_id=? AND purchase_invoice_id=?",id,from);
  if(source.isEmpty()||((BigDecimal)source.get(0).get("amount")).compareTo(amount)<0)bad("This payment does not have that much allocated there");
  if(((BigDecimal)source.get(0).get("amount")).compareTo(amount)==0)db.update("DELETE FROM pharmacy_supplier_payment_invoice_allocations WHERE id=?",source.get(0).get("id"));
  else db.update("UPDATE pharmacy_supplier_payment_invoice_allocations SET amount=amount-? WHERE id=?",amount,source.get(0).get("id"));
  requireWithinDue(s,supplier,to,0);for(Target target:to)addAllocation(id,target);
  Map<String,Object> after=voucher(s,id);audit(s,id,"ALLOCATION_MOVED",before,after,reason);return after;
 }

 /** F-259 and F-260. Invoice amounts belong to the active branch; the ledger balance covers every branch. */
 @GetMapping("/suppliers/{supplierId}/outstanding") public Map<String,Object> supplierOutstanding(HttpServletRequest req,@PathVariable long supplierId){
  Scope s=viewer(req);Map<String,Object> supplier=supplierForBranch(s,supplierId);int creditDays=((Number)supplier.get("credit_days")).intValue();Date today=Date.valueOf(today());
  List<Map<String,Object>> invoices=db.queryForList(INVOICE_DUES+" ORDER BY due_date,id",creditDays,today,today,creditDays,supplierId,s.business(),s.branch());
  Map<String,Object> opening=opening(s,supplierId,0);BigDecimal total=BigDecimal.ZERO,overpaid=BigDecimal.ZERO;BigDecimal[] bucket={BigDecimal.ZERO,BigDecimal.ZERO,BigDecimal.ZERO,BigDecimal.ZERO,BigDecimal.ZERO};
  List<Map<String,Object>> aged=new ArrayList<>(invoices);
  if(((BigDecimal)opening.get("outstanding")).signum()>0){opening.put("days_overdue",(int)(today().toEpochDay()-((Date)opening.get("opening_date")).toLocalDate().toEpochDay()));aged.add(opening);}
  for(Map<String,Object> row:aged){BigDecimal due=(BigDecimal)row.get("outstanding");int late=((Number)row.get("days_overdue")).intValue();total=total.add(due);int i=late<=0?0:late<=30?1:late<=60?2:late<=90?3:4;bucket[i]=bucket[i].add(due);if(row.get("overpaid")!=null)overpaid=overpaid.add((BigDecimal)row.get("overpaid"));}
  List<Map<String,Object>> advances=db.queryForList("""
   SELECT * FROM (SELECT v.id,v.voucher_number,v.payment_date,v.payment_mode,v.amount,v.amount-COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a WHERE a.voucher_id=v.id),0) AS available
    FROM pharmacy_supplier_payment_vouchers v WHERE v.supplier_id=? AND v.business_id=? AND v.branch_id=? AND v.status='POSTED') x WHERE available>0 ORDER BY payment_date,id
   """,supplierId,s.business(),s.branch());
  BigDecimal advance=advances.stream().map(x->(BigDecimal)x.get("available")).reduce(BigDecimal.ZERO,BigDecimal::add);
  Map<String,Object> ageing=new LinkedHashMap<>();ageing.put("basis",creditDays>0?"DUE_DATE":"INVOICE_DATE");ageing.put("creditPeriodDays",creditDays);ageing.put("current",bucket[0]);ageing.put("days1to30",bucket[1]);ageing.put("days31to60",bucket[2]);ageing.put("days61to90",bucket[3]);ageing.put("over90",bucket[4]);ageing.put("totalOutstanding",total);
  Map<String,Object> out=new LinkedHashMap<>();out.put("supplierId",supplierId);out.put("supplierWideLedgerBalance",supplier.get("ledger_balance"));out.put("branchOutstanding",total);out.put("advanceTotal",advance);out.put("overpaidTotal",overpaid);out.put("ageing",ageing);out.put("invoices",invoices);out.put("openingBalance",opening);out.put("advances",advances);return out;
 }

 /** F-259: every ledger entry of the active branch, and a closing balance that agrees with the supplier-wide balance. */
 @GetMapping("/suppliers/{supplierId}/statement") public Map<String,Object> supplierStatement(HttpServletRequest req,@PathVariable long supplierId){
  Scope s=viewer(req);Map<String,Object> supplier=supplierForBranch(s,supplierId);
  List<Map<String,Object>> entries=db.queryForList("SELECT id,transaction_at,transaction_type,reference_type,reference_id,debit,credit,SUM(debit-credit) OVER(ORDER BY id) AS balance,notes FROM pharmacy_supplier_ledger WHERE supplier_id=? AND business_id=? AND branch_id=? ORDER BY id",supplierId,s.business(),s.branch());
  BigDecimal branch=entries.isEmpty()?BigDecimal.ZERO:(BigDecimal)entries.get(entries.size()-1).get("balance"),wide=(BigDecimal)supplier.get("ledger_balance");
  Map<String,Object> out=new LinkedHashMap<>();out.put("supplierId",supplierId);out.put("supplierName",supplier.get("supplier_name"));out.put("entries",entries);out.put("branchBalance",branch);out.put("otherBranchesBalance",wide.subtract(branch));out.put("supplierWideBalance",wide);return out;
 }

 private static final String INVOICE_DUES="""
  SELECT d.*,GREATEST(0,d.payable_amount-d.returned_amount-d.allocated-d.pending_reserved) AS outstanding,GREATEST(0,d.returned_amount+d.allocated-d.payable_amount) AS overpaid
  FROM (SELECT i.id,i.supplier_invoice_number,i.invoice_date,i.grand_total,i.supplier_claim_amount,i.payable_amount,
    i.invoice_date+CAST(? AS INTEGER) AS due_date,(CAST(? AS DATE)-i.invoice_date)::integer AS age_days,(CAST(? AS DATE)-i.invoice_date-CAST(? AS INTEGER))::integer AS days_overdue,
    COALESCE((SELECT SUM(r.total_amount) FROM pharmacy_purchase_returns r WHERE r.purchase_id=i.id AND r.status='POSTED'),0) AS returned_amount,
    COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE a.purchase_invoice_id=i.id AND v.status='POSTED'),0) AS allocated,
    COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE a.purchase_invoice_id=i.id AND v.status IN ('PENDING_APPROVAL','APPROVED')),0) AS pending_reserved
   FROM pharmacy_purchase_invoices i WHERE i.supplier_id=? AND i.business_id=? AND i.branch_id=? AND i.intake_status='POSTED') d""";

 private Map<String,Object> opening(Scope s,long supplier,long exceptVoucher){
  Map<String,Object> row=new LinkedHashMap<>(db.queryForMap("""
   SELECT COALESCE(SUM(l.debit-l.credit),0) AS amount,MIN((l.transaction_at AT TIME ZONE 'Asia/Kolkata')::date) AS opening_date,
    COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id
     WHERE a.against_opening AND v.supplier_id=? AND v.business_id=? AND v.branch_id=? AND v.id<>? AND v.status IN ('PENDING_APPROVAL','APPROVED','POSTED')),0) AS allocated
   FROM pharmacy_supplier_ledger l WHERE l.supplier_id=? AND l.business_id=? AND l.branch_id=? AND l.transaction_type='OPENING'
   """,supplier,s.business(),s.branch(),exceptVoucher,supplier,s.business(),s.branch()));
  row.put("outstanding",((BigDecimal)row.get("amount")).subtract((BigDecimal)row.get("allocated")).max(BigDecimal.ZERO));return row;
 }
 /** Returned goods and every live payment are taken off before a new amount is accepted. */
 private void requireWithinDue(Scope s,long supplier,List<Target> targets,long exceptVoucher){
  for(Target target:targets){
   BigDecimal due;String label;
   if(target.invoiceId()==null){due=(BigDecimal)opening(s,supplier,exceptVoucher).get("outstanding");label="the opening balance";}
   else{Map<String,Object> row=db.queryForMap("""
     SELECT i.supplier_invoice_number,i.payable_amount-COALESCE((SELECT SUM(r.total_amount) FROM pharmacy_purchase_returns r WHERE r.purchase_id=i.id AND r.status='POSTED'),0)
      -COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE a.purchase_invoice_id=i.id AND v.id<>? AND v.status IN ('PENDING_APPROVAL','APPROVED','POSTED')),0) AS due
     FROM pharmacy_purchase_invoices i WHERE i.id=?""",exceptVoucher,target.invoiceId());due=((BigDecimal)row.get("due")).max(BigDecimal.ZERO);label="invoice "+row.get("supplier_invoice_number");}
   if(target.amount().compareTo(due)>0)bad("Allocation exceeds the invoice's outstanding balance: only ₹"+due.setScale(2,RoundingMode.HALF_UP)+" is due on "+label);
  }
 }
 private void lockInvoices(Scope s,long supplier,List<Target> targets){
  for(Long invoice:targets.stream().map(Target::invoiceId).filter(java.util.Objects::nonNull).sorted().toList())
   if(db.queryForList("SELECT id FROM pharmacy_purchase_invoices WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=? AND intake_status='POSTED' FOR UPDATE",invoice,supplier,s.business(),s.branch()).isEmpty())bad("Allocation invoice must be posted and belong to this supplier and active branch");
 }
 private void lockSupplier(long supplier){if(db.queryForList("SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE",supplier).isEmpty())bad("Supplier is not active for the current branch");}
 private Map<String,Object> lockVoucher(Scope s,long id){
  List<Map<String,Object>> rows=db.queryForList("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,s.business(),s.branch());if(rows.isEmpty())missing();return rows.get(0);
 }
 private void addAllocation(long voucher,Target target){
  int changed=target.invoiceId()==null?db.update("UPDATE pharmacy_supplier_payment_invoice_allocations SET amount=amount+? WHERE voucher_id=? AND against_opening",target.amount(),voucher):db.update("UPDATE pharmacy_supplier_payment_invoice_allocations SET amount=amount+? WHERE voucher_id=? AND purchase_invoice_id=?",target.amount(),voucher,target.invoiceId());
  if(changed==0)db.update("INSERT INTO pharmacy_supplier_payment_invoice_allocations(voucher_id,purchase_invoice_id,against_opening,amount) VALUES(?,?,?,?)",voucher,target.invoiceId(),target.invoiceId()==null,target.amount());
 }
 private List<Target> saved(long voucher){
  return db.queryForList("SELECT purchase_invoice_id,amount FROM pharmacy_supplier_payment_invoice_allocations WHERE voucher_id=? ORDER BY id",voucher).stream().map(x->new Target(x.get("purchase_invoice_id")==null?null:((Number)x.get("purchase_invoice_id")).longValue(),(BigDecimal)x.get("amount"))).toList();
 }
 /** balance_after and the supplier-wide balance are set by the database trigger. */
 private void ledger(long supplier,String type,String referenceType,long reference,BigDecimal debit,BigDecimal credit,String notes){
  db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,notes) VALUES(?,?,?,?,?,?,?)",supplier,type,referenceType,reference,debit,credit,notes.length()>500?notes.substring(0,500):notes);
 }
 private Map<String,Object> voucher(Scope s,long id){
  List<Map<String,Object>> rows=db.queryForList(VOUCHER_SELECT+" AND p.id=?",s.business(),s.branch(),id);if(rows.isEmpty())missing();Map<String,Object> row=rows.get(0);
  row.put("allocations",db.queryForList("SELECT a.id,a.purchase_invoice_id,a.against_opening,a.amount,CASE WHEN a.against_opening THEN 'Opening balance' ELSE i.supplier_invoice_number END AS supplier_invoice_number,i.invoice_date FROM pharmacy_supplier_payment_invoice_allocations a LEFT JOIN pharmacy_purchase_invoices i ON i.id=a.purchase_invoice_id WHERE a.voucher_id=? ORDER BY a.id",id));return row;
 }
 private Map<String,Object> supplierForBranch(Scope s,long supplier){
  List<Map<String,Object>> rows=db.queryForList("SELECT s.supplier_name,s.ledger_balance,COALESCE(s.credit_period_days,0) AS credit_days FROM pharmacy_suppliers s JOIN pharmacy_supplier_branches b ON b.supplier_id=s.id AND b.business_id=s.business_id AND b.branch_id=? AND b.active WHERE s.id=? AND s.business_id=?",s.branch(),supplier,s.business());
  if(rows.isEmpty())bad("Supplier is not active for the current business and branch");return rows.get(0);
 }
 private String nextVoucherNumber(Scope s,int year){
  db.update("INSERT INTO pharmacy_payment_voucher_counters(branch_id,voucher_year,last_number) VALUES(?,?,0) ON CONFLICT(branch_id,voucher_year) DO NOTHING",s.branch(),year);
  while(true){long serial=db.queryForObject("UPDATE pharmacy_payment_voucher_counters SET last_number=last_number+1 WHERE branch_id=? AND voucher_year=? RETURNING last_number",Long.class,s.branch(),year);
   String number=String.format(Locale.ROOT,"PV-BR%02d-%d-%06d",s.branch(),year,serial);
   if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_payment_vouchers WHERE business_id=? AND branch_id=? AND UPPER(voucher_number)=?)",s.business(),s.branch(),number))return number;}
 }
 private boolean anotherUserCanOperate(Scope s,Set<UUID> except){
  return exists("""
   SELECT EXISTS(SELECT 1 FROM app_users u JOIN user_branch_access uba ON uba.user_id=u.id AND uba.branch_id=? AND uba.can_operate=TRUE
    WHERE u.business_id=? AND u.id<>ALL(CAST(? AS uuid[])) AND u.active=TRUE AND u.account_status='ACTIVE' AND (
     EXISTS(SELECT 1 FROM platform_super_admins sa WHERE sa.user_id=u.id AND sa.active=TRUE)
     OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id AND r.business_id=u.business_id AND r.active=TRUE
      JOIN role_page_permissions rpp ON rpp.role_id=r.id AND rpp.access_level='OPERATE'
      JOIN security_pages sp ON sp.id=rpp.page_id AND sp.page_code=? AND sp.status='ACTIVE' WHERE ur.user_id=u.id)))
   """,s.branch(),s.business(),except.stream().map(UUID::toString).collect(Collectors.joining(",","{","}")),PAGE);
 }
 private void audit(Scope s,long id,String action,Object before,Object after,String reason){
  db.update("INSERT INTO pharmacy_procurement_audit(business_id,branch_id,entity_type,entity_id,action,actor_id,before_state,after_state,reason) VALUES(?,?,'SUPPLIER_PAYMENT',?,?,?,?::jsonb,?::jsonb,?)",s.business(),s.branch(),id,action,s.actor(),before==null?null:json(before),json(after),reason);
 }
 private String json(Object value){try{return mapper.writeValueAsString(value);}catch(com.fasterxml.jackson.core.JsonProcessingException ex){throw new IllegalStateException("Could not record the payment audit",ex);}}
 private Scope viewer(HttpServletRequest req){auth.requirePage(req,PAGE);return new Scope(auth.businessId(req),auth.activeBranch(req),auth.userId(req));}
 private Scope operator(HttpServletRequest req){auth.requireOperation(req,PAGE,"UPDATE");Scope s=new Scope(auth.businessId(req),auth.activeBranch(req),auth.userId(req));auth.requireBranchOperate(req,s.branch());return s;}
 private List<Target> targets(Object value){
  if(value==null)return List.of();if(!(value instanceof List<?> items)){bad("Payment allocations must be a list");return List.of();}
  Map<Long,Target> unique=new TreeMap<>();
  for(Object item:items){if(!(item instanceof Map<?,?> row)){bad("Each payment allocation must have an invoice and an amount");return List.of();}
   Long invoice=isTrue(row.get("opening"))?null:Long.valueOf(id(row.get("invoiceId"),"Allocation invoice"));
   if(unique.put(invoice==null?0L:invoice,new Target(invoice,money(row.get("amount"),"Allocation amount")))!=null)bad("A supplier invoice can appear only once in a payment voucher");}
  return List.copyOf(unique.values());
 }
 private static BigDecimal total(List<Target> targets){return targets.stream().map(Target::amount).reduce(BigDecimal.ZERO,BigDecimal::add);}
 private static LocalDate today(){return LocalDate.now(INDIA);}
 private static LocalDate paymentDate(String value){
  if(value.isBlank())return today();LocalDate date;try{date=LocalDate.parse(value);}catch(java.time.format.DateTimeParseException ex){bad("Payment date must be a valid date in YYYY-MM-DD format");return null;}
  if(date.isAfter(today()))bad("Payment date cannot be in the future");if(date.getYear()<2000)bad("Payment date is too old");return date;
 }
 private static BigDecimal money(Object value,String label){
  BigDecimal amount;try{amount=new BigDecimal(String.valueOf(value).trim());}catch(NumberFormatException ex){bad(label+" must be a number");return BigDecimal.ZERO;}
  if(amount.signum()<=0)bad(label+" must be greater than zero");if(amount.stripTrailingZeros().scale()>2)bad(label+" can have at most 2 decimal places, and not less than ₹0.01");
  if(amount.compareTo(new BigDecimal("999999999999.99"))>0)bad(label+" is too large");return amount.setScale(2,RoundingMode.UNNECESSARY);
 }
 private static long id(Object value,String label){try{return Long.parseLong(String.valueOf(value).trim());}catch(NumberFormatException ex){bad(label+" is required");return 0;}}
 private static String text(Map<String,Object> body,String key){Object value=body.get(key);return value==null?"":String.valueOf(value).trim();}
 private static String reason(Map<String,Object> body){String value=text(body,"reason");if(value.isBlank())bad("A reason is required");limit(value,500,"Reason");return value;}
 private static void limit(String value,int max,String label){if(value.length()>max)bad(label+" must be "+max+" characters or fewer");}
 private static boolean isTrue(Object value){return value!=null&&"true".equalsIgnoreCase(String.valueOf(value).trim());}
 private boolean exists(String sql,Object... args){return Boolean.TRUE.equals(db.queryForObject(sql,Boolean.class,args));}
 private static void missing(){throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Payment voucher not found in the active branch");}
 private static void bad(String message){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
 private static void conflict(String message){throw new ResponseStatusException(HttpStatus.CONFLICT,message);}
}
