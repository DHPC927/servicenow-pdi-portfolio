// Business Rule: Risk-aware maintenance defaults
// Table: x_1544827_hl_ops_maintenance_task | When: before | Insert: true | Update: true | Order: 100 | Active: true
// App: HL Operations Hub (x_1544827_hl_ops), PDI dev402993
// Extracted from export/hl-operations-hub-v1.0.1-update-set.xml (the instance's own publish, 2026-08-07)

(function executeRule(current, previous /*null when async*/) {

    if (current.facility.nil()) {
        return; // nothing to derive without a facility
    }

    var risk = current.facility.risk + ''; // dot-walk, then force a JS string

    var days = { high: 7, medium: 30, low: 90 }[risk] || 30;

    // Priority is derived from the facility's risk, never hand-set
    if (risk == 'high') {
        current.priority = 1;      // Critical
    } else if (risk == 'medium') {
        current.priority = 3;      // Moderate
    } else {
        current.priority = 5;      // Planning
    }

    // Empty scheduled date -> default it to today + the risk interval
    if (current.scheduled_date.nil()) {
        var due = new GlideDateTime();
        due.addDaysLocalTime(days);
        current.scheduled_date = due;
    }

    // Date beyond the allowed window -> warn, but respect the user's choice
    var limit = new GlideDateTime();
    limit.addDaysLocalTime(days);
    var chosen = new GlideDateTime(current.getValue('scheduled_date'));
    if (chosen.after(limit)) {
        gs.addInfoMessage('This is a ' + risk + '-risk facility: maintenance should be scheduled within ' + days + ' days. The chosen date is outside that window.');
    }

})(current, previous);
