package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.OperationContextService;
import jakarta.servlet.http.HttpServletRequest;
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Business, GST, branch and administrative-account APIs. All records are business-scoped. */
@RestController
@RequestMapping("/api/v1/pharmacy/business-admin")
public class PharmacyBusinessAdminController {
  private final JdbcTemplate db; private final OperationContextService context; private final PasswordEncoder passwords;
  public PharmacyBusinessAdminController(JdbcTemplate db, OperationContextService context, PasswordEncoder passwords){this.db=db;this.context=context;this.passwords=passwords;}
  private long businessScopeId(HttpServletRequest r){return context.businessId(r);}
  private void admin(HttpServletRequest r){
    // Page-level OPERATE authorization is enforced centrally by PharmacyPageAccessInterceptor.
    // This helper retains authenticated business-context validation without hard-coding role names.
    context.userId(r);
    context.businessId(r);
  }
  private void requireManagedBranch(HttpServletRequest r,long branchId){
    if(context.isPlatformSuperAdmin(r))return;
    Boolean allowed=db.queryForObject("SELECT EXISTS(SELECT 1 FROM user_branch_access uba JOIN branches b ON b.id=uba.branch_id WHERE uba.user_id=? AND uba.branch_id=? AND uba.can_operate=TRUE AND b.business_id=?)",Boolean.class,context.userId(r),branchId,businessScopeId(r));
    if(!Boolean.TRUE.equals(allowed))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"You are not authorized to manage this branch.");
  }
  private String s(Map<String,Object> m,String k,String d){Object v=m.get(k);return v==null?d:String.valueOf(v).trim();}
  private LocalDate date(Map<String,Object> m,String k,LocalDate d){String v=s(m,k,"");return v.isBlank()?d:LocalDate.parse(v);}


  @GetMapping("/loyalty-settings")
  public Map<String,Object> loyaltySettings(HttpServletRequest r){
    admin(r); long business=businessScopeId(r);
    List<Map<String,Object>> rows=db.queryForList("SELECT business_id,enabled,earning_points_per_currency,redemption_value_per_point,maximum_redemption_percent,updated_at,updated_by FROM pharmacy_loyalty_settings WHERE business_id=?",business);
    if(!rows.isEmpty())return rows.get(0);
    Map<String,Object> defaults=new LinkedHashMap<>();defaults.put("business_id",business);defaults.put("enabled",false);defaults.put("earning_points_per_currency",null);defaults.put("redemption_value_per_point",null);defaults.put("maximum_redemption_percent",null);return defaults;
  }
  @PutMapping("/loyalty-settings") @Transactional
  public Map<String,Object> saveLoyaltySettings(@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r); long business=businessScopeId(r); context.requireBranchOperate(r,context.activeBranchId(r));
    boolean enabled=Boolean.parseBoolean(s(m,"enabled","false"));
    java.math.BigDecimal earn=decimalSetting(m,"earningPointsPerCurrency");
    java.math.BigDecimal redeem=decimalSetting(m,"redemptionValuePerPoint");
    java.math.BigDecimal cap=decimalSetting(m,"maximumRedemptionPercent");
    if(earn!=null&&earn.signum()<=0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Points earned per currency unit must be greater than zero.");
    if(redeem!=null&&redeem.signum()<=0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Redemption value per point must be greater than zero.");
    if(cap!=null&&(cap.signum()<0||cap.compareTo(new java.math.BigDecimal("100"))>0))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Maximum redemption percentage must be between 0 and 100.");
    if(enabled&&(earn==null||redeem==null||cap==null))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Configure all three loyalty rates and limits before enabling loyalty.");
    db.update("INSERT INTO pharmacy_loyalty_settings(business_id,enabled,earning_points_per_currency,redemption_value_per_point,maximum_redemption_percent,updated_at,updated_by) VALUES(?,?,?,?,?,CURRENT_TIMESTAMP,?) ON CONFLICT(business_id) DO UPDATE SET enabled=EXCLUDED.enabled,earning_points_per_currency=EXCLUDED.earning_points_per_currency,redemption_value_per_point=EXCLUDED.redemption_value_per_point,maximum_redemption_percent=EXCLUDED.maximum_redemption_percent,updated_at=CURRENT_TIMESTAMP,updated_by=EXCLUDED.updated_by",business,enabled,earn,redeem,cap,context.userId(r).toString());
    return loyaltySettings(r);
  }
  private java.math.BigDecimal decimalSetting(Map<String,Object> m,String key){String value=s(m,key,"");if(value.isBlank())return null;try{return new java.math.BigDecimal(value);}catch(NumberFormatException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid numeric value for "+key+".");}}

  @GetMapping("/business") public Map<String,Object> business(HttpServletRequest r){admin(r);long h=businessScopeId(r);List<Map<String,Object>> rows=db.queryForList("SELECT * FROM pharmacy_business_profile WHERE business_id=?",h);if(!rows.isEmpty())return rows.get(0);return db.queryForMap("SELECT id AS business_id,name,legal_name,phone,email,address_line1,city,state,country,postal_code FROM businesses WHERE id=?",h);}
  @PutMapping("/business") @Transactional public Map<String,Object> saveBusiness(@RequestBody Map<String,Object> m,HttpServletRequest r){admin(r);long h=businessScopeId(r);String constitution=s(m,"constitution","SOLE_PROPRIETORSHIP").toUpperCase(Locale.ROOT);if(!Set.of("SOLE_PROPRIETORSHIP","PARTNERSHIP","LLP","PRIVATE_LIMITED","PUBLIC_LIMITED","OTHER").contains(constitution))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid business constitution.");String legal=s(m,"legalName","");if(legal.isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Business legal name is required.");String proprietorPan=s(m,"proprietorPan","").toUpperCase(Locale.ROOT);String entityPan=s(m,"entityPan","").toUpperCase(Locale.ROOT);if(constitution.equals("SOLE_PROPRIETORSHIP")&&!proprietorPan.matches("[A-Z]{5}[0-9]{4}[A-Z]"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid proprietor PAN.");if(!constitution.equals("SOLE_PROPRIETORSHIP")&&!entityPan.isBlank()&&!entityPan.matches("[A-Z]{5}[0-9]{4}[A-Z]"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid entity PAN.");
    db.update("INSERT INTO pharmacy_business_profile(business_id,constitution,legal_name,trade_name,proprietor_name,proprietor_pan,entity_pan,registered_address,address_line1,address_line2,city,state,postal_code,country,business_start_date,financial_year_start_month,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(business_id) DO UPDATE SET constitution=EXCLUDED.constitution,legal_name=EXCLUDED.legal_name,trade_name=EXCLUDED.trade_name,proprietor_name=EXCLUDED.proprietor_name,proprietor_pan=EXCLUDED.proprietor_pan,entity_pan=EXCLUDED.entity_pan,registered_address=EXCLUDED.registered_address,address_line1=EXCLUDED.address_line1,address_line2=EXCLUDED.address_line2,city=EXCLUDED.city,state=EXCLUDED.state,postal_code=EXCLUDED.postal_code,country=EXCLUDED.country,business_start_date=EXCLUDED.business_start_date,financial_year_start_month=EXCLUDED.financial_year_start_month,updated_at=CURRENT_TIMESTAMP",h,constitution,legal,s(m,"tradeName",null),s(m,"proprietorName",null),proprietorPan.isBlank()?null:proprietorPan,entityPan.isBlank()?null:entityPan,s(m,"registeredAddress",null),s(m,"addressLine1",null),s(m,"addressLine2",null),s(m,"city",null),s(m,"state",null),s(m,"postalCode",null),s(m,"country","India"),m.get("businessStartDate")==null?null:Date.valueOf(date(m,"businessStartDate",LocalDate.now())),Integer.parseInt(s(m,"financialYearStartMonth","4")));
    db.update("UPDATE businesses SET name=?,legal_name=?,phone=?,email=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",s(m,"tradeName",legal),legal,s(m,"businessPhone",""),s(m,"businessEmail",""),h);return business(r);
  }
  @GetMapping("/gst") public List<Map<String,Object>> gst(HttpServletRequest r){admin(r);boolean platform=context.isPlatformSuperAdmin(r);return db.queryForList("SELECT g.*,COALESCE(json_agg(json_build_object('branchId',m.branch_id,'branchName',b.name,'effectiveFrom',m.effective_from,'effectiveTo',m.effective_to)) FILTER(WHERE m.id IS NOT NULL),'[]'::json) branches FROM pharmacy_gst_registrations g LEFT JOIN pharmacy_branch_gst_mapping m ON m.gst_registration_id=g.id AND (?=TRUE OR EXISTS(SELECT 1 FROM user_branch_access own WHERE own.user_id=? AND own.branch_id=m.branch_id AND own.can_view=TRUE)) LEFT JOIN branches b ON b.id=m.branch_id WHERE g.business_id=? GROUP BY g.id ORDER BY g.state_name,g.gstin",platform,context.userId(r),businessScopeId(r));}
  @PostMapping("/gst") public Map<String,Object> createGst(@RequestBody Map<String,Object> m,HttpServletRequest r){admin(r);long h=businessScopeId(r);String gstin=s(m,"gstin","").toUpperCase(Locale.ROOT);if(!gstin.matches("[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid GSTIN.");String stateCode=s(m,"stateCode","");if(!gstin.startsWith(stateCode))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"GSTIN state code does not match the selected state.");Long id=db.queryForObject("INSERT INTO pharmacy_gst_registrations(business_id,gstin,state_code,state_name,registration_type,effective_from,effective_to,status,principal_place) VALUES(?,?,?,?,?,?,?,? ,?) RETURNING id",Long.class,h,gstin,stateCode,s(m,"stateName",""),s(m,"registrationType","REGULAR"),Date.valueOf(date(m,"effectiveFrom",LocalDate.now())),m.get("effectiveTo")==null||s(m,"effectiveTo","").isBlank()?null:Date.valueOf(date(m,"effectiveTo",LocalDate.now())),s(m,"status","ACTIVE"),s(m,"principalPlace",null));return db.queryForMap("SELECT * FROM pharmacy_gst_registrations WHERE id=? AND business_id=?",id,h);}
  @PutMapping("/gst/{id}/status") public Map<String,Object> gstStatus(@PathVariable long id,@RequestBody Map<String,Object> m,HttpServletRequest r){admin(r);db.update("UPDATE pharmacy_gst_registrations SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=?",s(m,"status","ACTIVE"),id,businessScopeId(r));return db.queryForMap("SELECT * FROM pharmacy_gst_registrations WHERE id=? AND business_id=?",id,businessScopeId(r));}
  @GetMapping("/branches") public List<Map<String,Object>> branches(HttpServletRequest r){admin(r);boolean platform=context.isPlatformSuperAdmin(r);return db.queryForList("SELECT b.*,m.gst_registration_id,g.gstin,g.state_name AS gst_state FROM branches b LEFT JOIN pharmacy_branch_gst_mapping m ON m.branch_id=b.id AND m.effective_to IS NULL LEFT JOIN pharmacy_gst_registrations g ON g.id=m.gst_registration_id WHERE b.business_id=? AND (?=TRUE OR EXISTS(SELECT 1 FROM user_branch_access own WHERE own.user_id=? AND own.branch_id=b.id AND own.can_view=TRUE)) ORDER BY b.name",businessScopeId(r),platform,context.userId(r));}
  @PostMapping("/branches") @Transactional public Map<String,Object> createBranch(@RequestBody Map<String,Object> m,HttpServletRequest r){admin(r);long h=businessScopeId(r);String name=s(m,"name","");if(name.isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Branch name is required.");Long next=db.queryForObject("INSERT INTO pharmacy_branch_code_sequence(business_id,last_value) VALUES(?,COALESCE((SELECT MAX(SUBSTRING(code FROM 4)::BIGINT) FROM branches WHERE business_id=? AND code ~ '^BR-[0-9]+$'),0)+1) ON CONFLICT(business_id) DO UPDATE SET last_value=GREATEST(pharmacy_branch_code_sequence.last_value,COALESCE((SELECT MAX(SUBSTRING(code FROM 4)::BIGINT) FROM branches WHERE business_id=EXCLUDED.business_id AND code ~ '^BR-[0-9]+$'),0))+1 RETURNING last_value",Long.class,h,h);String code=String.format(Locale.ROOT,"BR-%06d",next);Long id=db.queryForObject("INSERT INTO branches(business_id,code,name,phone,email,address_line1,address_line2,city,state,country,postal_code,active,branch_type) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",Long.class,h,code,name,s(m,"phone",""),s(m,"email",""),s(m,"addressLine1",null),s(m,"addressLine2",null),s(m,"city",null),s(m,"state",null),s(m,"country","India"),s(m,"postalCode",null),Boolean.parseBoolean(s(m,"active","true")),s(m,"branchType","RETAIL"));db.update("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES(?,?,FALSE,TRUE,TRUE) ON CONFLICT(user_id,branch_id) DO NOTHING",context.userId(r),id);String gst=s(m,"gstRegistrationId","");if(!gst.isBlank())mapBranchGst(h,id,Long.parseLong(gst),date(m,"effectiveFrom",LocalDate.now()));return db.queryForMap("SELECT * FROM branches WHERE id=? AND business_id=?",id,h);}
  @PutMapping("/branches/{id}") @Transactional public Map<String,Object> updateBranch(@PathVariable long id,@RequestBody Map<String,Object> m,HttpServletRequest r){admin(r);requireManagedBranch(r,id);long h=businessScopeId(r);int n=db.update("UPDATE branches SET name=?,phone=?,email=?,address_line1=?,address_line2=?,city=?,state=?,country=?,postal_code=?,active=?,branch_type=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=?",s(m,"name",""),s(m,"phone",""),s(m,"email",""),s(m,"addressLine1",null),s(m,"addressLine2",null),s(m,"city",null),s(m,"state",null),s(m,"country","India"),s(m,"postalCode",null),Boolean.parseBoolean(s(m,"active","true")),s(m,"branchType","RETAIL"),id,h);if(n==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Branch not found.");String gst=s(m,"gstRegistrationId","");if(!gst.isBlank()){db.update("UPDATE pharmacy_branch_gst_mapping SET effective_to=? WHERE branch_id=? AND effective_to IS NULL",Date.valueOf(LocalDate.now().minusDays(1)),id);mapBranchGst(h,id,Long.parseLong(gst),LocalDate.now());}return db.queryForMap("SELECT * FROM branches WHERE id=? AND business_id=?",id,h);}
  private void mapBranchGst(long h,long branch,long gst,LocalDate from){Boolean valid=db.queryForObject("SELECT EXISTS(SELECT 1 FROM pharmacy_gst_registrations WHERE id=? AND business_id=? AND status='ACTIVE')",Boolean.class,gst,h);if(!Boolean.TRUE.equals(valid))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Selected GST registration is not active for this business.");db.update("INSERT INTO pharmacy_branch_gst_mapping(business_id,branch_id,gst_registration_id,effective_from) VALUES(?,?,?,?)",h,branch,gst,Date.valueOf(from));}
  /** Creates the employee and linked login account in one database transaction. */
  @PostMapping("/employees") @Transactional
  public Map<String,Object> createEmployeeWithAccount(@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r); long activeBranchId=context.activeBranchId(r); context.requireBranchOperate(r,activeBranchId); String fullName=s(m,"fullName",""); String mobile=s(m,"mobile","");
    if(fullName.isBlank()||mobile.isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Employee name and mobile number are required.");
    Boolean duplicate=db.queryForObject("SELECT EXISTS(SELECT 1 FROM pharmacy_staff WHERE LOWER(TRIM(full_name))=LOWER(TRIM(?)) AND mobile=? AND LOWER(COALESCE(email,''))=LOWER(COALESCE(?,'')))",Boolean.class,fullName,mobile,s(m,"email",""));
    if(Boolean.TRUE.equals(duplicate))throw new ResponseStatusException(HttpStatus.CONFLICT,"Duplicate employee: Name, Mobile Number and Email already match an existing record.");
    LocalDate dob=m.get("dateOfBirth")==null||s(m,"dateOfBirth","").isBlank()?null:LocalDate.parse(s(m,"dateOfBirth",""));
    Integer age=m.get("age")==null||s(m,"age","").isBlank()?null:Integer.valueOf(s(m,"age",""));
    if(dob==null&&(age==null||age<18||age>100))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid employee date of birth or age.");
    boolean pharmacist=Boolean.TRUE.equals(m.get("dispensingPharmacist")),delivery=Boolean.TRUE.equals(m.get("deliveryExecutive"));
    Long employeeId=db.queryForObject("INSERT INTO pharmacy_staff(full_name,employee_id,branch_id,mobile,email,is_salesperson,is_dispensing_pharmacist,is_delivery_executive,salutation,first_name,middle_name,last_name,gender,alternate_phone,date_of_birth,age,blood_group,pan,address_line1,city,state,postal_code,country) VALUES(?,NULL,?,?,?,FALSE,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",Long.class,fullName,activeBranchId,mobile,s(m,"email",null),pharmacist,delivery,s(m,"salutation",null),s(m,"firstName",null),s(m,"middleName",null),s(m,"lastName",null),s(m,"gender",null),s(m,"alternatePhone",null),dob==null?null:Date.valueOf(dob),age,s(m,"bloodGroup","Unknown"),s(m,"pan",null),s(m,"addressLine1",null),s(m,"city",null),s(m,"state",null),s(m,"postalCode",null),s(m,"country","India"));
    String employeeCode="EMP-"+String.format(Locale.ROOT,"%06d",employeeId);db.update("UPDATE pharmacy_staff SET employee_id=? WHERE id=?",employeeCode,employeeId);
    createEmployeeLogin(employeeId,m,r);
    return db.queryForMap("SELECT e.*,u.username AS login_username,u.active AS account_active,u.last_login_at FROM pharmacy_staff e LEFT JOIN app_users u ON u.id=e.login_user_id WHERE e.id=?",employeeId);
  }

  private Map<String,Object> createEmployeeLogin(@PathVariable long employeeId,@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r); long business=businessScopeId(r);
    Map<String,Object> employee;
    try { employee=db.queryForMap("SELECT id,employee_id,full_name,mobile,email,login_user_id FROM pharmacy_staff WHERE id=?",employeeId); }
    catch(org.springframework.dao.EmptyResultDataAccessException ex){ throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Employee not found."); }
    if(employee.get("login_user_id")!=null) throw new ResponseStatusException(HttpStatus.CONFLICT,"This employee already has a login account.");
    String employeeCode=String.valueOf(employee.get("employee_id")); String mobile=String.valueOf(employee.get("mobile"));
    Object rawIdentifiers=m.get("loginIdentifiers");
    if(!(rawIdentifiers instanceof List<?> requestedIdentifiers) || requestedIdentifiers.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select Employee ID, Mobile Number, or both as login identifiers.");
    LinkedHashSet<String> loginIdentifiers=new LinkedHashSet<>();
    for(Object value:requestedIdentifiers){String identifier=String.valueOf(value).trim().toUpperCase(Locale.ROOT);if(!Set.of("EMPLOYEE_ID","MOBILE").contains(identifier))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported employee login identifier: "+identifier);loginIdentifiers.add(identifier);}
    if(loginIdentifiers.contains("MOBILE") && (mobile.isBlank() || "null".equalsIgnoreCase(mobile))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A registered mobile number is required when Mobile Number login is selected.");
    String username=employeeCode;
    String temporaryPassword=s(m,"temporaryPassword","");
    if(temporaryPassword.length()<12) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Temporary password must contain at least 12 characters.");
    Boolean duplicate=db.queryForObject("SELECT EXISTS(SELECT 1 FROM app_users u WHERE u.business_id=? AND (LOWER(u.username)=LOWER(?) OR (?=TRUE AND u.phone=?)))",Boolean.class,business,employeeCode,loginIdentifiers.contains("MOBILE"),mobile);
    if(Boolean.TRUE.equals(duplicate)) throw new ResponseStatusException(HttpStatus.CONFLICT,"An account already uses this Employee ID or mobile number.");
    Object rawRoles=m.get("roleCodes"); if(!(rawRoles instanceof List<?> roleCodes)||roleCodes.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assign at least one role.");
    Object rawBranches=m.get("branchIds"); if(!(rawBranches instanceof List<?> branchIds)||branchIds.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assign at least one authorized branch.");
    UUID userId=UUID.randomUUID(); String[] names=String.valueOf(employee.get("full_name")).trim().split("\\s+",2);
    db.update("INSERT INTO app_users(id,business_id,username,email,password_hash,first_name,last_name,phone,password_change_required,reporting_only,login_identifiers) VALUES(?,?,?,?,?,?,?,?,TRUE,FALSE,?)",userId,business,username,employee.get("email"),passwords.encode(temporaryPassword),names[0],names.length>1?names[1]:null,mobile,loginIdentifiers.toArray(String[]::new));
    Set<String> allowed=Set.of("OWNER","ADMIN","ACCOUNTANT","DELIVERY_EXECUTIVE","INVENTORY_MANAGER","PHARMACIST","STORE_MANAGER");
    for(Object value:roleCodes){String code=String.valueOf(value).toUpperCase(Locale.ROOT);if(!allowed.contains(code))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported business role: "+code);if(code.equals("OWNER")&&!context.isPlatformSuperAdmin(r))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Owner assignment requires protected ownership provisioning.");Long roleId=db.queryForObject("SELECT id FROM roles WHERE business_id=? AND code=? AND active=TRUE",Long.class,business,code);db.update("INSERT INTO user_roles(user_id,role_id) VALUES(?,?) ON CONFLICT DO NOTHING",userId,roleId);}
    Object rawDefaultBranch=m.get("defaultBranchId"); if(rawDefaultBranch==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select a default branch from the authorized branches."); long defaultBranch=Long.parseLong(String.valueOf(rawDefaultBranch)); boolean ownerRole=roleCodes.stream().anyMatch(v->"OWNER".equalsIgnoreCase(String.valueOf(v))); List<?> effectiveBranches=ownerRole?db.queryForList("SELECT id FROM branches WHERE business_id=? AND active=TRUE ORDER BY id",Long.class,business):branchIds; Set<Long> unique=new HashSet<>(); for(Object value:effectiveBranches){long branch=Long.parseLong(String.valueOf(value));if(!unique.add(branch))continue;Boolean valid=db.queryForObject("SELECT EXISTS(SELECT 1 FROM branches WHERE id=? AND business_id=? AND active=TRUE)",Boolean.class,branch,business);if(!Boolean.TRUE.equals(valid))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"An assigned branch is invalid.");requireManagedBranch(r,branch);db.update("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES(?,?,?,TRUE,TRUE)",userId,branch,branch==defaultBranch);} if(!unique.contains(defaultBranch))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Default branch must be one of the authorized branches.");
    db.update("UPDATE pharmacy_staff SET login_user_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",userId,employeeId);
    return Map.of("employeeId",employeeCode,"username",username,"loginIdentifiers",loginIdentifiers,"userId",userId,"passwordChangeRequired",true);
  }
  /** Updates employee identity and linked role/branch access atomically. */
  @PutMapping("/employees/{employeeId}") @Transactional
  public Map<String,Object> updateEmployeeWithAccount(@PathVariable long employeeId,@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r);long activeBranchId=context.activeBranchId(r);context.requireBranchOperate(r,activeBranchId);long business=businessScopeId(r);
    Map<String,Object> employee;
    try{employee=db.queryForMap("SELECT e.id,e.login_user_id FROM pharmacy_staff e LEFT JOIN app_users u ON u.id=e.login_user_id WHERE e.id=? AND (u.business_id=? OR (u.id IS NULL AND ?=TRUE))",employeeId,business,context.isPlatformSuperAdmin(r));}catch(org.springframework.dao.EmptyResultDataAccessException ex){throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Employee not found in this business.");}
    Object rawRoles=m.get("roleCodes"),rawBranches=m.get("branchIds");
    if(!(rawRoles instanceof List<?> roles)||roles.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assign at least one role.");
    if(!(rawBranches instanceof List<?> branches)||branches.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assign at least one authorized branch.");
    long defaultBranch=Long.parseLong(s(m,"defaultBranchId","0"));
    Set<String> allowed=Set.of("OWNER","ADMIN","ACCOUNTANT","DELIVERY_EXECUTIVE","INVENTORY_MANAGER","PHARMACIST","STORE_MANAGER");Set<String> roleSet=new LinkedHashSet<>();for(Object value:roles){String code=String.valueOf(value).toUpperCase(Locale.ROOT);if(!allowed.contains(code))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported business role: "+code);if(code.equals("OWNER")&&!context.isPlatformSuperAdmin(r))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Owner assignment requires protected ownership provisioning.");roleSet.add(code);}
    List<?> effectiveBranches=roleSet.contains("OWNER")?db.queryForList("SELECT id FROM branches WHERE business_id=? AND active=TRUE ORDER BY id",Long.class,business):branches;Set<Long> branchSet=new LinkedHashSet<>();for(Object value:effectiveBranches){long branch=Long.parseLong(String.valueOf(value));if(!branchSet.add(branch))continue;Boolean valid=db.queryForObject("SELECT EXISTS(SELECT 1 FROM branches WHERE id=? AND business_id=? AND active=TRUE)",Boolean.class,branch,business);if(!Boolean.TRUE.equals(valid))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"An assigned branch is invalid.");requireManagedBranch(r,branch);}if(!branchSet.contains(defaultBranch))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Default branch must be one of the authorized branches.");
    String fullName=s(m,"fullName","");String mobile=s(m,"mobile","");if(fullName.isBlank()||mobile.isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Employee name and mobile number are required.");Boolean duplicateMobile=db.queryForObject("SELECT EXISTS(SELECT 1 FROM app_users WHERE business_id=? AND phone=? AND id<>?)",Boolean.class,business,mobile,employee.get("login_user_id"));if(Boolean.TRUE.equals(duplicateMobile))throw new ResponseStatusException(HttpStatus.CONFLICT,"This mobile number is already assigned to another login account.");LocalDate dob=m.get("dateOfBirth")==null||s(m,"dateOfBirth","").isBlank()?null:LocalDate.parse(s(m,"dateOfBirth",""));Integer age=m.get("age")==null||s(m,"age","").isBlank()?null:Integer.valueOf(s(m,"age",""));
    db.update("UPDATE pharmacy_staff SET full_name=?,mobile=?,email=?,is_salesperson=FALSE,is_dispensing_pharmacist=?,is_delivery_executive=?,salutation=?,first_name=?,middle_name=?,last_name=?,gender=?,alternate_phone=?,date_of_birth=?,age=?,blood_group=?,pan=?,address_line1=?,city=?,state=?,postal_code=?,country=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",fullName,mobile,s(m,"email",null),roleSet.contains("PHARMACIST"),roleSet.contains("DELIVERY_EXECUTIVE"),s(m,"salutation",null),s(m,"firstName",null),s(m,"middleName",null),s(m,"lastName",null),s(m,"gender",null),s(m,"alternatePhone",null),dob==null?null:Date.valueOf(dob),age,s(m,"bloodGroup","Unknown"),s(m,"pan",null),s(m,"addressLine1",null),s(m,"city",null),s(m,"state",null),s(m,"postalCode",null),s(m,"country","India"),employeeId);
    if(employee.get("login_user_id")==null){createEmployeeLogin(employeeId,m,r);return Map.of("employeeId",employeeId,"updated",true,"loginAccountCreated",true);}
    UUID userId=(UUID)employee.get("login_user_id");String[] names=fullName.trim().split("\\s+",2);db.update("UPDATE app_users SET email=?,phone=?,first_name=?,last_name=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=?",s(m,"email",null),mobile,names[0],names.length>1?names[1]:null,userId,business);
    db.update("DELETE FROM user_roles WHERE user_id=?",userId);for(String code:roleSet){Long roleId=db.queryForObject("SELECT id FROM roles WHERE business_id=? AND code=? AND active=TRUE",Long.class,business,code);db.update("INSERT INTO user_roles(user_id,role_id) VALUES(?,?)",userId,roleId);}
    db.update("DELETE FROM user_branch_access WHERE user_id=?",userId);for(Long branch:branchSet)db.update("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES(?,?,?,TRUE,TRUE)",userId,branch,branch==defaultBranch);
    return Map.of("employeeId",employeeId,"updated",true,"roles",roleSet,"branchIds",branchSet,"defaultBranchId",defaultBranch);
  }

  @PutMapping("/employees/{employeeId}/password-reset") @Transactional
  public Map<String,Object> resetEmployeePassword(@PathVariable long employeeId,@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r); long activeBranchId=context.activeBranchId(r); context.requireBranchOperate(r,activeBranchId); String password=s(m,"temporaryPassword",""); if(password.length()<12)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Temporary password must contain at least 12 characters.");
    int changed=db.update("UPDATE app_users u SET password_hash=?,password_change_required=TRUE,updated_at=CURRENT_TIMESTAMP FROM pharmacy_staff e WHERE e.id=? AND e.login_user_id=u.id AND u.business_id=?",passwords.encode(password),employeeId,businessScopeId(r));
    if(changed!=1)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Employee login account not found."); return Map.of("reset",true,"passwordChangeRequired",true);
  }
  @GetMapping("/admin-users")
  public List<Map<String,Object>> adminUsers(HttpServletRequest r){
    admin(r);
    boolean platform=context.isPlatformSuperAdmin(r);UUID actor=context.userId(r);
    String sql="SELECT u.id,u.username,u.email,u.first_name,u.last_name,u.phone,u.active,u.account_status,u.last_login_at,u.reporting_only,COALESCE(array_agg(DISTINCT ro.code) FILTER(WHERE ro.code IS NOT NULL),'{}') AS roles,COALESCE(string_agg(DISTINCT b.name, ', ') FILTER(WHERE b.id IS NOT NULL AND (?=TRUE OR EXISTS(SELECT 1 FROM user_branch_access own WHERE own.user_id=? AND own.branch_id=b.id AND own.can_view=TRUE))),'') AS branch_names FROM app_users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles ro ON ro.id=ur.role_id AND ro.business_id=u.business_id LEFT JOIN user_branch_access uba ON uba.user_id=u.id LEFT JOIN branches b ON b.id=uba.branch_id WHERE u.business_id=? AND (?=TRUE OR EXISTS(SELECT 1 FROM user_branch_access target JOIN user_branch_access own ON own.branch_id=target.branch_id WHERE target.user_id=u.id AND own.user_id=? AND own.can_view=TRUE)) GROUP BY u.id ORDER BY u.username";
    return db.query(sql,(rs,rowNum)->{
      Map<String,Object> row=new LinkedHashMap<>();
      row.put("id",rs.getObject("id"));
      row.put("username",rs.getString("username"));
      row.put("email",rs.getString("email"));
      row.put("first_name",rs.getString("first_name"));
      row.put("last_name",rs.getString("last_name"));
      row.put("phone",rs.getString("phone"));
      row.put("active",rs.getObject("active"));
      row.put("account_status",rs.getString("account_status"));
      row.put("last_login_at",rs.getObject("last_login_at"));
      row.put("reporting_only",rs.getObject("reporting_only"));
      // Never expose PostgreSQL's JDBC Array/PgArray implementation to Jackson.
      java.sql.Array sqlRoles=rs.getArray("roles");
      List<String> roles=new ArrayList<>();
      if(sqlRoles!=null){
        try{
          Object values=sqlRoles.getArray();
          if(values instanceof Object[] items) for(Object item:items) if(item!=null) roles.add(String.valueOf(item));
        } finally { try { sqlRoles.free(); } catch(java.sql.SQLException ignored) { /* connection cleanup remains authoritative */ } }
      }
      row.put("roles",roles);
      row.put("branch_names",rs.getString("branch_names"));
      return row;
    },platform,actor,businessScopeId(r),platform,actor);
  }
  @PostMapping("/admin-users") @Transactional public Map<String,Object> createAdminUser(@RequestBody Map<String,Object> m,HttpServletRequest r){
    admin(r); long h=businessScopeId(r); String username=s(m,"username",""); String pw=s(m,"temporaryPassword","");
    String role=s(m,"role","ADMIN").toUpperCase(Locale.ROOT);
    if(username.isBlank()||pw.length()<12)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Username is required and temporary password must contain at least 12 characters.");
    if(!Set.of("ADMIN","PHARMACIST","DELIVERY_EXECUTIVE","ACCOUNTANT","INVENTORY_MANAGER","STORE_MANAGER").contains(role))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select one of the approved business roles. Platform Super Admin is provisioned separately.");
    UUID id=UUID.randomUUID();
    db.update("INSERT INTO app_users(id,business_id,username,email,password_hash,first_name,last_name,phone,password_change_required,reporting_only) VALUES(?,?,?,?,?,?,?,?,TRUE,FALSE)",id,h,username,s(m,"email",null),passwords.encode(pw),s(m,"firstName","Admin"),s(m,"lastName",null),s(m,"phone",null));
    Long roleId=db.queryForObject("SELECT id FROM roles WHERE business_id=? AND UPPER(code)=? AND active=TRUE",Long.class,h,role);
    db.update("INSERT INTO user_roles(user_id,role_id) VALUES(?,?)",id,roleId);
    Object branchIds=m.get("branchIds");
    if(!(branchIds instanceof List<?> ids)||ids.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assign at least one authorized branch.");
    int branchIndex=0; Set<Long> uniqueBranches=new HashSet<>(); for(Object x:ids){long bid=Long.parseLong(String.valueOf(x));if(!uniqueBranches.add(bid))continue;Boolean exists=db.queryForObject("SELECT EXISTS(SELECT 1 FROM branches WHERE id=? AND business_id=? AND active=TRUE)",Boolean.class,bid,h);if(!Boolean.TRUE.equals(exists))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"An assigned branch is invalid.");requireManagedBranch(r,bid);db.update("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES(?,?,?,?,TRUE)",id,bid,branchIndex++==0,true);}
    return Map.of("id",id,"username",username,"role",role,"passwordChangeRequired",true);
  }
}
