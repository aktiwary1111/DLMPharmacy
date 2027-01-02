package com.dlmpharmacy.pharmacy;

import java.math.*;
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;
import com.dlmpharmacy.core.AuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * PR328 operational workflows. All stock-changing operations run in a single
 * database transaction and append a stock-ledger row for every batch movement.
 */
@RestController
@RequestMapping("/api/v1/pharmacy")
public class PharmacyOperationsController {
    private static final int SCALE = 2;
    private static final RoundingMode ROUND = RoundingMode.HALF_UP;
    private final JdbcTemplate db;
    private final AuthorizationService auth;

    public PharmacyOperationsController(JdbcTemplate db, AuthorizationService auth) { this.db = db; this.auth = auth; }

    @PostMapping("/sales")
    @Transactional
    public Map<String,Object> createSale(HttpServletRequest http, @RequestBody Map<String,Object> request) {
        long businessId=auth.businessId(http), branchId=auth.activeBranch(http); auth.requireBranchOperate(http,branchId);
        List<?> lines = list(request,"lines");
        if (lines.isEmpty()) bad("Add at least one medicine to the sale.");
        String pharmacyState = str(request,"pharmacyState");
        String placeState = str(request,"placeOfSupplyState");
        if (pharmacyState.isBlank() || placeState.isBlank()) bad("Pharmacy state and place of supply are required for GST calculation.");
        String taxType = pharmacyState.equalsIgnoreCase(placeState) ? "INTRA" : "INTER";
        Long customerId = optionalLong(request.get("customerId"));
        if (customerId != null && !exists("SELECT COUNT(*) FROM pharmacy_customers WHERE id=? AND active=TRUE",customerId)) bad("Customer is inactive or does not exist.");
        String billingFor=str(request,"billingFor").isBlank()?"Self":str(request,"billingFor");
        if(!Set.of("Self","Business").contains(billingFor)) bad("Billing for must be Self or Business.");
        String paymentMode=str(request,"paymentMode").isBlank()?"Cash":str(request,"paymentMode");
        if(!Set.of("Cash","UPI","Card","Bank Transfer","Credit").contains(paymentMode)) bad("Unsupported payment mode.");
        String fulfilment=str(request,"fulfilment").isBlank()?"Counter pickup":str(request,"fulfilment");
        if(!Set.of("Counter pickup","Home delivery").contains(fulfilment)) bad("Unsupported fulfilment option.");

        String invoice = "SI-" + UUID.randomUUID().toString().substring(0,10).toUpperCase(Locale.ROOT);
        long saleId = db.queryForObject(
            "INSERT INTO pharmacy_sales(business_id,branch_id,invoice_number,customer_id,place_of_supply_state,pharmacy_state,tax_type) VALUES(?,?,?,?,?,?,?) RETURNING id",
            Long.class,businessId,branchId,invoice,customerId,placeState,pharmacyState,taxType);
        BigDecimal subtotal=BigDecimal.ZERO, discountTotal=BigDecimal.ZERO, taxableTotal=BigDecimal.ZERO;
        BigDecimal cgstTotal=BigDecimal.ZERO, sgstTotal=BigDecimal.ZERO, igstTotal=BigDecimal.ZERO, grandTotal=BigDecimal.ZERO;

        for (Object raw : lines) {
            if (!(raw instanceof Map<?,?>)) bad("Invalid sale line.");
            Map<String,Object> line=(Map<String,Object>)raw;
            long medicineId=number(line,"medicineId");
            BigDecimal remaining=positive(line,"quantity");
            BigDecimal unitPrice=nonNegative(line,"unitPrice");
            BigDecimal discountPct=percent(line,"discountPct");
            BigDecimal gstRate=percent(line,"gstRate");
            BigDecimal masterGst=db.query("SELECT gst_rate FROM pharmacy_medicines WHERE id=? AND active=TRUE",rs->rs.next()?rs.getBigDecimal(1):null,medicineId);
            if (masterGst==null) bad("Medicine is inactive or does not exist: "+medicineId);
            if (line.get("gstRate")==null) gstRate=masterGst;
            else if (gstRate.compareTo(masterGst)!=0) bad("GST rate must match the Medicine Master for medicine "+medicineId+".");
            Set<BigDecimal> allowedGst=Set.of(BigDecimal.ZERO,new BigDecimal("5"),new BigDecimal("12"),new BigDecimal("18"),new BigDecimal("28"),new BigDecimal("40"));
            if (!allowedGst.contains(gstRate.stripTrailingZeros())) bad("Unsupported GST rate for medicine "+medicineId+". Allowed rates: 0, 5, 12, 18, 28 or 40.");
            BigDecimal gross=unitPrice.multiply(remaining).setScale(SCALE,ROUND);
            BigDecimal discount=gross.multiply(discountPct).divide(new BigDecimal("100"),SCALE,ROUND);
            BigDecimal taxable=gross.subtract(discount);
            BigDecimal cgst=BigDecimal.ZERO,sgst=BigDecimal.ZERO,igst=BigDecimal.ZERO;
            BigDecimal tax=taxable.multiply(gstRate).divide(new BigDecimal("100"),SCALE,ROUND);
            if ("INTRA".equals(taxType)) { cgst=tax.divide(new BigDecimal("2"),SCALE,ROUND); sgst=tax.subtract(cgst); }
            else { igst=tax; }
            BigDecimal lineTotal=taxable.add(cgst).add(sgst).add(igst);

            // FEFO: lock all eligible batches in expiry order and consume atomically.
            List<Map<String,Object>> batches=db.queryForList(
                "SELECT b.id,b.batch_number,b.expiry_date,b.quantity_on_hand,b.mrp,b.recalled,b.quarantined,COALESCE(c.batch_status,'AVAILABLE') compliance_status,COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id),0) blocked_quantity " +
                "FROM pharmacy_stock_batches b LEFT JOIN medicine_batch_compliance c ON c.batch_id=b.id WHERE b.business_id=? AND b.branch_id=? AND b.medicine_id=? AND b.expiry_date>CURRENT_DATE " +
                "AND b.recalled=FALSE AND b.quarantined=FALSE AND COALESCE(c.batch_status,'AVAILABLE') NOT IN ('RECALLED','QUARANTINED','EXPIRED') AND b.quantity_on_hand>0 " +
                "ORDER BY b.expiry_date,b.id FOR UPDATE OF b",businessId,branchId,medicineId);
            BigDecimal requested=remaining;
            BigDecimal allocated=BigDecimal.ZERO;
            BigDecimal taxableAssigned=BigDecimal.ZERO, cgstAssigned=BigDecimal.ZERO, sgstAssigned=BigDecimal.ZERO, igstAssigned=BigDecimal.ZERO, totalAssigned=BigDecimal.ZERO;
            for (Map<String,Object> batch : batches) {
                if (remaining.signum()<=0) break;
                BigDecimal batchMrp=(BigDecimal)batch.get("mrp");
                if (batchMrp!=null && unitPrice.compareTo(batchMrp)>0) bad("Selling price exceeds the MRP of batch "+batch.get("batch_number")+". Review the batch MRP before billing.");
                BigDecimal physical=(BigDecimal)batch.get("quantity_on_hand");
                BigDecimal blocked=batch.get("blocked_quantity")==null?BigDecimal.ZERO:(BigDecimal)batch.get("blocked_quantity");
                BigDecimal available=physical.subtract(blocked).max(BigDecimal.ZERO);
                BigDecimal take=available.min(remaining);
                db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand-?,updated_at=CURRENT_TIMESTAMP WHERE id=?",take,batch.get("id"));
                BigDecimal balance=physical.subtract(take);
                db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_out,balance_after,notes) VALUES(?,?,'SALE','SALE',?,?,?,'FEFO sale allocation')",
                    medicineId,batch.get("id"),saleId,take,balance);
                boolean last = take.compareTo(remaining)==0;
                BigDecimal partTaxable=last?taxable.subtract(taxableAssigned):taxable.multiply(take).divide(requested,SCALE,ROUND);
                BigDecimal partCgst=last?cgst.subtract(cgstAssigned):cgst.multiply(take).divide(requested,SCALE,ROUND);
                BigDecimal partSgst=last?sgst.subtract(sgstAssigned):sgst.multiply(take).divide(requested,SCALE,ROUND);
                BigDecimal partIgst=last?igst.subtract(igstAssigned):igst.multiply(take).divide(requested,SCALE,ROUND);
                BigDecimal partTotal=partTaxable.add(partCgst).add(partSgst).add(partIgst);
                db.update("INSERT INTO pharmacy_sale_lines(sale_id,medicine_id,batch_id,quantity,unit_price,discount_pct,gst_rate,taxable_amount,cgst_amount,sgst_amount,igst_amount,line_total) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                    saleId,medicineId,batch.get("id"),take,unitPrice,discountPct,gstRate,partTaxable,partCgst,partSgst,partIgst,partTotal);
                taxableAssigned=taxableAssigned.add(partTaxable); cgstAssigned=cgstAssigned.add(partCgst);
                sgstAssigned=sgstAssigned.add(partSgst); igstAssigned=igstAssigned.add(partIgst); totalAssigned=totalAssigned.add(partTotal);
                allocated=allocated.add(take); remaining=remaining.subtract(take);
            }
            if (remaining.signum()>0) bad("Insufficient eligible stock for medicine "+medicineId+". Expired, recalled and quarantined batches are excluded.");
            subtotal=subtotal.add(gross); discountTotal=discountTotal.add(discount); taxableTotal=taxableTotal.add(taxable);
            cgstTotal=cgstTotal.add(cgst); sgstTotal=sgstTotal.add(sgst); igstTotal=igstTotal.add(igst); grandTotal=grandTotal.add(lineTotal);
        }
        db.update("UPDATE pharmacy_sales SET subtotal=?,discount_total=?,taxable_total=?,cgst_total=?,sgst_total=?,igst_total=?,grand_total=?,invoice_date=COALESCE(?::date::timestamptz,invoice_date),billing_for=?,payment_mode=?,fulfilment=?,salesperson_id=?,dispensed_by_id=?,doctor_id=?,notes=? WHERE id=?",
            subtotal,discountTotal,taxableTotal,cgstTotal,sgstTotal,igstTotal,grandTotal,
            str(request,"billDate").isBlank()?null:Date.valueOf(str(request,"billDate")),
            billingFor,paymentMode,fulfilment,
            optionalLong(request.get("salespersonId")),optionalLong(request.get("dispensedById")),optionalLong(request.get("doctorId")),str(request,"notes"),saleId);
        BigDecimal paid=BigDecimal.ZERO;
        for (Object raw : list(request,"payments")) {
            if (!(raw instanceof Map<?,?>)) bad("Invalid payment entry.");
            Map<String,Object> p=(Map<String,Object>)raw;
            BigDecimal amount=positive(p,"amount"); paid=paid.add(amount);
            db.update("INSERT INTO pharmacy_sale_payments(sale_id,payment_mode,amount,reference_number,paid_at) VALUES(?,?,?,?,COALESCE(?::date::timestamptz,CURRENT_TIMESTAMP))",
                saleId,required(p,"paymentMode"),amount,str(p,"referenceNumber"),str(p,"paymentDate").isBlank()?null:Date.valueOf(str(p,"paymentDate")));
        }
        if (paid.compareTo(grandTotal)>0) bad("Total payments cannot exceed the invoice total.");
        BigDecimal creditDue=grandTotal.subtract(paid);
        if(creditDue.signum()>0 && "Credit".equalsIgnoreCase(paymentMode)) {
            if(customerId==null) bad("Select a customer before posting a credit sale.");
            db.update("INSERT INTO pharmacy_customer_credit_accounts(business_id,customer_id) VALUES(NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT,?) ON CONFLICT(business_id,customer_id) DO NOTHING",customerId);
            Map<String,Object> credit=db.queryForMap("SELECT id,balance,credit_limit FROM pharmacy_customer_credit_accounts WHERE business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND customer_id=? FOR UPDATE",customerId);
            BigDecimal current=(BigDecimal)credit.get("balance"),limit=(BigDecimal)credit.get("credit_limit");
            if(limit.signum()>0 && current.add(creditDue).compareTo(limit)>0) bad("Customer credit limit would be exceeded.");
            BigDecimal next=current.add(creditDue);
            db.update("UPDATE pharmacy_customer_credit_accounts SET balance=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",next,credit.get("id"));
            db.update("INSERT INTO pharmacy_customer_credit_ledger(branch_id,account_id,transaction_type,reference_type,reference_id,debit,balance_after,notes) VALUES(NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT,?,'SALE','SALE',?,?,?,'Credit sale '||?)",
                credit.get("id"),saleId,creditDue,next,invoice);
        } else if(creditDue.signum()>0) {
            bad("The invoice is not fully paid. Select Credit as the payment mode to record the outstanding balance.");
        }
        audit("SALE",saleId,"POSTED",Map.of("invoiceNumber",invoice,"total",grandTotal.toPlainString()));
        Map<String,Object> result=db.queryForMap("SELECT * FROM pharmacy_sales WHERE id=?",saleId);
        result.put("payments",db.queryForList("SELECT * FROM pharmacy_sale_payments WHERE sale_id=?",saleId));
        return result;
    }

    @PostMapping("/sales/{saleId}/returns")
    @Transactional
    public Map<String,Object> createSalesReturn(HttpServletRequest http,@PathVariable long saleId,@RequestBody Map<String,Object> request) {
        long businessId=auth.businessId(http), branchId=auth.activeBranch(http); auth.requireBranchOperate(http,branchId);
        Map<String,Object> sale=db.queryForMap("SELECT * FROM pharmacy_sales WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",saleId,businessId,branchId);
        if (!"POSTED".equals(sale.get("status"))) bad("Only a posted sale can be returned.");
        String reason=required(request,"reason");
        List<?> lines=list(request,"lines"); if(lines.isEmpty()) bad("Select at least one sale line to return.");
        String number="SR-"+UUID.randomUUID().toString().substring(0,10).toUpperCase(Locale.ROOT);
        long returnId=db.queryForObject("INSERT INTO pharmacy_sales_returns(sale_id,return_number,reason) VALUES(?,?,?) RETURNING id",Long.class,saleId,number,reason);
        BigDecimal subtotal=BigDecimal.ZERO,cgst=BigDecimal.ZERO,sgst=BigDecimal.ZERO,igst=BigDecimal.ZERO,total=BigDecimal.ZERO;
        for(Object raw:lines) {
            if(!(raw instanceof Map<?,?>)) bad("Invalid return line.");
            Map<String,Object> line=(Map<String,Object>)raw; long lineId=number(line,"saleLineId"); BigDecimal qty=positive(line,"quantity");
            Map<String,Object> source=db.queryForMap("SELECT * FROM pharmacy_sale_lines WHERE id=? AND sale_id=? FOR UPDATE",lineId,saleId);
            BigDecimal sold=(BigDecimal)source.get("quantity");
            BigDecimal already=db.queryForObject("SELECT COALESCE(SUM(rl.quantity),0) FROM pharmacy_sales_return_lines rl JOIN pharmacy_sales_returns r ON r.id=rl.return_id WHERE rl.sale_line_id=? AND r.status='POSTED'",BigDecimal.class,lineId);
            if(qty.compareTo(sold.subtract(already))>0) bad("Return quantity exceeds the unreturned sold quantity.");
            BigDecimal ratio=qty.divide(sold,8,ROUND);
            BigDecimal tx=((BigDecimal)source.get("taxable_amount")).multiply(ratio).setScale(SCALE,ROUND);
            BigDecimal c=((BigDecimal)source.get("cgst_amount")).multiply(ratio).setScale(SCALE,ROUND);
            BigDecimal s=((BigDecimal)source.get("sgst_amount")).multiply(ratio).setScale(SCALE,ROUND);
            BigDecimal i=((BigDecimal)source.get("igst_amount")).multiply(ratio).setScale(SCALE,ROUND);
            BigDecimal lineTotal=tx.add(c).add(s).add(i);
            long batch=((Number)source.get("batch_id")).longValue();
            Map<String,Object> b=db.queryForMap("SELECT quantity_on_hand,expiry_date,recalled,quarantined FROM pharmacy_stock_batches WHERE id=? FOR UPDATE",batch);
            // Returned stock is quarantined by default; expiry/recall status is never bypassed.
            db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand+?,quarantined=TRUE,quarantine_reason='Customer return pending inspection',updated_at=CURRENT_TIMESTAMP WHERE id=?",qty,batch);
            BigDecimal balance=((BigDecimal)b.get("quantity_on_hand")).add(qty);
            db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_in,balance_after,notes) VALUES(?,?,'SALES_RETURN','SALES_RETURN',?,?,?,'Returned stock quarantined pending inspection')",
                source.get("medicine_id"),batch,returnId,qty,balance);
            db.update("INSERT INTO pharmacy_sales_return_lines(return_id,sale_line_id,medicine_id,batch_id,quantity,taxable_amount,cgst_amount,sgst_amount,igst_amount,line_total) VALUES(?,?,?,?,?,?,?,?,?,?)",
                returnId,lineId,source.get("medicine_id"),batch,qty,tx,c,s,i,lineTotal);
            subtotal=subtotal.add(tx);cgst=cgst.add(c);sgst=sgst.add(s);igst=igst.add(i);total=total.add(lineTotal);
        }
        db.update("UPDATE pharmacy_sales_returns SET subtotal=?,cgst_total=?,sgst_total=?,igst_total=?,grand_total=? WHERE id=?",subtotal,cgst,sgst,igst,total,returnId);

        // A return against a credit sale reduces the shared customer account.
        Long customerId = sale.get("customer_id") == null ? null : ((Number)sale.get("customer_id")).longValue();
        if (customerId != null) {
            List<Map<String,Object>> creditSales = db.queryForList(
                "SELECT l.account_id,l.debit,a.balance FROM pharmacy_customer_credit_ledger l " +
                "JOIN pharmacy_customer_credit_accounts a ON a.id=l.account_id AND a.business_id=l.business_id " +
                "WHERE l.transaction_type='SALE' AND l.reference_type='SALE' AND l.reference_id=? " +
                "AND a.customer_id=? AND a.business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT FOR UPDATE OF a",
                saleId, customerId);
            if (!creditSales.isEmpty()) {
                Map<String,Object> creditSale = creditSales.get(0);
                BigDecimal originalCredit = (BigDecimal)creditSale.get("debit");
                BigDecimal priorReturns = db.queryForObject(
                    "SELECT COALESCE(SUM(credit),0) FROM pharmacy_customer_credit_ledger " +
                    "WHERE account_id=? AND transaction_type='RETURN' AND reference_type='SALE' AND reference_id=?",
                    BigDecimal.class, creditSale.get("account_id"), saleId);
                BigDecimal remainingSaleCredit = originalCredit.subtract(priorReturns).max(BigDecimal.ZERO);
                BigDecimal accountBalance = (BigDecimal)creditSale.get("balance");
                BigDecimal creditApplied = total.min(remainingSaleCredit).min(accountBalance);
                if (creditApplied.signum() > 0) {
                    BigDecimal nextBalance = accountBalance.subtract(creditApplied);
                    db.update("UPDATE pharmacy_customer_credit_accounts SET balance=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
                        nextBalance, creditSale.get("account_id"));
                    db.update("INSERT INTO pharmacy_customer_credit_ledger(branch_id,account_id,transaction_type,reference_type,reference_id,credit,balance_after,notes) " +
                        "VALUES(NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT,?,'RETURN','SALE',?,?,?,'Credit applied from sales return '||?)",
                        creditSale.get("account_id"), saleId, creditApplied, nextBalance, number);
                }
            }
        }
        audit("SALES_RETURN",returnId,"POSTED",Map.of("originalSaleId",saleId,"creditNoteNumber",number,"total",total.toPlainString()));
        Map<String,Object> out=db.queryForMap("SELECT * FROM pharmacy_sales_returns WHERE id=?",returnId);
        out.put("lines",db.queryForList("SELECT * FROM pharmacy_sales_return_lines WHERE return_id=?",returnId));
        return out;
    }

    @PostMapping("/customers/{customerId}/credit-payments")
    @Transactional
    public Map<String,Object> customerCreditPayment(@PathVariable long customerId,@RequestBody Map<String,Object> request) {
        BigDecimal amount=positive(request,"amount");
        String paymentMode=required(request,"paymentMode");
        if(!Set.of("Cash","UPI","Card","Bank Transfer").contains(paymentMode)) bad("Unsupported credit payment mode.");
        Long businessId=db.queryForObject("SELECT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT",Long.class);
        Long branchId=db.queryForObject("SELECT NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT",Long.class);
        Map<String,Object> account;
        try {
            account=db.queryForMap("SELECT id,balance FROM pharmacy_customer_credit_accounts WHERE business_id=? AND customer_id=? AND active=TRUE FOR UPDATE",businessId,customerId);
        } catch(org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Customer credit account not found.");
        }
        BigDecimal current=(BigDecimal)account.get("balance");
        if(amount.compareTo(current)>0) bad("Payment cannot exceed the outstanding customer credit balance.");
        BigDecimal next=current.subtract(amount);
        db.update("UPDATE pharmacy_customer_credit_accounts SET balance=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",next,account.get("id"));
        long ledgerId=db.queryForObject(
            "INSERT INTO pharmacy_customer_credit_ledger(business_id,branch_id,account_id,transaction_type,reference_type,reference_id,credit,balance_after,notes) " +
            "VALUES(?,?,?,'PAYMENT','CUSTOMER_CREDIT_PAYMENT',NULL,?,?,?) RETURNING id",
            Long.class,businessId,branchId,account.get("id"),amount,next,
            paymentMode+" payment"+(str(request,"referenceNumber").isBlank()?"":"; reference "+str(request,"referenceNumber")));
        audit("CUSTOMER_CREDIT_PAYMENT",ledgerId,"POSTED",Map.of("customerId",customerId,"amount",amount.toPlainString(),"paymentMode",paymentMode));
        return Map.of("ledgerId",ledgerId,"customerId",customerId,"accountId",account.get("id"),
            "amount",amount,"balanceBefore",current,"balanceAfter",next,"paymentMode",paymentMode);
    }

    @PostMapping("/suppliers/{supplierId}/payments")
    @Transactional
    public Map<String,Object> supplierPayment(@PathVariable long supplierId,@RequestBody Map<String,Object> request) {
        db.queryForMap("SELECT id FROM pharmacy_suppliers WHERE id=? AND active=TRUE FOR UPDATE",supplierId);
        BigDecimal amount=positive(request,"amount");
        String voucher="SP-"+UUID.randomUUID().toString().substring(0,10).toUpperCase(Locale.ROOT);
        long paymentId=db.queryForObject("INSERT INTO pharmacy_supplier_payments(supplier_id,voucher_number,payment_date,payment_mode,amount,reference_number,notes) VALUES(?,?,?,?,?,?,?) RETURNING id",
            Long.class,supplierId,voucher,Date.valueOf(str(request,"paymentDate").isBlank()?LocalDate.now().toString():str(request,"paymentDate")),required(request,"paymentMode"),amount,str(request,"referenceNumber"),str(request,"notes"));
        BigDecimal allocated=BigDecimal.ZERO;
        for(Object raw:list(request,"allocations")) {
            if(!(raw instanceof Map<?,?>)) bad("Invalid supplier payment allocation.");
            Map<String,Object> a=(Map<String,Object>)raw; long purchaseId=number(a,"purchaseId"); BigDecimal part=positive(a,"amount");
            Map<String,Object> inv=db.queryForMap("SELECT supplier_id,intake_status,payable_amount AS grand_total FROM pharmacy_purchase_invoices WHERE id=? FOR UPDATE",purchaseId);
            if(((Number)inv.get("supplier_id")).longValue()!=supplierId || !"POSTED".equals(inv.get("intake_status"))) bad("Payment allocation must reference a posted invoice for this supplier.");
            BigDecimal paidBefore=db.queryForObject("SELECT COALESCE(SUM(a.amount),0) FROM pharmacy_supplier_payment_allocations a JOIN pharmacy_supplier_payments p ON p.id=a.payment_id WHERE a.purchase_id=?",BigDecimal.class,purchaseId);
            BigDecimal returns=db.queryForObject("SELECT COALESCE(SUM(total_amount),0) FROM pharmacy_purchase_returns WHERE purchase_id=? AND status='POSTED'",BigDecimal.class,purchaseId);
            BigDecimal due=((BigDecimal)inv.get("grand_total")).subtract(paidBefore).subtract(returns);
            if(part.compareTo(due)>0) bad("Allocation exceeds the remaining invoice balance.");
            db.update("INSERT INTO pharmacy_supplier_payment_allocations(payment_id,purchase_id,amount) VALUES(?,?,?)",paymentId,purchaseId,part);
            allocated=allocated.add(part);
        }
        if(allocated.compareTo(amount)>0) bad("Allocated amount cannot exceed payment amount.");
        BigDecimal previous=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplierId);
        db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES(?,'PAYMENT','SUPPLIER_PAYMENT',?,0,?,?,?)",
            supplierId,paymentId,amount,previous.subtract(amount),"Supplier payment "+voucher);
        audit("SUPPLIER_PAYMENT",paymentId,"POSTED",Map.of("voucher",voucher,"amount",amount.toPlainString()));
        Map<String,Object> out=db.queryForMap("SELECT * FROM pharmacy_supplier_payments WHERE id=?",paymentId);
        out.put("allocations",db.queryForList("SELECT * FROM pharmacy_supplier_payment_allocations WHERE payment_id=?",paymentId));
        return out;
    }

    @PostMapping("/stock-counts")
    @Transactional
    public Map<String,Object> createStockCount(@RequestBody Map<String,Object> request) {
        String count="SC-"+UUID.randomUUID().toString().substring(0,10).toUpperCase(Locale.ROOT);
        long id=db.queryForObject("INSERT INTO pharmacy_stock_count_sessions(count_number,notes) VALUES(?,?) RETURNING id",Long.class,count,str(request,"notes"));
        for(Object raw:list(request,"lines")) {
            if(!(raw instanceof Map<?,?>)) bad("Invalid stock count line.");
            Map<String,Object> line=(Map<String,Object>)raw; long batchId=number(line,"batchId"); BigDecimal counted=nonNegative(line,"countedQuantity");
            Map<String,Object> b=db.queryForMap("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=? FOR UPDATE",batchId);
            BigDecimal system=(BigDecimal)b.get("quantity_on_hand");
            db.update("INSERT INTO pharmacy_stock_count_lines(session_id,batch_id,system_quantity,counted_quantity,variance) VALUES(?,?,?,?,?)",
                id,batchId,system,counted,counted.subtract(system));
        }
        Map<String,Object> out=db.queryForMap("SELECT * FROM pharmacy_stock_count_sessions WHERE id=?",id);
        out.put("lines",db.queryForList("SELECT * FROM pharmacy_stock_count_lines WHERE session_id=?",id)); return out;
    }

    @PostMapping("/stock-counts/{id}/approve")
    @Transactional
    public Map<String,Object> approveStockCount(@PathVariable long id) {
        Map<String,Object> session=db.queryForMap("SELECT * FROM pharmacy_stock_count_sessions WHERE id=? FOR UPDATE",id);
        if(!"DRAFT".equals(session.get("status"))) bad("Only a draft stock count can be approved.");
        List<Map<String,Object>> lines=db.queryForList("SELECT * FROM pharmacy_stock_count_lines WHERE session_id=? ORDER BY id",id);
        if(lines.isEmpty()) bad("A stock count must contain at least one batch.");
        for(Map<String,Object> line:lines) {
            long batchId=((Number)line.get("batch_id")).longValue();
            Map<String,Object> batch=db.queryForMap("SELECT medicine_id,quantity_on_hand FROM pharmacy_stock_batches WHERE id=? FOR UPDATE",batchId);
            BigDecimal current=(BigDecimal)batch.get("quantity_on_hand"), counted=(BigDecimal)line.get("counted_quantity");
            BigDecimal variance=counted.subtract(current);
            if(variance.signum()!=0) {
                db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",counted,batchId);
                db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_in,quantity_out,balance_after,notes) VALUES(?,?,'ADJUSTMENT','STOCK_COUNT',?,?,?,?,?)",
                    batch.get("medicine_id"),batchId,id,variance.max(BigDecimal.ZERO),variance.negate().max(BigDecimal.ZERO),counted,"Approved physical stock count");
            }
        }
        db.update("UPDATE pharmacy_stock_count_sessions SET status='APPROVED',approved_at=CURRENT_TIMESTAMP WHERE id=?",id);
        audit("STOCK_COUNT",id,"APPROVED",Map.of("lineCount",lines.size()));
        Map<String,Object> out=db.queryForMap("SELECT * FROM pharmacy_stock_count_sessions WHERE id=?",id);
        out.put("lines",db.queryForList("SELECT * FROM pharmacy_stock_count_lines WHERE session_id=?",id)); return out;
    }

    @PutMapping("/inventory/batches/{batchId}/quality-status")
    @Transactional
    public Map<String,Object> updateBatchQuality(@PathVariable long batchId,@RequestBody Map<String,Object> request) {
        Map<String,Object> batch=db.queryForMap("SELECT * FROM pharmacy_stock_batches WHERE id=? FOR UPDATE",batchId);
        String reason=required(request,"reason");
        boolean recalled=Boolean.TRUE.equals(request.get("recalled"));
        boolean quarantined=Boolean.TRUE.equals(request.get("quarantined"));
        db.update("UPDATE pharmacy_stock_batches SET recalled=?,quarantined=?,recall_reason=?,quarantine_reason=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            recalled,quarantined,recalled?reason:null,quarantined?reason:null,batchId);
        audit("STOCK_BATCH",batchId,"QUALITY_STATUS_CHANGED",Map.of("recalled",recalled,"quarantined",quarantined,"reason",reason));
        return db.queryForMap("SELECT * FROM pharmacy_stock_batches WHERE id=?",batchId);
    }

    @GetMapping("/sales")
    public List<Map<String,Object>> sales(@RequestParam(required=false) String from,@RequestParam(required=false) String to,
            @RequestParam(required=false) String q,@RequestParam(required=false) String status) {
        String term=q==null?"":q.trim(); String state=status==null?"":status.trim().toUpperCase(Locale.ROOT);
        return db.queryForList("SELECT s.*,COALESCE(c.customer_name,'Walk-in customer') customer_name,c.phone customer_phone,"
            +"(SELECT COUNT(DISTINCT l.medicine_id) FROM pharmacy_sale_lines l WHERE l.sale_id=s.id) item_count,"
            +"(SELECT COALESCE(SUM(p.amount),0) FROM pharmacy_sale_payments p WHERE p.sale_id=s.id) paid_total "
            +"FROM pharmacy_sales s LEFT JOIN pharmacy_customers c ON c.id=s.customer_id "
            +"WHERE (CAST(? AS date) IS NULL OR s.invoice_date::date>=CAST(? AS date)) "
            +"AND (CAST(? AS date) IS NULL OR s.invoice_date::date<=CAST(? AS date)) "
            +"AND (CAST(? AS text)='' OR s.invoice_number ILIKE '%'||CAST(? AS text)||'%' "
            +"OR COALESCE(c.customer_name,'') ILIKE '%'||CAST(? AS text)||'%' "
            +"OR COALESCE(c.phone,'') ILIKE '%'||CAST(? AS text)||'%') "
            +"AND (CAST(? AS text)='' OR s.status=CAST(? AS text)) ORDER BY s.invoice_date DESC,s.id DESC",
            blankNull(from),blankNull(from),blankNull(to),blankNull(to),term,term,term,term,state,state);
    }

    @GetMapping("/sales/{saleId}")
    public Map<String,Object> saleDetail(@PathVariable long saleId) {
        Map<String,Object> sale;
        try {
            sale=db.queryForMap("SELECT s.*,COALESCE(c.customer_name,'Walk-in customer') customer_name,"
                +"c.phone customer_phone,c.customer_code,sp.full_name salesperson_name,dp.full_name dispensed_by_name,d.doctor_name "
                +"FROM pharmacy_sales s LEFT JOIN pharmacy_customers c ON c.id=s.customer_id "
                +"LEFT JOIN pharmacy_staff sp ON sp.id=s.salesperson_id LEFT JOIN pharmacy_staff dp ON dp.id=s.dispensed_by_id "
                +"LEFT JOIN pharmacy_doctors d ON d.id=s.doctor_id WHERE s.id=?",saleId);
        } catch(org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pharmacy bill not found.");
        }
        sale.put("lines",db.queryForList("SELECT l.*,m.medicine_name,m.sku,b.batch_number,b.expiry_date,b.mrp FROM pharmacy_sale_lines l JOIN pharmacy_medicines m ON m.id=l.medicine_id JOIN pharmacy_stock_batches b ON b.id=l.batch_id WHERE l.sale_id=? ORDER BY l.id",saleId));
        sale.put("payments",db.queryForList("SELECT * FROM pharmacy_sale_payments WHERE sale_id=? ORDER BY id",saleId));
        return sale;
    }

    private void audit(String type,long id,String action,Map<String,Object> details) {
        try { db.update("INSERT INTO pharmacy_audit_log(entity_type,entity_id,action,details) VALUES(?,?,?,?::jsonb)",type,id,action,new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(details)); }
        catch(Exception e) { throw new IllegalStateException("Could not write audit event; transaction rolled back.",e); }
    }
    private boolean exists(String sql,Object... args){Integer n=db.queryForObject(sql,Integer.class,args);return n!=null&&n>0;}
    private static void bad(String m){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,m);}
    private static String str(Map<String,Object> m,String k){Object v=m.get(k);return v==null?"":v.toString().trim();}
    private static String required(Map<String,Object> m,String k){String v=str(m,k);if(v.isBlank())bad(k+" is required.");return v;}
    private static long number(Map<String,Object> m,String k){try{return new BigDecimal(required(m,k)).longValueExact();}catch(Exception e){bad(k+" must be a valid integer.");return 0;}}
    private static Long optionalLong(Object v){return v==null||v.toString().isBlank()?null:new BigDecimal(v.toString()).longValue();}
    private static BigDecimal decimal(Map<String,Object> m,String k){try{return new BigDecimal(required(m,k));}catch(Exception e){bad(k+" must be numeric.");return BigDecimal.ZERO;}}
    private static BigDecimal positive(Map<String,Object> m,String k){BigDecimal v=decimal(m,k);if(v.signum()<=0)bad(k+" must be greater than zero.");return v;}
    private static BigDecimal nonNegative(Map<String,Object> m,String k){BigDecimal v=decimal(m,k);if(v.signum()<0)bad(k+" cannot be negative.");return v;}
    private static BigDecimal percent(Map<String,Object> m,String k){BigDecimal v=m.get(k)==null?BigDecimal.ZERO:decimal(m,k);if(v.signum()<0||v.compareTo(new BigDecimal("100"))>0)bad(k+" must be between 0 and 100.");return v;}
    private static List<?> list(Map<String,Object> m,String k){Object v=m.get(k);return v instanceof List<?>?(List<?>)v:List.of();}
    private static String blankNull(String s){return s==null||s.isBlank()?null:s;}
}
