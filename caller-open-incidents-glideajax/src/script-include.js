// Script Include: CallerOpenIncidentsAjax  (Global, Glide AJAX enabled = client callable)
// Execute ACL created at save time: type client_callable_script_include, role itil
var CallerOpenIncidentsAjax = Class.create();
CallerOpenIncidentsAjax.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    getOpenCount: function() {
        var callerId = this.getParameter('sysparm_caller_id');
        if (!callerId) {
            return '0';
        }

        var ga = new GlideAggregate('incident');
        ga.addQuery('caller_id', callerId);
        ga.addActiveQuery();
        ga.addAggregate('COUNT');
        ga.query();

        var count = 0;
        if (ga.next()) {
            count = ga.getAggregate('COUNT');
        }
        return String(count);
    },

    type: 'CallerOpenIncidentsAjax'
});
