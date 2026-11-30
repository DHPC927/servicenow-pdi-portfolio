// Script Include: LoanerUtils  (api: x_1544827_loaner.LoanerUtils)
// Client callable: true
// Utility + GlideAjax API for Equipment Loaner Tracker

var LoanerUtils = Class.create();
LoanerUtils.prototype = Object.extendsObject(global.AbstractAjaxProcessor, {
    isAvailable: function() {
        var gr = new GlideRecord('x_1544827_loaner_equipment_item');
        if (gr.get(this.getParameter('sysparm_item'))) {
            return gr.getValue('status') == 'available' ? 'true' : 'false';
        }
        return 'unknown';
    },
    getOverdueCount: function() {
        var ga = new GlideAggregate('x_1544827_loaner_loan_request');
        ga.addQuery('state', 'issued');
        ga.addQuery('due_back', '<', gs.beginningOfToday());
        ga.addAggregate('COUNT');
        ga.query();
        return ga.next() ? ga.getAggregate('COUNT') : '0';
    },
    type: 'LoanerUtils'
});