# onSubmit Client Script — require Short description on Incident

A form-level **onSubmit** client script that refuses to save an incident whose
Short description is empty *or whitespace-only*. Built 2026-10-28 on dev410303,
every step by hand.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Record | Client Script **Require short description** (`sys_script_client`) |
| Table / Type | `incident` / **onSubmit** |
| UI Type | All |
| Scope | Global · Isolate script ✅ (strict mode — `g_form` API only) |
| Update set | **Short Description Required Client Script v1.0.0** (Complete, exported) |

Source: [`src/require-short-description.js`](src/require-short-description.js)

```javascript
function onSubmit() {
    jslog('[My client script] onSubmit started');
    var shortDesc = g_form.getValue('short_description');
    if (shortDesc.trim() === '') {
        g_form.addErrorMessage('[My client script] Short description is required - please describe the issue before submitting.');
        g_form.showFieldMsg('short_description', 'Tell us what is wrong, in one line.', 'error');
        return false;   // this is what stops the submit
    }
    g_form.hideFieldMsg('short_description', true);
    return true;
}
```

`return false` is the whole mechanism — an onSubmit script that returns false
cancels the save. The `[My client script]` prefix is deliberate: it is the
fingerprint that tells my message apart from the platform's.

## What happened the first time: the script was dead code

Built correctly, the script changed nothing. Submitting with an empty Short
description produced the platform's banner — *"The following mandatory fields are
not filled in: Short description"* — and my message never appeared.

**Mandatory-field validation runs before onSubmit client scripts.** If a mandatory
field is empty the platform aborts the submit and never calls `onSubmit()`. An
onSubmit script that duplicates a mandatory field can never execute.

### Proving the script could run at all

Inverted the condition on purpose (`!== ''` → block when the field *is* filled, with
a banner reading *I RAN*). Typed text, submitted → banner appeared. So the script
loads and executes; it was simply never reached in the empty case. Same trick as the
priority Business Rule: when your correct output is indistinguishable from the
platform's, make it wrong on purpose.

### Finding who owned the field

Not the dictionary: `task.short_description` has `mandatory = false` and there is no
Dictionary Override for incident — a Dictionary Override would have changed nothing.
The owner was the out-of-box **UI Policy "Fields set to mandatory for all states"**
(incident, Global, 2016, *no condition*, on load) with two actions:
`caller_id` → Mandatory True and `short_description` → Mandatory True.

### The fix (surgical, reversible, in the update set)

That policy's **`short_description` action → Mandatory = *Leave alone***. The policy
stays active, Caller stays mandatory, one dropdown changed. Reverse = set it back
to True.

## Tests (all by hand, in the classic form, Caller = Abel Tuter)

| # | Short description | Result |
|---|---|---|
| 1 | empty → Submit | blocked — `[My client script]` banner + field message ([proof](proof/01-empty-blocked.jpg)) |
| 2 | three spaces → Submit | blocked, same banner (looks identical on screen; `.trim()` is what catches it) |
| 3 | `Laptop will not power on` → Submit | saved as **INC0010021** |
| 4 | reopen, clear the field → Update | blocked, record unchanged ([proof](proof/04-update-blocked.jpg)) |

Before/after pair for the lesson: with the UI policy action on True the empty submit
shows the platform's wording and the JavaScript Log stays silent; with it on Leave
alone the same submit shows my banner.

## Lessons

- Mandatory validation precedes onSubmit — a script duplicating a mandatory field
  never runs. Find what already owns a behaviour *before* writing logic (third time
  on this instance: Data Lookup #66, Priority UI policy #71, this).
- A client script is UX, not enforcement: a REST insert or an import set bypasses it
  entirely. Server-side (dictionary, Business Rule, ACL) is the integrity layer.
- Configure before code: in real life keep the UI policy. A client script earns its
  place only for logic a policy can't express (here: rejecting whitespace-only).
- Leaving a test version live is the easiest way to "break" a working script — read
  the record back before concluding anything.

## Export

[`export/short-description-client-script-v1.0.0-update-set.xml`](export/short-description-client-script-v1.0.0-update-set.xml)
— native Update Set XML (set marked Complete and exported 2026-10-28; 2 records: the
client script and the UI policy action with `mandatory=ignore`). Verified by parsing
the XML, secret-scanned clean (7 patterns, 0 hits). Re-import: System Update Sets →
Retrieved Update Sets → *Import Update Set from XML* → Preview → Commit. On this
release the local set's related link is *Create a Retrieved Update Set for exporting*
first, then *Export to XML* appears.
