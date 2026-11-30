(function runTransformScript(source, map, log, target) {

    // Blank urgency defaults to 3 - Low
    var urgency = String(source.u_urgency).trim();
    if (urgency === '') {
        urgency = '3';
        log.info('[CSV import] ' + source.u_number + ': blank urgency, defaulting to 3');
    }
    target.urgency = urgency;

    // Unknown state labels become New
    var states = { 'new': '1', 'in progress': '2', 'on hold': '3', 'resolved': '6', 'closed': '7', 'canceled': '8' };
    var label = String(source.u_state).trim().toLowerCase();
    if (!states[label]) {
        log.info('[CSV import] ' + source.u_number + ': unknown state "' + source.u_state + '", setting New');
    }
    target.state = states[label] || '1';

})(source, map, log, target);
