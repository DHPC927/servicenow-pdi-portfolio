// Script Include: IncidentStatsUtils  (Global, server-side, not client callable)
// Built by hand on dev410303, 2026-10-28.
// First named "IncidentUtils" - that clashed with the out-of-box ITSM class of the
// same name, so `new IncidentUtils()` silently returned the platform's class and
// every method here came back undefined. Renamed (Name field AND the var/type).
var IncidentStatsUtils = Class.create();
IncidentStatsUtils.prototype = {
    initialize: function() {
    },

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
