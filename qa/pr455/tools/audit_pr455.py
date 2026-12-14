from pathlib import Path
import zipfile,hashlib,difflib,json,subprocess
base='/mnt/data/DLM-Pharmacy-PR454-Opening-Blocked-Stock-Form-Visual-Parity.zip'
work=Path('/mnt/data/pr455_work'); root=work/'source'
z=zipfile.ZipFile(base)
changed=[]; counts={}
for n in z.namelist():
 p=work/n
 if p.is_file():
  before=z.read(n); after=p.read_bytes()
  if hashlib.sha256(before).digest()!=hashlib.sha256(after).digest():
   changed.append(n)
   if n.endswith(('.js','.css')):
    a=before.decode('utf-8').splitlines(); b=after.decode('utf-8').splitlines()
    d=list(difflib.ndiff(a,b)); adds=sum(x.startswith('+ ') for x in d); dels=sum(x.startswith('- ') for x in d)
    counts[n]={'added':adds,'deleted':dels}
print('CHANGED',json.dumps(changed,indent=2))
print('COUNTS',json.dumps(counts,indent=2))
# Required parity checks
pairs=[('frontend/Employees/Employees.js','backend/src/main/resources/static/Employees/Employees.js'),('frontend/Employees/Employees.css','backend/src/main/resources/static/Employees/Employees.css'),('frontend/AddProduct.css','backend/src/main/resources/static/AddProduct.css')]
for a,b in pairs: print('PARITY',a,root.joinpath(a).read_bytes()==root.joinpath(b).read_bytes())
# AddProduct JS must remain identical to PR454 baseline and frontend/backend copies
for p in ['source/frontend/AddProduct.js','source/backend/src/main/resources/static/AddProduct.js']:
 print('ADDPRODUCT_JS_UNCHANGED',p,hashlib.sha256(z.read(p)).hexdigest()==hashlib.sha256((work/p).read_bytes()).hexdigest())
print('NODE_EMP',subprocess.run(['node','--check',str(root/'frontend/Employees/Employees.js')],capture_output=True,text=True).returncode)
print('NODE_PRODUCT',subprocess.run(['node','--check',str(root/'frontend/AddProduct.js')],capture_output=True,text=True).returncode)
print('ZIP_SOURCE_COUNT',len(z.namelist()))
