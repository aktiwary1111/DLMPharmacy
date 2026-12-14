# DLMClinicFlow V2 — Bulk API Test

The bulk test is an external smoke/integration test against the already-running Spring Boot server at `http://127.0.0.1:8081`.

## Run

Keep the backend running, open a second Command Prompt, then:

```cmd
cd scripts
run-bulk-api-test.bat
```

Or directly from PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-all-25.ps1
```

The script logs in as the seeded `admin` user, keeps the authenticated session cookie, executes the 25 API areas in dependency order, creates only clearly prefixed `Bulk Test` records where required, and writes `bulk-test-results.json`.

A non-zero exit code means at least one test failed.
