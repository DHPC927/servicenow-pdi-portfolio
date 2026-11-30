# Incident Lookup — a Scripted REST API that returns a caller's active incidents as JSON

"How would another system pull data out of ServiceNow?" The answer I can now
show is a small read-only API I built by hand: one Scripted REST API, one GET
resource with a path parameter, one script. It is the server-side twin of my
Task 11 GlideAjax: the same incident query (`caller_id = X and active = true`),
but reachable over plain HTTP from outside the browser, and returning the rows,
not just a count. Built 2026-11-18 on dev410303 (Australia, Patch 7), every
click mine; tested in the REST API Explorer.

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| API | **Incident Lookup** · API ID `incident_lookup` · namespace `1544827` · base path `/api/1544827/incident_lookup` · Default ACL **Scripted REST External Default** (any authenticated user) |
| Resource | **By caller** · `GET /by-caller/{caller_id}` · *Requires authentication* ✓ · *Requires ACL authorization* ✓ |
| Script | [`src/by-caller.js`](src/by-caller.js) — `itil` role gate → 403; sys_id length check → 400; `GlideRecord('incident')` with `caller_id` + `addActiveQuery()`, newest first; returns `{ caller_id, count, incidents[] }` |
| Tests | Explorer, Fred Luddy (`5137153c…`) → **200 OK, count 6** · malformed id → **400** `caller_id must be a 32-character sys_id` · unknown sys_id → **200, count 0** · impersonating **Abel Tuter** (no roles) → **403** `itil role required` |
| Update set | **Incident Lookup REST API v1.0.0** — Complete, 2 records, exported: [`export/incident-lookup-rest-api-v1.0.0-update-set.xml`](export/incident-lookup-rest-api-v1.0.0-update-set.xml) |

Record-by-record, and a captured response: [`src/definition.md`](src/definition.md) · [`src/sample-response.json`](src/sample-response.json)

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Incident Lookup REST API v1.0.0* → Submit → Make This My Current Set | — |
| System Web Services → Scripted Web Services → Scripted REST APIs → New: Name *Incident Lookup*, API ID `incident_lookup` (auto; hyphens not allowed), **Default ACLs** (mandatory on this release) → *Scripted REST External Default* → Submit | [01](proof/01-api-definition-default-acl.jpg) |
| Resources related list → New: Name *By caller*, HTTP method GET, Relative path `/by-caller/{caller_id}`, paste the script → Submit | [02](proof/02-resource-by-caller-get-script.jpg) |
| Related link *Explore REST API* → Namespace 1544827 → By caller (GET) → `caller_id` = Fred Luddy's sys_id → **Send** | [04](proof/04-rest-api-explorer-request-setup.jpg) |
| **200 OK**, 424 ms, `"count": 6`, first row INC0010032 | [03](proof/03-rest-api-explorer-200-count-6.jpg) |
| Negative tests from the browser session: `/by-caller/not-a-sysid` → 400 with the error body; `/by-caller/000…000` → 200, `count: 0`, empty array | — |
| Update set → State **Complete** → Update → related link *Export to XML* (tooltip *Create a Retrieved Update Set for exporting*) → XML downloaded: 2 records, 8,307 bytes | [05](proof/05-update-set-complete-2-records.jpg) |
| Second pass, 2026-11-19: avatar → *Impersonate user* → **Abel Tuter** (active, zero roles) → same GET → **403 Forbidden**, `{"result":{"error":"itil role required"}}` → *End impersonation* → same GET → 200, count 6 | [06](proof/06-impersonating-abel-tuter-403.jpg) |

## What each piece does

- **The resource path** `/api/1544827/incident_lookup/by-caller/{caller_id}` — namespace + API ID form the base; the resource adds `/by-caller/`; the braces mark a **path parameter** the caller fills in. The script reads it as `request.pathParams.caller_id`.
- **The script** runs on the server with the calling user's session: checks the `itil` role, validates the id, runs the GlideRecord, and builds a plain JavaScript object.
- **The response body** is whatever the function **returns**. The platform serialises it to JSON and wraps it as `{"result": …}`; `response.setStatus()` sets the HTTP code when something is wrong.

## GlideAjax vs Scripted REST (the same query, two doors)

| | Task 11 — GlideAjax | This task — Scripted REST |
|---|---|---|
| Who calls it | a client script in the user's browser | any HTTP client (the explorer, curl, another system) |
| Transport | `xmlhttp.do`, XML answer | `/api/<ns>/<id>/…`, JSON |
| Security | execute ACL on the client-callable Script Include (`itil`) | *Requires authentication* + Default ACL (any user) + `gs.hasRole('itil')` in the script |
| Returns | one string (the count) | the rows (number, short description, state, sys_id) plus the count |
| Both | the same `GlideRecord`/`GlideAggregate` query on `incident`, run server-side | |

## Things worth knowing

- **Default ACLs is mandatory on this release.** The Scripted REST API form will not submit without at least one ACL of type *REST_Endpoint*. The platform ships **Scripted REST External Default** for exactly this; it only requires an authenticated session, so any role restriction has to come from elsewhere — here, from `gs.hasRole('itil')` in the script. The production-grade version is a path-based REST_Endpoint ACL (operation = the HTTP method, name = the resource path) carrying the `itil` role, so the gate lives in security config, not code.
- **API ID cannot contain a hyphen**, so the brief's `/incident-lookup` became `incident_lookup`; the resource path can carry hyphens (`/by-caller`).
- **Returning an object is enough** — no `response.setBody()` needed. Set a status first when returning an error.
- **The 403 branch was exercised by impersonation, in a second pass.** The explorer always sends *as me* (admin, who has `itil`), so it cannot show the refusal. Impersonating **Abel Tuter**, an active demo user with no roles at all, and repeating the GET gave **403** with the script's own body — which also proves the Default ACL let him through to the script, so the script line is the real gate. Impersonation is session-wide, so it was done as a separate pass after the explorer run, and ended straight after (admin → 200 again).
- **What is in the set**: the API definition and the resource. Not in it: the platform ACL it references (shipped), the explorer runs (nothing is stored), the incidents it reads.
