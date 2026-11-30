# Records in this update set (2)

| # | Type | Name | sys_id | Key fields |
|---|---|---|---|---|
| 1 | Scripted REST API (`sys_ws_definition`) | `Incident Lookup` | 48f2f88f47201310ccb876a4416d435e | API ID `incident_lookup` · namespace `1544827` · base path `/api/1544827/incident_lookup` · Active · Global · Protection policy none · **Default ACLs** → *Scripted REST External Default* (REST_Endpoint, execute, no role; one of two platform ACLs by that name) |
| 2 | Scripted REST Resource (`sys_ws_operation`) | `By caller` | d30a70cb47601310ccb876a4416d43b1 | HTTP method **GET** · relative path `/by-caller/{caller_id}` · resource path `/api/1544827/incident_lookup/by-caller/{caller_id}` · *Requires authentication* ✓ · *Requires ACL authorization* ✓ (no resource-level ACL, so the API's Default ACL applies) · ES12 mode on · script = [`by-caller.js`](by-caller.js) |

Created 2026-11-18 (instance display time): API 09:47:00, resource 09:52:11.

Update set **Incident Lookup REST API v1.0.0** (`sys_update_set` 4d62f84f47201310ccb876a4416d4370, Global) set to Complete and exported at the end of the session (2026-11-19 02:03 IST) — 2 `sys_update_xml` rows (INSERT_OR_UPDATE × 2), 8,307 bytes: [`../export/incident-lookup-rest-api-v1.0.0-update-set.xml`](../export/incident-lookup-rest-api-v1.0.0-update-set.xml). Proof: [05](../proof/05-update-set-complete-2-records.jpg).

## The request, end to end

1. A client sends `GET https://dev410303.service-now.com/api/1544827/incident_lookup/by-caller/5137153cc611227c000bbd1bd8cd2005` with a session or basic-auth credentials.
2. *Requires authentication* rejects anonymous calls; *Requires ACL authorization* evaluates the Default ACL (**Scripted REST External Default** → pass for any logged-in user).
3. The platform matches the path to the **By caller** resource and runs its script with `request.pathParams.caller_id = "5137153c…"`.
4. The script: `gs.hasRole('itil')` (else 403) → 32-character check (else 400) → `GlideRecord('incident')`, `caller_id = id`, `active = true`, newest first → array of `{number, short_description, state, sys_id}`.
5. The returned object becomes the body, wrapped by the platform: `{"result": {"caller_id": …, "count": 6, "incidents": [...]}}` with `Content-Type: application/json`. See [`sample-response.json`](sample-response.json).

## Observed results (2026-11-18; 403 check 2026-11-19 IST)

| Call | Status | Body |
|---|---|---|
| `/by-caller/5137153cc611227c000bbd1bd8cd2005` (Fred Luddy) | 200 | `count: 6` — INC0010032, INC0000027, INC0000020, INC0000019, INC0000015, INC0000002 |
| `/by-caller/not-a-sysid` | 400 | `{"result":{"error":"caller_id must be a 32-character sys_id"}}` |
| `/by-caller/00000000000000000000000000000000` | 200 | `count: 0`, `incidents: []` |
| `/by-caller/5137153cc611227c000bbd1bd8cd2005` as **Abel Tuter** (`sys_user` 62826bf03710200044e0bfc8bcbe5df1 — active, no roles, impersonated via avatar → *Impersonate user*) | 403 Forbidden | `{"result":{"error":"itil role required"}}` — the script's own branch; after *End impersonation* the same call returned 200, `count: 6` again (proof [06](../proof/06-impersonating-abel-tuter-403.jpg)) |

## What is *not* in the set

The platform ACL the API references (ships with the instance), the REST API Explorer runs (nothing is persisted), and the incidents the API reads.
