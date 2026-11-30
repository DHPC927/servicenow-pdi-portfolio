// Business Rule: Sync equipment status on state change
// Table: x_1544827_loaner_loan_request  |  When: after  |  Order: 120
// Active: true

(function executeRule(current, previous) {
    if (current.getValue('state') == previous.getValue('state')) return;
    var item = new GlideRecord('x_1544827_loaner_equipment_item');
    if (!item.get(current.getValue('item'))) return;
    if (current.getValue('state') == 'issued') {
        item.setValue('status', 'loaned');
        item.setValue('assigned_to', current.getValue('requested_for'));
        item.update();
    } else if (current.getValue('state') == 'returned' || current.getValue('state') == 'rejected') {
        item.setValue('status', 'available');
        item.setValue('assigned_to', '');
        item.update();
    }
})(current, previous);