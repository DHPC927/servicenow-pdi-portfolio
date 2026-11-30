/*
 * Business Rule: "Priority from urgency and impact"
 * Table:   incident
 * When:    before  |  Insert: true  |  Update: true  |  Advanced: true
 * Order:   300
 *
 * Sets priority from the standard ITIL 3x3 urgency/impact matrix.
 *
 * WHY THIS RULE NEEDS THE OOB DATA LOOKUP TURNED OFF
 * --------------------------------------------------
 * The incident table ships with a Data Lookup Definition called "Priority
 * Lookup" (source_table=incident, matcher_table=dl_u_priority, run_on_insert
 * and run_on_update both true). The Data Lookup engine is NOT a business rule -
 * no sys_script record references it - so it does not sit in the business-rule
 * order chain. It runs AFTER every before business rule, which means it
 * silently overwrote whatever this rule wrote. Verified empirically on
 * 2026-10-22: this rule logged "fired for 11 -> priority 5" while the saved
 * record read 1 - Critical.
 *
 * Deactivating that definition hands this field to this rule.
 *
 * NOTE: the out-of-box matrix and this one disagree on one cell. The OOB
 * dl_u_priority table maps impact 3 + urgency 3 to "4 - Low"; the standard
 * ITIL matrix (and this rule) maps it to "5 - Planning". That cell is the
 * cleanest proof this rule is the one in control.
 */
(function executeRule(current, previous /*null when async*/) {

    // key = urgency + impact, both as strings
    var MATRIX = {
        '11': 1,  // urgency 1 High   + impact 1 High   -> 1 - Critical
        '12': 2,  // urgency 1 High   + impact 2 Medium -> 2 - High
        '13': 3,  // urgency 1 High   + impact 3 Low    -> 3 - Moderate
        '21': 2,  // urgency 2 Medium + impact 1 High   -> 2 - High
        '22': 3,  // urgency 2 Medium + impact 2 Medium -> 3 - Moderate
        '23': 4,  // urgency 2 Medium + impact 3 Low    -> 4 - Low
        '31': 3,  // urgency 3 Low    + impact 1 High   -> 3 - Moderate
        '32': 4,  // urgency 3 Low    + impact 2 Medium -> 4 - Low
        '33': 5   // urgency 3 Low    + impact 3 Low    -> 5 - Planning
    };

    // .toString() turns the GlideElement into its raw value ("1"), not an object
    var key = current.urgency.toString() + current.impact.toString();
    var newPriority = MATRIX[key];

    if (!newPriority) {
        gs.warn('[Priority Matrix] No matrix entry for urgency/impact "' + key + '"');
        return; // leave priority alone rather than guessing
    }

    // before rule: mutate current directly. NEVER current.update() here - infinite loop.
    current.setValue('priority', newPriority);

})(current, previous);
