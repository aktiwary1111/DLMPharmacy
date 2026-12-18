package com.dlmpharmacy.pharmacy;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** PR470 catalogue maintenance: bulk price/tax updates, imports and duplicate review. */
@RestController
@RequestMapping("/api/v1/pharmacy/medicine-catalogue")
public class MedicineCatalogueMaintenanceController {
    private final JdbcTemplate db;
    public MedicineCatalogueMaintenanceController(JdbcTemplate db) { this.db=db; }

    @PostMapping("/bulk-prices")
    @Transactional
    public Map<String,Object> bulkPrices(@RequestBody Map<String,Object> body,Principal principal) {
        List<Map<String,Object>> rows=rows(body);
        String type=required(body,"priceType").toUpperCase();
        if(!List.of("PURCHASE","PTR","PTS","MRP","SELLING","MAX_RETAIL","WHOLESALE","RETAIL","DISCOUNT").contains(type))
            throw bad("Unsupported priceType.");
        java.time.LocalDate effective=date(body.get("effectiveFrom"));
        String discountBasis=Objects.toString(body.getOrDefault("discountBasis","PERCENT")).toUpperCase();
        String taxMode=Objects.toString(body.getOrDefault("taxMode","EXCLUSIVE")).toUpperCase();
        if(!List.of("INCLUSIVE","EXCLUSIVE").contains(taxMode)) throw bad("taxMode must be INCLUSIVE or EXCLUSIVE.");
        if(!List.of("PERCENT","AMOUNT").contains(discountBasis)) throw bad("discountBasis must be PERCENT or AMOUNT.");
        String actor=actor(principal);
        List<String> errors=new ArrayList<>();
        for(int i=0;i<rows.size();i++) {
            Map<String,Object> row=rows.get(i);
            Long id=longValue(row.get("medicineId"));
            BigDecimal amount=decimal(row.get("amount"));
            if(id==null || !exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=? AND active=TRUE",id))
                errors.add("Row "+(i+1)+": active medicineId is required.");
            if(amount==null || amount.signum()<0) errors.add("Row "+(i+1)+": amount must be zero or greater.");
            if(type.equals("DISCOUNT") && "PERCENT".equalsIgnoreCase(Objects.toString(body.getOrDefault("discountBasis","PERCENT")))
                    && amount!=null && amount.compareTo(new BigDecimal("100"))>0)
                errors.add("Row "+(i+1)+": percentage discount cannot exceed 100.");
        }
        if(!errors.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT,"No prices were changed. "+String.join(" ",errors));
        for(Map<String,Object> row:rows) {
            long id=longValue(row.get("medicineId"));
            BigDecimal amount=decimal(row.get("amount"));
            Long rule=db.queryForObject("""
                INSERT INTO medicine_price_rules(medicine_id,price_type,amount,tax_mode,discount_basis,effective_from,approval_status,created_by)
                VALUES (?,?,?,?,?,?,'PENDING',?) RETURNING id
                """,Long.class,id,type,amount,taxMode,discountBasis,java.sql.Date.valueOf(effective),actor);
            db.update("INSERT INTO medicine_price_approvals(medicine_id,price_rule_id,requested_by) VALUES (?,?,?)",id,rule,actor);
        }
        importAudit("PRICE_UPDATE",rows.size(),0,Map.of("priceType",type,"status","SUBMITTED_FOR_APPROVAL"),actor);
        return Map.of("submittedCount",rows.size(),"status","PENDING_APPROVAL","message","All rows validated; price changes are pending approval.");
    }

    @PostMapping("/bulk-tax")
    @Transactional
    public Map<String,Object> bulkTax(@RequestBody Map<String,Object> body,Principal principal) {
        List<Map<String,Object>> rows=rows(body);
        List<String> errors=new ArrayList<>();
        for(int i=0;i<rows.size();i++) {
            Map<String,Object> row=rows.get(i);
            Long id=longValue(row.get("medicineId"));
            BigDecimal rate=decimal(row.get("gstRate"));
            String hsn=Objects.toString(row.get("hsnCode"),"").trim();
            if(id==null || !exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=? AND active=TRUE",id))
                errors.add("Row "+(i+1)+": active medicineId is required.");
            if(rate==null || rate.signum()<0 || rate.compareTo(new BigDecimal("100"))>0)
                errors.add("Row "+(i+1)+": GST rate must be between 0 and 100.");
            if(hsn.length()>20) errors.add("Row "+(i+1)+": HSN cannot exceed 20 characters.");
        }
        if(!errors.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT,"No tax values were changed. "+String.join(" ",errors));
        for(Map<String,Object> row:rows) db.update("UPDATE pharmacy_medicines SET gst_rate=?,hsn_code=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            decimal(row.get("gstRate")),blankNull(row.get("hsnCode")),longValue(row.get("medicineId")));
        importAudit("TAX_UPDATE",rows.size(),0,Map.of("status","APPLIED"),actor(principal));
        return Map.of("updatedCount",rows.size(),"message","GST and HSN values updated after complete validation.");
    }

    @PostMapping("/import-manufacturers")
    @Transactional
    public Map<String,Object> importManufacturers(@RequestBody Map<String,Object> body,Principal principal) {
        List<Map<String,Object>> rows=rows(body);
        int count=0;
        for(Map<String,Object> row:rows) {
            String name=required(row,"manufacturerName").trim().replaceAll("\\s+"," ");
            db.update("""
                INSERT INTO pharmacy_manufacturers(manufacturer_name,normalized_name)
                VALUES (?,?) ON CONFLICT(normalized_name) DO UPDATE SET active=TRUE,updated_at=CURRENT_TIMESTAMP
                """,name,name.toLowerCase(java.util.Locale.ROOT));
            count++;
        }
        importAudit("MANUFACTURERS",rows.size(),0,Map.of("upserted",count),actor(principal));
        return Map.of("importedCount",count);
    }

    @PostMapping("/import-categories")
    @Transactional
    public Map<String,Object> importCategories(@RequestBody Map<String,Object> body,Principal principal) {
        List<Map<String,Object>> rows=rows(body);
        int count=0;
        for(Map<String,Object> row:rows) {
            String name=required(row,"name").trim().replaceAll("\\s+"," ");
            String description=blankNull(row.get("description"));
            if(exists("SELECT COUNT(*) FROM pharmacy_categories WHERE lower(trim(name))=lower(trim(?))",name)) {
                db.update("UPDATE pharmacy_categories SET description=COALESCE(?,description) WHERE lower(trim(name))=lower(trim(?))",description,name);
            } else db.update("INSERT INTO pharmacy_categories(name,description) VALUES (?,?)",name,description);
            count++;
        }
        importAudit("CATEGORIES",rows.size(),0,Map.of("upserted",count),actor(principal));
        return Map.of("importedCount",count);
    }

    @GetMapping("/duplicate-candidates")
    public List<Map<String,Object>> duplicateCandidates() {
        return db.queryForList("""
            SELECT lower(trim(medicine_name)) AS normalized_name,
                   lower(trim(coalesce(brand_name,''))) AS normalized_brand,
                   lower(trim(coalesce(manufacturer,''))) AS normalized_manufacturer,
                   array_agg(id ORDER BY id) AS medicine_ids,
                   array_agg(sku ORDER BY id) AS skus,
                   count(*) AS duplicate_count
            FROM pharmacy_medicines
            WHERE active=TRUE
            GROUP BY 1,2,3 HAVING count(*)>1
            ORDER BY count(*) DESC,1
            """);
    }

    @GetMapping("/barcode-label-data/{medicineId}")
    public Map<String,Object> barcodeLabelData(@PathVariable long medicineId) {
        Map<String,Object> medicine=db.queryForMap("SELECT id,sku,medicine_name,brand_name,strength,pack_size FROM pharmacy_medicines WHERE id=?",medicineId);
        List<Map<String,Object>> identifiers=db.queryForList("""
            SELECT identifier_scheme,identifier_value,packaging_level,is_primary
            FROM medicine_catalogue_identifiers
            WHERE catalogue_id=(SELECT catalogue_id FROM pharmacy_medicines WHERE id=?)
            ORDER BY is_primary DESC,id
            """,medicineId);
        return Map.of("medicine",medicine,"identifiers",identifiers,"labelFormat","CODE128_OR_GS1","message","Print-ready data only; no barcode value is fabricated.");
    }

    private void importAudit(String type,int rows,int rejected,Map<String,Object> summary,String actor) {
        db.update("INSERT INTO medicine_catalogue_import_audit(import_type,row_count,accepted_count,rejected_count,imported_by,result_summary) VALUES (?,?,?,?,?,?::jsonb)",
            type,rows,rows,rejected,actor,new com.fasterxml.jackson.databind.ObjectMapper().valueToTree(summary).toString());
    }
    @SuppressWarnings("unchecked") private static List<Map<String,Object>> rows(Map<String,Object> body) {
        Object raw=body.get("rows");
        if(!(raw instanceof List<?> list) || list.isEmpty()) throw bad("At least one row is required.");
        return (List<Map<String,Object>>)list;
    }
    private boolean exists(String sql,Object... args) { Integer n=db.queryForObject(sql,Integer.class,args); return n!=null&&n>0; }
    private static String required(Map<String,Object> row,String key) {
        String s=Objects.toString(row.get(key),"").trim(); if(s.isEmpty()) throw bad(key+" is required."); return s;
    }
    private static BigDecimal decimal(Object v) { try { return v==null?null:new BigDecimal(v.toString()); } catch(Exception ex) { throw bad("Numeric value is invalid."); } }
    private static Long longValue(Object v) { try { return v==null?null:Long.valueOf(v.toString()); } catch(Exception ex) { return null; } }
    private static java.time.LocalDate date(Object v) { try { return java.time.LocalDate.parse(Objects.toString(v,"")); } catch(Exception ex) { throw bad("effectiveFrom must use YYYY-MM-DD."); } }
    private static String blankNull(Object v) { String s=Objects.toString(v,"").trim(); return s.isEmpty()?null:s; }
    private static String actor(Principal p) { return p==null?"SYSTEM":p.getName(); }
    private static ResponseStatusException bad(String m) { return new ResponseStatusException(HttpStatus.BAD_REQUEST,m); }
}
