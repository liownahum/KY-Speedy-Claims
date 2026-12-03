/** Private finance register. State JSON is authoritative; raw Form responses are separate. */
function claimStore_(spreadsheet) {
  var headers = ['Response ID', 'Receipt no.', 'Reference', 'Submitted at', 'Week start', 'Claimant email', 'Full name', 'Description', 'Congregation', 'Amount', 'Status', 'Receipt', 'Weekly voucher', 'Last error', 'State JSON'];
  function sheet(name, expected) {
    var tab = spreadsheet.getSheetByName(name);
    if (!tab) {
      tab = spreadsheet.insertSheet(name);
    }
    if (tab.getLastRow() === 0) {
      tab.getRange(1, 1, 1, expected.length).setValues([expected]);
      tab.setFrozenRows(1);
    }
    var actual = tab.getRange(1, 1, 1, expected.length).getValues()[0];
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Register headers changed in ' + name + '.');
    return tab;
  }
  var claims = sheet('Claims', headers);
  var categoryHeaders = ['Expense category', 'Category letter', 'Receipt type'];
  var categoryHeaderRange = claims.getRange(1, 16, 1, categoryHeaders.length);
  var existingCategoryHeaders = categoryHeaderRange.getValues()[0];
  if (existingCategoryHeaders.some(function (value, index) { return value !== '' && value !== categoryHeaders[index]; })) {
    throw new Error('Claims category columns are occupied or changed. Ask the maintainer to review columns P to R.');
  }
  if (existingCategoryHeaders.some(function (value) { return value === ''; }) && claims.getLastRow() > 1) {
    var extraValues = claims.getRange(2, 16, claims.getLastRow() - 1, 3).getValues();
    if (extraValues.some(function (row) {
      return row.some(function (value, index) { return existingCategoryHeaders[index] === '' && value !== ''; });
    })) throw new Error('Claims category columns contain unlabelled data. Ask the maintainer to review columns P to R.');
  }
  if (JSON.stringify(existingCategoryHeaders) !== JSON.stringify(categoryHeaders)) categoryHeaderRange.setValues([categoryHeaders]);
  var cancellationHeaders = ['Cancellation reason', 'Cancelled at (UTC)', 'Cancelled by', 'Cancellation voucher update'];
  var cancellationRange = claims.getRange(1, 19, 1, cancellationHeaders.length);
  var existingCancellationHeaders = cancellationRange.getValues()[0];
  if (existingCancellationHeaders.some(function (value, index) { return value !== '' && value !== cancellationHeaders[index]; })) {
    throw new Error('Claims cancellation columns are occupied or changed. Ask the maintainer to review columns S to V.');
  }
  if (existingCancellationHeaders.some(function (value) { return value === ''; }) && claims.getLastRow() > 1) {
    var cancellationValues = claims.getRange(2, 19, claims.getLastRow() - 1, cancellationHeaders.length).getValues();
    if (cancellationValues.some(function (row) {
      return row.some(function (value, index) { return existingCancellationHeaders[index] === '' && value !== ''; });
    })) throw new Error('Claims cancellation columns contain unlabelled data. Ask the maintainer to review columns S to V.');
  }
  if (JSON.stringify(existingCancellationHeaders) !== JSON.stringify(cancellationHeaders)) cancellationRange.setValues([cancellationHeaders]);
  var detailHeaders = ['Payment method', 'Original currency', 'Original amount', 'SGD per original unit'];
  var detailRange = claims.getRange(1, 23, 1, detailHeaders.length);
  var actualDetails = detailRange.getValues()[0];
  if (actualDetails.some(function (value, index) { return value !== '' && value !== detailHeaders[index]; })) {
    throw new Error('Claims payment/currency columns are occupied or changed. Ask the maintainer to review W to Z.');
  }
  if (claims.getLastRow() > 1 && actualDetails.some(function (value) { return value === ''; })) {
    var detailValues = claims.getRange(2, 23, claims.getLastRow() - 1, 4).getValues();
    if (detailValues.some(function (row) { return row.some(function (value, index) { return actualDetails[index] === '' && value !== ''; }); })) {
      throw new Error('Claims payment/currency columns contain unlabelled data. Ask the maintainer to review W to Z.');
    }
  }
  if (JSON.stringify(actualDetails) !== JSON.stringify(detailHeaders)) detailRange.setValues([detailHeaders]);
  claims.getRange('J:J').setNumberFormat('0.00');
  claims.hideColumns(15);
  sheet('People', ['Key', 'State JSON']);
  sheet('Weeks', ['Key', 'State JSON']);
  function rows(tab, columns) {
    return tab.getLastRow() < 2 ? [] : tab.getRange(2, 1, tab.getLastRow() - 1, columns).getValues();
  }
  function records() {
    var result = rows(claims, headers.length).map(function (row) {
      var record;
      try { record = JSON.parse(row[14]); } catch (_) { throw new Error('Unreadable claim state; do not delete or edit register rows.'); }
      if (record.id !== row[0] || ClaimCore.receiptDisplay(record) !== row[1]) throw new Error('Register identity columns do not match stored claim state.');
      return record;
    });
    ClaimCore.nextReceipt(result); // Verify ledger identities even when replaying a completed claim.
    return result;
  }
  function put(tab, key, values) {
    var existing = rows(tab, 1).findIndex(function (row) { return row[0] === key; });
    if (existing < 0) tab.appendRow(values);
    else tab.getRange(existing + 2, 1, 1, values.length).setValues([values]);
    SpreadsheetApp.flush();
  }
  return {
    records: records,
    saveRecord: function (record) {
      var p = record.payload;
      var cancellation = record.cancellation;
      var values = [record.id, ClaimCore.receiptDisplay(record), record.reference, new Date(record.submittedAt), record.week, p.email, p.fullName, p.description, p.congregation, p.amountCents / 100, record.status, record.receiptUrl || '', record.weeklyFileId ? 'https://docs.google.com/spreadsheets/d/' + record.weeklyFileId + '/edit' : '', record.error || '', JSON.stringify(record), p.category || '', p.categoryPrefix || '', p.receiptType || ''];
      values = values.concat(cancellation ? [cancellation.reason, cancellation.at, cancellation.by || 'Not recorded', cancellation.pending ? 'PENDING' : 'UPDATED'] : ['', '', '', '']);
      values = values.concat([p.paymentType || '', p.currency || 'SGD', (p.originalAmountCents === undefined ? p.amountCents : p.originalAmountCents) / 100, p.exchangeRate || '1']);
      put(claims, record.id, values.map(function (value) { return typeof value === 'string' ? VoucherCore.literal(value) : value; }));
    },
    getMeta: function (name, key) {
      var matching = rows(sheet(name, ['Key', 'State JSON']), 2).filter(function (row) { return row[0] === key; });
      if (matching.length > 1) throw new Error('Duplicate metadata key in ' + name + '.');
      return matching.length ? JSON.parse(matching[0][1]) : null;
    },
    saveMeta: function (name, key, value) {
      put(sheet(name, ['Key', 'State JSON']), key, [VoucherCore.literal(key), JSON.stringify(value)]);
    }
  };
}
