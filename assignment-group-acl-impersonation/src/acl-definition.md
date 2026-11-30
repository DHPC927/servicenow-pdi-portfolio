# ACL definition — `incident.assignment_group` (write, requires `incident_manager`)

Record as built on dev410303, 2026-11-04 (sys_security_acl
`99071526471cd750ccb876a4416d436b`). Importable form: the update set XML in
[`../export/`](../export/).

| Field | Value |
|---|---|
| Type | record |
| Operation | write |
| Name | Incident `[incident]` → Assignment group (`incident.assignment_group`) |
| Decision type | Allow If |
| Admin overrides | true (default) |
| Active | true |
| Condition / Script | none — role only |
| Requires role | `incident_manager` (one `sys_security_acl_role` row) |
| Application | Global |

Verify Security Rules at save: *Adding* `incident.assignment_group`, *Masking*
the four existing `incident.*` write rules for that field.

## How it is evaluated

Writing the field needs **both** the table-level write ACL on `incident`
(itil passes) **and** this field-level one (only `incident_manager` passes).
An itil user therefore reads the field but cannot change it; every other field
still obeys the table-level rule and stays editable. Admin never gets here:
with *Admin overrides* ticked the rule is skipped for the admin role.

## Test users

| User | Roles that matter | Expected |
|---|---|---|
| admin | admin (+ security_admin elevated to build) | field editable, Delete button present — overrides |
| Beth Anglin (`beth.anglin`) | itil only — no admin, no itil_admin, no incident_manager | field read-only, no Delete (OOB delete ACL needs `itil_admin`), ACL list blocked |
