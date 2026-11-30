/*
 * Scripted REST API: Incident Lookup   (Global, API ID incident_lookup, namespace 1544827)
 * Resource:          By caller         GET /api/1544827/incident_lookup/by-caller/{caller_id}
 * Security:          Requires authentication + Requires ACL authorization on the resource;
 *                    the API's Default ACL is the platform's "Scripted REST External Default"
 *                    (any logged-in user), so the role gate lives in the script, below.
 *
 * Server-side twin of the Task 11 GlideAjax (CallerOpenIncidentsAjax.getOpenCount):
 * same query - caller_id = <id> AND active = true - but this one returns the rows,
 * not just the count, and is reachable from outside the browser.
 */
(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {

    // Same gate as the GlideAjax version (Task 11): itil only
    if (!gs.hasRole('itil')) {
        response.setStatus(403);
        return { error: 'itil role required' };
    }

    var callerId = request.pathParams.caller_id;
    if (!callerId || callerId.length != 32) {
        response.setStatus(400);
        return { error: 'caller_id must be a 32-character sys_id' };
    }

    var gr = new GlideRecord('incident');
    gr.addQuery('caller_id', callerId);
    gr.addActiveQuery();
    gr.orderByDesc('sys_created_on');
    gr.query();

    var incidents = [];
    while (gr.next()) {
        incidents.push({
            number: gr.getValue('number'),
            short_description: gr.getValue('short_description'),
            state: gr.getDisplayValue('state'),
            sys_id: gr.getUniqueValue()
        });
    }

    // Whatever this function returns is serialised as the JSON body,
    // wrapped by the platform in {"result": ...}
    return {
        caller_id: callerId,
        count: incidents.length,
        incidents: incidents
    };

})(request, response);
