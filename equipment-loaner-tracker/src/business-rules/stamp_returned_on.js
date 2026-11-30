// Business Rule: Stamp returned_on
// Table: x_1544827_loaner_loan_request  |  When: before  |  Order: 110
// Active: true

(function executeRule(current, previous) {
    if (current.getValue('state') == 'returned' && previous.getValue('state') != 'returned') {
        current.setValue('returned_on', new GlideDateTime());
    }
})(current, previous);