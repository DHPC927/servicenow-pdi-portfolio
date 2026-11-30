# ServiceNow PDI Portfolio — Drashti Parmar

Hands-on builds from a ServiceNow Personal Developer Instance (PDI), by Drashti Parmar, ServiceNow Certified System Administrator (CSA).

Most builds were done on PDI **dev410303** (Australia release, Patch 7); the Equipment Loaner Tracker app was built on PDI **dev402993** in July 2026. Each folder holds the build's own README, scripts, and an update-set XML export where one was made, so the work can be read and re-imported.

This is a portfolio copy — the originals remain in the private working repo. Each build folder carries the proof screenshots from its original run in `proof/`.

## Index

| Build | What it is |
|---|---|
| [assignment-group-acl-impersonation](assignment-group-acl-impersonation/) | Field-level write ACL on `incident.assignment_group` (incident_manager only), proved by impersonation. |
| [caller-open-incidents-glideajax](caller-open-incidents-glideajax/) | GlideAjax: an onChange client script shows a caller's open-incident count, via a client-callable Script Include. |
| [equipment-loaner-tracker](equipment-loaner-tracker/) | Scoped app managing loaner hardware — tables, business rules, GlideAjax, Flow Designer approval, row-level ACLs, nightly Slack job, ATF suite. |
| [github-rest-message-get](github-rest-message-get/) | Outbound REST call (RESTMessageV2 GET to the public GitHub API) with success, HTTP-error and unreachable-host handling. |
| [gliderecord-practice](gliderecord-practice/) | GlideRecord practice — incident queries using addQuery, get, addEncodedQuery, orderBy and setLimit. |
| [hl-operations-hub](hl-operations-hub/) | Scoped app for running a hockey league's operations — facility maintenance and new-employee onboarding. |
| [incident-lookup-scripted-rest](incident-lookup-scripted-rest/) | Scripted REST API "Incident Lookup" — GET /by-caller/{caller_id} returns a caller's active incidents as JSON, gated by the itil role (403 otherwise). |
| [incident-csv-import-transform-map](incident-csv-import-transform-map/) | Import a CSV of incidents — Data Source, staging table, Transform Map with Coalesce on Number, and an onBefore script that cleans messy rows (blank urgency → 3, unknown state → New). |
| [incident-priority-atf](incident-priority-atf/) | ATF suite proving the priority business rule (impact 1 / urgency 1 → P1, impact 3 / urgency 3 → P5). |
| [incident-stats-utils](incident-stats-utils/) | Reusable Script Include (IncidentStatsUtils) holding two incident queries, called from a background script. |
| [incident-subcategory-ui-policy](incident-subcategory-ui-policy/) | UI policy making Subcategory mandatory and visible when Category is Software (Reverse if false), plus an onChange client script that clears the stale subcategory. |
| [p1-auto-assign-flow-email](p1-auto-assign-flow-email/) | Flow Designer: email in both branches of the P1 auto-assign flow. |
| [p1-auto-assign-flow](p1-auto-assign-flow/) | Flow Designer: auto-assign new P1 incidents with no assignment group to Service Desk (If / Else). |
| [p1-incident-email-flow](p1-incident-email-flow/) | Flow Designer: email alert to the caller on a new P1 incident. |
| [p1-incident-work-note-flow](p1-incident-work-note-flow/) | Flow Designer: stamp a work note on a new Priority 1 incident the moment it is created. |
| [priority-field-acl](priority-field-acl/) | Field-level write ACL on `incident.priority`, requiring the `itil` role. |
| [priority-matrix-br](priority-matrix-br/) | Before business rule on `incident` deriving priority from the ITIL 3×3 urgency / impact matrix. |
| [request-a-laptop-catalog-item](request-a-laptop-catalog-item/) | Service Catalog item "Request a Laptop" (3 variables), ordered end to end: REQ → RITM → SCTASK → closed. |
| [short-description-client-script](short-description-client-script/) | onSubmit client script requiring a non-empty Short description on an incident. |
| [stale-incident-count-job](stale-incident-count-job/) | Daily scheduled job counting incidents open more than 30 days. |
