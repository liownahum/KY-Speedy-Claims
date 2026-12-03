/** Bound-spreadsheet interface. Each copied workbook must own a separate script project. */
var KY_SETUP_VERSION_ = '0.4.0-preview.2';
var KY_SETUP_SHEET_ = 'KY Setup';
var KY_RESULTS_SHEET_ = 'KY Results';
var KY_CATEGORIES_SHEET_ = 'KY Categories';
var KY_SETUP_MARKER_ = 'KY_SETUP_V1';
var KY_SETUP_OWNED_PROPERTIES_ = [
  'KY_SETUP_SCRIPT_ID', 'KY_CLAIM_PIPELINE', 'KY_CLAIM_RETRY_CURSOR',
  'PIPELINE_EVENT_CODE', 'PIPELINE_EVENT_TITLE', 'PIPELINE_PARENT_FOLDER_ID',
  'PIPELINE_ASK_CONGREGATION', 'PIPELINE_TEMPLATE_ID', 'PIPELINE_CATEGORIES',
  'PIPELINE_ALTERNATE_CURRENCY', 'PIPELINE_EXCHANGE_RATE', 'KY_CLAIM_EXPORT_SCHEDULE'
];

// Simple trigger: create the menu only; never create resources or request access here.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KY Claims')
    .addItem('Start / open setup', 'initializeClaimSetupWorkbook')
    .addItem('Set up currency (optional)', 'configureClaimCurrencyEvent')
    .addSeparator()
    .addItem('1. Prepare event / apply settings', 'prepareClaimEvent')
    .addItem('2. Activate form', 'activateClaimEvent')
    .addItem('Refresh status', 'refreshClaimSetup')
    .addSeparator()
    .addItem('Add claim for someone', 'addClaimForSomeoneEvent')
    .addItem('Prepare receipt print pack', 'prepareReceiptPrintPackEvent')
    .addSeparator()
    .addItem('Retry incomplete submissions', 'retryClaimEvent')
    .addItem('Cancel claim', 'cancelClaimEvent')
    .addItem('Review / correct a claim', 'correctClaimEvent')
    .addItem('Rebuild a person’s claims folder', 'regenerateClaimEvent')
    .addItem('Retry interrupted recovery', 'retryClaimRecoveryEvent')
    .addItem('Export current-week PDFs', 'exportClaimEvent')
    .addItem('Export another week’s PDFs', 'exportPreviousClaimEvent')
    .addItem('Apply weekly export schedule', 'scheduleClaimEvent')
    .addToUi();
}

function claimSetupBook_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('Open the setup workbook in Google Sheets and use its KY Claims menu.');
  return book;
}
function claimSetupSheet_(book) {
  var sheet = book.getSheetByName(KY_SETUP_SHEET_);
  if (!sheet || sheet.getRange('E1').getValue() !== KY_SETUP_MARKER_) {
    throw new Error('Choose KY Claims > Start / open setup first.');
  }
  if (sheet.getRange('E2').getValue() !== book.getId() || sheet.getRange('E3').getValue() !== ScriptApp.getScriptId()) {
    throw new Error('This workbook is a copy. Choose KY Claims > Start / open setup to initialise its own event.');
  }
  if (sheet.getRange('E4').getValue() !== 'READY') throw new Error('Setup layout is incomplete. Choose Start / open setup again.');
  var owner = PropertiesService.getScriptProperties().getProperty('KY_SETUP_SCRIPT_ID');
  if (owner !== ScriptApp.getScriptId()) throw new Error('Setup binding is incomplete. Choose Start / open setup again.');
  return sheet;
}
function claimSetupText_(sheet, address, value) {
  sheet.getRange(address).setValue(typeof value === 'string' ? VoucherCore.literal(value) : value);
}
function claimSetupResultsSheet_(book) {
  var sheet = book.getSheetByName(KY_RESULTS_SHEET_);
  if (sheet && sheet.getRange('J1').getValue() !== KY_SETUP_MARKER_) {
    throw new Error('A different worksheet already uses the name KY Results. Rename that worksheet before continuing.');
  }
  if (!sheet) sheet = book.insertSheet(KY_RESULTS_SHEET_);
  sheet.getRange('J1').setValue(KY_SETUP_MARKER_);
  sheet.hideColumns(10);
  return sheet;
}
function claimSetupCategoriesSheet_(book, reset) {
  var sheet = book.getSheetByName(KY_CATEGORIES_SHEET_);
  if (sheet && sheet.getRange('J1').getValue() !== KY_SETUP_MARKER_) {
    throw new Error('A different worksheet already uses the name KY Categories. Rename that worksheet before continuing.');
  }
  var create = !sheet;
  if (!sheet) sheet = book.insertSheet(KY_CATEGORIES_SHEET_);
  if (create || reset || sheet.getRange('J2').getValue() !== 'READY') {
    sheet.getRange('J1:J2').setValues([[KY_SETUP_MARKER_], ['BUILDING']]);
    sheet.getRange(1, 1, sheet.getMaxRows(), 2).clearContent();
    sheet.getRange('A1:B5').setValues([
      ['EVENT EXPENSE CATEGORIES', 'Fill the blue cells from row 6.'],
      ['Your event, your list', 'Examples: Games / G; Hospitality / H. Enter your own list below.'],
      ['One category per row', 'Use a different letter A–Z for each category. Leave blank only for events without categories.'],
      ['Apply the list', 'At the top, open the KY Claims menu > 1. Prepare event / apply settings. Active forms allow additions only.'],
      ['Category name', 'Letter']
    ]).setWrap(true).setFontFamily('Arial').setVerticalAlignment('top');
    sheet.getRange('A1:B1').setBackground('#17365d').setFontColor('#ffffff').setFontWeight('bold');
    sheet.getRange('A5:B5').setFontWeight('bold');
    sheet.getRange('A6:B31').setBackground('#e8f0fe').setNumberFormat('@');
    sheet.setColumnWidth(1, 300).setColumnWidth(2, 520).setRowHeights(1, 4, 56);
    sheet.setFrozenRows(5);
    sheet.hideColumns(10);
    sheet.getRange('J2').setValue('READY');
  }
  claimSetupText_(sheet, 'B4', 'At the top, open the KY Claims menu > 1. Prepare event / apply settings. Active forms allow additions only.');
  return sheet;
}
function claimSetupCategories_(book) {
  var sheet = book.getSheetByName(KY_CATEGORIES_SHEET_);
  if (!sheet || sheet.getRange('J1').getValue() !== KY_SETUP_MARKER_) {
    throw new Error('Choose Start / open setup to create the KY Categories tab.');
  }
  if (sheet.getRange('J2').getValue() !== 'READY') throw new Error('The category table is incomplete. Choose Start / open setup again.');
  var count = Math.max(sheet.getLastRow() - 5, 0);
  var values = count ? sheet.getRange(6, 1, count, 2).getValues() : [];
  return ClaimCore.categories(values.filter(function (row) {
    return row.some(function (value) { return String(value).trim() !== ''; });
  }).map(function (row) { return { name: row[0], prefix: row[1] }; }));
}
function claimSetupLayout_(book, sheet) {
  sheet.getRange('E1:E4').setValues([[KY_SETUP_MARKER_], [book.getId()], [ScriptApp.getScriptId()], ['BUILDING']]);
  sheet.getRange('A1:C32').clearContent().setFontFamily('Arial').setFontSize(11).setVerticalAlignment('top').setWrap(true);
  var rows = [
    ['KY SPEEDY CLAIMS', 'Guided setup preview', 'KY Claims is the menu at the top, beside Help. Open it to run actions.'],
    ['YOUR EVENT', '', 'Bottom tabs: KY Setup (settings), KY Categories (list), KY Results (results).'],
    ['How to start', 'Fill the blue cells below', 'At the top, open the KY Claims menu > 1. Prepare event / apply settings.'],
    ['Setting', 'Your value', 'Guidance'],
    ['Event code', '', 'Required. Example: CAMP26. Unique when combining event accounts; fixed after preparation.'],
    ['Event title', '', 'Required. Appears in voucher descriptions; fixed after preparation.'],
    ['Event folder link (optional)', '', 'A normal Drive folder for finance resources. Blank creates the claims folder in My Drive. Shared Drives are unsupported.'],
    ['Ask for congregation?', false, 'Checked: ask claimants. Unchecked: use Youth automatically.'],
    ['NEXT: CHECK THE FORM', '', 'Open the form editor link after preparing the event.'],
    ['Manual checks', 'Tick only after checking', 'Google requires the receipt-upload question to be added in the form editor.'],
    ['I checked the receipt question', false, 'Exactly one File upload question: Receipt; Required; 1 file; Image and PDF; suitable size limit.'],
    ['I checked responder settings', false, 'Collect Verified email; allow repeated responses; check who can respond. Activation relies on these manual checks.'],
    ['Then activate', 'Top menu: KY Claims > 2. Activate form', 'Check the claimant form. Use a separate test copy for sample submissions; each submission reserves a receipt number.'],
    ['EVENT STATUS', '', 'Use Refresh status to update the processed-claim counts.'],
    ['Stage', 'Not prepared', ''],
    ['Next step / last error', 'Fill event settings, then prepare the event.', ''],
    ['EVENT LINKS', '', 'Only give the claimant form link to claimants.'],
    ['Form editor', '', 'Finance: add/check the receipt-upload question and verified email collection.'],
    ['Claimant form', '', 'Share after activation and a successful fictional test submission.'],
    ['Claims register', '', 'Finance: review processed claims and errors; raw responses are separate.'],
    ['Claims folder', '', 'Finance resources, person folders, receipts, weekly vouchers and PDF snapshots.'],
    ['Parent event folder', '', 'The applied parent location, if selected.'],
    ['PROCESSED CLAIMS', '', 'Invalid responses can fail before reservation. Check raw form responses if a claim is missing.'],
    ['Completed claims', 0, 'DONE means processed, not approved or paid.'],
    ['Incomplete claims', 0, 'Resolve the recorded cause, then choose Retry incomplete submissions.'],
    ['Last refreshed', '', ''],
    ['Software', KY_SETUP_VERSION_, 'Preview; separate events and native account/access checks still apply.'],
    ['DAILY ACTIONS', '', 'Use the KY Claims menu at the top; results and PDF links appear in the KY Results tab below.'],
    ['After a PDF export', 'Review every page before printing', 'Exports use the current Singapore submission week and retain separate snapshots.'],
    ['Keep settings/state intact', '', 'Do not delete internal project properties or register metadata.'],
    ['For another event', 'Copy the blank template', 'Start / open setup initialises the copy separately. Do not distribute an event workbook containing finance results.'],
    ['Handover', 'Ask the maintainer', 'Sharing this workbook does not transfer its submission trigger to another finance IC.']
  ];
  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  sheet.getRange('B5:B7').setNumberFormat('@').setBackground('#e8f0fe');
  ['B8', 'B11:B12'].forEach(function (range) { sheet.getRange(range).insertCheckboxes().setBackground('#e8f0fe'); });
  sheet.setColumnWidth(1, 245).setColumnWidth(2, 360).setColumnWidth(3, 520);
  sheet.setFrozenRows(4);
  [1, 2, 9, 14, 17, 23, 28].forEach(function (row) {
    sheet.getRange(row, 1, 1, 3).setBackground('#17365d').setFontColor('#ffffff').setFontWeight('bold');
  });
  sheet.getRange('A1:C1').setFontSize(18);
  sheet.setRowHeight(1, 40);
  sheet.setRowHeights(2, 31, 48);
  sheet.hideColumns(4, 2);
  sheet.getRange('E4').setValue('READY');
}

function initializeClaimSetupWorkbook() {
  return claimSetupAction_('Open setup', function (book) {
    return claimLock_(function () {
      var properties = PropertiesService.getScriptProperties();
      var scriptId = ScriptApp.getScriptId();
      var sheet = book.getSheetByName(KY_SETUP_SHEET_);
      var raw = properties.getProperty('KY_CLAIM_PIPELINE');
      var config = raw ? JSON.parse(raw) : null;
      var existingResults = book.getSheetByName(KY_RESULTS_SHEET_);
      if (existingResults && existingResults.getRange('J1').getValue() !== KY_SETUP_MARKER_) {
        throw new Error('A different worksheet already uses the name KY Results. Rename that worksheet before continuing.');
      }
      var existingCategories = book.getSheetByName(KY_CATEGORIES_SHEET_);
      if (existingCategories && existingCategories.getRange('J1').getValue() !== KY_SETUP_MARKER_) {
        throw new Error('A different worksheet already uses the name KY Categories. Rename that worksheet before continuing.');
      }
      var fresh = !sheet || sheet.getLastRow() === 0;
      if (sheet && !fresh && sheet.getRange('E1').getValue() !== KY_SETUP_MARKER_) {
        throw new Error('A different worksheet already uses the name KY Setup. Rename that worksheet before continuing.');
      }
      if (sheet && !fresh) claimSetupCurrencyHeading_(sheet);
      var copied = !fresh && sheet.getRange('E2').getValue() !== book.getId();
      var incomplete = !fresh && sheet.getRange('E4').getValue() !== 'READY';
      if (copied) {
        var originalScript = sheet.getRange('E3').getValue();
        if (!originalScript || originalScript === scriptId ||
            properties.getProperty('KY_SETUP_SCRIPT_ID') === scriptId ||
            (config && (config.installationScriptId === scriptId ||
              (config.installationScriptId !== originalScript && properties.getProperty('KY_SETUP_SCRIPT_ID') !== originalScript)))) {
          throw new Error('This project already owns an event or has an inconsistent binding. No event state was reset; ask the maintainer to review it.');
        }
        // Only the copied project's properties are cleared. Never delete or alter source resources.
        KY_SETUP_OWNED_PROPERTIES_.forEach(function (key) { properties.deleteProperty(key); });
        fresh = true;
      } else if (fresh && raw) {
        throw new Error('This project already contains an event. Ask the maintainer to migrate it; no state was reset.');
      } else if (!fresh && sheet.getRange('E3').getValue() !== scriptId) {
        throw new Error('The setup workbook and script project do not match. No state was reset.');
      }
      if (incomplete && !copied) {
        if (raw) throw new Error('An event exists with an incomplete setup layout. Ask the maintainer to review it; no state was reset.');
        fresh = true;
      }
      // Validate reserved names before changing settings or the copied project.
      var results = claimSetupResultsSheet_(book);
      if (!sheet) sheet = book.insertSheet(KY_SETUP_SHEET_);
      if (fresh) {
        claimSetupLayout_(book, sheet);
        results.getRange(1, 1, results.getMaxRows(), 8).clearContent();
      }
      claimSetupCategoriesSheet_(book, fresh);
      claimSetupOptions_(sheet, fresh);
      claimSetupText_(sheet, 'B3', 'Event settings, categories, then optional currency');
      claimSetupText_(sheet, 'C1', 'KY Claims is the menu at the top, beside Help. Open it to run actions.');
      claimSetupText_(sheet, 'C2', 'Bottom tabs: KY Setup (settings), KY Categories (list), KY Results (results).');
      claimSetupText_(sheet, 'C3', 'Fill event settings and categories. Use KY Claims > Set up currency (optional), then 1. Prepare event / apply settings.');
      claimSetupText_(sheet, 'B13', 'Top menu: KY Claims > 2. Activate form');
      claimSetupText_(sheet, 'C13', 'Check the claimant form. Use a separate test copy for sample submissions; each submission reserves a receipt number.');
      claimSetupText_(sheet, 'C28', 'Use the KY Claims menu at the top; results and PDF links appear in the KY Results tab below.');
      claimSetupText_(sheet, 'B27', KY_SETUP_VERSION_);
      claimSetupText_(sheet, 'A33', 'Cancelled claims');
      claimSetupText_(sheet, 'C33', 'Numbers and receipts retained. Pending voucher updates are also counted as incomplete.');
      if (fresh || sheet.getRange('B33').getValue() === '') claimSetupText_(sheet, 'B33', 0);
      sheet.getRange('A33:C33').setFontFamily('Arial').setFontSize(11).setWrap(true).setVerticalAlignment('top');
      sheet.setRowHeight(33, 48);
      sheet.getRange('C1').setFontSize(11);
      sheet.setRowHeight(1, 48);
      properties.setProperty('KY_SETUP_SCRIPT_ID', scriptId);
      book.setActiveSheet(sheet);
      return { message: fresh ? 'Fill event settings and categories, optionally set up currency, then choose Prepare event.' : 'Setup opened. Existing settings and resources retained.' };
    });
  }, true);
}

function claimSetupSettings_(sheet, book) {
  if (sheet.getRange('E5').getValue() !== 'KY_OPTIONS_V1') throw new Error('Choose Start / open setup to finish the updated settings layout.');
  var values = sheet.getRange('B5:B8').getValues().map(function (row) { return row[0]; });
  var code = String(values[0] || '').trim().toUpperCase();
  var title = String(values[1] || '').trim();
  if (!/^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(code)) throw new Error('Enter an event code: up to 40 letters, digits, underscores or hyphens; start with a letter or digit.');
  if (!title || title.length > 150) throw new Error('Enter an event title of 1 to 150 characters.');
  if (values[3] !== true && values[3] !== false) throw new Error('Use the Ask for congregation checkbox.');
  var currency = ClaimCore.currencySettings(sheet.getRange('B35').getValue(), sheet.getRange('B36').getValue());
  return { code: code, title: title, parent: claimParentFolderId_(values[2]), ask: values[3], categories: claimSetupCategories_(book), alternateCurrency: currency.alternateCurrency, exchangeRate: currency.exchangeRate };
}

function configureClaimCurrencyEvent() {
  return claimSetupAction_('Set up currency', function (book, sheet) {
    if (sheet.getRange('E5').getValue() !== 'KY_OPTIONS_V1') throw new Error('Choose Start / open setup to finish the updated settings layout.');
    var original = sheet.getRange('B35:B36').getValues();
    var ui = SpreadsheetApp.getUi();
    var choice = ui.alert('Add an alternate currency?',
      'SGD is always available.\nYes: enter one alternate currency code, such as IDR, and the finance-proposed exchange rate.\nNo: use SGD only.\nCancel: keep the current setup values.', ui.ButtonSet.YES_NO_CANCEL);
    if (choice !== ui.Button.YES && choice !== ui.Button.NO) return { status: 'ABORTED' };
    var currency = { alternateCurrency: '', exchangeRate: '1' };
    if (choice === ui.Button.YES) {
      var code = ui.prompt('Alternate currency code', 'Enter one three-letter currency code other than SGD, for example IDR.', ui.ButtonSet.OK_CANCEL);
      if (code.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
      if (!code.getResponseText().trim()) throw new Error('Enter an alternate currency code, for example IDR.');
      var checkedCode = ClaimCore.currencySettings(code.getResponseText(), '1').alternateCurrency;
      var rate = ui.prompt('Proposed exchange rate',
        'Enter how many SGD reimburse 1 ' + checkedCode + '. Use a positive rate with up to six decimal places. Finance supplies this rate; no market rate is fetched.', ui.ButtonSet.OK_CANCEL);
      if (rate.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
      currency = ClaimCore.currencySettings(checkedCode, rate.getResponseText());
    }
    var summary = currency.alternateCurrency ?
      'Currencies: SGD and ' + currency.alternateCurrency + '.\nProposed rate: 1 ' + currency.alternateCurrency + ' = ' + currency.exchangeRate + ' SGD.' :
      'Use SGD only. The alternate currency code and rate will be cleared from setup.';
    if (ui.alert('Confirm currency setup', summary + '\n\nSave these setup values? Then choose 1. Prepare event / apply settings to apply them. Recorded claims retain their original currency and rate.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return { status: 'ABORTED' };
    // Prompts release the Apps Script lock. Recheck the draft and binding before saving.
    return claimLock_(function () {
      claimSetupSheet_(book);
      if (JSON.stringify(sheet.getRange('B35:B36').getValues()) !== JSON.stringify(original)) {
        throw new Error('Currency setup changed while the prompts were open. Review the current values and try again.');
      }
      sheet.getRange('B35:B36').setNumberFormat('@').setValues([[currency.alternateCurrency], [currency.alternateCurrency ? currency.exchangeRate : '']]);
      book.setActiveSheet(sheet);
      return { status: 'SAVED', message: 'Currency setup saved. Choose 1. Prepare event / apply settings to apply it.' };
    });
  });
}
function claimSetupApply_(sheet, book) {
  var settings = claimSetupSettings_(sheet, book);
  var config = claimConfig_(false);
  if (config && (config.eventCode !== settings.code || config.eventTitle !== settings.title)) {
    throw new Error('Event code and title are fixed after preparation. Use another copy of the blank setup workbook for another event.');
  }
  ClaimCore.categoryChanges(config && config.categories, settings.categories, config && config.active);
  var properties = PropertiesService.getScriptProperties();
  properties.setProperty('PIPELINE_EVENT_CODE', settings.code);
  properties.setProperty('PIPELINE_EVENT_TITLE', settings.title);
  properties.setProperty('PIPELINE_ASK_CONGREGATION', String(settings.ask));
  properties.setProperty('PIPELINE_CATEGORIES', JSON.stringify(settings.categories));
  properties.setProperty('PIPELINE_ALTERNATE_CURRENCY', settings.alternateCurrency);
  properties.setProperty('PIPELINE_EXCHANGE_RATE', settings.exchangeRate);
  if (settings.parent) properties.setProperty('PIPELINE_PARENT_FOLDER_ID', settings.parent);
  else properties.deleteProperty('PIPELINE_PARENT_FOLDER_ID');
  return settings;
}
function claimSetupStatus_(book, sheet) {
  var config = claimConfig_(false);
  var status = config && config.formId && config.setupWorkbookPrepared ? claimStatus_(config) : null;
  var active = Boolean(config && config.active);
  claimSetupText_(sheet, 'B15', active ? 'Accepting submissions' : status ? 'Form checks needed' : 'Not prepared / preparation incomplete');
  claimSetupText_(sheet, 'B16', active ? 'Check the claimant form and review Claims before exporting PDFs. Use a separate test copy for sample submissions.' : status ? 'Open the form editor, complete both checks above, then choose Activate form.' : 'Fill event settings, then choose Prepare event. Rerun after resolving an interruption.');
  ['formEditUrl', 'formSubmitUrl', 'registerUrl', 'folderUrl', 'parentFolderUrl'].forEach(function (key, index) {
    claimSetupText_(sheet, 'B' + (18 + index), status && status[key] || '');
  });
  if (config && config.registerId) {
    var records = claimStore_(SpreadsheetApp.openById(config.registerId)).records();
    claimSetupText_(sheet, 'B24', records.filter(function (record) { return record.status === 'DONE'; }).length);
    claimSetupText_(sheet, 'B25', records.filter(function (record) {
      return record.status !== 'DONE' && (record.status !== 'CANCELLED' || !record.cancellation || record.cancellation.pending);
    }).length);
    claimSetupText_(sheet, 'B33', records.filter(function (record) { return record.status === 'CANCELLED'; }).length);
  }
  if (config && config.registerId && typeof getWeeklyClaimExportSettings === 'function') {
    var schedule = getWeeklyClaimExportSettings();
    claimSetupText_(sheet, 'B40', schedule.enabled ? 'Sunday, approximately ' + schedule.hour + ':00 Singapore' : 'Automatic exports disabled');
    if (schedule.lastRun) claimSetupText_(sheet, 'B41', JSON.stringify(schedule.lastRun));
  }
  claimSetupText_(sheet, 'B26', Utilities.formatDate(new Date(), 'Asia/Singapore', 'yyyy-MM-dd HH:mm:ss') + ' Singapore');
  return status;
}
function prepareClaimEvent() {
  return claimSetupAction_('Prepare event', function (book, sheet) {
    return claimLock_(function () {
      claimSetupApply_(sheet, book);
      var status = setupClaimPipeline_();
      var config = claimConfig_(true);
      config.installationScriptId = ScriptApp.getScriptId();
      config.setupWorkbookPrepared = true;
      saveClaimConfig_(config);
      claimSetupStatus_(book, sheet);
      return status;
    });
  });
}
function activateClaimEvent() {
  return claimSetupAction_('Activate form', function (book, sheet) {
    return claimLock_(function () {
      var settings = claimSetupSettings_(sheet, book);
      var config = claimConfig_(true);
      if (!config.setupWorkbookPrepared) throw new Error('Preparation is incomplete. Choose Prepare event again before activation.');
      var properties = PropertiesService.getScriptProperties();
      if (config.eventCode !== settings.code || config.eventTitle !== settings.title ||
          properties.getProperty('PIPELINE_ASK_CONGREGATION') !== String(settings.ask) ||
          JSON.stringify(config.categories || []) !== JSON.stringify(settings.categories) ||
          (config.alternateCurrency || '') !== settings.alternateCurrency || (config.exchangeRate || '1') !== settings.exchangeRate ||
          claimParentFolderId_(properties.getProperty('PIPELINE_PARENT_FOLDER_ID')) !== settings.parent) {
        throw new Error('Settings changed. Choose Prepare event / apply settings before activation.');
      }
      if (sheet.getRange('B11').getValue() !== true || sheet.getRange('B12').getValue() !== true) {
        throw new Error('Check the receipt question and responder settings in the form editor, then tick both manual checks.');
      }
      var status = activateClaimPipeline_();
      claimSetupStatus_(book, sheet);
      return status;
    });
  });
}
function refreshClaimSetup() {
  return claimSetupAction_('Refresh status', function (book, sheet) {
    return claimLock_(function () { return claimSetupStatus_(book, sheet); });
  });
}
function retryClaimEvent() {
  return claimSetupAction_('Retry submissions', function (book, sheet) {
    var results = retryPendingClaimSubmissions();
    claimSetupWriteResults_(book, 'Retry submissions', results.map(function (result, index) {
      return ['Submission ' + (index + 1), '', result.status, '', '', '', '', result.error || ''];
    }), results.length ? 'Attempts: ' + results.length : 'No pending responses found.');
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    return results;
  });
}
function exportClaimEvent() {
  return claimSetupAction_('Export PDFs', function (book, sheet) {
    var summary = exportWeeklyClaimVouchers();
    claimSetupWriteResults_(book, 'PDF export: week of ' + summary.week, summary.results.map(function (result) {
      return [result.fullName || result.personKey, result.week, result.status, result.pdfUrl || '', result.workbookUrl || '',
        result.claimCount || '', typeof result.totalCents === 'number' ? result.totalCents / 100 : '', result.error || ''];
    }), 'Exported: ' + summary.exported + ' | Failed: ' + summary.failed + ' | Skipped: ' + summary.skipped);
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    book.setActiveSheet(book.getSheetByName(KY_RESULTS_SHEET_));
    return summary;
  });
}
function cancelClaimEvent() {
  return claimSetupAction_('Cancel claim', function (book, sheet) {
    var ui = SpreadsheetApp.getUi();
    // Prompts suspend execution and release Apps Script locks. Only lock the reads/writes between prompts.
    var receipt = ui.prompt('Cancel claim', 'Enter the receipt number or full reference from this event\'s Claims register.', ui.ButtonSet.OK_CANCEL);
    if (receipt.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
    var record = claimLock_(function () {
      var config = claimConfig_(true);
      return claimFindCancellation_(claimStore_(SpreadsheetApp.openById(config.registerId)).records(), receipt.getResponseText());
    });
    if (record.status === 'CANCELLED') throw new Error('This claim is already cancelled. Use Retry incomplete submissions if its voucher update is pending.');
    var reason = ui.prompt('Cancellation reason', 'Enter a reason (1 to 500 characters). Cancellation is permanent. To amend an active claim, close this prompt and use Review / correct a claim.', ui.ButtonSet.OK_CANCEL);
    if (reason.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
    var text = reason.getResponseText().trim();
    if (!text || text.length > 500) throw new Error('Enter a cancellation reason of 1 to 500 characters.');
    var confirmation = ClaimCore.receiptDisplay(record) + ' · ' + record.reference + '\n' + record.payload.fullName + '\nWeek of ' + record.week +
      '\nSGD ' + (record.payload.amountCents / 100).toFixed(2) + '\n' + record.payload.description + '\n\nReason: ' + text +
      '\n\nKeep the number and receipt; remove this claim from the active voucher. Earlier PDFs remain: replace any previously prepared or submitted voucher. This does not reverse a payment. Continue?';
    if (ui.alert('Confirm cancellation', confirmation, ui.ButtonSet.YES_NO) !== ui.Button.YES) return { status: 'ABORTED' };
    var result = cancelClaimSubmission(record.receiptNumber, text);
    claimSetupWriteResults_(book, 'Cancel claim: ' + result.reference, [
      [result.payload.fullName, result.week, result.status, '', result.weeklyFileId ? 'https://docs.google.com/spreadsheets/d/' + result.weeklyFileId + '/edit' : '', '', '', result.cancellation.reason]
    ], 'Cancelled. Earlier PDFs remain: re-export the affected week and replace any previously prepared or submitted voucher.');
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    book.setActiveSheet(book.getSheetByName(KY_RESULTS_SHEET_));
    return result;
  });
}
function claimSetupWriteResults_(book, title, rows, summary) {
  var sheet = claimSetupResultsSheet_(book);
  var count = Math.max(sheet.getLastRow(), rows.length + 5, 7);
  if (sheet.getMaxRows() < count) sheet.insertRowsAfter(sheet.getMaxRows(), count - sheet.getMaxRows());
  sheet.getRange(1, 1, count, 8).clearContent();
  sheet.getRange('A1:H2').setBackground('#17365d').setFontColor('#ffffff').setFontWeight('bold');
  claimSetupText_(sheet, 'A1', title);
  claimSetupText_(sheet, 'A2', summary);
  claimSetupText_(sheet, 'A3', 'Latest action only. PDF files remain in each claimant folder; inspect every page before printing.');
  sheet.getRange('A5:H5').setValues([['Claimant / submission', 'Week', 'Result', 'PDF', 'Workbook', 'Claims', 'Total', 'Details']]).setFontWeight('bold');
  if (rows.length) sheet.getRange(6, 1, rows.length, 8).setValues(rows.map(function (row) {
    return row.map(function (value) { return typeof value === 'string' ? VoucherCore.literal(value) : value; });
  }));
  sheet.getRange(1, 1, count, 8).setWrap(true).setVerticalAlignment('top').setFontFamily('Arial');
  sheet.setRowHeights(1, 2, 56).setRowHeight(3, 48).setRowHeight(5, 38);
  sheet.setRowHeights(6, count - 5, 72);
  sheet.getRange('G6:G' + count).setNumberFormat('0.00');
  sheet.setColumnWidths(1, 5, 210).setColumnWidths(6, 2, 90).setColumnWidth(8, 380).setFrozenRows(5);
}
function claimSetupAction_(title, callback, initializing) {
  var book = claimSetupBook_();
  var sheet;
  try {
    if (!initializing) sheet = claimSetupSheet_(book);
    var result = callback(book, sheet);
    book.toast(result && result.status === 'ABORTED' ? title + ' closed. No changes made.' : result && result.message ? result.message : title + ' complete. See KY Setup / KY Results.', 'KY Claims', 6);
    return result;
  } catch (error) {
    var message = String(error.message || error).slice(0, 1500);
    // Do not write into copied/foreign sheets until their binding has been verified.
    if (sheet) claimSetupText_(sheet, 'B16', title + ': ' + message);
    book.toast(message, 'KY Claims — action needs attention', 10);
    console.error(title + ': ' + message);
    return { status: 'ERROR', error: message };
  }
}

// Append new inputs without moving the established event settings or internal binding.
function claimSetupCurrencyHeading_(sheet) {
  var currencyHeading = ['CURRENCY (OPTIONAL)', 'Choose SGD only or add one currency', 'Before preparing: KY Claims > Set up currency (optional). You can also edit B35/B36 directly.'];
  if (sheet.getRange('A34:C34').getValues()[0].some(function (value, index) { return value !== '' && value !== currencyHeading[index]; })) {
    throw new Error('Row 34 contains other content. Move that content before opening the updated currency setup.');
  }
  return currencyHeading;
}
function claimSetupOptions_(sheet, reset) {
  var marker = sheet.getRange('E5').getValue();
  var currencyHeading = claimSetupCurrencyHeading_(sheet);
  if (!reset && marker !== 'KY_OPTIONS_V1' && marker !== 'KY_OPTIONS_BUILDING' && sheet.getRange('A35:C42').getValues().some(function (row) {
    return row.some(function (value) { return value !== ''; });
  })) throw new Error('Rows 35–42 contain other content. Move that content before opening the updated setup.');
  if (reset || marker !== 'KY_OPTIONS_V1') {
    var config = claimConfig_(false) || {};
    sheet.getRange('E5').setValue('KY_OPTIONS_BUILDING');
    sheet.getRange('A35:C42').setValues([
      ['Alternate currency (optional)', config.alternateCurrency || '', 'Three-letter code, for example IDR. Leave blank for SGD only. Apply with Prepare event.'],
      ['SGD for 1 alternate unit', config.exchangeRate || '', 'Example: 0.30 means 1 MYR = 0.30 SGD. Each claim retains its original rate.'],
      ['WEEKLY PDF SCHEDULE', '', 'Optional. Apply using KY Claims > Apply weekly export schedule.'],
      ['Enable Sunday exports?', false, 'Off by default. Exports are snapshots; later Sunday claims need a manual re-export.'],
      ['Sunday export hour (Singapore)', 20, '18–23. Default 20 means approximately 8–9 p.m.; Google does not guarantee an exact minute.'],
      ['Schedule status', 'Not applied', 'A copied workbook must activate its own form and apply its own schedule.'],
      ['Last automatic export', '', 'Use Refresh status to check the latest scheduled result.'],
      ['Correcting information', 'Use the KY Claims menu', 'Review / correct a claim records corrections. Editing raw response cells does not repair claims.']
    ]);
    sheet.getRange('B35:B36').setNumberFormat('@').setBackground('#e8f0fe');
    sheet.getRange('B38').insertCheckboxes().setBackground('#e8f0fe');
    sheet.getRange('B39').setNumberFormat('0').setBackground('#e8f0fe');
    sheet.getRange('A35:C42').setFontFamily('Arial').setFontSize(11).setWrap(true).setVerticalAlignment('top');
    sheet.getRange('A37:C37').setBackground('#17365d').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setRowHeights(35, 8, 56);
    sheet.getRange('E5').setValue('KY_OPTIONS_V1');
  }
  sheet.getRange('A34:C34').setValues([currencyHeading]).setFontFamily('Arial').setFontSize(11).setWrap(true).setVerticalAlignment('top').setBackground('#17365d').setFontColor('#ffffff').setFontWeight('bold');
  sheet.setRowHeight(34, 56);
  claimSetupText_(sheet, 'C29', 'Current or selected Singapore submission week. Every manual export creates a separate PDF snapshot.');
}
function claimSetupExportSummary_(book, summary) {
  claimSetupWriteResults_(book, 'PDF export: week of ' + summary.week, summary.results.map(function (result) {
    return [result.fullName || result.personKey, result.week, result.status, result.pdfUrl || '', result.workbookUrl || '',
      result.claimCount || '', typeof result.totalCents === 'number' ? result.totalCents / 100 : '', result.error || ''];
  }), 'Exported: ' + summary.exported + ' | Failed: ' + summary.failed + ' | Skipped: ' + summary.skipped);
  book.setActiveSheet(book.getSheetByName(KY_RESULTS_SHEET_));
}
function exportPreviousClaimEvent() {
  return claimSetupAction_('Export another week', function (book, sheet) {
    var weeks = getClaimExportWeeks();
    if (!weeks.length) throw new Error('No recorded claim weeks are available.');
    var ui = SpreadsheetApp.getUi();
    var reply = ui.prompt('Choose the week to export', 'Enter a Monday date exactly as shown (YYYY-MM-DD):\n' + weeks.join('\n'), ui.ButtonSet.OK_CANCEL);
    if (reply.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
    var week = reply.getResponseText().trim();
    if (weeks.indexOf(week) === -1) throw new Error('Choose one of the listed Monday dates.');
    var summary = exportWeeklyClaimVouchers(week);
    claimSetupExportSummary_(book, summary);
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    return summary;
  });
}
function scheduleClaimEvent() {
  return claimSetupAction_('Apply weekly export schedule', function (book, sheet) {
    var enabled = sheet.getRange('B38').getValue();
    var hour = sheet.getRange('B39').getValue();
    if (enabled !== true && enabled !== false) throw new Error('Use the Enable Sunday exports checkbox.');
    if (String(hour).trim() === '' || !Number.isInteger(Number(hour)) || Number(hour) < 18 || Number(hour) > 23) throw new Error('Enter a Sunday export hour from 18 to 23.');
    var settings = configureWeeklyClaimExport(enabled, Number(hour));
    claimSetupText_(sheet, 'B40', enabled ? 'Sunday, approximately ' + Number(hour) + ':00–' + (Number(hour) + 1) + ':00 Singapore' : 'Automatic exports disabled');
    return settings;
  });
}
function correctClaimEvent() {
  return claimSetupAction_('Review / correct a claim', function (book, sheet) {
    var ui = SpreadsheetApp.getUi();
    function ask(title, message) {
      var reply = ui.prompt(title, message, ui.ButtonSet.OK_CANCEL);
      return reply.getSelectedButton() === ui.Button.OK ? reply.getResponseText() : null;
    }
    var candidates = listClaimCorrectionCandidates().filter(function (item) { return item.status === 'ERROR' || item.status === 'UNRECORDED'; });
    var page = 0, selector;
    while (true) {
      var choices = candidates.slice(page * 20, (page + 1) * 20).map(function (item, index) {
        return 'RAW' + (page * 20 + index + 1) + ': ' + item.email + ' | ' + (item.week || item.submittedAt || '') + ' | ' + (item.error || item.status);
      }).join('\n');
      selector = ask('Find the claim', 'Enter a receipt number, event reference or Form response ID. For an incomplete response below enter RAW1, RAW2, etc.\nPage ' + (page + 1) + ' of ' + Math.max(1, Math.ceil(candidates.length / 20)) + '. Enter NEXT or BACK to change page.\n' + choices);
      if (selector === null) return { status: 'ABORTED' };
      selector = selector.trim();
      if (selector.toUpperCase() === 'NEXT') { page = Math.min(page + 1, Math.max(0, Math.ceil(candidates.length / 20) - 1)); continue; }
      if (selector.toUpperCase() === 'BACK') { page = Math.max(0, page - 1); continue; }
      break;
    }
    if (/^RAW\d+$/i.test(selector)) {
      var chosen = candidates[Number(selector.slice(3)) - 1];
      if (!chosen) throw new Error('Choose one of the listed incomplete responses.');
      selector = chosen.responseId;
    }
    var fields = { 'Full name': 'fullName', 'Payment details': 'paymentDetails', 'Payment method': 'paymentType',
      'Purchase date': 'purchaseDate', 'Description': 'description', 'Congregation': 'congregation',
      'Category': 'category', 'Receipt type': 'receiptType', 'Amount': 'amount', 'Currency': 'currency' };
    var selected = ask('Choose information to correct', 'Enter one or more labels, separated by commas. Correct all invalid fields together:\n' + Object.keys(fields).join('\n'));
    if (selected === null) return { status: 'ABORTED' };
    var labels = selected.split(',').map(function (value) {
      var label = Object.keys(fields).find(function (key) { return key.toLowerCase() === value.trim().toLowerCase(); });
      if (!label) throw new Error('Choose labels from the displayed list.');
      return label;
    });
    var changes = {};
    for (var index = 0; index < labels.length; index += 1) {
      var field = labels[index];
      var value = ask('Correct ' + field, 'Enter the corrected value. Payment method: PayNow or Bank account. Dates: YYYY-MM-DD. Currency: SGD or the configured alternate code.\nName/payment changes apply to all active claims for this person in the same week.');
      if (value === null) return { status: 'ABORTED' };
      changes[fields[field]] = value;
    }
    var plan = previewClaimCorrection(selector.trim(), changes);
    var reason = ask('Correction reason', 'Explain the correction (1–500 characters). Original information is retained in history.');
    if (reason === null) return { status: 'ABORTED' };
    var preview = (plan.affected || []).slice(0, 5).map(function (item) {
      return (item.reference || item.id || plan.responseId) + '\n' + Object.keys(changes).map(function (key) {
        var before = item.before && item.before.payload || item.before || {};
        var after = item.after && item.after.payload || item.after || {};
        if (key === 'amount' || key === 'currency') return 'Amount / conversion: ' + claimSetupAmountText_(before) + ' → ' + claimSetupAmountText_(after);
        return key + ': ' + String(before[key] === undefined ? '(not recorded)' : before[key]) + ' → ' + String(after[key] === undefined ? changes[key] : after[key]);
      }).join('\n');
    }).join('\n\n') + '\nAffected claims: ' + (plan.affected || []).length;
    if (ui.alert('Confirm correction', preview + '\n\nReason: ' + reason + '\n\nEarlier PDFs remain unchanged. Review and re-export the affected week after correction. Continue?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return { status: 'ABORTED' };
    var result = applyClaimCorrection(plan, reason);
    claimSetupWriteResults_(book, 'Claim correction', [[selector, plan.week || '', result.state || result.status || 'APPLIED', '', '', '', '', 'Review the updated voucher and create replacement PDFs where needed.']], 'Original values and correction reason are retained.');
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    return result;
  });
}
function regenerateClaimEvent() {
  return claimSetupAction_('Rebuild a person’s claims folder', function (book, sheet) {
    var ui = SpreadsheetApp.getUi();
    var reply = ui.prompt('Select the person', 'Enter the collected claimant email from the claims register. Existing PDFs and original claim numbers will be retained.', ui.ButtonSet.OK_CANCEL);
    if (reply.getSelectedButton() !== ui.Button.OK) return { status: 'ABORTED' };
    var plan = previewClaimantRegeneration(reply.getResponseText().trim());
    if (plan.missingReceipts && plan.missingReceipts.length) throw new Error('Rebuild not started. Restore these receipt files or their access first: ' + plan.missingReceipts.map(function (item) { return item.reference + ': ' + item.error; }).join('; '));
    var raw = plan.unrecordedResponses || [];
    var imported = raw.filter(function (item) { return item.processable; }).length;
    var rejected = raw.filter(function (item) { return !item.processable; });
    var sourceSummary = '\nPreviously unrecorded responses to import with NEW receipt numbers: ' + imported + '\nResponses needing separate correction: ' + rejected.length + '\n' + rejected.slice(0, 5).map(function (item) { return item.id + ': ' + item.error; }).join('\n');
    if (ui.alert('Confirm folder rebuild', 'Person: ' + reply.getResponseText().trim() + '\nWeeks: ' + (plan.weeks || []).join(', ') + sourceSummary + '\n\nRebuild recorded claims and recover available receipts. Missing receipt bytes cannot be recreated. Cancelled claims remain cancelled. Original files and PDFs are retained. Continue?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return { status: 'ABORTED' };
    var result = regenerateClaimantClaims(plan);
    claimSetupWriteResults_(book, 'Claimant folder rebuild', claimSetupRecoveryRows_(result), 'Review every affected weekly voucher; earlier PDFs remain unchanged.');
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    return result;
  });
}
function retryClaimRecoveryEvent() {
  return claimSetupAction_('Retry interrupted recovery', function (book, sheet) {
    var result = retryClaimRecovery();
    claimSetupWriteResults_(book, 'Recovery retry', result.reduce(function (rows, job) { return rows.concat(claimSetupRecoveryRows_(job)); }, []), 'Review recovery results before exporting replacement PDFs.');
    claimLock_(function () { claimSetupStatus_(book, sheet); });
    return result;
  });
}

function claimSetupAmountText_(payload) {
  if (typeof payload.amountCents !== 'number') return '(not recorded)';
  var currency = payload.currency || 'SGD';
  var original = payload.originalAmountCents === undefined ? payload.amountCents : payload.originalAmountCents;
  return currency + ' ' + (original / 100).toFixed(2) + ' = SGD ' + (payload.amountCents / 100).toFixed(2) + ' (rate ' + (payload.exchangeRate || '1') + ')';
}
function claimSetupRecoveryRows_(job) {
  var records = job.records || [], weeks = job.weeks || [];
  var rows = weeks.map(function (week) {
    var selected = records.filter(function (record) { return record.week === week; });
    var active = selected.filter(function (record) { return record.status !== 'CANCELLED'; });
    return [job.personKey || job.id, week, job.state || 'PENDING', '',
      selected.length && selected[0].weeklyFileId ? 'https://docs.google.com/spreadsheets/d/' + selected[0].weeklyFileId + '/edit' : '',
      active.length, active.reduce(function (total, record) { return total + record.payload.amountCents; }, 0) / 100,
      (job.error || 'Earlier PDFs retained. Review this voucher before exporting replacement PDFs.').slice(0, 1500)];
  });
  if (!rows.length) rows.push([job.personKey || job.id || 'Recovery', '', job.state || 'PENDING', '', '', '', '', (job.error || 'No weekly vouchers were rebuilt.').slice(0, 1500)]);
  (job.unrecordedResponses || []).filter(function (item) { return !item.processable; }).forEach(function (item) {
    rows.push([job.personKey, '', 'NEEDS CORRECTION', '', '', '', '', 'Response ' + item.id + ': ' + String(item.error).slice(0, 1500)]);
  });
  return rows;
}
