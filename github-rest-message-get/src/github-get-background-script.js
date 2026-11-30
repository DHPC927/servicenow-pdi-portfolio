// Run in System Definition > Scripts - Background (scope: Global)
// Calls REST Message "GitHub User Lookup" / HTTP Method "Default GET"
// (GET https://api.github.com/users/DHPC927, no authentication)
try {
    var request = new sn_ws.RESTMessageV2('GitHub User Lookup', 'Default GET');
    // Failure tests - uncomment ONE line to override the endpoint for this run only:
    // request.setEndpoint('https://api.github.com/users/this-user-does-not-exist-9z9z9'); // -> 404
    // request.setEndpoint('https://no-such-host-9z9z9.invalid/users/DHPC927');           // -> status 0
    var response = request.execute();
    var status = response.getStatusCode();
    gs.info('[GitHub GET] HTTP status: ' + status);

    if (status === 200) {
        var body = JSON.parse(response.getBody());
        gs.info('[GitHub GET] login: ' + body.login + ', public repos: ' + body.public_repos);
    } else {
        gs.error('[GitHub GET] unexpected status ' + status + ' - ' + response.getErrorMessage());
    }
} catch (ex) {
    gs.error('[GitHub GET] call failed: ' + ex.message);
}

// Outputs on 2026-10-29:
// *** Script: [GitHub GET] HTTP status: 200
// *** Script: [GitHub GET] login: DHPC927, public repos: 1
// --- bad user ---
// *** Script: [GitHub GET] HTTP status: 404
// *** Script: [GitHub GET] unexpected status 404 - Method failed: (/users/this-user-does-not-exist-9z9z9) with code: 404: no thrown error
// --- bad host ---
// *** Script: [GitHub GET] HTTP status: 0
// *** Script: [GitHub GET] unexpected status 0 - Request not sent to uri= https://no-such-host-9z9z9.invalid/users/DHPC927 : java.net.UnknownHostException: ...
