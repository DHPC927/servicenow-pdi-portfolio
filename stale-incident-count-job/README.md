# Daily scheduled job — count incidents open more than 30 days

A Scheduled Script Execution that runs once a day, counts the incidents that are
still active but were opened more than 30 days ago, and writes one `gs.info`
line. Built 2026-10-30 on dev410303, every click mine; run once by hand with
**Execute Now** and the number cross-checked against the list.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Record | **Count stale incidents (open > 30 days)** — `sysauto_script`, Global, Active |
| Schedule | Daily, 18:00 Canada/Pacific (stored as 02:00 UTC) |
| Run as | System Administrator |
| Result | `[Stale incidents] open more than 30 days: 40` |
| Backup | **the record's own XML** — see *Why there is no update set export* |

Script: [`src/count-stale-incidents.js`](src/count-stale-incidents.js)

```javascript
var ga = new GlideAggregate('incident');
ga.addQuery('active', true);
ga.addQuery('opened_at', '<', gs.daysAgo(30));
ga.addAggregate('COUNT');
ga.query();

var count = 0;
if (ga.next()) {
    count = parseInt(ga.getAggregate('COUNT'), 10);
}
gs.info('[Stale incidents] open more than 30 days: ' + count);
```

`GlideAggregate` with `COUNT` asks the database for one number instead of
pulling 40 records to count them in script. `gs.daysAgo(30)` builds the cut-off
date in the server's own format. `parseInt` turns the aggregate's string into a
number before it is logged.

## Test

| Step | What happened | Proof |
|---|---|---|
| Created via System Definition → Scheduled Jobs → New → *Automatically run a script of your choosing* | Job form, Run = Daily | [00](proof/00-automation-creator-interceptor.jpg) |
| **Execute Now** on the job form | System Log line `[Stale incidents] open more than 30 days: 40`, source `*** Script` | [01](proof/01-execute-now-system-log-count-40.jpg) |
| Cross-check: incident list filtered Active = true and Opened before 2026-10-01 | **40** rows | [02](proof/02-list-cross-check-40-rows.jpg) |

Two independent routes (the aggregate in script, the list UI's own filter) agree
on 40, so the number means something.

## Scheduled job vs business rule

| | Business rule | Scheduled job |
|---|---|---|
| What starts it | A record being inserted / updated / deleted / queried | The clock (or Execute Now) |
| What it sees | `current` and `previous` — the one record being saved | Nothing handed to it; it queries for its own data |
| How many records | One at a time, in the save | Any number, in bulk |
| Runs as | The user doing the save | The job's **Run as** user |
| Good for | Reacting to a change the moment it happens | Sweeps, reports, clean-ups, anything "every night at…" |

One line: *a business rule reacts to a change; a scheduled job runs on a
timetable and has to go and find its own data.*

## Why there is no update set export

An update set was created and made current before building
(**Stale Incident Count Job v1.0.0**), and it never captured the job. On this
release `sysauto_script` carries the dictionary attribute `update_synch=false`,
so Scheduled Script Executions are not tracked by update sets at all. The set
ended up holding two unrelated background records the platform wrote while it
was current, and nothing of mine.

The backup here is therefore the record itself:
[`export/count-stale-incidents-job-record.xml`](export/count-stale-incidents-job-record.xml)
(form context menu → Export → XML). Restore with *Import XML* on the
`sysauto_script` list. Note the time fields inside it are UTC
(`run_time` 02:00 = 18:00 Pacific).

## Verification notes

- `gs.info` from a scheduled job lands in **System Log → All** with source `*** Script`, not under the job's own name; search the Message column with a `*` prefix (`*Stale incidents`).
- **Execute Now** creates a one-off `sys_trigger` row that runs within seconds and then disappears; the first click from the list view produced nothing, the second from the job form worked.
