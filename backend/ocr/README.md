# Local invoice OCR (offline)

Invoice files are stored under `${user.home}/.dlm-pharmacy/invoices` by default. No invoice content is sent to a cloud OCR provider.

## Windows setup (recommended)

1. Install 64-bit Python 3.11 and ensure the Python Launcher (`py`) is available. PaddleOCR 2.x / PaddlePaddle 2.6 are not intended for Python 3.13.
2. Open PowerShell in the `backend` folder.
3. Run `powershell -ExecutionPolicy Bypass -File .\ocr\setup-ocr.ps1`.
4. Start Spring Boot from the same `backend` folder. The application automatically uses `backend\.venv-ocr\Scripts\python.exe`.

The setup script creates a project-local virtual environment and installs the pinned local OCR dependencies. No cloud account or internet connection is needed after installation and model files have been downloaded once. The first PaddleOCR run may download model weights; run setup/test while internet is available, then normal invoice processing is local.

For manual setup, use Python 3.11: `py -3.11 -m venv .venv-ocr`, then `.venv-ocr\Scripts\python.exe -m pip install -r ocr\requirements.txt`. If Python is installed elsewhere, set `dlm.pharmacy.ocr-python` to the full executable path in `application.yml`.

The local runner extracts invoice-header candidates (invoice number, date, GSTIN and total), OCR text lines, and conservative medicine-row candidates where the text resembles a tabular item row. A candidate includes its original OCR text and a deliberately capped confidence score. It may suggest batch, expiry, quantity, free quantity, rate, MRP, discount, GST and amount when the row layout permits.

**Human review is mandatory.** Supplier GSTIN may preselect an exact GSTIN match from Supplier Master. Medicine candidates are not silently posted: the operator must choose the Medicine Master match, add the candidate to the editable invoice lines, verify every value and complete missing batch/expiry information before goods receipt. OCR layouts vary, so blank or incorrect candidate values must be corrected manually. A draft may be saved without batch and expiry; these are required only when posting stock.

If PaddleOCR is unavailable or fails, the UI now displays the local process diagnostic rather than a generic setup message. The invoice is still stored locally and stock is not changed by upload or OCR; only explicit goods-receipt posting updates inventory.
