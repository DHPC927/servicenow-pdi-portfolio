// Client Script: Require short description
// Table: incident | Type: onSubmit | UI Type: All | Scope: Global | Isolate script: true
// Blocks Submit/Update when Short description is empty or whitespace-only.
// NOTE: only reachable because the OOB UI Policy "Fields set to mandatory for all states"
// had its short_description action set to "Leave alone" (mandatory validation runs
// BEFORE onSubmit scripts, so with the policy on this script was dead code).
function onSubmit() {
    jslog('[My client script] onSubmit started');

    var shortDesc = g_form.getValue('short_description');

    // trim() so a field holding only spaces counts as empty
    if (shortDesc.trim() === '') {
        g_form.addErrorMessage('[My client script] Short description is required - please describe the issue before submitting.');
        g_form.showFieldMsg('short_description', 'Tell us what is wrong, in one line.', 'error');
        return false;   // this is what stops the submit
    }

    g_form.hideFieldMsg('short_description', true);
    return true;        // let the save go ahead
}
