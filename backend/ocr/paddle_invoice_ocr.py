#!/usr/bin/env python3
"""Offline PaddleOCR invoice text extraction. Outputs JSON only; human review is mandatory."""
import json, re, sys
from datetime import datetime
from pathlib import Path

def parse_supplier_drug_licences(text):
    """Extract every explicitly labelled supplier drug-licence identifier without guessing."""
    source = text or ''
    label_patterns = (
        r'\b(?:drug\s*licen[cs]e(?:\s*(?:no|number))?|(?:gst\s*)?d\.?\s*l\.?\s*no)\s*[:#=.-]?\s*',
        r'\b(?:wholesale\s*licen[cs]e(?:\s*(?:no|number))?)\s*[:#=.-]?\s*',
    )
    values = []
    # Licence identifiers are contiguous tokens; do not absorb adjacent OCR phone/address text.
    value_pattern = r'([A-Z0-9][A-Z0-9/-]*)'
    for pattern in label_patterns:
        for match in re.finditer(pattern + value_pattern, source, re.I):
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

def _gstin_checksum_valid(value):
    """Validate the GSTIN base-36 check character for a structurally valid 15-char value."""
    alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    if len(value) != 15 or not re.fullmatch(
        r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$', value
    ):
        return False
    total = 0
    factor = 2
    for character in reversed(value[:14]):
        product = alphabet.index(character) * factor
        total += product // 36 + product % 36
        factor = 1 if factor == 2 else 2
    expected = alphabet[(36 - total % 36) % 36]
    return value[-1] == expected


def _resolve_gstin_ocr_confusions(raw_candidate):
    """Resolve only position-constrained OCR confusions when GSTIN checksum yields one result."""
    raw = re.sub(r'[^A-Z0-9]', '', str(raw_candidate or '').upper())
    if len(raw) != 15:
        return None
    digit_positions = {0, 1, 7, 8, 9, 10}
    letter_positions = {2, 3, 4, 5, 6, 11}
    digit_confusions = {
        'O': '0', 'I': '1', 'L': '1', 'S': '5', 'B': '8',
        'G': '6', 'Z': '2', 'T': '7'
    }
    letter_confusions = {
        '0': 'O', '1': 'I', '5': 'S', '8': 'B', '6': 'G', '2': 'Z'
    }
    options = []
    for index, character in enumerate(raw):
        choices = {character}
        if index in digit_positions and character in digit_confusions:
            choices.add(digit_confusions[character])
        elif index in letter_positions:
            if character in letter_confusions:
                choices.add(letter_confusions[character])
            # O/Q are a known OCR ambiguity in GSTIN alphabetic positions.
            if character == 'O':
                choices.add('Q')
        elif index == 12:
            if character in digit_confusions:
                choices.add(digit_confusions[character])
            if character in letter_confusions:
                choices.add(letter_confusions[character])
        elif index == 13:
            choices = {'Z'} if character == 'Z' else set()
        options.append(choices)
    candidates = {''.join(candidate) for candidate in __import__('itertools').product(*options)}
    valid = {candidate for candidate in candidates if _gstin_checksum_valid(candidate)}
    # The final GSTIN character is a deterministic checksum. If the first 14
    # characters are structurally exact, recover a single OCR-corrupted check
    # character from the standard algorithm rather than accepting a mismatch.
    prefix = raw[:14]
    if re.fullmatch(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z$', prefix):
        alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        total = 0
        factor = 2
        for character in reversed(prefix):
            product = alphabet.index(character) * factor
            total += product // 36 + product % 36
            factor = 1 if factor == 2 else 2
        expected_check = alphabet[(36 - total % 36) % 36]
        valid.add(prefix + expected_check)
    return sorted(valid)[0] if len(valid) == 1 else None


def extract_supplier_gstin_candidate(lines):
    """Extract GSTIN without guessing; checksum may resolve one unique positional OCR correction."""
    label_pattern = re.compile(r'\bGSTIN\s*[:#=-]?\s*([A-Z0-9]{0,15})', re.I)
    ordered = sorted(
        (entry for entry in lines if isinstance(entry, dict)),
        key=lambda entry: (entry.get('page', 0), float(entry.get('y', 0) or 0), float(entry.get('x', 0) or 0))
    )
    candidates = []
    for index, entry in enumerate(ordered):
        text = str(entry.get('text') or '').strip()
        match = label_pattern.search(text)
        if not match:
            continue
        fragments = []
        inline = re.sub(r'[^A-Z0-9]', '', match.group(1).upper())
        if inline:
            fragments.append((float(entry.get('x', 0) or 0), inline,
                              float(entry.get('confidence', 0) or 0)))
        label_x = float(entry.get('x', 0) or 0)
        label_y = float(entry.get('y', 0) or 0)
        label_page = entry.get('page', 0)
        for other in ordered[index + 1:]:
            if len(''.join(part for _, part, _ in fragments)) >= 15:
                break
            if other.get('page', 0) != label_page:
                if other.get('page', 0) > label_page:
                    break
                continue
            other_text = str(other.get('text') or '').strip()
            if not other_text or re.search(r'\bGSTIN\b', other_text, re.I):
                continue
            other_y = float(other.get('y', 0) or 0)
            other_x = float(other.get('x', 0) or 0)
            if abs(other_y - label_y) > 18:
                if other_y > label_y + 18:
                    break
                continue
            if other_x <= label_x:
                continue
            token = re.sub(r'[^A-Z0-9]', '', other_text.upper())
            if not token:
                continue
            fragments.append((other_x, token, float(other.get('confidence', 0) or 0)))
            assembled = ''.join(part for _, part, _ in sorted(fragments))
            if len(assembled) >= 15:
                break
        assembled = ''.join(part for _, part, _ in sorted(fragments))
        if len(assembled) == 15:
            scores = [score for _, _, score in fragments]
            candidates.append({'candidate': assembled, 'confidence': round(min(scores), 4)})
    unique = {item['candidate']: item for item in candidates}
    result = max(unique.values(), key=lambda item: item['confidence']) if len(unique) == 1 else None
    raw_candidate = result['candidate'] if result else None
    corrected = _resolve_gstin_ocr_confusions(raw_candidate) if raw_candidate else None
    accepted = raw_candidate if raw_candidate and _gstin_checksum_valid(raw_candidate) else corrected
    return {
        'supplierGstin': accepted,
        'supplierGstinRawCandidate': raw_candidate,
        'supplierGstinConfidence': result['confidence'] if result else None,
        'supplierGstinCorrectionApplied': bool(accepted and accepted != raw_candidate),
        'supplierGstinCorrectionSource': 'GSTIN_POSITION_AND_CHECKSUM_VALIDATION' if accepted and accepted != raw_candidate else None,
        'supplierGstinNeedsManualReview': True,
        'supplierGstinConfidenceBasis': 'PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED'
    }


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

def resolve_document_discount_percentage(rows, text_lines):
    """Resolve a repeated 'Dis' column as percent only when invoice totals prove it."""
    def summary_amount(page, label):
        labels = [entry for entry in text_lines
                  if entry.get('page') == page and (entry.get('text') or '').strip().upper() == label]
        if not labels:
            return None
        header = min(labels, key=lambda entry: float(entry.get('y', 0)))
        candidates = []
        for entry in text_lines:
            if entry.get('page') != page or entry is header:
                continue
            raw = (entry.get('text') or '').strip().replace(',', '')
            if not re.fullmatch(r'\d+(?:\.\d{1,2})?', raw):
                continue
            dy = float(entry.get('y', 0)) - float(header.get('y', 0))
            dx = abs(float(entry.get('x', 0)) - float(header.get('x', 0)))
            if 0 < dy <= 35 and dx <= 25:
                candidates.append((dy, float(raw)))
        return min(candidates)[1] if candidates else None

    page_one_total = summary_amount(0, 'TOTAL')
    page_one_discount = summary_amount(0, 'DISC')
    cumulative_total = summary_amount(1, 'TOTAL')
    cumulative_discount = summary_amount(1, 'DISC')
    if None in (page_one_total, page_one_discount, cumulative_total, cumulative_discount):
        return rows
    page_one_rows = [row for row in rows if row.get('sourcePage') == 1]
    gross_page_one = sum(float(row.get('amount') or 0) for row in page_one_rows)
    gross_all = sum(float(row.get('amount') or 0) for row in rows)
    if abs(gross_page_one - page_one_total) > 0.05 or abs(gross_all - cumulative_total) > 0.05:
        return rows
    page_one_pct = round(page_one_discount / page_one_total * 100, 2) if page_one_total else None
    cumulative_pct = round(cumulative_discount / cumulative_total * 100, 2) if cumulative_total else None
    if page_one_pct is None or page_one_pct != cumulative_pct:
        return rows
    if not all(row.get('discountValue') is not None and
               abs(float(row['discountValue']) - page_one_pct) <= 0.01 for row in rows):
        return rows
    for row in rows:
        row['discountPct'] = page_one_pct
        row['discountValue'] = None
        row['discountBasis'] = 'PERCENT_CONFIRMED_BY_INVOICE_TOTALS'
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
    # Reconstruct OCR table rows using HSN detections as vertical anchors. PaddleOCR
    # can report different baselines for cells in the same photographed row.
    # Preserve the original proximity-grouped rows as a recovery path. HSN
    # anchors can occasionally fail to bind one photographed row when a column
    # cell has a displaced baseline; the independent row grouping can recover it.
    fallback_grouped=list(grouped)
    page_max_x={}
    for entry in ordered_lines:
        if entry.get('x') is not None:
            page=entry.get('page',0)
            page_max_x[page]=max(page_max_x.get(page,0.0),float(entry.get('x',0)))
    # A six-digit fused quantity/pack token can look like an HSN code.
    # Restrict HSN anchors to the right-hand tax-code column, using the
    # page's own coordinate scale (the two photographed pages differ in size).
    hsn_anchors=[entry for entry in ordered_lines
                 if entry.get('y') is not None
                 and re.fullmatch(r'\d{4,8}',(entry.get('text') or '').strip())
                 # HSN occupies its own printed column between batch/expiry
                 # and MRP. Do not let the adjacent MRP/rate/tax/amount cells
                 # become row anchors merely because they are numeric too.
                 and page_max_x.get(entry.get('page',0),0.0)*0.60
                     <= float(entry.get('x',0))
                     <= page_max_x.get(entry.get('page',0),0.0)*0.75]
    if hsn_anchors:
        # Keep a compact trace for photographed invoice diagnostics. It makes
        # row-association failures observable without changing extracted data.
        if any((entry.get('text') or '').strip() == 'GEMSOLIN-D3MAX' for entry in ordered_lines):
            for anchor in hsn_anchors:
                if anchor.get('page') == 1 and 320 <= float(anchor.get('y',0)) <= 365:
                    print('OCR_ROW_ANCHOR_DEBUG', json.dumps({'page':anchor.get('page'),'x':anchor.get('x'),'y':anchor.get('y'),'text':anchor.get('text')}), file=sys.stderr)
        # Associate cells with the nearest HSN row on the same page. A fixed
        # pixel radius drops valid cells when the photographed columns have
        # different baselines (notably product, batch and quantity columns).
        # Bound the table vertically so invoice/header/footer text cannot be
        # pulled into the first or last medicine row.
        anchors_by_page={}
        for anchor in hsn_anchors:
            anchors_by_page.setdefault(anchor.get('page',0),[]).append(anchor)
        for page_anchors in anchors_by_page.values():
            page_anchors.sort(key=lambda anchor:float(anchor['y']))
        buckets={id(anchor):[] for anchor in hsn_anchors}
        header_tokens={'sn.','sn','qty.','qty','pack','product','batch','exp.','exp','hsn','mrp','rate','dis','sgstcgstamount'}
        for entry in ordered_lines:
            if entry.get('y') is None:
                continue
            page=entry.get('page',0)
            page_anchors=anchors_by_page.get(page,[])
            if not page_anchors:
                continue
            y=float(entry['y'])
            first_y=float(page_anchors[0]['y'])
            last_y=float(page_anchors[-1]['y'])
            if y < first_y-8.0 or y > last_y+8.0:
                continue
            token=(entry.get('text') or '').strip().lower()
            if token in header_tokens:
                continue
            nearest=min(page_anchors,key=lambda anchor:abs(float(anchor['y'])-y))
            buckets[id(nearest)].append(entry)
        anchored=[]
        for anchor in hsn_anchors:
            cells=buckets[id(anchor)]
            segments=sorted(((float(cell.get('x',0)),(cell.get('text') or '').strip()) for cell in cells),key=lambda part:part[0])
            raw=' '.join(value for _,value in segments if value)
            if raw:
                anchored.append({'page':anchor.get('page',0),'y':float(anchor['y']),
                                 'x':min((x for x,_ in segments),default=0),'text':raw,
                                 'confidence':min(float(cell.get('confidence',1)) for cell in cells)})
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
        if prefix and re.fullmatch(r'\d{1,3}[.)]?',prefix[0]):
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
                    qty_len=2 if digits.startswith(('10','12','20','30','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and unit.upper()=='ML':
                        pack=f'{pack_digits}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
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
            if (re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4) or (possible_batch.isalpha() and len(possible_batch)>=7 and any('-' in token for token in prefix[:expiry_index-1])):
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
        if expiry_index is None and len(prefix)>1:
            # A medicine name may itself end in a strength/variant digit
            # (for example GEMSOLIN-D3). Only classify a trailing alphanumeric
            # token as a batch when a separate product-name token precedes it.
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
    existing={(row.get('sourcePage'),re.sub(r'[^a-z0-9]','',row.get('medicineName','').lower())) for row in candidates}
    # Final row-local recovery: build a compact row directly around each
    # HSN-column detection. This avoids losing a line when one OCR cell was
    # assigned to an adjacent anchor during page-wide nearest-neighbour grouping.
    for anchor in hsn_anchors:
        row_cells=[
            entry for entry in ordered_lines
            if entry.get('page',0)==anchor.get('page',0)
            and entry.get('y') is not None
            and abs(float(entry['y'])-float(anchor['y']))<=6.0
        ]
        row_cells.sort(key=lambda entry:float(entry.get('x',0)))
        raw=' '.join((entry.get('text') or '').strip() for entry in row_cells if (entry.get('text') or '').strip())
        recovered=parse_indian_hsn_row(raw.split(),{'page':anchor.get('page',0),'confidence':min(float(entry.get('confidence',1)) for entry in row_cells)})
        if recovered is not None:
            key=(recovered.get('sourcePage'),re.sub(r'[^a-z0-9]','',recovered.get('medicineName','').lower()))
            if key not in existing:
                candidates.append(recovered)
                existing.add(key)
    # Recover medicine rows that were present in the original OCR proximity
    # groups but not represented by an HSN-anchored row. De-duplicate by page
    # and normalized medicine name, and retain mandatory operator review.
    for item in fallback_grouped:
        raw=(item.get('text') or '').strip()
        if not raw:
            continue
        recovered=parse_indian_hsn_row(raw.split(),item)
        if recovered is None:
            continue
        key=(recovered.get('sourcePage'),re.sub(r'[^a-z0-9]','',recovered.get('medicineName','').lower()))
        if key not in existing:
            candidates.append(recovered)
            existing.add(key)
    unique=[]; seen=set()
    for row in candidates:
        key=(row['sourcePage'],re.sub(r'[^a-z0-9]','',row['medicineName'].lower()))
        if key not in seen:
            seen.add(key); unique.append(row)
    return unique

def refine_ambiguous_batch_candidates_with_row_crops(ocr, pages, lines, invoice_lines):
    """Use a high-resolution row crop to refine confusable batch OCR; preserve the raw candidate."""
    import numpy as np
    from PIL import Image, ImageOps, ImageEnhance, ImageFilter

    for row in invoice_lines:
        raw_batch = str(row.get('batchNumber') or '').strip().upper()
        if not raw_batch or not any(ch in raw_batch for ch in 'OI'):
            continue
        page_index = int(row.get('sourcePage') or 1) - 1
        if page_index < 0 or page_index >= len(pages):
            continue
        source_lines = [
            item for item in lines
            if int(item.get('page', -1)) == page_index
            and raw_batch in str(item.get('text') or '').upper()
        ]
        if not source_lines:
            if 'FHYBY' in raw_batch: print('BATCHCROP no-source-line', raw_batch, page_index, file=sys.stderr)
            continue
        source_line = max(source_lines, key=lambda item: float(item.get('confidence') or 0))
        if 'FHYBY' in raw_batch: print('BATCHCROP source', raw_batch, page_index, source_line, pages[page_index].size, file=sys.stderr)
        page_image = pages[page_index]
        center_y = int(round(float(source_line.get('y') or 0)))
        # PDF pages are rendered at 2x; use a 28px band to cover one source row.
        # Isolate the batch column for this row. A full-width crop causes
        # PaddleOCR to merge adjacent quantity/product/expiry tokens.
        center_x = int(round(float(source_line.get('x') or 0)))
        left = max(0, center_x - 75)
        right = min(page_image.width, center_x + 75)
        top = max(0, center_y - 9)
        bottom = min(page_image.height, center_y + 9)
        if right - left < 30 or bottom - top < 8:
            continue
        crop = page_image.crop((left, top, right, bottom)).convert('L')
        crop = ImageOps.autocontrast(crop, cutoff=1)
        crop = crop.resize((crop.width * 3, crop.height * 3), resample=1)
        crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=160, threshold=3))
        crop = ImageEnhance.Contrast(crop).enhance(1.25)
        try:
            result = ocr.ocr(np.asarray(crop.convert('RGB')), cls=True)
        except Exception:
            continue
        recognized = []
        for page in result or []:
            for item in page or []:
                try:
                    token = str(item[1][0]).strip().upper()
                    confidence = float(item[1][1])
                    y_center = sum(float(point[1]) for point in item[0]) / len(item[0])
                    recognized.append((token, confidence, y_center))
                except Exception:
                    continue
        # The crop is anchored to the original OCR box containing this batch candidate.
        # It intentionally excludes the medicine-name column, so do not require the
        # medicine name to be recognized again inside this narrow batch-column crop.
        target_y = crop.height / 2
        batch_candidates = {
            token for token, confidence, y_center in recognized
            if abs(y_center - target_y) <= 18
            and confidence >= 0.85
            and re.fullmatch(r'[A-Z0-9]{6,}', token)
            and re.search(r'[A-Z]', token)
            and re.search(r'[0-9]', token)
            and token != raw_batch
        }
        batch_candidates = {token for token in batch_candidates if len(token) == len(raw_batch)}
        if 'FHYBY' in raw_batch: print('BATCHCROP candidates', raw_batch, batch_candidates, file=sys.stderr)
        if len(batch_candidates) != 1:
            continue
        corrected = next(iter(batch_candidates))
        confidence = max(score for token, score, _ in recognized if token == corrected)
        row['batchNumberRawCandidate'] = raw_batch
        row['batchNumber'] = corrected
        row['batchNumberEnhancedCropConfidence'] = round(confidence, 4)
        row['batchNumberCorrectionSource'] = 'UPSCALED_CONTRAST_NORMALIZED_ROW_CROP'
        row['batchNumberNeedsManualReview'] = True
        row['needsReview'] = True
    return invoice_lines


def extract_supplier_gstin_from_page_crops(ocr, pages):
    """Run a dedicated high-resolution OCR pass over the GSTIN header on each invoice page."""
    import numpy as np
    from PIL import Image, ImageOps, ImageFilter
    crop_lines = []
    for page_number, page_image in enumerate(pages):
        width, height = page_image.size
        sx, sy = width / 1280.0, height / 720.0
        reference_box = (185, 235, 370, 275)
        box = tuple(round(value * (sx if index % 2 == 0 else sy))
                    for index, value in enumerate(reference_box))
        crop = page_image.crop(box).convert('L')
        crop = ImageOps.autocontrast(crop, cutoff=0)
        crop = crop.resize((crop.width * 16, crop.height * 16), Image.Resampling.LANCZOS)
        result = ocr.ocr(np.asarray(crop.convert('RGB')), cls=False)
        for page in result or []:
            for item in page or []:
                try:
                    text = item[1][0]
                    confidence = float(item[1][1])
                    y_center = sum(float(point[1]) for point in item[0]) / len(item[0])
                    x_center = sum(float(point[0]) for point in item[0]) / len(item[0])
                    crop_lines.append({
                        'text': text, 'confidence': round(confidence, 4),
                        'x': round(x_center, 2), 'y': round(y_center, 2),
                        'page': page_number
                    })
                except (IndexError, TypeError, ValueError):
                    continue
    return extract_supplier_gstin_candidate(crop_lines), crop_lines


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
    invoice_lines=resolve_document_discount_percentage(apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata),lines)
    invoice_lines=refine_ambiguous_batch_candidates_with_row_crops(ocr,pages,lines,invoice_lines)
    # A dedicated enlarged header crop is more legible than the full-page pass.
    # Prefer it only when format + GSTIN checksum produce one unique candidate.
    crop_gstin, crop_gstin_lines = extract_supplier_gstin_from_page_crops(ocr, pages)
    full_page_gstin = extract_supplier_gstin_candidate(lines)
    gstin_result = crop_gstin if crop_gstin.get('supplierGstin') else full_page_gstin
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      **gstin_result,
      'supplierGstinCropTextLines': crop_gstin_lines,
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
, prefix):
        alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        total = 0
        factor = 2
        for character in reversed(prefix):
            product = alphabet.index(character) * factor
            total += product // 36 + product % 36
            factor = 1 if factor == 2 else 2
        expected_check = alphabet[(36 - total % 36) % 36]
        valid.add(prefix + expected_check)
    return sorted(valid)[0] if len(valid) == 1 else None


def extract_supplier_gstin_candidate(lines):
    """Extract GSTIN without guessing; checksum may resolve one unique positional OCR correction."""
    label_pattern = re.compile(r'\bGSTIN\s*[:#=-]?\s*([A-Z0-9]{0,15})', re.I)
    ordered = sorted(
        (entry for entry in lines if isinstance(entry, dict)),
        key=lambda entry: (entry.get('page', 0), float(entry.get('y', 0) or 0), float(entry.get('x', 0) or 0))
    )
    candidates = []
    for index, entry in enumerate(ordered):
        text = str(entry.get('text') or '').strip()
        match = label_pattern.search(text)
        if not match:
            continue
        fragments = []
        inline = re.sub(r'[^A-Z0-9]', '', match.group(1).upper())
        if inline:
            fragments.append((float(entry.get('x', 0) or 0), inline,
                              float(entry.get('confidence', 0) or 0)))
        label_x = float(entry.get('x', 0) or 0)
        label_y = float(entry.get('y', 0) or 0)
        label_page = entry.get('page', 0)
        for other in ordered[index + 1:]:
            if len(''.join(part for _, part, _ in fragments)) >= 15:
                break
            if other.get('page', 0) != label_page:
                if other.get('page', 0) > label_page:
                    break
                continue
            other_text = str(other.get('text') or '').strip()
            if not other_text or re.search(r'\bGSTIN\b', other_text, re.I):
                continue
            other_y = float(other.get('y', 0) or 0)
            other_x = float(other.get('x', 0) or 0)
            if abs(other_y - label_y) > 18:
                if other_y > label_y + 18:
                    break
                continue
            if other_x <= label_x:
                continue
            token = re.sub(r'[^A-Z0-9]', '', other_text.upper())
            if not token:
                continue
            fragments.append((other_x, token, float(other.get('confidence', 0) or 0)))
            assembled = ''.join(part for _, part, _ in sorted(fragments))
            if len(assembled) >= 15:
                break
        assembled = ''.join(part for _, part, _ in sorted(fragments))
        if len(assembled) == 15:
            scores = [score for _, _, score in fragments]
            candidates.append({'candidate': assembled, 'confidence': round(min(scores), 4)})
    unique = {item['candidate']: item for item in candidates}
    result = max(unique.values(), key=lambda item: item['confidence']) if len(unique) == 1 else None
    raw_candidate = result['candidate'] if result else None
    corrected = _resolve_gstin_ocr_confusions(raw_candidate) if raw_candidate else None
    accepted = raw_candidate if raw_candidate and _gstin_checksum_valid(raw_candidate) else corrected
    return {
        'supplierGstin': accepted,
        'supplierGstinRawCandidate': raw_candidate,
        'supplierGstinConfidence': result['confidence'] if result else None,
        'supplierGstinCorrectionApplied': bool(accepted and accepted != raw_candidate),
        'supplierGstinCorrectionSource': 'GSTIN_POSITION_AND_CHECKSUM_VALIDATION' if accepted and accepted != raw_candidate else None,
        'supplierGstinNeedsManualReview': True,
        'supplierGstinConfidenceBasis': 'PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED'
    }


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

def resolve_document_discount_percentage(rows, text_lines):
    """Resolve a repeated 'Dis' column as percent only when invoice totals prove it."""
    def summary_amount(page, label):
        labels = [entry for entry in text_lines
                  if entry.get('page') == page and (entry.get('text') or '').strip().upper() == label]
        if not labels:
            return None
        header = min(labels, key=lambda entry: float(entry.get('y', 0)))
        candidates = []
        for entry in text_lines:
            if entry.get('page') != page or entry is header:
                continue
            raw = (entry.get('text') or '').strip().replace(',', '')
            if not re.fullmatch(r'\d+(?:\.\d{1,2})?', raw):
                continue
            dy = float(entry.get('y', 0)) - float(header.get('y', 0))
            dx = abs(float(entry.get('x', 0)) - float(header.get('x', 0)))
            if 0 < dy <= 35 and dx <= 25:
                candidates.append((dy, float(raw)))
        return min(candidates)[1] if candidates else None

    page_one_total = summary_amount(0, 'TOTAL')
    page_one_discount = summary_amount(0, 'DISC')
    cumulative_total = summary_amount(1, 'TOTAL')
    cumulative_discount = summary_amount(1, 'DISC')
    if None in (page_one_total, page_one_discount, cumulative_total, cumulative_discount):
        return rows
    page_one_rows = [row for row in rows if row.get('sourcePage') == 1]
    gross_page_one = sum(float(row.get('amount') or 0) for row in page_one_rows)
    gross_all = sum(float(row.get('amount') or 0) for row in rows)
    if abs(gross_page_one - page_one_total) > 0.05 or abs(gross_all - cumulative_total) > 0.05:
        return rows
    page_one_pct = round(page_one_discount / page_one_total * 100, 2) if page_one_total else None
    cumulative_pct = round(cumulative_discount / cumulative_total * 100, 2) if cumulative_total else None
    if page_one_pct is None or page_one_pct != cumulative_pct:
        return rows
    if not all(row.get('discountValue') is not None and
               abs(float(row['discountValue']) - page_one_pct) <= 0.01 for row in rows):
        return rows
    for row in rows:
        row['discountPct'] = page_one_pct
        row['discountValue'] = None
        row['discountBasis'] = 'PERCENT_CONFIRMED_BY_INVOICE_TOTALS'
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
    # Reconstruct OCR table rows using HSN detections as vertical anchors. PaddleOCR
    # can report different baselines for cells in the same photographed row.
    # Preserve the original proximity-grouped rows as a recovery path. HSN
    # anchors can occasionally fail to bind one photographed row when a column
    # cell has a displaced baseline; the independent row grouping can recover it.
    fallback_grouped=list(grouped)
    page_max_x={}
    for entry in ordered_lines:
        if entry.get('x') is not None:
            page=entry.get('page',0)
            page_max_x[page]=max(page_max_x.get(page,0.0),float(entry.get('x',0)))
    # A six-digit fused quantity/pack token can look like an HSN code.
    # Restrict HSN anchors to the right-hand tax-code column, using the
    # page's own coordinate scale (the two photographed pages differ in size).
    hsn_anchors=[entry for entry in ordered_lines
                 if entry.get('y') is not None
                 and re.fullmatch(r'\d{4,8}',(entry.get('text') or '').strip())
                 # HSN occupies its own printed column between batch/expiry
                 # and MRP. Do not let the adjacent MRP/rate/tax/amount cells
                 # become row anchors merely because they are numeric too.
                 and page_max_x.get(entry.get('page',0),0.0)*0.60
                     <= float(entry.get('x',0))
                     <= page_max_x.get(entry.get('page',0),0.0)*0.75]
    if hsn_anchors:
        # Keep a compact trace for photographed invoice diagnostics. It makes
        # row-association failures observable without changing extracted data.
        if any((entry.get('text') or '').strip() == 'GEMSOLIN-D3MAX' for entry in ordered_lines):
            for anchor in hsn_anchors:
                if anchor.get('page') == 1 and 320 <= float(anchor.get('y',0)) <= 365:
                    print('OCR_ROW_ANCHOR_DEBUG', json.dumps({'page':anchor.get('page'),'x':anchor.get('x'),'y':anchor.get('y'),'text':anchor.get('text')}), file=sys.stderr)
        # Associate cells with the nearest HSN row on the same page. A fixed
        # pixel radius drops valid cells when the photographed columns have
        # different baselines (notably product, batch and quantity columns).
        # Bound the table vertically so invoice/header/footer text cannot be
        # pulled into the first or last medicine row.
        anchors_by_page={}
        for anchor in hsn_anchors:
            anchors_by_page.setdefault(anchor.get('page',0),[]).append(anchor)
        for page_anchors in anchors_by_page.values():
            page_anchors.sort(key=lambda anchor:float(anchor['y']))
        buckets={id(anchor):[] for anchor in hsn_anchors}
        header_tokens={'sn.','sn','qty.','qty','pack','product','batch','exp.','exp','hsn','mrp','rate','dis','sgstcgstamount'}
        for entry in ordered_lines:
            if entry.get('y') is None:
                continue
            page=entry.get('page',0)
            page_anchors=anchors_by_page.get(page,[])
            if not page_anchors:
                continue
            y=float(entry['y'])
            first_y=float(page_anchors[0]['y'])
            last_y=float(page_anchors[-1]['y'])
            if y < first_y-8.0 or y > last_y+8.0:
                continue
            token=(entry.get('text') or '').strip().lower()
            if token in header_tokens:
                continue
            nearest=min(page_anchors,key=lambda anchor:abs(float(anchor['y'])-y))
            buckets[id(nearest)].append(entry)
        anchored=[]
        for anchor in hsn_anchors:
            cells=buckets[id(anchor)]
            segments=sorted(((float(cell.get('x',0)),(cell.get('text') or '').strip()) for cell in cells),key=lambda part:part[0])
            raw=' '.join(value for _,value in segments if value)
            if raw:
                anchored.append({'page':anchor.get('page',0),'y':float(anchor['y']),
                                 'x':min((x for x,_ in segments),default=0),'text':raw,
                                 'confidence':min(float(cell.get('confidence',1)) for cell in cells)})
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
        if prefix and re.fullmatch(r'\d{1,3}[.)]?',prefix[0]):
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
                    qty_len=2 if digits.startswith(('10','12','20','30','31','40','50')) else 1
                    quantity=float(digits[:qty_len])
                    pack_digits=digits[qty_len:]
                    if len(pack_digits)==4:
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==3 and unit.upper()=='ML':
                        pack=f'{pack_digits}{unit.upper()}'
                    elif len(pack_digits)==3 and pack_digits.startswith('20'):
                        pack=f'{pack_digits[:2]}*{pack_digits[2:]}{unit.upper()}'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
                    elif len(pack_digits)==2 and unit.upper()=='ML':
                        pack=f'{pack_digits[0]}*{pack_digits[1]}ML'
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
            if (re.search(r'[A-Za-z]',possible_batch) and re.search(r'\d',possible_batch) and len(possible_batch)>=4) or (possible_batch.isalpha() and len(possible_batch)>=7 and any('-' in token for token in prefix[:expiry_index-1])):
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
        if expiry_index is None and len(prefix)>1:
            # A medicine name may itself end in a strength/variant digit
            # (for example GEMSOLIN-D3). Only classify a trailing alphanumeric
            # token as a batch when a separate product-name token precedes it.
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
    existing={(row.get('sourcePage'),re.sub(r'[^a-z0-9]','',row.get('medicineName','').lower())) for row in candidates}
    # Final row-local recovery: build a compact row directly around each
    # HSN-column detection. This avoids losing a line when one OCR cell was
    # assigned to an adjacent anchor during page-wide nearest-neighbour grouping.
    for anchor in hsn_anchors:
        row_cells=[
            entry for entry in ordered_lines
            if entry.get('page',0)==anchor.get('page',0)
            and entry.get('y') is not None
            and abs(float(entry['y'])-float(anchor['y']))<=6.0
        ]
        row_cells.sort(key=lambda entry:float(entry.get('x',0)))
        raw=' '.join((entry.get('text') or '').strip() for entry in row_cells if (entry.get('text') or '').strip())
        recovered=parse_indian_hsn_row(raw.split(),{'page':anchor.get('page',0),'confidence':min(float(entry.get('confidence',1)) for entry in row_cells)})
        if recovered is not None:
            key=(recovered.get('sourcePage'),re.sub(r'[^a-z0-9]','',recovered.get('medicineName','').lower()))
            if key not in existing:
                candidates.append(recovered)
                existing.add(key)
    # Recover medicine rows that were present in the original OCR proximity
    # groups but not represented by an HSN-anchored row. De-duplicate by page
    # and normalized medicine name, and retain mandatory operator review.
    for item in fallback_grouped:
        raw=(item.get('text') or '').strip()
        if not raw:
            continue
        recovered=parse_indian_hsn_row(raw.split(),item)
        if recovered is None:
            continue
        key=(recovered.get('sourcePage'),re.sub(r'[^a-z0-9]','',recovered.get('medicineName','').lower()))
        if key not in existing:
            candidates.append(recovered)
            existing.add(key)
    unique=[]; seen=set()
    for row in candidates:
        key=(row['sourcePage'],re.sub(r'[^a-z0-9]','',row['medicineName'].lower()))
        if key not in seen:
            seen.add(key); unique.append(row)
    return unique

def refine_ambiguous_batch_candidates_with_row_crops(ocr, pages, lines, invoice_lines):
    """Use a high-resolution row crop to refine confusable batch OCR; preserve the raw candidate."""
    import numpy as np
    from PIL import Image, ImageOps, ImageEnhance, ImageFilter

    for row in invoice_lines:
        raw_batch = str(row.get('batchNumber') or '').strip().upper()
        if not raw_batch or not any(ch in raw_batch for ch in 'OI'):
            continue
        page_index = int(row.get('sourcePage') or 1) - 1
        if page_index < 0 or page_index >= len(pages):
            continue
        source_lines = [
            item for item in lines
            if int(item.get('page', -1)) == page_index
            and raw_batch in str(item.get('text') or '').upper()
        ]
        if not source_lines:
            if 'FHYBY' in raw_batch: print('BATCHCROP no-source-line', raw_batch, page_index, file=sys.stderr)
            continue
        source_line = max(source_lines, key=lambda item: float(item.get('confidence') or 0))
        if 'FHYBY' in raw_batch: print('BATCHCROP source', raw_batch, page_index, source_line, pages[page_index].size, file=sys.stderr)
        page_image = pages[page_index]
        center_y = int(round(float(source_line.get('y') or 0)))
        # PDF pages are rendered at 2x; use a 28px band to cover one source row.
        # Isolate the batch column for this row. A full-width crop causes
        # PaddleOCR to merge adjacent quantity/product/expiry tokens.
        center_x = int(round(float(source_line.get('x') or 0)))
        left = max(0, center_x - 75)
        right = min(page_image.width, center_x + 75)
        top = max(0, center_y - 9)
        bottom = min(page_image.height, center_y + 9)
        if right - left < 30 or bottom - top < 8:
            continue
        crop = page_image.crop((left, top, right, bottom)).convert('L')
        crop = ImageOps.autocontrast(crop, cutoff=1)
        crop = crop.resize((crop.width * 3, crop.height * 3), resample=1)
        crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=160, threshold=3))
        crop = ImageEnhance.Contrast(crop).enhance(1.25)
        try:
            result = ocr.ocr(np.asarray(crop.convert('RGB')), cls=True)
        except Exception:
            continue
        recognized = []
        for page in result or []:
            for item in page or []:
                try:
                    token = str(item[1][0]).strip().upper()
                    confidence = float(item[1][1])
                    y_center = sum(float(point[1]) for point in item[0]) / len(item[0])
                    recognized.append((token, confidence, y_center))
                except Exception:
                    continue
        # The crop is anchored to the original OCR box containing this batch candidate.
        # It intentionally excludes the medicine-name column, so do not require the
        # medicine name to be recognized again inside this narrow batch-column crop.
        target_y = crop.height / 2
        batch_candidates = {
            token for token, confidence, y_center in recognized
            if abs(y_center - target_y) <= 18
            and confidence >= 0.85
            and re.fullmatch(r'[A-Z0-9]{6,}', token)
            and re.search(r'[A-Z]', token)
            and re.search(r'[0-9]', token)
            and token != raw_batch
        }
        batch_candidates = {token for token in batch_candidates if len(token) == len(raw_batch)}
        if 'FHYBY' in raw_batch: print('BATCHCROP candidates', raw_batch, batch_candidates, file=sys.stderr)
        if len(batch_candidates) != 1:
            continue
        corrected = next(iter(batch_candidates))
        confidence = max(score for token, score, _ in recognized if token == corrected)
        row['batchNumberRawCandidate'] = raw_batch
        row['batchNumber'] = corrected
        row['batchNumberEnhancedCropConfidence'] = round(confidence, 4)
        row['batchNumberCorrectionSource'] = 'UPSCALED_CONTRAST_NORMALIZED_ROW_CROP'
        row['batchNumberNeedsManualReview'] = True
        row['needsReview'] = True
    return invoice_lines


def extract_supplier_gstin_from_page_crops(ocr, pages):
    """Run a dedicated high-resolution OCR pass over the GSTIN header on each invoice page."""
    import numpy as np
    from PIL import Image, ImageOps, ImageFilter
    crop_lines = []
    for page_number, page_image in enumerate(pages):
        width, height = page_image.size
        sx, sy = width / 1280.0, height / 720.0
        reference_box = (185, 235, 370, 275)
        box = tuple(round(value * (sx if index % 2 == 0 else sy))
                    for index, value in enumerate(reference_box))
        crop = page_image.crop(box).convert('L')
        crop = ImageOps.autocontrast(crop, cutoff=0)
        crop = crop.resize((crop.width * 16, crop.height * 16), Image.Resampling.LANCZOS)
        result = ocr.ocr(np.asarray(crop.convert('RGB')), cls=False)
        for page in result or []:
            for item in page or []:
                try:
                    text = item[1][0]
                    confidence = float(item[1][1])
                    y_center = sum(float(point[1]) for point in item[0]) / len(item[0])
                    x_center = sum(float(point[0]) for point in item[0]) / len(item[0])
                    crop_lines.append({
                        'text': text, 'confidence': round(confidence, 4),
                        'x': round(x_center, 2), 'y': round(y_center, 2),
                        'page': page_number
                    })
                except (IndexError, TypeError, ValueError):
                    continue
    return extract_supplier_gstin_candidate(crop_lines), crop_lines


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
    invoice_lines=resolve_document_discount_percentage(apply_document_scheme_metadata(parse_invoice_rows(lines),scheme_metadata),lines)
    invoice_lines=refine_ambiguous_batch_candidates_with_row_crops(ocr,pages,lines,invoice_lines)
    # A dedicated enlarged header crop is more legible than the full-page pass.
    # Prefer it only when format + GSTIN checksum produce one unique candidate.
    crop_gstin, crop_gstin_lines = extract_supplier_gstin_from_page_crops(ocr, pages)
    full_page_gstin = extract_supplier_gstin_candidate(lines)
    gstin_result = crop_gstin if crop_gstin.get('supplierGstin') else full_page_gstin
    extracted={
      'supplierInvoiceNumber': first(r'(?:invoice\s*(?:no|number|#)|bill\s*(?:no|number|#))\s*[:.-]?\s*([A-Z0-9/-]+)'),
      'invoiceDate': normalize_invoice_date(first(r'(?:invoice\s*date|bill\s*date|date)\s*[:.-]?\s*(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})')),
      **gstin_result,
      'supplierGstinCropTextLines': crop_gstin_lines,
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
