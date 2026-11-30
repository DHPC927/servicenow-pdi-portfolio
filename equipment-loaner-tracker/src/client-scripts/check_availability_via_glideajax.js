// Catalog Client Script: Check availability via GlideAjax
// Type: onChange  |  UI type: 10  |  Applies to catalog item: item

function onChange(control, oldValue, newValue, isLoading) {
    if (isLoading || newValue === '') return;
    var ga = new GlideAjax('x_1544827_loaner.LoanerUtils');
    ga.addParam('sysparm_name', 'isAvailable');
    ga.addParam('sysparm_item', newValue);
    ga.getXMLAnswer(function(answer) {
        if (answer === 'false') {
            g_form.addErrorMessage('That equipment is not currently available. Please pick another item.');
            g_form.setValue('equipment', '');
        }
    });
}