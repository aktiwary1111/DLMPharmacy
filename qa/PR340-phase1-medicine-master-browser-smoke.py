"""Compatibility entry point: Medicine Master was split in PR351.
Run the current isolated landing/Add Product browser smoke instead of the retired PR340 combined module test.
"""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name('pr351-medicine-master-add-product-smoke.py')), run_name='__main__')
