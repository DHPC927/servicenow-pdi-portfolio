// Fix Script: "GlideRecord practice - incident queries"  (Global scope)
// Instance: dev410303 - written 2026-10-20
//
// Five GlideRecord query styles against the incident table, then a summary of
// the current high-priority incidents (open, Priority 1 - Critical or 2 - High).
//
// All results are collected into ONE list and written with ONE gs.info() at the
// end, so the system log holds a single entry with the steps in order.
// Fix Scripts run in the background and never show output in their pop-up -
// read it in System Log > All, filtered on Message starts with "[GR Practice]".

var out = [];   // every line of the report goes in here

// Step 1 - addQuery: one condition per call, combined with AND
var gr1 = new GlideRecord('incident');
gr1.addQuery('active', true);
gr1.addQuery('priority', 1);
gr1.query();
out.push('Step 1 (addQuery) - active P1 incidents: ' + gr1.getRowCount());

// Step 2 - get: fetch one exact record; returns true/false
var inc = new GlideRecord('incident');
if (inc.get('number', 'INC0000015')) {
    out.push('Step 2 (get) - found: ' + inc.getValue('number') + ' | ' +
        inc.getDisplayValue('priority') + ' | ' + inc.getValue('short_description'));
} else {
    out.push('Step 2 (get) - INC0000015 not found');
}

// Step 3 - encoded query: whole filter in one string (^ = AND, ^OR = OR)
var gr3 = new GlideRecord('incident');
gr3.addEncodedQuery('active=true^priority=1^ORpriority=2');
gr3.query();
out.push('Step 3 (encoded query) - active P1 or P2 incidents: ' + gr3.getRowCount());

// Step 4 - orderBy: sort before query()
var gr4 = new GlideRecord('incident');
gr4.addEncodedQuery('active=true^priority=1^ORpriority=2');
gr4.orderBy('priority');
gr4.orderBy('number');
gr4.query();
if (gr4.next()) {
    out.push('Step 4 (orderBy) - first after sorting: ' + gr4.getValue('number'));
}

// Step 5 - setLimit: stop after N rows (pair it with an orderBy)
var gr5 = new GlideRecord('incident');
gr5.addEncodedQuery('active=true^priority=1^ORpriority=2');
gr5.orderByDesc('sys_created_on');
gr5.setLimit(5);
gr5.query();
out.push('Step 5 (setLimit) - 5 newest high-priority incidents: ' + gr5.getRowCount());

// Final - short descriptions of all current high-priority incidents
var gr6 = new GlideRecord('incident');
gr6.addEncodedQuery('active=true^priority=1^ORpriority=2');
gr6.orderBy('priority');
gr6.orderBy('number');
gr6.query();
var descriptions = [];
while (gr6.next()) {
    descriptions.push(gr6.getValue('number') + ' ' + gr6.getValue('short_description'));
}
out.push('High-priority incidents (' + descriptions.length + '):');
out.push('- ' + descriptions.join('\n- '));

// One log entry, everything in order
gs.info('[GR Practice] ' + new GlideDateTime().getDisplayValue() + '\n' + out.join('\n'));
