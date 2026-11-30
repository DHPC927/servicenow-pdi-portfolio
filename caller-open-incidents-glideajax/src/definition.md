# Records in this update set (4)

| # | Type | Name | Key fields |
|---|---|---|---|
| 1 | Script Include | `CallerOpenIncidentsAjax` | Application Global · API name `global.CallerOpenIncidentsAjax` · **Glide AJAX enabled** ✓ (the field the old UI called *Client callable*) · Mobile callable ✗ · Accessible from: this application scope only · Active ✓ · script: [`script-include.js`](script-include.js) |
| 2 | Access Control | `CallerOpenIncidentsAjax` | type `client_callable_script_include` · operation **execute** · Allow · Admin overrides ✓ — created by the *Select a user role* dialog on Submit |
| 3 | Access Roles | `CallerOpenIncidentsAjax.itil` | the role row of #2: **itil** |
| 4 | Client Script | `Show caller open incident count` | table `incident` · type **onChange** · field **caller_id** · UI Type Desktop · Global ✓ · Isolate script ✓ · script: [`client-script.js`](client-script.js) |

## The round trip

1. User picks a Caller → `onChange` fires with `newValue` = the caller's sys_id (guarded: not on form load, not when cleared).
2. `new GlideAjax('CallerOpenIncidentsAjax')` + `sysparm_name=getOpenCount` + `sysparm_caller_id` → asynchronous POST to `xmlhttp.do`.
3. The execute ACL checks the session has `itil` (admin overrides), then `AbstractAjaxProcessor` runs `getOpenCount()`.
4. `GlideAggregate` asks the database for one COUNT row: `caller_id = <id> AND active = true`.
5. The method returns a string; `getXMLAnswer`'s callback gets it as `answer` and `g_form.addInfoMessage` shows it.

## What is *not* in the set

Nothing else was changed. The test form (INC0010031) was never saved; the number was consumed by the form and discarded.
