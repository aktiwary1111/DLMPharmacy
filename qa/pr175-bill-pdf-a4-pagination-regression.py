#!/usr/bin/env python3
"""Compatibility entry point: PR-182 supersedes the hand-authored canvas layout."""
from pathlib import Path
import subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
for script in ['qa/pr179-bill-view-pdf-delivery-regression.py','qa/pr179-canonical-pdf-browser-runtime.py']:
    result=subprocess.run([sys.executable,str(ROOT/script)],text=True)
    if result.returncode: sys.exit(result.returncode)
print('PASS: PR-182 HTML-to-PDF parity regression suite')
