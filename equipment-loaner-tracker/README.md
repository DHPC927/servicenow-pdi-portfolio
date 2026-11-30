# Equipment Loaner Tracker

A custom **scoped application** for ServiceNow that manages a pool of loaner hardware — laptops, monitors, phones and accessories — from request through manager approval, issue, return, and overdue follow-up.

Built on a Personal Developer Instance to demonstrate end-to-end platform development: data modelling, server-side scripting (Glide APIs), a client-side GlideAjax check, role-based access control down to the row, a Flow Designer approval process, a nightly scheduled job with an outbound Slack integration, and an Automated Test Framework (ATF) regression suite.

> Scope: `x_1544827_loaner` · Platform: ServiceNow (Australia release, PDI) · Version 1.0.0

---

## The problem

IT keeps a shelf of loaner equipment. Without a system it's tracked in a spreadsheet: nobody knows what's available, who has what, or what's overdue; anyone can "book" a laptop that's already out; and returns don't get logged. The goal was a small but *complete* application that a service desk could actually run:

- **Self-service requests** through the Service Catalog, with availability enforced before a request is even submitted.
- **Manager approval** routed automatically to the requester's manager.
- **State integrity** — an item can't be loaned twice, and its status stays in sync with the loan automatically.
- **Row-level security** — employees see only their own loans; technicians and managers see everything.
- **Proactive housekeeping** — a nightly job flags overdue loans and data-hygiene problems and posts a summary to a Slack channel.

---

## Architecture

```mermaid
flowchart TD
    U[Employee] -->|Service Catalog: Request Equipment| CAT[Catalog Item + variable set]
    CAT -->|onChange GlideAjax availability check| SI[LoanerUtils Script Include]
    CAT -->|creates| LR[(loan_request)]
    LR -->|record created| FLOW[Flow: Loan Request Approval]
    FLOW -->|state = pending_approval| LR
    FLOW -->|Ask For Approval: Requested for → Manager| MGR[Manager]
    MGR -->|approve| FLOW
    MGR -->|reject| FLOW
    FLOW -->|approved → state = issued| LR
    FLOW -->|rejected → state = rejected| LR
    LR -->|before insert/update| BR1[BR: block loan of unavailable item]
    LR -->|after update on state| BR3[BR: sync equipment status]
    BR3 -->|issued → Loaned / returned → Available| EQ[(equipment_item)]
    JOB[Nightly scheduled job] -->|overdue scan + data hygiene| LR
    JOB -->|summary| SLACK[Slack #incident-alerts]
    ACL{{ACLs: role gates table, script gates row}} -.protects.- LR
```

See [docs/architecture.md](docs/architecture.md) for the component-by-component walkthrough and [docs/data-model.md](docs/data-model.md) for the schema.

---

## Data model

Two custom tables in the app scope.

**`equipment_item`** — the loanable assets (15 sample records)

| Field | Type | Notes |
|---|---|---|
| `name` | String | e.g. "MacBook Air 13 M4" |
| `model` | String | |
| `serial_number` | String | |
| `category` | Choice | laptop / monitor / phone / accessory |
| `status` | Choice | available / loaned / maintenance / retired |
| `assigned_to` | Reference → `sys_user` | who currently holds it |
| `notes` | String | |

**`loan_request`** — a request to borrow an item (auto-numbered `LNR000####`)

| Field | Type | Notes |
|---|---|---|
| `number` | Auto-number | prefix `LNR`, via `sys_number` |
| `requested_for` | Reference → `sys_user` | *mandatory* |
| `item` | Reference → `equipment_item` | reference-qualified to available items |
| `justification` | String | |
| `needed_from` / `due_back` | Date | |
| `state` | Choice | new → pending_approval → approved → issued → returned / rejected / overdue |
| `returned_on` | Date | stamped automatically on return |

---

## What's inside

### Roles & access control
Three application roles — `user`, `technician`, `manager` — plus 8 ACLs. The interesting one is a **scripted, row-level read ACL** on `loan_request`: the role gets you to the table, and a script decides each row —

> *"Roles gate the table, scripts gate the row."*

An employee reads only loans where they are the `requested_for`; technicians and managers read all. This is proven by an ATF impersonation test (below).

### Business Rules (`src/business-rules/`)
- **Block loan of unavailable item** — *before insert/update*. Aborts with `addErrorMessage()` if the chosen item isn't `available`. Because ServiceNow runs the same engine on API inserts, this fires for REST callers too (they get an HTTP 403 naming the rule).
- **Stamp returned_on** — *before update*. Records the return date when a loan moves to `returned`.
- **Sync equipment status on state change** — *after update*. Keeps `equipment_item.status` in lock-step with the loan: `issued` → Loaned (+ assign), `returned` → Available. The flow sets loan state; the rule reacts to it — a deliberate separation of concerns.

### Script Include + GlideAjax (`src/script-includes/`, `src/client-scripts/`)
**`LoanerUtils`** (client-callable) exposes `isAvailable()` and `getOverdueCount()` (a `GlideAggregate` count of issued-and-past-due loans). A **catalog client script** calls it via **GlideAjax** `onChange` of the equipment variable — a second line of defence over the reference qualifier that catches the race where an item's status changes after the form loads.

### Service Catalog (`docs/architecture.md`)
Catalog item **Request Equipment** with a reference variable (qualified to available items), a justification, and a "Loan Period" variable set (two dates). Demonstrates catalog item vs. record producer, variable sets, and catalog client scripts.

### Flow Designer (`src/flows/`)
**Loan Request Approval** (triggered on `loan_request` created):
1. Update record → `pending_approval`
2. **Ask For Approval** — approver dot-walked as *Trigger → Requested for → Manager*; rules: anyone approves → Approved, anyone rejects → Rejected
3. If approved → `issued`; else → `rejected`

The Business Rule then syncs the equipment. Verified end-to-end (approve path → item Loaned; reject path → item stays Available).

### Scheduled job + Slack integration (`src/scheduled-jobs/`)
**Nightly Loaner Scan** (daily) does three things:
1. **Overdue scan** — counts issued loans past their due date (reusing `LoanerUtils.getOverdueCount()` as the canonical definition) and flips them to `overdue`.
2. **Data-hygiene scan** — flags loans still out over 90 days, and equipment marked *retired but still assigned*.
3. **Slack summary** — posts a digest to an incoming webhook, but only when there's something to report, with `try/catch` + logging so a Slack outage never breaks the scan.

It isn't a one-off demo: the job has run on its own schedule night after night and logged `Slack notification HTTP 200` each time (see the log screenshot below).

The webhook URL lives in a **private system property**, never in code or in this repo. *In production I'd move it to a Connection & Credential alias so the secret sits in the credential store — knowing that upgrade path is the point.*

### Automated Test Framework (`src/atf/`, [docs/testing.md](docs/testing.md))
A **regression suite** ("Equipment Loaner Tracker — regression suite") of four tests, all passing, that doubles as an upgrade smoke pack:

| Test | Type | Asserts |
|---|---|---|
| Block double-loan of unavailable item | Server-side | The Business Rule aborts a loan for a non-available item |
| Users see only own loans, managers see all | Impersonation | Row-level read ACL (base user vs. manager) |
| Loan request requires "Requested for" | Client / UI | The form enforces the mandatory field |
| Catalog: order Request Equipment | Client / UI | The catalog item orders end-to-end with all four mandatory variables filled |

Plus a **break → red → fix → green** demonstration: with the Business Rule active the double-loan test is green; disable the rule and it goes **red** (the regression is caught); re-enable it and it's green again.

---

## Screenshots

**The approval flow** — trigger, the approval, and both branches. Published and active.

![Approval flow](images/flow-approval.png)

**The GlideAjax availability check firing.** Selecting the iPhone that's out for maintenance: the Script Include answers over GlideAjax, the client script raises the error and clears the field before the request can be submitted.

![GlideAjax availability check](images/glideajax-banner.png)

**ATF regression suite — green.** The whole suite in one run: 4 passed, 0 failed, 0 errors, 35 seconds — the server-side Business Rule block, the impersonation/row-level ACL test, and two client-side tests that drive a real browser (the mandatory-field check and an end-to-end catalog order).

![ATF suite passing](images/atf-green.png)

**Break → red → fix → green.** The same server-side test across three runs: green, then **red** after deliberately deactivating the Business Rule — with the assertion message naming exactly what regressed — then green again once it's re-enabled. This is the test earning its keep.

![ATF red then green](images/atf-red.png)

**The nightly scan, running unattended.** The scheduled job has been firing on its own schedule and posting to Slack (`HTTP 200`) night after night, flagging the retired-but-still-assigned dock every time.

![Nightly scan log](images/slack-alert.png)

**A loan request record** — auto-numbered, with the state the nightly scan moved to *Overdue*.

![Loan request form](images/loan-form.png)

---

## Install it yourself

The whole application ships as a native, re-importable **Update Set**:

- **[`export/equipment-loaner-tracker-v1.0.0-update-set.xml`](export/equipment-loaner-tracker-v1.0.0-update-set.xml)** — 119 records (2 tables, 17 dictionary entries, 3 Business Rules, the Script Include, the catalog item + variables + client script, the flow, 4 roles, 8 ACLs, the scheduled job, and the full ATF suite), plus the sample data.
- **[`export/app-data-snapshot.json`](export/app-data-snapshot.json)** — the same application as readable JSON, for browsing without an instance.

To import: **System Update Sets → Retrieved Update Sets → Import Update Set from XML**, then *Preview* and *Commit*. Full steps and the one manual post-import task are in [export/README.md](export/README.md).

The Slack webhook URL is **redacted** from the export — see the note in [export/README.md](export/README.md) for why that redaction is deliberate rather than automatic.

---

## What I'd do next
- **Notifications** on approve / reject / issue (email + a Slack DM to the requester).
- **A returns UI action** ("Mark returned") instead of editing state by hand.
- **Reporting** — a dashboard of utilisation, overdue rate, and mean loan duration (`GlideAggregate`).
- **Move the Slack secret to a Connection & Credential alias** and make the endpoint configurable per environment.
- **A real inbound integration** — a Scripted REST API so an asset system can create/return loans, with an Import Set + Transform Map for bulk vendor-catalog loads.

---

## Skills demonstrated
Scoped application design · custom tables, dictionary, choices, references, auto-numbering · Business Rules (types & order) · Script Includes & GlideAjax · `GlideRecord` / `GlideRecordSecure` / `GlideAggregate` · roles, groups & ACLs (incl. scripted row-level) · Flow Designer & the flow-vs-Business-Rule handoff · Service Catalog (items, variable sets, catalog client scripts) · scheduled jobs · outbound REST (Slack webhook) & secret handling · Automated Test Framework (server, client & impersonation tests; ATF as an upgrade smoke pack).
