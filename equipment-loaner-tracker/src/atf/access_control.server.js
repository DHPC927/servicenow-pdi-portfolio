// ATF test "Access: users see only own loans, managers see all"
// Proves the scripted, row-level read ACL on loan_request without any hard-coded impersonation
// (GlideImpersonate is not allowed in scoped apps — the native ATF "Impersonate" step is used
//  instead, and these server-side steps run AS the impersonated user).
//
// Test step sequence:
//   1. Impersonate  -> alex.user      (a base "user" role holder)
//   2. Run Server Side Script         -> assertion below (only own loans visible)
//   3. Impersonate  -> morgan.manager (a "manager" role holder)
//   4. Run Server Side Script         -> assertion below (can read another user's loan)

// -------- Step 2 (running as alex.user) --------
(function(outputs, steps, stepResult, assertEqual) {
    var me = gs.getUserID();
    var gr = new GlideRecordSecure('x_1544827_loaner_loan_request');
    gr.query();
    var leaked = [];
    while (gr.next()) { if (gr.getValue('requested_for') != me) leaked.push(gr.getValue('number')); }
    var other = new GlideRecordSecure('x_1544827_loaner_loan_request');
    var otherVisible = other.get('number', 'LNR0001001'); // an admin-owned loan
    if (leaked.length === 0 && !otherVisible) {
        stepResult.setOutputMessage('PASS: as ' + gs.getUserName() + ' only own loans visible; admin loan LNR0001001 hidden');
        return true;
    }
    stepResult.setOutputMessage('FAIL: leaked=[' + leaked.join(',') + '] adminLoanVisible=' + otherVisible);
    return false;
})(outputs, steps, stepResult, assertEqual);

// -------- Step 4 (running as morgan.manager) --------
(function(outputs, steps, stepResult, assertEqual) {
    var other = new GlideRecordSecure('x_1544827_loaner_loan_request');
    var canSee = other.get('number', 'LNR0001001');
    if (canSee) {
        stepResult.setOutputMessage('PASS: as ' + gs.getUserName() + ' (manager) can read another user\'s loan LNR0001001');
        return true;
    }
    stepResult.setOutputMessage('FAIL: manager cannot read LNR0001001');
    return false;
})(outputs, steps, stepResult, assertEqual);
