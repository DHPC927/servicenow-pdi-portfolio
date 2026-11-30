# GlideAjax by hand — caller's open-incident count on the Incident form

"How does a client script get data from the server?" is a question every ServiceNow developer should be able to answer.
This task answers it with the smallest honest example: pick a **Caller** on an
incident and the form tells you how many open incidents that person already
has. One client-callable Script Include does the counting on the server, one
`onChange` client script asks it through GlideAjax. Built and tested
2026-11-05 on dev410303, every click mine.

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| Server side | Script Include **`CallerOpenIncidentsAjax`** · Glide AJAX enabled · `getOpenCount()` = GlideAggregate COUNT of `caller_id = X AND active = true` |
| Access | execute ACL `CallerOpenIncidentsAjax` (type client_callable_script_include) · role **itil** · admin overrides |
| Client side | Client Script **Show caller open incident count** · `incident` · onChange · field *Caller* · `GlideAjax` + `getXMLAnswer` → `g_form.addInfoMessage` |
| Update set | **Caller Open Incidents GlideAjax v1.0.0** — Complete, exported: [`export/caller-open-incidents-glideajax-v1.0.0-update-set.xml`](export/caller-open-incidents-glideajax-v1.0.0-update-set.xml) (4 records: Script Include, Access Control, Access Roles, Client Script) |

Source: [`src/script-include.js`](src/script-include.js) · [`src/client-script.js`](src/client-script.js) · record-by-record: [`src/definition.md`](src/definition.md)

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Caller Open Incidents GlideAjax v1.0.0* → Submit and Make Current | [06](proof/06-update-set-complete-4-records.jpg) |
| System Definition → Script Includes → New: Name `CallerOpenIncidentsAjax`, untick **Mobile callable**, tick **Glide AJAX enabled** (the template flips from `AbstractMobileCallableInclude` to `AbstractAjaxProcessor`), paste the script | [02](proof/02-script-include-record.jpg) |
| Submit → *Select a user role for Access Control on this Client Callable Script Include* → pick **itil** → OK (creates the execute ACL + role row) | [01](proof/01-script-include-role-prompt.jpg) |
| System Definition → Client Scripts → New: Name, Table Incident, Type onChange, Field name Caller, paste the script → Submit | [05](proof/05-client-script-record.jpg) |
| Incident → Create New → Caller **Fred Luddy** → blue message *This caller already has 5 open incident(s).* | [03](proof/03-test-fred-luddy-5-open.jpg) |
| Change Caller to **Joe Employee** → message updates to **7** | [04](proof/04-test-joe-employee-7-open.jpg) |
| Back arrow, discard the test form; update set → State Complete → Export to XML | [06](proof/06-update-set-complete-4-records.jpg) |

## Test results

| Caller picked | Server count by REST (`active=true^caller_id=…`) | Message on the form |
|---|---|---|
| Fred Luddy | 5 | *This caller already has 5 open incident(s).* |
| Joe Employee | 7 | *This caller already has 7 open incident(s).* |

The REST count was taken independently, before the test, from the same
instance; the form agreed both times, and the number changed with the caller,
so it is live, not cached. The red message under the blue one in both
screenshots is my own earlier onSubmit client script (Short description
required) doing its job on an empty form — expected.

## Things worth knowing

- **The browser never queries the database.** The client script only knows the
  caller's sys_id; the count happens in `getOpenCount()` on the server, where
  ACLs and roles apply. Anything in a client script is visible and editable by
  the user, so the decision logic stays server-side.
- **Asynchronous, with a callback.** `getXMLAnswer(function(answer){…})`
  returns immediately and the form stays usable; the message appears when the
  server answers. `getXMLWait()` would freeze the browser and is not allowed
  in scoped apps or isolated scripts.
- **`sysparm_name` is the method, every other `sysparm_*` is yours.** The
  client sets `sysparm_caller_id`; the server reads it with
  `this.getParameter('sysparm_caller_id')`. Return a string — `String(count)` —
  because the answer travels as XML text.
- **GlideAggregate, not GlideRecord + getRowCount.** One COUNT row from the
  database instead of loading every incident into memory to count them.
- **Guards matter.** `isLoading` stops it firing on every form open;
  `newValue === ''` stops it when the caller is cleared; the server returns
  `'0'` if no id arrived.
- **Client-callable is a security decision, and this release says so out loud.**
  The old *Client callable* checkbox is now **Glide AJAX enabled**, and saving
  one opens a *Select a user role* dialog that creates an execute ACL of type
  `client_callable_script_include`. Without it any logged-in browser could call
  the method. I gave it `itil` (the fulfiller role); admin overrides.
- **Mobile callable is a different box.** It is ticked by default on the new
  form and rewrites the template to `AbstractMobileCallableInclude`; untick it
  unless the mobile app needs the class.
- **`g_form.clearMessages()` before `addInfoMessage`** so changing the caller
  twice replaces the message instead of stacking two.

## Build notes

Notes from the build (kept in the private working repo) #93–94.
