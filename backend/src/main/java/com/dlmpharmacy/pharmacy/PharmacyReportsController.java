package com.dlmpharmacy.pharmacy;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

/** Read-only report datasets backed by posted pharmacy source records. */
@RestController
@RequestMapping("/api/v1/pharmacy/reports")
public class PharmacyReportsController {
 private final JdbcTemplate db;
 public PharmacyReportsController(JdbcTemplate db){this.db=db;}
 @GetMapping("/sales-returns") public List<Map<String,Object>> salesReturns(){return db.queryForList("SELECT r.id,r.return_number,r.return_date,r.reason,r.subtotal,r.cgst_total,r.sgst_total,r.igst_total,r.grand_total,r.status,s.invoice_number,c.customer_name FROM pharmacy_sales_returns r JOIN pharmacy_sales s ON s.id=r.sale_id LEFT JOIN pharmacy_customers c ON c.id=s.customer_id ORDER BY r.return_date DESC,r.id DESC");}
 @GetMapping("/stock-ledger") public List<Map<String,Object>> stockLedger(){return db.queryForList("SELECT l.id,l.transaction_type,l.reference_type,l.reference_id,l.quantity_in,l.quantity_out,l.balance_after,l.transaction_at,l.notes,m.sku,m.medicine_name,b.batch_number,b.expiry_date FROM pharmacy_stock_ledger l JOIN pharmacy_medicines m ON m.id=l.medicine_id JOIN pharmacy_stock_batches b ON b.id=l.batch_id ORDER BY l.transaction_at DESC,l.id DESC");}
 @GetMapping("/supplier-payments") public List<Map<String,Object>> supplierPayments(){return db.queryForList("SELECT p.voucher_number,p.payment_date,p.payment_mode,p.amount,p.reference_number,s.supplier_name,COALESCE((SELECT SUM(a.amount) FROM pharmacy_supplier_payment_allocations a WHERE a.payment_id=p.id),0) allocated_amount FROM pharmacy_supplier_payments p JOIN pharmacy_suppliers s ON s.id=p.supplier_id ORDER BY p.payment_date DESC,p.id DESC");}
 @GetMapping("/audit-trail") public List<Map<String,Object>> auditTrail(){return db.queryForList("SELECT id,entity_type,entity_id,action,details,occurred_at FROM pharmacy_audit_log ORDER BY occurred_at DESC,id DESC LIMIT 5000");}

 @GetMapping("/sales-tax-lines") public List<Map<String,Object>> salesTaxLines(){return db.queryForList("SELECT s.invoice_number,s.invoice_date,s.tax_type,s.status,m.sku,m.medicine_name,l.gst_rate,l.taxable_amount,l.cgst_amount,l.sgst_amount,l.igst_amount,l.line_total FROM pharmacy_sales s JOIN pharmacy_sale_lines l ON l.sale_id=s.id JOIN pharmacy_medicines m ON m.id=l.medicine_id WHERE s.status='POSTED' ORDER BY s.invoice_date DESC,s.id DESC,l.id");}
 @GetMapping("/purchase-tax-lines") public List<Map<String,Object>> purchaseTaxLines(){return db.queryForList("SELECT * FROM (SELECT p.supplier_invoice_number,p.invoice_date,p.intake_status,p.invoice_kind,p.place_of_supply,p.supplier_gstin_snapshot,s.supplier_name,l.hsn_code,l.gst_rate,l.taxable_value,l.cgst_amount,l.sgst_amount,l.igst_amount,l.amount,m.sku,m.medicine_name,p.id AS invoice_id,l.id AS line_id FROM pharmacy_purchase_invoices p JOIN pharmacy_suppliers s ON s.id=p.supplier_id JOIN pharmacy_purchase_lines l ON l.purchase_id=p.id JOIN pharmacy_medicines m ON m.id=l.medicine_id WHERE p.intake_status='POSTED' UNION ALL SELECT p.supplier_invoice_number,p.invoice_date,p.intake_status,p.invoice_kind,p.place_of_supply,p.supplier_gstin_snapshot,s.supplier_name,NULL::varchar,NULL::numeric,CASE WHEN p.freight_gst_rate>0 THEN p.freight_amount ELSE 0 END+CASE WHEN p.other_landed_cost_gst_rate>0 THEN p.other_landed_cost ELSE 0 END,p.charges_cgst_amount,p.charges_sgst_amount,p.charges_igst_amount,CASE WHEN p.freight_gst_rate>0 THEN p.freight_amount ELSE 0 END+CASE WHEN p.other_landed_cost_gst_rate>0 THEN p.other_landed_cost ELSE 0 END+p.charges_cgst_amount+p.charges_sgst_amount+p.charges_igst_amount,NULL::varchar,'Freight and other charges',p.id,NULL::bigint FROM pharmacy_purchase_invoices p JOIN pharmacy_suppliers s ON s.id=p.supplier_id WHERE p.intake_status='POSTED' AND p.charges_cgst_amount+p.charges_sgst_amount+p.charges_igst_amount>0) t ORDER BY invoice_date DESC,invoice_id DESC,line_id NULLS LAST");}
}
