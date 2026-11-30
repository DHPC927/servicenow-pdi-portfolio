// Scheduled Script Execution: "Count stale incidents (open > 30 days)"
// Runs daily (18:00 Canada/Pacific = 02:00 UTC), as System Administrator, Global.
// Counts incidents still active that were opened more than 30 days ago
// and writes one gs.info line to the System Log (source "*** Script").

// Count incidents still open that were opened more than 30 days ago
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
