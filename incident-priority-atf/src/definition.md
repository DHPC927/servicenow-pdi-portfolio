# Records in this update set (9)

ATF tests are records, not scripts. This is the whole suite as the instance stores it.

| # | Type | Name | sys_id | Key fields |
|---|---|---|---|---|
| 1 | Test Suite | `Incident Priority Tests` | 8b5c543047a41710ccb876a4416d4371 | Active · Global · description *Proves the Priority from urgency and impact business rule on incident* |
| 2 | Test | `P1 from Impact 1 Urgency 1` | 7ebc507047a41710ccb876a4416d43f9 | Active · *Fail on server error* ✓ |
| 3 | Test Step | Record Insert (test 2, order 1) | 3e3d10b047a41710ccb876a4416d43bd | `table=incident` · `field_values=impact=1^urgency=1^short_description=ATF: P1 from impact 1 urgency 1^EQ` · `assert_type=record_successfully_inserted` · `enforce_security=1` |
| 4 | Test Step | Record Validation (test 2, order 2) | 8c0e5cb047a41710ccb876a4416d436d | `table=incident` · `record_id={{step['3e3d10b047a41710ccb876a4416d43bd'].record_id}}` · `field_values=priority=1^EQ` · `assert_type=record_validated` · timeout 5 s |
| 5 | Test | `P5 from Impact 3 Urgency 3` | cc97e8b847a41710ccb876a4416d4322 | Active · *Copied from* the P1 test · *Fail on server error* ✓ |
| 6 | Test Step | Record Insert (test 5, order 1) | c897e8b847a41710ccb876a4416d4329 | `field_values=impact=3^urgency=3^short_description=ATF: P5 from impact 3 urgency 3^EQ` · assert record successfully inserted |
| 7 | Test Step | Record Validation (test 5, order 2) | 5c97683447e41710ccb876a4416d43ed | `record_id={{step['c897e8b847a41710ccb876a4416d4329'].record_id}}` · `field_values=priority=5^EQ` · assert record validated |
| 8 | Test Suite Test | suite → P1 test | 64ea28b847e41710ccb876a4416d4308 | execution order 1 · abort on failure false |
| 9 | Test Suite Test | suite → P5 test | 936ba4f847e41710ccb876a4416d43ed | execution order 2 · abort on failure false |

Step inputs live in `sys_variable_value` rows keyed on the step's sys_id; the
field values are an encoded query (`impact=1^urgency=1^…^EQ`), and the link
from step 2 back to step 1 is a template, `{{step['<sys_id>'].record_id}}`,
resolved at run time. That template is why *Copy Test* produced a working copy:
the copied step 2 points at the copied step 1.

## What one suite run produced (not in the set — results are data)

| Record | Value |
|---|---|
| Suite result | **TES0001001** (`sys_atf_test_suite_result` 16ab6cf847e41710ccb876a4416d43ee) — Success, 2 passed, 0 failed, 0 errors, 0 skipped, 5 s |
| Test result 1 | `sys_atf_test_result` 92ab6cf847e41710ccb876a4416d43f4 — P1 test, Success, 1 s; Record Insert → sys_id `2eabacf8…`; Record Validation → "Successfully validated record … in table 'incident'" |
| Test result 2 | `sys_atf_test_result` 9aabacf847e41710ccb876a4416d434e — P5 test, Success, 1 s; Record Insert → sys_id `9fab203c…`; Record Validation → validated |
| The incidents | gone — ATF rolled both back when their tests finished |

## How the pieces hang together

1. **Suite** owns an ordered list of tests (the two *Test Suite Test* rows) and gives one combined result.
2. **Test** owns ordered steps and a pass/fail. *Fail on server error* means a `gs.error` during the run also fails it.
3. **Record Insert** (server) builds a `GlideRecord` on the table, sets the field values, inserts — the before business rule fires exactly as it would for a user — and publishes the new sys_id as its *Record* output.
4. **Record Validation** (server) reads that record back with the field-values condition appended; *Record successfully validated* passes when exactly that record matches.
5. **Rollback**: ATF tracks every insert a test makes and deletes it at the end of the test.

## What is *not* in the set

The business rule under test (already in *Priority Matrix BR v1.0.0*, 23 Oct),
the runs and results, and the `sn_atf.runner.enabled` property (private; the
row it left behind was deleted before export).
