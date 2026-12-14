# PR443 — Opening Stock outer-boundary alignment

## Approved scope

Apply the approved Opening Stock layout correction only. The page heading box, three summary cards, register toolbar, table and pagination now share one consistent outer inset. Desktop uses a 28px inset; the existing responsive breakpoint uses a 12px inset on narrow screens. The table remains full-width within the register content area; individual table columns were not stretched or resized.

## Files changed

| File | Change | Added | Deleted |
|---|---|---:|---:|
| `frontend/OpeningStock/OpeningStock.css` | Directly edited the original heading, KPI and register-panel inset declarations; added matching narrow-screen inset declarations to the existing responsive rule. | 4 | 4 |
| `backend/src/main/resources/static/OpeningStock/OpeningStock.css` | Mirrored the exact frontend CSS. | 4 | 4 |
| `frontend/index.html` | Bumped the Opening Stock stylesheet cache token to PR443. | 1 | 1 |
| `backend/src/main/resources/static/index.html` | Bumped the Opening Stock stylesheet cache token to PR443. | 1 | 1 |
| `backend/src/main/resources/static/frontend/index.html` | Bumped the Opening Stock stylesheet cache token to PR443. | 1 | 1 |
| **Total source changes** | **5 existing files modified; no production JS or database changes.** | **11** | **11** |

Line counts are calculated against the PR442 source archive. The release note itself is new documentation and is not included in the source-change total.

## Code changes

Desktop page heading boundary:

```css
width: calc(100% - 56px);
margin: 0 28px;
```

Desktop summary cards boundary:

```css
width: calc(100% - 56px);
margin: 0 28px;
```

Register panel / table content boundary:

```css
padding: 0 28px;
```

Responsive inset in the existing `max-width: 760px` rule:

```css
.page-head { width: calc(100% - 24px); margin: 0 12px; }
.io-kpis { width: calc(100% - 24px); margin: 0 12px; }
.os-register-panel { padding: 0 12px; }
```

The production stylesheet was edited in place. No appended override block and no `!important` declarations were introduced.

## Unused code / files audit

The Opening Stock frontend folder contains only `OpeningStock.js` and `OpeningStock.css`; both are referenced by the application shell. Their backend static-resource counterparts are present and the CSS copies are byte-identical. No orphaned Opening Stock file was found to delete. The JavaScript was not changed because this PR is strictly a layout correction and deleting unrelated workflow code would be unsafe without evidence that it is dead code.

## Validation

| Validation | Result |
|---|---|
| CSS parser (`tinycss2`) | Passed — 0 parse errors |
| `!important` scan in Opening Stock CSS | Passed — 0 occurrences |
| Frontend/backend Opening Stock CSS parity | Passed — byte-identical |
| `node --check` on frontend OpeningStock.js | Passed |
| `node --check` on backend static OpeningStock.js | Passed |
| PR443 stylesheet cache token in all three shipped HTML shells | Passed |
| Opening Stock file/reference audit | Passed — both page assets referenced; no extra page file found |

No application server, database, or end-to-end workflow changes were part of this CSS-only PR. The approved browser preview was reviewed before this PR was prepared; a new browser session was not used as an additional gate during packaging.

## Scope boundaries

- No Opening Stock business logic, API, database schema, batch, stock-ledger or posting behaviour changed.
- No table column widths were individually enlarged.
- No shared/global stylesheet was changed.
- No other page was modified.
