#!/usr/bin/env python3
"""Compatibility entry point: PR-179 supersedes PR-178's image-based View expectation."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
script=root/'qa/pr179-bill-view-pdf-delivery-regression.py'
result=subprocess.run([sys.executable,str(script)],text=True)
sys.exit(result.returncode)
