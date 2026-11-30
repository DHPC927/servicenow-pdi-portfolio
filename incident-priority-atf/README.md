# Incident Priority Tests — an ATF suite that proves the priority business rule

"How do you know your customisation still works after an upgrade?" The honest
answer is a test you can re-run. This task puts one on the business rule I
built on 22 Oct, **Priority from urgency and impact** (before insert/update on
`incident`, order 300): an Automated Test Framework (ATF) suite with two tests,
each one inserting an incident on the server and reading the priority back.
Built 2026-11-11 on dev410303 (Australia, Patch 7), every click mine.

| | |
|---|---|
| Instance | dev410303.service-now.com (Global scope) |
| Under test | Business rule **Priority from urgency and impact** (`sys_script` 729bbdda47c81310ccb876a4416d439f) — the 3×3 ITIL matrix, with the OOB *Priority Lookup* data lookup switched off (see [priority-matrix-br](../priority-matrix-br/)) |
| Suite | **Incident Priority Tests** — two tests, execution order 1 and 2 |
| Test 1 | **P1 from Impact 1 Urgency 1** — Record Insert (impact 1, urgency 1) → Record Validation (priority = 1 - Critical) |
| Test 2 | **P5 from Impact 3 Urgency 3** — Record Insert (impact 3, urgency 3) → Record Validation (priority = 5 - Planning) |
| Result | **TES0001001 — Success, 2 passed / 0 failed, 5 seconds** (P1 test 1 s, P5 test 1 s) |
| Update set | **Incident Priority ATF v1.0.0** — Complete, 9 records, exported: [`export/incident-priority-atf-v1.0.0-update-set.xml`](export/incident-priority-atf-v1.0.0-update-set.xml) |

No scripts in this one; ATF tests are records, not code. Record-by-record,
including how the instance stores each step's inputs: [`src/definition.md`](src/definition.md)

## Why the second test is the interesting one

The out-of-box priority lookup maps impact 3 + urgency 3 to **4 - Low**. The
standard ITIL matrix, and my rule, map it to **5 - Planning**. That is the one
cell where the two disagree, so a green result on test 2 is not "priority got
set" — it is "*my* rule set it". Test 1 alone would pass on a stock instance.

## Build

| Step | Proof |
|---|---|
| Local Update Sets → New → *Incident Priority ATF v1.0.0* → Submit → Make This My Current Set | [08](proof/08-update-set-complete-9-records.jpg) |
| Automated Test Framework → Administration → Properties: *Enable test/test suite execution* was already **Yes** (it ships as No so nobody runs tests on production) | — |
| Automated Test Framework → Suites → New: *Incident Priority Tests* | [07](proof/07-suite-with-two-tests.jpg) |
| Automated Test Framework → Tests → New: *P1 from Impact 1 Urgency 1* | [02](proof/02-test-p1-with-two-steps.jpg) |
| Add Test Step → Server → **Record Insert**: table Incident; field values Impact *1 - High*, Urgency *1 - High*, Short description *ATF: P1 from impact 1 urgency 1*; assert *Record successfully inserted* | [03](proof/03-step1-record-insert-impact1-urgency1.jpg) |
| Add Test Step → Server → **Record Validation**: table Incident; Record = *Step 1: Record Insert → Record*; field values Priority *is* *1 - Critical*; assert **Record successfully validated** (it had saved as *Record not found* first — fixed) | [04](proof/04-step2-record-validation-priority1.jpg) |
| **Run Test** → green in 5 s. The incident it inserted was rolled back afterwards; the table shows no trace | — |
| **Copy Test** → *P5 from Impact 3 Urgency 3*; step 1 values → Impact *3 - Low*, Urgency *3 - Low*; step 2 → Priority *5 - Planning* | [05](proof/05-test-p5-with-two-steps.jpg) · [06](proof/06-step2-record-validation-priority5.jpg) |
| Suite → Test Suite Tests → New ×2 (order 1, order 2) → **Run Test Suite** | [07](proof/07-suite-with-two-tests.jpg) · [01](proof/01-suite-result-tes0001001-2-passed.jpg) |
| Clean-up: deleted a stray *…copy* test (Copy Test had been clicked twice), then deleted its three DELETE rows and the captured `sn_atf.runner.enabled` property from Customer Updates; set State **Complete**; *Create a Retrieved Update Set for exporting* | [08](proof/08-update-set-complete-9-records.jpg) |

## What the instance recorded (instance display time, 2026-11-11)

| Time | Event |
|---|---|
| 07:50:29 | Update set created |
| 07:54:43 | Suite *Incident Priority Tests* created |
| 07:56:10 | Test *P1 from Impact 1 Urgency 1* created |
| 08:08:46 → 08:08:51 | First solo run of test 1 — **Success**, both steps |
| 08:42:46 / 08:43:09 | Copy Test ×2 → stray copy (deleted later) and *P5 from Impact 3 Urgency 3* |
| 09:01:02 → 09:01:07 | **TES0001001** suite run — test 1 Success (09:01:04–05), test 2 Success (09:01:06–07) |

Each run's Record Insert reported a fresh incident sys_id
(`2eabacf8…`, `9fab203c…`); none of them exist afterwards. ATF rolls back
everything a test creates once the test ends.

## Things worth knowing

- **Both steps are server steps**, so no Client Test Runner browser tab was needed. Form steps (Open a New Form, Set Field Values, Submit a Form) would need one.
- **The names on this release**: what the brief called "Create a Record" is **Record Insert**; "Assert Field Values" is **Record Validation** with assert type **Record successfully validated**. Record Validation's *Field values* box only appears once that assert type is chosen — with *Record not found* it is hidden.
- **Step 2 points at step 1's output, not at a sys_id.** The instance stores it as `{{step['<step-1 sys_id>'].record_id}}`. That is why Copy Test keeps working: the copy's step 2 points at the copy's own step 1.
- **ATF rollback** is the reason a test can run a thousand times without littering the incident table.
- **The run property is private.** `sn_atf.runner.enabled` says so on its own form — it never moves in an update set — yet one Save on the Properties page with nothing changed still dropped a *System Property* row into my current set. Deleted from Customer Updates before export.
- **A deleted record stays in the set as a DELETE row.** Deleting the stray copy turned its three INSERT_OR_UPDATE rows into DELETEs; they would have told a target instance to delete records it never had. Removed, so the export carries only the 9 records that matter.
- **What is in the set**: the suite, two tests, four steps, two suite-test links. Not in it: the runs and results (data), the property, the business rule (already in its own set from 23 Oct).
