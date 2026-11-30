# Data model

Two custom tables in scope `x_1544827_loaner`.

## `equipment_item`
The loanable assets. 15 sample records across the categories.

| Field | Column | Type | Notes |
|---|---|---|---|
| Name | `name` | String | |
| Model | `model` | String | |
| Serial number | `serial_number` | String | |
| Category | `category` | Choice | `laptop`, `monitor`, `phone`, `accessory` |
| Status | `status` | Choice | `available`, `loaned`, `maintenance`, `retired` |
| Assigned to | `assigned_to` | Reference → `sys_user` | current holder |
| Notes | `notes` | String | |

## `loan_request`
A request to borrow an item. Auto-numbered `LNR000####`.

| Field | Column | Type | Notes |
|---|---|---|---|
| Number | `number` | Auto-number | prefix `LNR` via a `sys_number` record; default value `javascript:getNextObjNumberPadded();` |
| Requested for | `requested_for` | Reference → `sys_user` | **mandatory** |
| Item | `item` | Reference → `equipment_item` | reference-qualified to `status=available` on the catalog variable |
| Justification | `justification` | String | |
| Needed from | `needed_from` | Date | |
| Due back | `due_back` | Date | drives the overdue scan |
| State | `state` | Choice | see lifecycle below |
| Returned on | `returned_on` | Date | stamped automatically by a Business Rule |

### Loan state lifecycle
```
new ──▶ pending_approval ──▶ approved ──▶ issued ──▶ returned
                    │                        │
                    ▼                        ▼
                rejected                  overdue   (set by the nightly scan when past due_back)
```
Choice values: `new`, `pending_approval`, `approved`, `issued`, `returned`, `rejected`, `overdue`.

### Notes on the schema
- **Choice fields** are stored as `string` columns plus rows in `sys_choice`; the dictionary `choice` attribute controls whether a blank `-- None --` option is offered.
- **Auto-numbering** = a `number` field whose default calls `getNextObjNumberPadded()` + a `sys_number` record (prefix + digit count). Counters start at 1000, so the first record is `LNR0001001`.
