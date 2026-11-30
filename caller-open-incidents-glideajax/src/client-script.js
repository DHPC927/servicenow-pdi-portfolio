// Client Script: "Show caller open incident count"
// Table incident · Type onChange · Field Caller (caller_id) · UI Type Desktop · Isolate script on
function onChange(control, oldValue, newValue, isLoading, isTemplate) {
    if (isLoading || newValue === '') {
        return;
    }

    var ga = new GlideAjax('CallerOpenIncidentsAjax');
    ga.addParam('sysparm_name', 'getOpenCount');
    ga.addParam('sysparm_caller_id', newValue);
    ga.getXMLAnswer(function(answer) {
        g_form.clearMessages();
        g_form.addInfoMessage('This caller already has ' + answer + ' open incident(s).');
    });
}
