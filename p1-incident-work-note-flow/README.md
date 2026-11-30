# Flow Designer — flag a new Priority 1 incident with a work note

A small flow that watches for new Priority 1 incidents and stamps each one with
a work note the moment it is created. Built 2026-11-02 on dev410303, every click
mine; activated and tested once with a real incident.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Flow | **Flag new P1 incident** — Global, Run as System user, Published |
| Trigger | Record **Created** on `incident`, condition *Priority is 1 - Critical* |
| Action | **Update Record** on the trigger record: Work notes = `[P1 flow] Flagged as Priority 1 on creation` |
| Update set | **P1 Incident Work Note Flow v1.0.0** — Complete, exported: [`export/p1-incident-work-note-flow-v1.0.0-update-set.xml`](export/p1-incident-work-note-flow-v1.0.0-update-set.xml) (1 record, type Flow, 42 KB) |

Definition: [`src/flow-definition.md`](src/flow-definition.md)

## Build

| Step | Proof |
|---|---|
| Trigger: Incident Created where (Priority is 1 - Critical) | [01](proof/01-trigger-incident-created-priority-1.jpg) |
| Action: Update Record, Record = *Trigger → Incident Record*, Work notes set | [02](proof/02-update-record-action-work-notes.jpg) |
| Activated — badge Active, status Published | [03](proof/03-flow-active-published.jpg) |

## Test

Created **INC0010023** by hand: Caller Abel Tuter, Short description *P1 flow
test*, Impact 1 - High, Urgency 1 - High. The form still showed Priority 4 - Low
while typing — the priority on this instance is set by a `before` business rule,
which only runs on save — and the saved record came back **1 - Critical**.

| What I checked | Result | Proof |
|---|---|---|
| Activities stream on INC0010023 | 08:40:32 System Administrator: field changes, Priority 1 - Critical. **08:40:35 System: work note `[P1 flow] Flagged as Priority 1 on creation`** | [04](proof/04-activities-work-note-by-system.jpg) |
| `incident` record (REST read) | priority 1 - Critical, `sys_updated_by` = system | — |
| `sys_journal_field` (where work notes live) | one row, that text, created by **system**, 3 s after the insert | — |
| `sys_flow_context` (one row per flow run) | one run, source INC0010023, state **Complete** | [05](proof/05-flow-executions-complete.jpg) |

The author on the work note is *System*, not me — that is the tell that the flow
wrote it, since it runs as System user.

## Things worth knowing

- **The trigger evaluates after the insert**, so it saw the priority the business rule had already set. A condition on a field that a `before` rule derives is safe; the flow is downstream of the save.
- **Flows run asynchronously.** The work note landed three seconds after the record. Anything that asserts right after the insert will read stale data.
- **Pick the trigger's pill, not the action's.** The Data panel shows an *Incident Record* under the trigger and another under *1 - Update Record*. Only the trigger's one is the incident that fired the flow; the action's own pill is its output and is empty until it runs.
- **Where to see runs:** the clock icon on the flow's right edge (Executions), or the `sys_flow_context` table.
- **One update-set record.** The whole flow — trigger, action, inputs — is captured as a single `sys_hub_flow` snapshot of type *Flow* in the set.
