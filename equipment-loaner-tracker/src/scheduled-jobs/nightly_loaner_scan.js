// Scheduled Script Execution: Nightly Loaner Scan - overdue + data hygiene
// Run type: daily  |  Active: true

// Nightly Loaner Scan — marks overdue loans, flags data-hygiene issues, posts a Slack summary.
// Overdue definition is reused from LoanerUtils.getOverdueCount() so the whole app agrees on 'overdue'.
(function runNightlyLoanerScan() {
    var results = { overdueFound: 0, overdueMarked: 0, staleLoans: [], retiredAssigned: [] };

    // How many issued loans are already past their due date (the app's canonical count).
    results.overdueFound = parseInt(new LoanerUtils().getOverdueCount(), 10) || 0;

    // OVERDUE SCAN: flip those same issued + past-due loans to state = overdue.
    var od = new GlideRecord('x_1544827_loaner_loan_request');
    od.addQuery('state', 'issued');
    od.addQuery('due_back', '<', gs.beginningOfToday());
    od.query();
    while (od.next()) {
        od.setValue('state', 'overdue');
        od.update();
        results.overdueMarked++;
    }

    // DATA HYGIENE 1: loans still out (issued/overdue) that were created more than 90 days ago.
    var stale = new GlideRecord('x_1544827_loaner_loan_request');
    stale.addQuery('state', 'IN', 'issued,overdue');
    stale.addQuery('sys_created_on', '<', gs.daysAgoStart(90));
    stale.query();
    while (stale.next()) { results.staleLoans.push(stale.getValue('number')); }

    // DATA HYGIENE 2: equipment marked retired but still assigned to someone.
    var ra = new GlideRecord('x_1544827_loaner_equipment_item');
    ra.addQuery('status', 'retired');
    ra.addNotNullQuery('assigned_to');
    ra.query();
    while (ra.next()) { results.retiredAssigned.push(ra.getDisplayValue('name')); }

    gs.info('[LoanerScan] overdue found/marked=' + results.overdueFound + '/' + results.overdueMarked +
            ', stale=[' + results.staleLoans.join(',') + '], retired-but-assigned=[' + results.retiredAssigned.join(',') + ']');

    // SLACK ALERT — only when there is something to report AND a webhook is configured.
    // The webhook URL lives in a private system property set by hand; it never appears in this script.
    var webhook = gs.getProperty('x_1544827_loaner.slack_webhook', '');
    var hasFindings = results.overdueMarked > 0 || results.staleLoans.length > 0 || results.retiredAssigned.length > 0;
    if (webhook && hasFindings) {
        try {
            var msg = [];
            msg.push(':package: *Equipment Loaner \u2014 nightly scan* (' + gs.getProperty('instance_name') + ')');
            msg.push('\u2022 Overdue loans marked: ' + results.overdueMarked);
            if (results.staleLoans.length) msg.push('\u2022 Stale loans still out >90 days: ' + results.staleLoans.join(', '));
            if (results.retiredAssigned.length) msg.push('\u2022 :warning: Retired but still assigned: ' + results.retiredAssigned.join(', '));
            var r = new sn_ws.RESTMessageV2();
            r.setEndpoint(webhook);
            r.setHttpMethod('POST');
            r.setRequestHeader('Content-Type', 'application/json');
            r.setRequestBody(JSON.stringify({ text: msg.join('\n') }));
            var resp = r.execute();
            gs.info('[LoanerScan] Slack notification HTTP ' + resp.getStatusCode());
        } catch (e) {
            gs.error('[LoanerScan] Slack notification failed (scan itself succeeded): ' + e.message);
        }
    } else if (!webhook) {
        gs.info('[LoanerScan] slack_webhook property empty \u2014 Slack step skipped.');
    }
})();