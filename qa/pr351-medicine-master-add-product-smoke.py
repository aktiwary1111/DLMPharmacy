"""Compatibility entry point for the current PR374 Add Product and Medicine Master browser regressions."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parent
for name in ['pr374-add-product-persistence-browser.py','pr374-medicine-master-browser.py']:
    subprocess.run([sys.executable,str(root/name)],check=True)
print('PASS PR351 compatibility regression delegates to the current independent PR374 page-module browser tests.')
