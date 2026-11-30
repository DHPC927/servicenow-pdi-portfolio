# Flow Designer — email in both branches of the auto-assign flow (v1.1.0)

Follow-up to the [If / Else auto-assign flow](../p1-auto-assign-flow): the
same decision, now with an email on each path. No group → the incident is
assigned to Service Desk **and Service Desk is emailed**; group already set →
**that group is emailed**, named in the text through the same dot-walk that
fixed yesterday's sys_id bug. Built 2026-11-04 on dev410303, every click mine;
both paths tested again and proved from the instance's email log.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Flow | **Auto-assign new P1 incident** — Global, Run as System User, re-published (edit of a live flow) |
| Trigger | unchanged: Record **Created** on `incident`, *Priority is 1 - Critical* |
| New | **Send Email** at the end of the If branch (step 3) and of the Else branch (step 6) |
| Update set | **P1 Auto Assign Flow v1.1.0** — Complete, exported: [`export/p1-auto-assign-flow-v1.1.0-update-set.xml`](export/p1-auto-assign-flow-v1.1.0-update-set.xml) (1 record, type Flow) |

Definition, field by field: [`src/flow-definition.md`](src/flow-definition.md)

## Build

| Step | Proof |
|---|---|
| Data prep: Group email on **Service Desk** (`service.desk@example.com`) and **Network** (`network@example.com`), both empty on a fresh PDI | (groups are data; checked by REST) |
| Shape: Send Email after each branch's Update Record; flow Published | [01](proof/01-flow-diagram-send-email-in-both-branches.jpg) |
| Else email: To = trigger's **Assignment group → Group email**, Subject = text + **Number**, Body = Number + **Assignment group → Name**, Target Record = the incident | [02](proof/02-else-send-email-action-group-email-pills.jpg) |
| If email: same shape, but To and the group name come from **2 - Update Record → Incident Record**, the record *after* step 2 set the group | read back by REST (below) |

## Tests

Incidents created by hand, Impact 1 / Urgency 1, caller Abel Tuter. The
other two P1 flows (work note, email alert) also fired on both; all runs
Complete.

| # | Incident | Group at creation | Branch | Email produced | Proof |
|---|---|---|---|---|---|
| A | INC0010028 | empty | If | to **service.desk@example.com**, *P1 incident auto-assigned to Service Desk: INC0010028*, body "Assigned to: **Service Desk**" | [03](proof/03-testA-inc0010028-auto-assigned-service-desk.jpg) · [04](proof/04-testA-inc0010028-email-to-service-desk.jpg) |
| B | INC0010030 | Network | Else | to **network@example.com**, *P1 incident assigned to your group: INC0010030*, body "Group: **Network**" | [05](proof/05-testB-inc0010030-group-network.jpg) · [06](proof/06-testB-inc0010030-email-to-network.jpg) |

Two runs, both Complete: [07](proof/07-flow-executions-two-complete.jpg).
Update set Complete with the one Flow record: [08](proof/08-update-set-complete.jpg).

Read back by REST after Activate (`sys_hub_action_instance_v2.values`): step 3
To = `{{<step-2>.record.assignment_group.email}}`, step 6 To =
`{{Created_1.current.assignment_group.email}}`, both Subjects carry
`{{Created_1.current.number}}`, both bodies two pills. Emails checked in
`sys_email` (type *send-ready*, `instance` = the incident, header
`X-ServiceNow-Source: FlowDesigner-<run>`). Outbound mail is off on a PDI, so
the log row is the proof (see the [Task 8 README](../p1-incident-email-flow#why-no-inbox-screenshot)).

## Things worth knowing

- **Which record the pill comes from matters.** In the If branch the trigger's
  record has no group — step 2 adds it. Pills for the group must come from
  **2 - Update Record → Incident Record** (the updated record). The trigger's
  pills would print nothing. Same lesson as noted during the build, the other way round.
- **Groups have no email on a PDI.** Both demo groups came with an empty
  Group email, so "email the group" would have had no recipient. Set it first.
  Side effect: the out-of-the-box notifications *Incident assigned to group*
  and *Incident was created* started firing too, which is what a real instance
  does.
- **Editing a live flow: the draft is invisible to the tables.** Until
  Activate, the new Send Email rows existed but had empty inputs by REST; the
  draft lives in the flow snapshot. Verify after publishing, not before.
- **The "+" you click decides the branch.** The first Send Email landed in the
  Else branch (the add link under step 4) instead of under step 2. Checked by
  REST (`parent_ui_id` = the Else logic's `ui_id`), kept it as the Else email,
  added the If one through the ⊕ above the word "Else".
- **Drag-and-drop from the Data panel did not work in this browser session;
  the pill picker next to each box did**, every time.
- The form reserved and skipped INC0010029 (#84e).
