from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "backend/src/main/resources/application.yml"
BOOT = ROOT / "backend/src/main/resources/application-bootstrap.yml"
MAIN = ROOT / "backend/src/main/java/com/dlmpharmacy/DlmPharmacyApplication.java"
BOOTSTRAP_CLASS = ROOT / "backend/src/main/java/com/dlmpharmacy/DatabaseBootstrap.java"
INIT = ROOT / "scripts/INITIALIZE-EMPTY-PR416-DATABASE.ps1"
START = ROOT / "scripts/START-PR416-CLEAN.ps1"
BACKEND_START = ROOT / "backend/Start-Backend.ps1"

checks = []
def check(name, condition):
    checks.append((name, bool(condition)))

app = APP.read_text(encoding="utf-8")
boot = BOOT.read_text(encoding="utf-8")
main = MAIN.read_text(encoding="utf-8")
init = INIT.read_text(encoding="utf-8")
start = START.read_text(encoding="utf-8")
backend_start = BACKEND_START.read_text(encoding="utf-8")

check("normal datasource password is mandatory environment injection", re.search(r"password:\s*\$\{DB_PASSWORD\}\s*$", app, re.M) is not None and re.search(r"password:\s*\$\{DB_PASSWORD:", app) is None)
check("normal datasource URL requires explicit DB_URL with no historical fallback", re.search(r"url:\\s*\\$\\{DB_URL\\}\\s*$", app, re.M) is not None and re.search(r"url:\\s*\\$\\{DB_URL:[^}]+\\}", app) is None)
check("normal datasource username requires explicit DB_USERNAME with no historical fallback", re.search(r"username:\\s*\\$\\{DB_USERNAME\\}\\s*$", app, re.M) is not None and re.search(r"username:\\s*\\$\\{DB_USERNAME:[^}]+\\}", app) is None)
check("Flyway is disabled by default unless explicitly enabled for an approved migration", re.search(r"flyway:\\s*\\n\\s+enabled:\\s+\\$\\{SPRING_FLYWAY_ENABLED:false\\}", app) is not None)
check("normal datasource contains no committed password fallback", re.search(r"password:\s*[^\n]*\$\{DB_PASSWORD:[^}]+\}", app) is None)
check("normal SQL initialization is disabled", re.search(r"sql:\s*\n\s+init:\s*\n\s+mode:\s*never", app) is not None and "schema-locations:" not in app)
check("Hibernate schema validation remains enabled", "ddl-auto: validate" in app)
check("bootstrap profile file contains only explicit schema initialization", "mode: always" in boot and "pr416-clean-branch-schema.sql" in boot and "separator: \"@@\"" in boot)
check("application has no automatic database initializer", "DatabaseBootstrap" not in main and not BOOTSTRAP_CLASS.exists())
check("normal launcher never selects bootstrap", "SPRING_PROFILES_ACTIVE = 'bootstrap'" not in start and "bootstrap" in start.lower() and "spring-boot:run" in start)
check("backend direct launcher requires DB_PASSWORD and blocks bootstrap profile", "DB_PASSWORD is required" in backend_start and "SPRING_PROFILES_ACTIVE" in backend_start)
check("fresh initializer requires psql and Maven", "Get-Command psql" in init and "Get-Command mvn" in init)
check("fresh initializer preflights zero user tables", "information_schema.tables" in init and "if ($tableCount -ne 0)" in init)
check("fresh initializer refuses existing database tables", "Initialization refused" in init and "never resets existing data" in init)
check("fresh initializer alone activates bootstrap profile", "$env:SPRING_PROFILES_ACTIVE = 'bootstrap'" in init)
check("fresh initializer contains no destructive SQL command", not any(x in init.lower() for x in ["drop database", "truncate ", "drop table"]))
check("database docs distinguish fresh install from normal startup", "zero user tables" in (ROOT / "database/README.md").read_text(encoding="utf-8") and "Normal application startup" in (ROOT / "database/README.md").read_text(encoding="utf-8"))

for name, ok in checks:
    print(f"{'PASS' if ok else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
