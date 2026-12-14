import json
from pathlib import Path
base=Path(__file__).parent
rows=json.loads((base/'functional-report.json').read_text())
assert len(rows)==7, f'expected 7 viewport runs, got {len(rows)}'
for r in rows:
    i=r['individual']; b=r['business']; label=r['label']
    assert not i['horizontalOverflow'], f'{label}: horizontal overflow'
    if not label.startswith('mobile-'):
        assert not i['verticalOverflow'], f'{label}: vertical overflow'
    assert not r['pageErrors'], f'{label}: browser errors {r["pageErrors"]}'
    assert r['dobAutoAgeActual']=='25', f'{label}: DOB auto age {r["dobAutoAgeActual"]}'
    assert r['manualAgeAfterEdit']=='26', f'{label}: manual age override lost'
    assert i['countryList']=='pharmacyCountryOptions' and i['countryOptions']==7, f'{label}: country typeahead missing'
    assert i['fields']['country']['value']=='India', f'{label}: India default missing'
    assert i['fields']['state']['value']=='Bihar', f'{label}: Bihar default missing'
    assert i['fields']['customerId']['readOnly'], f'{label}: Customer ID not read-only'
    assert i['fields']['creditBalance']['readOnly'], f'{label}: Credit Balance not read-only'
    assert i['fields']['discountPct']['value']=='0' and i['fields']['discountPct']['required'], f'{label}: discount default/required incorrect'
    for n in ['businessName','gstin']:
        assert b[n]['visible'], f'{label}: {n} missing in Business mode'
    assert not b['pan']['visible'], f'{label}: PAN visible in Business mode'
    if i['viewport'][0] > 560:
        assert b['businessName']['y']==b['gstin']['y'], f'{label}: Business Name/GSTIN row misaligned'
    if i['viewport'][0] > 900:
        ys=[i['fields'][n]['y'] for n in ['dateOfBirth','age','bloodGroup','pan']]
        assert max(ys)-min(ys)<1, f'{label}: DOB/Age/Blood Group/PAN misaligned: {ys}'
        ys=[i['fields'][n]['y'] for n in ['city','state','postalCode','country']]
        assert max(ys)-min(ys)<1, f'{label}: address second row misaligned: {ys}'
sub=json.loads((base/'submit-payload-report.json').read_text())
assert sub[0]['payload']['customerType']=='Individual' and sub[0]['payload']['firstName']=='Asha'
assert sub[1]['payload']['customerType']=='Business' and sub[1]['payload']['businessName']=='Asha Medicals'
assert sub[1]['payload']['gstin']=='22ABCDE1234F1Z5' and sub[1]['payload']['pan'] is None
print('PASS: 7 viewport audits, field alignment, visibility, defaults, DOB/age, typeahead, overflow, and both submit payloads.')
