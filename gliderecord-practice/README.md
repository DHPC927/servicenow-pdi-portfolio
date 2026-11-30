# GlideRecord practice — incident queries

Server-side GlideRecord practice on PDI **dev410303** (2026-10-20), saved as the Global-scope
Fix Script **"GlideRecord practice - incident queries"**.

| # | Technique | What it shows | Result on this instance |
|---|---|---|---|
| 1 | `addQuery` | One condition per call, combined with AND | 17 active P1 incidents |
| 2 | `get` | Fetch one exact record; returns true/false | INC0000015 |
| 3 | `addEncodedQuery` | Whole filter as one string (`^` = AND, `^OR` = OR) | 21 active P1 + P2 |
| 4 | `orderBy` | Sort before `query()`; stacked sorts break ties | First = INC0000002 |
| 5 | `setLimit` | Stop after N rows, paired with `orderByDesc` | 5 |
| ✓ | `gs.info` | Short descriptions of all current high-priority incidents, one log entry | 21 listed |

"High priority" = active incidents with Priority 1 - Critical or 2 - High.

## Seeing the output
- **Run Fix Script → Proceed** runs it in the foreground and shows the output in the pop-up.
- **Proceed in Background** shows nothing in the pop-up; read it in System Log, filtered on
  Message starts with `[GR Practice]`.
- Or paste the script into **Scripts - Background** and click **Run script**.

All results are collected into one array and logged with a single `gs.info()`, so the system
log holds one entry with the steps in order (separate calls in the same second sort unpredictably).

![Fix Script output](fix-script-output.jpg)
