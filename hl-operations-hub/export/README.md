# HL Operations Hub — Update Set exports

- **Current:** `hl-operations-hub-v1.0.2-update-set.xml` (native re-importable format) — 187 update records, exported 2026-08-10 after the ACL redesign. Onboarding Request: create + read now granted to `x_1544827_hl_ops.user` (any app user can request onboarding and see requests), write/delete admin-only, and the maintenance role removed from this table entirely. Also carries the rebuild of `x_1544827_hl_ops.maintenance_task_user` (the original record was accidentally deleted — the set includes the delete + the new record, so an import replays the repair) re-wired to all four Maintenance Task ACLs and the module gate.
- **Previous:** `hl-operations-hub-v1.0.1-update-set.xml` — 180 records, exported 2026-08-07 after Pillar 4 (Business Rule "Risk-aware maintenance defaults" + Maintenance Task form layout). `hl-operations-hub-v1.0.0-update-set.xml` — 177 records, Pillars 1–3 only.
- **App:** HL Operations Hub, scope `x_1544827_hl_ops`, PDI dev402993
- **Contents (both):** 4 app tables (2 extending Task), dictionary + choices, flow "Onboarding Fan-Out", record producer "Onboard New Employee" (3 mapped variables, 4 question choices), app menu + 4 modules, 3 roles, 45 ACLs
- **Secret scan:** clean (0 hits: webhook URLs, API keys, bearer tokens, private keys) — scanned on-instance and on-disk per the standing secret-scan rule from the anchor app
- **Re-import:** System Update Sets → Retrieved Update Sets → Import Update Set from XML → Preview → Commit

Data records (onboarding requests/tasks, facilities, group memberships) are NOT in an update set — this is configuration only. The 5 HL assignment groups (`sys_user_group`) are platform-global and also not included; recreate them before the flow will route correctly.
