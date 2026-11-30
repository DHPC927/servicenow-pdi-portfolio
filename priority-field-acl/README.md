# Field-level ACL — `incident.priority` (write, requires `itil`)

A record-type, field-level **write** ACL on the Priority field of the **incident**
table, requiring the `itil` role. Built 2026-10-27 on dev410303.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| ACL name | `incident.priority` |
| Type / Operation | record / **write** |
| Decision type | Allow If |
| Requires role | `itil` |
| Admin overrides | ✅ (default) |
| Condition / Script | none — role-only |
| Scope | Global |
| Update set | **Priority Field ACL v1.0.0** (export pending, see below) |

Record as verified on the instance: [`incident-priority-write-acl.json`](incident-priority-write-acl.json).

## Build

1. Elevate to `security_admin` (profile menu → Elevate role). Without it the ACL
   form hides its buttons instead of erroring.
2. Create a named update set **before** touching anything — an update set is a tape
   recorder, not a folder (see the build notes). Default cannot be exported.
3. System Security → Access Control (ACL) → New → Type `record`, Operation `write`,
   Name `Incident [incident]` → `Priority`, Requires role `itil` → Submit.
4. The **Verify Security Rules** dialog that pops up before save is worth reading:
   it shows the new rule as *Adding* `incident.priority` and *Masking* `task.priority`.

## What happened when I tried to edit Priority

**As admin: nothing changed — Priority was greyed out before and after.** Two reasons,
and neither is "the ACL failed":

1. **`Admin overrides` is ticked**, so the ACL is never evaluated for an admin user.
   Testing an ACL as admin proves nothing.
2. **Priority was already read-only** via the out-of-box UI Policy
   *"Priority is managed by Data Lookup - set as read-only"* (`sys_ui_policy`, table
   incident, on load, global; one action: Priority → Read only = True). Priority is a
   *derived* field (Impact × Urgency), so the platform stops humans typing into it.
   On this instance that policy had outlived its purpose: the Data Lookup it refers to
   was deactivated on 2026-10-22 so the
   [priority-matrix business rule](../priority-matrix-br/) could own the field.

Ruled out, by looking rather than guessing: dictionary `task.priority` read_only =
false; no `sys_dictionary_override` for `incident.priority`. Proved by A/B:
deactivating the ACL changed nothing on the form; deactivating the UI policy made
Priority a live dropdown.

## Impersonation test (UI policy temporarily off)

| User | Roles | Priority on INC0010005 |
|---|---|---|
| admin | admin (+ security_admin elevated) | editable — Admin overrides |
| Beth Anglin | `itil` (+ ITSM roles) | **editable** — passes the ACL (classic form and server-side form data both `readonly: false`) |
| Abel Tuter (set as Caller so he can open the record) | none | **never sees the field** — the incident view rule sends non-itil users to the Self Service view, which omits Priority. Of the fields he does see, Urgency is read-only and Comments is writable: the OOB row-level ACL lets a caller update his own open incident, then field-level ACLs decide per column. |

So on an out-of-box ITSM instance this field ACL is a **backstop behind the view
rule**, not the first line of defence. The UI policy was re-activated afterwards;
both flips are in the update set, net effect none.

## Lessons

- "Greyed out" has three look-alike causes — UI policy, dictionary, ACL — and the
  first job is naming which one.
- `Admin overrides` makes admin testing worthless; impersonate.
- Priority is defined on **Task**; the dictionary always says `Task [task]`, and
  `incident.priority` *masks* `task.priority` rather than adding to it.
- With a `before update` rule recalculating Priority on every save, a test that
  reads the stored value is meaningless — test *writability*, not the saved value.

## Export

[`export/priority-field-acl-v1.0.0-update-set.xml`](export/priority-field-acl-v1.0.0-update-set.xml)
— native Update Set XML (set marked Complete and exported 2026-10-28; 3 records:
the ACL, its `itil` role join row, and the UI policy as shipped, `active=true`).
Re-import: System Update Sets → Retrieved Update Sets → *Import Update Set from XML*
→ Preview → Commit. Secret-scanned clean.
