# Flow Designer — email alert on a new P1 incident (Send Email)

Third flow on the same trigger as the [work-note flow](../p1-incident-work-note-flow)
and the [auto-assign flow](../p1-auto-assign-flow): a new Priority 1 incident
now also produces an email to its caller, built entirely from data pills.
Built 2026-11-03 on dev410303, every click mine; tested with a real P1
incident and proved from the instance's own email log.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Flow | **P1 Incident Email Alert** — Global, Run as System User, Published |
| Trigger | Record **Created** on `incident`, *Priority is 1 - Critical* |
| Action | **Send Email** (ServiceNow Core): To = Caller → Email, Subject + Body from pills, email linked to the incident |
| Update set | **P1 Incident Email Flow v1.0.0** — Complete, exported: [`export/p1-incident-email-flow-v1.0.0-update-set.xml`](export/p1-incident-email-flow-v1.0.0-update-set.xml) (1 record, type Flow) |

Definition, field by field: [`src/flow-definition.md`](src/flow-definition.md)

## Build

| Step | Proof |
|---|---|
| Shape: trigger → one Send Email action, flow Active | [01](proof/01-flow-diagram-trigger-send-email-active.jpg) |
| Send Email inputs: To = **Caller → Email** pill, Subject = text + **Number** pill, Body = four pills (Number, Short description, **Caller → Name**, Created), Target Record = the incident | [02](proof/02-send-email-action-caller-email-pills.jpg) |

## Test

One incident created by hand with Impact 1 / Urgency 1 (the priority rule
makes it P1 on save), Caller = Abel Tuter, a demo user with
`abel.tuter@example.com` on file.

| Incident | What happened | Proof |
|---|---|---|
| INC0010027 | P1, caller Abel Tuter. The auto-assign flow also ran and set the group to Service Desk | [03](proof/03-test-incident-inc0010027-p1-abel-tuter.jpg) |
| Email (`sys_email`) | To `abel.tuter@example.com`, subject *P1 incident created: INC0010027*, body with the real number, short description, caller **name** and opened time; Target = the incident; header `X-ServiceNow-Source: FlowDesigner-<run id>` | [04](proof/04-email-record-send-ready.jpg) |
| Flow run (`sys_flow_context`) | Complete in 2.7 s; one log line, a *Warning* that the email sending property is disabled | [05](proof/05-flow-execution-complete-email-disabled-warning.jpg) |
| Update set | Complete, one customer update: the flow | [06](proof/06-update-set-complete-one-flow-record.jpg) |

Cross-checked by REST before the screenshots: the action's stored inputs
(`{{Created_1.current.caller_id.email}}`, `P1 incident created:
{{Created_1.current.number}}`, four `data_parent_pill` spans in the body),
`sys_flow_context.state`, and `sys_email` (type `send-ready`, state `ready`).

## Why no inbox screenshot

A Personal Developer Instance ships with outbound mail switched off
(`glide.email.smtp.active = false`). The flow still runs to completion and
builds the full email; the record lands in **System Logs → Emails** as
*send-ready* and simply never leaves the instance, and the flow's own log says
so in a warning. That record is the proof, and it is the normal way to test
notifications without spamming anyone. Switching the property on would send it
for real — with a demo address like `@example.com` that is pointless, and a
personal address does not belong in an exported flow.

## Things worth knowing

- **Pills are values, typed words are not.** Writing `[Number]` in the body
  produces an email that says "Number: [Number]". Every value that should
  change per incident has to be a pill, inserted with the pill picker (the
  branches icon) or dragged from the Data panel.
- **Reference fields dot-walk, same as yesterday.** *To* takes Caller →
  **Email**, the body takes Caller → **Name**. The bare Caller pill would print
  the sys_id (#85).
- **A pill in a single-line box can fail to save.** The Subject showed its
  Number pill on screen, but the stored value was plain text; the body pills
  in the same action saved fine. Clearing the box, retyping the text and
  re-inserting the pill fixed it. Read the stored action back (or re-open the
  action after Done) before trusting a one-line field with a pill in it.
- **Opening an action on a published flow and pressing Cancel still starts a
  draft.** The flow record flipped to *Draft* (active stayed true, so it kept
  running) and the update set recorded the change. One more *Activate*
  re-published it and the draft snapshot became the published one. Do the
  screenshot pass **before** marking the set Complete.
- **Target Record + Table on Send Email** attach the email to the incident
  (`sys_email.instance`), which is what makes it show against the record and
  gives the header a FlowDesigner source. Leave Include Watermark on: the
  `Ref:MSG…` line is what inbound replies thread on.
- **Three flows on one trigger now** (work note, auto-assign, email). All ran
  on INC0010027 within two seconds; there is no ordering between them.
