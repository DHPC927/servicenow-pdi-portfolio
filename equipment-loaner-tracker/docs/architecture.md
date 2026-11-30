# Architecture & design notes

A component-by-component walkthrough of the Equipment Loaner Tracker, with the *why* behind each decision.

## Scoped application
The app lives in its own scope (`x_1544827_loaner`) rather than global. Everything — tables, roles, Business Rules, Script Include, flow, ATF tests — is namespaced and travels together in an update set / app repo. Scoped apps also get sandboxed API access, which is why, for example, `GlideImpersonate` isn't available inside the scope (it's a cross-app operation) and the ATF *Impersonate step* is used instead.

## Request path
1. **Service Catalog → Request Equipment.** The equipment variable is **reference-qualified** to `status=available`, so the picker only offers available gear.
2. **Client-side GlideAjax.** A catalog client script fires `onChange` of the equipment variable and calls `LoanerUtils.isAvailable()` via GlideAjax. This is *defence in depth*, not redundancy: the reference qualifier filters the list at page-load, but the GlideAjax check catches the race where an item's status changes after the page loaded (or anything that bypasses the picker). If the item is no longer available it shows an error and clears the field.
3. Submitting creates a `loan_request`.

## Approval path (Flow Designer)
The flow triggers on `loan_request` **created**:
- **Action 1 — Update Record** → `state = pending_approval`.
- **Action 2 — Ask For Approval.** The approver is **dot-walked**: *Trigger record → Requested for → Manager*. Rules use "anyone approves → Approved" / "anyone rejects → Rejected".
- **If** the approval state is Approved → Update Record → `issued`; **Else** → `rejected`.

**Why a flow and not a Workflow?** Flow Designer is the current, declarative, versioned tool — no code, easier to hand to an admin, and it shows the run history per record. **Why does the flow only set state, and a Business Rule does the equipment sync?** Separation of concerns: the flow owns the *approval process*; the Business Rule owns *data integrity* (keeping the item's status correct). The item would need to sync no matter how the loan reached `issued` — flow, API, or a technician editing the record — so that logic belongs in a Business Rule, not the flow.

## Business Rules
| Rule | When | Order | Does |
|---|---|---|---|
| Block loan of unavailable item | before insert/update | 100 | `addErrorMessage()` + `current.setAbortAction(true)` if the item isn't available |
| Stamp returned_on | before update | 110 | sets `returned_on` when state becomes `returned` |
| Sync equipment status on state change | after update | 120 | `issued` → item Loaned + assigned; `returned` → item Available |

Because ServiceNow runs the same engine for API inserts, the block rule protects REST/Table-API callers too — they receive an HTTP 403 whose message names the rule.

## Access control
- Roles: `x_1544827_loaner.user`, `.technician`, `.manager` (the `<scope>.<name>` convention).
- 8 ACLs: read/write/create/delete across both tables, mapped to roles (equipment: read = user+, write/create = technician+, delete = manager; loan: create = user+, write = technician+, delete = manager).
- The **read ACL on `loan_request` is scripted**: the `user` role passes the table-level gate, then a script decides each row — `current.requested_for == gs.getUserID()` OR the caller has technician/manager. *Roles gate the table, scripts gate the row.*

## Housekeeping (scheduled job)
See [`../src/scheduled-jobs/nightly_loaner_scan.js`](../src/scheduled-jobs/nightly_loaner_scan.js). Runs daily; marks overdue loans, flags data-hygiene issues, and posts a Slack summary via an incoming webhook stored in a **private system property** (never in code). Fails safe: if Slack is unreachable the scan still completes and logs the error.

## Testing
See [testing.md](testing.md).
