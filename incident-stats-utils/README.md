# Script Include — IncidentStatsUtils, called from a background script

A reusable server-side class holding two incident queries, built by hand on
dev410303 on 2026-10-28 and exercised from **Scripts - Background**.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Record | Script Include **IncidentStatsUtils** (`sys_script_include`, API name `global.IncidentStatsUtils`) |
| Scope / access | Global · *This application scope only* · not client-callable |
| Update set | **IncidentUtils Script Include v1.0.0** (Complete, exported — 1 record) |

Source: [`src/IncidentStatsUtils.js`](src/IncidentStatsUtils.js) · caller: [`src/background-script.js`](src/background-script.js)

```javascript
var IncidentStatsUtils = Class.create();
IncidentStatsUtils.prototype = {
    initialize: function() {},

    // How many open incidents are at this priority? (1 = Critical ... 5 = Planning)
    countOpenByPriority: function(priority) {
        var ga = new GlideAggregate('incident');
        ga.addQuery('active', true);
        ga.addQuery('priority', priority);
        ga.addAggregate('COUNT');
        ga.query();
        if (ga.next()) {
            return parseInt(ga.getAggregate('COUNT'), 10);
        }
        return 0;
    },

    // Numbers of open incidents nobody is assigned to, oldest first
    getOpenUnassigned: function(limit) {
        var numbers = [];
        var gr = new GlideRecord('incident');
        gr.addQuery('active', true);
        gr.addNullQuery('assigned_to');
        gr.orderBy('sys_created_on');
        gr.setLimit(limit || 10);
        gr.query();
        while (gr.next()) {
            numbers.push(gr.getValue('number'));
        }
        return numbers;
    },

    type: 'IncidentStatsUtils'
};
```

Two different query tools on purpose: **GlideAggregate** when only a number is
wanted (one COUNT row comes back, not 21 records), **GlideRecord** when the
records themselves are wanted (`addNullQuery` for "nobody assigned", `orderBy`
+ `setLimit` for "oldest five").

## Calling it

```javascript
var utils = new IncidentStatsUtils();
gs.info('[IncidentStatsUtils] open P1 incidents: ' + utils.countOpenByPriority(1));
gs.info('[IncidentStatsUtils] open P2 incidents: ' + utils.countOpenByPriority(2));
gs.info('[IncidentStatsUtils] oldest 5 unassigned: ' + utils.getOpenUnassigned(5).join(', '));
```

Output ([proof](proof/02-background-script-output.jpg)):

```
*** Script: [IncidentStatsUtils] open P1 incidents: 21
*** Script: [IncidentStatsUtils] open P2 incidents: 6
*** Script: [IncidentStatsUtils] oldest 5 unassigned: INC0000054, INC0000059, INC0000057, INC0000058, INC0009009
```

Cross-checked against the list: Incidents filtered `Active = true` and
`Priority = 1 - Critical` shows 21 rows — the four INC00100xx rows at the top
are my own test incidents from the priority Business Rule practical.

## What went wrong first: the name collision

The task said "build IncidentUtils". I did, saved it, ran the caller — and all
three lines printed `undefined` ([proof](proof/01-name-clash-undefined.jpg)).
No error, no "not defined", just `undefined` for every method.

ITSM already ships a Global Script Include named **`IncidentUtils`** (extends
`IncidentUtilsSNC`; Copy Incident, Create Child Incident…). With two records of
the same name in the same scope, `new IncidentUtils()` resolved to the
out-of-box class, which has no `countOpenByPriority` — hence `undefined`.

Fix: renamed mine to `IncidentStatsUtils`. That took two edits, and the second
one is the lesson:

1. The `var` and `type` inside the script — after this alone the background
   script threw *"IncidentStatsUtils is not defined"*.
2. The record's **Name** field. The platform looks a Script Include up by the
   Name/API Name field, not by what the script declares. Name, `var` and `type`
   must all match.

Lesson: **search the Script Includes list for the name before creating one.**

## Why a Script Include and not a one-off script

Any Business Rule, Flow action, scheduled job or scripted REST resource can now
write `new IncidentStatsUtils().countOpenByPriority(1)` instead of copy-pasting
the GlideAggregate block. One definition of "open P1 count" to test and to fix.
It stays server-only (not client-callable) because nothing in a browser needs
it yet; flipping that flag is a deliberate exposure decision, not a default.

## Export

`export/incident-stats-utils-v1.0.0-update-set.xml` — retrieved-update-set XML,
1 customer update (the Script Include, captured after the rename), 5,268 bytes,
parsed and secret-scanned clean. Restore: *System Update Sets → Retrieved Update
Sets → Import Update Set from XML* → Preview → Commit.
