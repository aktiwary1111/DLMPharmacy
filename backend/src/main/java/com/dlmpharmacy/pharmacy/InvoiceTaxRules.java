package com.dlmpharmacy.pharmacy;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/** GST state codes and the CGST/SGST versus IGST decision for supplier invoices. */
final class InvoiceTaxRules {
 private static final Map<String,String> STATES=new LinkedHashMap<>();
 static {
  String[] values={"01","Jammu and Kashmir","02","Himachal Pradesh","03","Punjab","04","Chandigarh","05","Uttarakhand","06","Haryana","07","Delhi","08","Rajasthan","09","Uttar Pradesh","10","Bihar","11","Sikkim","12","Arunachal Pradesh","13","Nagaland","14","Manipur","15","Mizoram","16","Tripura","17","Meghalaya","18","Assam","19","West Bengal","20","Jharkhand","21","Odisha","22","Chhattisgarh","23","Madhya Pradesh","24","Gujarat","26","Dadra and Nagar Haveli and Daman and Diu","27","Maharashtra","29","Karnataka","30","Goa","31","Lakshadweep","32","Kerala","33","Tamil Nadu","34","Puducherry","35","Andaman and Nicobar Islands","36","Telangana","37","Andhra Pradesh","38","Ladakh","97","Other Territory"};
  for(int i=0;i<values.length;i+=2)STATES.put(values[i],values[i+1]);
 }
 private InvoiceTaxRules(){}

 /** Two-digit GST state code for a state name, a code, or text such as "29 - Karnataka"; null when unknown. */
 static String stateCode(String value){
  String text=value==null?"":value.trim();if(text.isEmpty())return null;
  java.util.regex.Matcher lead=java.util.regex.Pattern.compile("^(\\d{1,2})(?:\\D.*)?$").matcher(text);
  if(lead.matches()){String code=lead.group(1).length()==1?"0"+lead.group(1):lead.group(1);return "28".equals(code)?"37":"25".equals(code)?"26":STATES.containsKey(code)?code:null;}
  String name=normalise(text);
  for(Map.Entry<String,String> state:STATES.entrySet())if(normalise(state.getValue()).equals(name))return state.getKey();
  if("orissa".equals(name))return "21";if("pondicherry".equals(name))return "34";if("nctofdelhi".equals(name)||"newdelhi".equals(name))return "07";
  return null;
 }
 static String stateName(String code){return STATES.get(code);}

 /** TRUE = different states (IGST), FALSE = same state (CGST+SGST), null when GSTIN or place is blank. */
 static Boolean interState(String supplierGstin,String placeOfSupply){
  if(supplierGstin==null||supplierGstin.length()<2||placeOfSupply==null||placeOfSupply.isBlank())return null;
  String supplier=stateCode(supplierGstin.substring(0,2)),place=stateCode(placeOfSupply);
  return supplier==null||place==null?null:!supplier.equals(place);
 }
 private static String normalise(String value){return value.toLowerCase(Locale.ROOT).replace("&","and").replaceAll("[^a-z]","");}
}
