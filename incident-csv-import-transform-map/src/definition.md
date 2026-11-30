# Records in this update set (16)

| # | Type | Name | sys_id | Key fields |
|---|---|---|---|---|
| 1 | Data Source (`sys_data_source`) | `Incident CSV` | 8b7282d747649310ccb876a4416d4389 | type **File** · format **CSV** · file retrieval method **Attachment** · import set table label *Incident CSV Import* · import set table name `u_incident_csv_import` · header_row 0 (default; the first line is still read as the header) · attachment `incident-import-sample.csv` (357 bytes, **not** carried by the update set) |
| 2 | Table (`sys_db_object`) | `Incident CSV` [`u_incident_csv_import`] | 8d644edb47649310ccb876a4416d43e3 | extends `sys_import_set_row` · created by the first *Load All Records* |
| 3–9 | Dictionary (`sys_dictionary`) × 7 | `u_incident_csv_import` (collection) + `u_number`, `u_short_description`, `u_impact`, `u_urgency`, `u_caller`, `u_state` | — | string columns generated from the CSV header |
| 10 | Module (`sys_app_module`) | `Incident CSV` | 59648edb47649310ccb876a4416d4381 | auto-created list module for the staging table |
| 11 | Table Transform Map (`sys_transform_map`) | `Incident CSV to Incident` | fab4061f47649310ccb876a4416d43b2 | source `u_incident_csv_import` · target `incident` · Active ✓ · Run business rules ✓ · Enforce mandatory fields *No* · Copy empty fields ✗ · Run script ✗ · order 100 |
| 12 | Field Map (`sys_transform_entry`) | `u_number` | b6949ad747e49310ccb876a4416d4353 | → `number` · **Coalesce ✓** |
| 13 | Field Map | `u_short_description` | 9025965b47e49310ccb876a4416d4399 | → `short_description` |
| 14 | Field Map | `u_impact` | 53455a5b47e49310ccb876a4416d43e8 | → `impact` · choice action *create* (values 1/2/3 match the existing choices) |
| 15 | Field Map | `u_caller` | 8906569b47e49310ccb876a4416d431f | → `caller_id` · choice action **ignore** · referenced value field name blank (match on display name) |
| 16 | Transform Script (`sys_transform_script`) | `onBefore` | a1d91a5347289310ccb876a4416d439f | map → #11 · when **onBefore** · order 100 · Active ✓ · script = [`incident-csv-onbefore-transform.js`](incident-csv-onbefore-transform.js) (19 lines) — first saved 19:33 UTC with the `isUpdate` wrapper, corrected 19:43 UTC |

Created 2026-11-19 17:48:35 (data source) / 17:53:31 (table, dictionary, module) / 17:56:07 (map) / ~19:00–19:20 (field maps) / 19:33 (script) UTC. The instance displays UTC−8 (09:48:35 … 11:33); the session ran in IST (UTC+5:30), i.e. 23:18 on 19 Nov to 01:20 on 20 Nov.

Update set **Incident CSV Import v1.0.0** (`sys_update_set` cef1c6d747649310ccb876a4416d43d4, Global, created 17:43:06 UTC) set to Complete at ~19:52 UTC and exported (retrieved set `sys_remote_update_set` f09f5adb47289310ccb876a4416d4308) — 16 `sys_update_xml` rows (INSERT_OR_UPDATE × 16), 52,592 bytes, secret-scanned (only empty `jdbc_password` / `scp_password` tags in the data source record): [`../export/incident-csv-import-v1.0.0-update-set.xml`](../export/incident-csv-import-v1.0.0-update-set.xml). Proof: [10](../proof/10-update-set-complete-16-records.jpg).

## Data records produced by the runs (not in the update set)

| Record | sys_id / number | Notes |
|---|---|---|
| Import Set ISET0010001 (`sys_import_set`) | 91648edb47649310ccb876a4416d436b | loaded 17:53:32 UTC, 5 rows, state *processed* |
| Import Set ISET0010002 | fbfd5e1b47289310ccb876a4416d43d1 | loaded 19:45:23 UTC, 5 rows, state *processed* |
| Transform History TH0001001 (`sys_import_set_run`) | ad7b561747289310ccb876a4416d43e7 | 19:34:19–19:34:21 UTC · total 5 · **inserts 5** · errors 0 (the five `isUpdate` ReferenceErrors are in `import_log`, level error, not counted here) |
| Transform History TH0001002 | 8d8eda5b47289310ccb876a4416d43cf | 19:47:40–19:47:41 UTC · total 5 · inserts 0 · **updates 3** (INC0020002/4/5) · **ignored 2** (INC0020001/3, *No field values changed*) · errors 0 |
| Incidents INC0020001–INC0020005 | sys_ids start 2d7b9617 / 717b9617 / 8e7b9617 / 567bd617 / 1e7bd617 | created 19:34 UTC by run 1, same five records after run 2 (`sys_mod_count` 0 / 1 / 0 / 1 / 1) |

## Observed results

| Incident | after run 1 (script threw; defaults) | after run 2 (script fixed; coalesce update) |
|---|---|---|
| INC0020001 | impact 3 · urgency 3 · P5 · state 1 | unchanged → *ignored* |
| INC0020002 | impact 2 · urgency 3 · P4 · state 1 | urgency **2** · **P3** · state **2** (In Progress) → *updated* |
| INC0020003 | impact 2 · urgency 3 · P4 · state 1 | blank urgency → 3, already 3 → *ignored* |
| INC0020004 | impact 1 · urgency 3 · P3 · state 1 | urgency **1** · **P1** · *Pending* → state **1** → *updated* |
| INC0020005 | impact 3 · urgency 3 · P5 · state 1 | urgency **2** · **P4** · state **3** (On Hold) → *updated* |

Priority on every row comes from this PDI's before business rule *Priority from urgency and impact* (active, before, order 300, insert + update), not from the CSV. Callers resolved by display name: Abel Tuter, Fred Luddy, Beth Anglin (all active demo users). `sys_flow_context` has no run for INC0020004.

Checks were made with the Table API from a page context (`/api/now/table/...` with `X-UserToken`), the Import Log (`import_log`), and the six list/form screenshots in `../proof/`.

## What is *not* in the set

The CSV attachment, the two import sets and their staging rows, the two transform-history rows, the five incidents, and the system property `glide.importlog.info.allowed_sources` (out of the box, untouched).
