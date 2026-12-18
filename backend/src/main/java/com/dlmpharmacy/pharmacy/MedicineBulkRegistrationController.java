package com.dlmpharmacy.pharmacy;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.*;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** PR469 Excel catalogue import. Preview is read-only; import is one all-or-nothing transaction. */
@RestController
@RequestMapping("/api/v1/pharmacy/medicine-bulk")
public class MedicineBulkRegistrationController {
    private record Column(String key,String label) {}
    private static final List<Column> COLUMNS=List.of(
      new Column("sku","SKU / Product Code (Auto-generated)"),new Column("medicineName","Product Name *"),new Column("genericName","Generic Name"),new Column("brandName","Brand Name"),
      new Column("manufacturer","Manufacturer"),new Column("marketer","Marketer"),new Column("productCategory","Product Category *"),
      new Column("productType","Product Type *"),new Column("categoryName","Category *"),new Column("subcategoryName","Subcategory"),new Column("categoryId","Product Class ID"),new Column("therapeuticCategory","Therapeutic Category"),
      new Column("dosageForm","Dosage Form"),new Column("strength","Strength"),new Column("concentration","Concentration"),
      new Column("routeOfAdministration","Route of Administration"),new Column("dosageFormDetails","Dosage Form Details"),
      new Column("packSize","Pack Description *"),
      new Column("packagingType","Packaging Type"),new Column("packQuantity","Pack Quantity"),new Column("packQuantityUnit","Pack Quantity Unit"),
      new Column("purchaseUnit","Purchase Unit"),new Column("baseStockUnit","Base Stock Unit *"),new Column("saleUnit","Sale Unit *"),new Column("unitsPerPurchasePack","Units per Purchase Pack"),new Column("productWeightage","Product Weightage"),new Column("productWeightageUnit","Weightage Unit"),
      new Column("canSellLoose","Allow Loose Sale (TRUE/FALSE)"),
      new Column("hsnCode","HSN Code"),new Column("gstRate","GST Rate"),new Column("gstType","GST Treatment"),
      new Column("drugSchedule","Drug Schedule"),new Column("prescriptionRequired","Prescription Required (TRUE/FALSE)"),
      new Column("controlledMedicine","Controlled Medicine (TRUE/FALSE)"),new Column("drugLicenseDetails","Drug Licence Details"),
      new Column("dpcoPriceControlled","DPCO Price Controlled (TRUE/FALSE)"),new Column("priceControlReference","Price Control Reference"),
      new Column("priceControlEffectiveDate","Price Control Effective Date (YYYY-MM-DD)"),new Column("reorderLevel","Minimum Stock Level"),
      new Column("maximumStockLevel","Maximum Stock Level"),new Column("reorderQuantity","Reorder Quantity"),
      new Column("preferredSupplierId","Preferred Supplier ID"),new Column("defaultLocationCode","Default Rack / Shelf Location"),
      new Column("storageCondition","Storage Condition"),new Column("coldChainRequired","Cold-chain Required (TRUE/FALSE)"),
      new Column("defaultSellingPrice","Default Selling Price"),new Column("defaultDiscountPct","Default Discount (%)"),new Column("unitsPerStrip","Units per Strip"),new Column("stripsPerBox","Strips per Box"),new Column("unitsPerCarton","Units per Carton"),new Column("looseTabletSale","Loose Tablet Sale (TRUE/FALSE)"),new Column("looseCapsuleSale","Loose Capsule Sale (TRUE/FALSE)"),new Column("defaultPurchasePrice","Default Purchase Price"),new Column("defaultPtr","PTR"),new Column("defaultPts","PTS"),new Column("defaultMrp","Default MRP Reference"),new Column("maxRetailPrice","Maximum Retail Price"),new Column("defaultWholesalePrice","Wholesale Price"),new Column("defaultRetailPrice","Retail Price"),new Column("priceTaxMode","Price Tax Basis (INCLUSIVE/EXCLUSIVE)"),new Column("restrictedSale","Restricted Sale (TRUE/FALSE)"),new Column("pharmacistSupervisionRequired","Pharmacist Supervision Required (TRUE/FALSE)"),new Column("patientDetailsRequired","Patient Details Required (TRUE/FALSE)"),new Column("prescriberDetailsRequired","Prescriber Details Required (TRUE/FALSE)"),new Column("batchTrackingRequired","Batch Tracking Required (TRUE/FALSE)"),new Column("expiryTrackingRequired","Expiry Tracking Required (TRUE/FALSE)"),new Column("recallControlRequired","Recall Control Required (TRUE/FALSE)"),new Column("quarantineControlRequired","Quarantine Control Required (TRUE/FALSE)"),new Column("controlledStockRegisterRequired","Controlled Stock Register Required (TRUE/FALSE)"),
      new Column("material","Material"),new Column("productSize","Size / Model"),new Column("capacity","Capacity"),
      new Column("volume","Volume"),new Column("sterile","Sterile (TRUE/FALSE)"),new Column("warranty","Warranty"),
      new Column("description","Product Description"),new Column("notes","Internal Notes"),new Column("active","Active (TRUE/FALSE)"),new Column("ingredientsJson","Ingredients JSON"),new Column("identifiersJson","Product Identifiers JSON"),new Column("packagesJson","Packages JSON"),new Column("productImagesJson","Product Image Gallery JSON")
    );
    private final JdbcTemplate db;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final PharmacyMasterDataController master;
    public MedicineBulkRegistrationController(JdbcTemplate db, PharmacyMasterDataController master){this.db=db;this.master=master;}

    @GetMapping(value="/template",produces="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public ResponseEntity<byte[]> template() {
      try(Workbook wb=new XSSFWorkbook(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
        Sheet s=wb.createSheet("Medicine Registration"); Row h=s.createRow(0);
        CellStyle style=wb.createCellStyle(); Font font=wb.createFont();font.setBold(true);style.setFont(font);
        for(int i=0;i<COLUMNS.size();i++){Cell c=h.createCell(i);c.setCellValue(COLUMNS.get(i).label());c.setCellStyle(style);s.setColumnWidth(i,Math.min(60,Math.max(18,COLUMNS.get(i).label().length()+4))*256);}
        Row guide=s.createRow(1);guide.createCell(0).setCellValue("Required fields are marked *. Leave non-applicable fields blank. No stock, batch, purchase or supplier-ledger data is created by this import.");
        s.createFreezePane(0,1);wb.write(out);
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=Medicine-Bulk-Registration-Template.xlsx").contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).body(out.toByteArray());
      }catch(Exception e){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Unable to generate medicine template",e);}
    }

    private List<Map<String,Object>> readRows(MultipartFile file){
      if(file==null||file.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Upload a completed Excel template.");
      if(file.getSize()>5*1024*1024)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Excel file must be 5 MB or smaller.");
      try(InputStream in=file.getInputStream();Workbook wb=WorkbookFactory.create(in)){
        Sheet s=wb.getSheet("Medicine Registration");if(s==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expected sheet 'Medicine Registration' was not found.");
        Row header=s.getRow(0);if(header==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Template header row is missing.");
        Map<String,Integer> indexes=new HashMap<>();DataFormatter fmt=new DataFormatter();
        for(int c=0;c<header.getLastCellNum();c++){String label=fmt.formatCellValue(header.getCell(c)).trim();for(Column col:COLUMNS)if(col.label().equals(label))indexes.put(col.key(),c);}
        if(!indexes.keySet().containsAll(COLUMNS.stream().map(Column::key).toList()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Template columns do not match the current Medicine Master fields. Download a fresh template.");
        List<Map<String,Object>> rows=new ArrayList<>();
        for(int i=2;i<=s.getLastRowNum();i++){Row row=s.getRow(i);if(row==null)continue;Map<String,Object> data=new LinkedHashMap<>();boolean blank=true;
          for(Column col:COLUMNS){String v=fmt.formatCellValue(row.getCell(indexes.get(col.key()))).trim();if(!v.isEmpty())blank=false;data.put(col.key(),v.isEmpty()?null:v);}
          if(!blank){data.put("_row",i+1);rows.add(data);}
        }return rows;
      }catch(ResponseStatusException e){throw e;}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unable to read Excel workbook. Use the downloaded .xlsx template.",e);}
    }
    private static void normalizeBooleanFields(Map<String,Object> row) {
      for(String key:List.of("canSellLoose","prescriptionRequired","controlledMedicine","coldChainRequired","dpcoPriceControlled","sterile","active","looseTabletSale","looseCapsuleSale","restrictedSale","pharmacistSupervisionRequired","patientDetailsRequired","prescriberDetailsRequired","batchTrackingRequired","expiryTrackingRequired","recallControlRequired","quarantineControlRequired","controlledStockRegisterRequired")) {
        Object raw=row.get(key);
        if(raw==null) continue;
        String value=raw.toString().trim();
        if(value.isEmpty()) { row.put(key,null); continue; }
        if(value.equalsIgnoreCase("true")) row.put(key,Boolean.TRUE);
        else if(value.equalsIgnoreCase("false")) row.put(key,Boolean.FALSE);
        else throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" must be TRUE or FALSE");
      }
    }

    private List<String> validate(Map<String,Object> r,Set<String> names){
      List<String> errors=new ArrayList<>();String name=Objects.toString(r.get("medicineName"),"").trim();
      for(String k:List.of("medicineName","productCategory","productType","categoryName","packSize","baseStockUnit","saleUnit"))if(Objects.toString(r.get(k),"").isBlank())errors.add(k+" is required");
      if(!name.isBlank()){String key=name.toLowerCase(Locale.ROOT);if(!names.add(key))errors.add("Duplicate product name within this upload");}
      for(String k:List.of("gstRate","reorderLevel","maximumStockLevel","reorderQuantity","unitsPerPurchasePack","packQuantity","defaultSellingPrice","defaultDiscountPct","productWeightage","unitsPerStrip","stripsPerBox","unitsPerCarton","defaultPurchasePrice","defaultPtr","defaultPts","defaultMrp","maxRetailPrice","defaultWholesalePrice","defaultRetailPrice")){String v=Objects.toString(r.get(k),"");if(!v.isBlank())try{if(Double.parseDouble(v)<0)errors.add(k+" cannot be negative");}catch(NumberFormatException e){errors.add(k+" must be numeric");}}
      for(String key:List.of("canSellLoose","prescriptionRequired","controlledMedicine","coldChainRequired","dpcoPriceControlled","sterile","active","looseTabletSale","looseCapsuleSale","restrictedSale","pharmacistSupervisionRequired","patientDetailsRequired","prescriberDetailsRequired","batchTrackingRequired","expiryTrackingRequired","recallControlRequired","quarantineControlRequired","controlledStockRegisterRequired")) {
        String raw=Objects.toString(r.get(key),"").trim();
        if(!raw.isEmpty()&&!raw.equalsIgnoreCase("true")&&!raw.equalsIgnoreCase("false"))
          errors.add(key+" must be TRUE or FALSE");
      }
      String packagesRaw=Objects.toString(r.get("packagesJson"),"").trim();
      if(!packagesRaw.isEmpty()) try {
        List<Map<String,Object>> packages=objectMapper.readValue(packagesRaw,new TypeReference<List<Map<String,Object>>>(){});
        if(packages.isEmpty()) errors.add("packagesJson must contain at least one package or be blank");
        Set<String> codes=new HashSet<>(); int baseCount=0;
        for(int i=0;i<packages.size();i++) {
          Map<String,Object> item=packages.get(i);
          String code=Objects.toString(item.get("packageCode"),"").trim();
          String label=Objects.toString(item.get("packageName"),"").trim();
          String unit=Objects.toString(item.get("containedUnitCode"),"").trim();
          Object quantity=item.get("containedQuantity");
          if(code.isEmpty()) errors.add("packagesJson item "+(i+1)+" requires packageCode");
          else if(!codes.add(code.toUpperCase(Locale.ROOT))) errors.add("packagesJson contains duplicate packageCode: "+code);
          if(label.isEmpty()) errors.add("packagesJson item "+(i+1)+" requires packageName");
          if(unit.isEmpty()) errors.add("packagesJson item "+(i+1)+" requires containedUnitCode");
          try { if(quantity==null||new java.math.BigDecimal(quantity.toString()).signum()<=0) errors.add("packagesJson item "+(i+1)+" containedQuantity must be greater than zero"); }
          catch(NumberFormatException ex) { errors.add("packagesJson item "+(i+1)+" containedQuantity must be numeric"); }
          if(Boolean.TRUE.equals(item.get("basePackage"))) baseCount++;
        }
        if(baseCount>1) errors.add("packagesJson can contain only one base package");
      } catch(Exception ex) { errors.add("packagesJson must be a valid JSON array of package objects"); }
      for(String jsonKey:List.of("ingredientsJson","identifiersJson","productImagesJson")) {
        String raw=Objects.toString(r.get(jsonKey),"").trim();
        if(!raw.isEmpty()) try {
          List<Map<String,Object>> parsed=objectMapper.readValue(raw,new TypeReference<List<Map<String,Object>>>(){});
          if(parsed.isEmpty()) errors.add(jsonKey+" must contain at least one item or be blank");
          if(jsonKey.equals("productImagesJson")) {
            int primary=0; for(int n=0;n<parsed.size();n++){Map<String,Object> item=parsed.get(n); if(Objects.toString(item.get("dataUrl"),"").isBlank()) errors.add("productImagesJson item "+(n+1)+" requires dataUrl"); if(Boolean.TRUE.equals(item.get("primary"))) primary++;} if(primary>1) errors.add("productImagesJson can contain only one primary image");
          } else if(jsonKey.equals("ingredientsJson")) {
            for(int n=0;n<parsed.size();n++) if(Objects.toString(parsed.get(n).get("ingredientName"),"").isBlank()) errors.add("ingredientsJson item "+(n+1)+" requires ingredientName");
          } else {
            int primary=0; Set<String> seenBarcodeValues=new HashSet<>();
            for(int n=0;n<parsed.size();n++) {
              Map<String,Object> item=parsed.get(n);
              if(Objects.toString(item.get("value"),"").isBlank()) errors.add("identifiersJson item "+(n+1)+" requires value");
              else {
                String identifierValue=Objects.toString(item.get("value"),"").trim();
                String identifierScheme=Objects.toString(item.get("scheme"),"LOCAL").trim().toUpperCase();
                if(!seenBarcodeValues.add(identifierScheme+"|"+identifierValue)) errors.add("identifiersJson contains a duplicate barcode in this product");
                if(db.queryForObject("SELECT COUNT(*) FROM medicine_catalogue_identifiers WHERE identifier_scheme=? AND identifier_value=?",Long.class,identifierScheme,identifierValue)>0)
                  errors.add("Barcode "+identifierValue+" is already assigned to another catalogue product");
              }
              if(Boolean.TRUE.equals(item.get("primary"))) primary++;
            }
            if(primary>1) errors.add("identifiersJson can contain only one primary identifier");
          }
        } catch(Exception ex) { errors.add(jsonKey+" must be a valid JSON array of objects"); }
      }
      String date=Objects.toString(r.get("priceControlEffectiveDate"),"");if(!date.isBlank()&&!date.matches("\\d{4}-\\d{2}-\\d{2}"))errors.add("priceControlEffectiveDate must use YYYY-MM-DD");String taxMode=Objects.toString(r.get("priceTaxMode"),"EXCLUSIVE").toUpperCase();if(!List.of("INCLUSIVE","EXCLUSIVE").contains(taxMode))errors.add("priceTaxMode must be INCLUSIVE or EXCLUSIVE");
      if(!name.isBlank()&&db.queryForObject("SELECT COUNT(*) FROM pharmacy_medicines WHERE lower(trim(medicine_name))=lower(trim(?)) AND lower(trim(coalesce(brand_name,'')))=lower(trim(coalesce(?,''))) AND lower(trim(coalesce(manufacturer,'')))=lower(trim(coalesce(?,''))) AND lower(trim(coalesce(dosage_form,'')))=lower(trim(coalesce(?,''))) AND lower(trim(coalesce(strength,'')))=lower(trim(coalesce(?,''))) AND lower(trim(coalesce(pack_size,'')))=lower(trim(coalesce(?,'')))",Long.class,name,r.get("brandName"),r.get("manufacturer"),r.get("dosageForm"),r.get("strength"),r.get("packSize"))>0)errors.add("A matching product identity already exists in Medicine Master");
      return errors;
    }
    @PostMapping(value="/preview",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String,Object> preview(@RequestPart("file") MultipartFile file){
      List<Map<String,Object>> rows=readRows(file);Set<String> names=new HashSet<>();List<Map<String,Object>> result=new ArrayList<>();int valid=0;
      for(Map<String,Object> row:rows){List<String> errors=validate(row,names);row.put("errors",errors);row.put("valid",errors.isEmpty());if(errors.isEmpty())valid++;result.add(row);}
      return Map.of("totalRows",rows.size(),"validRows",valid,"invalidRows",rows.size()-valid,"rows",result,"message","Preview only. No products have been saved.");
    }
    private void saveGalleryImages(long medicineId,List<Map<String,Object>> images) {
      int order=0; boolean primaryAssigned=false;
      for(Map<String,Object> image:images) {
        String dataUrl=Objects.toString(image.get("dataUrl"),""); int comma=dataUrl.indexOf(',');
        if(comma<0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid product gallery image data");
        String metadata=dataUrl.substring(0,comma),encoded=dataUrl.substring(comma+1);
        String contentType=metadata.substring(5,metadata.indexOf(';'));
        if(!List.of("image/jpeg","image/png","image/webp").contains(contentType)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Product images must be JPG, PNG or WEBP");
        byte[] bytes; try { bytes=Base64.getDecoder().decode(encoded); } catch(IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid product gallery image data"); }
        if(bytes.length==0||bytes.length>2097152) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Each product image must be 2 MB or smaller");
        String hash; try { hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); } catch(NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
        boolean primary=Boolean.TRUE.equals(image.get("primary"))&&!primaryAssigned; primaryAssigned|=primary;
        db.update("INSERT INTO medicine_product_image_gallery(medicine_id,file_name,content_type,image_bytes,byte_size,sha256_hex,view_label,is_primary,sort_order) VALUES(?,?,?,?,?,?,?,?,?)",
          medicineId,Objects.toString(image.get("fileName"),"product-image"),contentType,bytes,bytes.length,hash,Objects.toString(image.get("viewLabel"),"Other"),primary,order++);
      }
      if(!primaryAssigned&&!images.isEmpty()) db.update("UPDATE medicine_product_image_gallery SET is_primary=TRUE WHERE id=(SELECT id FROM medicine_product_image_gallery WHERE medicine_id=? ORDER BY sort_order,id LIMIT 1)",medicineId);
    }

    @PostMapping(value="/import",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) @Transactional
    public Map<String,Object> importRows(@RequestPart("file") MultipartFile file){
      List<Map<String,Object>> rows=readRows(file);if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"The workbook contains no product rows.");
      Set<String> names=new HashSet<>();List<String> errors=new ArrayList<>();
      for(Map<String,Object> row:rows)for(String e:validate(row,names))errors.add("Row "+row.get("_row")+": "+e);
      if(!errors.isEmpty())throw new ResponseStatusException(HttpStatus.CONFLICT,"Import rejected; no products saved. "+String.join("; ",errors));
      List<Long> ids=new ArrayList<>();
      for(Map<String,Object> row:rows){
        String ingredientsJson=Objects.toString(row.remove("ingredientsJson"),"").trim();
        String identifiersJson=Objects.toString(row.remove("identifiersJson"),"").trim();
        String packagesJson=Objects.toString(row.remove("packagesJson"),"").trim();
        String productImagesJson=Objects.toString(row.remove("productImagesJson"),"").trim();
        try {
          if(!ingredientsJson.isEmpty()) { List<Map<String,Object>> ingredients=objectMapper.readValue(ingredientsJson,new TypeReference<List<Map<String,Object>>>(){}); row.put("ingredients",ingredients); row.put("activeIngredientDetails",ingredients.stream().map(x->Objects.toString(x.get("ingredientName"),"")+(x.get("strengthValue")==null?"":" "+x.get("strengthValue")+" "+Objects.toString(x.get("strengthUnit"),""))).filter(x->!x.isBlank()).reduce((x,y)->x+"; "+y).orElse(null)); }
          if(!identifiersJson.isEmpty()) { List<Map<String,Object>> identifiers=objectMapper.readValue(identifiersJson,new TypeReference<List<Map<String,Object>>>(){}); row.put("identifiers",identifiers); identifiers.stream().filter(x->Boolean.TRUE.equals(x.get("primary"))).findFirst().ifPresent(x->row.put("barcode",x.get("value"))); }
          if(!packagesJson.isEmpty()) row.put("packages",objectMapper.readValue(packagesJson,new TypeReference<List<Map<String,Object>>>(){}));
          if(!productImagesJson.isEmpty()) row.put("_productImages",objectMapper.readValue(productImagesJson,new TypeReference<List<Map<String,Object>>>(){}));
          else if(row.get("barcode")!=null&&!Objects.toString(row.get("barcode"),"").isBlank()) row.put("identifiers",List.of(Map.of("scheme","LOCAL","value",row.get("barcode"),"packagingLevel","EACH","primary",true,"verified",false)));
        } catch(Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid structured product data in workbook.",ex); }
        row.remove("_row");row.remove("errors");row.remove("valid");List<Map<String,Object>> images=(List<Map<String,Object>>)row.remove("_productImages");
        normalizeBooleanFields(row);
        Map<String,Object> saved=master.createMedicine(row); long medicineId=((Number)saved.get("id")).longValue(); ids.add(medicineId);
        db.update("""
          UPDATE pharmacy_medicines SET units_per_strip=?,strips_per_box=?,units_per_carton=?,
            loose_tablet_sale=?,loose_capsule_sale=?,default_purchase_price=?,default_ptr=?,default_pts=?,
            default_mrp=?,max_retail_price=?,default_wholesale_price=?,default_retail_price=?,price_tax_mode=?,
            restricted_sale=?,pharmacist_supervision_required=?,patient_details_required=?,prescriber_details_required=?,
            batch_tracking_required=?,expiry_tracking_required=?,recall_control_required=?,quarantine_control_required=?,
            controlled_stock_register_required=? WHERE id=?
          """,
          decimalOrNull(row.get("unitsPerStrip")),decimalOrNull(row.get("stripsPerBox")),decimalOrNull(row.get("unitsPerCarton")),
          Boolean.TRUE.equals(row.get("looseTabletSale")),Boolean.TRUE.equals(row.get("looseCapsuleSale")),
          decimalOrNull(row.get("defaultPurchasePrice")),decimalOrNull(row.get("defaultPtr")),decimalOrNull(row.get("defaultPts")),
          decimalOrNull(row.get("defaultMrp")),decimalOrNull(row.get("maxRetailPrice")),decimalOrNull(row.get("defaultWholesalePrice")),
          decimalOrNull(row.get("defaultRetailPrice")),Objects.toString(row.get("priceTaxMode"),"EXCLUSIVE").toUpperCase(),
          Boolean.TRUE.equals(row.get("restrictedSale")),Boolean.TRUE.equals(row.get("pharmacistSupervisionRequired")),
          Boolean.TRUE.equals(row.get("patientDetailsRequired")),Boolean.TRUE.equals(row.get("prescriberDetailsRequired")),
          row.get("batchTrackingRequired")==null || Boolean.TRUE.equals(row.get("batchTrackingRequired")),
          row.get("expiryTrackingRequired")==null || Boolean.TRUE.equals(row.get("expiryTrackingRequired")),
          Boolean.TRUE.equals(row.get("recallControlRequired")),Boolean.TRUE.equals(row.get("quarantineControlRequired")),
          Boolean.TRUE.equals(row.get("controlledStockRegisterRequired")),medicineId);

        if(images!=null) saveGalleryImages(medicineId,images);}
      return Map.of("createdCount",ids.size(),"medicineIds",ids,"message","All rows imported successfully in one transaction. No stock or batches were created.");
    }
    private static java.math.BigDecimal decimalOrNull(Object value) {
      if(value==null || value.toString().isBlank()) return null;
      try { return new java.math.BigDecimal(value.toString()); } catch(NumberFormatException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A product configuration price or unit value is not numeric."); }
    }
}
