// Run in System Definition > Scripts - Background (scope: Global)
var utils = new IncidentStatsUtils();
gs.info('[IncidentStatsUtils] open P1 incidents: ' + utils.countOpenByPriority(1));
gs.info('[IncidentStatsUtils] open P2 incidents: ' + utils.countOpenByPriority(2));
gs.info('[IncidentStatsUtils] oldest 5 unassigned: ' + utils.getOpenUnassigned(5).join(', '));
// Output on 2026-10-28:
// *** Script: [IncidentStatsUtils] open P1 incidents: 21
// *** Script: [IncidentStatsUtils] open P2 incidents: 6
// *** Script: [IncidentStatsUtils] oldest 5 unassigned: INC0000054, INC0000059, INC0000057, INC0000058, INC0009009
