$ErrorActionPreference = 'Stop'
Write-Host 'DLM Pharmacy - local PaddleOCR setup' -ForegroundColor Cyan
$backend = (Get-Location).Path
if (-not (Test-Path (Join-Path $backend 'pom.xml'))) { throw 'Run this script from the backend folder (the folder containing pom.xml).' }
$py = Get-Command py -ErrorAction SilentlyContinue
if (-not $py) { throw 'Python Launcher (py) was not found. Install 64-bit Python 3.11, including the Python Launcher, then retry.' }
& py -3.11 --version
if ($LASTEXITCODE -ne 0) { throw 'Python 3.11 is required. Python 3.13 is not supported by the bundled PaddleOCR 2.x dependencies.' }
$venv = Join-Path $backend '.venv-ocr'
if (-not (Test-Path (Join-Path $venv 'Scripts\python.exe'))) { & py -3.11 -m venv $venv }
$python = Join-Path $venv 'Scripts\python.exe'
& $python -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'Could not upgrade pip.' }
& $python -m pip install -r (Join-Path $backend 'ocr\requirements.txt')
if ($LASTEXITCODE -ne 0) { throw 'PaddleOCR installation failed. Review the pip error above.' }
& $python -c "from paddleocr import PaddleOCR; import pypdfium2; from PIL import Image; print('DLM Pharmacy OCR dependencies are ready.')"
if ($LASTEXITCODE -ne 0) { throw 'OCR dependency verification failed.' }
Write-Host 'OCR setup completed. Restart DLM Pharmacy and upload an invoice.' -ForegroundColor Green
