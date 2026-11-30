# RESTMessageV2 GET — status code, one body value, error handling

An outbound REST call from the PDI to a public API, driven from a background
script with the three outcomes that matter proven by hand: success, HTTP error,
unreachable host. Built 2026-10-29 on dev410303, every click mine.

| | |
|---|---|
| Instance | dev410303.service-now.com |
| Records | REST Message **GitHub User Lookup** + HTTP Method **Default GET** (Global, no auth) |
| Endpoint | `GET https://api.github.com/users/DHPC927` — public, no key, no secret to handle |
| Update set | **GitHub REST Message GET v1.0.0** (Complete, exported — 2 records) |

Records: [`src/rest-message-records.md`](src/rest-message-records.md) · script: [`src/github-get-background-script.js`](src/github-get-background-script.js)

```javascript
try {
    var request = new sn_ws.RESTMessageV2('GitHub User Lookup', 'Default GET');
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
```

`RESTMessageV2(name, method)` loads the two records; `getStatusCode()` is checked
before anything is trusted; `JSON.parse` turns the body text into an object so
`body.public_repos` works; the `else` handles a non-200 answer; the `catch` is the
backstop for the call itself failing.

## Tests

| # | Endpoint used | Status | Branch that logged | Proof |
|---|---|---|---|---|
| 0 | Test link on the HTTP Method form | 200 | — (platform test run, full JSON body) | [01](proof/01-method-test-200.jpg) |
| 1 | real: `/users/DHPC927` | 200 | `if` → `login: DHPC927, public repos: 1` | [02](proof/02-background-script-200.jpg) |
| 2 | `/users/this-user-does-not-exist-9z9z9` (via `setEndpoint`) | 404 | `else` → platform error text | [03](proof/03-not-found-404.jpg) |
| 3 | `https://no-such-host-9z9z9.invalid/…` (via `setEndpoint`) | 0 | `else` → `UnknownHostException` | [04](proof/04-unknown-host-status-0.jpg) |

Tests 2 and 3 override the endpoint for that run only (`setEndpoint`); the REST
Message record was never changed.

## What the failure tests taught

**`execute()` does not throw.** Not on a 404 (the platform's own message literally
ends *"no thrown error"*), and not even on an unreachable host — that comes back
as **status 0** with the Java exception text in `getErrorMessage()`. In all three
runs the `catch` block never fired. So the status-code check *is* the error
handling; `try/catch` only guards script-level mistakes (wrong record name,
parsing a body that isn't JSON).

Corollary: a script that only wraps the call in `try/catch` and then parses the
body "handles" nothing — it will happily `JSON.parse` an HTML error page.

## Why a REST Message record instead of a URL in the script

The endpoint, auth and headers live in configuration, captured in the update set
and editable without touching code. The script names the record and the method,
so swapping the target (or adding OAuth later) is a form change, not a deploy.
Same reason the Script Include practical kept the queries out of the caller.

## Export

`export/github-rest-message-get-v1.0.0-update-set.xml` — 2 customer updates
(REST Message + HTTP Method), 5,743 bytes, parsed and secret-scanned clean (no
credentials exist to leak — the only `password` hits are empty tags). Restore:
*System Update Sets → Retrieved Update Sets → Import Update Set from XML* →
Preview → Commit.
