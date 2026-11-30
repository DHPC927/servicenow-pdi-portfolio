# Flow Designer — auto-assign new P1 incidents (If / Else)

One step up from the [work-note flow](../p1-incident-work-note-flow): the same
trigger, but the flow has to **decide**. A new Priority 1 incident with no
assignment group gets assigned to Service Desk and a note saying so; one that
already has a group gets a note naming that group. Built 2026-11-02/03 on
dev410303, every click mine; both branches tested, one bug found and fixed.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Flow | **Auto-assign new P1 incident** — Global, Run as System user, Published |
| Trigger | Record **Created** on `incident`, *Priority is 1 - Critical* |
| Logic | **If** Assignment group is empty → Update Record (group = Service Desk + note) · **Else** → Update Record (note with the group's name) |
| Update set | **P1 Auto Assign Flow v1.0.0** — Complete, exported: [`export/p1-auto-assign-flow-v1.0.0-update-set.xml`](export/p1-auto-assign-flow-v1.0.0-update-set.xml) (1 record, type Flow) |

Definition: [`src/flow-definition.md`](src/flow-definition.md)

> **v1.1.0 (2026-11-04):** a Send Email action was added to each branch — see [`../p1-auto-assign-flow-email`](../p1-auto-assign-flow-email).

## Build

| Step | Proof |
|---|---|
| Shape: trigger → If "No assignment group" → then: Update → Else → Update | [01](proof/01-flow-diagram-if-then-else.jpg) |
| then-action: Record = trigger's Incident Record, Assignment group = Service Desk, Work notes set | [02](proof/02-then-action-assign-service-desk.jpg) |
| else-action, first version: note text + the **Assignment group** pill (the bug) | [03](proof/03-else-action-first-version-reference-pill.jpg) |

## Tests

Each incident created by hand with Impact 1 / Urgency 1 (the priority rule makes
it P1 on save). The [work-note flow](../p1-incident-work-note-flow) is still
active, so every one also got its `[P1 flow]` note — two flows on one trigger,
both ran.

| # | Incident | Assignment group at creation | Branch | Result | Proof |
|---|---|---|---|---|---|
| 1 | INC0010024 | empty | then | group → **Service Desk**, note *Auto-assigned to Service Desk*. Audit row: `assignment_group` empty → Service Desk by **system** | [04](proof/04-test1-no-group-auto-assigned.jpg) |
| 2 | INC0010025 | Network | else | note *Already assigned to **287ebd7d…*** — the group's sys_id, not its name | [05](proof/05-test2-has-group-sys-id-bug.jpg) |
| 3 | INC0010026 | Network | else (after fix) | note *Already assigned to **Network*** | [06](proof/06-test3-has-group-name-fixed.jpg) |

Three runs, all Complete: [07](proof/07-flow-executions-three-complete.jpg).
Records cross-checked by REST: `incident.assignment_group`, `sys_journal_field`
(the three `[P1 assign]` notes, all by *system*), `sys_audit`, `sys_flow_context`.

## The bug, and the fix

**A reference field's pill prints the sys_id.** Assignment group is a pointer to
a group record; dropping that pointer into text prints the pointer. To print the
name, dot-walk one more step in the pill picker: Assignment group → **Name**.
The flow was already active, so the edit saved as a new version and test 3
proved it. INC0010025 is left as it was: a test that shows the bug followed by
one that shows the fix is the better story.

## Things worth knowing

- **Record box vs text box.** A pill dropped in *Record* picks *which record to update* — drop Assignment group there and the action updates the **group** record (Table flips to `sys_user_group`). A pill in a field's text box only reads a value. Happened once while building; caught before Done.
- **Is empty needs the field pill, not the record pill.** Dragging *Incident Record* into the If condition offers only "is" with a value box. Expand the record pill (its arrow) and drag the **Assignment group** field; then *is empty* appears.
- **The activity stream is live, the form fields are not.** Test 1's form showed Assignment group empty while the stream below already showed the flow's note — the flow ran a second after the page loaded. Reload before trusting a field.
- Editing an active flow saves a new version; no need to deactivate first.
