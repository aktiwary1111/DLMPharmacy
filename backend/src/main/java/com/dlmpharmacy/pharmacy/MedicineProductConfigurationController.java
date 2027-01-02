package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.security.Principal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * PR470 medicine product configuration and batch compliance endpoints.
 * Product defaults/rules never create or mutate purchase batches or stock.
 */
@RestController
@RequestMapping("/api/v1/pharmacy")
public class MedicineProductConfigurationController {
    private final JdbcTemplate db;
    private final AuthorizationService auth;
    private static final Set<String> PRICE_TYPES = Set.of(
        "PURCHASE","PTR","PTS","MRP","SELLING","MAX_RETAIL","WHOLESALE","RETAIL","DISCOUNT");

    public MedicineProductConfigurationController(JdbcTemplate db, AuthorizationService auth) { this.db = db; this.auth = auth; }

    @PutMapping("/medicines/{id}/product-configuration")
    @Transactional
    public Map<String,Object> updateProductConfiguration(HttpServletRequest req, @PathVariable long id,
            @RequestBody Map<String,Object> r, Principal principal) {
        auth.requireOperation(req, "MEDICINE_MASTER", "UPDATE");
        long businessId = auth.businessId(req);
        requireProductForBusiness(id, businessId);
        String taxMode = text(r.getOrDefault("priceTaxMode", "EXCLUSIVE")).toUpperCase();
        if (!Set.of("INCLUSIVE","EXCLUSIVE").contains(taxMode))
            throw bad("priceTaxMode must be INCLUSIVE or EXCLUSIVE.");
        BigDecimal unitsPerStrip = positiveOrNull(r.get("unitsPerStrip"), "unitsPerStrip");
        BigDecimal stripsPerBox = positiveOrNull(r.get("stripsPerBox"), "stripsPerBox");
        BigDecimal unitsPerCarton = positiveOrNull(r.get("unitsPerCarton"), "unitsPerCarton");
        BigDecimal purchase = nonNegativeOrNull(r.get("defaultPurchasePrice"), "defaultPurchasePrice");
        BigDecimal ptr = nonNegativeOrNull(r.get("defaultPtr"), "defaultPtr");
        BigDecimal pts = nonNegativeOrNull(r.get("defaultPts"), "defaultPts");
        BigDecimal mrp = nonNegativeOrNull(r.get("defaultMrp"), "defaultMrp");
        BigDecimal maxRetail = nonNegativeOrNull(r.get("maxRetailPrice"), "maxRetailPrice");
        BigDecimal wholesale = nonNegativeOrNull(r.get("defaultWholesalePrice"), "defaultWholesalePrice");
        BigDecimal retail = nonNegativeOrNull(r.get("defaultRetailPrice"), "defaultRetailPrice");
        boolean coldChainRequired = bool(r,"coldChainRequired");
        BigDecimal coldMin = decimalOrNull(r.get("coldChainMinTempC"),"coldChainMinTempC");
        BigDecimal coldMax = decimalOrNull(r.get("coldChainMaxTempC"),"coldChainMaxTempC");
        BigDecimal excursionRaw = decimalOrNull(r.get("coldChainMaxExcursionMinutes"),"coldChainMaxExcursionMinutes");
        Integer excursionMinutes = null;
        if (excursionRaw != null) {
            try { excursionMinutes = excursionRaw.intValueExact(); }
            catch (ArithmeticException ex) { throw bad("coldChainMaxExcursionMinutes must be a whole number."); }
            if (excursionMinutes < 0) throw bad("coldChainMaxExcursionMinutes cannot be negative.");
        }
        if (coldChainRequired && (coldMin == null || coldMax == null || excursionMinutes == null))
            throw bad("Cold-chain medicines require minimum temperature, maximum temperature and maximum excursion minutes.");
        if (coldChainRequired && coldMin.compareTo(coldMax) > 0)
            throw bad("Cold-chain minimum temperature cannot exceed maximum temperature.");
        if (unitsPerStrip != null && stripsPerBox != null && unitsPerCarton != null
                && unitsPerStrip.multiply(stripsPerBox).compareTo(unitsPerCarton) != 0)
            throw bad("Units per Carton must equal Units per Strip multiplied by Strips per Box when all three values are supplied.");
        if (mrp != null && maxRetail != null && mrp.compareTo(maxRetail) > 0)
            throw bad("Default MRP cannot exceed the configured Maximum Retail Price.");
        db.update("""
            UPDATE pharmacy_medicines SET
              units_per_strip=?, strips_per_box=?, units_per_carton=?,
              loose_tablet_sale=?, loose_capsule_sale=?, allow_fractional_conversion=?,
              default_purchase_price=?, default_ptr=?, default_pts=?, default_mrp=?,
              max_retail_price=?, default_wholesale_price=?, default_retail_price=?,
              price_tax_mode=?, restricted_sale=?, pharmacist_supervision_required=?,
              patient_details_required=?, prescriber_details_required=?,
              batch_tracking_required=?, expiry_tracking_required=?, recall_control_required=?,
              quarantine_control_required=?, controlled_stock_register_required=?,
              cold_chain_required=?, cold_chain_min_temp_c=?, cold_chain_max_temp_c=?,
              cold_chain_max_excursion_minutes=?, updated_at=CURRENT_TIMESTAMP
            WHERE id=? AND business_id=?
            """,
            unitsPerStrip,stripsPerBox,unitsPerCarton,bool(r,"looseTabletSale"),bool(r,"looseCapsuleSale"),
            bool(r,"allowFractionalConversion"),purchase,ptr,pts,mrp,maxRetail,wholesale,retail,taxMode,
            bool(r,"restrictedSale"),bool(r,"pharmacistSupervisionRequired"),bool(r,"patientDetailsRequired"),
            bool(r,"prescriberDetailsRequired"),boolDefault(r,"batchTrackingRequired",true),
            boolDefault(r,"expiryTrackingRequired",true),bool(r,"recallControlRequired"),
            bool(r,"quarantineControlRequired"),bool(r,"controlledStockRegisterRequired"),
            coldChainRequired,coldChainRequired?coldMin:null,coldChainRequired?coldMax:null,
            coldChainRequired?excursionMinutes:null,id,businessId);
        audit("MEDICINE_PRODUCT_CONFIGURATION",id,"UPDATED",principalName(principal));
        return db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=? AND business_id=?",id,businessId);
    }

    @GetMapping("/medicines/{id}/packaging-conversions")
    public List<Map<String,Object>> conversions(@PathVariable long id) {
        requireProduct(id);
        return db.queryForList("SELECT id,medicine_id,from_unit,to_unit,conversion_factor,is_sale_conversion,active,created_at,created_by FROM medicine_packaging_conversions WHERE medicine_id=? ORDER BY id",id);
    }

    @PostMapping("/medicines/{id}/packaging-conversions")
    @Transactional
    public Map<String,Object> addConversion(@PathVariable long id,@RequestBody Map<String,Object> r,Principal principal) {
        requireProduct(id);
        String from=required(r,"fromUnit"), to=required(r,"toUnit");
        BigDecimal factor=positiveOrNull(r.get("conversionFactor"),"conversionFactor");
        if(from.equalsIgnoreCase(to)) throw bad("Conversion units must be different.");
        if(!bool(r,"isSaleConversion") && !bool(r,"allowPurchaseConversion"))
            throw bad("Select a purchase or sale conversion.");
        Long conversionId=db.queryForObject("""
            INSERT INTO medicine_packaging_conversions
              (medicine_id,from_unit,to_unit,conversion_factor,is_sale_conversion,created_by)
            VALUES (?,?,?,?,?,?) RETURNING id
            """,Long.class,id,from,to,factor,bool(r,"isSaleConversion"),principalName(principal));
        db.update("""
            INSERT INTO medicine_packaging_conversion_history
              (medicine_id,conversion_id,action,after_values,changed_by)
            VALUES (?,?,'CREATED',jsonb_build_object('fromUnit',?,'toUnit',?,'conversionFactor',?,'isSaleConversion',?),?)
            """,id,conversionId,from,to,factor,bool(r,"isSaleConversion"),principalName(principal));
        audit("MEDICINE_PACKAGING_CONVERSION",conversionId,"CREATED",principalName(principal));
        return db.queryForMap("SELECT * FROM medicine_packaging_conversions WHERE id=?",conversionId);
    }

    @PutMapping("/medicines/{id}/packaging-conversions/{conversionId}")
    @Transactional
    public Map<String,Object> updateConversion(@PathVariable long id,@PathVariable long conversionId,
            @RequestBody Map<String,Object> r,Principal principal) {
        requireProduct(id);
        Map<String,Object> before = db.queryForMap("SELECT * FROM medicine_packaging_conversions WHERE id=? AND medicine_id=?",conversionId,id);
        String from=required(r,"fromUnit"), to=required(r,"toUnit");
        BigDecimal factor=positiveOrNull(r.get("conversionFactor"),"conversionFactor");
        if(from.equalsIgnoreCase(to)) throw bad("Conversion units must be different.");
        db.update("UPDATE medicine_packaging_conversions SET from_unit=?,to_unit=?,conversion_factor=?,is_sale_conversion=?,active=? WHERE id=? AND medicine_id=?",
            from,to,factor,bool(r,"isSaleConversion"),boolDefault(r,"active",true),conversionId,id);
        db.update("""
            INSERT INTO medicine_packaging_conversion_history
              (medicine_id,conversion_id,action,before_values,after_values,changed_by)
            VALUES (?,?,'UPDATED',?::jsonb,jsonb_build_object('fromUnit',?,'toUnit',?,'conversionFactor',?,'isSaleConversion',?,'active',?),?)
            """,id,conversionId,json(before),from,to,factor,bool(r,"isSaleConversion"),boolDefault(r,"active",true),principalName(principal));
        audit("MEDICINE_PACKAGING_CONVERSION",conversionId,"UPDATED",principalName(principal));
        return db.queryForMap("SELECT * FROM medicine_packaging_conversions WHERE id=?",conversionId);
    }

    @GetMapping("/medicines/{id}/packaging-conversion-history")
    public List<Map<String,Object>> conversionHistory(@PathVariable long id) {
        requireProduct(id);
        return db.queryForList("SELECT * FROM medicine_packaging_conversion_history WHERE medicine_id=? ORDER BY changed_at DESC,id DESC",id);
    }

    @PostMapping("/medicines/{id}/price-rules")
    @Transactional
    public Map<String,Object> createPriceRule(@PathVariable long id,@RequestBody Map<String,Object> r,Principal principal) {
        requireProduct(id);
        String type=required(r,"priceType").toUpperCase();
        if(!PRICE_TYPES.contains(type)) throw bad("Unsupported priceType.");
        BigDecimal amount=nonNegativeOrNull(r.get("amount"),"amount");
        LocalDate from=date(r.get("effectiveFrom"),"effectiveFrom");
        LocalDate to=r.get("effectiveTo")==null?null:date(r.get("effectiveTo"),"effectiveTo");
        if(to!=null && to.isBefore(from)) throw bad("effectiveTo cannot precede effectiveFrom.");
        String discountBasis=text(r.getOrDefault("discountBasis","PERCENT")).toUpperCase();
        if(!Set.of("PERCENT","AMOUNT").contains(discountBasis)) throw bad("discountBasis must be PERCENT or AMOUNT.");
        if(type.equals("DISCOUNT") && discountBasis.equals("PERCENT") && amount.compareTo(new BigDecimal("100"))>0) throw bad("Percentage discount cannot exceed 100.");
        String taxMode=text(r.getOrDefault("taxMode","EXCLUSIVE")).toUpperCase();
        if(!Set.of("INCLUSIVE","EXCLUSIVE").contains(taxMode)) throw bad("taxMode must be INCLUSIVE or EXCLUSIVE.");
        if(exists("""
            SELECT COUNT(*) FROM medicine_price_rules
            WHERE medicine_id=? AND price_type=?
              AND COALESCE(customer_category_code,'')=COALESCE(?,'')
              AND COALESCE(distributor_code,'')=COALESCE(?,'')
              AND approval_status IN ('PENDING','APPROVED')
              AND effective_from<=COALESCE(CAST(? AS DATE),'infinity'::date)
              AND COALESCE(effective_to,'infinity'::date)>=CAST(? AS DATE)
            """,id,type,nullableText(r.get("customerCategoryCode")),nullableText(r.get("distributorCode")),
            to==null?null:Date.valueOf(to),Date.valueOf(from)))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"An overlapping effective-dated price rule already exists for this product and pricing segment.");
        String requester=principalName(principal);
        Long ruleId=db.queryForObject("""
            INSERT INTO medicine_price_rules
              (medicine_id,price_type,customer_category_code,distributor_code,amount,tax_mode,discount_basis,effective_from,effective_to,approval_status,created_by)
            VALUES (?,?,?,?,?,?,?,?,?,'PENDING',?) RETURNING id
            """,Long.class,id,type,nullableText(r.get("customerCategoryCode")),nullableText(r.get("distributorCode")),
            amount,taxMode,discountBasis,Date.valueOf(from),to==null?null:Date.valueOf(to),requester);
        db.update("INSERT INTO medicine_price_approvals(medicine_id,price_rule_id,requested_by) VALUES (?,?,?)",id,ruleId,requester);
        audit("MEDICINE_PRICE_RULE",ruleId,"SUBMITTED_FOR_APPROVAL",requester);
        return db.queryForMap("SELECT * FROM medicine_price_rules WHERE id=?",ruleId);
    }

    @PutMapping("/medicines/{id}/price-rules/{ruleId}/end-date")
    @Transactional
    public Map<String,Object> closePriceRule(@PathVariable long id,@PathVariable long ruleId,
            @RequestBody Map<String,Object> r,Principal principal) {
        requireProduct(id);
        LocalDate end=date(r.get("effectiveTo"),"effectiveTo");
        Map<String,Object> rule=db.queryForMap("SELECT * FROM medicine_price_rules WHERE id=? AND medicine_id=?",ruleId,id);
        LocalDate start=((java.sql.Date)rule.get("effective_from")).toLocalDate();
        if(end.isBefore(start)) throw bad("effectiveTo cannot precede effectiveFrom.");
        db.update("UPDATE medicine_price_rules SET effective_to=? WHERE id=? AND medicine_id=?",Date.valueOf(end),ruleId,id);
        audit("MEDICINE_PRICE_RULE",ruleId,"EFFECTIVE_PERIOD_CLOSED",principalName(principal));
        return db.queryForMap("SELECT * FROM medicine_price_rules WHERE id=?",ruleId);
    }

    @GetMapping("/medicines/{id}/price-rules")
    public List<Map<String,Object>> priceRules(@PathVariable long id) {
        requireProduct(id);
        return db.queryForList("SELECT * FROM medicine_price_rules WHERE medicine_id=? ORDER BY effective_from DESC,id DESC",id);
    }

    @GetMapping("/medicines/{id}/margin")
    public Map<String,Object> productMargin(@PathVariable long id) {
        Map<String,Object> product=requireProduct(id);
        BigDecimal cost=(BigDecimal)product.get("default_purchase_price");
        BigDecimal retail=(BigDecimal)product.get("default_retail_price");
        if(retail==null) retail=(BigDecimal)product.get("default_selling_price");
        if(cost==null || retail==null) return Map.of("medicineId",id,"available",false,"message","Set product-level reference purchase and retail/selling prices to calculate an indicative margin.");
        BigDecimal amount=retail.subtract(cost);
        BigDecimal percent=cost.signum()==0?BigDecimal.ZERO:amount.multiply(new BigDecimal("100")).divide(cost,4,java.math.RoundingMode.HALF_UP);
        return Map.of("medicineId",id,"available",true,"referenceCost",cost,"referenceRetail",retail,"marginAmount",amount,"marginPercent",percent);
    }

    @GetMapping("/medicines/{id}/price-history")
    public List<Map<String,Object>> priceHistory(@PathVariable long id) {
        requireProduct(id);
        return db.queryForList("SELECT * FROM medicine_price_history WHERE medicine_id=? ORDER BY changed_at DESC,id DESC",id);
    }

    @GetMapping("/medicine-price-approvals")
    public List<Map<String,Object>> pendingPriceApprovals() {
        return db.queryForList("""
            SELECT a.*,r.price_type,r.amount,r.tax_mode,r.effective_from,r.effective_to,
                   m.medicine_name,m.sku
            FROM medicine_price_approvals a
            JOIN medicine_price_rules r ON r.id=a.price_rule_id
            JOIN pharmacy_medicines m ON m.id=a.medicine_id
            WHERE a.decision='PENDING' ORDER BY a.requested_at,a.id
            """);
    }

    @PutMapping("/medicine-price-approvals/{approvalId}")
    @Transactional
    public Map<String,Object> decidePriceApproval(@PathVariable long approvalId,
            @RequestBody Map<String,Object> r,Principal principal) {
        String decision=required(r,"decision").toUpperCase();
        if(!Set.of("APPROVED","REJECTED").contains(decision)) throw bad("decision must be APPROVED or REJECTED.");
        Map<String,Object> approval=db.queryForMap("SELECT * FROM medicine_price_approvals WHERE id=? AND decision='PENDING'",approvalId);
        String actor=principalName(principal);
        db.update("UPDATE medicine_price_approvals SET decision=?,decided_by=?,decided_at=CURRENT_TIMESTAMP,decision_note=? WHERE id=?",
            decision,actor,nullableText(r.get("decisionNote")),approvalId);
        db.update("UPDATE medicine_price_rules SET approval_status=?,approved_by=?,approved_at=CASE WHEN ?='APPROVED' THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id=?",
            decision,decision.equals("APPROVED")?actor:null,decision,approval.get("price_rule_id"));
        if(decision.equals("APPROVED")) {
            Map<String,Object> rule=db.queryForMap("SELECT * FROM medicine_price_rules WHERE id=?",approval.get("price_rule_id"));
            db.update("""
                INSERT INTO medicine_price_history(medicine_id,price_rule_id,price_type,new_amount,effective_from,tax_mode,changed_by)
                VALUES (?,?,?,?,?,?,?)
                """,rule.get("medicine_id"),rule.get("id"),rule.get("price_type"),rule.get("amount"),
                rule.get("effective_from"),rule.get("tax_mode"),actor);
        }
        audit("MEDICINE_PRICE_APPROVAL",approvalId,decision,actor);
        return db.queryForMap("SELECT * FROM medicine_price_approvals WHERE id=?",approvalId);
    }

    @PutMapping("/medicines/{id}/status")
    @Transactional
    public Map<String,Object> deactivateProduct(@PathVariable long id,@RequestBody Map<String,Object> r,Principal principal) {
        requireProduct(id);
        boolean active=boolDefault(r,"active",false);
        if(!active && !exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=? AND active=TRUE",id))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Product is already inactive.");
        db.update("UPDATE pharmacy_medicines SET active=?,deactivated_at=CASE WHEN ? THEN NULL ELSE CURRENT_TIMESTAMP END,deactivated_by=CASE WHEN ? THEN NULL ELSE ? END,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            active,active,active,principalName(principal),id);
        audit("MEDICINE_PRODUCT",id,active?"REACTIVATED":"DEACTIVATED",principalName(principal));
        return db.queryForMap("SELECT id,sku,medicine_name,active,deactivated_at,deactivated_by FROM pharmacy_medicines WHERE id=?",id);
    }

    @PostMapping("/medicines/{sourceId}/merge-into/{targetId}")
    @Transactional
    public Map<String,Object> mergeProduct(@PathVariable long sourceId,@PathVariable long targetId,
            @RequestBody Map<String,Object> r,Principal principal) {
        if(sourceId==targetId) throw bad("Source and target products must be different.");
        Map<String,Object> source=requireProduct(sourceId), target=requireProduct(targetId);
        if(Boolean.TRUE.equals(source.get("product_merge_locked")) || Boolean.TRUE.equals(target.get("product_merge_locked")))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"One of the products is locked against merge.");
        String reason=required(r,"reason");
        String actor=principalName(principal);
        Long mergeId=db.queryForObject("""
            INSERT INTO medicine_product_merges(source_medicine_id,target_medicine_id,reason,merged_by,source_snapshot)
            VALUES (?,?,?, ?, to_jsonb((SELECT m FROM pharmacy_medicines m WHERE m.id=?)))
            RETURNING id
            """,Long.class,sourceId,targetId,reason,actor,sourceId);
        db.update("UPDATE pharmacy_medicines SET active=FALSE,product_merge_locked=TRUE,deactivated_at=CURRENT_TIMESTAMP,deactivated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            actor,sourceId);
        audit("MEDICINE_PRODUCT_MERGE",mergeId,"SOURCE_DEACTIVATED; historical references retained",actor);
        return db.queryForMap("SELECT * FROM medicine_product_merges WHERE id=?",mergeId);
    }

    @PutMapping("/batches/{batchId}/compliance")
    @Transactional
    public Map<String,Object> updateBatchCompliance(@PathVariable long batchId,
            @RequestBody Map<String,Object> r,Principal principal) {
        Long medicineId=db.queryForObject("SELECT medicine_id FROM pharmacy_stock_batches WHERE id=?",Long.class,batchId);
        if(medicineId==null) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Batch not found.");
        String status=text(r.getOrDefault("batchStatus","AVAILABLE")).toUpperCase();
        if(!Set.of("AVAILABLE","RECALLED","QUARANTINED","RELEASED","EXPIRED").contains(status)) throw bad("Invalid batchStatus.");
        db.update("""
            INSERT INTO medicine_batch_compliance
              (batch_id,medicine_id,purchase_rate,batch_mrp,gst_rate,gst_amount,batch_status,
               cold_chain_verified,cold_chain_notes,recall_reference,quarantine_reason,updated_by,updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
            ON CONFLICT(batch_id) DO UPDATE SET purchase_rate=EXCLUDED.purchase_rate,
              batch_mrp=EXCLUDED.batch_mrp,gst_rate=EXCLUDED.gst_rate,gst_amount=EXCLUDED.gst_amount,
              batch_status=EXCLUDED.batch_status,cold_chain_verified=EXCLUDED.cold_chain_verified,
              cold_chain_notes=EXCLUDED.cold_chain_notes,recall_reference=EXCLUDED.recall_reference,
              quarantine_reason=EXCLUDED.quarantine_reason,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP
            """,batchId,medicineId,nonNegativeOrNull(r.get("purchaseRate"),"purchaseRate"),
            nonNegativeOrNull(r.get("batchMrp"),"batchMrp"),nonNegativeOrNull(r.get("gstRate"),"gstRate"),
            nonNegativeOrNull(r.get("gstAmount"),"gstAmount"),status,r.get("coldChainVerified"),
            nullableText(r.get("coldChainNotes")),nullableText(r.get("recallReference")),
            nullableText(r.get("quarantineReason")),principalName(principal));
        db.update("""
            UPDATE pharmacy_stock_batches SET
              recalled=?,
              quarantined=?,
              recall_reason=CASE WHEN ? THEN COALESCE(?,recall_reason) ELSE NULL END,
              quarantine_reason=CASE WHEN ? THEN COALESCE(?,quarantine_reason) ELSE NULL END,
              updated_at=CURRENT_TIMESTAMP
            WHERE id=?
            """,
            status.equals("RECALLED"),status.equals("QUARANTINED"),
            status.equals("RECALLED"),nullableText(r.get("recallReference")),
            status.equals("QUARANTINED"),nullableText(r.get("quarantineReason")),batchId);
        audit("MEDICINE_BATCH_COMPLIANCE",batchId,status,principalName(principal));
        return db.queryForMap("SELECT * FROM medicine_batch_compliance WHERE batch_id=?",batchId);
    }

    @GetMapping("/batches/{batchId}/compliance")
    public Map<String,Object> batchCompliance(@PathVariable long batchId) {
        return db.queryForMap("SELECT * FROM medicine_batch_compliance WHERE batch_id=?",batchId);
    }

    private Map<String,Object> requireProductForBusiness(long id, long businessId) {
        try { return db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=? AND business_id=?",id,businessId); }
        catch(org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Medicine product not found in the current business.");
        }
    }
    private Map<String,Object> requireProduct(long id) {
        try { return db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=?",id); }
        catch(org.springframework.dao.EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Medicine product not found.");
        }
    }
    private boolean exists(String sql,Object... args) { Integer count=db.queryForObject(sql,Integer.class,args); return count!=null && count>0; }
    private void audit(String entity,long id,String action,String actor) {
        db.update("INSERT INTO pharmacy_audit_log(entity_type,entity_id,action,details) VALUES (?,?,?,jsonb_build_object('actor',?,'source','PR470'))",
            entity,id,action,actor);
    }
    private static ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST,message); }
    private static String required(Map<String,Object> r,String key) {
        String value=text(r.get(key)).trim(); if(value.isEmpty()) throw bad(key+" is required."); return value;
    }
    private static String text(Object value) { return value==null?"":String.valueOf(value); }
    private static String nullableText(Object value) { String s=text(value).trim(); return s.isEmpty()?null:s; }
    private static boolean bool(Map<String,Object> r,String key) { return Boolean.TRUE.equals(r.get(key)); }
    private static boolean boolDefault(Map<String,Object> r,String key,boolean fallback) {
        return r.containsKey(key)?Boolean.TRUE.equals(r.get(key)):fallback;
    }
    private static BigDecimal positiveOrNull(Object value,String field) {
        BigDecimal n=decimalOrNull(value,field); if(n!=null && n.signum()<=0) throw bad(field+" must be greater than zero."); return n;
    }
    private static BigDecimal nonNegativeOrNull(Object value,String field) {
        BigDecimal n=decimalOrNull(value,field); if(n!=null && n.signum()<0) throw bad(field+" cannot be negative."); return n;
    }
    private static BigDecimal decimalOrNull(Object value,String field) {
        if(value==null || text(value).isBlank()) return null;
        try { return new BigDecimal(text(value)); } catch(NumberFormatException ex) { throw bad(field+" must be numeric."); }
    }
    private static LocalDate date(Object value,String field) {
        try { return LocalDate.parse(required(Map.of(field,value==null?"":value),field)); }
        catch(java.time.DateTimeException ex) { throw bad(field+" must use YYYY-MM-DD."); }
    }
    private static String principalName(Principal principal) { return principal==null?"SYSTEM":principal.getName(); }
    private static String json(Map<String,Object> values) {
        StringBuilder b=new StringBuilder("{"); boolean first=true;
        for(Map.Entry<String,Object> e:values.entrySet()) {
            if(!first)b.append(','); first=false;
            b.append('"').append(e.getKey().replace("\\","\\\\").replace("\"","\\\"")).append('"').append(':');
            Object v=e.getValue();
            if(v==null)b.append("null"); else if(v instanceof Number || v instanceof Boolean)b.append(v);
            else b.append('"').append(String.valueOf(v).replace("\\","\\\\").replace("\"","\\\"")).append('"');
        }
        return b.append('}').toString();
    }
}
