# Business Rule — Priority from urgency and impact

A `before` business rule on the **incident** table that derives `priority` from the
standard ITIL 3x3 urgency/impact matrix.

| | | |
|---|---|---|
| Instance | dev410303.service-now.com | |
| Table | `incident` | |
| When | `before` | Insert ✅ Update ✅ |
| Order | 300 | |
| Scope | Global | |

## The interesting part

Incident already derives priority out of the box, so a *correct* rule here is
invisible — it produces the same answer the platform already produces. The only
way to prove it runs is to make it produce a **deliberately wrong** answer.

Doing that exposed the real problem: the rule fired (`[Priority Matrix] fired for
11 -> priority 5` in the syslog) but the saved record still read `1 - Critical`.

Cause: the Data Lookup Definition **"Priority Lookup"** (`dl_definition`,
source_table `incident`, matcher_table `dl_u_priority`, run_on_insert + run_on_update
true). The Data Lookup engine is **not** a business rule — no `sys_script` record
references it — so it is not in the business-rule order chain and runs *after* every
`before` rule. No Order value can beat it. Deactivating that definition hands the
field to this rule.

## Bonus finding

The out-of-box `dl_u_priority` matrix and the standard ITIL matrix disagree on one cell:

| impact + urgency | OOB lookup | this rule / ITIL |
|---|---|---|
| 3 - Low + 3 - Low | 4 - Low | **5 - Planning** |

That cell is a permanent test of which engine is in control — no broken code needed.

## Verification (2026-10-22)

All nine combinations created via the Table API (REST inserts run the full engine,
business rules included) and read back by display value:

```
PASS  urgency 1 + impact 1  ->  1 - Critical    [INC0010005]
PASS  urgency 1 + impact 2  ->  2 - High        [INC0010006]
PASS  urgency 1 + impact 3  ->  3 - Moderate    [INC0010007]
PASS  urgency 2 + impact 1  ->  2 - High        [INC0010008]
PASS  urgency 2 + impact 2  ->  3 - Moderate    [INC0010009]
PASS  urgency 2 + impact 3  ->  4 - Low         [INC0010010]
PASS  urgency 3 + impact 1  ->  3 - Moderate    [INC0010011]
PASS  urgency 3 + impact 2  ->  4 - Low         [INC0010012]
PASS  urgency 3 + impact 3  ->  5 - Planning    [INC0010013]
```

Update path also verified: INC0010013 flipped to urgency 1 + impact 1 → `1 - Critical`.

## Backup / restore

`export/priority-matrix-br-v1.0.0-update-set.xml` — native re-importable Update Set
(2 records: the business rule, and the deactivation of the `Priority Lookup` data
lookup definition).

Both records matter. Importing the rule **without** the lookup deactivation
reproduces the original bug — the rule runs, logs correctly, and its value is
silently overwritten.

Restore: System Update Sets → Retrieved Update Sets → Import Update Set from XML →
Preview → Commit.

Verified on export (2026-10-23): carries `<order>300</order>`, `<when>before</when>`,
matrix cell `'33': 5`, `setValue`, and `<active>false</active>` on the lookup.
Secret-scanned clean.
