# Records in this update set (9)

| # | Type | Name | Key fields |
|---|---|---|---|
| 1 | Catalog Item | `Request a Laptop` | `sc_cat_item` dbdccf24476cd310ccb876a4416d4390 · Application Global · Active ✓ · Short description *Order a laptop for a new or existing employee* · Process Engine → **Flow** `Service Catalog item request` (sys_hub_flow 30f3d26187e92300e0ef0cf888cb0b91, OOB) · Workflow empty · Fulfillment group empty |
| 2 | Catalog Items Catalog | `Service Catalog.Request a Laptop` | `sc_cat_item_catalog` — the item's link to the *Service Catalog* catalog (made by the Catalogs field) |
| 3 | Catalog Item Category | `Hardware.Request a Laptop` | `sc_cat_item_category` — the item's link to the *Hardware* category (made by the Category field) |
| 4 | Variable | `laptop_model` | `item_option_new` 9aad53a047ecd310ccb876a4416d43eb · Type **Select Box** · Question *Which laptop model?* · Mandatory ✓ · Order 100 |
| 5 | Question Choice | `Standard` | value `standard` · order 100 · question = #4 |
| 6 | Question Choice | `Developer` | value `developer` · order 200 · question = #4 |
| 7 | Question Choice | `Lightweight` | value `lightweight` · order 300 · question = #4 |
| 8 | Variable | `justification` | `item_option_new` 858f576447ecd310ccb876a4416d43c4 · Type **Multi Line Text** · Question *Why do you need it?* · Mandatory ✓ · Order 200 |
| 9 | Variable | `needed_by` | `item_option_new` ac402ba447ecd310ccb876a4416d4342 · Type **Date** · Question *When do you need it by?* · Mandatory ✗ · Order 300 |

## What one order produced (data, not in the set)

| Record | Table | Number | Final state |
|---|---|---|---|
| Request | `sc_request` | REQ0010001 | Closed Complete (closed by the flow 03:58:02 UTC) |
| Requested Item | `sc_req_item` | RITM0010001 | Closed Complete, stage Completed; variables Developer / "test 1" / 2026-11-16 stored via `sc_item_option_mtom` → `sc_item_option` |
| Approval | `sysapproval_approver` | — | approver Natasha Ingram (dept head of Finance) · ended *No Longer Required* because the RITM Approval field was set directly |
| Catalog Task 1 | `sc_task` | SCTASK0010001 | *Please fulfill this order* · Procurement · Closed Complete |
| Catalog Task 2 | `sc_task` | SCTASK0010003 | *Please deploy item to the user* · Field Services · Closed Complete |
| Flow run | `sys_flow_context` | 7962afa89fecd3107de9670664bfd9f0 | Complete, runtime 7,405 ms of engine time across the 17-minute lifecycle |

Second order REQ0010002 / RITM0010002 (optional date left blank): approved, SCTASK0010002 closed, SCTASK0010004 (deploy) still open.

## How the pieces hang together

1. **Order Now** → one `sc_request` + one `sc_req_item` per item in the cart; the RITM's `cat_item` points at #1 and its answers are copied into `sc_item_option` rows.
2. The item's Process Engine flow starts with the RITM as the trigger record (`flow_context` on the RITM points at the run).
3. **Ask for approval** → `sysapproval_approver` row for the department head; RITM stage *Dept. Head Approval*, approval *requested*.
4. Approved → **Create Catalog Task** (fulfilment, Procurement) → wait for it to close → **Create Catalog Task** (deployment, Field Services) → wait.
5. Last task closed → flow sets the RITM to Closed Complete; the platform's request logic closes the REQ when every line is complete.
