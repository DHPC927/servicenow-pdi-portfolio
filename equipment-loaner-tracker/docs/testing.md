# Testing — Automated Test Framework (ATF)

The app ships with an ATF **regression suite** ("Equipment Loaner Tracker — regression suite"). Beyond catching regressions during development, an ATF suite doubles as an **upgrade smoke pack**: run it after a platform upgrade to confirm the app's core behaviour still holds.

## The suite

| # | Test | Type | What it asserts | Source |
|---|---|---|---|---|
| 1 | Block double-loan of unavailable item | Server-side (Run Server Side Script) | Inserting a loan for a non-`available` item is aborted by the Business Rule | [block_double_loan.server.js](../src/atf/block_double_loan.server.js) |
| 2 | Users see only own loans, managers see all | Impersonation + server-side | Row-level read ACL: a base user reads only their own loans; a manager reads all | [access_control.server.js](../src/atf/access_control.server.js) |
| 3 | Loan request requires "Requested for" | Client / UI | The new-loan form marks `requested_for` mandatory | *Open a New Form → Field State Validation* |
| 4 | Catalog: order Request Equipment | Client / UI | The catalog item can be ordered end-to-end: open it, fill all four mandatory variables, submit, and the order succeeds | *Open a Catalog Item → Set Variable Values → Order Catalog Item* |

Tests 1 and 2 run **headless** (no browser needed); tests 3 and 4 run through the ATF **Client Test Runner** in a real browser. All four pass — the suite result records 4 passed / 0 failed / 0 errors in about 35 seconds — and ATF automatically rolls back any records created during a run.

## The break → red → fix → green demonstration

The most useful thing a test can do is fail when it should. To show the suite actually guards the business logic:

1. **Green** — with the "Block loan of unavailable item" Business Rule active, test #1 passes.
2. **Break it** — deactivate the Business Rule.
3. **Red** — re-run test #1: it now **fails** ("Failed at 100%"), because a loan for an unavailable item was allowed through. The regression is caught.
4. **Fix it** — re-activate the Business Rule.
5. **Green** — re-run: passing again.

*(Screenshots of the green → red → green run history are in [`../images/`](../images).)*

## A note on impersonation in scoped apps
`GlideImpersonate` is not permitted inside a scoped application, so test #2 uses the native ATF **Impersonate** step (approver `alex.user`, then `morgan.manager`). The server-side assertion steps that follow run **as** the impersonated user, so `GlideRecordSecure` enforces exactly that user's ACLs — which is what makes it a genuine access-control test rather than an admin reading everything.

## Building the catalog test — the bit that isn't obvious
Test 4 took three attempts, and the lesson is worth recording. An "Open a Catalog Item" step takes only the item — it has no variable editor, so there is nowhere on it to supply the answers the form demands. The variables belong to a **separate `Set Variable Values` step** (category *Service Catalog*), inserted between opening the item and ordering it.

Then it still failed with *"Validations failed. Order Now was unsuccessful"* — because the item has **four** mandatory variables, not the two that are obvious on screen: `equipment` and `justification` sit on the item itself, and `needed_from` and `due_back` come in through the **Loan Period variable set**. A variable set's variables are just as mandatory as the item's own, and it's easy to count only the ones you defined directly. Filling all four made it pass.

One practical trap: the equipment variable has to reference an item whose status genuinely is *Available*, otherwise the availability check and the Business Rule block the order **correctly** and the test goes red for a reason that has nothing to do with the thing being tested.
