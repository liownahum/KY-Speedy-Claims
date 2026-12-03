/** Embedded offline finance dialog; assets are embedded by the local bundler. */
function claimFinanceDialog_(initialTab) {
  return claimSetupAction_(initialTab === 'entry' ? 'Add claim for someone' : 'Prepare receipt print pack', function () {
    if (typeof KY_FINANCE_HTML_ !== 'string') throw new Error('Install the complete rebuilt Code.gs bundle to use the finance dialog.');
    var html = KY_FINANCE_HTML_.replace('__KY_INITIAL_TAB__', JSON.stringify(initialTab));
    var output = HtmlService.createHtmlOutput(html).setWidth(1200).setHeight(820).setTitle('KY Claims — Finance');
    SpreadsheetApp.getUi().showModalDialog(output, 'KY Claims — Finance');
    return { message: 'Finance dialog opened.' };
  });
}
function addClaimForSomeoneEvent() { return claimFinanceDialog_('entry'); }
function prepareReceiptPrintPackEvent() { return claimFinanceDialog_('packs'); }
