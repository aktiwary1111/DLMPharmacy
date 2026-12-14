package com.dlmpharmacy.pharmacy;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.jdbc.core.JdbcTemplate;

/** Offline invoice-file intake. OCR is delegated to the local PaddleOCR Python runner. */
@RestController
@RequestMapping("/api/v1/pharmacy/purchases")
public class PharmacyInvoiceOcrController {
 private final JdbcTemplate db;
 @Value("${dlm.pharmacy.invoice-storage:${user.home}/.dlm-pharmacy/invoices}") private String storage;
 @Value("${dlm.pharmacy.ocr-python:}") private String configuredPython;
 public PharmacyInvoiceOcrController(JdbcTemplate db){this.db=db;}
 @PostMapping(value="/ocr-upload", consumes="multipart/form-data")
 public Map<String,Object> upload(@RequestParam("file") MultipartFile file) {
  if(file==null||file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose an invoice PDF or image first.");
  String name=Objects.requireNonNullElse(file.getOriginalFilename(),"invoice");
  String ext=name.contains(".")?name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT):"";
  if(!Set.of("pdf","png","jpg","jpeg","tif","tiff","bmp").contains(ext)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Supported invoice formats: PDF, PNG, JPG, TIFF and BMP.");
  if(file.getSize()>20L*1024*1024) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invoice file must be 20 MB or smaller.");
  try {
   Path dir=Paths.get(storage).toAbsolutePath().normalize(); Files.createDirectories(dir);
   String safe=UUID.randomUUID()+"."+ext; Path target=dir.resolve(safe).normalize(); if(!target.startsWith(dir)) throw new IOException("Invalid file path");
   file.transferTo(target);
   Map<String,Object> result=new LinkedHashMap<>(); result.put("fileName",name); result.put("storedName",safe); result.put("storagePath",target.toString()); result.put("size",file.getSize());
   Path runner=Paths.get("ocr/paddle_invoice_ocr.py").toAbsolutePath().normalize();
   if(Files.exists(runner)) {
    String python=resolvePython();
    Process process=new ProcessBuilder(python,runner.toString(),target.toString()).redirectErrorStream(true).start();
    String output=new String(process.getInputStream().readAllBytes(),StandardCharsets.UTF_8); int code=process.waitFor();
    if(code==0) { int start=output.indexOf('{'); int end=output.lastIndexOf('}'); if(start>=0&&end>start) result.put("ocr",new com.fasterxml.jackson.databind.ObjectMapper().readValue(output.substring(start,end+1),Map.class)); else result.put("ocrStatus","NO_TEXT"); }
    else {
     result.put("ocrStatus","ENGINE_ERROR");
     String diagnostic=output==null?"":output.trim();
     if(diagnostic.length()>1800) diagnostic=diagnostic.substring(diagnostic.length()-1800);
     result.put("ocrMessage",diagnostic.isBlank()?"PaddleOCR exited with code "+code+". Run backend\\ocr\\setup-ocr.ps1 and retry.":diagnostic);
    }
   } else {result.put("ocrStatus","NOT_INSTALLED");result.put("ocrMessage","OCR runner not found at "+runner+". Start the application with backend as the working directory.");}
   return result;
  } catch(Exception ex){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Could not store or process the invoice file locally.",ex);}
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
