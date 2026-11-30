# Records in this update set (3)

| # | Type | Name | sys_id | Key fields |
|---|---|---|---|---|
| 1 | UI Policy (`sys_ui_policy`) | `Software incidents require a subcategory` | 05d2298347a41310ccb876a4416d431d | table `incident` · conditions `category=software^EQ` · Active · Global · **Reverse if false** ✓ · **On load** ✓ · order 100 · UI type Desktop (`0`) · Run scripts ✗ · Inherit ✗ |
| 2 | UI Policy Action (`sys_ui_policy_action`) | `subcategory` | f86329c347a41310ccb876a4416d432b | ui_policy → #1 · table `incident` · field `subcategory` · **mandatory true** · **visible true** · disabled *ignore* (Leave alone) · cleared ✗ |
| 3 | Client Script (`sys_script_client`) | `Clear subcategory when category changes` | b9e3e50747a41310ccb876a4416d432b | table `incident` · type **onChange** · field `category` · UI Type All (`10`) · Active · Global · Isolate script ✓ · Inherited ✗ · script = [`clear-subcategory-on-category-change.js`](clear-subcategory-on-category-change.js) (174 chars, 7 lines) |

Created 2026-11-18 20:49:49 / 20:52:01 / 20:54:15 UTC (the instance displays 12:49:49 / 12:52:01 / 12:54:15 — admin's time zone on this PDI is UTC−8).

Update set **Incident Subcategory UI Policy v1.0.0** (`sys_update_set` 5442e54347a41310ccb876a4416d432a, Global, created 20:46:23 UTC) set to Complete at 20:59:10 UTC and exported (retrieved set `sys_remote_update_set` c46521c747a41310ccb876a4416d43e7) — 3 `sys_update_xml` rows (INSERT_OR_UPDATE × 3), 9,530 bytes, secret-scanned clean: [`../export/incident-subcategory-ui-policy-v1.0.0-update-set.xml`](../export/incident-subcategory-ui-policy-v1.0.0-update-set.xml). Proof: [06](../proof/06-update-set-complete-3-records.jpg).

## The form, event by event

1. **Form loads** (new incident, Category defaults to *Inquiry / Help*): the client script sees `isLoading` and returns; the UI policy's condition is false, so *Reverse if false* applies — Subcategory hidden, not mandatory.
2. **Category → Software**: the client script runs first (`clearValue('subcategory')` on an already-empty field), then the UI policy's condition turns true — Subcategory visible and mandatory; its dependent choice list reloads to *Email / Operating System*.
3. **Subcategory → Email**: nothing to do; the mandatory star is satisfied.
4. **Category → Hardware**: the client script runs first — at that instant Subcategory is still visible, mandatory and holding `email` — and clears it; the UI policy's condition is now false — Subcategory hidden, not mandatory; the dependent list reloads to *CPU / Disk / Keyboard / Memory / Monitor / Mouse*.
5. **Submit** would save `subcategory = ''` on a Hardware incident. (Test forms INC0010036–INC0010038 were opened and never saved; the numbers are consumed by opening the form, so the gap in numbering is expected.)

## Observed results (2026-11-18 UTC, page-context `g_form` on `incident.do?sys_id=-1`)

| State | `isVisible('subcategory')` | `isMandatory('subcategory')` | `getValue('subcategory')` | `clearValue` calls |
|---|---|---|---|---|
| on load (Category Inquiry / Help) | false | false | `''` | — |
| Category = software | true | true | `''` (list: email, os) | 1 |
| Subcategory = email | true | true | `email` | — |
| Category = hardware | false | false | `''` (list: cpu, disk, keyboard, memory, monitor, mouse) | 1, with Subcategory still visible + mandatory + `email` at call time |
| same switch with `clearValue` stubbed to a no-op | false | false | `''` — the dependent-choice reload dropped the value by itself | 1 (no-op) |

Subcategory dictionary: `sys_dictionary` incident.subcategory — type string, *dependent* on `category`, mandatory false.

## What is *not* in the set

The dictionary entry and choices for Subcategory, the incident form layout (all out-of-the-box), and the incident records the test used (none were saved).
