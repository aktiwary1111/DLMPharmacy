package com.dlmpharmacy.pharmacy;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.Map;
import java.util.Base64;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** DLM Pharmacy Phase 1 master-data endpoints. */
@RestController
@RequestMapping("/api/v1/pharmacy")
public class PharmacyMasterDataController {
    private final JdbcTemplate db;
    public PharmacyMasterDataController(JdbcTemplate db) { this.db = db; }

    @GetMapping("/profile") public Map<String,Object> profile() {
        List<Map<String,Object>> rows=db.queryForList("SELECT * FROM pharmacy_profile WHERE business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT");
        if(!rows.isEmpty()) return rows.get(0);
        return db.queryForMap("SELECT id,b.name AS pharmacy_name,b.legal_name,b.phone,b.email,b.address_line1,b.city,b.state,b.postal_code,NULL::VARCHAR AS gstin,NULL::VARCHAR AS drug_license_number FROM businesses b WHERE b.id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT");
    }
    @PutMapping("/profile") @Transactional public Map<String,Object> updateProfile(@RequestBody Map<String,Object> r) {
        db.update("INSERT INTO pharmacy_profile(business_id,pharmacy_name,legal_name,gstin,drug_license_number,phone,email,address_line1,city,state,postal_code) VALUES(NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(business_id) WHERE business_id IS NOT NULL DO UPDATE SET pharmacy_name=EXCLUDED.pharmacy_name,legal_name=EXCLUDED.legal_name,gstin=EXCLUDED.gstin,drug_license_number=EXCLUDED.drug_license_number,phone=EXCLUDED.phone,email=EXCLUDED.email,address_line1=EXCLUDED.address_line1,city=EXCLUDED.city,state=EXCLUDED.state,postal_code=EXCLUDED.postal_code,updated_at=CURRENT_TIMESTAMP",
            required(r,"pharmacyName"), value(r,"legalName"), value(r,"gstin"), value(r,"drugLicenseNumber"), value(r,"phone"), value(r,"email"), value(r,"addressLine1"), value(r,"city"), value(r,"state"), value(r,"postalCode"));
        return profile();
    }

    @GetMapping("/staff") public List<Map<String,Object>> staff(@RequestParam(required=false) String role,@RequestParam(defaultValue="false") boolean includeInactive) {
        String r=role==null?"":role.trim().toUpperCase();
        return db.queryForList("SELECT e.*,u.username AS login_username,u.active AS account_active,u.last_login_at,COALESCE((SELECT string_agg(DISTINCT ro.name, ', ' ORDER BY ro.name) FROM user_roles ur JOIN roles ro ON ro.id=ur.role_id WHERE ur.user_id=u.id),'') AS role_names,COALESCE((SELECT string_agg(DISTINCT b.name, ', ' ORDER BY b.name) FROM user_branch_access uba JOIN branches b ON b.id=uba.branch_id WHERE uba.user_id=u.id),'') AS branch_names FROM pharmacy_staff e LEFT JOIN app_users u ON u.id=e.login_user_id WHERE (?=TRUE OR e.active=TRUE) AND (?='' OR (?='SALESPERSON' AND e.is_salesperson=TRUE) OR (?='DISPENSING_PHARMACIST' AND e.is_dispensing_pharmacist=TRUE) OR (?='DELIVERY_EXECUTIVE' AND e.is_delivery_executive=TRUE)) ORDER BY e.full_name",includeInactive,r,r,r,r);
    }
    @GetMapping("/staff/{id}") public Map<String,Object> staffById(@PathVariable long id) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_staff WHERE id=?", id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Employee not found");
        return db.queryForMap("SELECT e.*,u.username AS login_username,u.active AS account_active,u.account_status,u.last_login_at,u.email AS account_email,COALESCE((SELECT string_agg(ro.code, ',' ORDER BY ro.code) FROM user_roles ur JOIN roles ro ON ro.id=ur.role_id WHERE ur.user_id=u.id),'') AS role_codes,COALESCE((SELECT string_agg(uba.branch_id::text, ',' ORDER BY uba.branch_id) FROM user_branch_access uba WHERE uba.user_id=u.id),'') AS branch_ids,(SELECT uba.branch_id FROM user_branch_access uba WHERE uba.user_id=u.id AND uba.is_default=TRUE ORDER BY uba.branch_id LIMIT 1) AS default_branch_id FROM pharmacy_staff e LEFT JOIN app_users u ON u.id=e.login_user_id WHERE e.id=?", id);
    }
    @PostMapping("/staff") @Transactional public Map<String,Object> createStaff(@RequestBody Map<String,Object> r) {
        String name=required(r,"fullName"), mobile=required(r,"mobile");
        boolean sales=false, pharmacist=Boolean.TRUE.equals(r.get("dispensingPharmacist")), delivery=Boolean.TRUE.equals(r.get("deliveryExecutive"));
        ensureNoClinicFlowStyleDuplicate("pharmacy_staff", "full_name", "mobile", name, mobile, value(r,"email"), "staff member", "Full Name", "Mobile Number", "Email");
        LocalDate employeeDob=optionalPersonDob(r); Integer employeeAge=resolvePersonAge(r,employeeDob);
        long id=insert("INSERT INTO pharmacy_staff(full_name,employee_id,mobile,email,is_salesperson,is_dispensing_pharmacist,is_delivery_executive,salutation,first_name,middle_name,last_name,gender,alternate_phone,date_of_birth,age,blood_group,pan,address_line1,city,state,postal_code,country) VALUES(?,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",name,mobile,value(r,"email"),sales,pharmacist,delivery,value(r,"salutation"),value(r,"firstName"),value(r,"middleName"),value(r,"lastName"),value(r,"gender"),value(r,"alternatePhone"),employeeDob==null?null:java.sql.Date.valueOf(employeeDob),employeeAge,defaultValue(r,"bloodGroup","Unknown"),value(r,"pan"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"));
        db.update("UPDATE pharmacy_staff SET employee_id=? WHERE id=?","EMP-"+String.format("%06d",id),id);
        return db.queryForMap("SELECT * FROM pharmacy_staff WHERE id=?",id);
    }
    @PutMapping("/staff/{id}") @Transactional public Map<String,Object> updateStaff(@PathVariable long id,@RequestBody Map<String,Object> r) {
        String name=required(r,"fullName"), mobile=required(r,"mobile");
        boolean sales=false, pharmacist=Boolean.TRUE.equals(r.get("dispensingPharmacist")), delivery=Boolean.TRUE.equals(r.get("deliveryExecutive"));
        LocalDate employeeDob=optionalPersonDob(r); Integer employeeAge=resolvePersonAge(r,employeeDob);
        db.update("UPDATE pharmacy_staff SET full_name=?,mobile=?,email=?,is_salesperson=?,is_dispensing_pharmacist=?,is_delivery_executive=?,salutation=?,first_name=?,middle_name=?,last_name=?,gender=?,alternate_phone=?,date_of_birth=?,age=?,blood_group=?,pan=?,address_line1=?,city=?,state=?,postal_code=?,country=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",name,mobile,value(r,"email"),sales,pharmacist,delivery,value(r,"salutation"),value(r,"firstName"),value(r,"middleName"),value(r,"lastName"),value(r,"gender"),value(r,"alternatePhone"),employeeDob==null?null:java.sql.Date.valueOf(employeeDob),employeeAge,defaultValue(r,"bloodGroup","Unknown"),value(r,"pan"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),id);
        return db.queryForMap("SELECT * FROM pharmacy_staff WHERE id=?",id);
    }
    @PutMapping("/staff/{id}/status") @Transactional public Map<String,Object> staffStatus(@PathVariable long id,@RequestBody Map<String,Object> r) {
        boolean active=!Boolean.FALSE.equals(r.get("active"));
        int changed=db.update("UPDATE pharmacy_staff SET active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",active,id);
        if(changed==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Employee not found.");
        db.update("UPDATE app_users SET active=?,updated_at=CURRENT_TIMESTAMP WHERE id=(SELECT login_user_id FROM pharmacy_staff WHERE id=?)",active,id);
        return db.queryForMap("SELECT * FROM pharmacy_staff WHERE id=?",id);
    }
    @GetMapping("/doctors") public List<Map<String,Object>> pharmacyDoctors(@RequestParam(required=false) String q,@RequestParam(defaultValue="false") boolean includeInactive) {
        String term=q==null?"":q.trim(); return db.queryForList("SELECT * FROM pharmacy_doctors WHERE (?=TRUE OR active=TRUE) AND (?='' OR doctor_name ILIKE '%'||?||'%' OR registration_number ILIKE '%'||?||'%' OR mobile ILIKE '%'||?||'%') ORDER BY doctor_name LIMIT 200",includeInactive,term,term,term,term);
    }
    @GetMapping("/doctors/{id}") public Map<String,Object> pharmacyDoctorById(@PathVariable long id) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_doctors WHERE id=?", id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Doctor not found");
        return db.queryForMap("SELECT * FROM pharmacy_doctors WHERE id=?", id);
    }
    @PostMapping("/doctors") @Transactional public Map<String,Object> createPharmacyDoctor(@RequestBody Map<String,Object> r) {
        String name=required(r,"doctorName"), reg=required(r,"registrationNumber"), mobile=required(r,"mobile");
        ensureUniqueField("pharmacy_doctors", "registration_number", reg, "Medical Registration Number", "doctor");
        ensureNoClinicFlowStyleDuplicate("pharmacy_doctors", "doctor_name", "mobile", name, mobile, value(r,"email"), "doctor", "Full Name", "Mobile Number", "Email");
        LocalDate doctorDob=optionalPersonDob(r); Integer doctorAge=resolvePersonAge(r,doctorDob);
        long id=insert("INSERT INTO pharmacy_doctors(doctor_name,doctor_id,registration_number,mobile,email,specialization,clinic_name,address,salutation,first_name,middle_name,last_name,gender,alternate_phone,date_of_birth,age,blood_group,pan,address_line1,city,state,postal_code,country) VALUES(?,NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",name,reg,mobile,value(r,"email"),value(r,"specialization"),value(r,"clinicName"),value(r,"address"),value(r,"salutation"),value(r,"firstName"),value(r,"middleName"),value(r,"lastName"),value(r,"gender"),value(r,"alternatePhone"),doctorDob==null?null:java.sql.Date.valueOf(doctorDob),doctorAge,defaultValue(r,"bloodGroup","Unknown"),value(r,"pan"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"));
        db.update("UPDATE pharmacy_doctors SET doctor_id=? WHERE id=?","DOC-"+String.format("%06d",id),id);
        return db.queryForMap("SELECT * FROM pharmacy_doctors WHERE id=?",id);
    }
    @PutMapping("/doctors/{id}") @Transactional public Map<String,Object> updatePharmacyDoctor(@PathVariable long id,@RequestBody Map<String,Object> r) {
        String name=required(r,"doctorName"), reg=required(r,"registrationNumber"), mobile=required(r,"mobile");
        if (!exists("SELECT COUNT(*) FROM pharmacy_doctors WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Doctor not found");
        if (exists("SELECT COUNT(*) FROM pharmacy_doctors WHERE LOWER(registration_number)=LOWER(?) AND id<>?",reg,id)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Medical Registration Number already exists");
        if (exists("SELECT COUNT(*) FROM pharmacy_doctors WHERE LOWER(TRIM(doctor_name))=LOWER(TRIM(?)) AND mobile=? AND LOWER(COALESCE(email,''))=LOWER(COALESCE(?,'')) AND id<>?",name,mobile,value(r,"email"),id)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Duplicate doctor found: Doctor Name, Mobile Number and Email already match another record");
        db.update("UPDATE pharmacy_doctors SET doctor_name=?,registration_number=?,mobile=?,email=?,specialization=?,clinic_name=?,address=?,salutation=?,first_name=?,middle_name=?,last_name=?,gender=?,alternate_phone=?,date_of_birth=?,age=?,blood_group=?,pan=?,address_line1=?,city=?,state=?,postal_code=?,country=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",name,reg,mobile,value(r,"email"),value(r,"specialization"),value(r,"clinicName"),value(r,"address"),value(r,"salutation"),value(r,"firstName"),value(r,"middleName"),value(r,"lastName"),value(r,"gender"),value(r,"alternatePhone"),optionalPersonDob(r)==null?null:java.sql.Date.valueOf(optionalPersonDob(r)),resolvePersonAge(r,optionalPersonDob(r)),defaultValue(r,"bloodGroup","Unknown"),value(r,"pan"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),id);
        return db.queryForMap("SELECT * FROM pharmacy_doctors WHERE id=?",id);
    }
    @PutMapping("/doctors/{id}/status") @Transactional public Map<String,Object> doctorStatus(@PathVariable long id,@RequestBody Map<String,Object> r) {
        db.update("UPDATE pharmacy_doctors SET active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",!Boolean.FALSE.equals(r.get("active")),id); return db.queryForMap("SELECT * FROM pharmacy_doctors WHERE id=?",id);
    }

    @GetMapping("/categories") public List<Map<String,Object>> categories() {
        return db.queryForList("SELECT * FROM pharmacy_categories WHERE active=TRUE AND (business_id IS NULL OR business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) ORDER BY name");
    }
    @PostMapping("/categories") @Transactional public Map<String,Object> createCategory(@RequestBody Map<String,Object> r) {
        String name=required(r,"name");
        long id=insert("INSERT INTO pharmacy_categories(name,description) VALUES(?,?) RETURNING id", name, value(r,"description"));
        return db.queryForMap("SELECT * FROM pharmacy_categories WHERE id=?",id);
    }

    @GetMapping("/medicines") public List<Map<String,Object>> medicines(@RequestParam(required=false) String q,
            @RequestParam(defaultValue="false") boolean includeInactive) {
        String term=q==null?"":q.trim();
        return db.queryForList(
            "SELECT m.*,mf.family_name AS medicine_family_name, " +
            "EXISTS(SELECT 1 FROM medicine_product_images i WHERE i.medicine_id=m.id AND i.image_type='FRONT') AS has_front_image, " +
            "COALESCE((SELECT string_agg(ci.identifier_value,' ') FROM medicine_catalogue_identifiers ci WHERE ci.catalogue_id=m.catalogue_id),'') AS barcode_values, " +
            "COALESCE((SELECT string_agg(ci.identifier_value,' ') FROM medicine_catalogue_identifiers ci WHERE ci.catalogue_id=m.catalogue_id AND (ci.identifier_scheme LIKE 'GTIN-%' OR ci.identifier_scheme IN ('EAN','UPC'))),'') AS gtin_values, " +
            "COALESCE((SELECT string_agg(ci.identifier_value,' ') FROM medicine_catalogue_identifiers ci WHERE ci.catalogue_id=m.catalogue_id AND ci.identifier_scheme='UPIC'),'') AS upic_values, " +
            "COALESCE((SELECT string_agg(concat_ws(' ',i.ingredient_name,NULLIF(i.strength_value::text,''),i.strength_unit_code),'; ' ORDER BY i.sort_order) FROM medicine_catalogue_ingredients i WHERE i.catalogue_id=m.catalogue_id),'') AS ingredients_summary, " +
            "COALESCE((SELECT string_agg(concat_ws(': ',ci.identifier_scheme,ci.identifier_value,ci.packaging_level),'; ' ORDER BY ci.is_primary DESC,ci.id) FROM medicine_catalogue_identifiers ci WHERE ci.catalogue_id=m.catalogue_id),'') AS identifiers_summary, " +
            "COALESCE((SELECT string_agg(concat_ws(': ',g.view_label,g.file_name),'; ' ORDER BY g.is_primary DESC,g.sort_order,g.id) FROM medicine_product_image_gallery g WHERE g.medicine_id=m.id),'') AS product_images_summary " +
            "FROM pharmacy_medicines m LEFT JOIN medicine_families mf ON mf.id=m.medicine_family_id LEFT JOIN pharmacy_categories c ON c.id=m.category_id " +
            "WHERE (?=TRUE OR m.active=TRUE) AND (?='' OR m.medicine_name ILIKE '%'||?||'%' OR COALESCE(m.generic_name,'') ILIKE '%'||?||'%' OR COALESCE(m.brand_name,'') ILIKE '%'||?||'%' OR COALESCE(m.manufacturer,'') ILIKE '%'||?||'%' OR m.sku ILIKE '%'||?||'%' OR COALESCE(m.barcode,'') ILIKE '%'||?||'%' OR COALESCE(m.marketer,'') ILIKE '%'||?||'%' OR COALESCE(m.therapeutic_category,'') ILIKE '%'||?||'%' OR EXISTS(SELECT 1 FROM medicine_catalogue_identifiers ci WHERE ci.catalogue_id=m.catalogue_id AND ci.identifier_value ILIKE '%'||?||'%')) ORDER BY m.medicine_name LIMIT 1000",
            includeInactive,term,term,term,term,term,term,term,term,term,term);
    }

    @GetMapping("/manufacturers") public List<Map<String,Object>> manufacturers(@RequestParam(required=false) String q) {
        String term=q==null?"":q.trim();
        return db.queryForList("SELECT id,manufacturer_name FROM pharmacy_manufacturers WHERE active=TRUE AND (?='' OR manufacturer_name ILIKE '%'||?||'%') ORDER BY manufacturer_name LIMIT 300",term,term);
    }
    @PostMapping("/manufacturers") @Transactional public Map<String,Object> createManufacturer(@RequestBody Map<String,Object> r) {
        String name=required(r,"manufacturerName").trim().replaceAll("\\s+"," ");
        db.update("INSERT INTO pharmacy_manufacturers(manufacturer_name,normalized_name) VALUES(?,?) ON CONFLICT(business_id,normalized_name) DO UPDATE SET active=TRUE,updated_at=CURRENT_TIMESTAMP",name,name.toLowerCase());
        return db.queryForMap("SELECT id,manufacturer_name FROM pharmacy_manufacturers WHERE normalized_name=?",name.toLowerCase());
    }

    @PostMapping("/medicines") @Transactional public Map<String,Object> createMedicine(@RequestBody Map<String,Object> r) {
        String sku=generateMedicineSku(), name=required(r,"medicineName");
        ensureProductIdentityUnique(name,value(r,"brandName"),value(r,"manufacturer"),value(r,"dosageForm"),value(r,"strength"),value(r,"packSize"),null);
        Long category=longValue(r.get("categoryId")), manufacturerId=longValue(r.get("manufacturerId"));
        long id=insert("INSERT INTO pharmacy_medicines(sku,barcode,medicine_name,generic_name,brand_name,manufacturer,manufacturer_id,category_id,dosage_form,strength,pack_size,unit_of_measure,hsn_code,gst_rate,prescription_required,reorder_level,reorder_quantity,notes,product_category,product_type,marketer,route_of_administration,concentration,purchase_unit,base_stock_unit,units_per_purchase_pack,can_sell_loose,product_image_url,description,gst_type,drug_schedule,controlled_medicine,drug_license_details,storage_condition,cold_chain_required,maximum_stock_level,dosage_form_details,material,product_size,capacity,volume,sterile,warranty,active_ingredient_details,route_notes,therapeutic_category,product_weightage,product_weightage_unit,packaging_type,pack_quantity,pack_quantity_unit,default_selling_price,default_discount_pct,preferred_supplier_id,default_location_code,dpco_price_controlled,price_control_reference,price_control_effective_date,active) " +
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",
            sku,value(r,"barcode"),name,value(r,"genericName"),value(r,"brandName"),value(r,"manufacturer"),manufacturerId,category,value(r,"dosageForm"),value(r,"strength"),value(r,"packSize"),defaultValue(r,"unitOfMeasure","UNIT"),value(r,"hsnCode"),decimal(r.get("gstRate")),Boolean.TRUE.equals(r.get("prescriptionRequired")),decimal(r.get("reorderLevel")),decimal(r.get("reorderQuantity")),value(r,"notes"),defaultValue(r,"productCategory","Medicine"),defaultValue(r,"productType","Allopathic"),value(r,"marketer"),value(r,"routeOfAdministration"),value(r,"concentration"),value(r,"purchaseUnit"),defaultValue(r,"baseStockUnit",defaultValue(r,"unitOfMeasure","UNIT")),positivePackFactor(r),Boolean.TRUE.equals(r.get("canSellLoose")),null,value(r,"description"),defaultValue(r,"gstType","TAXABLE"),value(r,"drugSchedule"),Boolean.TRUE.equals(r.get("controlledMedicine")),value(r,"drugLicenseDetails"),value(r,"storageCondition"),Boolean.TRUE.equals(r.get("coldChainRequired")),decimal(r.get("maximumStockLevel")),value(r,"dosageFormDetails"),value(r,"material"),value(r,"productSize"),value(r,"capacity"),value(r,"volume"),nullableBoolean(r.get("sterile")),value(r,"warranty"),value(r,"activeIngredientDetails"),value(r,"routeNotes"),value(r,"therapeuticCategory"),nullableDecimal(r.get("productWeightage")),value(r,"productWeightageUnit"),value(r,"packagingType"),nullableDecimal(r.get("packQuantity")),value(r,"packQuantityUnit"),nullableDecimal(r.get("defaultSellingPrice")),decimal(r.get("defaultDiscountPct")),longValue(r.get("preferredSupplierId")),value(r,"defaultLocationCode"),Boolean.TRUE.equals(r.get("dpcoPriceControlled")),value(r,"priceControlReference"),dateValue(r,"priceControlEffectiveDate"),!Boolean.FALSE.equals(r.get("active")));
        db.update("UPDATE pharmacy_medicines SET category_name=?,subcategory_name=?,sale_unit=? WHERE id=?",required(r,"categoryName").trim(),value(r,"subcategoryName"),required(r,"saleUnit"),id);
        db.update("UPDATE pharmacy_medicines SET category_name=?,subcategory_name=?,sale_unit=? WHERE id=?",required(r,"categoryName").trim(),value(r,"subcategoryName"),required(r,"saleUnit"),id);
        syncMedicineCatalogue(id);
        saveStructuredProductDetails(id,r);
        syncMedicineFamily(id);
        saveProductImages(id,r);
        return db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=?",id);
    }
    @PutMapping("/medicines/{id}") @Transactional public Map<String,Object> updateMedicine(@PathVariable long id,@RequestBody Map<String,Object> r) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found");
        ensureProductIdentityUnique(required(r,"medicineName"),value(r,"brandName"),value(r,"manufacturer"),value(r,"dosageForm"),value(r,"strength"),value(r,"packSize"),id);
        Long manufacturerId=longValue(r.get("manufacturerId"));
        db.update("UPDATE pharmacy_medicines SET barcode=?,medicine_name=?,generic_name=?,brand_name=?,manufacturer=?,manufacturer_id=?,category_id=?,dosage_form=?,strength=?,pack_size=?,unit_of_measure=?,hsn_code=?,gst_rate=?,prescription_required=?,reorder_level=?,reorder_quantity=?,active=?,notes=?,product_category=?,product_type=?,marketer=?,route_of_administration=?,concentration=?,purchase_unit=?,base_stock_unit=?,units_per_purchase_pack=?,can_sell_loose=?,description=?,gst_type=?,drug_schedule=?,controlled_medicine=?,drug_license_details=?,storage_condition=?,cold_chain_required=?,maximum_stock_level=?,dosage_form_details=?,material=?,product_size=?,capacity=?,volume=?,sterile=?,warranty=?,active_ingredient_details=?,route_notes=?,therapeutic_category=?,product_weightage=?,product_weightage_unit=?,packaging_type=?,pack_quantity=?,pack_quantity_unit=?,default_selling_price=?,default_discount_pct=?,preferred_supplier_id=?,default_location_code=?,dpco_price_controlled=?,price_control_reference=?,price_control_effective_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            value(r,"barcode"),required(r,"medicineName"),value(r,"genericName"),value(r,"brandName"),value(r,"manufacturer"),manufacturerId,longValue(r.get("categoryId")),value(r,"dosageForm"),value(r,"strength"),value(r,"packSize"),defaultValue(r,"unitOfMeasure","UNIT"),value(r,"hsnCode"),decimal(r.get("gstRate")),Boolean.TRUE.equals(r.get("prescriptionRequired")),decimal(r.get("reorderLevel")),decimal(r.get("reorderQuantity")),!Boolean.FALSE.equals(r.get("active")),value(r,"notes"),defaultValue(r,"productCategory","Medicine"),defaultValue(r,"productType","Allopathic"),value(r,"marketer"),value(r,"routeOfAdministration"),value(r,"concentration"),value(r,"purchaseUnit"),defaultValue(r,"baseStockUnit",defaultValue(r,"unitOfMeasure","UNIT")),positivePackFactor(r),Boolean.TRUE.equals(r.get("canSellLoose")),value(r,"description"),defaultValue(r,"gstType","TAXABLE"),value(r,"drugSchedule"),Boolean.TRUE.equals(r.get("controlledMedicine")),value(r,"drugLicenseDetails"),value(r,"storageCondition"),Boolean.TRUE.equals(r.get("coldChainRequired")),decimal(r.get("maximumStockLevel")),value(r,"dosageFormDetails"),value(r,"material"),value(r,"productSize"),value(r,"capacity"),value(r,"volume"),nullableBoolean(r.get("sterile")),value(r,"warranty"),value(r,"activeIngredientDetails"),value(r,"routeNotes"),value(r,"therapeuticCategory"),nullableDecimal(r.get("productWeightage")),value(r,"productWeightageUnit"),value(r,"packagingType"),nullableDecimal(r.get("packQuantity")),value(r,"packQuantityUnit"),nullableDecimal(r.get("defaultSellingPrice")),decimal(r.get("defaultDiscountPct")),longValue(r.get("preferredSupplierId")),value(r,"defaultLocationCode"),Boolean.TRUE.equals(r.get("dpcoPriceControlled")),value(r,"priceControlReference"),dateValue(r,"priceControlEffectiveDate"),id);
        syncMedicineCatalogue(id);
        saveStructuredProductDetails(id,r);
        syncMedicineFamily(id);
        saveProductImages(id,r);
        return db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=?",id);
    }
    private String generateMedicineSku() {
        return db.queryForObject("SELECT 'DLM-MED-' || LPAD(nextval('pharmacy_medicine_sku_seq')::TEXT,6,'0')",String.class);
    }
    private void syncMedicineCatalogue(long medicineId) {
        Map<String,Object> m=db.queryForMap("SELECT * FROM pharmacy_medicines WHERE id=?",medicineId);
        Long catalogueId=db.queryForObject("INSERT INTO medicine_catalogue(identity_key,product_name,generic_name,brand_name,manufacturer,dosage_form,strength,pack_size,active_ingredient_details,barcode,product_category,product_type,concentration,route_of_administration,therapeutic_category,product_weightage,product_weightage_unit,packaging_type,pack_quantity,pack_quantity_unit,manufacturer_id,product_image_url,description) VALUES(md5(lower(concat_ws('|',trim(?),coalesce(trim(?),''),coalesce(trim(?),''),coalesce(trim(?),''),coalesce(trim(?),''),coalesce(trim(?),'')))),?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(identity_key) DO UPDATE SET product_name=EXCLUDED.product_name,generic_name=EXCLUDED.generic_name,brand_name=EXCLUDED.brand_name,manufacturer=EXCLUDED.manufacturer,dosage_form=EXCLUDED.dosage_form,strength=EXCLUDED.strength,pack_size=EXCLUDED.pack_size,active_ingredient_details=EXCLUDED.active_ingredient_details,barcode=EXCLUDED.barcode,product_category=EXCLUDED.product_category,product_type=EXCLUDED.product_type,concentration=EXCLUDED.concentration,route_of_administration=EXCLUDED.route_of_administration,therapeutic_category=EXCLUDED.therapeutic_category,product_weightage=EXCLUDED.product_weightage,product_weightage_unit=EXCLUDED.product_weightage_unit,packaging_type=EXCLUDED.packaging_type,pack_quantity=EXCLUDED.pack_quantity,pack_quantity_unit=EXCLUDED.pack_quantity_unit,manufacturer_id=EXCLUDED.manufacturer_id,product_image_url=EXCLUDED.product_image_url,description=EXCLUDED.description,updated_at=CURRENT_TIMESTAMP RETURNING id",Long.class,m.get("medicine_name"),m.get("brand_name"),m.get("manufacturer"),m.get("dosage_form"),m.get("strength"),m.get("pack_size"),m.get("medicine_name"),m.get("generic_name"),m.get("brand_name"),m.get("manufacturer"),m.get("dosage_form"),m.get("strength"),m.get("pack_size"),m.get("active_ingredient_details"),m.get("barcode"),m.get("product_category"),m.get("product_type"),m.get("concentration"),m.get("route_of_administration"),m.get("therapeutic_category"),m.get("product_weightage"),m.get("product_weightage_unit"),m.get("packaging_type"),m.get("pack_quantity"),m.get("pack_quantity_unit"),null,m.get("product_image_url"),m.get("description"));
        db.update("UPDATE pharmacy_medicines SET catalogue_id=? WHERE id=?",catalogueId,medicineId);
    }

    // Brand/manufacturer/composition define a family. Strength, dosage form and pack remain variant attributes.
    private void syncMedicineFamily(long medicineId) {
        Map<String,Object> m=db.queryForMap("SELECT medicine_name,brand_name,manufacturer,generic_name,active_ingredient_details,dosage_form,strength FROM pharmacy_medicines WHERE id=?",medicineId);
        String familyName=defaultValue(m,"brand_name",String.valueOf(m.get("medicine_name")));
        String brand=value(m,"brand_name"), manufacturer=value(m,"manufacturer"), generic=value(m,"generic_name");
        String fallbackComposition=(generic==null||generic.isBlank())?String.valueOf(m.get("medicine_name")):generic;
        String composition=db.queryForObject(
            "SELECT COALESCE(string_agg(lower(regexp_replace(trim(i.ingredient_name),'\\s+',' ','g')),'+' ORDER BY lower(regexp_replace(trim(i.ingredient_name),'\\s+',' ','g'))),?) "+
            "FROM pharmacy_medicines p LEFT JOIN medicine_catalogue_ingredients i ON i.catalogue_id=p.catalogue_id AND i.ingredient_role='ACTIVE' WHERE p.id=?",
            String.class,fallbackComposition,medicineId);
        Long familyId=insert("INSERT INTO medicine_families(family_key,brand_name,manufacturer,generic_name,active_ingredient_signature,family_name) "+
            "VALUES(md5(lower(concat_ws('|',coalesce(nullif(trim(?),''),trim(?)),coalesce(trim(?),''),coalesce(trim(?),''),coalesce(trim(?),'')))),?,?,?,?,?) "+
            "ON CONFLICT(family_key) DO UPDATE SET family_name=EXCLUDED.family_name,active_ingredient_signature=EXCLUDED.active_ingredient_signature,updated_at=CURRENT_TIMESTAMP RETURNING id",
            brand,m.get("medicine_name"),manufacturer,generic,composition,brand,manufacturer,generic,composition,familyName);
        String form=value(m,"dosage_form");
        Long formId=null;
        if(form!=null&&!form.isBlank()) formId=insert("INSERT INTO medicine_dosage_forms(form_code,form_name,normalized_name) VALUES('FORM-'||md5(lower(regexp_replace(trim(?),'\\s+',' ','g'))),?,lower(regexp_replace(trim(?),'\\s+',' ','g'))) ON CONFLICT(normalized_name) DO UPDATE SET form_name=EXCLUDED.form_name,active=TRUE,updated_at=CURRENT_TIMESTAMP RETURNING id",form,form,form);
        String strength=value(m,"strength");
        Long strengthId=null;
        if(strength!=null&&!strength.isBlank()) strengthId=insert("INSERT INTO medicine_strengths(strength_code,display_name,normalized_name) VALUES('STR-'||md5(lower(regexp_replace(trim(?),'\\s+',' ','g'))),?,lower(regexp_replace(trim(?),'\\s+',' ','g'))) ON CONFLICT(normalized_name) DO UPDATE SET display_name=EXCLUDED.display_name,active=TRUE,updated_at=CURRENT_TIMESTAMP RETURNING id",strength,strength,strength);
        db.update("UPDATE pharmacy_medicines SET medicine_family_id=?,dosage_form_id=?,strength_id=? WHERE id=?",familyId,formId,strengthId,medicineId);
    }

    private static String canonicalIdentifierScheme(String raw) {
        String scheme=raw==null?"LOCAL":raw.trim().toUpperCase(java.util.Locale.ROOT);
        return switch(scheme) { case "EAN" -> "GTIN-13"; case "UPC" -> "GTIN-12"; default -> scheme; };
    }
    private static void validateProductIdentifier(String scheme,String value) {
        Integer length=switch(scheme) { case "GTIN-8" -> 8; case "GTIN-12" -> 12; case "GTIN-13" -> 13; case "GTIN-14" -> 14; default -> null; };
        if(length!=null) {
            if(!value.matches("[0-9]{"+length+"}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+scheme+": enter exactly "+length+" digits.");
            int sum=0; boolean triple=true;
            for(int i=value.length()-2;i>=0;i--) { int digit=value.charAt(i)-'0'; sum+=digit*(triple?3:1); triple=!triple; }
            int expected=(10-(sum%10))%10;
            if(expected!=(value.charAt(value.length()-1)-'0')) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+scheme+": the GS1 check digit does not match.");
        } else if("UPIC".equals(scheme) && (value.isBlank()||value.length()>100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"UPIC must contain 1 to 100 characters.");
        } else if(!List.of("UPIC","LOCAL","OTHER").contains(scheme)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported product identifier type: "+scheme);
        }
    }

    @SuppressWarnings("unchecked") private void saveStructuredProductDetails(long medicineId,Map<String,Object> r) {
        Long catalogueId=db.queryForObject("SELECT catalogue_id FROM pharmacy_medicines WHERE id=?",Long.class,medicineId);
        if (r.get("ingredients") instanceof List<?> ingredients) {
            db.update("DELETE FROM medicine_catalogue_ingredients WHERE catalogue_id=? AND source_system='LOCAL'",catalogueId);
            int order=0;
            for(Object item:ingredients) if(item instanceof Map<?,?> raw) {
                Map<String,Object> v=(Map<String,Object>)raw; String ingredient=value(v,"ingredientName");
                if(ingredient==null||ingredient.isBlank()) continue;
                db.update("INSERT INTO medicine_catalogue_ingredients(catalogue_id,ingredient_name,strength_value,strength_unit_code,strength_text,ingredient_role,sort_order,source_system) VALUES(?,?,?,?,?,?,?,'LOCAL')",catalogueId,ingredient.trim(),nullableDecimal(v.get("strengthValue")),value(v,"strengthUnit"),value(v,"strengthText"),defaultValue(v,"ingredientRole","ACTIVE"),order++);
            }
        }
        if (r.get("identifiers") instanceof List<?> identifiers) {
            db.update("DELETE FROM medicine_catalogue_identifiers WHERE catalogue_id=? AND source_system='LOCAL'",catalogueId);
            for(Object item:identifiers) if(item instanceof Map<?,?> raw) {
                Map<String,Object> v=(Map<String,Object>)raw; String code=value(v,"value");
                if(code==null||code.isBlank()) continue;
                String scheme=canonicalIdentifierScheme(defaultValue(v,"scheme","LOCAL"));
                validateProductIdentifier(scheme,code.trim());
                db.update("INSERT INTO medicine_catalogue_identifiers(catalogue_id,identifier_scheme,identifier_value,packaging_level,is_primary,verified,source_system) VALUES(?,?,?,?,?,?,'LOCAL') ON CONFLICT(identifier_scheme,identifier_value,packaging_level) DO NOTHING",catalogueId,scheme,code.trim(),defaultValue(v,"packagingLevel","EACH"),Boolean.TRUE.equals(v.get("primary")),Boolean.FALSE.equals(v.get("verified"))?false:true);
                if(!exists("SELECT COUNT(*) FROM medicine_catalogue_identifiers WHERE catalogue_id=? AND identifier_scheme=? AND identifier_value=? AND packaging_level=?",catalogueId,scheme,code.trim(),defaultValue(v,"packagingLevel","EACH"))) throw new ResponseStatusException(HttpStatus.CONFLICT,"This barcode is already assigned to another product. Verify the pack barcode before saving.");
            }
        }
        if (r.get("packages") instanceof List<?> packages) {
            for(Object item:packages) if(item instanceof Map<?,?> raw) {
                Map<String,Object> v=(Map<String,Object>)raw; String code=value(v,"packageCode"), label=value(v,"packageName");
                if(code==null||label==null||nullableDecimal(v.get("containedQuantity"))==null||value(v,"containedUnitCode")==null) continue;
                db.update("INSERT INTO medicine_catalogue_packages(catalogue_id,package_code,package_name,contained_quantity,contained_unit_code,is_base_package,source_system) VALUES(?,?,?,?,?,?,'LOCAL') ON CONFLICT(catalogue_id,package_code) DO UPDATE SET package_name=EXCLUDED.package_name,contained_quantity=EXCLUDED.contained_quantity,contained_unit_code=EXCLUDED.contained_unit_code,is_base_package=EXCLUDED.is_base_package,source_system='LOCAL'",catalogueId,code,label,nullableDecimal(v.get("containedQuantity")),medicineUnitCode(value(v,"containedUnitCode")),Boolean.TRUE.equals(v.get("basePackage")));
            }
        }
    }
    @SuppressWarnings("unchecked") private void saveProductImages(long medicineId,Map<String,Object> r) {
        for(String side:List.of("FRONT","BACK")) {
            String prefix=side.equals("FRONT")?"front":"back";
            if(Boolean.TRUE.equals(r.get("remove"+side.substring(0,1)+side.substring(1).toLowerCase()+"Image"))) { db.update("DELETE FROM medicine_product_images WHERE medicine_id=? AND image_type=?",medicineId,side); continue; }
            Object raw=r.get(prefix+"ImageDataUrl"); if(!(raw instanceof String dataUrl)||dataUrl.isBlank()) continue;
            int comma=dataUrl.indexOf(','); if(comma<0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+prefix+" product image");
            String metadata=dataUrl.substring(0,comma), encoded=dataUrl.substring(comma+1); String contentType=metadata.substring(5,metadata.indexOf(';'));
            if(!List.of("image/jpeg","image/png","image/webp").contains(contentType)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Product images must be JPG, PNG or WEBP");
            byte[] bytes; try { bytes=Base64.getDecoder().decode(encoded); } catch(IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+prefix+" product image data"); }
            if(bytes.length==0||bytes.length>2097152) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Each product image must be 2 MB or smaller");
            String fileName=value(r,prefix+"ImageName"); if(fileName==null||fileName.isBlank()) fileName=prefix.toLowerCase()+"-product-image";
            String hash; try { hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); } catch(NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
            db.update("INSERT INTO medicine_product_images(medicine_id,image_type,file_name,content_type,image_bytes,byte_size,sha256_hex) VALUES(?,?,?,?,?,?,?) ON CONFLICT(medicine_id,image_type) DO UPDATE SET file_name=EXCLUDED.file_name,content_type=EXCLUDED.content_type,image_bytes=EXCLUDED.image_bytes,byte_size=EXCLUDED.byte_size,sha256_hex=EXCLUDED.sha256_hex,uploaded_at=CURRENT_TIMESTAMP",medicineId,side,fileName,contentType,bytes,bytes.length,hash);
        }
    }
    @GetMapping("/medicines/{id}/ingredients") public List<Map<String,Object>> medicineIngredients(@PathVariable long id) {
        Long catalogueId=db.queryForObject("SELECT catalogue_id FROM pharmacy_medicines WHERE id=?",Long.class,id);
        return db.queryForList("SELECT ingredient_name,strength_value,strength_unit_code,strength_text,ingredient_role FROM medicine_catalogue_ingredients WHERE catalogue_id=? ORDER BY sort_order,id",catalogueId);
    }
    @GetMapping("/medicines/{id}/identifiers") public List<Map<String,Object>> medicineIdentifiers(@PathVariable long id) {
        Long catalogueId=db.queryForObject("SELECT catalogue_id FROM pharmacy_medicines WHERE id=?",Long.class,id);
        return db.queryForList("SELECT identifier_scheme,identifier_value,packaging_level,is_primary,verified FROM medicine_catalogue_identifiers WHERE catalogue_id=? ORDER BY is_primary DESC,id",catalogueId);
    }
    @GetMapping("/medicines/{id}/images/{imageType}") public ResponseEntity<byte[]> medicineImage(@PathVariable long id,@PathVariable String imageType) {
        String type=imageType.toUpperCase(); if(!List.of("FRONT","BACK").contains(type)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Image not found");
        List<Map<String,Object>> found=db.queryForList("SELECT content_type,image_bytes FROM medicine_product_images WHERE medicine_id=? AND image_type=?",id,type);
        if(found.isEmpty()) return ResponseEntity.notFound().build();
        Map<String,Object> image=found.get(0); MediaType media=MediaType.parseMediaType(String.valueOf(image.get("content_type")));
        return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL,"no-store").contentType(media).body((byte[])image.get("image_bytes"));
    }
    // PR371: additive local product image gallery. Legacy FRONT/BACK image rows remain untouched.
    @GetMapping("/medicines/{id}/gallery") public List<Map<String,Object>> medicineGallery(@PathVariable long id) {
        return db.queryForList("SELECT id,file_name,content_type,byte_size,view_label,is_primary,uploaded_at FROM medicine_product_image_gallery WHERE medicine_id=? ORDER BY is_primary DESC,sort_order,id",id);
    }
    @PostMapping("/medicines/{id}/gallery") @Transactional public Map<String,Object> addMedicineGalleryImage(@PathVariable long id,@RequestBody Map<String,Object> r) {
        if(!exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found");
        String dataUrl=required(r,"dataUrl"); int comma=dataUrl.indexOf(',');
        if(comma<0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid product image data");
        String metadata=dataUrl.substring(0,comma),encoded=dataUrl.substring(comma+1); String contentType=metadata.substring(5,metadata.indexOf(';'));
        if(!List.of("image/jpeg","image/png","image/webp").contains(contentType)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Product images must be JPG, PNG or WEBP");
        byte[] bytes; try { bytes=Base64.getDecoder().decode(encoded); } catch(IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid product image data"); }
        if(bytes.length==0||bytes.length>2097152) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Each product image must be 2 MB or smaller");
        String fileName=defaultValue(r,"fileName","product-image"); String view=defaultValue(r,"viewLabel","Other");
        String hash; try { hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); } catch(NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
        boolean primary=Boolean.TRUE.equals(r.get("primary"));
        if(primary) db.update("UPDATE medicine_product_image_gallery SET is_primary=FALSE WHERE medicine_id=?",id);
        Long imageId=db.queryForObject("INSERT INTO medicine_product_image_gallery(medicine_id,file_name,content_type,image_bytes,byte_size,sha256_hex,view_label,is_primary,sort_order) VALUES(?,?,?,?,?,?,?,?,COALESCE((SELECT MAX(sort_order)+1 FROM medicine_product_image_gallery WHERE medicine_id=?),0)) RETURNING id",Long.class,id,fileName,contentType,bytes,bytes.length,hash,view,primary,id);
        if(!primary && !exists("SELECT COUNT(*) FROM medicine_product_image_gallery WHERE medicine_id=? AND is_primary=TRUE",id)) db.update("UPDATE medicine_product_image_gallery SET is_primary=TRUE WHERE id=?",imageId);
        return db.queryForMap("SELECT id,file_name,content_type,byte_size,view_label,is_primary,uploaded_at FROM medicine_product_image_gallery WHERE id=?",imageId);
    }
    @PutMapping("/medicines/{id}/gallery/{imageId}/primary") @Transactional public ResponseEntity<Void> setPrimaryMedicineGalleryImage(@PathVariable long id,@PathVariable long imageId) {
        if(!exists("SELECT COUNT(*) FROM medicine_product_image_gallery WHERE id=? AND medicine_id=?",imageId,id)) return ResponseEntity.notFound().build();
        db.update("UPDATE medicine_product_image_gallery SET is_primary=(id=?) WHERE medicine_id=?",imageId,id);
        return ResponseEntity.noContent().build();
    }
    @DeleteMapping("/medicines/{id}/gallery/{imageId}") @Transactional public ResponseEntity<Void> deleteMedicineGalleryImage(@PathVariable long id,@PathVariable long imageId) {
        int deleted=db.update("DELETE FROM medicine_product_image_gallery WHERE id=? AND medicine_id=?",imageId,id);
        if(deleted==0) return ResponseEntity.notFound().build();
        if(!exists("SELECT COUNT(*) FROM medicine_product_image_gallery WHERE medicine_id=? AND is_primary=TRUE",id)) db.update("UPDATE medicine_product_image_gallery SET is_primary=TRUE WHERE id=(SELECT id FROM medicine_product_image_gallery WHERE medicine_id=? ORDER BY sort_order,id LIMIT 1)",id);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/medicines/{id}/gallery/{imageId}") public ResponseEntity<byte[]> medicineGalleryImage(@PathVariable long id,@PathVariable long imageId) {
        List<Map<String,Object>> found=db.queryForList("SELECT content_type,image_bytes FROM medicine_product_image_gallery WHERE medicine_id=? AND id=?",id,imageId);
        if(found.isEmpty()) return ResponseEntity.notFound().build(); Map<String,Object> image=found.get(0);
        return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL,"no-store").contentType(MediaType.parseMediaType(String.valueOf(image.get("content_type")))).body((byte[])image.get("image_bytes"));
    }
    private void ensureProductIdentityUnique(String name,String brand,String manufacturer,String form,String strength,String pack,Long excludeId) {
        Integer matches=db.queryForObject("SELECT COUNT(*) FROM pharmacy_medicines WHERE LOWER(medicine_name)=LOWER(?) AND LOWER(COALESCE(brand_name,''))=LOWER(COALESCE(?,'')) AND LOWER(COALESCE(manufacturer,''))=LOWER(COALESCE(?,'')) AND LOWER(COALESCE(dosage_form,''))=LOWER(COALESCE(?,'')) AND LOWER(COALESCE(strength,''))=LOWER(COALESCE(?,'')) AND LOWER(COALESCE(pack_size,''))=LOWER(COALESCE(?,'')) AND (CAST(? AS BIGINT) IS NULL OR id<>CAST(? AS BIGINT))",Integer.class,name,brand,manufacturer,form,strength,pack,excludeId,excludeId);
        if(matches!=null && matches>0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Possible duplicate product: the same product name, brand, manufacturer, form, strength and pack size already exist. Open the existing product and add its batch through inventory instead of creating another product.");
    }
    private String medicineUnitCode(String value) {
        if(value==null) return "piece";
        return switch(value.trim().toLowerCase()) {
            case "tablet" -> "tablet"; case "capsule" -> "capsule"; case "strip" -> "strip"; case "box" -> "box";
            case "bottle" -> "bottle"; case "vial" -> "vial"; case "ampoule" -> "ampoule"; case "tube" -> "tube";
            case "sachet" -> "sachet"; case "piece" -> "piece"; case "pack" -> "pack"; case "pair" -> "pair";
            case "set" -> "set"; case "ml", "millilitre", "milliliter" -> "mL"; case "g", "gram" -> "g";
            case "kg", "kilogram" -> "kg"; case "litre", "liter", "l" -> "L"; case "mg" -> "mg"; case "mcg" -> "mcg";
            default -> "unit";
        };
    }
    private BigDecimal positivePackFactor(Map<String,Object> r) {
        BigDecimal factor=decimal(r.get("unitsPerPurchasePack"));
        return factor==null || factor.signum()<=0 ? BigDecimal.ONE : factor;
    }
    private Boolean nullableBoolean(Object value) {
        if (value==null || value.toString().isBlank()) return null;
        return Boolean.valueOf(value.toString());
    }

    @GetMapping("/suppliers") public List<Map<String,Object>> suppliers(@RequestParam(required=false) String q) {
        String term=q==null?"":q.trim();
        return db.queryForList("""
            SELECT s.* FROM pharmacy_suppliers s
            JOIN pharmacy_supplier_branches sb ON sb.business_id=s.business_id AND sb.supplier_id=s.id
              AND sb.branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND sb.active=TRUE
            WHERE s.business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
              AND s.active=TRUE AND s.supplier_status='ACTIVE'
              AND (?='' OR s.supplier_name ILIKE '%'||?||'%' OR s.supplier_code ILIKE '%'||?||'%' OR s.gstin ILIKE '%'||?||'%')
            ORDER BY s.supplier_name LIMIT 200
            """,term,term,term,term);
    }
    @GetMapping("/suppliers/{id}") public Map<String,Object> supplierById(@PathVariable long id) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_suppliers WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Supplier not found");
        return db.queryForMap("SELECT * FROM pharmacy_suppliers WHERE id=?",id);
    }
    @PostMapping("/suppliers") @Transactional public Map<String,Object> createSupplier(@RequestBody Map<String,Object> r) {
        String supplierName=required(r,"supplierName").trim();
        String gstin=value(r,"gstin");
        if(gstin!=null&&!gstin.isBlank()&&!gstin.matches("(?i)^[0-9A-Z]{15}$")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN must contain exactly 15 alphanumeric characters.");
        long id=insert("INSERT INTO pharmacy_suppliers(supplier_code,supplier_name,contact_person,phone,email,alternate_number,gstin,drug_license_number,state_name,bank_name,account_holder_name,account_number,ifsc_code,upi_id,address_line1,city,state,postal_code,country,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",
            "PENDING-"+UUID.randomUUID().toString(),supplierName,value(r,"contactPerson"),value(r,"phone"),value(r,"email"),value(r,"alternateNumber"),gstin,value(r,"drugLicenseNumber"),value(r,"stateName"),value(r,"bankName"),value(r,"accountHolderName"),value(r,"accountNumber"),value(r,"ifscCode"),value(r,"upiId"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),value(r,"notes"));
        String generatedCode="SUP-"+String.format(Locale.ROOT,"%06d",id);
        db.update("UPDATE pharmacy_suppliers SET supplier_code=? WHERE id=?",generatedCode,id);
        return db.queryForMap("SELECT * FROM pharmacy_suppliers WHERE id=?",id);
    }
    @PutMapping("/suppliers/{id}") @Transactional public Map<String,Object> updateSupplier(@PathVariable long id,@RequestBody Map<String,Object> r) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_suppliers WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Supplier not found");
        String supplierName=required(r,"supplierName").trim();
        String gstin=value(r,"gstin");
        if(gstin!=null&&!gstin.isBlank()&&!gstin.matches("(?i)^[0-9A-Z]{15}$")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN must contain exactly 15 alphanumeric characters.");
        db.update("UPDATE pharmacy_suppliers SET supplier_name=?,contact_person=?,phone=?,email=?,alternate_number=?,gstin=?,drug_license_number=?,state_name=?,bank_name=?,account_holder_name=?,account_number=?,ifsc_code=?,upi_id=?,address_line1=?,city=?,state=?,postal_code=?,country=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            supplierName,value(r,"contactPerson"),value(r,"phone"),value(r,"email"),value(r,"alternateNumber"),gstin,value(r,"drugLicenseNumber"),value(r,"stateName"),value(r,"bankName"),value(r,"accountHolderName"),value(r,"accountNumber"),value(r,"ifscCode"),value(r,"upiId"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),defaultValue(r,"country","India"),id);
        return db.queryForMap("SELECT * FROM pharmacy_suppliers WHERE id=?",id);
    }
    @GetMapping("/customers/{id}") public Map<String,Object> customerById(@PathVariable long id) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_customers WHERE id=?", id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Customer not found");
        return db.queryForMap("SELECT * FROM pharmacy_customers WHERE id=?", id);
    }
    @PutMapping("/customers/{id}/status") @Transactional public Map<String,Object> customerStatus(@PathVariable long id,@RequestBody Map<String,Object> r) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_customers WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Customer not found");
        db.update("UPDATE pharmacy_customers SET active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",!Boolean.FALSE.equals(r.get("active")),id);
        return db.queryForMap("SELECT * FROM pharmacy_customers WHERE id=?",id);
    }

    @PutMapping("/customers/{id}") @Transactional public Map<String,Object> updateCustomer(@PathVariable long id,@RequestBody Map<String,Object> r) {
        if (!exists("SELECT COUNT(*) FROM pharmacy_customers WHERE id=?",id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Customer not found");
        String customerType=defaultValue(r,"customerType","Individual");
        if (!customerType.equals("Individual") && !customerType.equals("Business")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Customer type must be Individual or Business");
        boolean business=customerType.equals("Business");
        String first=business?null:required(r,"firstName"), last=business?null:required(r,"lastName");
        if (business) required(r,"businessName");
        String customerPhone=business?value(r,"phone"):required(r,"phone");
        if (customerPhone!=null && !customerPhone.isBlank() && !customerPhone.matches("[6-9][0-9]{9}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mobile Number must be a valid 10-digit Indian mobile number");
        String gstin=value(r,"gstin"), pan=value(r,"pan");
        if (gstin!=null && !gstin.isBlank() && !gstin.toUpperCase().matches("[0-9A-Z]{15}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN must contain 15 alphanumeric characters");
        if (pan!=null && !pan.isBlank() && !pan.toUpperCase().matches("[A-Z]{5}[0-9]{4}[A-Z]")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"PAN must follow the format ABCDE1234F");
        java.sql.Date birthDate=business?null:dateValue(r,"dateOfBirth"); Integer enteredAge=null;
        if (!business) {
            if (birthDate!=null) { LocalDate birth=birthDate.toLocalDate(); if(birth.isAfter(LocalDate.now())||birth.isBefore(LocalDate.of(1900,1,1))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date of birth is invalid"); enteredAge=Period.between(birth,LocalDate.now()).getYears(); }
            else { try { enteredAge=Integer.parseInt(String.valueOf(r.get("age"))); } catch(Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid age, or provide date of birth so age can be calculated"); } }
            if(enteredAge<0||enteredAge>130) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Age must be between 0 and 130 years");
        }
        String customerName=business?required(r,"businessName").trim():String.join(" ",java.util.stream.Stream.of(value(r,"salutation"),first,value(r,"middleName"),last).filter(v->v!=null&&!v.isBlank()).toList());
        String normalizedName=customerName.trim().replaceAll("\\s+"," ").replaceFirst("(?i)^(mr\\.?|mrs\\.?|ms\\.?|miss|dr\\.?|prof\\.?|master|smt\\.?)\\s*","");
        String duplicateSql="SELECT COUNT(*) FROM pharmacy_customers WHERE active=TRUE AND id<>? AND phone=? AND LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(COALESCE(customer_name,''),'^(mr\\.?|mrs\\.?|ms\\.?|miss|dr\\.?|prof\\.?|master|smt\\.?)[[:space:]]*','','i'),'\\s+',' ','g')))=LOWER(TRIM(?))";
        if(customerPhone!=null&&!customerPhone.isBlank()) {
            if(value(r,"email")!=null&&!value(r,"email").isBlank()) duplicateSql+=" AND LOWER(TRIM(COALESCE(email,'')))=LOWER(TRIM(?))";
            Object[] args=value(r,"email")!=null&&!value(r,"email").isBlank()?new Object[]{id,customerPhone,normalizedName,value(r,"email")}:new Object[]{id,customerPhone,normalizedName};
            if(exists(duplicateSql,args)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Duplicate Customer: Full Name, Mobile Number"+(value(r,"email")!=null&&!value(r,"email").isBlank()?" and Email":"")+" already match another active customer. Change the matching field values and try again.");
        }
        String category=defaultValue(r,"categoryCode","RETAIL"); Map<String,Object> policy=db.queryForMap("SELECT min_discount_pct,max_discount_pct FROM pharmacy_customer_categories WHERE category_code=? AND active=TRUE AND (business_id IS NULL OR business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) ORDER BY (business_id IS NOT NULL) DESC LIMIT 1",category);
        BigDecimal discount=decimal(r.get("discountPct")),min=(BigDecimal)policy.get("min_discount_pct"),max=(BigDecimal)policy.get("max_discount_pct");
        if(discount.compareTo(min)<0||discount.compareTo(max)>0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Discount is outside the configured range for this customer category");
        db.update("UPDATE pharmacy_customers SET customer_name=?,phone=?,email=?,date_of_birth=?,gender=?,age=?,blood_group=?,address_line1=?,city=?,state=?,postal_code=?,middle_name=?,salutation=?,alternate_phone=?,country=?,category_code=?,discount_pct=?,gstin=?,pan=?,business_name=?,customer_type=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
            customerName,customerPhone,value(r,"email"),birthDate,business?null:value(r,"gender"),enteredAge,business?"Unknown":defaultValue(r,"bloodGroup","Unknown"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),business?null:value(r,"middleName"),business?null:value(r,"salutation"),value(r,"alternatePhone"),defaultValue(r,"country","India"),category,discount,business?value(r,"gstin"):null,business?null:(pan==null?null:pan.toUpperCase()),business?value(r,"businessName"):null,customerType,id);
        return db.queryForMap("SELECT * FROM pharmacy_customers WHERE id=?",id);
    }

    @GetMapping("/customer-categories") public List<Map<String,Object>> customerCategories() { return db.queryForList("SELECT DISTINCT ON(category_code) category_code,category_name,min_discount_pct,max_discount_pct,default_discount_pct FROM pharmacy_customer_categories WHERE active=TRUE AND (business_id IS NULL OR business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) ORDER BY category_code,(business_id IS NOT NULL) DESC,id"); }
    @GetMapping("/customers") public List<Map<String,Object>> customers(@RequestParam(required=false) String q,@RequestParam(defaultValue="false") boolean includeInactive) {
        String term=q==null?"":q.trim(); return db.queryForList("SELECT * FROM pharmacy_customers WHERE (?=TRUE OR active=TRUE) AND (?='' OR customer_name ILIKE '%'||?||'%' OR COALESCE(phone,'') ILIKE '%'||?||'%') ORDER BY customer_name LIMIT 300",includeInactive,term,term,term);
    }
    @PostMapping("/customers") @Transactional public Map<String,Object> createCustomer(@RequestBody Map<String,Object> r) {
        String customerType=defaultValue(r,"customerType","Individual");
        if (!customerType.equals("Individual") && !customerType.equals("Business")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Customer type must be Individual or Business");
        boolean business=customerType.equals("Business");
        String first=business?null:required(r,"firstName"), last=business?null:required(r,"lastName");
        if (business) required(r,"businessName");

        String customerPhone=business?value(r,"phone"):required(r,"phone");
        if (customerPhone!=null && !customerPhone.isBlank() && !customerPhone.matches("[6-9][0-9]{9}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mobile number must be a valid 10-digit Indian mobile number");
        String gstin=value(r,"gstin"), pan=value(r,"pan");
        if (gstin!=null && !gstin.isBlank() && !gstin.toUpperCase().matches("[0-9A-Z]{15}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN must contain 15 alphanumeric characters");
        if (pan!=null && !pan.isBlank() && !pan.toUpperCase().matches("[A-Z]{5}[0-9]{4}[A-Z]")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"PAN must follow the format ABCDE1234F");
        java.sql.Date birthDate=business?null:dateValue(r,"dateOfBirth");
        Integer enteredAge=null;
        if (!business) {
            LocalDate today=LocalDate.now();
            if (birthDate!=null) {
                LocalDate birth=birthDate.toLocalDate();
                if (birth.isAfter(today) || birth.isBefore(LocalDate.of(1900,1,1))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date of birth is invalid");
            }
            try {
                if (birthDate!=null) {
                    LocalDate birth=birthDate.toLocalDate();
                    enteredAge=today.getYear()-birth.getYear();
                    if (today.getMonthValue()<birth.getMonthValue() || (today.getMonthValue()==birth.getMonthValue() && today.getDayOfMonth()<birth.getDayOfMonth())) enteredAge--;
                } else {
                    Object ageValue=r.get("age");
                    if (ageValue==null || String.valueOf(ageValue).isBlank()) throw new NumberFormatException("Age is required when DOB is not provided");
                    enteredAge=Integer.parseInt(String.valueOf(ageValue));
                }
            } catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid age, or provide date of birth so age can be calculated"); }
            if (enteredAge < 0 || enteredAge > 130) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Age must be between 0 and 130 years");
        }
        String customerName=business?required(r,"businessName").trim():String.join(" ", java.util.stream.Stream.of(value(r,"salutation"),first,value(r,"middleName"),last).filter(v->v!=null&&!v.isBlank()).toList());
        ensureNoClinicFlowStyleDuplicate("pharmacy_customers", "customer_name", "phone", customerName, customerPhone, value(r,"email"), "customer", business ? "Business Name" : "Full Name", "Mobile Number", "Email");
        String customerMonth=java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMM"));
        String customerCode;
        do {
            long customerSequence=db.queryForObject("SELECT nextval('pharmacy_customer_code_seq')",Long.class);
            customerCode="CUS-"+customerMonth+"-"+String.format(java.util.Locale.ROOT,"%06d",customerSequence);
        } while (exists("SELECT COUNT(*) FROM pharmacy_customers WHERE customer_code=?",customerCode));
        String category=defaultValue(r,"categoryCode","RETAIL");
        BigDecimal discount=decimal(r.get("discountPct"));
        Map<String,Object> policy=db.queryForMap("SELECT min_discount_pct,max_discount_pct FROM pharmacy_customer_categories WHERE category_code=? AND active=TRUE AND (business_id IS NULL OR business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) ORDER BY (business_id IS NOT NULL) DESC LIMIT 1",category);
        BigDecimal min=(BigDecimal)policy.get("min_discount_pct"), max=(BigDecimal)policy.get("max_discount_pct");
        if(discount.compareTo(min)<0 || discount.compareTo(max)>0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Discount is outside the configured range for this customer category");
        long id=insert("INSERT INTO pharmacy_customers(customer_code,customer_name,phone,email,date_of_birth,gender,age,blood_group,address_line1,city,state,postal_code,middle_name,salutation,alternate_phone,country,active,category_code,discount_pct,gstin,pan,business_name,customer_type) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",
            customerCode,customerName,customerPhone,value(r,"email"),birthDate,business?null:value(r,"gender"),enteredAge,business?"Unknown":defaultValue(r,"bloodGroup","Unknown"),value(r,"addressLine1"),value(r,"city"),value(r,"state"),value(r,"postalCode"),business?null:value(r,"middleName"),business?null:value(r,"salutation"),value(r,"alternatePhone"),defaultValue(r,"country","India"),!Boolean.FALSE.equals(r.get("active")),category,discount,business?value(r,"gstin"):null,business?null:(pan==null?null:pan.toUpperCase()),business?value(r,"businessName"):null,customerType);
        return db.queryForMap("SELECT * FROM pharmacy_customers WHERE id=?",id);
    }
    /** Mirrors the approved Pharmacy duplicate rule and names every field that participated in the match. */
    private void ensureNoClinicFlowStyleDuplicate(String table, String nameColumn, String mobileColumn, String name,
                                                   String mobile, String email, String recordType,
                                                   String nameLabel, String mobileLabel, String emailLabel) {
        if (mobile == null || mobile.isBlank()) return;
        String normalizedName = name == null ? "" : name.trim().replaceAll("\\s+", " ")
            .replaceFirst("(?i)^(mr\\.?|mrs\\.?|ms\\.?|miss|dr\\.?|prof\\.?|master|smt\\.?)\\s*", "");
        String normalizedMobile = mobile.trim();
        String normalizedEmail = email == null ? "" : email.trim();
        String nameExpression = "LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(COALESCE(" + nameColumn + ",''),'^(mr\\.?|mrs\\.?|ms\\.?|miss|dr\\.?|prof\\.?|master|smt\\.?)[[:space:]]*','','i'),'\\s+',' ','g')))";
        db.execute("SELECT pg_advisory_xact_lock(824731905214)");
        String sql;
        Object[] args;
        String matchedFields;
        if (!normalizedEmail.isBlank()) {
            sql = "SELECT COUNT(*) FROM " + table + " WHERE active=TRUE AND " + mobileColumn + "=? "
                + "AND " + nameExpression + "=LOWER(TRIM(?)) "
                + "AND LOWER(TRIM(COALESCE(email,'')))=LOWER(TRIM(?))";
            args = new Object[]{normalizedMobile, normalizedName, normalizedEmail};
            matchedFields = nameLabel + ", " + mobileLabel + " and " + emailLabel;
        } else {
            sql = "SELECT COUNT(*) FROM " + table + " WHERE active=TRUE AND " + mobileColumn + "=? "
                + "AND " + nameExpression + "=LOWER(TRIM(?))";
            args = new Object[]{normalizedMobile, normalizedName};
            matchedFields = nameLabel + " and " + mobileLabel;
        }
        if (exists(sql, args)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Duplicate " + recordType + ": " + matchedFields + " already match an active record. Change the matching field values and try again.");
        }
    }

    /** Pre-checks schema-enforced unique identifiers so users see the actual field, not a generic SQL conflict. */
    private void ensureUniqueField(String table, String column, String value, String fieldLabel, String recordType) {
        if (value == null || value.isBlank()) return;
        db.execute("SELECT pg_advisory_xact_lock(824731905214)");
        String sql = "SELECT COUNT(*) FROM " + table + " WHERE LOWER(TRIM(" + column + "))=LOWER(TRIM(?))";
        if (exists(sql, value.trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                fieldLabel + " already exists for another " + recordType + ". Enter a different " + fieldLabel + ".");
        }
    }

    private static String normalizeCustomerName(String name) {
        if (name==null) return "";
        return name.trim().replaceFirst("(?i)^(mr\\.?|mrs\\.?|ms\\.?|miss|dr\\.?|prof\\.?|master|smt\\.?)\\s*", "")
            .toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    // PR468 WP1: normalized dosage-form and strength reference masters.
    @GetMapping("/medicine-masters/dosage-forms")
    public List<Map<String,Object>> dosageFormMaster() {
        return db.queryForList("SELECT id,form_code,form_name FROM medicine_dosage_forms WHERE active=TRUE ORDER BY form_name");
    }
    @GetMapping("/medicine-masters/strengths")
    public List<Map<String,Object>> strengthMaster() {
        return db.queryForList("SELECT id,strength_code,display_name FROM medicine_strengths WHERE active=TRUE ORDER BY display_name");
    }
    @GetMapping("/medicine-masters/families")
    public List<Map<String,Object>> medicineFamilies(@RequestParam(required=false) String q) {
        String term=q==null?"":q.trim();
        return db.queryForList("SELECT id,family_name,brand_name,manufacturer,generic_name,active_ingredient_signature FROM medicine_families WHERE active=TRUE AND (?='' OR family_name ILIKE '%'||?||'%' OR COALESCE(brand_name,'') ILIKE '%'||?||'%') ORDER BY family_name LIMIT 300",term,term,term);
    }

    private Long currentStaffActor(Principal principal) {
        if(principal==null || principal.getName()==null || principal.getName().isBlank()) return null;
        List<Map<String,Object>> rows=db.queryForList(
            "SELECT s.id FROM pharmacy_staff s JOIN app_users u ON u.id=s.login_user_id WHERE u.username=? AND u.active=TRUE AND s.active=TRUE",
            principal.getName());
        return rows.isEmpty()?null:((Number)rows.get(0).get("id")).longValue();
    }

    private long requireDispensingPharmacist(Principal principal) {
        if(principal==null || principal.getName()==null || principal.getName().isBlank())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"An authenticated dispensing pharmacist must approve this alternative.");
        List<Map<String,Object>> staff=db.queryForList(
            "SELECT s.id FROM pharmacy_staff s JOIN app_users u ON u.id=s.login_user_id WHERE u.username=? AND u.active=TRUE AND s.active=TRUE AND s.is_dispensing_pharmacist=TRUE",
            principal.getName());
        if(staff.isEmpty()) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only an authenticated dispensing pharmacist can approve medicine alternatives.");
        return ((Number)staff.get(0).get("id")).longValue();
    }

    private String activeCompositionSignature(long medicineId) {
        List<Map<String,Object>> rows=db.queryForList(
            "SELECT lower(regexp_replace(trim(i.ingredient_name),'\\s+',' ','g')) AS ingredient_name, " +
            "COALESCE(i.strength_value::text,'') AS strength_value, lower(COALESCE(i.strength_unit_code,'')) AS strength_unit " +
            "FROM pharmacy_medicines m JOIN medicine_catalogue_ingredients i ON i.catalogue_id=m.catalogue_id " +
            "WHERE m.id=? AND i.ingredient_role='ACTIVE' ORDER BY 1,2,3",medicineId);
        if(rows.isEmpty()) return null;
        return rows.stream().map(r->r.get("ingredient_name")+"|"+r.get("strength_value")+"|"+r.get("strength_unit"))
            .collect(java.util.stream.Collectors.joining(";"));
    }

    @GetMapping("/medicines/{id}/substitutes") @Transactional(readOnly=true)
    public List<Map<String,Object>> medicineSubstitutes(@PathVariable long id) {
        if(!exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=?",id))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Medicine not found");
        return db.queryForList(
            "SELECT l.id AS link_id,l.substitute_type,l.approval_status,l.reason,l.active,l.created_at,l.approved_at,"+
            "m.id AS medicine_id,m.medicine_name,m.brand_name,m.generic_name,m.strength,m.dosage_form,m.sku,m.active AS medicine_active,"+
            "COALESCE((SELECT SUM(GREATEST(b.quantity_on_hand-COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id AND sb.status IN ('BLOCKED','PARTIALLY_RELEASED','PARTIALLY_DISPOSED')),0),0)) FROM pharmacy_stock_batches b WHERE b.medicine_id=m.id AND b.expiry_date>CURRENT_DATE),0) AS branch_available_quantity "+
            "FROM medicine_substitute_links l JOIN pharmacy_medicines m ON m.id=l.substitute_medicine_id "+
            "WHERE l.medicine_id=? ORDER BY l.substitute_type,m.medicine_name",id);
    }

    @PostMapping("/medicines/{id}/substitutes") @Transactional
    public Map<String,Object> createMedicineSubstitute(@PathVariable long id,@RequestBody Map<String,Object> r,Principal principal) {
        long target;
        try { target=Long.parseLong(required(r,"substituteMedicineId")); }
        catch(NumberFormatException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"substituteMedicineId must be a valid medicine ID"); }
        if(id==target) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A medicine cannot be linked as its own substitute.");
        if(!exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=? AND active=TRUE",id) ||
           !exists("SELECT COUNT(*) FROM pharmacy_medicines WHERE id=? AND active=TRUE",target))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Both source and substitute medicines must exist and be active.");
        String type=defaultValue(r,"substituteType","SAME_COMPOSITION").trim().toUpperCase(java.util.Locale.ROOT);
        if(!List.of("SAME_COMPOSITION","THERAPEUTIC_ALTERNATIVE").contains(type))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported substitute type.");
        if(type.equals("THERAPEUTIC_ALTERNATIVE") && (value(r,"reason")==null || value(r,"reason").isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A clinical reason is required for a therapeutic alternative.");
        if(type.equals("SAME_COMPOSITION")) {
            String sourceSignature=activeCompositionSignature(id), targetSignature=activeCompositionSignature(target);
            if(sourceSignature==null || targetSignature==null || !sourceSignature.equals(targetSignature))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Same-composition mapping requires matching structured active ingredients and strengths. Use Therapeutic Alternative for a different composition.");
            Map<String,Object> a=db.queryForMap("SELECT lower(COALESCE(dosage_form,'')) AS form,lower(COALESCE(route_of_administration,'')) AS route FROM pharmacy_medicines WHERE id=?",id);
            Map<String,Object> b=db.queryForMap("SELECT lower(COALESCE(dosage_form,'')) AS form,lower(COALESCE(route_of_administration,'')) AS route FROM pharmacy_medicines WHERE id=?",target);
            if(!java.util.Objects.equals(a.get("form"),b.get("form")) || !java.util.Objects.equals(a.get("route"),b.get("route")))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Same-composition mapping also requires the same dosage form and route.");
        }
        if(exists("SELECT COUNT(*) FROM medicine_substitute_links WHERE medicine_id=? AND substitute_medicine_id=?",id,target))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"This substitute relationship already exists.");
        Long actorStaffId=currentStaffActor(principal);
        long linkId=insert("INSERT INTO medicine_substitute_links(medicine_id,substitute_medicine_id,substitute_type,approval_status,reason,created_by_staff_id) VALUES(?,?,?,'PENDING',?,?) RETURNING id",
            id,target,type,value(r,"reason"),actorStaffId);
        db.update("INSERT INTO pharmacy_audit_log(entity_type,entity_id,action,details) VALUES('MEDICINE_SUBSTITUTE_LINK',?,'CREATED',?::jsonb)",
            linkId,"{\"medicineId\":"+id+",\"substituteMedicineId\":"+target+",\"substituteType\":\""+type+"\"}");
        return db.queryForMap("SELECT id AS link_id,medicine_id,substitute_medicine_id,substitute_type,approval_status,reason,active,created_at FROM medicine_substitute_links WHERE id=?",linkId);
    }

    @PutMapping("/medicines/{id}/substitutes/{linkId}/approval") @Transactional
    public Map<String,Object> approveMedicineSubstitute(@PathVariable long id,@PathVariable long linkId,
            @RequestBody Map<String,Object> r,Principal principal) {
        long pharmacistId=requireDispensingPharmacist(principal);
        String decision=defaultValue(r,"decision","APPROVE").trim().toUpperCase(java.util.Locale.ROOT);
        if(!List.of("APPROVE","REJECT").contains(decision))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Decision must be APPROVE or REJECT.");
        int changed=db.update("UPDATE medicine_substitute_links SET approval_status=?,approved_by_staff_id=?,approved_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND medicine_id=? AND approval_status='PENDING' AND active=TRUE",
            decision.equals("APPROVE")?"APPROVED":"REJECTED",pharmacistId,linkId,id);
        if(changed==0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Only a pending substitute link for this medicine can be approved or rejected.");
        db.update("INSERT INTO pharmacy_audit_log(entity_type,entity_id,action,details) VALUES('MEDICINE_SUBSTITUTE_LINK',?,?,?::jsonb)",
            linkId,decision.equals("APPROVE")?"PHARMACIST_APPROVED":"PHARMACIST_REJECTED",
            "{\"sourceMedicineId\":"+id+",\"pharmacistStaffId\":"+pharmacistId+"}");
        return db.queryForMap("SELECT id AS link_id,medicine_id,substitute_medicine_id,substitute_type,approval_status,reason,active,approved_by_staff_id,approved_at FROM medicine_substitute_links WHERE id=?",linkId);
    }

    private long insert(String sql,Object... args) { return db.queryForObject(sql,Long.class,args); }
    private boolean exists(String sql,Object... args) { return db.queryForObject(sql,Long.class,args) > 0L; }
    private static String required(Map<String,Object> r,String key) { String v=value(r,key); if(v==null||v.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" is required"); return v; }
    private static String value(Map<String,Object> r,String key) { Object v=r.get(key); return v==null?null:String.valueOf(v).trim(); }
    private static String defaultValue(Map<String,Object> r,String key,String fallback) { String v=value(r,key); return v==null||v.isBlank()?fallback:v; }
    private static LocalDate optionalPersonDob(Map<String,Object> r) {
        String raw=value(r,"dateOfBirth");
        if(raw==null||raw.isBlank()) return null;
        final LocalDate dob;
        try { dob=LocalDate.parse(raw); }
        catch(DateTimeParseException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date of Birth must be a valid date in YYYY-MM-DD format"); }
        if(dob.isAfter(LocalDate.now())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date of Birth cannot be in the future");
        if(dob.isBefore(LocalDate.of(1900,1,1))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Date of Birth must be on or after 01-01-1900");
        int age=Period.between(dob,LocalDate.now()).getYears();
        if(age<0||age>130) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Age calculated from Date of Birth must be between 0 and 130 years");
        return dob;
    }
    private static Integer resolvePersonAge(Map<String,Object> r,LocalDate dob) {
        if(dob!=null) return Period.between(dob,LocalDate.now()).getYears();
        Integer age=integer(r.get("age"));
        if(age==null||age<0||age>130) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid Age between 0 and 130 years, or provide Date of Birth");
        return age;
    }
    private static Integer integer(Object v) {
        if(v==null||String.valueOf(v).isBlank()) return null;
        try { return Integer.valueOf(String.valueOf(v).trim()); }
        catch(NumberFormatException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Age must be a whole number between 0 and 130"); }
    }
    private static Long longValue(Object v) { return v==null||String.valueOf(v).isBlank()?null:Long.valueOf(String.valueOf(v)); }
    private static BigDecimal decimal(Object v) { return v==null||String.valueOf(v).isBlank()?BigDecimal.ZERO:new BigDecimal(String.valueOf(v)); }
    private static BigDecimal nullableDecimal(Object v) { return v==null||String.valueOf(v).isBlank()?null:new BigDecimal(String.valueOf(v)); }
    private static java.sql.Date dateValue(Map<String,Object> r, String key) {
        String v = value(r, key);
        if (v == null || v.isBlank()) return null;
        try {
            return java.sql.Date.valueOf(LocalDate.parse(v));
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, key + " must be in YYYY-MM-DD format");
        }
    }
}
