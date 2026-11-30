# Flow definition — Auto-assign new P1 incident, v1.1.0 (email in both branches)

Same flow as [v1.0.0](../../p1-auto-assign-flow/src/flow-definition.md)
(sys_hub_flow `d4f2cff947989350ccb876a4416d434a`, Global, Run as System User),
re-published 2026-11-04 with one **Send Email** action added at the end of
each branch. Importable form: the update set XML in [`../export/`](../export/).

## Trigger (unchanged)

Record **Created** on Incident `[incident]`, Priority **is** 1 - Critical.

## Shape

```
1  If   Assignment group is empty
2    then  Update Record   (group = Service Desk, work note)      ← v1.0.0
3          Send Email      → the group just set                   ← NEW
4  Else
5          Update Record   (work note naming the existing group)  ← v1.0.0
6          Send Email      → the existing group                   ← NEW
```

## Action 3 — Send Email (If branch)

The group is empty when the trigger fires; step 2 fills it in. So every
group pill here comes from **step 2's output record**, not from the trigger.

| Input | Value | Stored as |
|---|---|---|
| To | pill: **2 - Update Record → Incident Record → Assignment group → Group email** | `{{<step-2 ui id>.record.assignment_group.email}}` |
| Subject | `P1 incident auto-assigned to Service Desk: ` + pill Trigger → Number | `P1 incident auto-assigned to Service Desk: {{Created_1.current.number}}` |
| Body | see below | HTML, two pills |
| Target Record / Table | Trigger → Incident Record / `incident` | `{{Created_1.current}}` / `incident` |

```
A new Priority 1 incident had no assignment group and was auto-assigned.
Number: **Trigger → Number**
Assigned to: **2 - Update Record → Incident Record → Assignment group → Name**
Please acknowledge within 15 minutes.
```

## Action 6 — Send Email (Else branch)

The group was on the record at creation, so the trigger's pills are right.

| Input | Value | Stored as |
|---|---|---|
| To | pill: **Trigger → Incident Record → Assignment group → Group email** | `{{Created_1.current.assignment_group.email}}` |
| Subject | `P1 incident assigned to your group: ` + pill Trigger → Number | `P1 incident assigned to your group: {{Created_1.current.number}}` |
| Body | see below | HTML, two pills |
| Target Record / Table | Trigger → Incident Record / `incident` | `{{Created_1.current}}` / `incident` |

```
A new Priority 1 incident is already assigned to your group.
Number: **Trigger → Number**
Group: **Trigger → Incident Record → Assignment group → Name**
Please acknowledge within 15 minutes.
```

## Data the flow depends on (not in the update set)

`sys_user_group.email` on **Service Desk** (`service.desk@example.com`) and
**Network** (`network@example.com`), set by hand on 2026-11-04. Groups are
data, not configuration; an import of this set needs those two fields filled
or the emails have no recipient.
