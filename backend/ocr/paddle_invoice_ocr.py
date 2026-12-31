#!/usr/bin/env python3
"""Offline PaddleOCR invoice text extraction. Outputs JSON only; human review is mandatory."""
import json, re, sys
from pathlib import Path

def parse_invoice_rows(lines):
    """Conservative invoice candidates; uncertain values remain blank for human review."""
    grouped=[]
    for entry in lines:
        y=entry.get('y')
        if y is None:
            grouped.append(dict(entry))
            continue
        match=next((g for g in reversed(grouped) if g.get('y') is not None and g.get('page')==entry.get('page') and abs(g['y']-y)<=38),None)
        if match:
            match['text']=(match.get('text') or '').strip()+' '+(entry.get('text') or '').strip()
            match['confidence']=min(float(match.get('confidence',1)),float(entry.get('confidence',1)))
        else:
            grouped.append(dict(entry))
    date_re=re.compile(r'^(?:(?:0?[1-9]|[12][0-9]|3[01])[/-](?:0?[1-9]|1[0-2])[/-](?:20)?[0-9]{2,4}|(?:0?[1-9]|1[0-2])[/-](?:20)?[0-9]{2})$')
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$')
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)

    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<10 or not re.fullmatch(r'\d+[.)]?',tokens[0]):
            return None
        if not re.fullmatch(r'\d+(?:\.\d+)?',tokens[1]):
            return None
        # HSN is a 4–8 digit token followed by MRP, rate, discount,
        # SGST, CGST and line amount. This supports blank batch/expiry cells.
        hsn_index=None
        for i in range(3,len(tokens)-6):
            if re.fullmatch(r'\d{4,8}',tokens[i]):
                tail=tokens[i+1:i+7]
                if len(tail)==6 and all(number_re.match(t.replace('₹','')) for t in tail):
                    hsn_index=i
        if hsn_index is None:
            return None
        expiry_index=next((i for i in range(3,hsn_index) if expiry_re.match(tokens[i])),None)
        batch=None
        description_end=hsn_index
        expiry_date=None
        if expiry_index is not None:
            possible_batch=tokens[expiry_index-1].strip(',:;') if expiry_index>3 else ''
            if re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4:
                batch=possible_batch
                description_end=expiry_index-1
            else:
                description_end=expiry_index
            month,year=expiry_re.match(tokens[expiry_index]).groups()
            year=int(year) if len(year)==4 else 2000+int(year)
            import calendar
            month=int(month)
            expiry_date=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
        product=' '.join(tokens[3:description_end]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        mrp,rate,discount,sgst,cgst,amount=[
            float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+7]
        ]
        return {
            'medicineName':product,'pack':tokens[2],'batchNumber':batch,
            'expiryDate':expiry_date,'hsnCode':tokens[hsn_index],
            'quantity':float(tokens[1]),'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'gstRate':round(sgst+cgst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True
        }

    candidates=[]
    for item in grouped:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        indian_row=parse_indian_hsn_row(tokens,item)
        if indian_row is not None:
            candidates.append(indian_row)
            continue
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        batch_positions=[i for i,t in enumerate(tokens) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
        useful_numeric=[i for i,t in numeric if not (i==0 and t.rstrip('.)').isdigit())]
        boundaries=[i for i,_ in dates]+useful_numeric+batch_positions
        boundary=min(boundaries) if boundaries else len(tokens)
        label=' '.join(tokens[:boundary]).strip(' .:-')
        label=re.sub(r'^\d+[.)-]?\s*','',label)
        if len(re.sub(r'[^A-Za-z]','',label))<3:
            continue
        values=[]
        for _,token in numeric:
            cleaned=token.replace(',','').replace('%','').replace('(','').replace(')','')
            try: values.append(float(cleaned))
            except ValueError: pass
        tail=values[-7:]
        row={'medicineName':label,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'gstRate':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True}
        if dates:
            dt=dates[-1][1]
            m_exp=re.match(r'^(\d{1,2})[/-](\d{2,4})$',dt)
            m_full=re.match(r'^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$',dt)
            if m_exp:
                month=int(m_exp.group(1)); year=m_exp.group(2)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12:
                    import calendar
                    row['expiryDate']=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
            elif m_full:
                day,month,year=int(m_full.group(1)),int(m_full.group(2)),m_full.group(3)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12 and 1<=day<=31:
                    row['expiryDate']=f'{year:04d}-{month:02d}-{day:02d}'
        for token in tokens[boundary:]:
            if re.search(r'[A-Za-z]',token) and re.search(r'\d',token) and not date_re.match(token) and not strength_re.match(token) and len(token)>=4:
                row['batchNumber']=token.strip(',:;')
                break
        if len(tail)>=7:
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','discountPct','gstRate','amount'],tail)))
        elif len(tail)==6:
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','gstRate','amount'],tail)))
        elif len(tail)>=3:
            row['quantity'],row['purchaseRate'],row['amount']=tail[0],tail[-2],tail[-1]
        candidates.append(row)
    unique=[]; seen=set()
    for row in candidates:
        key=(row['medicineName'].lower(),row['rawText'].lower())
        if key not in seen:
            seen.add(key); unique.append(row)
    return unique

def main(path):
    from paddleocr import PaddleOCR
    try:
        ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)
    except TypeError:
        # Compatibility with PaddleOCR builds whose constructor omits show_log.
        ocr = PaddleOCR(use_angle_cls=True, lang='en')
    source=Path(path)
    if source.suffix.lower()=='.pdf':
        import pypdfium2 as pdfium
        pdf=pdfium.PdfDocument(str(source))
        pages=[pdf[i].render(scale=2).to_pil() for i in range(len(pdf))]
    else:
        from PIL import Image
        pages=[Image.open(source).convert('RGB')]
    lines=[]
    import numpy as np
    for page_number,page_image in enumerate(pages):
        # PaddleOCR 2.x expects an image path or a NumPy array, not a PIL Image.
        # Passing PIL images can fail at runtime even when PaddleOCR is installed.
        image_array=np.asarray(page_image.convert('RGB'))
        result=ocr.ocr(image_array, cls=True)
        for page in result or []:
            for item in page or []:
                try:
                    text=item[1][0]
                    confidence=float(item[1][1])
                    # Preserve vertical position so medicine, batch, expiry
                    # and numeric columns printed on one row can be combined.
                    y_center=sum(float(point[1]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': first(r'(?:invoice\s*date|date)\s*[:.-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})'),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'grandTotal': first(r'(?:grand\s*total|net\s*amount|invoice\s*value|total\s*amount)\s*[:₹ ]*([0-9,]+(?:\.\d{1,2})?)'),
      'lines': parse_invoice_rows(lines),
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1])
)
    # Indian distributor layout: Sr, Qty, Pack, Product, Batch, Exp, HSN,
    # MRP, Rate, Discount, SGST, CGST, Amount. Do not treat HSN as quantity,
    # and do not invent a free-quantity column when the invoice has none.
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    # Dosage strengths such as 500mg or 5ml are part of the medicine label, not batch IDs.
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)
    for item in lines:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        # Skip totals/tax/footer rows; candidates need a plausible medicine label and numeric columns.
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        batch_positions=[i for i,t in enumerate(tokens) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
        useful_numeric=[i for i,t in numeric if not (i==0 and t.rstrip('.)').isdigit())]
        boundaries=[i for i,_ in dates]+useful_numeric+batch_positions
        boundary=min(boundaries) if boundaries else len(tokens)
        label=' '.join(tokens[:boundary]).strip(' .:-')
        label=re.sub(r'^\d+[.)-]?\s*','',label)
        if len(re.sub(r'[^A-Za-z]','',label))<3:
            continue
        values=[]
        for _,token in numeric:
            cleaned=token.replace(',','').replace('%','').replace('(','').replace(')','')
            try: values.append(float(cleaned))
            except ValueError: pass
        # Common distributor invoice tail order: qty, free qty, rate, MRP, discount, GST, amount.
        # Keep this explicitly low-confidence: supplier layouts differ and every value is editable.
        tail=values[-7:]
        row={'medicineName':label,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'gstRate':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True}
        if dates:
            di,dt=dates[-1]
            # Pharmaceutical invoices commonly print expiry as MM/YY or MM/YYYY.
            m_exp=re.match(r'^(\d{1,2})[/-](\d{2,4})$',dt)
            m_full=re.match(r'^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$',dt)
            if m_exp:
                month=int(m_exp.group(1)); year=m_exp.group(2)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12:
                    import calendar
                    row['expiryDate']=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
            elif m_full:
                day,month,year=int(m_full.group(1)),int(m_full.group(2)),m_full.group(3)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12 and 1<=day<=31:
                    row['expiryDate']=f'{year:04d}-{month:02d}-{day:02d}'
        # Batch is usually an alphanumeric token between the medicine label and expiry/quantity columns.
        # Include the boundary token: when the batch token is the earliest
        # non-description field, starting at boundary+1 silently skipped it.
        for token in tokens[boundary:]:
            if re.search(r'[A-Za-z]',token) and re.search(r'\d',token) and not date_re.match(token) and not strength_re.match(token) and len(token)>=4:
                row['batchNumber']=token.strip(',:;')
                break
        if len(tail)>=7:
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','discountPct','gstRate','amount'],tail)))
        elif len(tail)==6:
            # Common layout without a printed discount column:
            # qty, free qty, rate, MRP, GST, line amount.
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','gstRate','amount'],tail)))
        elif len(tail)>=3:
            row['quantity'],row['purchaseRate'],row['amount']=tail[0],tail[-2],tail[-1]
        candidates.append(row)
    # Avoid duplicate OCR rows while preserving order.
    unique=[]; seen=set()
    for row in candidates:
        key=(row['medicineName'].lower(),row['rawText'].lower())
        if key not in seen: seen.add(key); unique.append(row)
    return unique

def main(path):
    from paddleocr import PaddleOCR
    try:
        ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)
    except TypeError:
        # Compatibility with PaddleOCR builds whose constructor omits show_log.
        ocr = PaddleOCR(use_angle_cls=True, lang='en')
    source=Path(path)
    if source.suffix.lower()=='.pdf':
        import pypdfium2 as pdfium
        pdf=pdfium.PdfDocument(str(source))
        pages=[pdf[i].render(scale=2).to_pil() for i in range(len(pdf))]
    else:
        from PIL import Image
        pages=[Image.open(source).convert('RGB')]
    lines=[]
    import numpy as np
    for page_number,page_image in enumerate(pages):
        # PaddleOCR 2.x expects an image path or a NumPy array, not a PIL Image.
        # Passing PIL images can fail at runtime even when PaddleOCR is installed.
        image_array=np.asarray(page_image.convert('RGB'))
        result=ocr.ocr(image_array, cls=True)
        for page in result or []:
            for item in page or []:
                try:
                    text=item[1][0]
                    confidence=float(item[1][1])
                    # Preserve vertical position so medicine, batch, expiry
                    # and numeric columns printed on one row can be combined.
                    y_center=sum(float(point[1]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': first(r'(?:invoice\s*date|date)\s*[:.-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})'),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'grandTotal': first(r'(?:grand\s*total|net\s*amount|invoice\s*value|total\s*amount)\s*[:₹ ]*([0-9,]+(?:\.\d{1,2})?)'),
      'lines': parse_invoice_rows(lines),
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1])
)
    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<12 or not re.fullmatch(r'\d+[.)]?',tokens[0]):
            return None
        if not re.fullmatch(r'\d+(?:\.\d+)?',tokens[1]):
            return None
        expiry_index=next((i for i,t in enumerate(tokens[3:],3) if expiry_re.match(t)),None)
        if expiry_index is None or expiry_index<5 or expiry_index+7>=len(tokens):
            return None
        hsn_index=expiry_index+1
        if not re.fullmatch(r'\d{4,8}',tokens[hsn_index]):
            return None
        # The token immediately before expiry is the batch; description is
        # between pack and batch and may itself contain digits (e.g. P40, D3).
        batch=tokens[expiry_index-1].strip(',:;')
        if not (re.search(r'[A-Za-z]',batch) and re.search(r'\d',batch) and len(batch)>=4):
            return None
        product=' '.join(tokens[3:expiry_index-1]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        numeric_tokens=tokens[hsn_index+1:]
        if len(numeric_tokens)<6:
            return None
        values=[]
        for token in numeric_tokens:
            cleaned=token.replace(',','').replace('₹','').replace('%','')
            if not number_re.match(token.replace('₹','')):
                continue
            try: values.append(float(cleaned))
            except ValueError: pass
        if len(values)<6:
            return None
        mrp,rate,discount,sgst,cgst,amount=values[-6:]
        month,year=expiry_re.match(tokens[expiry_index]).groups()
        year=int(year) if len(year)==4 else 2000+int(year)
        import calendar
        month=int(month)
        return {
            'medicineName':product,'pack':tokens[2],'batchNumber':batch,
            'expiryDate':f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}',
            'hsnCode':tokens[hsn_index],'quantity':float(tokens[1]),'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'gstRate':round(sgst+cgst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True
        }
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    # Dosage strengths such as 500mg or 5ml are part of the medicine label, not batch IDs.
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)
    for item in lines:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        # Skip totals/tax/footer rows; candidates need a plausible medicine label and numeric columns.
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        batch_positions=[i for i,t in enumerate(tokens) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
        useful_numeric=[i for i,t in numeric if not (i==0 and t.rstrip('.)').isdigit())]
        boundaries=[i for i,_ in dates]+useful_numeric+batch_positions
        boundary=min(boundaries) if boundaries else len(tokens)
        label=' '.join(tokens[:boundary]).strip(' .:-')
        label=re.sub(r'^\d+[.)-]?\s*','',label)
        if len(re.sub(r'[^A-Za-z]','',label))<3:
            continue
        values=[]
        for _,token in numeric:
            cleaned=token.replace(',','').replace('%','').replace('(','').replace(')','')
            try: values.append(float(cleaned))
            except ValueError: pass
        # Common distributor invoice tail order: qty, free qty, rate, MRP, discount, GST, amount.
        # Keep this explicitly low-confidence: supplier layouts differ and every value is editable.
        tail=values[-7:]
        row={'medicineName':label,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'gstRate':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True}
        if dates:
            di,dt=dates[-1]
            # Pharmaceutical invoices commonly print expiry as MM/YY or MM/YYYY.
            m_exp=re.match(r'^(\d{1,2})[/-](\d{2,4})$',dt)
            m_full=re.match(r'^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$',dt)
            if m_exp:
                month=int(m_exp.group(1)); year=m_exp.group(2)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12:
                    import calendar
                    row['expiryDate']=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
            elif m_full:
                day,month,year=int(m_full.group(1)),int(m_full.group(2)),m_full.group(3)
                year=int(year) if len(year)==4 else 2000+int(year)
                if 1<=month<=12 and 1<=day<=31:
                    row['expiryDate']=f'{year:04d}-{month:02d}-{day:02d}'
        # Batch is usually an alphanumeric token between the medicine label and expiry/quantity columns.
        # Include the boundary token: when the batch token is the earliest
        # non-description field, starting at boundary+1 silently skipped it.
        for token in tokens[boundary:]:
            if re.search(r'[A-Za-z]',token) and re.search(r'\d',token) and not date_re.match(token) and not strength_re.match(token) and len(token)>=4:
                row['batchNumber']=token.strip(',:;')
                break
        if len(tail)>=7:
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','discountPct','gstRate','amount'],tail)))
        elif len(tail)==6:
            # Common layout without a printed discount column:
            # qty, free qty, rate, MRP, GST, line amount.
            row.update(dict(zip(['quantity','freeQuantity','purchaseRate','mrp','gstRate','amount'],tail)))
        elif len(tail)>=3:
            row['quantity'],row['purchaseRate'],row['amount']=tail[0],tail[-2],tail[-1]
        candidates.append(row)
    # Avoid duplicate OCR rows while preserving order.
    unique=[]; seen=set()
    for row in candidates:
        key=(row['medicineName'].lower(),row['rawText'].lower())
        if key not in seen: seen.add(key); unique.append(row)
    return unique

def main(path):
    from paddleocr import PaddleOCR
    try:
        ocr = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)
    except TypeError:
        # Compatibility with PaddleOCR builds whose constructor omits show_log.
        ocr = PaddleOCR(use_angle_cls=True, lang='en')
    source=Path(path)
    if source.suffix.lower()=='.pdf':
        import pypdfium2 as pdfium
        pdf=pdfium.PdfDocument(str(source))
        pages=[pdf[i].render(scale=2).to_pil() for i in range(len(pdf))]
    else:
        from PIL import Image
        pages=[Image.open(source).convert('RGB')]
    lines=[]
    import numpy as np
    for page_number,page_image in enumerate(pages):
        # PaddleOCR 2.x expects an image path or a NumPy array, not a PIL Image.
        # Passing PIL images can fail at runtime even when PaddleOCR is installed.
        image_array=np.asarray(page_image.convert('RGB'))
        result=ocr.ocr(image_array, cls=True)
        for page in result or []:
            for item in page or []:
                try:
                    text=item[1][0]
                    confidence=float(item[1][1])
                    # Preserve vertical position so medicine, batch, expiry
                    # and numeric columns printed on one row can be combined.
                    y_center=sum(float(point[1]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': first(r'(?:invoice\s*date|date)\s*[:.-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})'),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'grandTotal': first(r'(?:grand\s*total|net\s*amount|invoice\s*value|total\s*amount)\s*[:₹ ]*([0-9,]+(?:\.\d{1,2})?)'),
      'lines': parse_invoice_rows(lines),
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1])
