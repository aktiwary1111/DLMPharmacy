package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Business-wide supplier identity with branch activation and branch-specific commercial terms. */
@RestController
@RequestMapping("/api/v1/pharmacy/supplier-master")
public class SupplierMasterController {
    private final JdbcTemplate db;
    private final AuthorizationService authorization;

    public SupplierMasterController(JdbcTemplate db, AuthorizationService authorization) {
        this.db = db;
        this.authorization = authorization;
    }

    @GetMapping("/suppliers")
    public List<Map<String,Object>> list(HttpServletRequest req, @RequestParam(required=false) String q,
                                         @RequestParam(defaultValue="false") boolean includeInactive) {
        authorization.requirePage(req,"SUPPLIERS");
        long businessId=authorization.businessId(req), branchId=authorization.activeBranch(req);
        String term=q==null?"":q.trim();
        return db.queryForList("""
            SELECT s.*, sb.active AS branch_active, sb.activated_at, sb.deactivated_at
            FROM pharmacy_suppliers s
            JOIN pharmacy_supplier_branches sb
              ON sb.business_id=s.business_id AND sb.supplier_id=s.id AND sb.branch_id=?
            WHERE s.business_id=? AND (?=TRUE OR (s.active=TRUE AND s.supplier_status='ACTIVE' AND sb.active=TRUE))
              AND (?='' OR s.supplier_name ILIKE '%'||?||'%' OR s.supplier_code ILIKE '%'||?||'%'
                   OR COALESCE(s.gstin,'') ILIKE '%'||?||'%' OR COALESCE(s.pan,'') ILIKE '%'||?||'%')
            ORDER BY s.supplier_name LIMIT 500
            """,branchId,businessId,includeInactive,term,term,term,term,term);
    }

    @GetMapping("/suppliers/{id}")
    public Map<String,Object> get(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS");
        return supplier(authorization.businessId(req),id);
    }

    @PostMapping("/suppliers")
    @Transactional
    public Map<String,Object> create(HttpServletRequest req,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","CREATE");
        long businessId=authorization.businessId(req), branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId);
        String name=required(r,"supplierName");
        validate(r);
        List<Long> existing=db.queryForList("""
            SELECT id FROM pharmacy_suppliers
            WHERE business_id=? AND lower(trim(supplier_name))=lower(trim(?))
              AND COALESCE(gstin,'')=COALESCE(?,'')
            LIMIT 1
            """,Long.class,businessId,name,value(r,"gstin"));
        if(!existing.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT,"A supplier with this name and GSTIN already exists in this business.");
        long id=insert("""
            INSERT INTO pharmacy_suppliers(business_id,supplier_code,supplier_name,legal_business_name,contact_person,
              phone,email,alternate_number,gstin,pan,drug_license_number,licence_type,licence_valid_from,licence_valid_to,
              supplier_category,state_name,bank_name,account_holder_name,account_number,ifsc_code,upi_id,
              payment_terms,credit_period_days,credit_limit,address_line1,city,state,postal_code,country,notes,
              opening_balance,active,supplier_status)
            VALUES(?, 'PENDING-'||gen_random_uuid()::text, ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,TRUE,'ACTIVE')
            RETURNING id
            """,businessId,name,value(r,"legalBusinessName"),value(r,"contactPerson"),value(r,"phone"),value(r,"email"),
            value(r,"alternateNumber"),value(r,"gstin"),value(r,"pan"),value(r,"drugLicenseNumber"),value(r,"licenceType"),
            date(r.get("licenceValidFrom")),date(r.get("licenceValidTo")),value(r,"supplierCategory"),value(r,"stateName"),
            value(r,"bankName"),value(r,"accountHolderName"),value(r,"accountNumber"),value(r,"ifscCode"),value(r,"upiId"),
            value(r,"paymentTerms"),integer(r.get("creditPeriodDays")),decimal(r.get("creditLimit")),value(r,"addressLine1"),
            value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),value(r,"notes"));
        db.update("UPDATE pharmacy_suppliers SET supplier_code=? WHERE id=?","SUP-"+String.format("%06d",id),id);
        db.update("""
            INSERT INTO pharmacy_supplier_branches(business_id,supplier_id,branch_id,active)
            VALUES(?,?,?,TRUE) ON CONFLICT(business_id,supplier_id,branch_id)
            DO UPDATE SET active=TRUE,deactivated_at=NULL,updated_at=CURRENT_TIMESTAMP
            """,businessId,id,branchId);
        BigDecimal opening=decimal(r.get("openingBalance"));
        if(opening!=null && opening.compareTo(BigDecimal.ZERO)!=0) {
            db.update("""
                INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes)
                VALUES(?,'OPENING','PR471_OPENING_BALANCE',?,?,?,?,'Supplier opening balance')
                """,id, id, opening.signum()<0?opening.abs():BigDecimal.ZERO,
                opening.signum()>0?opening:BigDecimal.ZERO,opening);
        }
        audit(req,businessId,branchId,id,"CREATED",Map.of("supplierCode","SUP-"+String.format("%06d",id)));
        return supplier(businessId,id);
    }

    @PutMapping("/suppliers/{id}")
    @Transactional
    public Map<String,Object> update(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req), branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId);
        supplier(businessId,id);
        String name=required(r,"supplierName"); validate(r);
        String status=defaultValue(r,"status","ACTIVE").toUpperCase();
        if(!List.of("ACTIVE","INACTIVE","ON_HOLD","BLOCKED").contains(status))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid supplier status.");
        db.update("""
            UPDATE pharmacy_suppliers SET supplier_name=?,legal_business_name=?,contact_person=?,phone=?,email=?,
              alternate_number=?,gstin=?,pan=?,drug_license_number=?,licence_type=?,licence_valid_from=?,licence_valid_to=?,
              supplier_category=?,state_name=?,bank_name=?,account_holder_name=?,account_number=?,ifsc_code=?,upi_id=?,
              payment_terms=?,credit_period_days=?,credit_limit=?,address_line1=?,city=?,state=?,postal_code=?,country=?,
              notes=?,supplier_status=?,active=?,updated_at=CURRENT_TIMESTAMP
            WHERE id=? AND business_id=?
            """,name,value(r,"legalBusinessName"),value(r,"contactPerson"),value(r,"phone"),value(r,"email"),
            value(r,"alternateNumber"),value(r,"gstin"),value(r,"pan"),value(r,"drugLicenseNumber"),value(r,"licenceType"),
            date(r.get("licenceValidFrom")),date(r.get("licenceValidTo")),value(r,"supplierCategory"),value(r,"stateName"),
            value(r,"bankName"),value(r,"accountHolderName"),value(r,"accountNumber"),value(r,"ifscCode"),value(r,"upiId"),
            value(r,"paymentTerms"),integer(r.get("creditPeriodDays")),decimal(r.get("creditLimit")),value(r,"addressLine1"),
            value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),value(r,"notes"),
            status,"ACTIVE".equals(status),id,businessId);
        audit(req,businessId,branchId,id,"UPDATED",Map.of("supplierStatus",status));
        return supplier(businessId,id);
    }

    @PatchMapping("/suppliers/{id}/status")
    @Transactional
    public Map<String,Object> status(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req), branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId);
        supplier(businessId,id);
        String status=defaultValue(r,"status","ACTIVE").toUpperCase();
        if(!List.of("ACTIVE","INACTIVE","ON_HOLD","BLOCKED").contains(status))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid supplier status.");
        db.update("UPDATE pharmacy_suppliers SET supplier_status=?,active=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=?",
            status,"ACTIVE".equals(status),id,businessId);
        audit(req,businessId,branchId,id,"STATUS_CHANGED",Map.of("status",status));
        return supplier(businessId,id);
    }

    @PutMapping("/suppliers/{id}/branches/{branchId}")
    @Transactional
    public Map<String,Object> branchActivation(HttpServletRequest req,@PathVariable long id,@PathVariable long branchId,
                                               @RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req);
        authorization.requireBranchOperate(req,authorization.activeBranch(req));
        supplier(businessId,id);
        authorization.requireBranchView(req,branchId);
        boolean active=!Boolean.FALSE.equals(r.get("active"));
        db.update("""
            INSERT INTO pharmacy_supplier_branches(business_id,supplier_id,branch_id,active,deactivated_at)
            VALUES(?,?,?,?,CASE WHEN ? THEN NULL ELSE CURRENT_TIMESTAMP END)
            ON CONFLICT(business_id,supplier_id,branch_id)
            DO UPDATE SET active=EXCLUDED.active,deactivated_at=EXCLUDED.deactivated_at,updated_at=CURRENT_TIMESTAMP
            """,businessId,id,branchId,active,active);
        audit(req,businessId,branchId,id,"BRANCH_ACTIVATION_CHANGED",Map.of("active",active));
        return db.queryForMap("SELECT * FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=?",businessId,id,branchId);
    }

    @GetMapping("/suppliers/{id}/branches")
    public List<Map<String,Object>> branches(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS");
        long businessId=authorization.businessId(req); supplier(businessId,id);
        return db.queryForList("""
            SELECT sb.*,b.code AS branch_code,b.name AS branch_name
            FROM pharmacy_supplier_branches sb JOIN branches b ON b.id=sb.branch_id
            WHERE sb.business_id=? AND sb.supplier_id=?
              AND EXISTS (SELECT 1 FROM user_branch_access uba
                          WHERE uba.user_id=? AND uba.branch_id=sb.branch_id AND uba.can_view=TRUE)
            ORDER BY b.name
            """,businessId,id,authorization.userId(req));
    }

    @PostMapping("/suppliers/{id}/documents")
    @Transactional
    public Map<String,Object> uploadDocument(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req),branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId); supplier(businessId,id);
        String fileName=required(r,"fileName"),contentType=defaultValue(r,"contentType","application/octet-stream");
        String encoded=required(r,"contentBase64");
        byte[] bytes;
        try { bytes=Base64.getDecoder().decode(encoded); } catch(IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Document content is not valid base64.");
        }
        if(bytes.length==0 || bytes.length>10*1024*1024) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Supplier documents must be between 1 byte and 10 MB.");
        String checksum=sha256(bytes);
        long docId=insert("""
            INSERT INTO pharmacy_supplier_documents(business_id,supplier_id,document_type,original_file_name,content_type,
              file_size_bytes,file_content,checksum_sha256,uploaded_by,expires_on)
            VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id
            """,businessId,id,defaultValue(r,"documentType","OTHER"),fileName,contentType,bytes.length,bytes,checksum,
            authorization.userId(req),date(r.get("expiresOn")));
        audit(req,businessId,branchId,id,"DOCUMENT_UPLOADED",Map.of("documentId",docId,"fileName",fileName,"sha256",checksum));
        return db.queryForMap("SELECT id,document_type,original_file_name,content_type,file_size_bytes,checksum_sha256,uploaded_at,expires_on,active FROM pharmacy_supplier_documents WHERE id=?",docId);
    }

    @GetMapping("/suppliers/{id}/documents")
    public List<Map<String,Object>> documents(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req); supplier(businessId,id);
        return db.queryForList("SELECT id,document_type,original_file_name,content_type,file_size_bytes,checksum_sha256,uploaded_at,expires_on,active FROM pharmacy_supplier_documents WHERE business_id=? AND supplier_id=? AND active=TRUE ORDER BY uploaded_at DESC",businessId,id);
    }

    @GetMapping("/suppliers/{id}/documents/{documentId}/content")
    public Map<String,Object> documentContent(HttpServletRequest req,@PathVariable long id,@PathVariable long documentId) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req); supplier(businessId,id);
        return db.queryForMap("SELECT original_file_name,content_type,encode(file_content,'base64') AS content_base64 FROM pharmacy_supplier_documents WHERE business_id=? AND supplier_id=? AND id=? AND active=TRUE",businessId,id,documentId);
    }

    @PostMapping("/suppliers/{id}/catalogue")
    @Transactional
    public Map<String,Object> addCatalogueMedicine(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req),branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId); supplier(businessId,id);
        long medicineId=longValue(r.get("medicineId"));
        db.update("""
            INSERT INTO pharmacy_supplier_catalogue(business_id,supplier_id,medicine_id,supplier_item_code,preferred,active)
            VALUES(?,?,?,?,?,TRUE)
            ON CONFLICT(business_id,supplier_id,medicine_id)
            DO UPDATE SET supplier_item_code=EXCLUDED.supplier_item_code,preferred=EXCLUDED.preferred,active=TRUE,updated_at=CURRENT_TIMESTAMP
            """,businessId,id,medicineId,value(r,"supplierItemCode"),Boolean.TRUE.equals(r.get("preferred")));
        audit(req,businessId,branchId,id,"CATALOGUE_MEDICINE_ADDED",Map.of("medicineId",medicineId));
        return db.queryForMap("SELECT * FROM pharmacy_supplier_catalogue WHERE business_id=? AND supplier_id=? AND medicine_id=?",businessId,id,medicineId);
    }

    @GetMapping("/suppliers/{id}/catalogue")
    public List<Map<String,Object>> catalogue(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req); supplier(businessId,id);
        return db.queryForList("""
            SELECT sc.*,m.medicine_name,m.generic_name,m.brand_name,m.strength,m.dosage_form
            FROM pharmacy_supplier_catalogue sc JOIN pharmacy_medicines m ON m.id=sc.medicine_id
            WHERE sc.business_id=? AND sc.supplier_id=? AND sc.active=TRUE ORDER BY m.medicine_name
            """,businessId,id);
    }

    @PostMapping("/suppliers/{id}/rates")
    @Transactional
    public Map<String,Object> createRate(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> r) {
        authorization.requireOperation(req,"SUPPLIERS","UPDATE");
        long businessId=authorization.businessId(req),branchId=authorization.activeBranch(req);
        authorization.requireBranchOperate(req,branchId); supplier(businessId,id);
        long medicineId=longValue(r.get("medicineId"));
        BigDecimal rate=decimal(r.get("purchaseRate"));
        if(rate==null || rate.signum()<0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Purchase rate must be zero or greater.");
        BigDecimal tax=decimal(r.get("taxPercent")); if(tax==null)tax=BigDecimal.ZERO;
        LocalDate from=date(r.get("effectiveFrom")); if(from==null)from=LocalDate.now();
        List<Map<String,Object>> previous=db.queryForList("""
            SELECT id,purchase_rate,tax_percent,effective_from FROM pharmacy_supplier_rates
            WHERE business_id=? AND supplier_id=? AND branch_id=? AND medicine_id=? AND active=TRUE AND effective_to IS NULL
            """,businessId,id,branchId,medicineId);
        for(Map<String,Object> old:previous) {
            LocalDate previousFrom=LocalDate.parse(old.get("effective_from").toString());
            if(!from.isAfter(previousFrom))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A replacement rate must start after the current rate's effective-from date.");
            db.update("""
                INSERT INTO pharmacy_supplier_rate_history(business_id,supplier_id,branch_id,medicine_id,supplier_rate_id,event_type,purchase_rate,tax_percent,effective_from,recorded_by)
                VALUES(?,?,?,?,?,'SUPERSEDED',?,?,?,?)
                """,businessId,id,branchId,medicineId,old.get("id"),old.get("purchase_rate"),old.get("tax_percent"),old.get("effective_from"),authorization.userId(req));
        }
        if(!previous.isEmpty()) {
            db.update("""
                UPDATE pharmacy_supplier_rates SET effective_to=?,active=FALSE
                WHERE business_id=? AND supplier_id=? AND branch_id=? AND medicine_id=? AND active=TRUE AND effective_to IS NULL
                """,from.minusDays(1),businessId,id,branchId,medicineId);
        }
        long rateId=insert("""
            INSERT INTO pharmacy_supplier_rates(business_id,supplier_id,branch_id,medicine_id,purchase_rate,tax_percent,effective_from,created_by)
            VALUES(?,?,?,?,?,?,?,?) RETURNING id
            """,businessId,id,branchId,medicineId,rate,tax,from,authorization.userId(req));
        db.update("""
            INSERT INTO pharmacy_supplier_rate_history(business_id,supplier_id,branch_id,medicine_id,supplier_rate_id,event_type,purchase_rate,tax_percent,effective_from,recorded_by)
            VALUES(?,?,?,?,?,'CREATED',?,?,?,?)
            """,businessId,id,branchId,medicineId,rateId,rate,tax,from,authorization.userId(req));
        audit(req,businessId,branchId,id,"SUPPLIER_RATE_CREATED",Map.of("medicineId",medicineId,"rateId",rateId,"purchaseRate",rate));
        return db.queryForMap("SELECT * FROM pharmacy_supplier_rates WHERE id=?",rateId);
    }

    @GetMapping("/suppliers/{id}/rates")
    public List<Map<String,Object>> rates(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req),branchId=authorization.activeBranch(req);
        supplier(businessId,id);
        return db.queryForList("""
            SELECT sr.*,m.medicine_name,m.generic_name,m.strength,m.dosage_form
            FROM pharmacy_supplier_rates sr JOIN pharmacy_medicines m ON m.id=sr.medicine_id
            WHERE sr.business_id=? AND sr.supplier_id=? AND sr.branch_id=? ORDER BY m.medicine_name,sr.effective_from DESC
            """,businessId,id,branchId);
    }

    @GetMapping("/suppliers/{id}/rate-history")
    public List<Map<String,Object>> rateHistory(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req),branchId=authorization.activeBranch(req);
        supplier(businessId,id);
        return db.queryForList("""
            SELECT h.*,m.medicine_name,m.generic_name,m.strength,m.dosage_form
            FROM pharmacy_supplier_rate_history h JOIN pharmacy_medicines m ON m.id=h.medicine_id
            WHERE h.business_id=? AND h.supplier_id=? AND h.branch_id=? ORDER BY h.recorded_at DESC,h.id DESC
            """,businessId,id,branchId);
    }

    @GetMapping("/suppliers/{id}/performance")
    public Map<String,Object> performance(HttpServletRequest req,@PathVariable long id) {
        authorization.requirePage(req,"SUPPLIERS"); long businessId=authorization.businessId(req); supplier(businessId,id);
        return db.queryForMap("""
            SELECT
              (SELECT COUNT(*) FROM pharmacy_purchase_invoices WHERE supplier_id=? AND intake_status='POSTED') AS posted_purchase_invoices,
              (SELECT COALESCE(SUM(payable_amount),0) FROM pharmacy_purchase_invoices WHERE supplier_id=? AND intake_status='POSTED') AS purchase_value,
              (SELECT COUNT(*) FROM pharmacy_purchase_returns WHERE supplier_id=? AND status='POSTED') AS posted_purchase_returns,
              (SELECT COALESCE(SUM(total_amount),0) FROM pharmacy_purchase_returns WHERE supplier_id=? AND status='POSTED') AS purchase_return_value,
              (SELECT COALESCE(SUM(amount),0) FROM pharmacy_supplier_payments WHERE supplier_id=?) AS total_payments,
              (SELECT COUNT(*) FROM pharmacy_supplier_ledger WHERE supplier_id=?) AS ledger_transactions,
              (SELECT COALESCE(SUM(debit),0) FROM pharmacy_supplier_ledger WHERE supplier_id=?) AS total_debit,
              (SELECT COALESCE(SUM(credit),0) FROM pharmacy_supplier_ledger WHERE supplier_id=?) AS total_credit,
              (SELECT COALESCE(SUM(credit-debit),0) FROM pharmacy_supplier_ledger WHERE supplier_id=?) AS current_payable_balance,
              (SELECT MAX(transaction_at) FROM pharmacy_supplier_ledger WHERE supplier_id=?) AS last_transaction_at
            """,id,id,id,id,id,id,id,id,id,id);
    }

    private Map<String,Object> supplier(long businessId,long id) {
        List<Map<String,Object>> rows=db.queryForList("SELECT * FROM pharmacy_suppliers WHERE id=? AND business_id=?",id,businessId);
        if(rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Supplier not found in this business.");
        return rows.get(0);
    }
    private void validate(Map<String,Object> r) {
        String gstin=value(r,"gstin"),pan=value(r,"pan");
        if(gstin!=null&&!gstin.isBlank()&&!gstin.matches("(?i)^[0-9A-Z]{15}$"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN must contain exactly 15 alphanumeric characters.");
        if(pan!=null&&!pan.isBlank()&&!pan.toUpperCase().matches("^[A-Z]{5}[0-9]{4}[A-Z]$"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"PAN must contain 10 characters in the valid format.");
        LocalDate from=date(r.get("licenceValidFrom")),to=date(r.get("licenceValidTo"));
        if(from!=null&&to!=null&&to.isBefore(from))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Licence valid-to date cannot be before valid-from date.");
    }
    private void audit(HttpServletRequest req,long businessId,long branchId,long supplierId,String action,Map<String,Object> details) {
        try {
            String json=new ObjectMapper().writeValueAsString(details);
            db.update("INSERT INTO audit_events(business_id,branch_id,user_id,entity_type,entity_id,action,details) VALUES(?,?,?,'SUPPLIER',?,?,?::jsonb)",
                businessId,branchId,authorization.userId(req),supplierId,action,json);
        } catch (com.fasterxml.jackson.core.JsonProcessingException ex) {
            throw new IllegalStateException("Unable to serialize supplier audit details",ex);
        }
    }
    private long insert(String sql,Object... args){return db.queryForObject(sql,Long.class,args);}
    private String required(Map<String,Object> r,String key){String v=value(r,key);if(v==null||v.isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" is required.");return v.trim();}
    private String value(Map<String,Object> r,String key){Object v=r.get(key);return v==null||v.toString().isBlank()?null:v.toString().trim();}
    private String defaultValue(Map<String,Object> r,String key,String fallback){String v=value(r,key);return v==null?fallback:v;}
    private BigDecimal decimal(Object v){return v==null||v.toString().isBlank()?null:new BigDecimal(v.toString());}
    private Integer integer(Object v){return v==null||v.toString().isBlank()?null:Integer.valueOf(v.toString());}
    private long longValue(Object v){if(v==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Medicine ID is required.");return Long.parseLong(v.toString());}
    private LocalDate date(Object v){return v==null||v.toString().isBlank()?null:LocalDate.parse(v.toString());}
    private String sha256(byte[] bytes){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));}
        catch(Exception ex){throw new IllegalStateException("Unable to calculate document checksum",ex);}
    }
}
