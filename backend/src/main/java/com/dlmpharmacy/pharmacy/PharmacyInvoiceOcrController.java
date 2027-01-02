package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import java.io.IOException;
import java.io.ByteArrayInputStream;
import javax.imageio.ImageIO;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.servlet.http.HttpServletRequest;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;

/** Offline invoice-file intake. OCR is delegated to the local PaddleOCR Python runner. */
@RestController
@RequestMapping("/api/v1/pharmacy/purchases")
public class PharmacyInvoiceOcrController {
 private final JdbcTemplate db;
 private final AuthorizationService auth;
 @Value("${dlm.pharmacy.procurement-storage:${user.home}/.dlm-pharmacy/procurement}") private String storage;
 @Value("${dlm.pharmacy.ocr-python:}") private String configuredPython;
 public PharmacyInvoiceOcrController(JdbcTemplate db,AuthorizationService auth){this.db=db;this.auth=auth;}
 @PostMapping(value="/ocr-upload", consumes="multipart/form-data")
 public Map<String,Object> upload(HttpServletRequest req,@RequestParam("file") MultipartFile file) {
  auth.requireOperation(req,"PURCHASE_INVOICES","CREATE");long businessId=auth.businessId(req),branchId=auth.activeBranch(req);auth.requireBranchOperate(req,branchId);
  if(file==null||file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose an invoice PDF or image first.");
  String name=Objects.requireNonNullElse(file.getOriginalFilename(),"invoice");
  String ext=name.contains(".")?name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT):"";
  if(!Set.of("pdf","png","jpg","jpeg").contains(ext)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Supported invoice formats: PDF, PNG and JPG.");
  if(file.getSize()>10L*1024*1024) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invoice file must be 10 MB or smaller.");
  try {
   if(!validInvoiceContent(file.getBytes(),ext,file.getContentType()))
    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invoice file content does not match its declared PDF/image type.");
  } catch(IOException ex) {
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Could not validate the uploaded invoice file.",ex);
  }
  Path storedFile=null;
  try {
   Path dir=Paths.get(storage).toAbsolutePath().normalize(); Files.createDirectories(dir);
   String safe=UUID.randomUUID()+"."+ext; Path target=dir.resolve(safe).normalize(); if(!target.startsWith(dir)) throw new IOException("Invalid file path");
   file.transferTo(target); storedFile=target;
   String mime=Objects.requireNonNullElse(file.getContentType(),"application/octet-stream");
   long attachmentId=db.queryForObject("INSERT INTO pharmacy_procurement_attachments(business_id,branch_id,kind,original_name,stored_name,mime_type,file_size,uploaded_by) VALUES(?,?,?,?,?,?,?,?) RETURNING id",Long.class,businessId,branchId,"SUPPLIER_DOCUMENT",name,safe,mime,file.getSize(),auth.userId(req));
   Map<String,Object> result=new LinkedHashMap<>(); result.put("attachmentId",attachmentId); result.put("fileName",name); result.put("size",file.getSize());
   Path runner=resolveRunner();
   if(Files.exists(runner)) {
    try {
     String python=resolvePython();
     Path diagnosticFile=dirForDiagnostics(target);
     Path errorFile=diagnosticFile.resolveSibling(diagnosticFile.getFileName().toString()+".stderr");
     try {
      // Keep machine-readable OCR JSON on stdout separate from PaddleOCR diagnostics on stderr.
      // Merging both streams can cause braces in diagnostic records to corrupt JSON extraction.
      Process process=new ProcessBuilder(python,runner.toString(),target.toString())
       .redirectOutput(diagnosticFile.toFile()).redirectError(errorFile.toFile()).start();
      boolean finished=process.waitFor(180,java.util.concurrent.TimeUnit.SECONDS);
      if(!finished) {
       process.destroy();
       if(!process.waitFor(5,java.util.concurrent.TimeUnit.SECONDS))process.destroyForcibly();
       result.put("ocrStatus","TIMEOUT");
       result.put("ocrMessage","Local invoice OCR exceeded the 180-second processing limit. The uploaded invoice is retained for manual entry.");
      } else {
       String output=Files.exists(diagnosticFile)?Files.readString(diagnosticFile,StandardCharsets.UTF_8):"";
       String errors=Files.exists(errorFile)?Files.readString(errorFile,StandardCharsets.UTF_8):"";
       int code=process.exitValue();
       if(code==0) {
        int start=output.indexOf('{'); int end=output.lastIndexOf('}');
        if(start>=0&&end>start) {
         try { result.put("ocr",new com.fasterxml.jackson.databind.ObjectMapper().readValue(output.substring(start,end+1),Map.class)); }
         catch(Exception malformedOutput) { result.put("ocrStatus","ENGINE_ERROR"); result.put("ocrMessage","OCR engine returned malformed output. The uploaded invoice is retained for manual entry."); }
        } else { result.put("ocrStatus","NO_TEXT"); result.put("ocrMessage","OCR completed without a readable invoice payload. The uploaded invoice is retained for manual entry."); }
       } else {
        result.put("ocrStatus","ENGINE_ERROR");
        String diagnostic=(output+"\\n"+errors).trim();
        if(diagnostic.length()>1800) diagnostic=diagnostic.substring(diagnostic.length()-1800);
        result.put("ocrMessage",diagnostic.isBlank()?"PaddleOCR exited with code "+code+". Run backend\\ocr\\setup-ocr.ps1 and retry.":diagnostic);
       }
      }
     } finally { Files.deleteIfExists(diagnosticFile); Files.deleteIfExists(errorFile); }
    } catch(Exception engineFailure) {
     result.put("ocrStatus","ENGINE_ERROR");
     String diagnostic=Objects.requireNonNullElse(engineFailure.getMessage(),"Local OCR engine could not start.");
     result.put("ocrMessage",diagnostic.length()>1800?diagnostic.substring(0,1800):diagnostic);
    }
   } else {result.put("ocrStatus","NOT_INSTALLED");result.put("ocrMessage","OCR runner not found at "+runner+". Start the application with backend as the working directory.");}
   return result;
  } catch(Exception ex){if(storedFile!=null)try{Files.deleteIfExists(storedFile);}catch(IOException cleanup){ex.addSuppressed(cleanup);}throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Could not store or process the invoice file locally.",ex);}
 }
 private static Path dirForDiagnostics(Path invoiceFile) {
  return invoiceFile.resolveSibling(UUID.randomUUID()+".ocr.log");
 }
 private boolean validInvoiceContent(byte[] bytes,String ext,String contentType) {
  if(bytes==null||bytes.length<5)return false;
  String mime=Objects.requireNonNullElse(contentType,"").toLowerCase(Locale.ROOT);
  if("pdf".equals(ext)) {
   if(!"application/pdf".equals(mime)||!new String(bytes,0,5,StandardCharsets.US_ASCII).equals("%PDF-"))return false;
   try(PDDocument document=Loader.loadPDF(bytes)) {
    return !document.isEncrypted() && document.getNumberOfPages()>0 && document.getNumberOfPages()<=100;
   } catch(IOException | RuntimeException malformedPdf) { return false; }
  }
  if("png".equals(ext)) {
   if(!"image/png".equals(mime)||bytes.length<8||!Arrays.equals(Arrays.copyOf(bytes,8),new byte[]{(byte)0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a}))return false;
   return decodesImage(bytes);
  }
  if("jpg".equals(ext)||"jpeg".equals(ext)) {
   if(!"image/jpeg".equals(mime)||bytes.length<3||(bytes[0]&0xff)!=0xff||(bytes[1]&0xff)!=0xd8||(bytes[2]&0xff)!=0xff)return false;
   return decodesImage(bytes);
  }
  return false;
 }
 private boolean decodesImage(byte[] bytes) {
  try { return ImageIO.read(new ByteArrayInputStream(bytes)) != null; }
  catch(IOException | RuntimeException invalidImage) { return false; }
 }
 private Path resolveRunner() {
  Path fromBackend=Paths.get("ocr","paddle_invoice_ocr.py").toAbsolutePath().normalize();
  if(Files.isRegularFile(fromBackend))return fromBackend;
  Path fromRepository=Paths.get("backend","ocr","paddle_invoice_ocr.py").toAbsolutePath().normalize();
  if(Files.isRegularFile(fromRepository))return fromRepository;
  return fromBackend;
 }
 private String resolvePython() {
  if(configuredPython!=null && !configuredPython.isBlank()) return configuredPython;
  Path venv=Paths.get(".venv-ocr","Scripts","python.exe").toAbsolutePath().normalize();
  if(Files.isExecutable(venv)) return venv.toString();
  Path unixVenv=Paths.get(".venv-ocr","bin","python").toAbsolutePath().normalize();
  if(Files.isExecutable(unixVenv)) return unixVenv.toString();
  return "python";
 }

}
