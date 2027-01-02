package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.awt.image.BufferedImage;
import java.util.Iterator;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import java.sql.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Branch-scoped procurement lifecycle. Inventory changes occur only when an approved GRN is posted. */
@RestController
@RequestMapping("/api/v1/pharmacy/procurement")
public class PharmacyProcurementController {
 private static final String PAGE="PURCHASE_INVOICES";
 static final String DUPLICATE_INVOICE="Duplicate supplier invoice number: this supplier already has an invoice with this number in the same financial year";
 static final Set<String> INVOICE_KINDS=Set.of("TAX_INVOICE","BILL_OF_SUPPLY");
 static final String INVOICE_KIND_UNSUPPORTED="Only supplier tax invoices and bills of supply can be entered here. Credit notes and debit notes are not accepted";
 static final String REVERSE_CHARGE_UNSUPPORTED="Reverse-charge invoices are not supported. Record this invoice outside the system and ask your accountant to report the tax";
 private final JdbcTemplate db;
 private final AuthorizationService auth;
 @Value("${dlm.pharmacy.procurement-storage:${user.home}/.dlm-pharmacy/procurement}") private String attachmentStorage;
 public PharmacyProcurementController(JdbcTemplate db,AuthorizationService auth){this.db=db;this.auth=auth;}

 @PostMapping(value="/attachments",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public Map<String,Object> uploadAttachment(HttpServletRequest req,@RequestParam("file") MultipartFile file,@RequestParam("kind") String kind){
  auth.requireOperation(req,PAGE,"SUPPLIER_DOCUMENT".equals(kind)?"CREATE":"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  if(file==null||file.isEmpty())bad("Choose a document or inspection photo first");
  if(!Set.of("SUPPLIER_DOCUMENT","INSPECTION_PHOTO").contains(kind))bad("Unsupported procurement attachment type");
  if(file.getSize()>10L*1024*1024)bad("Procurement attachments must be 10 MB or smaller");
  String name=String.valueOf(file.getOriginalFilename()==null?"attachment":file.getOriginalFilename());String ext=name.contains(".")?name.substring(name.lastIndexOf('.')+1).toLowerCase(java.util.Locale.ROOT):"";
  String mime=String.valueOf(file.getContentType()==null?"":file.getContentType()).toLowerCase(java.util.Locale.ROOT);
  boolean extensionAllowed=kind.equals("SUPPLIER_DOCUMENT")?Set.of("pdf","png","jpg","jpeg").contains(ext):Set.of("png","jpg","jpeg","webp").contains(ext);
  boolean mimeMatchesExtension=("pdf".equals(ext)&&"application/pdf".equals(mime))||("png".equals(ext)&&"image/png".equals(mime))||(("jpg".equals(ext)||"jpeg".equals(ext))&&"image/jpeg".equals(mime))||("webp".equals(ext)&&"image/webp".equals(mime));
  if(!extensionAllowed||!mimeMatchesExtension)bad("File type does not match the permitted procurement attachment formats");
  try{byte[] content=file.getBytes();if(!validAttachmentSignature(content,ext))bad("Procurement attachment content does not match its declared file type");if("INSPECTION_PHOTO".equals(kind)&&!validDecodedInspectionPhoto(content,ext))bad("Inspection photo is not a decodable image or exceeds the supported dimensions");Path root=Paths.get(attachmentStorage).toAbsolutePath().normalize();Files.createDirectories(root);String stored=UUID.randomUUID().toString()+"."+ext;Path target=root.resolve(stored).normalize();if(!target.startsWith(root))bad("Invalid attachment path");try{Files.write(target,content);long id=db.queryForObject("INSERT INTO pharmacy_procurement_attachments(business_id,branch_id,kind,original_name,stored_name,mime_type,file_size,uploaded_by) VALUES(?,?,?,?,?,?,?,?) RETURNING id",Long.class,b,br,kind,name,stored,mime,content.length,auth.userId(req));return Map.of("attachmentId",id,"fileName",name,"kind",kind,"size",content.length);}catch(IOException|RuntimeException ex){try{Files.deleteIfExists(target);}catch(IOException cleanup){ex.addSuppressed(cleanup);}throw ex;}}
  catch(IOException ex){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Could not securely store the procurement attachment",ex);}
 }
 @GetMapping("/attachments/{id}")
 public ResponseEntity<Resource> downloadAttachment(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);Map<String,Object> a=db.queryForMap("SELECT * FROM pharmacy_procurement_attachments WHERE id=? AND business_id=? AND branch_id=?",id,b,br);Path root=Paths.get(attachmentStorage).toAbsolutePath().normalize();Path target=root.resolve(String.valueOf(a.get("stored_name"))).normalize();if(!target.startsWith(root)||!Files.isRegularFile(target))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Attachment not found");Resource resource=new FileSystemResource(target);return ResponseEntity.ok().contentType(MediaType.parseMediaType(String.valueOf(a.get("mime_type")))).header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\""+String.valueOf(a.get("original_name")).replaceAll("[\\\"\\r\\n]","_")+"\"").body(resource);}


 @GetMapping("/requisitions") public List<Map<String,Object>> requisitions(HttpServletRequest req){
  auth.requirePage(req,PAGE);return db.queryForList("""
   SELECT r.*,requester.username AS requested_by_name,approver.username AS approved_by_name,branch.name AS branch_name
   FROM pharmacy_purchase_requisitions r
   JOIN branches branch ON branch.id=r.branch_id AND branch.business_id=r.business_id
   LEFT JOIN app_users requester ON requester.id=r.requested_by AND requester.business_id=r.business_id
   LEFT JOIN app_users approver ON approver.id=r.approved_by AND approver.business_id=r.business_id
   WHERE r.business_id=? AND r.branch_id=? ORDER BY r.created_at DESC
   """,auth.businessId(req),auth.activeBranch(req));
 }
 @GetMapping("/requisitions/{id}") public Map<String,Object> getRequisition(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);return requisition(id,auth.businessId(req),auth.activeBranch(req));}
 @GetMapping("/requisitions/{id}/history") public List<Map<String,Object>> requisitionHistory(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_requisitions WHERE id=? AND business_id=? AND branch_id=?)",id,b,br))bad("Purchase requisition not found in the active branch");return db.queryForList("""
   SELECT a.*,u.username AS actor_name FROM pharmacy_procurement_audit a
   LEFT JOIN app_users u ON u.id=a.actor_id
   WHERE a.entity_type='REQUISITION' AND a.entity_id=? AND a.business_id=? AND a.branch_id=?
   ORDER BY a.created_at,a.id
   """,id,b,br);}
 @GetMapping("/requisitions/estimate/{medicineId}") public Map<String,Object> estimateRequisitionLine(HttpServletRequest req,@PathVariable long medicineId){
  auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);
  Map<String,Object> m=db.queryForMap("SELECT reorder_level,reorder_quantity FROM pharmacy_medicines WHERE id=? AND business_id=? AND active=TRUE",medicineId,b);
  BigDecimal stock=db.queryForObject("SELECT COALESCE(SUM(GREATEST(0,b.quantity_on_hand-COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id),0))),0) FROM pharmacy_stock_batches b LEFT JOIN medicine_batch_compliance c ON c.batch_id=b.id WHERE b.business_id=? AND b.branch_id=? AND b.medicine_id=? AND b.expiry_date>CURRENT_DATE AND b.recalled=FALSE AND b.quarantined=FALSE AND COALESCE(c.batch_status,'AVAILABLE') NOT IN ('RECALLED','QUARANTINED','EXPIRED')",BigDecimal.class,b,br,medicineId);
  BigDecimal sold=db.queryForObject("SELECT COALESCE(SUM(sl.quantity),0) FROM pharmacy_sales s JOIN pharmacy_sale_lines sl ON sl.sale_id=s.id WHERE s.business_id=? AND s.branch_id=? AND s.status='POSTED' AND s.invoice_date>=CURRENT_TIMESTAMP-INTERVAL '60 days' AND sl.medicine_id=?",BigDecimal.class,b,br,medicineId);
  BigDecimal returned=db.queryForObject("SELECT COALESCE(SUM(rl.quantity),0) FROM pharmacy_sales_returns r JOIN pharmacy_sales s ON s.id=r.sale_id JOIN pharmacy_sales_return_lines rl ON rl.return_id=r.id WHERE s.business_id=? AND s.branch_id=? AND s.status='POSTED' AND r.status='POSTED' AND r.return_date>=CURRENT_TIMESTAMP-INTERVAL '60 days' AND rl.medicine_id=?",BigDecimal.class,b,br,medicineId);
  BigDecimal net=sold.subtract(returned).max(BigDecimal.ZERO),minimum=(BigDecimal)m.get("reorder_level"),reorder=(BigDecimal)m.get("reorder_quantity");
  return Map.of("availableStock",stock,"minimumStock",minimum,"netSales",net,"reorderQuantity",reorder,"suggestedReorderQuantity",net.add(minimum).subtract(stock).max(BigDecimal.ZERO));
 }
 @PostMapping("/requisitions") @Transactional public Map<String,Object> createRequisition(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  UUID actor=auth.userId(req);List<?> requestedLines=(List<?>)body.getOrDefault("lines",List.of());if(requestedLines.isEmpty())bad("A purchase requisition must contain at least one medicine line");String no=db.queryForObject("SELECT 'PR-'||TO_CHAR(CURRENT_DATE,'YYYY')||'-'||LPAD(nextval('pharmacy_purchase_requisition_number_seq')::text,6,'0')",String.class);
  long id=db.queryForObject("INSERT INTO pharmacy_purchase_requisitions(business_id,branch_id,requisition_number,requested_by,required_by_date,notes) VALUES(?,?,?,?,?,?) RETURNING id",Long.class,b,br,no,actor,date(body.get("requiredByDate")),str(body,"notes"));
  saveRequisitionLines(id,b,br,requestedLines);audit(b,br,"REQUISITION",id,"CREATED",actor,null,body,null);return requisition(id,b,br);
 }
 @PutMapping("/requisitions/{id}") @Transactional public Map<String,Object> updateRequisition(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  db.queryForMap("SELECT id FROM pharmacy_purchase_requisitions WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);
  Map<String,Object> before=requisition(id,b,br);String status=String.valueOf(before.get("status"));
  if(!"DRAFT".equals(status)&&!"RETURNED".equals(status))conflict("Only draft or returned requisitions can be edited");
  List<?> lines=(List<?>)body.getOrDefault("lines",List.of());if(lines.isEmpty())bad("A purchase requisition must contain at least one medicine line");
  db.update("UPDATE pharmacy_purchase_requisitions SET required_by_date=?,notes=?,revision_number=revision_number+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=?",date(body.get("requiredByDate")),str(body,"notes"),id,b,br);
  db.update("DELETE FROM pharmacy_purchase_requisition_lines WHERE requisition_id=?",id);saveRequisitionLines(id,b,br,lines);
  audit(b,br,"REQUISITION",id,"AMENDED",auth.userId(req),before,requisition(id,b,br),str(body,"notes"));return requisition(id,b,br);
 }
 @PostMapping("/requisitions/{id}/submit") @Transactional public Map<String,Object> submitRequisition(HttpServletRequest req,@PathVariable long id){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  int n=db.update("UPDATE pharmacy_purchase_requisitions SET status='SUBMITTED',requested_at=CURRENT_TIMESTAMP,decision_reason=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=? AND status IN ('DRAFT','RETURNED') AND EXISTS(SELECT 1 FROM pharmacy_purchase_requisition_lines l WHERE l.requisition_id=pharmacy_purchase_requisitions.id)",id,b,br);
  if(n!=1)conflict("Only a non-empty draft or returned requisition in the active branch can be submitted");audit(b,br,"REQUISITION",id,"SUBMITTED",auth.userId(req),null,null,null);return requisition(id,b,br);
 }
 @PostMapping("/requisitions/{id}/approve") @Transactional public Map<String,Object> approveRequisition(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  String decision=str(body,"decision").toUpperCase(java.util.Locale.ROOT);
  if(decision.isBlank())decision=Boolean.FALSE.equals(body.get("approve"))?"REJECT":"APPROVE";
  String reason=str(body,"reason");if(("REJECT".equals(decision)||"RETURN".equals(decision))&&reason.isBlank())bad("A reason is required for rejection or return for correction");
  String status=switch(decision){case "APPROVE"->"APPROVED";case "REJECT"->"REJECTED";case "RETURN"->"RETURNED";default->throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Decision must be APPROVE, REJECT or RETURN");};
  int n=db.update("UPDATE pharmacy_purchase_requisitions SET status=?,approved_by=?,approved_at=CURRENT_TIMESTAMP,decision_reason=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=? AND status='SUBMITTED'",status,auth.userId(req),reason.isBlank()?null:reason,id,b,br);
  if(n!=1)conflict("Only submitted requisitions can be decided");audit(b,br,"REQUISITION",id,status,auth.userId(req),null,body,reason.isBlank()?null:reason);return requisition(id,b,br);
 }
 @GetMapping("/orders") public List<Map<String,Object>> orders(HttpServletRequest req){
  auth.requirePage(req,PAGE);return db.queryForList("SELECT o.*,s.supplier_name FROM pharmacy_purchase_orders o JOIN pharmacy_suppliers s ON s.id=o.supplier_id WHERE o.business_id=? AND o.branch_id=? ORDER BY o.created_at DESC",auth.businessId(req),auth.activeBranch(req));
 }
 @PostMapping("/orders") @Transactional public Map<String,Object> createOrder(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  List<?> orderLines=(List<?>)body.getOrDefault("lines",List.of());if(orderLines.isEmpty())bad("A purchase order must contain at least one medicine line");
  long supplier=num(body,"supplierId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=? AND active)",b,supplier,br))bad("Supplier is not active for the current branch");
  Long rid=nullableLong(body.get("requisitionId"));Map<Long,BigDecimal> remaining=new java.util.HashMap<>();
  if(rid!=null){
   Long approved=db.query("SELECT id FROM pharmacy_purchase_requisitions WHERE id=? AND business_id=? AND branch_id=? AND status='APPROVED' FOR UPDATE",rs->rs.next()?rs.getLong(1):null,rid,b,br);
   if(approved==null)bad("Only an approved requisition in the active branch can be used to create a purchase order");
   for(Map<String,Object> rl:db.queryForList("SELECT l.medicine_id,l.requested_quantity-COALESCE((SELECT SUM(pol.ordered_quantity) FROM pharmacy_purchase_orders po JOIN pharmacy_purchase_order_lines pol ON pol.order_id=po.id WHERE po.requisition_id=l.requisition_id AND po.status NOT IN ('CANCELLED','REJECTED') AND pol.medicine_id=l.medicine_id),0) remaining FROM pharmacy_purchase_requisition_lines l WHERE l.requisition_id=?",rid))remaining.put(((Number)rl.get("medicine_id")).longValue(),(BigDecimal)rl.get("remaining"));
  }
  String no=required(body,"orderNumber");if(no.length()>40)bad("Purchase order number must be 40 characters or fewer");java.util.Set<Long> medicines=new java.util.HashSet<>();
  for(Object x:orderLines){Map<String,Object> l=map(x);long medicine=num(l,"medicineId");if(!medicines.add(medicine))bad("A medicine can appear only once in a purchase order");BigDecimal q=positive(l,"quantity"),free=resolveSchemeFreeQuantity(b,supplier,medicine,str(l,"schemeCode"),q,dec(l,"freeQuantity"),date(body.get("orderDate"))==null?java.sql.Date.valueOf(java.time.LocalDate.now()):date(body.get("orderDate"))),rate=positive(l,"ptr"),pts=dec(l,"pts"),scheme=resolveFixedSchemeAmount(b,supplier,medicine,str(l,"schemeCode"),q,dec(l,"schemeAmount"),date(body.get("orderDate"))==null?java.sql.Date.valueOf(java.time.LocalDate.now()):date(body.get("orderDate"))),discount=resolveSchemePercent(b,supplier,medicine,str(l,"schemeCode"),dec(l,"discountPct"),date(body.get("orderDate"))==null?java.sql.Date.valueOf(java.time.LocalDate.now()):date(body.get("orderDate"))),gst=dec(l,"gstRate");if(free.signum()<0||pts.signum()<0||scheme.signum()<0||discount.signum()<0||discount.compareTo(new BigDecimal("100"))>0||gst.signum()<0||gst.compareTo(new BigDecimal("100"))>0)bad("Invalid free quantity, PTS, scheme amount, discount or GST");
   BigDecimal manualDiscount=dec(l,"discountAmount").setScale(2,java.math.RoundingMode.HALF_UP),gross=q.multiply(rate).setScale(2,java.math.RoundingMode.HALF_UP),percentageDiscount=gross.multiply(discount).movePointLeft(2).setScale(2,java.math.RoundingMode.HALF_UP),discountedBase=gross.subtract(percentageDiscount).subtract(manualDiscount);if(!str(l,"schemeCode").isBlank()&&manualDiscount.signum()>0)bad("Manual Discount Amount cannot be combined with a supplier scheme on the same invoice line");if(manualDiscount.signum()<0||discountedBase.signum()<0)bad("Manual Discount Amount cannot be negative or exceed the PO line value after percentage discount");if(scheme.compareTo(discountedBase)>0)bad("Scheme amount cannot exceed the PO line value after percentage and manual discounts");
   if(rid!=null){BigDecimal available=remaining.get(medicine);if(available==null)bad("Every PO medicine must exist on the approved requisition");if(q.compareTo(available)>0)bad("PO quantity exceeds the remaining approved requisition quantity for medicine "+medicine);}
   else if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active)",medicine,b))bad("Select an active medicine in the current business");
  }
  long id=db.queryForObject("INSERT INTO pharmacy_purchase_orders(business_id,branch_id,supplier_id,requisition_id,order_number,order_date,expected_delivery_date,terms_conditions,created_by) VALUES(?,?,?,?,?,COALESCE(?,CURRENT_DATE),?,?,?) RETURNING id",Long.class,b,br,supplier,rid,no,date(body.get("orderDate")),date(body.get("expectedDeliveryDate")),str(body,"termsConditions"),actor);
  for(Object x:orderLines){Map<String,Object> l=map(x);BigDecimal q=positive(l,"quantity"),free=resolveSchemeFreeQuantity(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),q,dec(l,"freeQuantity"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),rate=positive(l,"ptr"),discount=resolveSchemePercent(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),dec(l,"discountPct"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),scheme=resolveFixedSchemeAmount(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),q,dec(l,"schemeAmount"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),gst=dec(l,"gstRate");if(free.signum()<0||discount.signum()<0||discount.compareTo(new BigDecimal("100"))>0||scheme.signum()<0||gst.signum()<0||gst.compareTo(new BigDecimal("100"))>0)bad("Invalid free quantity, discount, scheme or GST");BigDecimal manualDiscount=dec(l,"discountAmount").setScale(2,java.math.RoundingMode.HALF_UP),gross=q.multiply(rate).setScale(2,java.math.RoundingMode.HALF_UP),percentageDiscount=gross.multiply(discount).movePointLeft(2).setScale(2,java.math.RoundingMode.HALF_UP),discountedBase=gross.subtract(percentageDiscount).subtract(manualDiscount);if(!str(l,"schemeCode").isBlank()&&manualDiscount.signum()>0)bad("Manual Discount Amount cannot be combined with a supplier scheme on the same invoice line");if(manualDiscount.signum()<0||discountedBase.signum()<0)bad("Manual Discount Amount cannot be negative or exceed the PO line value after percentage discount");if(scheme.compareTo(discountedBase)>0)bad("Scheme amount cannot exceed the PO line value after percentage and manual discounts");BigDecimal total=discountedBase.subtract(scheme).multiply(BigDecimal.ONE.add(gst.movePointLeft(2)));db.update("INSERT INTO pharmacy_purchase_order_lines(order_id,medicine_id,ordered_quantity,free_quantity,outstanding_quantity,ptr,pts,discount_pct,discount_amount,scheme_code,scheme_amount,gst_rate,line_total,batch_number,scheme_promotion_source_snapshot) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",id,num(l,"medicineId"),q,free,q,rate,dec(l,"pts"),discount,manualDiscount,str(l,"schemeCode"),scheme,gst,total,str(l,"batchNumber"),schemePromotionSource(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)));}
  db.update("UPDATE pharmacy_purchase_orders SET subtotal=x.sub,discount_total=x.dis,tax_total=x.tax,expected_total=x.total,status='DRAFT' FROM (SELECT COALESCE(SUM(ordered_quantity*ptr),0) sub,COALESCE(SUM(ordered_quantity*ptr*discount_pct/100+discount_amount+scheme_amount),0) dis,COALESCE(SUM(line_total),0)-COALESCE(SUM(ordered_quantity*ptr*(1-discount_pct/100)-discount_amount-scheme_amount),0) tax,COALESCE(SUM(line_total),0) total FROM pharmacy_purchase_order_lines WHERE order_id=?) x WHERE id=?",id,id);
  audit(b,br,"PURCHASE_ORDER",id,"CREATED",actor,null,body,null);return order(id,b,br);
 }
 @PostMapping("/orders/{id}/submit") @Transactional public Map<String,Object> submitOrder(HttpServletRequest req,@PathVariable long id){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  Map<String,Object> before=order(id,b,br);
  int n=db.update("UPDATE pharmacy_purchase_orders SET status='PENDING_APPROVAL',updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=? AND status IN ('DRAFT','RETURNED') AND EXISTS(SELECT 1 FROM pharmacy_purchase_order_lines l WHERE l.order_id=pharmacy_purchase_orders.id)",id,b,br);
  if(n!=1)conflict("Only a non-empty draft or returned purchase order in the active branch can be submitted");
  Map<String,Object> after=order(id,b,br);audit(b,br,"PURCHASE_ORDER",id,"SUBMITTED",auth.userId(req),before,after,null);return after;
 }
 @PostMapping("/orders/{id}/approve") @Transactional public Map<String,Object> approveOrder(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  String decision=str(body,"decision").trim().toUpperCase(java.util.Locale.ROOT);if(decision.isBlank())decision=Boolean.FALSE.equals(body.get("approve"))?"REJECT":"APPROVE";if(!Set.of("APPROVE","REJECT","RETURN").contains(decision))bad("PO decision must be APPROVE, REJECT or RETURN");String decisionReason=str(body,"reason").trim();if(!"APPROVE".equals(decision)&&decisionReason.isBlank())bad("A reason is required for rejection or return for correction");String nextStatus=switch(decision){case "APPROVE"->"APPROVED";case "REJECT"->"REJECTED";default->"RETURNED";};
  Map<String,Object> before=order(id,b,br);
  int n=db.update("UPDATE pharmacy_purchase_orders SET status=?,approved_by=?,approved_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=? AND status='PENDING_APPROVAL'",nextStatus,auth.userId(req),id,b,br);
  if(n!=1)conflict("Only pending purchase orders can be decided");
  Map<String,Object> after=order(id,b,br);audit(b,br,"PURCHASE_ORDER",id,nextStatus,auth.userId(req),before,after,decisionReason.isBlank()?null:decisionReason);return after;
 }
 @GetMapping("/orders/{id}/history") public List<Map<String,Object>> orderHistory(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_orders WHERE id=? AND business_id=? AND branch_id=?)",id,b,br))bad("Purchase order not found in the active branch");return db.queryForList("SELECT a.*,u.username AS actor_name FROM pharmacy_procurement_audit a LEFT JOIN app_users u ON u.id=a.actor_id WHERE a.entity_type='PURCHASE_ORDER' AND a.entity_id=? AND a.business_id=? AND a.branch_id=? ORDER BY a.created_at,a.id",id,b,br);}
 @GetMapping("/orders/{id}") public Map<String,Object> getOrder(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);return order(id,auth.businessId(req),auth.activeBranch(req));}
 @GetMapping("/grns") public List<Map<String,Object>> listGrns(HttpServletRequest req){auth.requirePage(req,PAGE);return db.queryForList("SELECT g.*,o.order_number,g.supplier_id,s.supplier_name FROM pharmacy_goods_receipts g LEFT JOIN pharmacy_purchase_orders o ON o.id=g.order_id JOIN pharmacy_suppliers s ON s.id=g.supplier_id WHERE g.business_id=? AND g.branch_id=? ORDER BY g.created_at DESC",auth.businessId(req),auth.activeBranch(req));}
 @GetMapping("/payments") public List<Map<String,Object>> listPayments(HttpServletRequest req){auth.requirePage(req,PAGE);return db.queryForList("SELECT p.*,s.supplier_name FROM pharmacy_supplier_payment_vouchers p JOIN pharmacy_suppliers s ON s.id=p.supplier_id WHERE p.business_id=? AND p.branch_id=? ORDER BY p.created_at DESC",auth.businessId(req),auth.activeBranch(req));}
 // New GRNs must retain explicit PO-header/line or supplier-invoice-header/line lineage.
  @PostMapping("/grns") @Transactional public Map<String,Object> createGrn(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  String sourceType=required(body,"sourceType").toUpperCase(java.util.Locale.ROOT);
  if(!Set.of("PO","DIRECT_INVOICE").contains(sourceType))bad("GRN source type must be PO or DIRECT_INVOICE");
  String coldChainStatus=str(body,"coldChainStatus").trim().toUpperCase(java.util.Locale.ROOT);
  if(coldChainStatus.isBlank())coldChainStatus="NOT_APPLICABLE";
  if(!Set.of("NOT_APPLICABLE","MAINTAINED","BREACHED","PENDING_VERIFICATION").contains(coldChainStatus))bad("Cold-chain status must be NOT_APPLICABLE, MAINTAINED, BREACHED or PENDING_VERIFICATION");
  Long order=nullableLong(body.get("orderId")),invoiceId=nullableLong(body.get("supplierInvoiceId"));long supplier=num(body,"supplierId");
  if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=? AND active)",b,supplier,br))bad("Supplier is not active for the current branch");
  if("PO".equals(sourceType)){
   if(order==null||invoiceId!=null)bad("PO source requires a purchase order and cannot reference a supplier invoice");
   if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_orders WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=? AND status IN ('APPROVED','PARTIALLY_RECEIVED'))",order,supplier,b,br))bad("Select an approved order for this supplier with outstanding quantities");
  }else{
   if(order!=null||invoiceId==null)bad("Direct-invoice source requires a supplier invoice and cannot reference a purchase order");
   if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoices WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=? AND intake_status IN ('DRAFT','REVIEW'))",invoiceId,supplier,b,br))bad("Select an editable supplier invoice for this supplier and active branch");
  }
  List<?> items=(List<?>)body.getOrDefault("lines",List.of());if(items.isEmpty())bad("At least one receipt line is required");
  java.util.Set<Long> sourceLines=new java.util.HashSet<>();
  for(Object x:items){Map<String,Object> l=map(x);Long line=nullableLong(l.get("orderLineId")),invoiceLine=nullableLong(l.get("supplierInvoiceLineId"));
   if("PO".equals(sourceType)){if(line==null||invoiceLine!=null)bad("PO source requires a purchase-order line on every GRN line");if(!sourceLines.add(line))bad("A purchase-order line can appear only once in a GRN");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_order_lines WHERE id=? AND order_id=?)",line,order))bad("Every GRN line must belong to the selected purchase order");}
   else{if(invoiceLine==null||line!=null)bad("Direct-invoice source requires a supplier-invoice line on every GRN line");if(!sourceLines.add(invoiceLine))bad("A supplier-invoice line can appear only once in a GRN");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_lines WHERE id=? AND purchase_id=?)",invoiceLine,invoiceId))bad("Every GRN line must belong to the selected supplier invoice");}
  }
  int year=java.time.LocalDate.now().getYear();
  db.update("INSERT INTO pharmacy_grn_number_counters(branch_id,grn_year,last_number) VALUES(?,?,0) ON CONFLICT(branch_id,grn_year) DO NOTHING",br,year);
  long serial=db.queryForObject("UPDATE pharmacy_grn_number_counters SET last_number=last_number+1 WHERE branch_id=? AND grn_year=? RETURNING last_number",Long.class,br,year);
  String grnNumber=String.format(java.util.Locale.ROOT,"GRN-BR%02d-%d-%06d",br,year,serial);
  long id=db.queryForObject("INSERT INTO pharmacy_goods_receipts(business_id,branch_id,source_type,order_id,supplier_invoice_id,supplier_id,grn_number,status,supplier_document_name,supplier_document_path,cold_chain_status,received_by,inspection_notes) VALUES(?,?,?,?,?,?,?,'PENDING_INSPECTION',?,?,?,?,?) RETURNING id",Long.class,b,br,sourceType,order,invoiceId,supplier,grnNumber,str(body,"supplierDocumentName"),attachmentPath(body.get("supplierDocumentAttachmentId"),b,br,"SUPPLIER_DOCUMENT"),coldChainStatus,actor,str(body,"inspectionNotes"));
  boolean hasColdChainControlledMedicine=false;
   for(Object x:items){Map<String,Object> l=map(x);Long line=nullableLong(l.get("orderLineId"));long medicine;BigDecimal rate,remaining=BigDecimal.ZERO;
   Long invoiceLine=nullableLong(l.get("supplierInvoiceLineId"));
   if("PO".equals(sourceType)){Map<String,Object> ol=db.queryForMap("SELECT pol.medicine_id,pol.ptr,pol.ordered_quantity,pol.received_quantity,pol.rejected_quantity,COALESCE((SELECT SUM(gl.received_quantity) FROM pharmacy_goods_receipt_lines gl JOIN pharmacy_goods_receipts gh ON gh.id=gl.grn_id WHERE gl.order_line_id=pol.id AND gh.status='PENDING_INSPECTION'),0) AS pending_received FROM pharmacy_purchase_order_lines pol WHERE pol.id=? AND pol.order_id=? FOR UPDATE",line,order);medicine=((Number)ol.get("medicine_id")).longValue();rate=(BigDecimal)ol.get("ptr");remaining=((BigDecimal)ol.get("ordered_quantity")).subtract((BigDecimal)ol.get("received_quantity")).subtract((BigDecimal)ol.get("rejected_quantity")).subtract((BigDecimal)ol.get("pending_received"));}
   else{Map<String,Object> il=db.queryForMap("SELECT medicine_id,purchase_rate,quantity,free_quantity FROM pharmacy_purchase_lines WHERE id=? AND purchase_id=? FOR UPDATE",invoiceLine,invoiceId);medicine=((Number)il.get("medicine_id")).longValue();rate=(BigDecimal)il.get("purchase_rate");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active=TRUE)",medicine,b))bad("Supplier invoice line medicine is not active in the current business");BigDecimal previouslyReceived=db.queryForObject("SELECT COALESCE(SUM(l.received_quantity),0) FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts g ON g.id=l.grn_id WHERE l.supplier_invoice_line_id=? AND g.business_id=? AND g.branch_id=? AND g.status IN ('PENDING_INSPECTION','POSTED')",BigDecimal.class,invoiceLine,b,br);remaining=((BigDecimal)il.get("quantity")).subtract(previouslyReceived).max(BigDecimal.ZERO);}
   boolean coldChainControlled=exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND cold_chain_required=TRUE)",medicine,b);hasColdChainControlledMedicine|=coldChainControlled;
    if(coldChainControlled&&"NOT_APPLICABLE".equals(coldChainStatus))bad("Cold-chain controlled medicines require an explicit maintained, breached or pending-verification status");
   BigDecimal received=positive(l,"receivedQuantity"),rejected=dec(l,"rejectedQuantity"),damaged=dec(l,"damagedQuantity"),free=dec(l,"freeQuantity"),shortQty=dec(l,"shortQuantity"),excess=dec(l,"excessQuantity"),mrp=dec(l,"mrp");
   if(rejected.signum()<0||damaged.signum()<0||free.signum()<0||shortQty.signum()<0||excess.signum()<0||mrp.signum()<0)bad("Receipt quantities and MRP cannot be negative");
   BigDecimal accepted=received.subtract(damaged).subtract(rejected);if(accepted.signum()<0)bad("Rejected and damaged quantities cannot exceed received quantity");
   if(order!=null||"DIRECT_INVOICE".equals(sourceType)){BigDecimal expectedShort=remaining.subtract(received).max(BigDecimal.ZERO),expectedExcess=received.subtract(remaining).max(BigDecimal.ZERO);if(shortQty.compareTo(expectedShort)!=0)bad("Short quantity must equal the outstanding source-line quantity not received");if(excess.compareTo(expectedExcess)!=0)bad("Excess quantity must equal the amount received above the outstanding source-line quantity");}
   if("DIRECT_INVOICE".equals(sourceType)){Map<String,Object> invoiceLineData=db.queryForMap("SELECT quantity,free_quantity FROM pharmacy_purchase_lines WHERE id=? AND purchase_id=?",invoiceLine,invoiceId);BigDecimal invoiceFree=(BigDecimal)invoiceLineData.get("free_quantity");BigDecimal previousFree=db.queryForObject("SELECT COALESCE(SUM(l.free_quantity),0) FROM pharmacy_goods_receipt_lines l JOIN pharmacy_goods_receipts g ON g.id=l.grn_id WHERE l.supplier_invoice_line_id=? AND g.business_id=? AND g.branch_id=? AND g.status IN ('PENDING_INSPECTION','POSTED')",BigDecimal.class,invoiceLine,b,br);if(free.add(previousFree).compareTo(invoiceFree)>0)bad("Free quantity received across GRNs cannot exceed the linked supplier-invoice line free quantity");}
    if("PO".equals(sourceType)){Map<String,Object> orderFree=db.queryForMap("SELECT pol.free_quantity,COALESCE((SELECT SUM(gl.free_quantity-gl.reversed_free_quantity) FROM pharmacy_goods_receipt_lines gl JOIN pharmacy_goods_receipts gh ON gh.id=gl.grn_id WHERE gl.order_line_id=pol.id AND gh.business_id=? AND gh.branch_id=? AND gh.status IN (\'PENDING_INSPECTION\',\'POSTED\')),0) AS previously_received_free FROM pharmacy_purchase_order_lines pol WHERE pol.id=? AND pol.order_id=?",b,br,line,order);if(free.add((BigDecimal)orderFree.get("previously_received_free")).compareTo((BigDecimal)orderFree.get("free_quantity"))>0)bad("Free quantity received across GRNs cannot exceed the linked purchase-order line free quantity");}
   if(Boolean.TRUE.equals(l.get("wrongMedicine"))&&accepted.signum()>0)accepted=BigDecimal.ZERO;
   db.update("INSERT INTO pharmacy_goods_receipt_lines(grn_id,order_line_id,supplier_invoice_line_id,purchase_rate,medicine_id,barcode,batch_number,manufacturing_date,expiry_date,mrp,received_quantity,free_quantity,damaged_quantity,short_quantity,excess_quantity,wrong_medicine,rejected_quantity,accepted_quantity,photo_paths,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",id,line,invoiceLine,rate,medicine,str(l,"barcode"),str(l,"batchNumber"),date(l.get("manufacturingDate")),date(l.get("expiryDate")),mrp,received,free,damaged,shortQty,excess,Boolean.TRUE.equals(l.get("wrongMedicine")),rejected,accepted,attachmentPaths(l.get("photoPaths"),b,br),str(l,"notes"));
  }
  if(("BREACHED".equals(coldChainStatus)||"PENDING_VERIFICATION".equals(coldChainStatus))&&!hasColdChainControlledMedicine)bad("Cold-chain hold status requires at least one cold-chain-controlled medicine on the GRN");
   audit(b,br,"GRN",id,"CREATED",actor,null,body,null);return grn(id,b,br);
 }
 @GetMapping("/grns/{id}") public Map<String,Object> getGrn(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);return grn(id,auth.businessId(req),auth.activeBranch(req));}
 @GetMapping("/grns/{id}/history") public List<Map<String,Object>> grnHistory(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=?)",id,b,br))bad("Goods receipt not found in the active branch");return db.queryForList("SELECT a.*,u.username AS actor_name FROM pharmacy_procurement_audit a LEFT JOIN app_users u ON u.id=a.actor_id WHERE a.entity_type='GRN' AND a.entity_id=? AND a.business_id=? AND a.branch_id=? ORDER BY a.created_at,a.id",id,b,br);}

 @PostMapping("/invoices") @Transactional public Map<String,Object> createPurchaseInvoice(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");return savePurchaseInvoice(req,null,body);
 }
 @PutMapping("/invoices/{id}") @Transactional public Map<String,Object> updatePurchaseInvoice(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");return savePurchaseInvoice(req,id,body);
 }
 /** Creates an invoice, or replaces the contents of an unposted one. Both use the same validation and calculation. */
 private Map<String,Object> savePurchaseInvoice(HttpServletRequest req,Long editId,Map<String,Object> body){
  long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  Map<String,Object> current=null,beforeState=null;List<Long> linkedGrns=List.of();String editReason=null;final long excludeInvoiceId=editId==null?-1L:editId;
  if(editId!=null){
   editReason=required(body,"reason");if(editReason.length()>500)bad("Edit reason must be 500 characters or fewer");
   linkedGrns=db.queryForList("SELECT g.id FROM pharmacy_goods_receipts g WHERE g.id IN (SELECT x.grn_id FROM pharmacy_purchase_invoice_grns x WHERE x.purchase_invoice_id=? AND x.business_id=? AND x.branch_id=?) ORDER BY g.id FOR UPDATE",Long.class,editId,b,br);
   List<Map<String,Object>> found=db.queryForList("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",editId,b,br);
   if(found.isEmpty())bad("Purchase invoice not found in the active branch");current=found.get(0);
   if(!Set.of("DRAFT","REVIEW").contains(String.valueOf(current.get("intake_status"))))conflict("Only draft or review invoices can be edited. Posted and cancelled invoices cannot be changed");
   beforeState=purchaseInvoice(editId,b,br);
  }
  long supplier=num(body,"supplierId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=? AND active)",b,supplier,br))bad("Supplier is not active for the current branch");
  db.queryForObject("SELECT id FROM pharmacy_suppliers WHERE id=? AND business_id=? FOR UPDATE",Long.class,supplier,b);
  Map<String,Object> supplierMaster=db.queryForMap("SELECT drug_license_number,licence_type,licence_valid_from,licence_valid_to FROM pharmacy_suppliers WHERE id=? AND business_id=?",supplier,b);
  String invoiceNo=required(body,"supplierInvoiceNumber");if(invoiceNo.length()>40)bad("Supplier invoice number must be 40 characters or fewer");Date invoiceDate;
  try{invoiceDate=date(body.get("invoiceDate"));}catch(RuntimeException invalidDate){bad("Invoice date must be a valid calendar date in YYYY-MM-DD format");return Map.of();}
  if(invoiceDate==null)bad("Invoice date is required");
  String supplierGstin=str(body,"supplierGstin").toUpperCase(java.util.Locale.ROOT).replaceAll("\\s+","");
  if(!supplierGstin.isBlank()&&!supplierGstin.matches("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$"))bad("Supplier GSTIN is not a valid 15-character GSTIN");
  List<?> items=(List<?>)body.getOrDefault("lines",List.of());if(items.isEmpty())bad("At least one invoice medicine line is required");
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoices WHERE id<>? AND supplier_id=? AND business_id=? AND intake_status<>'CANCELLED' AND UPPER(REGEXP_REPLACE(supplier_invoice_number,'\\s+','','g'))=UPPER(REGEXP_REPLACE(?,'\\s+','','g')) AND EXTRACT(YEAR FROM (invoice_date-INTERVAL '3 months'))=EXTRACT(YEAR FROM (CAST(? AS DATE)-INTERVAL '3 months')))",excludeInvoiceId,supplier,b,invoiceNo,invoiceDate))conflict(DUPLICATE_INVOICE);
  if(isTrue(body.get("reverseCharge")))bad(REVERSE_CHARGE_UNSUPPORTED);
  String invoiceKind=str(body,"invoiceKind").isBlank()?"TAX_INVOICE":str(body,"invoiceKind").trim().toUpperCase(java.util.Locale.ROOT);if(!INVOICE_KINDS.contains(invoiceKind))bad(INVOICE_KIND_UNSUPPORTED);
  String placeText=str(body,"placeOfSupply").trim(),placeCode=InvoiceTaxRules.stateCode(placeText);if(!placeText.isBlank()&&placeCode==null)bad("Place of supply must be a valid Indian state or union territory");
  String placeOfSupply=placeCode==null?"":InvoiceTaxRules.stateName(placeCode);
  Boolean expectedInterState=InvoiceTaxRules.interState(supplierGstin,placeOfSupply);boolean interStateGiven=body.get("interState")!=null&&!String.valueOf(body.get("interState")).isBlank();
  if(expectedInterState!=null&&interStateGiven&&expectedInterState!=isTrue(body.get("interState")))bad(expectedInterState?"Supplier state "+InvoiceTaxRules.stateName(InvoiceTaxRules.stateCode(supplierGstin.substring(0,2)))+" and place of supply "+placeOfSupply+" are different, so the invoice must use IGST":"Supplier state and place of supply are both "+placeOfSupply+", so the invoice must use CGST and SGST");
  Long po=editId!=null&&!body.containsKey("purchaseOrderId")?nullableLong(current.get("purchase_order_id")):nullableLong(body.get("purchaseOrderId"));if(po!=null&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_orders WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=?)",po,supplier,b,br))bad("Purchase order must belong to the selected supplier and active branch");
  BigDecimal subtotal=BigDecimal.ZERO,discountTotal=BigDecimal.ZERO,taxTotal=BigDecimal.ZERO,lineAmountTotal=BigDecimal.ZERO;List<Map<String,Object>> lines=new java.util.ArrayList<>();
  final java.math.RoundingMode currencyRounding=java.math.RoundingMode.HALF_UP;boolean interState=expectedInterState!=null?expectedInterState:isTrue(body.get("interState"));
  for(Object raw:items){Map<String,Object> l=map(raw);long med=num(l,"medicineId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active)",med,b))bad("Select an active medicine from this business");BigDecimal qty=positive(l,"quantity"),rate=dec(l,"purchaseRate"),discountPct=po==null?resolveSchemePercent(b,supplier,med,str(l,"schemeCode"),dec(l,"discountPct"),invoiceDate):resolveInvoicePercentDiscount(b,br,po,med,dec(l,"discountPct")),discountAmount=po==null?dec(l,"discountAmount").setScale(2,currencyRounding):resolveInvoiceManualDiscountAmount(b,br,po,med,qty,dec(l,"discountAmount").setScale(2,currencyRounding),excludeInvoiceId),scheme=po==null?resolveFixedSchemeAmount(b,supplier,med,str(l,"schemeCode"),qty,dec(l,"schemeAmount"),po==null?invoiceDate:db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,po)):resolveInvoiceFixedSchemeAmount(b,br,po,med,qty,str(l,"schemeCode"),dec(l,"schemeAmount"),excludeInvoiceId),gst=dec(l,"gstRate");if(!str(l,"schemeCode").isBlank()&&discountAmount.signum()>0)bad("Manual Discount Amount cannot be combined with a supplier scheme on the same invoice line");if(rate.signum()<0||discountPct.signum()<0||discountPct.compareTo(new BigDecimal("100"))>0||discountAmount.signum()<0||scheme.signum()<0||gst.signum()<0||gst.compareTo(new BigDecimal("100"))>0)bad("Invalid invoice line rate, discount, scheme or GST");BigDecimal gross=qty.multiply(rate).setScale(2,currencyRounding),percentageDiscount=gross.multiply(discountPct).movePointLeft(2).setScale(2,currencyRounding);if(percentageDiscount.add(discountAmount).add(scheme).compareTo(gross)>0)bad("Combined percentage, fixed and scheme discounts cannot exceed the invoice line value");BigDecimal discount=percentageDiscount.add(discountAmount).add(scheme).setScale(2,currencyRounding),taxable=gross.subtract(discount).setScale(2,currencyRounding);BigDecimal cgst=interState?BigDecimal.ZERO.setScale(2):taxable.multiply(gst).movePointLeft(2).divide(new BigDecimal("2"),2,currencyRounding),sgst=interState?BigDecimal.ZERO.setScale(2):taxable.multiply(gst).movePointLeft(2).divide(new BigDecimal("2"),2,currencyRounding),igst=interState?taxable.multiply(gst).movePointLeft(2).setScale(2,currencyRounding):BigDecimal.ZERO.setScale(2),tax=cgst.add(sgst).add(igst).setScale(2,currencyRounding),amount=taxable.add(tax).setScale(2,currencyRounding);subtotal=subtotal.add(gross);discountTotal=discountTotal.add(discount);taxTotal=taxTotal.add(tax);lineAmountTotal=lineAmountTotal.add(amount);Map<String,Object> line=new java.util.LinkedHashMap<>();line.put("lineId",nullableLong(l.get("id")));line.put("medicineId",med);line.put("batchNumber",str(l,"batchNumber"));line.put("expiryDate",date(l.get("expiryDate")));line.put("quantity",qty);line.put("freeQuantity",po==null?resolveSchemeFreeQuantity(b,supplier,med,str(l,"schemeCode"),qty,dec(l,"freeQuantity"),invoiceDate):resolveInvoiceFreeQuantity(b,br,po,med,qty,dec(l,"freeQuantity"),excludeInvoiceId));line.put("purchaseRate",rate);line.put("mrp",dec(l,"mrp"));line.put("discountPct",discountPct);line.put("discountAmount",discountAmount);line.put("schemeAmount",scheme);line.put("schemeCode",str(l,"schemeCode"));line.put("schemePromotionSource",po==null?schemePromotionSource(b,supplier,med,str(l,"schemeCode"),invoiceDate):invoiceSchemePromotionSource(b,br,po,med));line.put("gstRate",gst);line.put("hsnCode",str(l,"hsnCode"));line.put("taxable",taxable);line.put("tax",tax);line.put("cgst",cgst);line.put("sgst",sgst);line.put("igst",igst);line.put("amount",amount);lines.add(line);}
  BigDecimal freight=dec(body,"freightAmount").setScale(2,currencyRounding),other=dec(body,"otherLandedCost").setScale(2,currencyRounding);if(freight.signum()<0||other.signum()<0)bad("Landed-cost charges cannot be negative");
  BigDecimal freightGst=dec(body,"freightGstRate"),otherGst=dec(body,"otherLandedCostGstRate"),hundred=new BigDecimal("100");if(freightGst.signum()<0||otherGst.signum()<0||freightGst.compareTo(hundred)>0||otherGst.compareTo(hundred)>0)bad("GST % on freight and other charges must be between 0 and 100");
  BigDecimal chargesHalf=interState?BigDecimal.ZERO.setScale(2):freight.multiply(freightGst).divide(new BigDecimal("200"),2,currencyRounding).add(other.multiply(otherGst).divide(new BigDecimal("200"),2,currencyRounding)),chargesIgst=interState?freight.multiply(freightGst).divide(hundred,2,currencyRounding).add(other.multiply(otherGst).divide(hundred,2,currencyRounding)):BigDecimal.ZERO.setScale(2),chargesTax=chargesHalf.add(chargesHalf).add(chargesIgst);
  taxTotal=taxTotal.add(chargesTax);BigDecimal calculatedGrand=lineAmountTotal.add(freight).add(other).add(chargesTax).setScale(2,currencyRounding);
  BigDecimal supplierDeclared=dec(body,"supplierDeclaredGrandTotal");if(!body.containsKey("supplierDeclaredGrandTotal")||supplierDeclared.signum()<0)bad("Supplier-declared invoice grand total is required and cannot be negative");BigDecimal declaredRounded=supplierDeclared.setScale(2,currencyRounding),roundOff=declaredRounded.subtract(calculatedGrand).setScale(2,currencyRounding);if(roundOff.abs().compareTo(new BigDecimal("0.50"))>0)bad("Supplier-declared invoice total differs from calculated line, tax and landed-cost amounts by more than the permitted ₹0.50 round-off. Calculated ₹"+calculatedGrand+", declared ₹"+declaredRounded);BigDecimal grand=calculatedGrand.add(roundOff).setScale(2,currencyRounding);
  Long attachment=nullableLong(body.get("invoiceAttachmentId"));String filePath=attachmentPath(attachment,b,br,"SUPPLIER_DOCUMENT");
  long id;
  try{
   if(editId==null)id=db.queryForObject("INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date,invoice_file_name,invoice_file_path,intake_status,subtotal,discount_total,tax_total,grand_total,notes,business_id,branch_id,purchase_order_id,freight_amount,other_landed_cost,round_off_amount,supplier_declared_grand_total,supplier_gstin_snapshot,supplier_drug_license_snapshot,supplier_licence_type_snapshot,supplier_licence_valid_from_snapshot,supplier_licence_valid_to_snapshot,invoice_kind,place_of_supply,reverse_charge,freight_gst_rate,other_landed_cost_gst_rate,charges_cgst_amount,charges_sgst_amount,charges_igst_amount,created_by,price_set_by) VALUES(?,?,?,?,?,'DRAFT',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,FALSE,?,?,?,?,?,?,?) RETURNING id",Long.class,supplier,invoiceNo,invoiceDate,str(body,"invoiceFileName"),filePath,subtotal,discountTotal,taxTotal,grand,str(body,"notes"),b,br,po,freight,other,roundOff,declaredRounded,supplierGstin,supplierMaster.get("drug_license_number"),supplierMaster.get("licence_type"),supplierMaster.get("licence_valid_from"),supplierMaster.get("licence_valid_to"),invoiceKind,placeOfSupply,freightGst,otherGst,chargesHalf,chargesHalf,chargesIgst,actor,actor);
   else{
    id=editId;boolean supplierChanged=supplier!=((Number)current.get("supplier_id")).longValue();
    if(supplierChanged&&exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts WHERE supplier_invoice_id=? AND status NOT IN ('REJECTED','REVERSED','CANCELLED'))",id))conflict("The supplier cannot be changed because goods have already been received against this invoice. Reject or reverse that GRN first");
    db.update("DELETE FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=? AND business_id=? AND branch_id=?",id,b,br);
    db.update("DELETE FROM pharmacy_purchase_invoice_grns WHERE purchase_invoice_id=? AND business_id=? AND branch_id=?",id,b,br);
    db.update("UPDATE pharmacy_purchase_invoices SET supplier_id=?,supplier_invoice_number=?,invoice_date=?,invoice_file_name=COALESCE(NULLIF(?,''),invoice_file_name),invoice_file_path=COALESCE(?,invoice_file_path),subtotal=?,discount_total=?,tax_total=?,grand_total=?,notes=?,purchase_order_id=?,freight_amount=?,other_landed_cost=?,round_off_amount=?,supplier_declared_grand_total=?,supplier_gstin_snapshot=?,invoice_kind=?,place_of_supply=?,reverse_charge=FALSE,freight_gst_rate=?,other_landed_cost_gst_rate=?,charges_cgst_amount=?,charges_sgst_amount=?,charges_igst_amount=?,price_approval_status=NULL,price_approval_by=NULL,price_approval_at=NULL,price_approval_reason=NULL,last_edited_by=?,last_edited_at=CURRENT_TIMESTAMP WHERE id=?",supplier,invoiceNo,invoiceDate,str(body,"invoiceFileName"),filePath,subtotal,discountTotal,taxTotal,grand,str(body,"notes"),po,freight,other,roundOff,declaredRounded,supplierGstin,invoiceKind,placeOfSupply,freightGst,otherGst,chargesHalf,chargesHalf,chargesIgst,actor,id);
    if(supplierChanged)db.update("UPDATE pharmacy_purchase_invoices SET supplier_drug_license_snapshot=?,supplier_licence_type_snapshot=?,supplier_licence_valid_from_snapshot=?,supplier_licence_valid_to_snapshot=? WHERE id=?",supplierMaster.get("drug_license_number"),supplierMaster.get("licence_type"),supplierMaster.get("licence_valid_from"),supplierMaster.get("licence_valid_to"),id);
   }
  }catch(org.springframework.dao.DataIntegrityViolationException ex){if(String.valueOf(ex.getMessage()).contains("uq_f225_purchase_invoice_supplier_number_year")){conflict(DUPLICATE_INVOICE);}throw ex;}
  saveInvoiceLines(id,lines,editId!=null,actor,po);
  if(body.containsKey("ocrPayload")){
   db.update("UPDATE pharmacy_purchase_invoices SET ocr_payload=?::jsonb,ocr_reviewed_at=CURRENT_TIMESTAMP,intake_status='REVIEW' WHERE id=? AND business_id=? AND branch_id=?",json(body.get("ocrPayload")),id,b,br);
  }
  if(editId==null){audit(b,br,"PURCHASE_INVOICE",id,"CREATED",actor,null,body,null);return purchaseInvoice(id,b,br);}
  for(Long grnId:linkedGrns)if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts g JOIN pharmacy_purchase_invoices i ON i.id=? WHERE g.id=? AND g.status='POSTED' AND g.supplier_id=i.supplier_id AND (i.purchase_order_id IS NULL OR i.purchase_order_id=g.order_id))",id,grnId))matchInvoiceToGrn(id,grnId,b,br,actor);
  Map<String,Object> afterState=purchaseInvoice(id,b,br);audit(b,br,"PURCHASE_INVOICE",id,"EDITED",actor,beforeState,afterState,editReason);return afterState;
 }
 private void saveInvoiceLines(long id,List<Map<String,Object>> lines,boolean editing,UUID actor,Long po){
  Map<Long,Map<String,Object>> existing=new java.util.LinkedHashMap<>();
  if(editing)for(Map<String,Object> row:db.queryForList("SELECT pl.id,pl.medicine_id,pl.purchase_rate,(SELECT COUNT(*) FROM pharmacy_goods_receipt_lines gl WHERE gl.supplier_invoice_line_id=pl.id) AS receipt_lines,COALESCE((SELECT SUM(gl.accepted_quantity) FROM pharmacy_goods_receipt_lines gl JOIN pharmacy_goods_receipts g ON g.id=gl.grn_id WHERE gl.supplier_invoice_line_id=pl.id AND g.status IN ('PENDING_INSPECTION','POSTED')),0) AS received FROM pharmacy_purchase_lines pl WHERE pl.purchase_id=? ORDER BY pl.id FOR UPDATE OF pl",id))existing.put(((Number)row.get("id")).longValue(),row);
  java.util.Set<String> ratesBefore=new java.util.HashSet<>(),ratesAfter=new java.util.HashSet<>();for(Map<String,Object> row:existing.values())ratesBefore.add(row.get("medicine_id")+"@"+((BigDecimal)row.get("purchase_rate")).stripTrailingZeros().toPlainString());
  java.util.Set<Long> kept=new java.util.HashSet<>();
  for(Map<String,Object> l:lines){Long lineId=(Long)l.get("lineId");if(!editing||lineId==null)continue;
   Map<String,Object> old=existing.get(lineId);if(old==null||!kept.add(lineId))bad("An invoice line in this edit does not belong to the invoice or appears twice");
   if(((Number)old.get("receipt_lines")).intValue()>0&&((Number)old.get("medicine_id")).longValue()!=((Number)l.get("medicineId")).longValue())conflict("A medicine cannot be changed after goods were received against its invoice line");
   if(((BigDecimal)l.get("quantity")).compareTo((BigDecimal)old.get("received"))<0)conflict("Billed quantity cannot be less than the quantity already accepted against this invoice line. Reverse the GRN first");
  }
  for(Map<String,Object> old:existing.values()){long oldId=((Number)old.get("id")).longValue();if(kept.contains(oldId))continue;if(((Number)old.get("receipt_lines")).intValue()>0)conflict("An invoice line with a goods receipt cannot be removed");db.update("DELETE FROM pharmacy_purchase_lines WHERE id=? AND purchase_id=?",oldId,id);}
  for(Map<String,Object> l:lines){Long lineId=editing?(Long)l.get("lineId"):null;ratesAfter.add(l.get("medicineId")+"@"+((BigDecimal)l.get("purchaseRate")).stripTrailingZeros().toPlainString());
   if(lineId==null)db.update("INSERT INTO pharmacy_purchase_lines(purchase_id,medicine_id,batch_number,expiry_date,quantity,free_quantity,purchase_rate,mrp,discount_pct,discount_amount,gst_rate,line_total,hsn_code,scheme_amount,taxable_value,cgst_amount,sgst_amount,igst_amount,amount,scheme_code,scheme_promotion_source_snapshot) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",id,l.get("medicineId"),l.get("batchNumber"),l.get("expiryDate"),l.get("quantity"),l.get("freeQuantity"),l.get("purchaseRate"),l.get("mrp"),l.get("discountPct"),l.get("discountAmount"),l.get("gstRate"),l.get("amount"),l.get("hsnCode"),l.get("schemeAmount"),l.get("taxable"),l.get("cgst"),l.get("sgst"),l.get("igst"),l.get("amount"),l.get("schemeCode"),l.get("schemePromotionSource"));
   else db.update("UPDATE pharmacy_purchase_lines SET medicine_id=?,batch_number=?,expiry_date=?,quantity=?,free_quantity=?,purchase_rate=?,mrp=?,discount_pct=?,discount_amount=?,gst_rate=?,line_total=?,hsn_code=?,scheme_amount=?,taxable_value=?,cgst_amount=?,sgst_amount=?,igst_amount=?,amount=?,scheme_code=?,scheme_promotion_source_snapshot=?,approved_rate=NULL WHERE id=? AND purchase_id=?",l.get("medicineId"),l.get("batchNumber"),l.get("expiryDate"),l.get("quantity"),l.get("freeQuantity"),l.get("purchaseRate"),l.get("mrp"),l.get("discountPct"),l.get("discountAmount"),l.get("gstRate"),l.get("amount"),l.get("hsnCode"),l.get("schemeAmount"),l.get("taxable"),l.get("cgst"),l.get("sgst"),l.get("igst"),l.get("amount"),l.get("schemeCode"),l.get("schemePromotionSource"),lineId,id);
  }
  // The person who last set the prices cannot approve a price difference.
  if(editing&&!ratesBefore.equals(ratesAfter))db.update("UPDATE pharmacy_purchase_invoices SET price_set_by=? WHERE id=?",actor,id);
 }
 /** F-224: a different authorised user accepts or rejects invoice rates that differ from the purchase order. */
 @PostMapping("/invoices/{id}/price-approval") @Transactional public Map<String,Object> decideInvoicePriceDifference(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  if(!(body.get("approve") instanceof Boolean))bad("Choose whether to approve or reject the price difference");boolean approve=Boolean.TRUE.equals(body.get("approve"));String reason=required(body,"reason");if(reason.length()>500)bad("Reason must be 500 characters or fewer");
  Map<String,Object> p=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!Set.of("DRAFT","REVIEW").contains(String.valueOf(p.get("intake_status"))))conflict("Only an unposted invoice can have its price difference approved");
  List<Map<String,Object>> differences=priceDifferences(id);if(differences.isEmpty())bad("This invoice has no price difference with its purchase order");
  requireSecondPerson(actor,p.get("price_set_by"),b,br,"The user who entered the invoice prices cannot approve the price difference. A different authorised user must approve it");
  Map<String,Object> before=purchaseInvoice(id,b,br);
  for(Map<String,Object> difference:differences)db.update("UPDATE pharmacy_purchase_lines SET approved_rate=? WHERE id=?",approve?difference.get("invoice_rate"):null,difference.get("purchase_line_id"));
  db.update("UPDATE pharmacy_purchase_invoices SET price_approval_status=?,price_approval_by=?,price_approval_at=CURRENT_TIMESTAMP,price_approval_reason=? WHERE id=?",approve?"APPROVED":"REJECTED",actor,reason,id);
  Map<String,Object> after=purchaseInvoice(id,b,br);audit(b,br,"PURCHASE_INVOICE",id,approve?"PRICE_DIFFERENCE_APPROVED":"PRICE_DIFFERENCE_REJECTED",actor,before,after,reason);return after;
 }
 private List<Map<String,Object>> priceDifferences(long invoiceId){return db.queryForList("""
  SELECT pl.id AS purchase_line_id,pl.medicine_id,m.medicine_name,pol.ptr AS order_rate,pl.purchase_rate AS invoice_rate,
   pl.purchase_rate-pol.ptr AS rate_difference,ROUND((pl.purchase_rate-pol.ptr)*pl.quantity,2) AS value_difference,
   (pl.approved_rate IS NOT NULL AND pl.approved_rate=pl.purchase_rate) AS approved
  FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices i ON i.id=pl.purchase_id
  JOIN pharmacy_purchase_order_lines pol ON pol.order_id=i.purchase_order_id AND pol.medicine_id=pl.medicine_id
  JOIN pharmacy_medicines m ON m.id=pl.medicine_id
  WHERE pl.purchase_id=? AND pl.purchase_rate<>pol.ptr ORDER BY pl.id
  """,invoiceId);}
 /** Blocks the maker from approving their own work, unless no other active user can operate this page in this branch. */
 private void requireSecondPerson(UUID actor,Object maker,long b,long br,String message){
  if(maker==null||!actor.equals(maker))return;
  if(exists("""
   SELECT EXISTS(SELECT 1 FROM app_users u JOIN user_branch_access uba ON uba.user_id=u.id AND uba.branch_id=? AND uba.can_operate=TRUE
    WHERE u.business_id=? AND u.id<>? AND u.active=TRUE AND u.account_status='ACTIVE' AND (
     EXISTS(SELECT 1 FROM platform_super_admins sa WHERE sa.user_id=u.id AND sa.active=TRUE)
     OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id AND r.business_id=u.business_id AND r.active=TRUE
      JOIN role_page_permissions rpp ON rpp.role_id=r.id AND rpp.access_level='OPERATE'
      JOIN security_pages sp ON sp.id=rpp.page_id AND sp.page_code=? AND sp.status='ACTIVE' WHERE ur.user_id=u.id)))
   """,br,b,actor,PAGE))conflict(message);
 }
 /** F-223: billed but not accepted quantity of each line, and the value to claim back from the supplier. Changes nothing. */
 private List<Map<String,Object>> supplierClaims(long invoiceId){
  List<Map<String,Object>> lines=db.queryForList("""
   SELECT pl.*,m.medicine_name,COALESCE(a.quantity,0) AS accepted_quantity,COALESCE(a.free_quantity,0) AS accepted_free_quantity
   FROM pharmacy_purchase_lines pl JOIN pharmacy_medicines m ON m.id=pl.medicine_id
   LEFT JOIN (SELECT x.purchase_line_id,SUM(x.allocated_quantity) AS quantity,SUM(x.allocated_free_quantity) AS free_quantity
    FROM pharmacy_purchase_invoice_grn_allocations x JOIN pharmacy_goods_receipts g ON g.id=x.grn_id AND g.status='POSTED'
    WHERE x.purchase_invoice_id=? GROUP BY x.purchase_line_id) a ON a.purchase_line_id=pl.id
   WHERE pl.purchase_id=? ORDER BY pl.id
   """,invoiceId,invoiceId);
  Map<Long,BigDecimal[]> availableByMedicine=new java.util.HashMap<>();final java.math.RoundingMode rounding=java.math.RoundingMode.HALF_UP;
  for(Map<String,Object> line:lines){
   BigDecimal billed=(BigDecimal)line.get("quantity"),accepted=(BigDecimal)line.get("accepted_quantity"),shortfall=billed.subtract(accepted);
   BigDecimal rejectedPart=BigDecimal.ZERO,zero=BigDecimal.ZERO.setScale(2),taxableClaim=zero,cgstClaim=zero,sgstClaim=zero,igstClaim=zero;boolean supported=true;
   if(shortfall.signum()>0){
    long medicine=((Number)line.get("medicine_id")).longValue();BigDecimal[] available=availableByMedicine.get(medicine);
    if(available==null){available=claimableQuantity(invoiceId,medicine);availableByMedicine.put(medicine,available);}
    rejectedPart=shortfall.min(available[0]);BigDecimal shortPart=shortfall.subtract(rejectedPart);supported=shortPart.compareTo(available[1])<=0;
    available[0]=available[0].subtract(rejectedPart);available[1]=available[1].subtract(shortPart).max(BigDecimal.ZERO);
    BigDecimal taxable=(BigDecimal)line.get("taxable_value"),gst=(BigDecimal)line.get("gst_rate"),keep=taxable.multiply(accepted).divide(billed,2,rounding);
    boolean inter=((BigDecimal)line.get("igst_amount")).signum()>0;BigDecimal half=inter?zero:keep.multiply(gst).divide(new BigDecimal("200"),2,rounding),whole=inter?keep.multiply(gst).divide(new BigDecimal("100"),2,rounding):zero;
    taxableClaim=taxable.subtract(keep);cgstClaim=((BigDecimal)line.get("cgst_amount")).subtract(half).max(zero);sgstClaim=((BigDecimal)line.get("sgst_amount")).subtract(half).max(zero);igstClaim=((BigDecimal)line.get("igst_amount")).subtract(whole).max(zero);
   }
   line.put("shortfall",shortfall);line.put("claim_supported",supported);line.put("new_claim_rejected",rejectedPart);line.put("new_claim_taxable",taxableClaim);line.put("new_claim_cgst",cgstClaim);line.put("new_claim_sgst",sgstClaim);line.put("new_claim_igst",igstClaim);line.put("new_claim_amount",taxableClaim.add(cgstClaim).add(sgstClaim).add(igstClaim));
  }
  return lines;
 }
 /** Rejected or damaged units, and short-delivered units, that the linked receipts record and no other posted invoice has claimed. */
 private BigDecimal[] claimableQuantity(long invoiceId,long medicineId){
  Map<String,Object> received=db.queryForMap("""
   WITH linked AS (SELECT gl.* FROM pharmacy_goods_receipt_lines gl JOIN pharmacy_goods_receipts g ON g.id=gl.grn_id AND g.status='POSTED'
    JOIN pharmacy_purchase_invoice_grns x ON x.grn_id=g.id AND x.purchase_invoice_id=? WHERE gl.medicine_id=?)
   SELECT COALESCE((SELECT SUM(rejected_quantity+damaged_quantity-reversed_rejected_quantity) FROM linked),0) AS rejected,
    COALESCE((SELECT SUM(pol.outstanding_quantity) FROM pharmacy_purchase_order_lines pol WHERE pol.id IN (SELECT order_line_id FROM linked WHERE short_quantity>0)),0)
    +COALESCE((SELECT SUM(GREATEST(0,il.quantity-COALESCE((SELECT SUM(r.received_quantity) FROM pharmacy_goods_receipt_lines r JOIN pharmacy_goods_receipts rg ON rg.id=r.grn_id AND rg.status IN ('PENDING_INSPECTION','POSTED') WHERE r.supplier_invoice_line_id=il.id),0)))
     FROM pharmacy_purchase_lines il WHERE il.id IN (SELECT supplier_invoice_line_id FROM linked WHERE short_quantity>0)),0) AS short
   """,invoiceId,medicineId);
  Map<String,Object> claimed=db.queryForMap("""
   SELECT COALESCE(SUM(o.claim_rejected_quantity),0) AS rejected,COALESCE(SUM(o.claim_quantity-o.claim_rejected_quantity),0) AS short
   FROM pharmacy_purchase_lines o JOIN pharmacy_purchase_invoices i ON i.id=o.purchase_id AND i.intake_status='POSTED'
   WHERE o.purchase_id<>? AND o.medicine_id=? AND o.claim_quantity>0
    AND EXISTS(SELECT 1 FROM pharmacy_purchase_invoice_grns mine JOIN pharmacy_purchase_invoice_grns theirs ON theirs.grn_id=mine.grn_id WHERE mine.purchase_invoice_id=? AND theirs.purchase_invoice_id=o.purchase_id)
   """,invoiceId,medicineId,invoiceId);
  return new BigDecimal[]{((BigDecimal)received.get("rejected")).subtract((BigDecimal)claimed.get("rejected")).max(BigDecimal.ZERO),((BigDecimal)received.get("short")).subtract((BigDecimal)claimed.get("short")).max(BigDecimal.ZERO)};
 }
 @GetMapping("/invoices/{id}") public Map<String,Object> getPurchaseInvoice(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);return purchaseInvoice(id,auth.businessId(req),auth.activeBranch(req));}
 @PostMapping("/invoices/{id}/review") @Transactional public Map<String,Object> reviewPurchaseInvoice(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> before=purchaseInvoice(id,b,br);if(!Set.of("DRAFT","REVIEW").contains(String.valueOf(before.get("intake_status"))))conflict("Only draft or review invoices can be edited");
  if(body.containsKey("ocrPayload"))db.update("UPDATE pharmacy_purchase_invoices SET ocr_payload=?::jsonb,ocr_reviewed_at=CURRENT_TIMESTAMP,intake_status='REVIEW' WHERE id=? AND business_id=? AND branch_id=?",json(body.get("ocrPayload")),id,b,br);else db.update("UPDATE pharmacy_purchase_invoices SET intake_status='REVIEW',ocr_reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=?",id,b,br);
  audit(b,br,"PURCHASE_INVOICE",id,"REVIEWED",auth.userId(req),before,body,null);return purchaseInvoice(id,b,br);
 }
 @PostMapping("/invoices/{id}/post") @Transactional public Map<String,Object> postPurchaseInvoice(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){return postInvoiceUnderSharedRules(req,id,body,"PURCHASE_INVOICE");}
 /** The only posting path for supplier invoices. The older purchase screen calls it too. */
 @Transactional public Map<String,Object> postInvoiceUnderSharedRules(HttpServletRequest req,long id,Map<String,Object> body,String ledgerReferenceType){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> p=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!Set.of("DRAFT","REVIEW").contains(String.valueOf(p.get("intake_status"))))conflict("Only an unposted invoice can be posted");
  if(!INVOICE_KINDS.contains(String.valueOf(p.get("invoice_kind"))))bad(INVOICE_KIND_UNSUPPORTED);if(Boolean.TRUE.equals(p.get("reverse_charge")))bad(REVERSE_CHARGE_UNSUPPORTED);
  List<Map<String,Object>> lines=db.queryForList("SELECT * FROM pharmacy_purchase_lines WHERE purchase_id=? ORDER BY id",id);if(lines.isEmpty())bad("Invoice must contain at least one medicine line");BigDecimal total=BigDecimal.ZERO;for(Map<String,Object> l:lines)total=total.add((BigDecimal)l.get("amount"));total=total.add((BigDecimal)p.get("freight_amount")).add((BigDecimal)p.get("other_landed_cost")).add((BigDecimal)p.get("charges_cgst_amount")).add((BigDecimal)p.get("charges_sgst_amount")).add((BigDecimal)p.get("charges_igst_amount")).add((BigDecimal)p.get("round_off_amount"));if(total.compareTo((BigDecimal)p.get("grand_total"))!=0)bad("Invoice total does not reconcile with its medicine lines and landed costs");BigDecimal declared=(BigDecimal)p.get("supplier_declared_grand_total");if(declared==null)bad("Enter the supplier-declared invoice total (Procurement > Supplier Invoices > Edit) before posting");if(total.setScale(2,java.math.RoundingMode.HALF_UP).subtract(declared.setScale(2,java.math.RoundingMode.HALF_UP)).abs().compareTo(new BigDecimal("0.02"))>0)bad("Supplier-declared invoice total does not reconcile with the calculated payable total (tolerance ₹0.02)");
  if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoice_grns x JOIN pharmacy_goods_receipts g ON g.id=x.grn_id WHERE x.purchase_invoice_id=? AND x.business_id=? AND x.branch_id=? AND g.status='POSTED' AND g.supplier_id=? AND g.business_id=? AND g.branch_id=?)",id,b,br,p.get("supplier_id"),b,br))bad("Invoice must be linked to at least one posted GRN for the same supplier and branch before posting");
  List<Map<String,Object>> claims=supplierClaims(id);BigDecimal claimTotal=BigDecimal.ZERO.setScale(2);String claimReason=str(body,"claimReason").trim();if(claimReason.length()>500)bad("Supplier claim reason must be 500 characters or fewer");
  for(Map<String,Object> line:claims){
   BigDecimal shortfall=(BigDecimal)line.get("shortfall");String match="Every invoice line must be fully reconciled to accepted quantities on linked posted GRNs before posting. "+line.get("medicine_name")+": billed "+plain(line.get("quantity"))+" + "+plain(line.get("free_quantity"))+" free, accepted "+plain(line.get("accepted_quantity"))+" + "+plain(line.get("accepted_free_quantity"))+" free";
   if(shortfall.signum()<0||((BigDecimal)line.get("free_quantity")).compareTo((BigDecimal)line.get("accepted_free_quantity"))!=0)bad(match);
   if(shortfall.signum()>0){if(!Boolean.TRUE.equals(line.get("claim_supported")))bad(match+". The linked GRNs do not record this many rejected, damaged or short units");if(claimReason.isBlank())bad(match+". Enter a claim reason to post only the accepted quantity and claim ₹"+line.get("new_claim_amount")+" from the supplier");}
   claimTotal=claimTotal.add((BigDecimal)line.get("new_claim_amount"));
  }
  if(p.get("purchase_order_id")!=null){
   long purchaseOrderId=((Number)p.get("purchase_order_id")).longValue();
   // Serialize invoice posting per PO so concurrent partial invoices cannot both consume the same remaining quantity.
   db.queryForObject("SELECT id FROM pharmacy_purchase_orders WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",Long.class,purchaseOrderId,b,br);
   Integer poMismatch=db.queryForObject("""
    SELECT COUNT(*) FROM pharmacy_purchase_lines pl
    WHERE pl.purchase_id=? AND NOT EXISTS(
     SELECT 1 FROM pharmacy_purchase_order_lines pol
     WHERE pol.order_id=? AND pol.medicine_id=pl.medicine_id
      AND pl.discount_pct=pol.discount_pct
      AND pl.gst_rate=pol.gst_rate
      AND pl.free_quantity<=pol.free_quantity
      AND pl.quantity<=pol.ordered_quantity
      AND COALESCE(pl.scheme_code,'')=COALESCE(pol.scheme_code,'')
      AND pl.discount_amount=CASE
       WHEN COALESCE((SELECT SUM(prior_line.quantity-prior_line.claim_quantity) FROM pharmacy_purchase_invoices prior_invoice
        JOIN pharmacy_purchase_lines prior_line ON prior_line.purchase_id=prior_invoice.id
        WHERE prior_invoice.purchase_order_id=pol.order_id AND prior_invoice.id<>? AND prior_invoice.intake_status='POSTED'
         AND prior_invoice.business_id=? AND prior_invoice.branch_id=? AND prior_line.medicine_id=pol.medicine_id),0)+pl.quantity>=pol.ordered_quantity
       THEN pol.discount_amount-COALESCE((SELECT SUM(ROUND(prior_line.discount_amount*(prior_line.quantity-prior_line.claim_quantity)/prior_line.quantity,2)) FROM pharmacy_purchase_invoices prior_invoice
        JOIN pharmacy_purchase_lines prior_line ON prior_line.purchase_id=prior_invoice.id
        WHERE prior_invoice.purchase_order_id=pol.order_id AND prior_invoice.id<>? AND prior_invoice.intake_status='POSTED'
         AND prior_invoice.business_id=? AND prior_invoice.branch_id=? AND prior_line.medicine_id=pol.medicine_id),0)
       ELSE ROUND(pol.discount_amount*pl.quantity/pol.ordered_quantity,2) END
      AND pl.scheme_amount=CASE
       WHEN COALESCE((SELECT SUM(prior_line.quantity-prior_line.claim_quantity) FROM pharmacy_purchase_invoices prior_invoice
        JOIN pharmacy_purchase_lines prior_line ON prior_line.purchase_id=prior_invoice.id
        WHERE prior_invoice.purchase_order_id=pol.order_id AND prior_invoice.id<>? AND prior_invoice.intake_status='POSTED'
         AND prior_invoice.business_id=? AND prior_invoice.branch_id=? AND prior_line.medicine_id=pol.medicine_id),0)+pl.quantity>=pol.ordered_quantity
       THEN pol.scheme_amount-COALESCE((SELECT SUM(ROUND(prior_line.scheme_amount*(prior_line.quantity-prior_line.claim_quantity)/prior_line.quantity,2)) FROM pharmacy_purchase_invoices prior_invoice
        JOIN pharmacy_purchase_lines prior_line ON prior_line.purchase_id=prior_invoice.id
        WHERE prior_invoice.purchase_order_id=pol.order_id AND prior_invoice.id<>? AND prior_invoice.intake_status='POSTED'
         AND prior_invoice.business_id=? AND prior_invoice.branch_id=? AND prior_line.medicine_id=pol.medicine_id),0)
       ELSE ROUND(pol.scheme_amount*pl.quantity/pol.ordered_quantity,2) END
    )
    """,Integer.class,id,purchaseOrderId,id,b,br,id,b,br,id,b,br,id,b,br);
   if(poMismatch==null||poMismatch>0)bad("Invoice lines must match the linked purchase order's medicine, quantity, PTR, discount, scheme and GST terms");
   for(Map<String,Object> difference:priceDifferences(id))if(!Boolean.TRUE.equals(difference.get("approved")))bad("Invoice rate does not match the linked purchase order for "+difference.get("medicine_name")+": PO ₹"+plain(difference.get("order_rate"))+", invoice ₹"+plain(difference.get("invoice_rate"))+("REJECTED".equals(p.get("price_approval_status"))?". The price difference was rejected":". A different authorised user must approve the price difference")+" before posting");
   Integer cumulativePoMismatch=db.queryForObject("""
    SELECT COUNT(*) FROM (
     SELECT pl.medicine_id,SUM(pl.quantity) AS current_quantity,SUM(pl.free_quantity) AS current_free_quantity
     FROM pharmacy_purchase_lines pl WHERE pl.purchase_id=? GROUP BY pl.medicine_id
    ) current_invoice
    JOIN LATERAL (
     SELECT COALESCE(SUM(pol.ordered_quantity),0) AS ordered_quantity,
      COALESCE(SUM(pol.free_quantity),0) AS ordered_free_quantity
     FROM pharmacy_purchase_order_lines pol
     WHERE pol.order_id=? AND pol.medicine_id=current_invoice.medicine_id
    ) po_limits ON TRUE
    LEFT JOIN (
     SELECT prior_line.medicine_id,SUM(prior_line.quantity-prior_line.claim_quantity) AS posted_quantity,
      SUM(prior_line.free_quantity) AS posted_free_quantity
     FROM pharmacy_purchase_invoices prior_invoice
     JOIN pharmacy_purchase_lines prior_line ON prior_line.purchase_id=prior_invoice.id
     WHERE prior_invoice.purchase_order_id=? AND prior_invoice.id<>?
      AND prior_invoice.intake_status='POSTED'
      AND prior_invoice.business_id=? AND prior_invoice.branch_id=?
     GROUP BY prior_line.medicine_id
    ) posted ON posted.medicine_id=current_invoice.medicine_id
    WHERE current_invoice.current_quantity+COALESCE(posted.posted_quantity,0)>po_limits.ordered_quantity
     OR current_invoice.current_free_quantity+COALESCE(posted.posted_free_quantity,0)>po_limits.ordered_free_quantity
    """,Integer.class,id,purchaseOrderId,purchaseOrderId,id,b,br);
   if(cumulativePoMismatch==null||cumulativePoMismatch>0)bad("Cumulative posted and current invoice quantities cannot exceed the linked purchase order's ordered and free quantities");
  }
  Long grn=nullableLong(body.get("grnId"));if(grn!=null&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoice_grns WHERE purchase_invoice_id=? AND grn_id=? AND business_id=? AND branch_id=?)",id,grn,b,br))bad("The requested GRN must be linked and reconciled before invoice posting");
  for(Map<String,Object> line:claims)if(((BigDecimal)line.get("shortfall")).signum()>0)db.update("UPDATE pharmacy_purchase_lines SET claim_quantity=?,claim_rejected_quantity=?,claim_taxable_amount=?,claim_cgst_amount=?,claim_sgst_amount=?,claim_igst_amount=?,claim_amount=? WHERE id=?",line.get("shortfall"),line.get("new_claim_rejected"),line.get("new_claim_taxable"),line.get("new_claim_cgst"),line.get("new_claim_sgst"),line.get("new_claim_igst"),line.get("new_claim_amount"),line.get("id"));
  if(claimTotal.signum()>0)db.update("UPDATE pharmacy_purchase_invoices SET supplier_claim_amount=?,supplier_claim_reason=? WHERE id=?",claimTotal,claimReason,id);
  allocateInvoiceLandedCosts(id,b,br,(BigDecimal)p.get("freight_amount"),(BigDecimal)p.get("other_landed_cost"));
  db.update("UPDATE pharmacy_purchase_invoices SET intake_status='POSTED',posted_at=CURRENT_TIMESTAMP,invoice_posted_by=? WHERE id=?",auth.userId(req),id);
  long supplier=((Number)p.get("supplier_id")).longValue();db.queryForObject("SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE",Long.class,supplier);BigDecimal prior=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplier);BigDecimal amount=((BigDecimal)p.get("grand_total")).subtract(claimTotal);db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES(?,'PURCHASE',?,?,?,0,?,?)",supplier,ledgerReferenceType,id,amount,prior.add(amount),"Posted supplier invoice "+p.get("supplier_invoice_number")+(claimTotal.signum()>0?" less supplier claim ₹"+claimTotal:""));
  audit(b,br,"PURCHASE_INVOICE",id,"POSTED",auth.userId(req),p,body,claimReason.isBlank()?null:claimReason);return purchaseInvoice(id,b,br);
 }
 private void allocateInvoiceLandedCosts(long invoiceId,long businessId,long branchId,BigDecimal freight,BigDecimal other){
  List<Map<String,Object>> rows=db.queryForList("""
   SELECT pl.id,COALESCE(pl.taxable_value,0)-pl.claim_taxable_amount AS net_value,a.grn_id,a.grn_line_id,
    (a.allocated_quantity+a.allocated_free_quantity) AS accepted_quantity,
    SUM(a.allocated_quantity+a.allocated_free_quantity) OVER(PARTITION BY pl.id) AS line_accepted_quantity
   FROM pharmacy_purchase_lines pl
   JOIN pharmacy_purchase_invoice_grn_allocations a ON a.purchase_line_id=pl.id AND a.purchase_invoice_id=pl.purchase_id
   JOIN pharmacy_goods_receipts g ON g.id=a.grn_id AND g.status='POSTED' AND g.business_id=? AND g.branch_id=?
   WHERE pl.purchase_id=? ORDER BY pl.id,a.grn_line_id
   """,businessId,branchId,invoiceId);
  if(rows.isEmpty())bad("Landed-cost allocation requires accepted invoice-to-GRN line allocations");
  BigDecimal totalWeight=BigDecimal.ZERO;boolean byValue=false;
  for(Map<String,Object> row:rows){BigDecimal net=(BigDecimal)row.get("net_value");if(net.signum()>0)byValue=true;}
  for(Map<String,Object> row:rows){BigDecimal accepted=(BigDecimal)row.get("accepted_quantity"),lineAccepted=(BigDecimal)row.get("line_accepted_quantity"),net=((BigDecimal)row.get("net_value")).max(BigDecimal.ZERO);BigDecimal weight=byValue?net.multiply(accepted).divide(lineAccepted,8,java.math.RoundingMode.HALF_UP):accepted;row.put("allocation_weight",weight);totalWeight=totalWeight.add(weight);}
  if(totalWeight.signum()<=0)bad("Landed-cost allocation requires a positive allocation weight");
  int lastWeightedIndex=-1;for(int i=0;i<rows.size();i++)if(((BigDecimal)rows.get(i).get("allocation_weight")).signum()>0)lastWeightedIndex=i;
  Map<Long,Integer> lastRowByLine=new java.util.HashMap<>();for(int i=0;i<rows.size();i++)lastRowByLine.put(((Number)rows.get(i).get("id")).longValue(),i);Map<Long,BigDecimal> netAllocatedByLine=new java.util.HashMap<>();
  BigDecimal freightAllocated=BigDecimal.ZERO,otherAllocated=BigDecimal.ZERO;
  for(int i=0;i<rows.size();i++){
   Map<String,Object> row=rows.get(i);BigDecimal accepted=(BigDecimal)row.get("accepted_quantity"),lineAccepted=(BigDecimal)row.get("line_accepted_quantity"),net=((BigDecimal)row.get("net_value")).max(BigDecimal.ZERO),weight=(BigDecimal)row.get("allocation_weight");
   long lineId=((Number)row.get("id")).longValue();BigDecimal netAllocated=netAllocatedByLine.getOrDefault(lineId,BigDecimal.ZERO);BigDecimal lineNet=i==lastRowByLine.get(lineId)?net.subtract(netAllocated):net.multiply(accepted).divide(lineAccepted,2,java.math.RoundingMode.DOWN);netAllocatedByLine.put(lineId,netAllocated.add(lineNet));
   BigDecimal lineFreight=i==lastWeightedIndex?freight.subtract(freightAllocated):freight.multiply(weight).divide(totalWeight,2,java.math.RoundingMode.DOWN);
   BigDecimal lineOther=i==lastWeightedIndex?other.subtract(otherAllocated):other.multiply(weight).divide(totalWeight,2,java.math.RoundingMode.DOWN);
   freightAllocated=freightAllocated.add(lineFreight);otherAllocated=otherAllocated.add(lineOther);
   BigDecimal total=lineFreight.add(lineOther),effective=lineNet.add(total).divide(accepted,6,java.math.RoundingMode.HALF_UP);
   db.update("INSERT INTO pharmacy_purchase_line_landed_costs(business_id,branch_id,purchase_invoice_id,purchase_line_id,accepted_quantity,net_merchandise_value,freight_allocated,other_cost_allocated,total_landed_cost,effective_cost_per_unit,allocation_basis,grn_id,grn_line_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(purchase_line_id,grn_line_id) DO UPDATE SET accepted_quantity=EXCLUDED.accepted_quantity,net_merchandise_value=EXCLUDED.net_merchandise_value,freight_allocated=EXCLUDED.freight_allocated,other_cost_allocated=EXCLUDED.other_cost_allocated,total_landed_cost=EXCLUDED.total_landed_cost,effective_cost_per_unit=EXCLUDED.effective_cost_per_unit,allocation_basis=EXCLUDED.allocation_basis",businessId,branchId,invoiceId,row.get("id"),accepted,lineNet,lineFreight,lineOther,total,effective,byValue?"NET_LINE_VALUE":"ACCEPTED_QUANTITY",row.get("grn_id"),row.get("grn_line_id"));
  }
 }
 @GetMapping("/analytics/medicine/{medicineId}") public Map<String,Object> medicineProcurementAnalytics(HttpServletRequest req,@PathVariable long medicineId){
  auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);
  if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=?)",medicineId,b))bad("Medicine not found in the current business");
  List<Map<String,Object>> history=db.queryForList("""
   SELECT pi.id AS invoice_id,pi.invoice_date,pi.supplier_invoice_number,pi.supplier_id,s.supplier_name,
    pl.quantity,pl.free_quantity,pl.purchase_rate,pl.discount_pct,pl.scheme_amount,pl.scheme_code,pl.mrp,pl.gst_rate,
    lc.accepted_quantity,lc.total_landed_cost,lc.effective_cost_per_unit,
    ss.scheme_type,COALESCE(pl.scheme_promotion_source_snapshot,ss.promotion_source) AS promotion_source
   FROM pharmacy_purchase_lines pl
   JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id
   JOIN pharmacy_suppliers s ON s.id=pi.supplier_id
   LEFT JOIN (SELECT purchase_line_id,SUM(accepted_quantity) AS accepted_quantity,SUM(total_landed_cost) AS total_landed_cost,CASE WHEN SUM(accepted_quantity)>0 THEN SUM(effective_cost_per_unit*accepted_quantity)/SUM(accepted_quantity) ELSE NULL END AS effective_cost_per_unit FROM pharmacy_purchase_line_landed_costs GROUP BY purchase_line_id) lc ON lc.purchase_line_id=pl.id
   LEFT JOIN pharmacy_supplier_schemes ss ON ss.business_id=pi.business_id AND ss.supplier_id=pi.supplier_id AND ss.scheme_code=pl.scheme_code AND (ss.medicine_id IS NULL OR ss.medicine_id=pl.medicine_id)
   WHERE pl.medicine_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status='POSTED'
   ORDER BY pi.invoice_date,pi.id,pl.id
   """,medicineId,b,br);
  Map<Long,BigDecimal> previousBySupplier=new java.util.HashMap<>(),previousLandedBySupplier=new java.util.HashMap<>();Map<Long,Map<String,Object>> latestBySupplier=new java.util.LinkedHashMap<>();
  BigDecimal schemeBenefitTotal=BigDecimal.ZERO,sellingValueTotal=BigDecimal.ZERO,effectiveCostTotal=BigDecimal.ZERO,grossMarginTotal=BigDecimal.ZERO;
  for(Map<String,Object> row:history){
   long supplier=((Number)row.get("supplier_id")).longValue();BigDecimal rate=(BigDecimal)row.get("purchase_rate"),previous=previousBySupplier.put(supplier,rate),landed=(BigDecimal)row.get("effective_cost_per_unit"),previousLanded=previousLandedBySupplier.put(supplier,landed);
   if(previous!=null&&previous.signum()!=0){BigDecimal variance=rate.subtract(previous);row.put("previous_purchase_rate",previous);row.put("purchase_price_variance",variance);row.put("purchase_price_variance_pct",variance.multiply(BigDecimal.valueOf(100)).divide(previous,2,java.math.RoundingMode.HALF_UP));}else{row.put("previous_purchase_rate",null);row.put("purchase_price_variance",null);row.put("purchase_price_variance_pct",null);}
   if(previousLanded!=null&&landed!=null)row.put("landed_cost_variance",landed.subtract(previousLanded));else row.put("landed_cost_variance",null);
   BigDecimal qty=(BigDecimal)row.get("quantity"),free=(BigDecimal)row.get("free_quantity"),discountPct=(BigDecimal)row.get("discount_pct"),schemeAmount=(BigDecimal)row.get("scheme_amount"),mrp=(BigDecimal)row.get("mrp"),gst=(BigDecimal)row.get("gst_rate");
   BigDecimal schemeBenefit=qty.multiply(rate).multiply(discountPct).movePointLeft(2).add(schemeAmount).add(free.multiply(rate));
   if(row.get("scheme_code")==null||String.valueOf(row.get("scheme_code")).isBlank())schemeBenefit=BigDecimal.ZERO;
   row.put("scheme_benefit_value",schemeBenefit);schemeBenefitTotal=schemeBenefitTotal.add(schemeBenefit);
   BigDecimal effective=(BigDecimal)row.get("effective_cost_per_unit");
   if(effective!=null&&mrp!=null&&mrp.signum()>0){BigDecimal gstFactor=BigDecimal.ONE.add((gst==null?BigDecimal.ZERO:gst).movePointLeft(2));BigDecimal preGstMrp=mrp.divide(gstFactor,6,java.math.RoundingMode.HALF_UP);BigDecimal margin=preGstMrp.subtract(effective);row.put("pre_gst_mrp_per_unit",preGstMrp);row.put("purchase_margin_per_unit",margin);row.put("purchase_margin_pct",preGstMrp.signum()==0?BigDecimal.ZERO:margin.multiply(BigDecimal.valueOf(100)).divide(preGstMrp,2,java.math.RoundingMode.HALF_UP));row.put("margin_basis","Indicative, at MRP; MRP converted to pre-GST value");BigDecimal accepted=(BigDecimal)row.get("accepted_quantity");if(accepted!=null){sellingValueTotal=sellingValueTotal.add(preGstMrp.multiply(accepted));effectiveCostTotal=effectiveCostTotal.add(effective.multiply(accepted));grossMarginTotal=grossMarginTotal.add(margin.multiply(accepted));}}
   latestBySupplier.put(supplier,row);
  }
  List<Map<String,Object>> comparison=new java.util.ArrayList<>(latestBySupplier.values());
  comparison.sort(java.util.Comparator.comparing(x->(BigDecimal)x.get("effective_cost_per_unit"),java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())));
  BigDecimal marginPct=sellingValueTotal.signum()==0?BigDecimal.ZERO:grossMarginTotal.multiply(BigDecimal.valueOf(100)).divide(sellingValueTotal,2,java.math.RoundingMode.HALF_UP);Map<String,Object> profitability=new java.util.LinkedHashMap<>();profitability.put("schemeBenefitTotal",schemeBenefitTotal);profitability.put("sellingValueAtMrp",sellingValueTotal);profitability.put("effectiveCostTotal",effectiveCostTotal);profitability.put("grossMarginAfterScheme",grossMarginTotal);profitability.put("grossMarginPct",marginPct);profitability.put("marginBasis","Indicative: MRP less pre-GST effective landed cost; excludes operating overheads and final tax treatment.");Map<String,Object> result=new java.util.LinkedHashMap<>();result.put("medicineId",medicineId);result.put("purchasePriceHistory",history);result.put("supplierPriceComparison",comparison);result.put("schemeBenefitTotal",schemeBenefitTotal);result.put("schemeProfitability",profitability);return result;
 }
 @GetMapping("/invoices/{id}/landed-cost") public Map<String,Object> invoiceLandedCost(HttpServletRequest req,@PathVariable long id){
  auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);
  Map<String,Object> invoice=db.queryForMap("SELECT id,freight_amount,other_landed_cost,intake_status FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=?",id,b,br);
  List<Map<String,Object>> allocations=db.queryForList("SELECT lc.*,pl.medicine_id,m.medicine_name,pl.batch_number AS invoice_batch_number,gl.batch_number AS received_batch_number,g.grn_number FROM pharmacy_purchase_line_landed_costs lc JOIN pharmacy_purchase_lines pl ON pl.id=lc.purchase_line_id JOIN pharmacy_medicines m ON m.id=pl.medicine_id LEFT JOIN pharmacy_goods_receipt_lines gl ON gl.id=lc.grn_line_id LEFT JOIN pharmacy_goods_receipts g ON g.id=lc.grn_id WHERE lc.purchase_invoice_id=? AND lc.business_id=? AND lc.branch_id=? ORDER BY lc.id",id,b,br);
  Map<String,Object> result=new java.util.LinkedHashMap<>();result.put("invoice",invoice);result.put("allocations",allocations);return result;
 }
 private Map<String,Object> purchaseInvoice(long id,long b,long br){
  Map<String,Object> h=db.queryForMap("SELECT p.*,p.ocr_payload::text AS ocr_payload_text,s.supplier_name,o.order_number FROM pharmacy_purchase_invoices p JOIN pharmacy_suppliers s ON s.id=p.supplier_id LEFT JOIN pharmacy_purchase_orders o ON o.id=p.purchase_order_id WHERE p.id=? AND p.business_id=? AND p.branch_id=?",id,b,br);h.put("ocr_payload",normalizeJsonb(h.remove("ocr_payload_text")));
  h.put("lines",db.queryForList("SELECT pl.*,m.medicine_name FROM pharmacy_purchase_lines pl JOIN pharmacy_medicines m ON m.id=pl.medicine_id WHERE pl.purchase_id=? ORDER BY pl.id",id));
  h.put("grn_allocations",db.queryForList("SELECT a.*,g.grn_number,g.status AS grn_status,pl.medicine_id,gl.batch_number,gl.expiry_date FROM pharmacy_purchase_invoice_grn_allocations a JOIN pharmacy_goods_receipts g ON g.id=a.grn_id JOIN pharmacy_purchase_lines pl ON pl.id=a.purchase_line_id JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id WHERE a.purchase_invoice_id=? AND a.business_id=? AND a.branch_id=? ORDER BY a.id",id,b,br));
  h.put("price_differences",priceDifferences(id));
  if(Set.of("DRAFT","REVIEW").contains(String.valueOf(h.get("intake_status")))&&exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoice_grns WHERE purchase_invoice_id=?)",id)){
   List<Map<String,Object>> claimLines=new java.util.ArrayList<>();BigDecimal claim=BigDecimal.ZERO.setScale(2);boolean supported=true;
   for(Map<String,Object> line:supplierClaims(id))if(((BigDecimal)line.get("shortfall")).signum()>0){Map<String,Object> row=new java.util.LinkedHashMap<>();row.put("medicine_name",line.get("medicine_name"));row.put("billed_quantity",line.get("quantity"));row.put("accepted_quantity",line.get("accepted_quantity"));row.put("claim_quantity",line.get("shortfall"));row.put("claim_amount",line.get("new_claim_amount"));claimLines.add(row);claim=claim.add((BigDecimal)line.get("new_claim_amount"));supported&=Boolean.TRUE.equals(line.get("claim_supported"));}
   if(!claimLines.isEmpty()){Map<String,Object> preview=new java.util.LinkedHashMap<>();preview.put("supported",supported);preview.put("lines",claimLines);preview.put("claim_amount",claim);preview.put("payable_amount",((BigDecimal)h.get("grand_total")).subtract(claim));h.put("claim_preview",preview);}
  }
  return h;
 }
 private Object normalizeJsonb(Object value){
  if(value==null)return null;
  try{return new com.fasterxml.jackson.databind.ObjectMapper().readValue(String.valueOf(value),Object.class);}
  catch(Exception ex){throw new IllegalStateException("Could not normalize persisted procurement JSONB response",ex);}
 }
 @GetMapping("/invoices") public List<Map<String,Object>> listProcurementInvoices(HttpServletRequest req){auth.requirePage(req,PAGE);return db.queryForList("SELECT p.id,p.supplier_id,s.supplier_name,p.supplier_invoice_number,p.invoice_date,p.intake_status,p.grand_total,p.round_off_amount,p.supplier_declared_grand_total,p.supplier_claim_amount,p.payable_amount,p.price_approval_status,p.invoice_file_path,p.purchase_order_id,o.order_number,p.goods_receipt_id,p.created_at,(p.intake_status IN ('DRAFT','REVIEW') AND EXISTS(SELECT 1 FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_order_lines pol ON pol.order_id=p.purchase_order_id AND pol.medicine_id=pl.medicine_id WHERE pl.purchase_id=p.id AND pl.purchase_rate<>pol.ptr AND pl.approved_rate IS DISTINCT FROM pl.purchase_rate)) AS price_approval_needed FROM pharmacy_purchase_invoices p JOIN pharmacy_suppliers s ON s.id=p.supplier_id LEFT JOIN pharmacy_purchase_orders o ON o.id=p.purchase_order_id WHERE p.business_id=? AND p.branch_id=? ORDER BY p.created_at DESC,p.id DESC",auth.businessId(req),auth.activeBranch(req));}
 @GetMapping("/invoices/{id}/history") public List<Map<String,Object>> invoiceHistory(HttpServletRequest req,@PathVariable long id){auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=?)",id,b,br))bad("Purchase invoice not found in the active branch");return db.queryForList("SELECT a.*,u.username AS actor_name FROM pharmacy_procurement_audit a LEFT JOIN app_users u ON u.id=a.actor_id WHERE a.entity_type='PURCHASE_INVOICE' AND a.entity_id=? AND a.business_id=? AND a.branch_id=? ORDER BY a.created_at,a.id",id,b,br);}

 @PutMapping("/grns/{id}/lines/{lineId}/inspection") @Transactional public Map<String,Object> inspectGrnLine(HttpServletRequest req,@PathVariable long id,@PathVariable long lineId,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  Map<String,Object> header=db.queryForMap("SELECT status FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!"PENDING_INSPECTION".equals(header.get("status")))conflict("Only a GRN awaiting inspection can be changed");
  Map<String,Object> line=db.queryForMap("SELECT * FROM pharmacy_goods_receipt_lines WHERE id=? AND grn_id=? FOR UPDATE",lineId,id);
  BigDecimal received=(BigDecimal)line.get("received_quantity"),accepted=dec(body,"acceptedQuantity"),rejected=dec(body,"rejectedQuantity"),damaged=dec(body,"damagedQuantity");
  if(accepted.signum()<0||rejected.signum()<0||damaged.signum()<0)bad("Inspection quantities cannot be negative");if(accepted.add(rejected).add(damaged).compareTo(received)!=0)bad("Inspection quantities must exactly reconcile to the received quantity; no units may remain unaccounted for");
  boolean wrong=Boolean.TRUE.equals(body.get("wrongMedicine"));if(wrong&&accepted.signum()>0)bad("Wrong medicine cannot be accepted into stock");if(accepted.signum()>0){Date expiry=date(body.get("expiryDate")),manufactured=date(body.get("manufacturingDate"));if(expiry==null||!expiry.toLocalDate().isAfter(java.time.LocalDate.now()))bad("Accepted stock requires a future expiry date");if(manufactured!=null&&manufactured.toLocalDate().isAfter(java.time.LocalDate.now()))bad("Manufacturing date cannot be in the future");if(manufactured!=null&&!expiry.toLocalDate().isAfter(manufactured.toLocalDate()))bad("Expiry date must be after manufacturing date");if(str(body,"batchNumber").isBlank())bad("Accepted stock requires a batch number");if(dec(body,"mrp").signum()<=0)bad("Accepted stock requires a positive MRP");}
  String status=accepted.signum()>0?"ACCEPTED":"REJECTED";
  db.update("UPDATE pharmacy_goods_receipt_lines SET barcode=?,batch_number=?,manufacturing_date=?,expiry_date=?,mrp=?,accepted_quantity=?,rejected_quantity=?,damaged_quantity=?,wrong_medicine=?,inspection_status=?,photo_paths=?,notes=? WHERE id=? AND grn_id=?",str(body,"barcode"),str(body,"batchNumber"),date(body.get("manufacturingDate")),date(body.get("expiryDate")),dec(body,"mrp"),accepted,rejected,damaged,wrong,status,attachmentPaths(body.get("photoPaths"),b,br),str(body,"notes"),lineId,id);
  audit(b,br,"GRN",id,"LINE_INSPECTED",auth.userId(req),line,body,null);return grn(id,b,br);
 }
 @PostMapping("/grns/{id}/cold-chain-release") @Transactional public Map<String,Object> releaseColdChain(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  Map<String,Object> h=db.queryForMap("SELECT * FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);
  String status=String.valueOf(h.get("cold_chain_status"));
  if(!"BREACHED".equals(status)&&!"PENDING_VERIFICATION".equals(status))conflict("Only a GRN with an unresolved cold-chain hold can be released");
  List<Map<String,Object>> coldLines=db.queryForList("SELECT DISTINCT m.id,m.medicine_name,m.cold_chain_required,m.cold_chain_min_temp_c,m.cold_chain_max_temp_c,m.cold_chain_max_excursion_minutes FROM pharmacy_goods_receipt_lines l JOIN pharmacy_medicines m ON m.id=l.medicine_id WHERE l.grn_id=? AND m.cold_chain_required=TRUE",id);
  if(coldLines.isEmpty())conflict("Cold-chain release requires at least one medicine marked as cold-chain controlled");
  if(body.get("observedMinC")==null||body.get("observedMaxC")==null||body.get("observedExcursionMinutes")==null)bad("Observed minimum, maximum and excursion duration are all required for cold-chain release");
   BigDecimal observedMin=dec(body,"observedMinC"),observedMax=dec(body,"observedMaxC"),observedExcursion=dec(body,"observedExcursionMinutes");
  for(Map<String,Object> medicine:coldLines){if(medicine.get("cold_chain_min_temp_c")==null||medicine.get("cold_chain_max_temp_c")==null||medicine.get("cold_chain_max_excursion_minutes")==null)conflict("Configure validated temperature and excursion-duration limits for every controlled medicine before release");if(observedMin.compareTo((BigDecimal)medicine.get("cold_chain_min_temp_c"))<0||observedMax.compareTo((BigDecimal)medicine.get("cold_chain_max_temp_c"))>0)conflict("Observed temperature is outside the configured validated range for medicine "+medicine.get("medicine_name"));if(observedExcursion.compareTo(new BigDecimal(String.valueOf(medicine.get("cold_chain_max_excursion_minutes"))))>0)conflict("Observed excursion duration exceeds the configured validated limit for medicine "+medicine.get("medicine_name"));}

  if(!"PENDING_INSPECTION".equals(String.valueOf(h.get("status"))))conflict("Cold-chain release is allowed only before GRN posting");
  if(actor.equals(h.get("received_by")))conflict("Cold-chain release requires an independent authorised reviewer; the GRN receiver cannot release their own hold");
  if(observedMin.compareTo(observedMax)>0)bad("Observed minimum temperature cannot exceed observed maximum temperature");
  if(observedExcursion.signum()<0)bad("Observed excursion duration cannot be negative");
  String evidence=required(body,"evidenceReference"),action=required(body,"correctiveAction"),reason=required(body,"releaseReason");
  db.update("INSERT INTO pharmacy_grn_cold_chain_releases(business_id,branch_id,grn_id,observed_min_c,observed_max_c,observed_excursion_minutes,evidence_reference,corrective_action,release_reason,released_by) VALUES(?,?,?,?,?,?,?,?,?,?)",b,br,id,observedMin,observedMax,observedExcursion,evidence,action,reason,actor);
  db.update("UPDATE pharmacy_goods_receipts SET cold_chain_status='MAINTAINED' WHERE id=? AND business_id=? AND branch_id=?",id,b,br);
  audit(b,br,"GRN",id,"COLD_CHAIN_RELEASED",actor,h,Map.of("observedMinC",observedMin,"observedMaxC",observedMax,"observedExcursionMinutes",observedExcursion,"evidenceReference",evidence,"correctiveAction",action,"releaseReason",reason),reason);
  return grn(id,b,br);
 }
 @PostMapping("/grns/{id}/approve-and-post") @Transactional public Map<String,Object> approveAndPostGrn(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);
  Map<String,Object> h=db.queryForMap("SELECT * FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!"PENDING_INSPECTION".equals(h.get("status")))conflict("GRN is not awaiting inspection");if(actor.equals(h.get("received_by")))conflict("GRN approval requires maker-checker separation; the receiver cannot approve and post their own GRN");
  Map<String,Object> beforeState=grn(id,b,br);if(Boolean.FALSE.equals(body.get("approve"))){String reason=required(body,"reason");db.update("UPDATE pharmacy_goods_receipts SET status='REJECTED',inspection_notes=COALESCE(inspection_notes,'')||? WHERE id=?", "\nRejected: "+reason,id);Map<String,Object> afterState=grn(id,b,br);audit(b,br,"GRN",id,"REJECTED",actor,beforeState,afterState,reason);return afterState;}
  if("DIRECT_INVOICE".equals(String.valueOf(h.get("source_type")))&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoices WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=? AND intake_status IN ('DRAFT','REVIEW'))",h.get("supplier_invoice_id"),h.get("supplier_id"),b,br))conflict("A direct-invoice GRN cannot be approved after its source supplier invoice is cancelled or leaves draft review.");
  String coldChainStatus=String.valueOf(h.get("cold_chain_status"));
  if("BREACHED".equals(coldChainStatus)||"PENDING_VERIFICATION".equals(coldChainStatus))conflict("Cold-chain breach or pending verification must be resolved and approved before stock can be posted");
  List<Map<String,Object>> lines=db.queryForList("SELECT * FROM pharmacy_goods_receipt_lines WHERE grn_id=? FOR UPDATE",id);if(lines.isEmpty())bad("GRN must contain at least one line");
  boolean hasExcess=lines.stream().anyMatch(line->((BigDecimal)line.get("excess_quantity")).signum()>0);String excessReason=hasExcess?required(body,"excessApprovalReason"):"";
  for(Map<String,Object> l:lines){String inspectionStatus=String.valueOf(l.get("inspection_status"));if(!"ACCEPTED".equals(inspectionStatus)&&!"REJECTED".equals(inspectionStatus))conflict("Every GRN line must be fully inspected before posting");BigDecimal q=(BigDecimal)l.get("accepted_quantity"),free=(BigDecimal)l.get("free_quantity"),rejected=(BigDecimal)l.get("rejected_quantity"),damaged=(BigDecimal)l.get("damaged_quantity");BigDecimal received=(BigDecimal)l.get("received_quantity");if(q.add(rejected).add(damaged).compareTo(received)!=0)conflict("GRN line inspection does not reconcile to the received quantity");BigDecimal unavailable=rejected.add(damaged);if(q.signum()>0){Date expiry=(Date)l.get("expiry_date");String batch=(String)l.get("batch_number");if(batch==null||batch.isBlank()||expiry==null||!expiry.toLocalDate().isAfter(java.time.LocalDate.now()))bad("Accepted stock requires batch number and future expiry");long med=((Number)l.get("medicine_id")).longValue();BigDecimal rate=(BigDecimal)l.get("purchase_rate");Long batchId=db.query("SELECT id FROM pharmacy_stock_batches WHERE business_id=? AND branch_id=? AND medicine_id=? AND batch_number=? AND expiry_date=? FOR UPDATE",rs->rs.next()?rs.getLong(1):null,b,br,med,batch,expiry);if(batchId==null)batchId=db.queryForObject("INSERT INTO pharmacy_stock_batches(business_id,branch_id,medicine_id,batch_number,expiry_date,purchase_rate,mrp,quantity_on_hand) VALUES(?,?,?,?,?,?,?,0) RETURNING id",Long.class,b,br,med,batch,expiry,rate,l.get("mrp"));db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand+?,purchase_rate=?,mrp=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",q.add(free),rate,l.get("mrp"),batchId);BigDecimal balance=db.queryForObject("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=?",BigDecimal.class,batchId);db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_in,balance_after,notes) VALUES(?,?,'PURCHASE_RECEIPT','GRN',?,?,?,?)",med,batchId,id,q.add(free),balance,free.signum()>0?"Accepted goods receipt including free quantity":"Accepted goods receipt");}if(l.get("order_line_id")!=null)db.update("UPDATE pharmacy_purchase_order_lines SET received_quantity=received_quantity+?,rejected_quantity=rejected_quantity+?,outstanding_quantity=GREATEST(0,outstanding_quantity-?-?) WHERE id=?",q,unavailable,q,unavailable,l.get("order_line_id"));}
  db.update("UPDATE pharmacy_goods_receipts SET status='POSTED',approved_by=?,approved_at=CURRENT_TIMESTAMP,posted_at=CURRENT_TIMESTAMP WHERE id=?",actor,id);
  if(h.get("order_id")!=null)db.update("UPDATE pharmacy_purchase_orders o SET status=CASE WHEN EXISTS(SELECT 1 FROM pharmacy_purchase_order_lines l WHERE l.order_id=o.id AND l.outstanding_quantity>0) THEN 'PARTIALLY_RECEIVED' ELSE 'RECEIVED' END WHERE o.id=?",h.get("order_id"));
  Map<String,Object> afterState=grn(id,b,br);audit(b,br,"GRN",id,"POSTED",actor,beforeState,afterState,excessReason.isBlank()?null:excessReason);return afterState;
 }
 private void reopenOrderLine(Object orderLineId,BigDecimal accepted,BigDecimal rejected){
  db.update("UPDATE pharmacy_purchase_order_lines SET received_quantity=GREATEST(0,received_quantity-?),rejected_quantity=GREATEST(0,rejected_quantity-?),outstanding_quantity=GREATEST(0,ordered_quantity-GREATEST(0,received_quantity-?)-GREATEST(0,rejected_quantity-?)) WHERE id=?",accepted,rejected,accepted,rejected,orderLineId);
 }
 private void refreshOrderStatus(Object orderId){
  db.update("UPDATE pharmacy_purchase_orders o SET status=CASE WHEN NOT EXISTS(SELECT 1 FROM pharmacy_purchase_order_lines l WHERE l.order_id=o.id AND (l.received_quantity>0 OR l.rejected_quantity>0)) THEN 'APPROVED' WHEN EXISTS(SELECT 1 FROM pharmacy_purchase_order_lines l WHERE l.order_id=o.id AND l.outstanding_quantity>0) THEN 'PARTIALLY_RECEIVED' ELSE 'RECEIVED' END WHERE o.id=? AND o.status IN ('APPROVED','PARTIALLY_RECEIVED','RECEIVED')",orderId);
 }
 @PostMapping("/grns/{id}/reverse") @Transactional public Map<String,Object> reversePostedGrn(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CANCEL");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);String reason=required(body,"reason");
  Map<String,Object> h=db.queryForMap("SELECT * FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);
  if(!"POSTED".equals(String.valueOf(h.get("status"))))conflict("Only a posted GRN can be reversed");Map<String,Object> beforeState=grn(id,b,br);
  if(actor.equals(h.get("received_by")))conflict("GRN reversal requires an independent authorised reviewer");
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_invoice_grns x JOIN pharmacy_purchase_invoices i ON i.id=x.purchase_invoice_id WHERE x.grn_id=? AND i.business_id=? AND i.branch_id=? AND i.intake_status IN ('DRAFT','REVIEW','POSTED'))",id,b,br))conflict("Cancel an unposted linked invoice or reverse the posted supplier invoice before reversing its GRN; invoice allocations must not outlive the receipt");
  List<Map<String,Object>> rows=db.queryForList("SELECT l.medicine_id,l.accepted_quantity+l.free_quantity-l.reversed_quantity-l.reversed_free_quantity AS reversal_quantity,b.id AS batch_id,b.quantity_on_hand,COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id),0) AS blocked_quantity FROM pharmacy_goods_receipt_lines l JOIN pharmacy_stock_batches b ON b.business_id=? AND b.branch_id=? AND b.medicine_id=l.medicine_id AND b.batch_number=l.batch_number AND b.expiry_date=l.expiry_date WHERE l.grn_id=? AND l.accepted_quantity+l.free_quantity-l.reversed_quantity-l.reversed_free_quantity>0 ORDER BY b.id FOR UPDATE OF b",b,br,id);
  // Multiple receipt lines can legitimately resolve to the same medicine/batch/expiry row.
  // Aggregate first so per-line checks cannot consume stock already reserved by inventory blocks.
  Map<Long,Map<String,Object>> reversalByBatch=new java.util.LinkedHashMap<>();
  for(Map<String,Object> row:rows){long batch=((Number)row.get("batch_id")).longValue();Map<String,Object> aggregate=reversalByBatch.get(batch);if(aggregate==null){aggregate=new java.util.LinkedHashMap<>();aggregate.put("batch_id",batch);aggregate.put("medicine_id",row.get("medicine_id"));aggregate.put("quantity_on_hand",row.get("quantity_on_hand"));aggregate.put("blocked_quantity",row.get("blocked_quantity"));aggregate.put("reversal_quantity",BigDecimal.ZERO);reversalByBatch.put(batch,aggregate);}aggregate.put("reversal_quantity",((BigDecimal)aggregate.get("reversal_quantity")).add((BigDecimal)row.get("reversal_quantity")));}
  for(Map<String,Object> row:reversalByBatch.values()){BigDecimal q=(BigDecimal)row.get("reversal_quantity"),physical=(BigDecimal)row.get("quantity_on_hand"),blocked=(BigDecimal)row.get("blocked_quantity");if(physical.subtract(blocked).compareTo(q)<0)conflict("GRN stock cannot be reversed because some units are sold, blocked or otherwise unavailable");}
  if(rows.isEmpty()&&db.queryForObject("SELECT COUNT(*) FROM pharmacy_goods_receipt_lines WHERE grn_id=?",Integer.class,id)>0)conflict("GRN has no traceable stock batch for reversal");
  for(Map<String,Object> row:reversalByBatch.values()){BigDecimal q=(BigDecimal)row.get("reversal_quantity");long batch=((Number)row.get("batch_id")).longValue(),medicine=((Number)row.get("medicine_id")).longValue();if(q.signum()<=0)continue;int changed=db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand-?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND quantity_on_hand-COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=pharmacy_stock_batches.id),0)>=?",q,batch,q);if(changed!=1)conflict("Stock changed or became blocked during GRN reversal; no partial reversal was committed");BigDecimal balance=db.queryForObject("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=?",BigDecimal.class,batch);db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_out,balance_after,notes) VALUES(?,?,'PURCHASE_REVERSAL','GRN_REVERSAL',?,?,?,?)",medicine,batch,id,q,balance,"GRN reversal: "+reason);}
  if(h.get("order_id")!=null){for(Map<String,Object> row:db.queryForList("SELECT order_line_id,accepted_quantity-reversed_quantity AS accepted,rejected_quantity+damaged_quantity-reversed_rejected_quantity AS unavailable FROM pharmacy_goods_receipt_lines WHERE grn_id=? AND order_line_id IS NOT NULL",id))reopenOrderLine(row.get("order_line_id"),(BigDecimal)row.get("accepted"),(BigDecimal)row.get("unavailable"));refreshOrderStatus(h.get("order_id"));}
  db.update("UPDATE pharmacy_goods_receipts SET status='REVERSED',reversed_by=?,reversed_at=CURRENT_TIMESTAMP,reversal_reason=? WHERE id=?",actor,reason,id);
  Map<String,Object> afterState=grn(id,b,br);audit(b,br,"GRN",id,"REVERSED",actor,beforeState,afterState,reason);return afterState;
 }
 private void matchInvoiceToGrn(long invoiceId,long grnId,long b,long br,UUID actor){
  List<Map<String,Object>> postedGrn=db.queryForList("SELECT g.id,g.order_id,g.supplier_id FROM pharmacy_goods_receipts g WHERE g.id=? AND g.business_id=? AND g.branch_id=? AND g.status='POSTED' FOR UPDATE",grnId,b,br);if(postedGrn.isEmpty())conflict("Only a posted GRN from this branch can be linked. A reversed GRN cannot be used again");Map<String,Object> g=postedGrn.get(0);
  Map<String,Object> invoice=db.queryForMap("SELECT supplier_id,intake_status,business_id,branch_id,purchase_order_id FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",invoiceId,b,br);
  if(!"DRAFT".equals(invoice.get("intake_status"))&&!"REVIEW".equals(invoice.get("intake_status")))conflict("Only a draft invoice can be linked to a GRN");
  if(!invoice.get("supplier_id").equals(g.get("supplier_id")))conflict("Invoice and GRN must belong to the same supplier");
  if(invoice.get("purchase_order_id")!=null&&!invoice.get("purchase_order_id").equals(g.get("order_id")))conflict("A PO-based invoice can only be linked to a GRN from the same purchase order");
  db.update("UPDATE pharmacy_purchase_invoices SET business_id=?,branch_id=?,purchase_order_id=COALESCE(purchase_order_id,?) WHERE id=?",b,br,g.get("order_id"),invoiceId);
  int linkCreated=db.update("INSERT INTO pharmacy_purchase_invoice_grns(purchase_invoice_id,grn_id,business_id,branch_id,linked_by) VALUES(?,?,?,?,?) ON CONFLICT(purchase_invoice_id,grn_id) DO NOTHING",invoiceId,grnId,b,br,actor);
  List<Map<String,Object>> lines=db.queryForList("SELECT id,medicine_id,batch_number,expiry_date,quantity,free_quantity FROM pharmacy_purchase_lines WHERE purchase_id=? ORDER BY id FOR UPDATE",invoiceId);
  if(linkCreated==1)for(Map<String,Object> line:lines){
   BigDecimal need=((BigDecimal)line.get("quantity")).subtract(db.queryForObject("SELECT COALESCE(SUM(allocated_quantity),0) FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_line_id=?",BigDecimal.class,line.get("id")));
   BigDecimal freeNeed=((BigDecimal)line.get("free_quantity")).subtract(db.queryForObject("SELECT COALESCE(SUM(allocated_free_quantity),0) FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_line_id=?",BigDecimal.class,line.get("id")));
   if(need.signum()<=0&&freeNeed.signum()<=0)continue;
   List<Map<String,Object>> receipts=db.queryForList("SELECT l.id,l.accepted_quantity,l.free_quantity FROM pharmacy_goods_receipt_lines l WHERE l.grn_id=? AND l.medicine_id=? AND (COALESCE(?,'')='' OR COALESCE(l.batch_number,'')=COALESCE(?,'')) AND (CAST(? AS DATE) IS NULL OR l.expiry_date IS NOT DISTINCT FROM ?) ORDER BY l.id FOR UPDATE",grnId,line.get("medicine_id"),line.get("batch_number"),line.get("batch_number"),line.get("expiry_date"),line.get("expiry_date"));
   for(Map<String,Object> receipt:receipts){
    BigDecimal available=((BigDecimal)receipt.get("accepted_quantity")).subtract(db.queryForObject("SELECT COALESCE(SUM(allocated_quantity),0) FROM pharmacy_purchase_invoice_grn_allocations WHERE grn_line_id=?",BigDecimal.class,receipt.get("id")));
    BigDecimal freeAvailable=((BigDecimal)receipt.get("free_quantity")).subtract(db.queryForObject("SELECT COALESCE(SUM(allocated_free_quantity),0) FROM pharmacy_purchase_invoice_grn_allocations WHERE grn_line_id=?",BigDecimal.class,receipt.get("id")));
    BigDecimal q=need.min(available.max(BigDecimal.ZERO)),fq=freeNeed.min(freeAvailable.max(BigDecimal.ZERO));
    if(q.signum()>0||fq.signum()>0){db.update("INSERT INTO pharmacy_purchase_invoice_grn_allocations(purchase_invoice_id,business_id,branch_id,purchase_line_id,grn_id,grn_line_id,allocated_quantity,allocated_free_quantity) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(purchase_line_id,grn_line_id) DO NOTHING",invoiceId,b,br,line.get("id"),grnId,receipt.get("id"),q,fq);need=need.subtract(q);freeNeed=freeNeed.subtract(fq);}
   }
  }
 }
 @PostMapping("/invoices/{invoiceId}/link-grn") @Transactional public Map<String,Object> linkInvoiceToGrn(HttpServletRequest req,@PathVariable long invoiceId,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);long grnId=num(body,"grnId");
  matchInvoiceToGrn(invoiceId,grnId,b,br,auth.userId(req));
  audit(b,br,"PURCHASE_INVOICE",invoiceId,"GRN_LINKED",auth.userId(req),null,body,null);
  Map<String,Object> result=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=?",invoiceId);
  result.put("grn_allocations",db.queryForList("SELECT a.*,pl.medicine_id,gl.batch_number,gl.expiry_date FROM pharmacy_purchase_invoice_grn_allocations a JOIN pharmacy_purchase_lines pl ON pl.id=a.purchase_line_id JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id WHERE a.purchase_invoice_id=? ORDER BY a.id",invoiceId));
  return result;
 }
 @PutMapping("/orders/{id}") @Transactional public Map<String,Object> amendOrder(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> before=order(id,b,br);long supplier=((Number)before.get("supplier_id")).longValue();
  int n=db.update("UPDATE pharmacy_purchase_orders SET expected_delivery_date=?,terms_conditions=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('DRAFT','RETURNED') AND business_id=? AND branch_id=?",date(body.get("expectedDeliveryDate")),str(body,"termsConditions"),id,b,br);
  if(n!=1)conflict("Only draft or returned purchase orders can be amended");
  if(body.containsKey("lines")){List<?> items=(List<?>)body.get("lines");if(items==null||items.isEmpty())bad("An amended purchase order must contain at least one medicine line");
   if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts WHERE order_id=? AND status='POSTED')",id))conflict("Purchase order lines cannot be amended after goods receipt posting");
   Long rid=nullableLong(before.get("requisition_id"));if(rid!=null)db.queryForObject("SELECT id FROM pharmacy_purchase_requisitions WHERE id=? FOR UPDATE",Long.class,rid);
   // Draft amendment replaces the complete line set; superseded quantities must not remain.
   db.update("DELETE FROM pharmacy_purchase_order_lines WHERE order_id=?",id);
   java.util.Set<Long> medicines=new java.util.HashSet<>();
   for(Object item:items){Map<String,Object> l=map(item);long medicine=num(l,"medicineId");if(!medicines.add(medicine))bad("A medicine can appear only once in a purchase order");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active)",medicine,b))bad("Select a valid active medicine");
    BigDecimal q=positive(l,"quantity"),free=resolveSchemeFreeQuantity(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),q,dec(l,"freeQuantity"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),rate=positive(l,"ptr"),discount=resolveSchemePercent(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),dec(l,"discountPct"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),scheme=resolveFixedSchemeAmount(b,supplier,num(l,"medicineId"),str(l,"schemeCode"),q,dec(l,"schemeAmount"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)),gst=dec(l,"gstRate");if(free.signum()<0||discount.signum()<0||discount.compareTo(new BigDecimal("100"))>0||scheme.signum()<0||gst.signum()<0||gst.compareTo(new BigDecimal("100"))>0)bad("Invalid free quantity, discount, scheme or GST");BigDecimal manualDiscount=dec(l,"discountAmount").setScale(2,java.math.RoundingMode.HALF_UP),gross=q.multiply(rate).setScale(2,java.math.RoundingMode.HALF_UP),percentageDiscount=gross.multiply(discount).movePointLeft(2).setScale(2,java.math.RoundingMode.HALF_UP),discountedBase=gross.subtract(percentageDiscount).subtract(manualDiscount);if(!str(l,"schemeCode").isBlank()&&manualDiscount.signum()>0)bad("Manual Discount Amount cannot be combined with a supplier scheme on the same invoice line");if(manualDiscount.signum()<0||discountedBase.signum()<0)bad("Manual Discount Amount cannot be negative or exceed the PO line value after percentage discount");if(scheme.compareTo(discountedBase)>0)bad("Scheme amount cannot exceed the PO line value after percentage and manual discounts");
    if(rid!=null){BigDecimal available=db.queryForObject("SELECT COALESCE((SELECT requested_quantity FROM pharmacy_purchase_requisition_lines WHERE requisition_id=? AND medicine_id=?),0)-COALESCE((SELECT SUM(pol.ordered_quantity) FROM pharmacy_purchase_orders po JOIN pharmacy_purchase_order_lines pol ON pol.order_id=po.id WHERE po.requisition_id=? AND po.id<>? AND po.status NOT IN ('CANCELLED','REJECTED') AND pol.medicine_id=?),0)",BigDecimal.class,rid,medicine,rid,id,medicine);if(q.compareTo(available)>0)bad("PO quantity exceeds the remaining approved requisition quantity for medicine "+medicine);}
    BigDecimal total=discountedBase.subtract(scheme).multiply(BigDecimal.ONE.add(gst.movePointLeft(2)));
    db.update("INSERT INTO pharmacy_purchase_order_lines(order_id,medicine_id,ordered_quantity,free_quantity,outstanding_quantity,ptr,pts,discount_pct,discount_amount,scheme_code,scheme_amount,gst_rate,line_total,batch_number,scheme_promotion_source_snapshot) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",id,medicine,q,free,q,rate,dec(l,"pts"),discount,manualDiscount,str(l,"schemeCode"),scheme,gst,total,str(l,"batchNumber"),schemePromotionSource(b,supplier,medicine,str(l,"schemeCode"),db.queryForObject("SELECT order_date FROM pharmacy_purchase_orders WHERE id=?",java.sql.Date.class,id)));}
   db.update("UPDATE pharmacy_purchase_orders SET subtotal=x.sub,discount_total=x.dis,tax_total=x.tax,expected_total=x.total FROM (SELECT COALESCE(SUM(ordered_quantity*ptr),0) sub,COALESCE(SUM(ordered_quantity*ptr*discount_pct/100+discount_amount+scheme_amount),0) dis,COALESCE(SUM(line_total),0)-COALESCE(SUM(ordered_quantity*ptr*(1-discount_pct/100)-discount_amount-scheme_amount),0) tax,COALESCE(SUM(line_total),0) total FROM pharmacy_purchase_order_lines WHERE order_id=?) x WHERE id=?",id,id);
  }
  String amendmentReason=required(body,"reason");audit(b,br,"PURCHASE_ORDER",id,"AMENDED",auth.userId(req),before,body,amendmentReason);return order(id,b,br);
 }
 @PostMapping("/orders/{id}/cancel") @Transactional public Map<String,Object> cancelOrder(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CANCEL");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  String reason=required(body,"reason");
  Map<String,Object> before=db.query("SELECT * FROM pharmacy_purchase_orders WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",rs->rs.next()?new org.springframework.jdbc.core.ColumnMapRowMapper().mapRow(rs,0):null,id,b,br);
  if(before==null)bad("Purchase order not found in the active branch");
  String status=String.valueOf(before.get("status"));
  if(!Set.of("DRAFT","PENDING_APPROVAL","APPROVED","PARTIALLY_RECEIVED").contains(status))conflict("Only open purchase orders with an outstanding balance can be cancelled");
  db.queryForList("SELECT id FROM pharmacy_purchase_order_lines WHERE order_id=? FOR UPDATE",id);
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts WHERE order_id=? AND status NOT IN ('POSTED','CANCELLED','REJECTED'))",id))conflict("Resolve or cancel every pending goods receipt before cancelling the remaining purchase order quantity");
  BigDecimal outstanding=db.queryForObject("SELECT COALESCE(SUM(outstanding_quantity),0) FROM pharmacy_purchase_order_lines WHERE order_id=?",BigDecimal.class,id);
  if(outstanding==null||outstanding.signum()<=0)conflict("Purchase order has no outstanding quantity to cancel");
  db.update("UPDATE pharmacy_purchase_order_lines SET outstanding_quantity=0 WHERE order_id=? AND outstanding_quantity>0",id);
  int n=db.update("UPDATE pharmacy_purchase_orders SET status='CANCELLED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancel_reason=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND business_id=? AND branch_id=? AND status IN ('DRAFT','PENDING_APPROVAL','APPROVED','PARTIALLY_RECEIVED')",auth.userId(req),reason,id,b,br);
  if(n!=1)conflict("Purchase order changed while cancellation was being processed");
  Map<String,Object> after=order(id,b,br);audit(b,br,"PURCHASE_ORDER",id,"CANCELLED",auth.userId(req),before,after,reason);return after;
 }
 @GetMapping("/suppliers/{supplierId}/outstanding") public Map<String,Object> supplierOutstanding(HttpServletRequest req,@PathVariable long supplierId){
  auth.requirePage(req,PAGE);long b=auth.businessId(req),br=auth.activeBranch(req);
  if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE supplier_id=? AND business_id=? AND branch_id=? AND active)",supplierId,b,br))bad("Supplier is not active for the current business and branch");
  List<Map<String,Object>> invoices=db.queryForList("SELECT p.id,p.supplier_invoice_number,p.invoice_date,p.grand_total,p.supplier_claim_amount,p.payable_amount,COALESCE(SUM(a.amount) FILTER (WHERE v.status='POSTED'),0) allocated,COALESCE(SUM(a.amount) FILTER (WHERE v.status='PENDING_APPROVAL'),0) pending_reserved,GREATEST(0,p.payable_amount-COALESCE(SUM(a.amount) FILTER (WHERE v.status IN ('PENDING_APPROVAL','POSTED')),0)) outstanding,(CURRENT_DATE-p.invoice_date)::integer AS age_days FROM pharmacy_purchase_invoices p LEFT JOIN pharmacy_supplier_payment_invoice_allocations a ON a.purchase_invoice_id=p.id LEFT JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE p.supplier_id=? AND p.business_id=? AND p.branch_id=? AND p.intake_status='POSTED' GROUP BY p.id ORDER BY p.invoice_date,p.id",supplierId,b,br);
  BigDecimal balance=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplierId);
  BigDecimal current=BigDecimal.ZERO,days1to30=BigDecimal.ZERO,days31to60=BigDecimal.ZERO,days61to90=BigDecimal.ZERO,over90=BigDecimal.ZERO,total=BigDecimal.ZERO;
  for(Map<String,Object> invoice:invoices){BigDecimal due=(BigDecimal)invoice.get("outstanding");int age=((Number)invoice.get("age_days")).intValue();total=total.add(due);if(age<=0)current=current.add(due);else if(age<=30)days1to30=days1to30.add(due);else if(age<=60)days31to60=days31to60.add(due);else if(age<=90)days61to90=days61to90.add(due);else over90=over90.add(due);}
  Map<String,Object> ageing=Map.of("current",current,"days1to30",days1to30,"days31to60",days31to60,"days61to90",days61to90,"over90",over90,"totalOutstanding",total);
  return Map.of("supplierId",supplierId,"supplierWideLedgerBalance",balance,"branchOutstanding",total,"ageing",ageing,"invoices",invoices);
 }
 @PostMapping("/payments/{id}/reverse") @Transactional public Map<String,Object> reversePayment(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"REVERSE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> p=db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!"POSTED".equals(p.get("status")))conflict("Only posted payments can be reversed");
  String reason=required(body,"reason");long supplier=((Number)p.get("supplier_id")).longValue();BigDecimal amount=(BigDecimal)p.get("amount");db.queryForObject("SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE",Long.class,supplier);BigDecimal previous=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplier);
  db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES(?,'ADJUSTMENT','PAYMENT_REVERSAL',?,?,0,?,?)",supplier,id,amount,previous.add(amount),"Reversal: "+reason);
  db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='REVERSED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=?",auth.userId(req),required(body,"reason"),id);audit(b,br,"SUPPLIER_PAYMENT",id,"REVERSED",auth.userId(req),p,body,str(body,"reason"));return db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=?",id);
 }
 @PostMapping("/invoices/{id}/cancel") @Transactional public Map<String,Object> cancelInvoice(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CANCEL");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> p=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);
  String reason=required(body,"reason");
  if("POSTED".equals(p.get("intake_status"))){
   conflict("A posted purchase invoice cannot be cancelled until its linked GRN stock and supplier-payment allocations are reversed through an approved inventory and finance reversal workflow. No ledger-only reversal was applied.");
  }
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipts WHERE supplier_invoice_id=? AND business_id=? AND branch_id=? AND status IN ('DRAFT','PENDING_INSPECTION','PENDING_APPROVAL','APPROVED'))",id,b,br))
   conflict("Resolve or reject every pending direct-invoice GRN before cancelling its source supplier invoice.");
  if(db.queryForObject("SELECT COUNT(*) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE a.purchase_invoice_id=? AND v.status IN ('PENDING_APPROVAL','APPROVED','POSTED')",Integer.class,id)>0)
   conflict("Remove or reverse supplier payment allocations before cancelling this invoice.");
  // A cancelled unposted invoice must release its GRN reservations so another valid invoice can reconcile the same accepted receipt quantities.
  db.update("DELETE FROM pharmacy_purchase_invoice_grn_allocations WHERE purchase_invoice_id=? AND business_id=? AND branch_id=?",id,b,br);
  db.update("DELETE FROM pharmacy_purchase_invoice_grns WHERE purchase_invoice_id=? AND business_id=? AND branch_id=?",id,b,br);
  db.update("UPDATE pharmacy_purchase_invoices SET intake_status='CANCELLED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=?",auth.userId(req),reason,id);
  audit(b,br,"PURCHASE_INVOICE",id,"CANCELLED",auth.userId(req),p,body,str(body,"reason"));return db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=?",id);
 }
 @PostMapping("/invoices/{id}/reverse") @Transactional public Map<String,Object> reversePostedInvoice(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CANCEL");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  Map<String,Object> invoice=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=?",id,b,br);
  String reason=required(body,"reason");
  // Lock vouchers before the invoice, matching payment approval's voucher -> invoice lock order.
  List<Map<String,Object>> activeAllocations=db.queryForList("""
   SELECT v.id,v.status FROM pharmacy_supplier_payment_invoice_allocations a
   JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id
   WHERE a.purchase_invoice_id=? AND v.status IN ('PENDING_APPROVAL','APPROVED','POSTED')
   ORDER BY v.id FOR UPDATE OF v
   """,id);
  if(!activeAllocations.isEmpty())conflict("Reverse or reject every linked payment voucher before reversing this invoice. A voucher allocated to multiple invoices must be reversed as a whole.");
  invoice=db.queryForMap("SELECT * FROM pharmacy_purchase_invoices WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);
  if(!"POSTED".equals(String.valueOf(invoice.get("intake_status"))))conflict("Only a posted supplier invoice can be reversed.");
  UUID actor=auth.userId(req);requireSecondPerson(actor,invoice.get("invoice_posted_by"),b,br,"The user who posted this invoice cannot reverse it. A different authorised user must reverse it");
  if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_purchase_returns WHERE purchase_id=? AND status='POSTED')",id))conflict("This invoice has a posted purchase return, so it cannot be reversed");
  long supplier=((Number)invoice.get("supplier_id")).longValue();
  db.queryForObject("SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE",Long.class,supplier);
  List<Map<String,Object>> receipts=db.queryForList("SELECT g.id,g.order_id FROM pharmacy_goods_receipts g WHERE g.id IN (SELECT a.grn_id FROM pharmacy_purchase_invoice_grn_allocations a WHERE a.purchase_invoice_id=? UNION SELECT x.grn_id FROM pharmacy_purchase_invoice_grns x WHERE x.purchase_invoice_id=?) ORDER BY g.id FOR UPDATE",id,id);
  List<Map<String,Object>> stockRows=db.queryForList("""
   WITH allocated AS (
    SELECT b.id AS batch_id,gl.medicine_id,SUM(a.allocated_quantity+a.allocated_free_quantity) AS reversal_quantity
    FROM pharmacy_purchase_invoice_grn_allocations a
    JOIN pharmacy_goods_receipts g ON g.id=a.grn_id AND g.status='POSTED'
    JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id AND gl.grn_id=g.id
    JOIN pharmacy_stock_batches b ON b.business_id=a.business_id AND b.branch_id=a.branch_id
     AND b.medicine_id=gl.medicine_id AND b.batch_number=gl.batch_number AND b.expiry_date=gl.expiry_date
    WHERE a.purchase_invoice_id=? AND a.business_id=? AND a.branch_id=?
    GROUP BY b.id,gl.medicine_id
   )
   SELECT b.id AS batch_id,b.medicine_id,b.quantity_on_hand,
    COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed)
     FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id),0) AS blocked_quantity,
    a.reversal_quantity
   FROM allocated a JOIN pharmacy_stock_batches b ON b.id=a.batch_id
   ORDER BY b.id FOR UPDATE OF b
   """,id,b,br);
  if(stockRows.isEmpty())conflict("Invoice has no traceable posted GRN stock allocation. No financial reversal was applied.");
  BigDecimal allocatedTotal=BigDecimal.ZERO;
  for(Map<String,Object> row:stockRows){
   BigDecimal quantity=(BigDecimal)row.get("reversal_quantity");
   BigDecimal physical=(BigDecimal)row.get("quantity_on_hand");
   BigDecimal blocked=(BigDecimal)row.get("blocked_quantity");
   if(quantity==null||quantity.signum()<=0)conflict("Invoice has an empty stock reversal allocation.");
   if(physical.subtract(blocked).compareTo(quantity)<0)
    conflict("Invoice stock cannot be reversed safely because some allocated units have been sold, transferred, blocked or are otherwise unavailable. Resolve the inventory movement first.");
   allocatedTotal=allocatedTotal.add(quantity);
  }
  BigDecimal invoiceQuantity=db.queryForObject("SELECT COALESCE(SUM(quantity+free_quantity-claim_quantity),0) FROM pharmacy_purchase_lines WHERE purchase_id=?",BigDecimal.class,id);
  if(allocatedTotal.compareTo(invoiceQuantity)!=0)conflict("Invoice-to-GRN stock allocations do not reconcile exactly. No reversal was applied.");
  for(Map<String,Object> row:stockRows){
   long batchId=((Number)row.get("batch_id")).longValue();
   long medicineId=((Number)row.get("medicine_id")).longValue();
   BigDecimal quantity=(BigDecimal)row.get("reversal_quantity");
   int changed=db.update("UPDATE pharmacy_stock_batches SET quantity_on_hand=quantity_on_hand-?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND quantity_on_hand>=?",quantity,batchId,quantity);
   if(changed!=1)conflict("Stock changed while invoice reversal was being applied. Retry after reviewing inventory.");
   BigDecimal balance=db.queryForObject("SELECT quantity_on_hand FROM pharmacy_stock_batches WHERE id=?",BigDecimal.class,batchId);
   db.update("INSERT INTO pharmacy_stock_ledger(medicine_id,batch_id,transaction_type,reference_type,reference_id,quantity_out,balance_after,notes) VALUES(?,?,'PURCHASE_REVERSAL','PURCHASE_INVOICE_REVERSAL',?,?,?,?)",medicineId,batchId,id,quantity,balance,"Supplier invoice reversal: "+reason);
  }
  BigDecimal payable=(BigDecimal)invoice.get("payable_amount");
  BigDecimal previous=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplier);
  db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES(?,'ADJUSTMENT','PURCHASE_INVOICE_REVERSAL',?,0,?,?,?)",supplier,id,payable,previous.subtract(payable),"Supplier invoice reversal: "+reason);
  db.update("UPDATE pharmacy_purchase_invoices SET intake_status='CANCELLED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=? AND intake_status='POSTED'",auth.userId(req),reason,id);
  reopenReversedReceipts(id,receipts,b,br,actor,reason);
  audit(b,br,"PURCHASE_INVOICE",id,"REVERSED",actor,invoice,body,reason);
  return purchaseInvoice(id,b,br);
 }
 /** F-230: gives the reversed invoice's quantities back to the purchase order and marks the receipt lines so they cannot be used again. */
 private void reopenReversedReceipts(long invoiceId,List<Map<String,Object>> receipts,long b,long br,UUID actor,String reason){
  for(Map<String,Object> row:db.queryForList("SELECT a.grn_line_id,a.allocated_quantity,a.allocated_free_quantity,gl.order_line_id FROM pharmacy_purchase_invoice_grn_allocations a JOIN pharmacy_goods_receipt_lines gl ON gl.id=a.grn_line_id WHERE a.purchase_invoice_id=? ORDER BY a.id",invoiceId)){
   db.update("UPDATE pharmacy_goods_receipt_lines SET reversed_quantity=reversed_quantity+?,reversed_free_quantity=reversed_free_quantity+? WHERE id=?",row.get("allocated_quantity"),row.get("allocated_free_quantity"),row.get("grn_line_id"));
   if(row.get("order_line_id")!=null)reopenOrderLine(row.get("order_line_id"),(BigDecimal)row.get("allocated_quantity"),BigDecimal.ZERO);
  }
  for(Map<String,Object> line:db.queryForList("SELECT medicine_id,claim_rejected_quantity FROM pharmacy_purchase_lines WHERE purchase_id=? AND claim_rejected_quantity>0 ORDER BY id",invoiceId)){
   BigDecimal remaining=(BigDecimal)line.get("claim_rejected_quantity");
   for(Map<String,Object> row:db.queryForList("SELECT gl.id,gl.order_line_id,gl.rejected_quantity+gl.damaged_quantity-gl.reversed_rejected_quantity AS available FROM pharmacy_goods_receipt_lines gl JOIN pharmacy_purchase_invoice_grns x ON x.grn_id=gl.grn_id AND x.purchase_invoice_id=? WHERE gl.medicine_id=? ORDER BY gl.id",invoiceId,line.get("medicine_id"))){
    BigDecimal take=remaining.min((BigDecimal)row.get("available"));if(take.signum()<=0)continue;remaining=remaining.subtract(take);
    db.update("UPDATE pharmacy_goods_receipt_lines SET reversed_rejected_quantity=reversed_rejected_quantity+? WHERE id=?",take,row.get("id"));
    if(row.get("order_line_id")!=null)reopenOrderLine(row.get("order_line_id"),BigDecimal.ZERO,take);
   }
  }
  for(Map<String,Object> receipt:receipts){
   long grnId=((Number)receipt.get("id")).longValue();if(receipt.get("order_id")!=null)refreshOrderStatus(receipt.get("order_id"));
   if(exists("SELECT EXISTS(SELECT 1 FROM pharmacy_goods_receipt_lines WHERE grn_id=? AND accepted_quantity+free_quantity>reversed_quantity+reversed_free_quantity)",grnId))continue;
   Map<String,Object> before=grn(grnId,b,br);if(db.update("UPDATE pharmacy_goods_receipts SET status='REVERSED',reversed_by=?,reversed_at=CURRENT_TIMESTAMP,reversal_reason=? WHERE id=? AND status='POSTED'",actor,reason,grnId)==1)audit(b,br,"GRN",grnId,"REVERSED",actor,before,grn(grnId,b,br),reason);
  }
 }
 @GetMapping("/schemes") public List<Map<String,Object>> schemes(HttpServletRequest req){auth.requirePage(req,PAGE);return db.queryForList("SELECT ss.*,s.supplier_name,m.medicine_name FROM pharmacy_supplier_schemes ss JOIN pharmacy_suppliers s ON s.id=ss.supplier_id LEFT JOIN pharmacy_medicines m ON m.id=ss.medicine_id WHERE ss.business_id=? ORDER BY ss.active DESC,ss.valid_from DESC",auth.businessId(req));}
 @PostMapping("/schemes") @Transactional public Map<String,Object> createScheme(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  long supplier=num(body,"supplierId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_suppliers WHERE id=? AND business_id=? AND active)",supplier,b))bad("Scheme supplier must be active in the current business");
  String type=required(body,"schemeType");if(!Set.of("BUY_X_GET_Y","PERCENT_DISCOUNT","FIXED_DISCOUNT","FREE_QUANTITY","BONUS_STOCK").contains(type))bad("Unsupported supplier scheme type");
  BigDecimal buy=dec(body,"buyQuantity"),free=dec(body,"freeQuantity"),discount=dec(body,"discountValue");
  if(buy.signum()<0||free.signum()<0||discount.signum()<0)bad("Scheme quantities and discount cannot be negative");
  if(Set.of("BUY_X_GET_Y","FREE_QUANTITY","BONUS_STOCK").contains(type)&&(buy.signum()<=0||free.signum()<=0))bad("This scheme requires positive buy and free quantities");
  if("PERCENT_DISCOUNT".equals(type)&&(discount.signum()<=0||discount.compareTo(BigDecimal.valueOf(100))>0))bad("Percentage discount must be greater than zero and no more than 100");
  if("FIXED_DISCOUNT".equals(type)&&discount.signum()<=0)bad("Fixed discount must be greater than zero");
  String schemeCode=required(body,"schemeCode");if(schemeCode.length()>40)bad("Scheme code must be 40 characters or fewer");
  String source=String.valueOf(body.getOrDefault("promotionSource","DISTRIBUTOR"));if(!Set.of("MANUFACTURER","DISTRIBUTOR").contains(source))bad("Unsupported promotion source");
  Date from=Date.valueOf(required(body,"validFrom")),to=date(body.get("validTo"));if(to!=null&&to.before(from))bad("Scheme end date cannot be before its start date");
  Long medicine=nullableLong(body.get("medicineId"));if(medicine!=null&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active)",medicine,b))bad("Scheme medicine must be active");
  long id=db.queryForObject("INSERT INTO pharmacy_supplier_schemes(business_id,supplier_id,medicine_id,scheme_code,scheme_name,scheme_type,buy_quantity,free_quantity,discount_value,valid_from,valid_to,promotion_source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",Long.class,b,supplier,medicine,schemeCode,required(body,"schemeName"),type,buy,free,discount,from,to,source);
  audit(b,br,"SUPPLIER_SCHEME",id,"CREATED",auth.userId(req),null,body,null);return db.queryForMap("SELECT * FROM pharmacy_supplier_schemes WHERE id=?",id);
 }
 @PutMapping("/schemes/{id}") @Transactional public Map<String,Object> updateScheme(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);
  Map<String,Object> before=db.query("SELECT * FROM pharmacy_supplier_schemes WHERE id=? AND business_id=? FOR UPDATE",rs->rs.next()?new org.springframework.jdbc.core.ColumnMapRowMapper().mapRow(rs,0):null,id,b);if(before==null)bad("Supplier scheme not found in this business");
  String reason=required(body,"reason"),type=required(body,"schemeType");if(!Set.of("BUY_X_GET_Y","PERCENT_DISCOUNT","FIXED_DISCOUNT","FREE_QUANTITY","BONUS_STOCK").contains(type))bad("Unsupported supplier scheme type");
  BigDecimal buy=dec(body,"buyQuantity"),free=dec(body,"freeQuantity"),discount=dec(body,"discountValue");
  if(buy.signum()<0||free.signum()<0||discount.signum()<0)bad("Scheme quantities and discount cannot be negative");
  if(Set.of("BUY_X_GET_Y","FREE_QUANTITY","BONUS_STOCK").contains(type)&&(buy.signum()<=0||free.signum()<=0))bad("This scheme requires positive buy and free quantities");
  if("PERCENT_DISCOUNT".equals(type)&&(discount.signum()<=0||discount.compareTo(BigDecimal.valueOf(100))>0))bad("Percentage discount must be greater than zero and no more than 100");
  if("FIXED_DISCOUNT".equals(type)&&discount.signum()<=0)bad("Fixed discount must be greater than zero");
  String source=required(body,"promotionSource");if(!Set.of("MANUFACTURER","DISTRIBUTOR").contains(source))bad("Unsupported promotion source");
  Date from=Date.valueOf(required(body,"validFrom")),to=date(body.get("validTo"));if(to!=null&&to.before(from))bad("Scheme end date cannot be before its start date");
  Long medicine=nullableLong(body.get("medicineId"));if(medicine!=null&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_medicines WHERE id=? AND business_id=? AND active)",medicine,b))bad("Scheme medicine must be active");
  long supplier=num(body,"supplierId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_suppliers WHERE id=? AND business_id=? AND active)",supplier,b))bad("Scheme supplier must be active");
  db.update("UPDATE pharmacy_supplier_schemes SET supplier_id=?,medicine_id=?,scheme_name=?,scheme_type=?,buy_quantity=?,free_quantity=?,discount_value=?,valid_from=?,valid_to=?,promotion_source=? WHERE id=? AND business_id=?",supplier,medicine,required(body,"schemeName"),type,buy,free,discount,from,to,source,id,b);
  Map<String,Object> after=db.queryForMap("SELECT * FROM pharmacy_supplier_schemes WHERE id=?",id);audit(b,br,"SUPPLIER_SCHEME",id,"UPDATED",auth.userId(req),before,after,reason);return after;
 }
 @PostMapping("/schemes/{id}/end") @Transactional public Map<String,Object> endScheme(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"UPDATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);String reason=required(body,"reason");
  Map<String,Object> before=db.query("SELECT * FROM pharmacy_supplier_schemes WHERE id=? AND business_id=? FOR UPDATE",rs->rs.next()?new org.springframework.jdbc.core.ColumnMapRowMapper().mapRow(rs,0):null,id,b);if(before==null)bad("Supplier scheme not found in this business");
  if(Boolean.FALSE.equals(before.get("active")))conflict("Supplier scheme is already ended");
  db.update("UPDATE pharmacy_supplier_schemes SET active=FALSE,valid_to=CASE WHEN valid_from<=CURRENT_DATE THEN LEAST(COALESCE(valid_to,CURRENT_DATE),CURRENT_DATE) ELSE valid_to END WHERE id=? AND business_id=?",id,b);
  Map<String,Object> after=db.queryForMap("SELECT * FROM pharmacy_supplier_schemes WHERE id=?",id);audit(b,br,"SUPPLIER_SCHEME",id,"ENDED",auth.userId(req),before,after,reason);return after;
 }
 @PostMapping("/payments") @Transactional public Map<String,Object> createPayment(HttpServletRequest req,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"CREATE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);UUID actor=auth.userId(req);BigDecimal amount=positive(body,"amount");long supplier=num(body,"supplierId");if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=? AND active)",b,supplier,br))bad("Supplier is not active for the current branch");String mode=required(body,"paymentMode").toUpperCase(java.util.Locale.ROOT);if(!Set.of("CASH","BANK","UPI","NEFT","RTGS","IMPS","CHEQUE").contains(mode))bad("Unsupported supplier payment mode");String reference=str(body,"referenceNumber"),cheque=str(body,"chequeNumber");if(Set.of("BANK","UPI","NEFT","RTGS","IMPS").contains(mode)&&reference.isBlank())bad("Bank transfer, UPI and electronic payment require a transaction reference or UTR");if("CHEQUE".equals(mode)&&cheque.isBlank())bad("Cheque payment requires a cheque number");List<?> requested=(List<?>)body.getOrDefault("allocations",List.of());BigDecimal requestedTotal=BigDecimal.ZERO;java.util.Set<Long> invoiceIds=new java.util.HashSet<>();for(Object x:requested){Map<String,Object> a=map(x);requestedTotal=requestedTotal.add(positive(a,"amount"));long invoiceId=num(a,"invoiceId");if(!invoiceIds.add(invoiceId))bad("A supplier invoice can appear only once in a payment voucher");}if(requestedTotal.compareTo(amount)>0)bad("Payment allocations cannot exceed voucher amount");
  long id=db.queryForObject("INSERT INTO pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,voucher_number,payment_date,payment_mode,amount,reference_number,cheque_number,notes,created_by) VALUES(?,?,?,?,COALESCE(?,CURRENT_DATE),?,?,?,?,?,?) RETURNING id",Long.class,b,br,supplier,required(body,"voucherNumber"),date(body.get("paymentDate")),mode,amount,reference,cheque,str(body,"notes"),actor);
  BigDecimal allocated=BigDecimal.ZERO;for(Object x:requested){Map<String,Object> a=map(x);BigDecimal v=positive(a,"amount");long invoiceId=num(a,"invoiceId");Map<String,Object> invoice=db.query("SELECT id,payable_amount AS grand_total FROM pharmacy_purchase_invoices WHERE id=? AND supplier_id=? AND business_id=? AND branch_id=? AND intake_status='POSTED' FOR UPDATE",rs->rs.next()?Map.of("id",rs.getLong("id"),"grand_total",rs.getBigDecimal("grand_total")):null,invoiceId,supplier,b,br);if(invoice==null)bad("Allocation invoice must be posted and belong to this supplier and active branch");BigDecimal already=db.queryForObject("SELECT COALESCE(SUM(a.amount),0) FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.id=a.voucher_id WHERE a.purchase_invoice_id=? AND v.status IN ('PENDING_APPROVAL','POSTED')",BigDecimal.class,invoiceId);if(already.add(v).compareTo((BigDecimal)invoice.get("grand_total"))>0)bad("Allocation exceeds the invoice's outstanding balance");int inserted=db.update("INSERT INTO pharmacy_supplier_payment_invoice_allocations(voucher_id,purchase_invoice_id,amount) VALUES(?,?,?)",id,invoiceId,v);allocated=allocated.add(v);}if(allocated.compareTo(amount)>0)bad("Payment allocations cannot exceed voucher amount");audit(b,br,"SUPPLIER_PAYMENT",id,"CREATED",actor,null,body,null);return db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=?",id);
 }
 @PostMapping("/payments/{id}/approve-and-post") @Transactional public Map<String,Object> approvePayment(HttpServletRequest req,@PathVariable long id,@RequestBody Map<String,Object> body){
  auth.requireOperation(req,PAGE,"APPROVE");long b=auth.businessId(req),br=auth.activeBranch(req);auth.requireBranchOperate(req,br);Map<String,Object> p=db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=? AND business_id=? AND branch_id=? FOR UPDATE",id,b,br);if(!"PENDING_APPROVAL".equals(p.get("status")))conflict("Payment is not pending approval");if(Boolean.FALSE.equals(body.get("approve"))){String reason=required(body,"reason");db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='CANCELLED',cancelled_by=?,cancelled_at=CURRENT_TIMESTAMP,cancellation_reason=? WHERE id=?",auth.userId(req),reason,id);audit(b,br,"SUPPLIER_PAYMENT",id,"REJECTED",auth.userId(req),p,body,reason);return db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=?",id);}
  if(auth.userId(req).equals(p.get("created_by")))conflict("The payment voucher creator cannot approve their own voucher. A different authorized user must approve it.");
  Integer invalidAllocations=db.queryForObject("""
   SELECT COUNT(*) FROM pharmacy_supplier_payment_invoice_allocations a
   LEFT JOIN pharmacy_purchase_invoices invoice ON invoice.id=a.purchase_invoice_id
   WHERE a.voucher_id=? AND (invoice.id IS NULL OR invoice.supplier_id<>?
    OR invoice.business_id<>? OR invoice.branch_id<>? OR invoice.intake_status<>'POSTED')
   """,Integer.class,id,p.get("supplier_id"),b,br);
  if(invalidAllocations==null||invalidAllocations>0)bad("Every payment allocation must reference a posted invoice for the voucher supplier and active business and branch");
  BigDecimal amount=(BigDecimal)p.get("amount");BigDecimal allocated=db.queryForObject("SELECT COALESCE(SUM(amount),0) FROM pharmacy_supplier_payment_invoice_allocations WHERE voucher_id=?",BigDecimal.class,id);if(allocated.compareTo(amount)>0)bad("Payment allocations exceed payment amount");List<Map<String,Object>> allocations=db.queryForList("SELECT a.purchase_invoice_id,a.amount,p.payable_amount AS grand_total FROM pharmacy_supplier_payment_invoice_allocations a JOIN pharmacy_purchase_invoices p ON p.id=a.purchase_invoice_id WHERE a.voucher_id=? AND p.supplier_id=? AND p.business_id=? AND p.branch_id=? AND p.intake_status='POSTED' ORDER BY a.purchase_invoice_id FOR UPDATE OF p",id,p.get("supplier_id"),b,br);for(Map<String,Object> a:allocations){BigDecimal prior=db.queryForObject("SELECT COALESCE(SUM(x.amount),0) FROM pharmacy_supplier_payment_invoice_allocations x JOIN pharmacy_supplier_payment_vouchers v ON v.id=x.voucher_id WHERE x.purchase_invoice_id=? AND x.voucher_id<>? AND v.status IN ('PENDING_APPROVAL','POSTED')",BigDecimal.class,a.get("purchase_invoice_id"),id);if(prior.add((BigDecimal)a.get("amount")).compareTo((BigDecimal)a.get("grand_total"))>0)bad("Invoice allocation exceeds the current outstanding balance");}long supplier=((Number)p.get("supplier_id")).longValue();db.queryForObject("SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE",Long.class,supplier);BigDecimal previous=db.queryForObject("SELECT COALESCE((SELECT balance_after FROM pharmacy_supplier_ledger WHERE supplier_id=? ORDER BY id DESC LIMIT 1),0)",BigDecimal.class,supplier);db.update("INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes) VALUES(?,'PAYMENT','PAYMENT_VOUCHER',?,0,?,?,?)",supplier,id,amount,previous.subtract(amount),"Supplier payment voucher "+p.get("voucher_number"));db.update("UPDATE pharmacy_supplier_payment_vouchers SET status='POSTED',approved_by=?,approved_at=CURRENT_TIMESTAMP WHERE id=?",auth.userId(req),id);audit(b,br,"SUPPLIER_PAYMENT",id,"POSTED",auth.userId(req),null,body,null);return db.queryForMap("SELECT * FROM pharmacy_supplier_payment_vouchers WHERE id=?",id);
 }
 private Map<String,Object> eligibleScheme(long businessId,long supplierId,long medicineId,String schemeCode,Date effectiveDate){
  if(schemeCode==null||schemeCode.isBlank())return null;
  if(schemeCode.length()>40)bad("Supplier scheme code must be 40 characters or fewer");
  List<Map<String,Object>> matches=db.queryForList("SELECT scheme_type,discount_value,buy_quantity,free_quantity,promotion_source FROM pharmacy_supplier_schemes WHERE business_id=? AND supplier_id=? AND scheme_code=? AND active=TRUE AND valid_from<=? AND (valid_to IS NULL OR valid_to>=?) AND (medicine_id IS NULL OR medicine_id=?)",businessId,supplierId,schemeCode,effectiveDate,effectiveDate,medicineId);
  if(matches.isEmpty())bad("Explicit supplier scheme code is not active, valid or eligible for this supplier and medicine");
  if(matches.size()!=1)bad("Scheme code is not uniquely eligible for this supplier and medicine");return matches.get(0);
 }
 private BigDecimal resolveInvoiceFixedSchemeAmount(long businessId,long branchId,long purchaseOrderId,long medicineId,BigDecimal invoiceQuantity,String schemeCode,BigDecimal enteredAmount,long excludeInvoiceId){
  Map<String,Object> poLine=db.query("SELECT pol.id,pol.ordered_quantity,pol.scheme_amount,pol.scheme_code FROM pharmacy_purchase_order_lines pol JOIN pharmacy_purchase_orders po ON po.id=pol.order_id WHERE po.id=? AND po.business_id=? AND po.branch_id=? AND pol.medicine_id=? AND po.status NOT IN ('CANCELLED','REJECTED')",rs->rs.next()?Map.of("id",rs.getLong("id"),"ordered_quantity",rs.getBigDecimal("ordered_quantity"),"scheme_amount",rs.getBigDecimal("scheme_amount"),"scheme_code",rs.getString("scheme_code")==null?"":rs.getString("scheme_code")):null,purchaseOrderId,businessId,branchId,medicineId);
  if(poLine==null)return enteredAmount;
  String purchaseOrderSchemeCode=String.valueOf(poLine.get("scheme_code"));
  String invoiceSchemeCode=schemeCode==null?"":schemeCode.trim();
  if(!purchaseOrderSchemeCode.equals(invoiceSchemeCode))bad("Invoice scheme code must match the linked purchase-order line scheme code");
  if(invoiceSchemeCode.isBlank())return enteredAmount;
  BigDecimal total=(BigDecimal)poLine.get("scheme_amount"),ordered=(BigDecimal)poLine.get("ordered_quantity");
  BigDecimal prior=db.queryForObject("SELECT COALESCE(SUM(ROUND(pl.scheme_amount*(pl.quantity-pl.claim_quantity)/pl.quantity,2)),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal priorQty=db.queryForObject("SELECT COALESCE(SUM(pl.quantity-pl.claim_quantity),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal remainingQty=ordered.subtract(priorQty);if(invoiceQuantity.compareTo(remainingQty)>0)bad("Invoice quantity exceeds the remaining purchase-order quantity");
  BigDecimal allocated=invoiceQuantity.compareTo(remainingQty)==0?total.subtract(prior):total.multiply(invoiceQuantity).divide(ordered,2,java.math.RoundingMode.HALF_UP);
  if(allocated.signum()<0||prior.add(allocated).compareTo(total)>0)bad("Fixed scheme allocation exceeds the purchase-order discount");
  if(enteredAmount.signum()>0&&enteredAmount.compareTo(allocated)!=0)bad("Invoice fixed scheme amount must match the allocated purchase-order discount");
  return allocated;
 }
 private BigDecimal resolveInvoicePercentDiscount(long businessId,long branchId,long purchaseOrderId,long medicineId,BigDecimal enteredPercent){
  BigDecimal saved=db.query("SELECT pol.discount_pct FROM pharmacy_purchase_order_lines pol JOIN pharmacy_purchase_orders po ON po.id=pol.order_id WHERE po.id=? AND po.business_id=? AND po.branch_id=? AND pol.medicine_id=? AND po.status NOT IN ('CANCELLED','REJECTED')",rs->rs.next()?rs.getBigDecimal("discount_pct"):null,purchaseOrderId,businessId,branchId,medicineId);
  if(saved==null)return enteredPercent;
  if(enteredPercent.signum()>0&&enteredPercent.compareTo(saved)!=0)bad("Invoice percentage discount must match the saved purchase-order line terms");
  return saved;
 }
 private BigDecimal resolveInvoiceManualDiscountAmount(long businessId,long branchId,long purchaseOrderId,long medicineId,BigDecimal invoiceQuantity,BigDecimal enteredAmount,long excludeInvoiceId){
  Map<String,Object> poLine=db.query("SELECT pol.ordered_quantity,pol.discount_amount FROM pharmacy_purchase_order_lines pol JOIN pharmacy_purchase_orders po ON po.id=pol.order_id WHERE po.id=? AND po.business_id=? AND po.branch_id=? AND pol.medicine_id=? AND po.status NOT IN ('CANCELLED','REJECTED')",rs->rs.next()?Map.of("ordered_quantity",rs.getBigDecimal("ordered_quantity"),"discount_amount",rs.getBigDecimal("discount_amount")):null,purchaseOrderId,businessId,branchId,medicineId);
  if(poLine==null)return enteredAmount;
  BigDecimal total=(BigDecimal)poLine.get("discount_amount"),ordered=(BigDecimal)poLine.get("ordered_quantity");
  BigDecimal prior=db.queryForObject("SELECT COALESCE(SUM(ROUND(pl.discount_amount*(pl.quantity-pl.claim_quantity)/pl.quantity,2)),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal priorQty=db.queryForObject("SELECT COALESCE(SUM(pl.quantity-pl.claim_quantity),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal remainingQty=ordered.subtract(priorQty);if(invoiceQuantity.compareTo(remainingQty)>0)bad("Invoice quantity exceeds the remaining purchase-order quantity");
  BigDecimal allocated=invoiceQuantity.compareTo(remainingQty)==0?total.subtract(prior):total.multiply(invoiceQuantity).divide(ordered,2,java.math.RoundingMode.HALF_UP);
  if(allocated.signum()<0||prior.add(allocated).compareTo(total)>0)bad("Manual discount allocation exceeds the purchase-order discount");
  if(enteredAmount.signum()>0&&enteredAmount.compareTo(allocated)!=0)bad("Invoice manual discount amount must match the allocated purchase-order discount");
  return allocated;
 }
 private BigDecimal resolveInvoiceFreeQuantity(long businessId,long branchId,long purchaseOrderId,long medicineId,BigDecimal invoiceQuantity,BigDecimal enteredFreeQuantity,long excludeInvoiceId){
  Map<String,Object> poLine=db.query("SELECT pol.ordered_quantity,pol.free_quantity FROM pharmacy_purchase_order_lines pol JOIN pharmacy_purchase_orders po ON po.id=pol.order_id WHERE po.id=? AND po.business_id=? AND po.branch_id=? AND pol.medicine_id=? AND po.status NOT IN ('CANCELLED','REJECTED')",rs->rs.next()?Map.of("ordered_quantity",rs.getBigDecimal("ordered_quantity"),"free_quantity",rs.getBigDecimal("free_quantity")):null,purchaseOrderId,businessId,branchId,medicineId);
  if(poLine==null)return enteredFreeQuantity;
  BigDecimal total=(BigDecimal)poLine.get("free_quantity"),ordered=(BigDecimal)poLine.get("ordered_quantity");
  BigDecimal prior=db.queryForObject("SELECT COALESCE(SUM(pl.free_quantity),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal priorQty=db.queryForObject("SELECT COALESCE(SUM(pl.quantity-pl.claim_quantity),0) FROM pharmacy_purchase_lines pl JOIN pharmacy_purchase_invoices pi ON pi.id=pl.purchase_id WHERE pi.id<>? AND pi.purchase_order_id=? AND pi.business_id=? AND pi.branch_id=? AND pi.intake_status NOT IN ('CANCELLED','REVERSED') AND pl.medicine_id=?",BigDecimal.class,excludeInvoiceId,purchaseOrderId,businessId,branchId,medicineId);
  BigDecimal remainingQty=ordered.subtract(priorQty);if(invoiceQuantity.compareTo(remainingQty)>0)bad("Invoice quantity exceeds the remaining purchase-order quantity");
  BigDecimal remainingFree=total.subtract(prior);
  if(enteredFreeQuantity.signum()<0||enteredFreeQuantity.compareTo(remainingFree)>0)bad("Invoice free quantity exceeds the remaining purchase-order free quantity");
  return enteredFreeQuantity;
 }
 private String invoiceSchemePromotionSource(long businessId,long branchId,long purchaseOrderId,long medicineId){
  return db.query("SELECT pol.scheme_promotion_source_snapshot FROM pharmacy_purchase_order_lines pol JOIN pharmacy_purchase_orders po ON po.id=pol.order_id WHERE po.id=? AND po.business_id=? AND po.branch_id=? AND pol.medicine_id=?",rs->rs.next()?rs.getString("scheme_promotion_source_snapshot"):null,purchaseOrderId,businessId,branchId,medicineId);
 }
 private String schemePromotionSource(long businessId,long supplierId,long medicineId,String schemeCode,Date effectiveDate){Map<String,Object> scheme=eligibleScheme(businessId,supplierId,medicineId,schemeCode,effectiveDate);return scheme==null?null:String.valueOf(scheme.get("promotion_source"));}
 private BigDecimal resolveFixedSchemeAmount(long businessId,long supplierId,long medicineId,String schemeCode,BigDecimal purchasedQuantity,BigDecimal enteredAmount,Date effectiveDate){
  Map<String,Object> scheme=eligibleScheme(businessId,supplierId,medicineId,schemeCode,effectiveDate);if(scheme==null)return enteredAmount;
  if(!"FIXED_DISCOUNT".equals(String.valueOf(scheme.get("scheme_type")))){if(enteredAmount.signum()!=0)bad("A non-fixed supplier scheme cannot be combined with a manually entered fixed scheme amount");return BigDecimal.ZERO;}
  BigDecimal amount=(BigDecimal)scheme.get("discount_value");if(amount==null||amount.signum()<=0)bad("Fixed discount scheme has no valid discount amount");
  if(enteredAmount.signum()>0&&enteredAmount.compareTo(amount)!=0)bad("Entered scheme amount does not match the supplier's fixed discount; the fixed discount is applied once per qualifying medicine line");return amount;
 }
 private BigDecimal resolveSchemePercent(long businessId,long supplierId,long medicineId,String schemeCode,BigDecimal enteredPercent,Date effectiveDate){
  Map<String,Object> scheme=eligibleScheme(businessId,supplierId,medicineId,schemeCode,effectiveDate);if(scheme==null)return enteredPercent;
  if(!"PERCENT_DISCOUNT".equals(String.valueOf(scheme.get("scheme_type")))){if(enteredPercent.signum()!=0)bad("A non-percentage supplier scheme cannot be combined with a manually entered percentage discount");return BigDecimal.ZERO;}
  BigDecimal percent=(BigDecimal)scheme.get("discount_value");if(percent==null||percent.signum()<=0||percent.compareTo(BigDecimal.valueOf(100))>0)bad("Percentage scheme must be greater than zero and no more than 100 percent");
  if(enteredPercent.signum()>0&&enteredPercent.compareTo(percent)!=0)bad("Entered discount percentage does not match the supplier scheme");return percent;
 }
 private BigDecimal resolveSchemeFreeQuantity(long businessId,long supplierId,long medicineId,String schemeCode,BigDecimal purchasedQuantity,BigDecimal enteredFree,Date effectiveDate){
  Map<String,Object> scheme=eligibleScheme(businessId,supplierId,medicineId,schemeCode,effectiveDate);if(scheme==null)return enteredFree;
  String type=String.valueOf(scheme.get("scheme_type"));if(!Set.of("BUY_X_GET_Y","FREE_QUANTITY","BONUS_STOCK").contains(type)){if(enteredFree.signum()!=0)bad("A discount supplier scheme cannot be combined with manually entered free quantity");return BigDecimal.ZERO;}
  BigDecimal buy=(BigDecimal)scheme.get("buy_quantity"),free=(BigDecimal)scheme.get("free_quantity");
  if(buy==null||buy.signum()<=0||free==null||free.signum()<=0)bad("Quantity scheme must define positive buy and free quantities");
  BigDecimal calculated=purchasedQuantity.divideToIntegralValue(buy).multiply(free);
  if(calculated.signum()<=0)bad("Purchase quantity does not meet the minimum qualifying quantity for this scheme");
  if(enteredFree.signum()>0&&enteredFree.compareTo(calculated)!=0)bad("Entered free quantity does not match the qualifying supplier scheme");return calculated;
 }
 private void saveRequisitionLines(long id,long businessId,long branchId,List<?> requestedLines){
  java.util.Set<Long> medicines=new java.util.HashSet<>();
  for(Object raw:requestedLines){
   Map<String,Object> line=map(raw);long medicine=num(line,"medicineId");if(!medicines.add(medicine))bad("A medicine can appear only once in a requisition");
   Map<String,Object> master=db.queryForMap("SELECT reorder_level,reorder_quantity FROM pharmacy_medicines WHERE id=? AND business_id=? AND active=TRUE",medicine,businessId);
   BigDecimal stock=db.queryForObject("SELECT COALESCE(SUM(GREATEST(0,b.quantity_on_hand-COALESCE((SELECT SUM(sb.quantity_blocked-sb.quantity_released-sb.quantity_disposed) FROM pharmacy_stock_blocks sb WHERE sb.batch_id=b.id),0))),0) FROM pharmacy_stock_batches b LEFT JOIN medicine_batch_compliance c ON c.batch_id=b.id WHERE b.business_id=? AND b.branch_id=? AND b.medicine_id=? AND b.expiry_date>CURRENT_DATE AND b.recalled=FALSE AND b.quarantined=FALSE AND COALESCE(c.batch_status,'AVAILABLE') NOT IN ('RECALLED','QUARANTINED','EXPIRED')",BigDecimal.class,businessId,branchId,medicine);
   BigDecimal sales=db.queryForObject("SELECT COALESCE(SUM(sl.quantity),0) FROM pharmacy_sales s JOIN pharmacy_sale_lines sl ON sl.sale_id=s.id WHERE s.business_id=? AND s.branch_id=? AND s.status='POSTED' AND s.invoice_date>=CURRENT_TIMESTAMP-INTERVAL '60 days' AND sl.medicine_id=?",BigDecimal.class,businessId,branchId,medicine);
   BigDecimal returns=db.queryForObject("SELECT COALESCE(SUM(rl.quantity),0) FROM pharmacy_sales_returns r JOIN pharmacy_sales s ON s.id=r.sale_id JOIN pharmacy_sales_return_lines rl ON rl.return_id=r.id WHERE s.business_id=? AND s.branch_id=? AND s.status='POSTED' AND r.status='POSTED' AND r.return_date>=CURRENT_TIMESTAMP-INTERVAL '60 days' AND rl.medicine_id=?",BigDecimal.class,businessId,branchId,medicine);
   BigDecimal netSales=sales.subtract(returns).max(BigDecimal.ZERO);
   BigDecimal demand=netSales;BigDecimal adjustment=dec(line,"demandAdjustment");
   boolean forecastProvided=line.get("expectedDemand")!=null&&!String.valueOf(line.get("expectedDemand")).isBlank();
   BigDecimal forecast=forecastProvided?dec(line,"expectedDemand"):demand.add(adjustment).max(BigDecimal.ZERO);
   BigDecimal minimum=(BigDecimal)master.get("reorder_level");
   BigDecimal suggested=forecast.add(minimum).subtract(stock).max(BigDecimal.ZERO);BigDecimal reorder=suggested;
   Long preferred=nullableLong(line.get("preferredSupplierId"));if(preferred!=null&&!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_supplier_branches WHERE business_id=? AND supplier_id=? AND branch_id=? AND active)",businessId,preferred,branchId))bad("Preferred supplier is not active for the current branch");
   BigDecimal requested=positive(line,"requestedQuantity");
   db.update("INSERT INTO pharmacy_purchase_requisition_lines(requisition_id,medicine_id,available_stock,minimum_stock,expected_demand,reorder_quantity,requested_quantity,preferred_supplier_id,notes,system_expected_demand,demand_sales_quantity,demand_calculated_at,demand_adjustment) VALUES(?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP,?)",
    id,medicine,stock,minimum,forecast,reorder,requested,preferred,str(line,"notes"),demand,netSales,adjustment);
  }
 }
 private Map<String,Object> requisition(long id,long b,long br){
  Map<String,Object> h=db.queryForMap("""
   SELECT r.*,requester.username AS requested_by_name,approver.username AS approved_by_name,branch.name AS branch_name
   FROM pharmacy_purchase_requisitions r
   JOIN branches branch ON branch.id=r.branch_id AND branch.business_id=r.business_id
   LEFT JOIN app_users requester ON requester.id=r.requested_by AND requester.business_id=r.business_id
   LEFT JOIN app_users approver ON approver.id=r.approved_by AND approver.business_id=r.business_id
   WHERE r.id=? AND r.business_id=? AND r.branch_id=?
   """,id,b,br);
  h.put("lines",db.queryForList("SELECT * FROM pharmacy_purchase_requisition_lines WHERE requisition_id=? ORDER BY id",id));return h;
 }
 private Map<String,Object> order(long id,long b,long br){Map<String,Object> h=db.queryForMap("SELECT * FROM pharmacy_purchase_orders WHERE id=? AND business_id=? AND branch_id=?",id,b,br);h.put("lines",db.queryForList("SELECT * FROM pharmacy_purchase_order_lines WHERE order_id=?",id));return h;}
 private boolean validDecodedInspectionPhoto(byte[] content,String ext){
  String expected="png".equals(ext)?"PNG":(("jpg".equals(ext)||"jpeg".equals(ext))?"JPEG":"webp".equals(ext)?"WEBP":"");
  if(expected.isEmpty())return false;
  try(ImageInputStream input=ImageIO.createImageInputStream(new ByteArrayInputStream(content))){
   if(input==null)return false;Iterator<ImageReader> readers=ImageIO.getImageReaders(input);
   while(readers.hasNext()){ImageReader reader=readers.next();try{
    if(!expected.equalsIgnoreCase(reader.getFormatName()))continue;
    reader.setInput(input,true,true);int width=reader.getWidth(0),height=reader.getHeight(0);
    if(width<1||height<1||width>8192||height>8192||(long)width*height>20000000L)return false;
    BufferedImage decoded=reader.read(0);return decoded!=null&&decoded.getWidth()==width&&decoded.getHeight()==height;
   }catch(IOException|RuntimeException ex){return false;}finally{reader.dispose();}}
   return false;
  }catch(IOException|RuntimeException ex){return false;}
 }
 private boolean validAttachmentSignature(byte[] content,String ext){
  if("pdf".equals(ext))return content.length>=5&&new String(content,0,5,java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-");
  if("png".equals(ext))return content.length>=8&&java.util.Arrays.equals(java.util.Arrays.copyOf(content,8),new byte[]{(byte)0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a});
  if("jpg".equals(ext)||"jpeg".equals(ext))return content.length>=3&&(content[0]&0xff)==0xff&&(content[1]&0xff)==0xd8&&(content[2]&0xff)==0xff;
  if("webp".equals(ext))return content.length>=12&&new String(content,0,4,java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")&&new String(content,8,4,java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP");
  return false;
 }
 private String[] attachmentPaths(Object value,long b,long br){if(value==null)return new String[0];if(!(value instanceof List<?>))bad("Invalid attachment list");List<?> ids=(List<?>)value;List<String> result=new java.util.ArrayList<>();for(Object item:ids){long id;try{id=Long.parseLong(String.valueOf(item));}catch(Exception ex){bad("Invalid attachment identifier");return new String[0];}if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_procurement_attachments WHERE id=? AND business_id=? AND branch_id=? AND kind='INSPECTION_PHOTO')",id,b,br))bad("Inspection photo is not available to this branch");result.add(String.valueOf(id));}return result.toArray(new String[0]);}
 private String attachmentPath(Object value,long b,long br,String kind){if(value==null||String.valueOf(value).isBlank())return null;long id;try{id=Long.parseLong(String.valueOf(value));}catch(NumberFormatException ex){bad("Invalid procurement attachment identifier");return null;}if(!exists("SELECT EXISTS(SELECT 1 FROM pharmacy_procurement_attachments WHERE id=? AND business_id=? AND branch_id=? AND kind=?)",id,b,br,kind))bad("Procurement attachment is not available to this branch");return String.valueOf(id);}
 private Map<String,Object> grn(long id,long b,long br){Map<String,Object> h=db.queryForMap("SELECT * FROM pharmacy_goods_receipts WHERE id=? AND business_id=? AND branch_id=?",id,b,br);List<Map<String,Object>> lines=db.queryForList("SELECT * FROM pharmacy_goods_receipt_lines WHERE grn_id=?",id);for(Map<String,Object> line:lines){Object photos=line.get("photo_paths");if(photos instanceof java.sql.Array array){try{Object values=array.getArray();List<String> normalized=new java.util.ArrayList<>();if(values instanceof Object[] items)for(Object item:items)if(item!=null)normalized.add(String.valueOf(item));line.put("photo_paths",normalized);}catch(java.sql.SQLException ex){throw new IllegalStateException("Could not read GRN inspection photo references",ex);}finally{try{array.free();}catch(java.sql.SQLException ignored){}}}else if(photos==null){line.put("photo_paths",List.of());}}h.put("lines",lines);h.put("cold_chain_releases",db.queryForList("SELECT id,observed_min_c,observed_max_c,observed_excursion_minutes,evidence_reference,corrective_action,release_reason,released_by,released_at FROM pharmacy_grn_cold_chain_releases WHERE grn_id=? AND business_id=? AND branch_id=? ORDER BY released_at,id",id,b,br));return h;}
 private void audit(long b,long br,String type,long id,String action,UUID actor,Object before,Object after,String reason){db.update("INSERT INTO pharmacy_procurement_audit(business_id,branch_id,entity_type,entity_id,action,actor_id,before_state,after_state,reason) VALUES(?,?,?,?,?,?,?::jsonb,?::jsonb,?)",b,br,type,id,action,actor,before==null?null:json(before),after==null?null:json(after),reason);}
 private String json(Object v){try{return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(auditSafe(v));}catch(Exception e){throw new IllegalArgumentException("Invalid audit payload",e);}}
 private Object auditSafe(Object value){
  if(value instanceof java.sql.Array array){try{Object raw=array.getArray();return auditSafe(raw);}catch(java.sql.SQLException ex){throw new IllegalArgumentException("Could not normalize SQL array in audit payload",ex);}finally{try{array.free();}catch(java.sql.SQLException ignored){}}}
  if(value instanceof Map<?,?> map){Map<String,Object> safe=new java.util.LinkedHashMap<>();for(Map.Entry<?,?> entry:map.entrySet())safe.put(String.valueOf(entry.getKey()),auditSafe(entry.getValue()));return safe;}
  if(value instanceof Iterable<?> values){List<Object> safe=new java.util.ArrayList<>();for(Object item:values)safe.add(auditSafe(item));return safe;}
  if(value instanceof Object[] values){List<Object> safe=new java.util.ArrayList<>();for(Object item:values)safe.add(auditSafe(item));return safe;}
  return value;
 }
 private boolean exists(String sql,Object...a){return Boolean.TRUE.equals(db.queryForObject(sql,Boolean.class,a));}
 @SuppressWarnings("unchecked") private static Map<String,Object> map(Object x){if(!(x instanceof Map<?,?>))bad("Invalid line item");return (Map<String,Object>)x;}
 private static long num(Map<String,Object> m,String k){try{return Long.parseLong(String.valueOf(m.get(k)));}catch(Exception e){bad(k+" is required");return 0;}}
 private static Long nullableLong(Object x){if(x==null||String.valueOf(x).isBlank())return null;try{return Long.valueOf(String.valueOf(x));}catch(Exception e){bad("Invalid identifier");return null;}}
 private static BigDecimal dec(Map<String,Object> m,String k){try{return m.get(k)==null||String.valueOf(m.get(k)).isBlank()?BigDecimal.ZERO:new BigDecimal(String.valueOf(m.get(k)));}catch(Exception e){bad("Invalid number: "+k);return BigDecimal.ZERO;}}
 private static BigDecimal positive(Map<String,Object> m,String k){BigDecimal v=dec(m,k);if(v.signum()<=0)bad(k+" must be greater than zero");return v;}
 private static String str(Map<String,Object> m,String k){Object v=m.get(k);return v==null?"":String.valueOf(v).trim();}
 private static String required(Map<String,Object> m,String k){String v=str(m,k);if(v.isBlank())bad(k+" is required");return v;}
 private static Date date(Object v){return v==null||String.valueOf(v).isBlank()?null:Date.valueOf(java.time.LocalDate.parse(String.valueOf(v),java.time.format.DateTimeFormatter.ISO_LOCAL_DATE));}
 private static boolean isTrue(Object value){return value!=null&&"true".equalsIgnoreCase(String.valueOf(value).trim());}
 private static String plain(Object value){BigDecimal number=(BigDecimal)value;return number.signum()==0?"0":number.stripTrailingZeros().toPlainString();}
 private static void bad(String m){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,m);}
 private static void conflict(String m){throw new ResponseStatusException(HttpStatus.CONFLICT,m);}
}