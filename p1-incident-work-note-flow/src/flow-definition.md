# Flow: Flag new P1 incident

Built in Flow Designer (this release calls the shell **Workflow Studio**) on
dev410303, 2026-11-02. One update-set record of type **Flow**.

| Property | Value |
|---|---|
| Name | Flag new P1 incident |
| Application | Global |
| Run as | System user |
| Status | Published / Active |
| sys_id | aceb827147149350ccb876a4416d438f |

## Trigger

| | |
|---|---|
| Type | Record → **Created** |
| Table | Incident [incident] |
| Condition | Priority **is** 1 - Critical |

Reads on the canvas as: *Incident Created where (Priority is 1 - Critical)*.

## Action 1 — Update Record

| Input | Value |
|---|---|
| Record | data pill **Trigger - Record Created → Incident Record** |
| Table | Incident [incident] (filled from the pill) |
| Fields | Work notes = `[P1 flow] Flagged as Priority 1 on creation` |

No error handler, no stages, no further actions.
