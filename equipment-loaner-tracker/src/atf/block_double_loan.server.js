// ATF test "Server: block double-loan of unavailable item"
// Step type: Run Server Side Script.
// Asserts that inserting a loan_request for an item whose status is NOT "available"
// is aborted by the "Block loan of unavailable item" Business Rule.
(function(outputs, steps, stepResult, assertEqual) {
    var item = new GlideRecord('x_1544827_loaner_equipment_item');
    item.addQuery('status', '!=', 'available');
    item.setLimit(1); item.query();
    if (!item.next()) { stepResult.setOutputMessage('SETUP FAILED: no unavailable equipment_item to test against'); return false; }
    var itemName = item.getDisplayValue('name');

    var loan = new GlideRecord('x_1544827_loaner_loan_request');
    loan.initialize();
    loan.setValue('item', item.getUniqueValue());
    loan.setValue('requested_for', gs.getUserID());
    loan.setValue('justification', 'ATF: attempt to loan an unavailable item (should be blocked)');
    loan.setValue('state', 'new');
    var sysId = loan.insert();

    if (sysId) {
        // Insert succeeded => the Business Rule did NOT block => test fails. Clean up the stray record.
        var c = new GlideRecord('x_1544827_loaner_loan_request'); if (c.get(sysId)) c.deleteRecord();
        stepResult.setOutputMessage('FAIL: loan of unavailable item "' + itemName + '" was created (BR did not block)');
        return false;
    }
    stepResult.setOutputMessage('PASS: Business Rule blocked a loan of unavailable item "' + itemName + '"');
    return true;
})(outputs, steps, stepResult, assertEqual);
