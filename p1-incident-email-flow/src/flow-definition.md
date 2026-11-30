# Flow definition — P1 Incident Email Alert

Flow Designer has no readable source file; this is the flow written out
field by field, as configured on dev410303 (sys_hub_flow
`35615fc2471c1750ccb876a4416d4377`). The importable form is the update set
XML in [`../export/`](../export/).

| Property | Value |
|---|---|
| Name | P1 Incident Email Alert |
| Application | Global |
| Run As | System User |
| Description | Sends an email alert when a Priority 1 incident is created. |
| Status | Published, Active |

## Trigger

| | |
|---|---|
| Type | Record **Created** |
| Table | Incident `[incident]` |
| Condition | Priority **is** 1 - Critical (`priority=1`) |
| Run trigger | Once |

## Action 1 — Send Email (ServiceNow Core)

| Input | Value | Stored as |
|---|---|---|
| To | pill: Trigger → Incident Record → **Caller → Email** | `{{Created_1.current.caller_id.email}}` |
| CC / BCC | empty | |
| Subject | `P1 incident created: ` + pill **Number** | `P1 incident created: {{Created_1.current.number}}` |
| Body | text below, four pills | HTML with four `data_parent_pill` spans |
| Target Record | pill: Trigger → **Incident Record** | `{{Created_1.current}}` |
| Table | Incident `[incident]` | `incident` |
| Include Watermark | checked (default) | `1` |

Body (pills in **bold**):

```
A new Priority 1 incident has been created.

Number: **Number**
Short description: **Short description**
Caller: **Caller → Name**
Opened: **Created**

Please acknowledge within 15 minutes.
```

Target Record + Table link the generated email to the incident
(`sys_email.instance` = the incident's sys_id), so it shows up against the
record and `X-ServiceNow-Source: FlowDesigner-<context sys_id>` lands in the
headers.

No flow logic, no error handler.
