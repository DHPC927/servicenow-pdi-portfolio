# HL Operations Hub

A scoped ServiceNow application for running a hockey league's operations — facility maintenance and new-employee onboarding — **built entirely by hand in the instance UI** as a learning project. Every table, flow, catalog item and script was clicked/typed by the developer; each step was verified afterwards via the REST API. (The companion portfolio app, [Equipment Loaner Tracker](../equipment-loaner-tracker/), is the polished piece; this app exists to be able to *defend* every platform concept in a technical discussion.)

- **Scope:** `x_1544827_hl_ops` · **Instance:** PDI dev402993 · **Version:** 1.0.1
- **Built:** 2026-07-30 → 2026-08-07, four pillars, each verified end-to-end before moving on

## The four pillars

| # | What | Proof it works |
|---|---|---|
| 1 | **Data model** — 4 tables: Facility and Onboarding Request (base), Maintenance Task and Onboarding Task (extend `task`), plus 5 assignment groups | Verified in `sys_dictionary`/`sys_db_object`; both child tables genuinely `super_class=task` |
| 2 | **Flow Designer fan-out** — flow *Onboarding Fan-Out* (Record Created on Onboarding Request → set state In Process → create 5 Onboarding Tasks, one per group, run as System user) | Live test: one request produced exactly 5 correctly-routed, back-linked tasks with the dot-walked new-hire name resolved in every description |
| 3 | **Service Catalog record producer** — *Onboard New Employee*, 3 variables all mapped to real columns, byte-exact select-box choices | Live catalog submission created a fully-populated request, fired the flow, 5 tasks fanned out, `sys_flow_context` → Complete |
| 4 | **Risk-aware Business Rule** — [`src/risk-aware-maintenance-defaults.js`](src/risk-aware-maintenance-defaults.js): before insert/update on Maintenance Task, derives priority (Critical/Moderate/Planning) and a scheduled-date interval (7/30/90 days) from the referenced facility's risk level; warns on out-of-range dates without overwriting them | Live tests: high-risk facility → 1-Critical with the empty date auto-filled exactly +7 days; low-risk → 5-Planning with the user's far-out date kept + warning banner; a hand-set priority reverts *pre-write* (record saves, zero audit rows — the invariant holds) |

## Data model

| Table | Kind | Own columns |
|---|---|---|
| Facility | base | `name` (display), `location`, `facilities` (choice: rink/gym/office/locker_room), `risk` (choice: low/medium/high) |
| Maintenance Task | extends `task` | `facility` (reference → Facility, mandatory), `scheduled_date` (date/time) |
| Onboarding Request | base | `new_hire_name` (display), `department` (choice ×4), `start_date`, `state` (new/in_process/completed) |
| Onboarding Task | extends `task` | `onboarding_request` (reference → Onboarding Request, mandatory) |

Design decisions worth asking about: the two work tables **extend Task** (is-a relationship — they inherit assignment_group/state/priority and plug into the platform's task machinery); Facility and Onboarding Request are **base tables** (a facility is not a task). The Business Rule reads risk by **dot-walking** the reference (`current.facility.risk`), which only works because the field holds a record pointer, not text. Priority on Maintenance Task is **derived, not hand-set** — the rule re-asserts it on every write, deliberately.

## Repo layout

```
README.md                                   ← you are here
src/risk-aware-maintenance-defaults.js      ← the Pillar-4 Business Rule, readable
export/hl-operations-hub-v1.0.1-update-set.xml  ← full app, re-importable (180 records)
export/hl-operations-hub-v1.0.0-update-set.xml  ← pre-Pillar-4 snapshot (177 records)
export/README.md                            ← what's in the XMLs + restore steps
```

Flow Designer internals can't be exported as readable text (a scoped flow's design records aren't reachable via the Table API — verified the hard way), so the flow lives only in the XML; the fan-out is described above and in the build log.

## Restore

System Update Sets → Retrieved Update Sets → **Import Update Set from XML** → upload the v1.0.1 XML → Preview → Commit. Recreate the 5 `HL *` assignment groups first (`sys_user_group` is platform-global data and doesn't travel in an app update set), then add sample Facility records — data records aren't in the XML either.

## Build log & lessons

The dated build log and troubleshooting notes stay in the private working repo — highlights: scoped-flow internals are unreadable via REST so flows must be verified functionally; a table's label and plural live in two records and trailing spaces are invisible; record-producer variables silently default their mapping target to `sys_created_on`; custom columns don't appear on a Task-extended form automatically, and a mandatory field missing from the form breaks the UI while every API test stays green; a `before`-rule revert leaves no audit trail.
