# Flow: Auto-assign new P1 incident

Built in Flow Designer (Workflow Studio shell) on dev410303, 2026-11-02/03.
One update-set record of type **Flow**.

| Property | Value |
|---|---|
| Name | Auto-assign new P1 incident |
| Application | Global |
| Run as | System user |
| Status | Published / Active |
| sys_id | d4f2cff947989350ccb876a4416d434a |

## Trigger

Record → **Created** on Incident [incident], condition **Priority is 1 - Critical**.

## Actions

```
1  If  "No assignment group"
       Trigger → Incident Record → Assignment group   is empty
2      then  Update Record
             Record  = Trigger → Incident Record
             Fields  : Assignment group = Service Desk
                       Work notes       = [P1 assign] Auto-assigned to Service Desk
3  Else
4      Update Record
             Record  = Trigger → Incident Record
             Fields  : Work notes = [P1 assign] Already assigned to {Trigger → Incident Record → Assignment group → Name}
```

The pill in the else note is **Assignment group → Name** (dot-walked one step).
The first version used the **Assignment group** pill itself, which rendered the
group's sys_id in the note — see the README's test 2.
