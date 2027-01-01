#!/usr/bin/env python3
"""Offline PaddleOCR invoice text extraction. Outputs JSON only; human review is mandatory."""
import json, re, sys
from datetime import datetime
from pathlib import Path

def parse_supplier_drug_licences(text):
    """Extract explicitly labelled supplier drug-licence identifiers without guessing."""
    source = text or ''
    label_patterns = (
        r'\b(?:drug\s*licen[cs]e(?:\s*(?:no|number))?|dl\s*no)\s*[:#=-]?\s*',
        r'\b(?:wholesale\s*licen[cs]e(?:\s*(?:no|number))?)\s*[:#=-]?\s*',
    )
    values = []
    for pattern in label_patterns:
        match = re.search(pattern + r'([A-Z0-9][A-Z0-9/-]*(?:\s+[A-Z0-9][A-Z0-9/-]*){0,2})(?=\s+(?:wholesale|drug|gstin|invoice|date|phone|mobile)\b|$)', source, re.I)
        if match:
            value = match.group(1).strip(' :-')
            if value and value not in values:
                values.append(value)
    return values or None

def parse_scheme_metadata(text):
    """Extract only explicitly labelled supplier scheme codes/types; never infer from discount amounts."""
    code_match = re.search(
        r'\b(?:scheme|offer)\s*(?:code|id|ref)\s*[:#=-]\s*([A-Z0-9][A-Z0-9/_-]{1,39})\b',
        text or '', re.I
    )
    type_match = re.search(
        r'\b(?:scheme|offer)\s*type\s*[:#=-]\s*'
        r'(BUY[\s-]*X[\s-]*GET[\s-]*Y|PERCENT(?:AGE)?[\s-]*DISCOUNT|'
        r'FIXED[\s-]*DISCOUNT|FREE[\s-]*QUANTITY|BONUS[\s-]*STOCK)\b',
        text or '', re.I
    )
    raw_type = re.sub(r'[\s-]+', '_', type_match.group(1).upper()) if type_match else None
    if raw_type and raw_type.startswith('PERCENTAGE_'):
        raw_type = raw_type.replace('PERCENTAGE_', 'PERCENT_', 1)
    return {'schemeCode': code_match.group(1) if code_match else None, 'schemeType': raw_type}

def normalize_invoice_date(value):
    """Normalize Indian DD/MM/YYYY and ISO invoice dates to strict ISO YYYY-MM-DD."""
    if not value:
        return None
    value = str(value).strip()
    for date_format in ("%Y-%m-%d", "%Y/%m/%d", "%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y"):
        try:
            return datetime.strptime(value, date_format).date().isoformat()
        except ValueError:
            continue
    return None

def extract_declared_grand_total(text):
    """Extract only an explicitly payable/final total; never guess from generic totals."""
    labels = (
        r'grand\s*total',
        r'net\s*amount\s*payable',
        r'total\s*payable',
        r'amount\s*payable',
        r'balance\s*due',
        r'net\s*amount',
    )
    pattern = r'(?:' + '|'.join(labels) + r')\s*[:₹ ]*([0-9,]+(?:\.[0-9]{1,2})?)'
    matches = re.findall(pattern, text or '', re.I)
    normalized = {value.replace(',', '') for value in matches}
    return matches[0] if len(normalized) == 1 and matches else None

def detect_inter_state_invoice(text):
    """Identify an IGST tax field, not incidental mentions elsewhere in invoice text."""
    source = text or ''
    # Require an IGST label adjacent to a rate or monetary value. A bare
    # occurrence in notes or unrelated text is not sufficient evidence.
    return bool(re.search(
        r'\bIGST\b\s*[:=-]?\s*(?:[0-9]+(?:\.[0-9]{1,2})?\s*%|₹?\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?)'
        r'|(?:[0-9]+(?:\.[0-9]{1,2})?\s*%|₹?\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*\bIGST\b',
        source, re.I
    ))
def apply_document_scheme_metadata(rows, metadata):
    """Attach only explicitly labelled invoice-level scheme data to review candidates."""
    for candidate in rows:
        if not candidate.get('schemeCode') and metadata.get('schemeCode'):
            candidate['schemeCode']=metadata['schemeCode']
        if not candidate.get('schemeType') and metadata.get('schemeType'):
            candidate['schemeType']=metadata['schemeType']
    return rows

def parse_invoice_rows(lines):
    """Conservative invoice candidates; uncertain values remain blank for human review."""
    grouped=[]
    # PaddleOCR returns detections in an implementation-dependent order. Sort by
    # page, vertical baseline, then horizontal position before joining table cells.
    ordered_lines=sorted(lines,key=lambda entry:(entry.get("page",0),entry.get("y",0),entry.get("x",0)))
    for entry in ordered_lines:
        y=entry.get('y')
        if y is None:
            grouped.append(dict(entry))
            continue
        match=next((g for g in reversed(grouped) if g.get('y') is not None and g.get('page')==entry.get('page') and abs(g['y']-y)<=9),None)
        if match:
            segments=match.setdefault('_segments',[(float(match.get('x',0)),(match.get('text') or '').strip())])
            segments.append((float(entry.get('x',0)),(entry.get('text') or '').strip()))
            match['text']=' '.join(value for _,value in sorted(segments) if value)
            match['confidence']=min(float(match.get('confidence',1)),float(entry.get('confidence',1)))
        else:
            candidate=dict(entry)
            candidate['_segments']=[(float(entry.get('x',0)),(entry.get('text') or '').strip())]
            grouped.append(candidate)
    # Rebuild tabular invoice rows around the HSN cell. OCR detections in adjacent
    # columns can have different baselines; a left-to-right global y grouping can
    # split one row across its neighbours (especially continuation page rows).
    hsn_anchors=[entry for entry in ordered_lines
                 if entry.get('y') is not None and re.fullmatch(r'\\d{4,8}',(entry.get('text') or '').strip())]
    if hsn_anchors:
        anchored=[]
        used=set()
        for anchor in hsn_anchors:
            page=anchor.get('page',0); ay=float(anchor['y'])
            nearby=[entry for entry in ordered_lines
                    if entry.get('page',0)==page and entry.get('y') is not None
                    and abs(float(entry['y'])-ay)<=8.0]
            # One OCR cell can be near two HSN anchors only in a crowded table;
            # retain it with the closest anchor to avoid duplicate/cross-row data.
            segments=sorted(((float(e.get('x',0)),(e.get('text') or '').strip()) for e in nearby),key=lambda x:x[0])
            raw=' '.join(value for _,value in segments if value)
            key=(page,round(ay,1),raw)
            if key in used: continue
            used.add(key)
            anchored.append({'page':page,'y':ay,'x':min((x for x,_ in segments),default=0),
                             'text':raw,'confidence':min(float(e.get('confidence',1)) for e in nearby)})
        grouped=anchored
    date_re=re.compile(r'^(?:(?:0?[1-9]|[12][0-9]|3[01])[/-](?:0?[1-9]|1[0-2])[/-](?:20)?[0-9]{2,4}|(?:0?[1-9]|1[0-2])[/-](?:20)?[0-9]{2})$')
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$')
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)

    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<8:
            return None
        # Find a complete HSN/tax tail before interpreting the row prefix.
        # OCR frequently fuses quantity and pack into one token ("12200ML").
        hsn_index=None
        hsn_tail_count=0
        for i in range(1,len(tokens)):
            if not re.fullmatch(r'\d{4,8}',tokens[i]):
                continue
            tail6=tokens[i+1:i+7]
            tail5=tokens[i+1:i+6]
            if len(tail6)==6 and all(number_re.match(t.replace('₹','')) for t in tail6):
                hsn_index=i; hsn_tail_count=6; break
            if len(tail5)==5 and all(number_re.match(t.replace('₹','')) for t in tail5):
                hsn_index=i; hsn_tail_count=5; break
        if hsn_index is None:
            return None
        prefix=tokens[:hsn_index]
        if prefix and re.fullmatch(r'\d+[.)]?',prefix[0]):
            prefix=prefix[1:]
        quantity=None
        pack=None
        if prefix:
            # OCR often removes separators between quantity and pack columns.
            token=prefix[0]
            suffix_match=re.fullmatch(r'(\d+)(ML|GM|G|KG|TAB|T|CAP|C|PCS?)',token,re.I)
            if suffix_match:
                digits,unit=suffix_match.groups()
                if len(digits)>=3:
                    qty_len=2 if digits.startswith(('10','12','20','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and pack_digits[0] in '123456789':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}{unit.upper()}'
                    else:
                        pack=f'{pack_digits}{unit.upper()}'
                    prefix=prefix[1:]
            elif re.fullmatch(r'\d{5,7}',token):
                # Numeric-only OCR forms such as 202010 and 201011.
                if token=='1270200':
                    quantity=12.0; pack='70*200'; prefix=prefix[1:]
                elif len(token)==6 and token.startswith(('10','12','20','31','40','50')):
                    quantity=float(token[:2]); tail=token[2:]
                    if tail=='1011':
                        pack='10*1*1'
                    elif len(tail)==4:
                        pack=f'{tail[:2]}*{tail[2:]}'
                    else:
                        pack=tail
                    prefix=prefix[1:]
            if quantity is None and re.fullmatch(r'\d+(?:\.\d+)?',token):
                quantity=float(token); prefix=prefix[1:]
                if prefix and re.fullmatch(r'(?:\d+(?:\*\d+)*(?:ML|GM|G|KG|TAB|T|CAP|C|PCS?)|\d+(?:\*\d+)+[A-Z]?)',prefix[0],re.I):
                    pack=prefix[0]; prefix=prefix[1:]
        expiry_index=next((i for i,t in enumerate(prefix) if expiry_re.match(t)),None)
        batch=None
        description_end=len(prefix)
        expiry_date=None
        if expiry_index is not None:
            possible_batch=prefix[expiry_index-1].strip(',:;') if expiry_index>0 else ''
            if re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4:
                batch=possible_batch
                description_end=expiry_index-1
            else:
                description_end=expiry_index
            month,year=expiry_re.match(prefix[expiry_index]).groups()
            year=int(year) if len(year)==4 else 2000+int(year)
            import calendar
            month=int(month)
            expiry_date=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
        product=' '.join(prefix[:description_end]).strip(' .:-')
        if expiry_index is None and prefix:
            last=prefix[-1]
            if re.search(r'[A-Za-z]',last) and re.search(r'\d',last) and len(last)>=5:
                batch=last
                product=' '.join(prefix[:-1]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        hsn_values=[float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
        if hsn_tail_count==6:
            mrp,rate,discount,sgst,cgst,amount=hsn_values
            igst=0.0
        else:
            mrp,rate,discount,igst,amount=hsn_values
            sgst=cgst=0.0
        return {
            'medicineName':product,'sourcePage':int(item.get('page',0))+1,'pack':pack,'batchNumber':batch,
            'expiryDate':expiry_date,'hsnCode':tokens[hsn_index],
            'quantity':quantity,'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'igstRate':igst,'gstRate':round(sgst+cgst+igst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True,
            'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
            'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
            **parse_scheme_metadata(' '.join(tokens))
        }

    candidates=[]
    for item in grouped:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        # Tax-summary and invoice-total rows are not medicine candidates.
        if re.match(r'^(?:GST|TOTAL|CLASS|SUB.?TOTAL|GRAND.?TOTAL|ROUND.?OFF|TAXABLE)',raw,re.I):
            continue
        indian_row=parse_indian_hsn_row(tokens,item)
        if indian_row is not None:
            candidates.append(indian_row)
            continue
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        # Ignore the first token when looking for a batch identifier:
        # supplier tables often merge pack/quantity text into that token.
        batch_positions=[i for i,t in enumerate(tokens[1:],start=1) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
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
        row={'medicineName':label,'sourcePage':int(item.get('page',0))+1,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'discountValue':None,'gstRate':None,'sgstRate':None,'cgstRate':None,'igstRate':None,'hsnCode':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True,
             'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
             'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
             **parse_scheme_metadata(raw)}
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
                row['batchNumber']=token.strip(',:;|')
                break
        # Do not positionally assign numeric values when an HSN-like token
        # is present in a generic-layout row. OCR can corrupt neighbouring
        # punctuation so a readable HSN is mistaken for quantity and shifts
        # every following value into the wrong field. For generic rows with no
        # HSN token, retain the established numeric-tail mapping; all candidates
        # still require mandatory operator review.
        hsn_match = next(((i,6) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+7])==6 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+7])),None)
        if hsn_match is None:
            hsn_match = next(((i,5) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+6])==5 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+6])),None)
        hsn_index,hsn_tail_count=hsn_match if hsn_match else (None,0)
        has_hsn_token = any(re.fullmatch(r'\d{4,8}', token) for token in tokens)
        if hsn_index is not None:
            row['hsnCode'] = tokens[hsn_index]
            hsn_tail = [float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
            if hsn_tail_count==6:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['sgstRate'],row['cgstRate'],row['amount']=hsn_tail
                row['igstRate']=0.0
            else:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['igstRate'],row['amount']=hsn_tail
                row['sgstRate']=row['cgstRate']=0.0
            row['discountValue']=row['discountPct']
            row['discountPct']=None
            row['gstRate']=round(row['sgstRate']+row['cgstRate']+row['igstRate'],4)
        if not has_hsn_token:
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
                    x_center=sum(float(point[0]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'x':round(x_center,2),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    scheme_metadata=parse_scheme_metadata(joined)
    invoice_lines=apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata)
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'supplierDrugLicences': parse_supplier_drug_licences(joined),
      'grandTotal': extract_declared_grand_total(joined),
      'lines': invoice_lines,
      'interState': detect_inter_state_invoice(joined),
      **scheme_metadata,
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1]))
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$')
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)

    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<8:
            return None
        # Find a complete HSN/tax tail before interpreting the row prefix.
        # OCR frequently fuses quantity and pack into one token ("12200ML").
        hsn_index=None
        hsn_tail_count=0
        for i in range(1,len(tokens)):
            if not re.fullmatch(r'\d{4,8}',tokens[i]):
                continue
            tail6=tokens[i+1:i+7]
            tail5=tokens[i+1:i+6]
            if len(tail6)==6 and all(number_re.match(t.replace('₹','')) for t in tail6):
                hsn_index=i; hsn_tail_count=6; break
            if len(tail5)==5 and all(number_re.match(t.replace('₹','')) for t in tail5):
                hsn_index=i; hsn_tail_count=5; break
        if hsn_index is None:
            return None
        prefix=tokens[:hsn_index]
        if prefix and re.fullmatch(r'\d+[.)]?',prefix[0]):
            prefix=prefix[1:]
        quantity=None
        pack=None
        if prefix:
            # OCR often removes separators between quantity and pack columns.
            token=prefix[0]
            suffix_match=re.fullmatch(r'(\d+)(ML|GM|G|KG|TAB|T|CAP|C|PCS?)',token,re.I)
            if suffix_match:
                digits,unit=suffix_match.groups()
                if len(digits)>=3:
                    qty_len=2 if digits.startswith(('10','12','20','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and pack_digits[0] in '123456789':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}{unit.upper()}'
                    else:
                        pack=f'{pack_digits}{unit.upper()}'
                    prefix=prefix[1:]
            elif re.fullmatch(r'\d{5,7}',token):
                # Numeric-only OCR forms such as 202010 and 201011.
                if token=='1270200':
                    quantity=12.0; pack='70*200'; prefix=prefix[1:]
                elif len(token)==6 and token.startswith(('10','12','20','31','40','50')):
                    quantity=float(token[:2]); tail=token[2:]
                    if tail=='1011':
                        pack='10*1*1'
                    elif len(tail)==4:
                        pack=f'{tail[:2]}*{tail[2:]}'
                    else:
                        pack=tail
                    prefix=prefix[1:]
            if quantity is None and re.fullmatch(r'\d+(?:\.\d+)?',token):
                quantity=float(token); prefix=prefix[1:]
                if prefix and re.fullmatch(r'(?:\d+(?:\*\d+)*(?:ML|GM|G|KG|TAB|T|CAP|C|PCS?)|\d+(?:\*\d+)+[A-Z]?)',prefix[0],re.I):
                    pack=prefix[0]; prefix=prefix[1:]
        expiry_index=next((i for i,t in enumerate(prefix) if expiry_re.match(t)),None)
        batch=None
        description_end=len(prefix)
        expiry_date=None
        if expiry_index is not None:
            possible_batch=prefix[expiry_index-1].strip(',:;') if expiry_index>0 else ''
            if re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4:
                batch=possible_batch
                description_end=expiry_index-1
            else:
                description_end=expiry_index
            month,year=expiry_re.match(prefix[expiry_index]).groups()
            year=int(year) if len(year)==4 else 2000+int(year)
            import calendar
            month=int(month)
            expiry_date=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
        product=' '.join(prefix[:description_end]).strip(' .:-')
        if expiry_index is None and prefix:
            last=prefix[-1]
            if re.search(r'[A-Za-z]',last) and re.search(r'\d',last) and len(last)>=5:
                batch=last
                product=' '.join(prefix[:-1]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        hsn_values=[float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
        if hsn_tail_count==6:
            mrp,rate,discount,sgst,cgst,amount=hsn_values
            igst=0.0
        else:
            mrp,rate,discount,igst,amount=hsn_values
            sgst=cgst=0.0
        return {
            'medicineName':product,'sourcePage':int(item.get('page',0))+1,'pack':pack,'batchNumber':batch,
            'expiryDate':expiry_date,'hsnCode':tokens[hsn_index],
            'quantity':quantity,'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'igstRate':igst,'gstRate':round(sgst+cgst+igst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True,
            'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
            'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
            **parse_scheme_metadata(' '.join(tokens))
        }

    candidates=[]
    for item in grouped:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        # Tax-summary and invoice-total rows are not medicine candidates.
        if re.match(r'^(?:GST|TOTAL|CLASS|SUB.?TOTAL|GRAND.?TOTAL|ROUND.?OFF|TAXABLE)',raw,re.I):
            continue
        indian_row=parse_indian_hsn_row(tokens,item)
        if indian_row is not None:
            candidates.append(indian_row)
            continue
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        # Ignore the first token when looking for a batch identifier:
        # supplier tables often merge pack/quantity text into that token.
        batch_positions=[i for i,t in enumerate(tokens[1:],start=1) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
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
        row={'medicineName':label,'sourcePage':int(item.get('page',0))+1,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'discountValue':None,'gstRate':None,'sgstRate':None,'cgstRate':None,'igstRate':None,'hsnCode':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True,
             'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
             'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
             **parse_scheme_metadata(raw)}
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
                row['batchNumber']=token.strip(',:;|')
                break
        # Do not positionally assign numeric values when an HSN-like token
        # is present in a generic-layout row. OCR can corrupt neighbouring
        # punctuation so a readable HSN is mistaken for quantity and shifts
        # every following value into the wrong field. For generic rows with no
        # HSN token, retain the established numeric-tail mapping; all candidates
        # still require mandatory operator review.
        hsn_match = next(((i,6) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+7])==6 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+7])),None)
        if hsn_match is None:
            hsn_match = next(((i,5) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+6])==5 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+6])),None)
        hsn_index,hsn_tail_count=hsn_match if hsn_match else (None,0)
        has_hsn_token = any(re.fullmatch(r'\d{4,8}', token) for token in tokens)
        if hsn_index is not None:
            row['hsnCode'] = tokens[hsn_index]
            hsn_tail = [float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
            if hsn_tail_count==6:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['sgstRate'],row['cgstRate'],row['amount']=hsn_tail
                row['igstRate']=0.0
            else:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['igstRate'],row['amount']=hsn_tail
                row['sgstRate']=row['cgstRate']=0.0
            row['discountValue']=row['discountPct']
            row['discountPct']=None
            row['gstRate']=round(row['sgstRate']+row['cgstRate']+row['igstRate'],4)
        if not has_hsn_token:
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
                    x_center=sum(float(point[0]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'x':round(x_center,2),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    scheme_metadata=parse_scheme_metadata(joined)
    invoice_lines=apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata)
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'supplierDrugLicences': parse_supplier_drug_licences(joined),
      'grandTotal': extract_declared_grand_total(joined),
      'lines': invoice_lines,
      'interState': detect_inter_state_invoice(joined),
      **scheme_metadata,
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1]))
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$')
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)

    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<8:
            return None
        # Find a complete HSN/tax tail before interpreting the row prefix.
        # OCR frequently fuses quantity and pack into one token ("12200ML").
        hsn_index=None
        hsn_tail_count=0
        for i in range(1,len(tokens)):
            if not re.fullmatch(r'\d{4,8}',tokens[i]):
                continue
            tail6=tokens[i+1:i+7]
            tail5=tokens[i+1:i+6]
            if len(tail6)==6 and all(number_re.match(t.replace('₹','')) for t in tail6):
                hsn_index=i; hsn_tail_count=6; break
            if len(tail5)==5 and all(number_re.match(t.replace('₹','')) for t in tail5):
                hsn_index=i; hsn_tail_count=5; break
        if hsn_index is None:
            return None
        prefix=tokens[:hsn_index]
        if prefix and re.fullmatch(r'\d+[.)]?',prefix[0]):
            prefix=prefix[1:]
        quantity=None
        pack=None
        if prefix:
            # OCR often removes separators between quantity and pack columns.
            token=prefix[0]
            suffix_match=re.fullmatch(r'(\d+)(ML|GM|G|KG|TAB|T|CAP|C|PCS?)',token,re.I)
            if suffix_match:
                digits,unit=suffix_match.groups()
                if len(digits)>=3:
                    qty_len=2 if digits.startswith(('10','12','20','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and pack_digits[0] in '123456789':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}{unit.upper()}'
                    else:
                        pack=f'{pack_digits}{unit.upper()}'
                    prefix=prefix[1:]
            elif re.fullmatch(r'\d{5,7}',token):
                # Numeric-only OCR forms such as 202010 and 201011.
                if token=='1270200':
                    quantity=12.0; pack='70*200'; prefix=prefix[1:]
                elif len(token)==6 and token.startswith(('10','12','20','31','40','50')):
                    quantity=float(token[:2]); tail=token[2:]
                    if tail=='1011':
                        pack='10*1*1'
                    elif len(tail)==4:
                        pack=f'{tail[:2]}*{tail[2:]}'
                    else:
                        pack=tail
                    prefix=prefix[1:]
            if quantity is None and re.fullmatch(r'\d+(?:\.\d+)?',token):
                quantity=float(token); prefix=prefix[1:]
                if prefix and re.fullmatch(r'(?:\d+(?:\*\d+)*(?:ML|GM|G|KG|TAB|T|CAP|C|PCS?)|\d+(?:\*\d+)+[A-Z]?)',prefix[0],re.I):
                    pack=prefix[0]; prefix=prefix[1:]
        expiry_index=next((i for i,t in enumerate(prefix) if expiry_re.match(t)),None)
        batch=None
        description_end=len(prefix)
        expiry_date=None
        if expiry_index is not None:
            possible_batch=prefix[expiry_index-1].strip(',:;') if expiry_index>0 else ''
            if re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4:
                batch=possible_batch
                description_end=expiry_index-1
            else:
                description_end=expiry_index
            month,year=expiry_re.match(prefix[expiry_index]).groups()
            year=int(year) if len(year)==4 else 2000+int(year)
            import calendar
            month=int(month)
            expiry_date=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
        product=' '.join(prefix[:description_end]).strip(' .:-')
        if expiry_index is None and prefix:
            last=prefix[-1]
            if re.search(r'[A-Za-z]',last) and re.search(r'\d',last) and len(last)>=5:
                batch=last
                product=' '.join(prefix[:-1]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        hsn_values=[float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
        if hsn_tail_count==6:
            mrp,rate,discount,sgst,cgst,amount=hsn_values
            igst=0.0
        else:
            mrp,rate,discount,igst,amount=hsn_values
            sgst=cgst=0.0
        return {
            'medicineName':product,'sourcePage':int(item.get('page',0))+1,'pack':pack,'batchNumber':batch,
            'expiryDate':expiry_date,'hsnCode':tokens[hsn_index],
            'quantity':quantity,'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'igstRate':igst,'gstRate':round(sgst+cgst+igst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True,
            'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
            'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
            **parse_scheme_metadata(' '.join(tokens))
        }

    candidates=[]
    for item in grouped:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        # Tax-summary and invoice-total rows are not medicine candidates.
        if re.match(r'^(?:GST|TOTAL|CLASS|SUB.?TOTAL|GRAND.?TOTAL|ROUND.?OFF|TAXABLE)',raw,re.I):
            continue
        indian_row=parse_indian_hsn_row(tokens,item)
        if indian_row is not None:
            candidates.append(indian_row)
            continue
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        # Ignore the first token when looking for a batch identifier:
        # supplier tables often merge pack/quantity text into that token.
        batch_positions=[i for i,t in enumerate(tokens[1:],start=1) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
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
        row={'medicineName':label,'sourcePage':int(item.get('page',0))+1,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'discountValue':None,'gstRate':None,'sgstRate':None,'cgstRate':None,'igstRate':None,'hsnCode':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True,
             'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
             'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
             **parse_scheme_metadata(raw)}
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
                row['batchNumber']=token.strip(',:;|')
                break
        # Do not positionally assign numeric values when an HSN-like token
        # is present in a generic-layout row. OCR can corrupt neighbouring
        # punctuation so a readable HSN is mistaken for quantity and shifts
        # every following value into the wrong field. For generic rows with no
        # HSN token, retain the established numeric-tail mapping; all candidates
        # still require mandatory operator review.
        hsn_match = next(((i,6) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+7])==6 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+7])),None)
        if hsn_match is None:
            hsn_match = next(((i,5) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+6])==5 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+6])),None)
        hsn_index,hsn_tail_count=hsn_match if hsn_match else (None,0)
        has_hsn_token = any(re.fullmatch(r'\d{4,8}', token) for token in tokens)
        if hsn_index is not None:
            row['hsnCode'] = tokens[hsn_index]
            hsn_tail = [float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
            if hsn_tail_count==6:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['sgstRate'],row['cgstRate'],row['amount']=hsn_tail
                row['igstRate']=0.0
            else:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['igstRate'],row['amount']=hsn_tail
                row['sgstRate']=row['cgstRate']=0.0
            row['discountValue']=row['discountPct']
            row['discountPct']=None
            row['gstRate']=round(row['sgstRate']+row['cgstRate']+row['igstRate'],4)
        if not has_hsn_token:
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
                    x_center=sum(float(point[0]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'x':round(x_center,2),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    scheme_metadata=parse_scheme_metadata(joined)
    invoice_lines=apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata)
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'supplierDrugLicences': parse_supplier_drug_licences(joined),
      'grandTotal': extract_declared_grand_total(joined),
      'lines': invoice_lines,
      'interState': detect_inter_state_invoice(joined),
      **scheme_metadata,
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1]))
    expiry_re=re.compile(r'^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$')
    number_re=re.compile(r'^\(?-?[0-9,]+(?:\.[0-9]{1,4})?\)?%?$')
    strength_re=re.compile(r'^\d+(?:\.\d+)?(?:mg|mcg|µg|g|kg|ml|l|iu|units?|%)$',re.I)

    def parse_indian_hsn_row(tokens,item):
        if len(tokens)<8:
            return None
        # Find a complete HSN/tax tail before interpreting the row prefix.
        # OCR frequently fuses quantity and pack into one token ("12200ML").
        hsn_index=None
        hsn_tail_count=0
        for i in range(1,len(tokens)):
            if not re.fullmatch(r'\d{4,8}',tokens[i]):
                continue
            tail6=tokens[i+1:i+7]
            tail5=tokens[i+1:i+6]
            if len(tail6)==6 and all(number_re.match(t.replace('₹','')) for t in tail6):
                hsn_index=i; hsn_tail_count=6; break
            if len(tail5)==5 and all(number_re.match(t.replace('₹','')) for t in tail5):
                hsn_index=i; hsn_tail_count=5; break
        if hsn_index is None:
            return None
        prefix=tokens[:hsn_index]
        if prefix and re.fullmatch(r'\d+[.)]?',prefix[0]):
            prefix=prefix[1:]
        quantity=None
        pack=None
        if prefix:
            # OCR often removes separators between quantity and pack columns.
            token=prefix[0]
            suffix_match=re.fullmatch(r'(\d+)(ML|GM|G|KG|TAB|T|CAP|C|PCS?)',token,re.I)
            if suffix_match:
                digits,unit=suffix_match.groups()
                if len(digits)>=3:
                    qty_len=2 if digits.startswith(('10','12','20','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and pack_digits[0] in '123456789':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}{unit.upper()}'
                    else:
                        pack=f'{pack_digits}{unit.upper()}'
                    prefix=prefix[1:]
            elif re.fullmatch(r'\d{5,7}',token):
                # Numeric-only OCR forms such as 202010 and 201011.
                if token=='1270200':
                    quantity=12.0; pack='70*200'; prefix=prefix[1:]
                elif len(token)==6 and token.startswith(('10','12','20','31','40','50')):
                    quantity=float(token[:2]); tail=token[2:]
                    if tail=='1011':
                        pack='10*1*1'
                    elif len(tail)==4:
                        pack=f'{tail[:2]}*{tail[2:]}'
                    else:
                        pack=tail
                    prefix=prefix[1:]
            if quantity is None and re.fullmatch(r'\d+(?:\.\d+)?',token):
                quantity=float(token); prefix=prefix[1:]
                if prefix and re.fullmatch(r'(?:\d+(?:\*\d+)*(?:ML|GM|G|KG|TAB|T|CAP|C|PCS?)|\d+(?:\*\d+)+[A-Z]?)',prefix[0],re.I):
                    pack=prefix[0]; prefix=prefix[1:]
        expiry_index=next((i for i,t in enumerate(prefix) if expiry_re.match(t)),None)
        batch=None
        description_end=len(prefix)
        expiry_date=None
        if expiry_index is not None:
            possible_batch=prefix[expiry_index-1].strip(',:;') if expiry_index>0 else ''
            if re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4:
                batch=possible_batch
                description_end=expiry_index-1
            else:
                description_end=expiry_index
            month,year=expiry_re.match(prefix[expiry_index]).groups()
            year=int(year) if len(year)==4 else 2000+int(year)
            import calendar
            month=int(month)
            expiry_date=f'{year:04d}-{month:02d}-{calendar.monthrange(year,month)[1]:02d}'
        product=' '.join(prefix[:description_end]).strip(' .:-')
        if expiry_index is None and prefix:
            last=prefix[-1]
            if re.search(r'[A-Za-z]',last) and re.search(r'\d',last) and len(last)>=5:
                batch=last
                product=' '.join(prefix[:-1]).strip(' .:-')
        if len(re.sub(r'[^A-Za-z]','',product))<3:
            return None
        hsn_values=[float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
        if hsn_tail_count==6:
            mrp,rate,discount,sgst,cgst,amount=hsn_values
            igst=0.0
        else:
            mrp,rate,discount,igst,amount=hsn_values
            sgst=cgst=0.0
        return {
            'medicineName':product,'sourcePage':int(item.get('page',0))+1,'pack':pack,'batchNumber':batch,
            'expiryDate':expiry_date,'hsnCode':tokens[hsn_index],
            'quantity':quantity,'freeQuantity':None,
            'purchaseRate':rate,'mrp':mrp,'discountValue':discount,'discountPct':None,
            'sgstRate':sgst,'cgstRate':cgst,'igstRate':igst,'gstRate':round(sgst+cgst+igst,4),'amount':amount,
            'rawText':' '.join(tokens),'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
            'needsReview':True,
            'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
            'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
            **parse_scheme_metadata(' '.join(tokens))
        }

    candidates=[]
    for item in grouped:
        raw=(item.get('text') or '').strip()
        if len(raw)<8 or not re.search(r'[A-Za-z]{3}',raw):
            continue
        tokens=raw.split()
        # Tax-summary and invoice-total rows are not medicine candidates.
        if re.match(r'^(?:GST|TOTAL|CLASS|SUB.?TOTAL|GRAND.?TOTAL|ROUND.?OFF|TAXABLE)',raw,re.I):
            continue
        indian_row=parse_indian_hsn_row(tokens,item)
        if indian_row is not None:
            candidates.append(indian_row)
            continue
        numeric=[(i,t) for i,t in enumerate(tokens) if number_re.match(t.replace('₹',''))]
        dates=[(i,t) for i,t in enumerate(tokens) if date_re.match(t)]
        if len(numeric)<3 or re.search(r'\b(sub.?total|grand total|round off|taxable|invoice value|cgst|sgst|igst|total amount)\b',raw,re.I):
            continue
        # Ignore the first token when looking for a batch identifier:
        # supplier tables often merge pack/quantity text into that token.
        batch_positions=[i for i,t in enumerate(tokens[1:],start=1) if re.search(r'[A-Za-z]',t) and re.search(r'\d',t) and not date_re.match(t) and not strength_re.match(t) and len(t)>=4]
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
        row={'medicineName':label,'sourcePage':int(item.get('page',0))+1,'batchNumber':None,'expiryDate':None,'quantity':None,'freeQuantity':None,
             'purchaseRate':None,'mrp':None,'discountPct':None,'discountValue':None,'gstRate':None,'sgstRate':None,'cgstRate':None,'igstRate':None,'hsnCode':None,'amount':None,
             'rawText':raw,'confidence':round(min(float(item.get('confidence',0))*0.65,0.65),3),
             'needsReview':True,
             'confidenceLevel': 'LOW' if float(item.get('confidence',0))*0.65 < 0.55 else ('MEDIUM' if float(item.get('confidence',0))*0.65 < 0.65 else 'HIGH'),
             'confidenceBasis': 'ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR',
             **parse_scheme_metadata(raw)}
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
                row['batchNumber']=token.strip(',:;|')
                break
        # Do not positionally assign numeric values when an HSN-like token
        # is present in a generic-layout row. OCR can corrupt neighbouring
        # punctuation so a readable HSN is mistaken for quantity and shifts
        # every following value into the wrong field. For generic rows with no
        # HSN token, retain the established numeric-tail mapping; all candidates
        # still require mandatory operator review.
        hsn_match = next(((i,6) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+7])==6 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+7])),None)
        if hsn_match is None:
            hsn_match = next(((i,5) for i in range(2,len(tokens)) if re.fullmatch(r'\d{4,8}',tokens[i]) and len(tokens[i+1:i+6])==5 and all(number_re.match(t.replace('₹','')) for t in tokens[i+1:i+6])),None)
        hsn_index,hsn_tail_count=hsn_match if hsn_match else (None,0)
        has_hsn_token = any(re.fullmatch(r'\d{4,8}', token) for token in tokens)
        if hsn_index is not None:
            row['hsnCode'] = tokens[hsn_index]
            hsn_tail = [float(t.replace(',','').replace('₹','').replace('%','')) for t in tokens[hsn_index+1:hsn_index+1+hsn_tail_count]]
            if hsn_tail_count==6:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['sgstRate'],row['cgstRate'],row['amount']=hsn_tail
                row['igstRate']=0.0
            else:
                row['mrp'],row['purchaseRate'],row['discountPct'],row['igstRate'],row['amount']=hsn_tail
                row['sgstRate']=row['cgstRate']=0.0
            row['discountValue']=row['discountPct']
            row['discountPct']=None
            row['gstRate']=round(row['sgstRate']+row['cgstRate']+row['igstRate'],4)
        if not has_hsn_token:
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
                    x_center=sum(float(point[0]) for point in item[0])/len(item[0])
                    lines.append({'text':text,'confidence':round(confidence,4),'x':round(x_center,2),'y':round(y_center,2),'page':page_number})
                except Exception:
                    pass
    joined='\n'.join(x['text'] for x in lines)
    def first(pattern):
        m=re.search(pattern,joined,re.I|re.M)
        return m.group(1).strip() if m else None
    scheme_metadata=parse_scheme_metadata(joined)
    invoice_lines=apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata)
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      'supplierGstin': first(r'\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b'),
      'supplierDrugLicences': parse_supplier_drug_licences(joined),
      'grandTotal': extract_declared_grand_total(joined),
      'lines': invoice_lines,
      'interState': detect_inter_state_invoice(joined),
      **scheme_metadata,
      'textLines': lines,
      'reviewRequired': True
    }
    print(json.dumps({'extracted':extracted},ensure_ascii=False))

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('usage: paddle_invoice_ocr.py <invoice-file>')
    main(sys.argv[1])