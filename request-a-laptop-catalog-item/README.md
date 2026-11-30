# Request a Laptop — a catalog item ordered end to end (REQ → RITM → SCTASK)

"What happens when someone orders from the Service Catalog?" is a question
every ServiceNow developer should be able to answer. This task answers it with one small item built by hand:
**Request a Laptop**, three variables, the out-of-the-box fulfilment flow
attached, ordered once, then every record it produced opened and watched
until the request closed itself. Built 2026-11-11 on dev410303 (Australia,
Patch 7), every click mine. Bonus at the end: a one-incident check that my
three earlier flows survived the Patch 7 upgrade.

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| Catalog item | **Request a Laptop** · catalog *Service Catalog* · category *Hardware* · short description *Order a laptop for a new or existing employee* · Process Engine → Flow **Service Catalog item request** (the OOB flow that *Standard Laptop* uses) |
| Variables | `laptop_model` Select Box (Standard / Developer / Lightweight), mandatory · `justification` Multi Line Text, mandatory · `needed_by` Date, optional · order 100 / 200 / 300 |
| Order placed | REQ0010001 → RITM0010001 → SCTASK0010001 (Procurement) → SCTASK0010003 (Field Services) → RITM and REQ **Closed Complete** by the flow |
| Update set | **Request a Laptop Catalog Item v1.0.0** — Complete, exported: [`export/request-a-laptop-catalog-item-v1.0.0-update-set.xml`](export/request-a-laptop-catalog-item-v1.0.0-update-set.xml) (9 records: Catalog Item, Catalog Item Category, Catalog Items Catalog, 3 Variables, 3 Question Choices) |

No scripts in this one; the point is the data model. Record-by-record: [`src/definition.md`](src/definition.md)

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Request a Laptop Catalog Item v1.0.0* → Submit and Make Current | [14](proof/14-update-set-complete-9-records.jpg) |
| Service Catalog → Catalog Definitions → Maintain Items → New: Name, Catalogs *Service Catalog*, Category *Hardware*, Short description; **Process Engine** tab → Flow *Service Catalog item request* → Submit (3 records land in the set: the item plus its catalog and category links) | [01](proof/01-catalog-item-record.jpg) |
| Variables related list → New ×3: Select Box `laptop_model` (+ Question Choices Standard/Developer/Lightweight, values lower-case, order 100/200/300), Multi Line Text `justification`, Date `needed_by`; Order 100/200/300 set by list edit | [02](proof/02-variables-list.jpg) |
| Open the item as a user (Service Catalog → Hardware → Request a Laptop): Developer / "test 1" / 2026-11-16 → **Order Now** | [05](proof/05-ritm0010001-order-fulfillment.jpg) |
| REQ0010001 created, Requested Items related list shows RITM0010001; RITM stage *Dept. Head Approval*, no task yet | [03](proof/03-req0010001-approved.jpg) · [04](proof/04-req-requested-items-list.jpg) |
| Approve: RITM → Approval field *Approved* → Update. Two seconds later SCTASK0010001 *Please fulfill this order* (Procurement) exists; RITM stage *Order Fulfillment* | [06](proof/06-ritm-catalog-tasks-list.jpg) · [07](proof/07-sctask0010001-open.jpg) |
| SCTASK0010001 → **Close Task** → the flow creates SCTASK0010003 *Please deploy item to the user* (Field Services); RITM stage *Deployment* | [10](proof/10-ritm-two-catalog-tasks-closed.jpg) |
| SCTASK0010003 → **Close Task** → RITM0010001 *Closed Complete* (stage Completed) and REQ0010001 *Closed Complete* with the system comment *Request Automatically Closed as all Line Items were complete*; flow context *Complete* | [08](proof/08-req0010001-closed-complete.jpg) · [09](proof/09-ritm0010001-closed-with-variables.jpg) · [11](proof/11-flow-context-complete.jpg) |
| Update set → State Complete → Export to XML | [14](proof/14-update-set-complete-9-records.jpg) |

## What the instance recorded (UTC, from the audit log and the records)

| Time | Event | Who did it |
|---|---|---|
| 03:40:55 | REQ0010001 + RITM0010001 created, RITM approval *requested*, stage → *Dept. Head Approval*, approval record for **Natasha Ingram** (head of the requester's department, Finance) | flow |
| 03:43:57 | RITM approval → *approved* | me (admin) |
| 03:43:59 | stage → *Order Fulfillment*; **SCTASK0010001** *Please fulfill this order*, group Procurement; Natasha's approval row → *No Longer Required* | flow |
| 03:55:44 | SCTASK0010001 → Closed Complete | me |
| 03:55:47 | stage → *Deployment*; **SCTASK0010003** *Please deploy item to the user*, group Field Services; email *…is in stock and will be deployed soon!* | flow |
| 03:58:01 | SCTASK0010003 → Closed Complete | me |
| 03:58:02 | RITM0010001 → Closed Complete, stage *Completed*; REQ0010001 → Closed Complete; flow context *Complete* | flow |

Four OOB notifications fired to the requester along the way: *Request created*,
*Request approved*, *in stock and will be deployed soon*, *Request completed*
(all `send-ready` in the email log — PDI outbound mail is off).

A second order (REQ0010002 / RITM0010002) was placed while testing the
optional date; it is approved with its deployment task still open — a useful
"in-flight" example next to the finished one.

## Patch 7 flow check (bonus)

The PDI took Australia Patch 7 on 2026-11-09/10. All three of my flows were
Active + Published afterwards but none had run yet, so one incident tested all
three: **INC0010032**, Fred Luddy, Impact 1 / Urgency 1 → Priority 1 - Critical.

| Flow | Result on INC0010032 (04:01:14, five seconds after Submit) |
|---|---|
| Flag new P1 incident | Complete — work note *[P1 flow] Flagged as Priority 1 on creation* |
| Auto-assign new P1 incident | Complete — Assignment group → Service Desk, work note *[P1 assign] Auto-assigned to Service Desk* |
| P1 Incident Email Alert | Complete — email *P1 incident auto-assigned to Service Desk: INC0010032* |

Proof: [12](proof/12-patch7-check-three-flow-contexts-complete.jpg) · [13](proof/13-patch7-check-inc0010032.jpg). Nothing in the flows needed touching.

## Things worth knowing

- **Three tables, three jobs.** `sc_request` (REQ) is the basket: one per
  checkout, carries the overall approval. `sc_req_item` (RITM) is one line in
  the basket: one per item, holds the variable answers and the stage. `sc_task`
  (SCTASK) is the work: one per thing a fulfiller does, assigned to a group.
  All three extend Task, so they get numbers, assignment, work notes and SLAs
  for free.
- **Nobody closes a REQ by hand.** Close the last task → the flow closes the
  RITM → the request closes itself ("all Line Items were complete"). Closing
  the RITM directly would strand open tasks.
- **No task until approval.** The item does nothing on its own; the Process
  Engine decides. *Service Catalog item request* asks the requester's
  department head first (the approval record is on the RITM, not the REQ),
  then creates the fulfilment task, waits, then the deployment task. Its four
  *Create Catalog Task* actions are not all used on one run: two sit in a
  branch for the out-of-stock / order-from-vendor path.
- **Approving from the RITM's Approval field works but is the admin shortcut.**
  The real approver would act on the `sysapproval_approver` row (My
  Approvals); setting the RITM field marks that row *No Longer Required*
  instead of *Approved*. Both move the flow on.
- **Variable names are what scripts and the RITM use; questions are what
  users see.** The form auto-fills the name from the question
  (`which_laptop_model`); I shortened it to `laptop_model`. Choice values are
  lower-case machine values; the text is the label.
- **A Select Box with no "include none" opens on its first choice.** The order
  form showed *Standard* preselected, so a mandatory select box can never be
  empty — decide whether that is what you want.
- **The update set holds the definition, never the orders.** Nine records: the
  item, its two link rows (catalog, category), three variables, three choices.
  REQ/RITM/SCTASK are data and stay on the instance.
