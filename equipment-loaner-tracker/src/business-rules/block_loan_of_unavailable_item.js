// Business Rule: Block loan of unavailable item
// Table: x_1544827_loaner_loan_request  |  When: before  |  Order: 100
// Active: true

(function executeRule(current, previous) {
    if (current.item.nil()) return;
    var item = new GlideRecord('x_1544827_loaner_equipment_item');
    if (!item.get(current.getValue('item'))) return;
    var isNewLoan = current.operation() == 'insert' || (previous && current.getValue('item') != previous.getValue('item'));
    if (isNewLoan && item.getValue('status') != 'available') {
        gs.addErrorMessage('Cannot create loan: "' + item.getValue('name') + '" is ' + item.getDisplayValue('status') + ', not available.');
        current.setAbortAction(true);
    }
})(current, previous);