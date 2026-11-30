# Exports

Two artifacts, for two different jobs.

| File | What it is | Use it to |
|---|---|---|
| `equipment-loaner-tracker-v1.0.0-update-set.xml` | Native ServiceNow Update Set (`<unload>` wrapper: 1 `sys_remote_update_set` + 118 `sys_update_xml` records), produced by *Publish to Update Set* on the application record | **Install the app** on any ServiceNow instance |
| `app-data-snapshot.json` | REST snapshot of every record in the application scope, plus the sample data | **Read the app** without an instance — diff it, grep it, review it |

## Importing the update set

1. **System Update Sets → Retrieved Update Sets**
2. **Import Update Set from XML** → upload `equipment-loaner-tracker-v1.0.0-update-set.xml`
3. Open the retrieved set → **Preview Update Set** → resolve anything flagged
4. **Commit Update Set**

The set includes the demo data (15 equipment items, sample loan requests in mixed states) so the app is explorable immediately after commit.

### One manual step after import

The nightly scan posts to Slack via an incoming webhook whose URL lives in the private system property `x_1544827_loaner.slack_webhook`. **That value is redacted in this export** — the property arrives with the placeholder `REDACTED_SET_THIS_PROPERTY_BY_HAND_AFTER_IMPORT`.

To re-enable Slack alerts, set the property to your own webhook URL (**System Properties**, or `sys_properties.list`). Leave it as-is and the scan still runs correctly — the job's `try/catch` logs the failed post and carries on, which is the intended behaviour when Slack is unreachable.

### Why the redaction is manual — a real finding

The property is flagged **Private = true**, and the received wisdom is that private system properties don't travel in update sets. **On this release that turned out to be false for application publishing:** *Publish to Update Set* packaged the property *with its live value*, and the secret would have shipped in this XML had it not been checked.

So the redaction here was a deliberate step, not something the platform did. Two takeaways:

- **Verify exports, don't trust the flag.** `grep` your update set for the secret before it leaves the instance. Cheap check, unbounded downside if you skip it.
- **A private property is the wrong home for a secret in production.** The right one is a **Connection & Credential alias**, so the value sits in the credential store and is never a field on a configuration record that something might package up. A private property is a reasonable demo shortcut — but only if you know what it does and doesn't protect.

## Sample data note

Two records look wrong on purpose — they exist so the nightly data-hygiene scan has something to find:

- Loan **LNR0001004** is **Overdue** (due back in the past).
- **Dell WD22TB4 Dock** is **retired but still assigned** to a user.

Both are intentional demo fixtures, not bugs.
