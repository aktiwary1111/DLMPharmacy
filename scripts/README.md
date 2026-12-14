# Database startup scripts

- `START-PR416-CLEAN.ps1` — normal startup against an existing database and compatible schema. Prompts for `DB_PASSWORD`; never enables bootstrap or schema initialization.
- `INITIALIZE-EMPTY-PR416-DATABASE.ps1` — explicit one-time fresh install. Requires Maven, `psql`, an existing database/application role, and zero user tables. Refuses populated targets.
- `START-PR416-CLEAN.bat` — Windows wrapper for normal startup only.

Create the database and application role separately as a DBA; see `database/README.md`. Do not use the initializer for upgrades, repairs, or resets. Existing databases require separately reviewed migrations.
