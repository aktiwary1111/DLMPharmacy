# DLM Pharmacy — Installer Configuration UI and Access-Mode Selection

**Status:** Product requirement for the DLM Pharmacy installer. This document records the required user-facing choice; it does not claim that a graphical installer wizard has been implemented.

## Required single-choice selector

During installation, the Configuration UI **must show a single-choice selector** with this exact heading and these three options:

### Choose how DLM Pharmacy should operate

- **OFFLINE / Local**

  Local computer and LAN access. No Cloudflare required.

- **ONLINE / Remote**

  Remote HTTPS access through the configured tunnel.

- **BOTH (Recommended)**

  Local access starts first; remote access is attempted separately.

The user must be able to select exactly one option. Use radio buttons or an equivalent single-choice control; do not use independent checkboxes or allow multiple modes to be selected.

## Required behavior for each selection

### OFFLINE / Local
- Start the application for local-computer and LAN access.
- Do not start or require Cloudflare Tunnel.
- Local pharmacy functions must not depend on internet connectivity, subject to the configured local services being available.

### ONLINE / Remote
- Keep Computer A as the host for the same application backend, PostgreSQL database and document storage.
- Enable the configured remote HTTPS/tunnel path.
- Explain in the UI that remote access depends on internet connectivity and a healthy tunnel/hostname.
- Do not create a second application instance or database.

### BOTH (Recommended)
- Start local-computer and LAN access first.
- Attempt remote HTTPS/tunnel access separately.
- If the tunnel cannot start or later becomes unavailable, keep the local application running and usable.
- Report remote-access failure separately; never present it as a local application failure.

## Review and persistence
- Show the selected mode in the Step 4 review summary.
- Require the administrator to confirm before saving.
- Persist the selection and ensure the Windows startup/service scripts honor it on subsequent starts.
- Allow an administrator to change the mode later through the supported configuration/maintenance UI without reinstalling the application.
- The UI must not imply that choosing ONLINE or BOTH authorizes database creation, migration, reset, seeding or any other database/schema change.

## Acceptance criteria
1. The installer visibly presents the exact heading **Choose how DLM Pharmacy should operate**.
2. It presents exactly the three choices and descriptions above.
3. Only one choice can be selected at a time.
4. BOTH is visibly marked **Recommended**.
5. The selected value appears in the review step and is persisted only after confirmation.
6. OFFLINE never requires or starts Cloudflare.
7. BOTH preserves local availability when remote tunnel startup fails.
8. ONLINE clearly communicates its internet/tunnel dependency.
9. Automated tests cover all three selections and the BOTH tunnel-failure fallback.
