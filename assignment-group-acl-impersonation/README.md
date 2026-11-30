# Field-level ACL tested by impersonation — `incident.assignment_group`

The ACL question comes up constantly, and the trap inside it is testing as
admin. This task builds one small rule — only incident managers may change an
incident's **Assignment group** — and proves it by impersonating a user who
has `itil` and nothing more. Built and tested 2026-11-04 on dev410303, every
click mine.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| ACL | `incident.assignment_group` · record · **write** · Allow If · requires **`incident_manager`** · Admin overrides on |
| Test user | **Beth Anglin** — `itil` (and ITSM read/write roles), no admin, no itil_admin, no incident_manager |
| Record under test | INC0010030 (P1, group Network) |
| Update set | **Assignment Group ACL v1.0.0** — Complete, exported: [`export/assignment-group-acl-v1.0.0-update-set.xml`](export/assignment-group-acl-v1.0.0-update-set.xml) (2 records: the ACL + its role row) |

Definition: [`src/acl-definition.md`](src/acl-definition.md)

## Build

| Step | Proof |
|---|---|
| Elevate to `security_admin` (profile → Elevate role) — without it the ACL form will not save | — |
| Access Control → New: Type record, Operation write, Name Incident → Assignment group, Requires role `incident_manager`; the *Verify Security Rules* box shows the rule as *Adding* and the generic `incident.*` rules as *Masking* → Continue | [01](proof/01-acl-incident-assignment-group-write-incident-manager.jpg) |

## What each user sees on INC0010030

| | admin | Beth Anglin (itil) |
|---|---|---|
| Assignment group | **editable** (white box, lookup icon) | **read-only** (grey, no lookup) |
| Caller, State, Impact, Urgency, Assigned to, Short description, Work notes | editable | editable |
| Priority | read-only (UI policy, both users — see [priority-field-acl](../priority-field-acl)) | read-only |
| Header buttons | Follow · Update · Resolve · **Delete** · Responses | Follow · Update · Resolve |
| Incident list | all rows | all rows (38 P1s) — read ACL passes |
| System Security → Access Control list | opens | *Security constraints prevent access to requested page* |
| Proof | [02](proof/02-admin-view-inc0010030-group-editable-delete-button.jpg) | [03](proof/03-beth-anglin-itil-view-group-readonly-no-delete.jpg) · [04](proof/04-beth-anglin-acl-list-security-constraints.jpg) · [05](proof/05-beth-anglin-incident-list-readable.jpg) |

Session identity during the impersonated screenshots was read from the page
itself: `g_user.userName = beth.anglin`, `hasRole('admin') = false`,
`hasRole('itil') = true`; the form's header exposed Follow / Update / Resolve
only.

## Why the Delete button is part of the story

Nothing in this task touched delete. Beth loses the button because the
out-of-the-box `incident` **delete** ACL requires `itil_admin`, which she
does not have. One screenshot shows two ACLs at once: the custom field rule
(read yes, write no) and the stock table rule (delete no).

## Things worth knowing

- **Admin overrides is the whole point.** With it ticked the ACL is never
  evaluated for admin, so admin's editable field is not evidence of anything.
  The only real test is a user who should fail.
- **Field-level write = table write AND field write.** itil passes the table
  rule, fails the field rule → the field renders read-only, everything else is
  untouched. No UI policy, no dictionary change, no client script.
- **Read and write are separate rules.** Beth still *sees* Network in the
  field and still sees every incident in the list; only the write is gone.
- **Impersonation applies to the whole browser session**, every tab, including
  API calls made from the page. Admin-only work (completing the update set,
  reading `sys_security_acl`) has to wait until *End impersonation*.
- **`Requires role` is its own record** (`sys_security_acl_role`), which is why
  the update set shows two entries, not one.
