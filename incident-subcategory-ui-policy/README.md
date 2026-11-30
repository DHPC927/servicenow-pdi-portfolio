# Software incidents need a subcategory — a UI policy with *Reverse if false*, plus an onChange client script that clears the stale value

"Make a field required only when another field has a certain value" is the
bread-and-butter form rule in ServiceNow, and the interview question behind it
is always *UI policy or client script?* This build answers with both, each
doing the job it is for: a **UI policy** makes Subcategory visible and
mandatory when Category is Software and undoes that for any other category
(*Reverse if false*), and a four-line **onChange client script** on Category
clears whatever Subcategory held, so an old Software subcategory can never ride
along silently on a Hardware incident. Built 2026-11-19 (IST) on dev410303
(Australia, Patch 7), every click mine; tested on a new incident form.

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| UI policy | **Software incidents require a subcategory** · table `incident` · condition `Category is Software` · *Reverse if false* ✓ · *On load* ✓ · *Global* ✓ · order 100 |
| UI policy action | field **Subcategory** · Mandatory **True** · Visible **True** · Read only *Leave alone* (one action record carries both settings) |
| Client script | **Clear subcategory when category changes** · `incident` · onChange · field Category · UI Type All · [`src/clear-subcategory-on-category-change.js`](src/clear-subcategory-on-category-change.js) — skips load and an empty value, then `g_form.clearValue('subcategory')` |
| Tests | new incident form: Category **Software** → Subcategory appears with a red star, value *Email* chosen · Category **Hardware** → Subcategory row gone, value cleared (`g_form.getValue('subcategory') === ''`, `clearValue` fired exactly once) |
| Update set | **Incident Subcategory UI Policy v1.0.0** — Complete, 3 records, exported: [`export/incident-subcategory-ui-policy-v1.0.0-update-set.xml`](export/incident-subcategory-ui-policy-v1.0.0-update-set.xml) |

Record-by-record, with sys_ids: [`src/definition.md`](src/definition.md)

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Incident Subcategory UI Policy v1.0.0* (Global) → Submit and Make Current | — |
| System UI → UI Policies → New: Table *Incident*, Short description *Software incidents require a subcategory*, Active / Global / Reverse if false / On load all ticked; **When to Apply** → Conditions: *Category* **is** *Software* → right-click header → Save | [01](proof/01-ui-policy-form-condition.jpg) |
| UI Policy Actions related list → New: Field name *Subcategory*, Mandatory **True**, Visible **True**, Read only *Leave alone*, *Clear the field value* unticked → Submit | [02](proof/02-ui-policy-action-subcategory.jpg) |
| System Definition → Client Scripts → New: Name *Clear subcategory when category changes*, Table *Incident*, UI Type *All*, Type *onChange*, Field name *Category*, Global ✓, script pasted → Submit | [03](proof/03-client-script-onchange-category.jpg) |
| Incident → Create New: Category **Software**, Subcategory **Email** — field shown with the mandatory star | [04](proof/04-form-software-subcategory-mandatory.jpg) |
| Same form: Category **Hardware** — Subcategory row disappears, value cleared underneath | [05](proof/05-form-hardware-subcategory-hidden.jpg) |
| Update set → State **Complete** → Update → related link *Export to XML* (tooltip *Create a Retrieved Update Set for exporting*) → XML downloaded: 3 records, 9,530 bytes | [06](proof/06-update-set-complete-3-records.jpg) |

## What each piece does

- **The UI policy** is evaluated in the browser when the form loads and whenever a field changes. Its condition (`category=software`) decides *when*; its action decides *what* (Subcategory mandatory + visible). **Reverse if false** means the platform also applies the opposite (not mandatory, hidden) whenever the condition is false, so there is no second policy to write for the "undo".
- **The client script** runs on every change of Category. `isLoading` skips the form load (the UI policy already handles the loaded state), `newValue === ''` skips a blanked Category (nothing sensible to do), and otherwise `g_form.clearValue('subcategory')` empties the field.
- **Together on one change** (Software → Hardware): the script clears the value, the policy hides the field and drops the mandatory flag. Observed order on this release: the client script fires first, the UI policy after it (at the moment the script ran, Subcategory was still visible and mandatory with the old value).

## UI policy vs client script (when to use which)

| | UI policy | Client script |
|---|---|---|
| Written as | condition builder + action records (no code) | JavaScript (`onLoad`, `onChange`, `onSubmit`, `onCellEdit`) |
| Can do | mandatory / visible / read-only on fields, with an automatic reverse | anything `g_form` can do: set/clear values, messages, GlideAjax calls, block a submit |
| Runs | on form load and on every change, after client scripts | at its event only |
| Who can read it later | any admin, from the list | whoever reads JavaScript |
| Rule of thumb | first choice for field state | only for what a policy cannot express |
| Here | Subcategory mandatory + visible when Software, reversed otherwise | clear the stale Subcategory value on a category change |

## Things worth knowing

- **Visible = True plus Reverse if false hides the field for *every* other category.** Out of the box the incident form shows Subcategory for Hardware (CPU, Disk, Keyboard, Memory, Monitor, Mouse), Network and Database too. With this policy a Hardware incident has no Subcategory on the form at all — the test screenshot shows exactly that. The task asked for visible; the production-grade version is Visible *Leave alone* (only Mandatory toggles), or a second visibility rule on *Category is not empty*.
- **Subcategory is a dependent choice on Category** (`sys_dictionary` → *dependent* = category), so the platform reloads its list on every category change and drops a value that is not in the new list. Proven by stubbing `g_form.clearValue` to a no-op in the page: after Software/Email → Hardware the value was *still* empty. On this exact field the script is belt-and-braces; the pattern matters for fields that are not dependent (free text, references, dates).
- **A scriptless alternative exists**: a second UI policy with condition *Category is not Software* and an action on Subcategory with **Clear the field value** ticked. That checkbox only clears when the policy's condition is *true*, so the first policy's reverse cannot do it on its own.
- **One action record, two settings.** Mandatory and Visible are columns on the same `sys_ui_policy_action` row; "two actions" in the task wording is one record for one field.
- **UI policies and client scripts are form-only.** Neither runs for REST inserts, imports, background scripts or flows. For "Software incidents must have a subcategory" to hold everywhere, the server-side twin is a **Data Policy** (or a before Business Rule).
- **What is in the set**: the UI policy, its action, the client script. Not in it: the dictionary entry, the Subcategory choices, the form layout — all out-of-the-box.
- Earlier run-in with this machinery: Task 2's onSubmit script was dead code until the out-of-box policy *Fields set to mandatory for all states* was told to leave Short description alone (that folder's README has the story).
