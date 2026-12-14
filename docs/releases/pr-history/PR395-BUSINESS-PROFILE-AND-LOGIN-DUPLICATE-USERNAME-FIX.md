# PR395 — Business Profile workflow clarification and duplicate-username login fix

## Business Profile behaviour
- Business Profile opens as a read-only landing page; the edit action opens a separate form.
- The landing page does not show Cancel, Reset, or Save controls.
- The edit form uses the Register Doctor Address Information layout: one full-width Address field followed by City, State, PIN Code, and Country.
- Cancel returns to the read-only landing page; Reset restores the values loaded into the form.
- Successful save returns to the landing page and displays `Business Profile saved successfully.`; a failed save remains on the form and displays the API error.

## Login failure
The login flow used `queryForObject` for `LOWER(username)=LOWER(?)`, although the database only enforces username uniqueness within a hospital. When the same username exists in two hospitals, the query returns two rows and Spring raises `Incorrect result size: expected 1, actual 2`.

Authentication and all username-to-user-id resolution paths now use the same stable account ordering (`created_at`, then `id`) and `LIMIT 1`. The UserDetailsService uses that same ordering so the account selected for password authentication and the account resolved after authentication are consistent.

## Verification performed
- `qa/pr395-auth-duplicate-username-regression.py` — passed; checks deterministic lookups in authentication, operation context, and user-id consumers.
- Business Profile contract assertions — passed for read-only landing, separate edit form, Doctor-style address fields, and success notification.
- `node --check` — passed for frontend and backend static Business Profile JavaScript.
- Frontend/backend Business Profile JS and CSS copies — byte-identical.

## Verification limitation
No live PostgreSQL-backed login or Business Profile save was executed in this environment. The deterministic lookup regression is a source-level contract check, not a database integration test. Existing duplicate usernames across hospitals remain a tenant-identity design limitation: this patch consistently selects the earliest-created matching account rather than providing a hospital selector at login.
