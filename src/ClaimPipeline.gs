/** One test event per Apps Script project. All responses remain in Forms as well. */
var CLAIM_RETRY_CURSOR_ = 'KY_CLAIM_RETRY_CURSOR';

function claimLock_(callback) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return callback(); } finally { lock.releaseLock(); }
}
function claimConfig_(required) {
  var properties = PropertiesService.getScriptProperties();
  var raw = properties.getProperty('KY_CLAIM_PIPELINE');
  var boundScript = properties.getProperty('KY_SETUP_SCRIPT_ID');
  if (boundScript && boundScript !== ScriptApp.getScriptId()) {
    throw new Error('This is a copied setup workbook. Choose KY Claims > Start / open setup before using this copy.');
  }
  if (!raw && required) throw new Error('Run setupClaimPipeline first.');
  var config = raw ? JSON.parse(raw) : null;
  if (config && config.installationScriptId && config.installationScriptId !== ScriptApp.getScriptId()) {
    throw new Error('This event belongs to another script project. Initialise a new event in your copied setup workbook.');
  }
  return config;
}
function claimConfigSize_(config) {
  return encodeURIComponent(JSON.stringify(config)).replace(/%[A-F0-9]{2}/g, 'x').length;
}
function saveClaimConfig_(config) {
  if (claimConfigSize_(config) > 8500) throw new Error('Event configuration and exchange-rate history are full. Ask the maintainer to review this event; no saved rate history was removed.');
  PropertiesService.getScriptProperties().setProperty('KY_CLAIM_PIPELINE', JSON.stringify(config));
}
function claimParentFolderId_(value) {
  value = String(value || '').trim();
  if (!value) return null;
  if (/^[\w-]+$/.test(value)) return value;
  var match = value.match(/^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)\/?(?:\?[^#]*)?(?:#.*)?$/);
  if (!match) throw new Error('PIPELINE_PARENT_FOLDER_ID must be a Drive folder ID or a https://drive.google.com/drive/folders/... link.');
  return match[1];
}
function claimDestinationFolder_(id) {
  if (typeof Drive === 'undefined' || !Drive.Files || typeof Drive.Files.get !== 'function') {
    throw new Error('Enable the Advanced Drive service before choosing an event folder.');
  }
  var metadata = Drive.Files.get(id, {
    fields: 'id,mimeType,driveId,capabilities(canAddChildren)', supportsAllDrives: true
  });
  if (metadata.mimeType !== 'application/vnd.google-apps.folder') throw new Error('Choose an event folder, not a file or shortcut.');
  if (metadata.driveId) throw new Error('Choose a normal Drive folder; receipt-upload forms cannot be stored in a Workspace Shared Drive.');
  if (!metadata.capabilities || metadata.capabilities.canAddChildren !== true) {
    throw new Error('You need permission to add files and folders to the selected event folder.');
  }
  var folder = DriveApp.getFolderById(id);
  if (folder.isTrashed()) throw new Error('The selected event folder is in the trash.');
  return folder;
}
function claimRootFolder_(config) {
  var raw = PropertiesService.getScriptProperties().getProperty('PIPELINE_PARENT_FOLDER_ID');
  var parentId = claimParentFolderId_(raw);
  // Resolve and validate a chosen destination before creating or moving anything.
  var parent = parentId ? claimDestinationFolder_(parentId) : null;
  if (!config.rootFolderId) {
    var name = 'KY Claims Test - ' + config.eventCode + ' - ' + config.eventId.slice(0, 8);
    var created = parent ? parent.createFolder(name) : DriveApp.createFolder(name);
    config.rootFolderId = created.getId();
    config.parentFolderId = parent ? parent.getId() : null;
    saveClaimConfig_(config);
    return created;
  }
  var folder = DriveApp.getFolderById(config.rootFolderId);
  if (parent) {
    if (parent.getId() === folder.getId()) throw new Error('Choose the event folder outside the existing claims folder.');
    var parents = folder.getParents();
    var alreadyPlaced = false;
    while (parents.hasNext()) {
      if (parents.next().getId() === parent.getId()) alreadyPlaced = true;
    }
    if (!alreadyPlaced) folder.moveTo(parent);
    // Save only after a successful move; a retry can detect a lost acknowledgement.
    if (config.parentFolderId !== parent.getId()) {
      config.parentFolderId = parent.getId();
      saveClaimConfig_(config);
    }
  }
  return folder;
}
function claimConfigureCongregation_(form, config) {
  var value = PropertiesService.getScriptProperties().getProperty('PIPELINE_ASK_CONGREGATION');
  var enabled = String(value || '').trim().toLowerCase() === 'true';
  if (!enabled && config.congregations.indexOf('Youth') === -1) {
    throw new Error('The voucher template must allow Youth before disabling the Congregation question.');
  }
  var id = config.questions.congregation;
  var item = id ? form.getItemById(id) : null;
  var matching = form.getItems().filter(function (candidate) { return candidate.getTitle() === 'Congregation'; });
  if (matching.length > 1 || (item && matching.length && matching[0].getId() !== item.getId())) {
    throw new Error('Duplicate form questions need review: Congregation');
  }
  item = item || matching[0];
  if (enabled) {
    if (!item) item = form.addListItem().setTitle('Congregation');
    if (item.getType().toString() !== 'LIST') throw new Error('Unexpected question type: Congregation');
    form.getItemById(item.getId()).asListItem().setChoiceValues(config.congregations).setRequired(true);
    config.questions.congregation = item.getId();
  } else {
    if (item) form.deleteItem(item);
    delete config.questions.congregation;
  }
  saveClaimConfig_(config);
}
function claimCategoriesSetting_() {
  var raw = PropertiesService.getScriptProperties().getProperty('PIPELINE_CATEGORIES');
  if (!raw) return [];
  var values;
  try { values = JSON.parse(raw); }
  catch (error) { throw new Error('The category setting is unreadable. Apply the list from KY Categories again.'); }
  return ClaimCore.categories(values);
}
function claimConfigureCategories_(form, config, categories) {
  var previous = config.categories || [];
  ClaimCore.categoryChanges(previous, categories, config.active);
  if (!previous.length && categories.length && config.active) {
    throw new Error('Set up categories before activating the form. Ask the maintainer to review an existing active event.');
  }
  if (!previous.length && categories.length && form.getResponses().length) {
    throw new Error('This form already has responses. Ask the maintainer to review existing claims before enabling categories.');
  }
  var fields = [
    ['category', 'Expense category', categories.map(function (value) { return value.name; })],
    ['receiptType', 'Receipt type', ['Hardcopy', 'E-receipt']]
  ];
  // Check both names/types before editing either question.
  var items = fields.map(function (field) {
    var id = config.questions[field[0]];
    var saved = id ? form.getItemById(id) : null;
    var matching = form.getItems().filter(function (item) { return item.getTitle() === field[1]; });
    if (matching.length > 1 || (saved && matching.length && matching[0].getId() !== saved.getId())) {
      throw new Error('Duplicate form questions need review: ' + field[1]);
    }
    var item = saved || matching[0];
    if (item && item.getType().toString() !== 'LIST') throw new Error('Unexpected question type: ' + field[1]);
    if (id && !saved) throw new Error('A category or receipt-type question was deleted. Ask the maintainer to restore it.');
    if (config.active && previous.length && !saved) throw new Error('A category or receipt-type question was deleted. Ask the maintainer to restore it.');
    if (field[0] === 'category' && !categories.length && !id && item) {
      throw new Error('A form question already uses the reserved title: ' + field[1]);
    }
    return item;
  });
  fields.forEach(function (field, index) {
    var item = items[index];
    if (categories.length || field[0] === 'receiptType') {
      if (!item) item = form.addListItem().setTitle(field[1]);
      form.getItemById(item.getId()).asListItem().setChoiceValues(field[2]).setRequired(true);
      config.questions[field[0]] = item.getId();
    } else if (config.questions[field[0]]) {
      if (item) form.deleteItem(item);
      delete config.questions[field[0]];
    } else if (item) {
      throw new Error('A form question already uses the reserved title: ' + field[1]);
    }
  });
  config.categories = categories;
  // Publish the cutoff only after the receipt question is fully configured.
  // Interrupted upgrades must not retroactively require an absent answer.
  if (!config.receiptTypeRequiredAfter) config.receiptTypeRequiredAfter = new Date().toISOString();
  saveClaimConfig_(config);
}
function claimCurrencySettings_() {
  var properties = PropertiesService.getScriptProperties();
  return ClaimCore.currencySettings(properties.getProperty('PIPELINE_ALTERNATE_CURRENCY'), properties.getProperty('PIPELINE_EXCHANGE_RATE'));
}
function claimConfigureClaimDetails_(form, config, settings) {
  settings = settings || claimCurrencySettings_();
  var fields = [
    ['paymentType', 'Payment method', ['PayNow', 'Bank account'], 'Choose which payment details you entered: PayNow or a bank account.'],
    ['currency', 'Currency of amount entered', settings.alternateCurrency ? ['SGD', settings.alternateCurrency] : ['SGD'], 'Enter the original receipt amount in the amount question, then choose its currency here. Vouchers and reimbursement totals use SGD.']
  ];
  // Validate both existing questions before changing either list.
  var items = fields.map(function (field) {
    var saved = config.questions[field[0]] && form.getItemById(config.questions[field[0]]);
    var matching = form.getItems().filter(function (candidate) { return candidate.getTitle() === field[1]; });
    if (matching.length > 1 || (saved && matching.length && matching[0].getId() !== saved.getId())) throw new Error('Duplicate form questions need review: ' + field[1]);
    if (config.questions[field[0]] && !saved) throw new Error('A required form question was deleted; restore it before preparing: ' + field[1]);
    var item = saved || matching[0];
    if (item && item.getType().toString() !== 'LIST') throw new Error('Unexpected question type: ' + field[1]);
    return item;
  });
  // Persist the effective finance rate before exposing a changed currency choice.
  // Delayed/raw responses are valued using their original submission timestamp.
  var history = config.currencyHistory || [];
  if (!Array.isArray(history)) throw new Error('Exchange-rate history needs finance review.');
  var latest = history.length ? history[history.length - 1] : null;
  if (!latest || latest.alternateCurrency !== settings.alternateCurrency || latest.exchangeRate !== settings.exchangeRate) {
    var transition = { effectiveAt: new Date().toISOString(), alternateCurrency: settings.alternateCurrency, exchangeRate: settings.exchangeRate };
    if (latest && Date.parse(transition.effectiveAt) < Date.parse(latest.effectiveAt)) throw new Error('The clock is earlier than the saved exchange-rate history. Ask finance to review this event.');
    var candidate = Object.assign({}, config, { currencyHistory: history.concat([transition]),
      alternateCurrency: settings.alternateCurrency, exchangeRate: settings.exchangeRate });
    // Reserve room for question IDs and the successful-upgrade cutoff.
    if (claimConfigSize_(candidate) > 8000) throw new Error('Exchange-rate history is full. Ask the maintainer to review this event; existing rates were retained.');
    config.currencyHistory = candidate.currencyHistory;
    config.alternateCurrency = settings.alternateCurrency;
    config.exchangeRate = settings.exchangeRate;
    saveClaimConfig_(config);
  }
  fields.forEach(function (field, index) {
    var item = items[index] || form.addListItem().setTitle(field[1]);
    var list = form.getItemById(item.getId()).asListItem();
    list.setChoiceValues(field[2]).setRequired(true);
    if (!form.getItemById(item.getId()).getHelpText()) list.setHelpText(field[3]);
    config.questions[field[0]] = item.getId(); saveClaimConfig_(config);
  });
  config.alternateCurrency = settings.alternateCurrency;
  config.exchangeRate = settings.exchangeRate;
  // Only completed upgrades require the new answers. Interrupted active upgrades
  // must not reject responses submitted while either question was still absent.
  if (!config.detailsRequiredAfter) config.detailsRequiredAfter = new Date().toISOString();
  saveClaimConfig_(config);
}
function claimStatus_(config) {
  var form = FormApp.openById(config.formId);
  var status = {
    stage: config.active ? 'ACTIVE' : 'ADD_RECEIPT_UPLOAD_THEN_ACTIVATE',
    eventCode: config.eventCode,
    askCongregation: Boolean(config.questions.congregation),
    defaultCongregation: config.questions.congregation ? null : 'Youth',
    categories: config.categories || [],
    alternateCurrency: config.alternateCurrency || null,
    exchangeRate: config.alternateCurrency ? config.exchangeRate : null,
    formEditUrl: form.getEditUrl(), formSubmitUrl: form.getPublishedUrl(),
    registerUrl: 'https://docs.google.com/spreadsheets/d/' + config.registerId + '/edit',
    folderUrl: 'https://drive.google.com/drive/folders/' + config.rootFolderId,
    parentFolderUrl: config.parentFolderId ? 'https://drive.google.com/drive/folders/' + config.parentFolderId : null,
    weekRule: 'Submission week, Monday-Sunday, Asia/Singapore'
  };
  console.log(JSON.stringify(status));
  return status;
}
function claimFormFields_() {
  return [
    ['fullName', 'Full name as per NRIC', 'For ensuring we are transferring the money to the right person.', 'Full name (as per NRIC)'],
    ['paymentDetails', 'PayNow Number or Bank A/c number', '', 'Bank A/c/PayNow'],
    ['purchaseDate', 'Purchase date (YYYY-MM-DD)', 'Use YYYY-MM-DD, for example 2026-11-12. Check your receipt if you do not know the purchase date. KY finance needs this for accounting!'],
    ['description', 'Item description', 'A short one please! The KY finance staff will see this.'],
    ['amount', 'Amount (up to 2 decimal places)', 'A positive amount such as 12.50.']
  ];
}
function claimConfigureFormWording_(form, config) {
  // Upgrade only known defaults. Finance may customise wording without changing question IDs.
  var title = config.eventTitle + ' Claims Submission Form';
  if (form.getTitle() === 'TEST Claims - ' + config.eventTitle) form.setTitle(title);
  var description = form.getDescription();
  if (!description || description === 'TEST PIPELINE: use fictional payment details and sample receipts. One submission per receipt. The collected email identifies the claimant.') {
    form.setDescription('Thank you for helping buy things for ' + config.eventTitle + '! Please fill in this form carefully so that KY staff and the event team can reimburse you quickly. Please submit one receipt per response.');
  }
  if (!form.getConfirmationMessage() || form.getConfirmationMessage() === 'Submission received. Finance should check its processing status in the Claims register.') {
    form.setConfirmationMessage('Thank you! Your claim has been received. Please contact the event finance IC if you need to correct anything. Submission does not mean the claim has been approved or paid.');
  }
  var legacyHelp = [
    'Use YYYY-MM-DD, for example 2026-11-12. Purchase date is stored separately; grouping uses submission week.',
    'A positive amount such as 12.50. Use one event currency; no currency conversion.'
  ];
  claimFormFields_().forEach(function (field) {
    var item = form.getItemById(config.questions[field[0]]);
    if (!item || item.getType().toString() !== 'TEXT') throw new Error('A required form question is missing or changed: ' + field[1]);
    if (field[3] && item.getTitle() === field[3]) item.setTitle(field[1]);
    if (!item.getHelpText() || legacyHelp.indexOf(item.getHelpText()) !== -1) item.setHelpText(field[2]);
  });
  var category = config.questions.category && form.getItemById(config.questions.category);
  if (category && !category.getHelpText()) category.setHelpText('If you do not see a category matching your expense below, contact the event finance IC.');
  var uploads = form.getItems().filter(function (item) { return item.getType().toString() === 'FILE_UPLOAD'; });
  if (uploads.length === 1 && !uploads[0].getHelpText()) {
    uploads[0].setHelpText('For a hardcopy receipt, take a photo and upload it here. We keep this in case the original receipt does not reach us. For an e-receipt, upload the receipt file.\n\nBefore uploading, ensure it is a receipt. A receipt has:\n1. Date of purchase\n2. Item / service details\n3. Merchant\n4. Total cost');
  }
}
function setupClaimPipeline() {
  return claimLock_(setupClaimPipeline_);
}
/** Internal entry point for the guided installer, which already holds the lock. */
function setupClaimPipeline_() {
    var properties = PropertiesService.getScriptProperties();
    var code = (properties.getProperty('PIPELINE_EVENT_CODE') || 'TEST').trim().toUpperCase();
    var title = (properties.getProperty('PIPELINE_EVENT_TITLE') || 'KY Claims Test').trim();
    if (!/^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(code) || !title || title.length > 150) throw new Error('Use an event code with letters/numbers/hyphens and a short event title.');
    var config = claimConfig_(false);
    var categories = claimCategoriesSetting_();
    var currencySettings = claimCurrencySettings_();
    ClaimCore.categoryChanges(config && config.categories, categories, config && config.active);
    if (config && (config.eventCode !== code || config.eventTitle !== title)) throw new Error('This project already has another event configuration. Use a separate project for another event.');
    if (!config) {
      config = { version: 1, eventId: Utilities.getUuid(), eventCode: code, eventTitle: title, timezone: 'Asia/Singapore', questions: {}, active: false };
      saveClaimConfig_(config);
    }
    var folder = claimRootFolder_(config);
    if (config.active) {
      var activeForm = FormApp.openById(config.formId);
      claimConfigureCategories_(activeForm, config, categories);
      claimConfigureCongregation_(activeForm, config);
      claimConfigureClaimDetails_(activeForm, config, currencySettings);
      claimConfigureFormWording_(activeForm, config);
      return claimStatus_(config);
    }
    if (!config.nativeTemplateId) {
      var sourceId = properties.getProperty('PIPELINE_TEMPLATE_ID') || properties.getProperty('PROTOTYPE_TEMPLATE_ID') || '1bV03-iPhOFeUaSI3ep75NaaCaXNzfeFH';
      var source = DriveApp.getFileById(sourceId);
      var nativeType = 'application/vnd.google-apps.spreadsheet';
      if (source.getMimeType() === nativeType) config.nativeTemplateId = source.makeCopy('Pristine voucher template - ' + code, folder).getId();
      else if (source.getMimeType() === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
        config.nativeTemplateId = prototypeXlsxImporter_()('Pristine voucher template - ' + code, folder.getId(), source.getBlob()).id;
      } else throw new Error('Use a native Sheets or XLSX template.');
      if (!config.nativeTemplateId || config.nativeTemplateId === sourceId) throw new Error('A separate pristine template could not be created.');
      saveClaimConfig_(config);
    }
    config.congregations = VoucherRenderer.templateOptions(SpreadsheetApp.openById(config.nativeTemplateId));
    saveClaimConfig_(config);
    if (!config.registerId) {
      var register = SpreadsheetApp.create('Claims Register - ' + code);
      register.getSheets()[0].setName('Claims');
      config.registerId = register.getId(); saveClaimConfig_(config);
    }
    DriveApp.getFileById(config.registerId).moveTo(folder);
    claimStore_(SpreadsheetApp.openById(config.registerId));
    if (!config.formId) {
      config.formId = FormApp.create(title + ' Claims Submission Form').getId(); saveClaimConfig_(config);
    }
    var form = FormApp.openById(config.formId);
    DriveApp.getFileById(config.formId).moveTo(folder);
    form.setCollectEmail(true).setAllowResponseEdits(false).setLimitOneResponsePerUser(false).setPublishingSummary(false);
    if (form.supportsAdvancedResponderPermissions()) form.setPublished(false);
    else form.setAcceptingResponses(false);
    var fields = claimFormFields_();
    fields.forEach(function (field) {
      var item = config.questions[field[0]] ? form.getItemById(config.questions[field[0]]) : null;
      if (!item) {
        var existing = form.getItems().filter(function (candidate) { return candidate.getTitle() === field[1] || (field[3] && candidate.getTitle() === field[3]); });
        if (existing.length > 1) throw new Error('Duplicate form questions need review: ' + field[1]);
        item = existing[0] || form.addTextItem().setTitle(field[1]);
      }
      item = form.getItemById(item.getId());
      if (item.getType().toString() !== 'TEXT') throw new Error('Unexpected question type: ' + field[1]);
      item.asTextItem().setRequired(true);
      config.questions[field[0]] = item.getId(); saveClaimConfig_(config);
    });
    claimConfigureCongregation_(form, config);
    claimConfigureCategories_(form, config, categories);
    claimConfigureClaimDetails_(form, config, currencySettings);
    claimConfigureFormWording_(form, config);
    var destinationId = null;
    try { destinationId = form.getDestinationId(); }
    catch (error) {
      // A newly created form throws here rather than returning an empty ID.
      // Only this known absence is safe to handle as an unlinked form.
      if (!/^(?:Exception: )?The form currently has no response destination\.?$/.test(String(error.message || error).trim())) throw error;
    }
    if (destinationId && destinationId !== config.registerId) throw new Error('Form response destination was changed; review before continuing.');
    if (!destinationId) form.setDestination(FormApp.DestinationType.SPREADSHEET, config.registerId);
    return claimStatus_(config);
}
function activateClaimPipeline() {
  return claimLock_(activateClaimPipeline_);
}
/** Internal entry point; caller must hold claimLock_. */
function activateClaimPipeline_() {
    var config = claimConfig_(true);
    var form = FormApp.openById(config.formId);
    claimConfigureCategories_(form, config, claimCategoriesSetting_());
    claimConfigureClaimDetails_(form, config, claimCurrencySettings_());
    var uploads = form.getItems().filter(function (item) { return item.getType().toString() === 'FILE_UPLOAD'; });
    if (uploads.length !== 1) throw new Error('Add exactly one required File upload question in the form editor: Receipt; allow one image or PDF, then rerun activation.');
    config.uploadQuestionId = uploads[0].getId();
    claimConfigureCongregation_(form, config);
    claimConfigureFormWording_(form, config);
    Object.keys(config.questions).forEach(function (key) {
      if (!form.getItemById(config.questions[key])) throw new Error('A required form question was deleted; restore it before activation.');
    });
    var triggers = ScriptApp.getProjectTriggers().filter(function (trigger) { return trigger.getHandlerFunction() === 'onClaimFormSubmit'; });
    if (triggers.some(function (trigger) { return trigger.getTriggerSourceId() !== config.formId; }) || triggers.length > 1) {
      throw new Error('Existing claim triggers need review; use one event and one submission trigger per project.');
    }
    if (!triggers.length) ScriptApp.newTrigger('onClaimFormSubmit').forForm(form).onFormSubmit().create();
    if (form.supportsAdvancedResponderPermissions()) form.setPublished(true);
    form.setAcceptingResponses(true);
    config.active = true; saveClaimConfig_(config);
    return claimStatus_(config);
}
function claimInput_(response, config) {
  var answers = {};
  response.getItemResponses().forEach(function (item) { answers[item.getItem().getId()] = item.getResponse(); });
  var timestamp = response.getTimestamp();
  return {
    id: response.getId(), email: response.getRespondentEmail(), submittedAt: timestamp.toISOString(),
    localSubmittedDate: Utilities.formatDate(timestamp, config.timezone, 'yyyy-MM-dd'),
    fullName: answers[config.questions.fullName], paymentDetails: answers[config.questions.paymentDetails], paymentType: answers[config.questions.paymentType], currency: answers[config.questions.currency],
    purchaseDate: answers[config.questions.purchaseDate], description: answers[config.questions.description],
    congregation: config.questions.congregation ? answers[config.questions.congregation] : 'Youth',
    category: answers[config.questions.category], receiptType: answers[config.questions.receiptType],
    amount: answers[config.questions.amount], fileIds: answers[config.uploadQuestionId]
  };
}
function processClaimResponse_(response, config) {
  var store = claimStore_(SpreadsheetApp.openById(config.registerId));
  return ClaimProcessor.process(claimInput_(response, config), config, store, claimFilePorts_(config, store));
}
function onClaimFormSubmit(event) {
  if (!event || !event.response || !event.source) throw new Error('Submit the actual form in a browser; do not run onClaimFormSubmit manually.');
  return claimLock_(function () {
    var config = claimConfig_(true);
    if (!config.active || event.source.getId() !== config.formId) throw new Error('Submission is not from the active configured form.');
    return processClaimResponse_(event.response, config);
  });
}
function retryPendingClaimSubmissions() {
  var config = claimConfig_(true);
  if (!config.active) throw new Error('Activate the pipeline first.');
  var records = claimStore_(SpreadsheetApp.openById(config.registerId)).records();
  var done = new Set(records.filter(function (record) {
    return record.status === 'DONE' || (record.status === 'CANCELLED' && record.cancellation && !record.cancellation.pending);
  }).map(function (record) { return record.id; }));
  var responses = [], discoveryError = '';
  try { responses = FormApp.openById(config.formId).getResponses(); }
  catch (error) { discoveryError = 'Form response discovery failed; canonical retry can continue, but unregistered responses could not be checked. ' + String(error.message || error); }
  // Repair from canonical records, even if the original Form response was deleted or its questions changed.
  var cancellations = records.filter(function (record) { return record.status === 'CANCELLED' && record.cancellation && record.cancellation.pending; });
  var manual = records.filter(function (record) { return record.source && record.source.kind === 'FINANCE_ENTRY' && ['PENDING', 'ERROR'].indexOf(record.status) !== -1; });
  var canonicalIds = new Set(cancellations.concat(manual).map(function (record) { return record.id; }));
  responses = responses.filter(function (response) { return !canonicalIds.has(response.getId()); }).concat(cancellations.map(function (record) {
    return { getId: function () { return record.id; }, cancelledClaim: true };
  }), manual.map(function (record) {
    return { getId: function () { return record.id; }, financeClaim: true };
  }));
  var cursor = PropertiesService.getScriptProperties().getProperty(CLAIM_RETRY_CURSOR_);
  var pending = claimPendingRetries_(responses, done, cursor);
  var results = pending.map(claimRetryResponse_);
  if (discoveryError) results.push({ id: 'FORM_SOURCE_DISCOVERY', status: 'ERROR', error: discoveryError });
  console.log(JSON.stringify(results));
  return results;
}

function claimPendingRetries_(responses, done, cursor) {
  // Rotate before filtering: a completed response can still be the cursor.
  // A missing or deleted cursor restarts safely from the first response.
  var start = responses.findIndex(function (response) { return response.getId() === cursor; }) + 1;
  var ordered = responses.slice(start).concat(responses.slice(0, start));
  return ordered.filter(function (response) { return !done.has(response.getId()); }).slice(0, 10);
}

function claimRetryResponse_(response) {
  var id = response.getId();
  try {
    return claimLock_(function () {
      try {
        var config = claimConfig_(true);
        if (!config.active) throw new Error('Activate the pipeline first.');
        var record;
        if (response.cancelledClaim || response.financeClaim) {
          var store = claimStore_(SpreadsheetApp.openById(config.registerId));
          record = store.records().find(function (item) { return item.id === id; });
          if (!record) throw new Error('The canonical claim is missing; ask the maintainer to review it.');
          if (response.financeClaim) {
            if (!record.source || record.source.kind !== 'FINANCE_ENTRY') throw new Error('The canonical finance claim source changed; review before retrying.');
            record = ClaimProcessor.process({ id: id }, config, store, claimFilePorts_(config, store));
          } else record = ClaimProcessor.repairCancellation(record, config, store, claimFilePorts_(config, store));
        } else record = processClaimResponse_(response, config);
        return { id: id, status: record.status };
      } finally {
        // Advance even when validation fails before a Claims row is reserved.
        PropertiesService.getScriptProperties().setProperty(CLAIM_RETRY_CURSOR_, id);
      }
    });
  } catch (error) {
    return { id: id, status: 'ERROR', error: String(error.message || error) };
  }
}

function showClaimPipelineStatus() { return claimStatus_(claimConfig_(true)); }
function claimFindCancellation_(records, receipt) {
  var value = String(receipt || '').trim();
  var number = /^\d+$/.test(value) ? Number(value) : null;
  var record = records.find(function (item) { return (number !== null && item.receiptNumber === number) || item.reference === value; });
  if (!record) throw new Error('No claim with that receipt number or reference exists in this event.');
  return record;
}
function cancelClaimSubmission(receipt, reason) {
  return claimLock_(function () {
    var config = claimConfig_(true);
    var store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var record = claimFindCancellation_(store.records(), receipt);
    // Keep the existing permissions: operator identity is not collected for cancellations.
    return ClaimProcessor.cancel(record.id, reason, '', config, store, claimFilePorts_(config, store));
  });
}
function claimExportWeek_(value, config) {
  if (value === undefined || value === null || value === '') {
    return ClaimCore.monday(Utilities.formatDate(new Date(), config.timezone, 'yyyy-MM-dd'));
  }
  if (typeof value !== 'string' || ClaimCore.monday(value) !== value) {
    throw new Error('Choose the Monday starting date in YYYY-MM-DD format.');
  }
  return value;
}
function getClaimExportWeeks() {
  claimConfig_(true);
  return claimLock_(function () {
    var config = claimConfig_(true);
    var records = claimStore_(SpreadsheetApp.openById(config.registerId)).records();
    return Array.from(new Set(records.map(function (record) { return record.week; }))).sort().reverse();
  });
}
function exportWeeklyClaimVouchers(selectedWeek) {
  var config = claimConfig_(true);
  var weekStart = claimExportWeek_(selectedWeek, config);
  var people = claimLock_(function () {
    var records = claimStore_(SpreadsheetApp.openById(config.registerId)).records();
    return Array.from(new Set(records.filter(function (record) {
      return record.week === weekStart && (record.status !== 'CANCELLED' || !record.cancellation || record.cancellation.pending);
    }).map(function (record) { return record.personKey; })));
  });
  var results = people.map(function (personKey) {
    var result;
    try {
      // Release the lock between people so submissions can continue during a batch.
      result = claimLock_(function () {
        var store = claimStore_(SpreadsheetApp.openById(config.registerId));
        return claimExportPersonWeek_(config, store, personKey, weekStart);
      });
    } catch (error) {
      result = { personKey: personKey, week: weekStart, status: 'ERROR', error: String(error.message || error) };
    }
    console.log(JSON.stringify(result));
    return result;
  });
  var summary = {
    week: weekStart, peopleWithClaims: people.length,
    exported: results.filter(function (result) { return result.status === 'EXPORTED'; }).length,
    skipped: results.filter(function (result) { return result.status === 'SKIPPED'; }).length,
    failed: results.filter(function (result) { return result.status === 'ERROR'; }).length,
    results: results
  };
  console.log(JSON.stringify(summary));
  return summary;
}

function claimExportPersonWeek_(config, store, personKey, weekStart, options) {
  var records = store.records().filter(function (record) {
    return record.personKey === personKey && record.week === weekStart;
  });
  if (records.some(function (record) { return record.status === 'CANCELLED' && (!record.cancellation || record.cancellation.pending); })) {
    throw new Error('A cancelled claim still needs its voucher updated. Retry incomplete submissions before exporting.');
  }
  records = records.filter(function (record) { return record.status !== 'CANCELLED'; });
  if (!records.length) return { personKey: personKey, week: weekStart, status: 'SKIPPED' };
  if (records.some(function (record) { return record.status !== 'DONE' || !record.receiptsReady; })) {
    throw new Error('This person has incomplete claims for the week; resolve them and retry before exporting.');
  }
  var record = records[0];
  var week = store.getMeta('Weeks', ClaimCore.weekKey(record));
  var person = store.getMeta('People', personKey);
  if (week && week.recoveryPending) throw new Error('This weekly voucher has a pending recovery update. Complete the rebuild before exporting.');
  if (!week || !week.rendered || !person) throw new Error('Weekly voucher metadata is incomplete.');
  var payload = ClaimCore.weeklyPayload(records, record, config);
  if (week.fingerprint !== JSON.stringify(payload)) {
    throw new Error('Weekly voucher does not match the saved claims; review before exporting.');
  }
  var scheduledFingerprint;
  if (options && options.scheduled) {
    scheduledFingerprint = claimScheduledFingerprint_(week);
    if (week.scheduledExport && week.scheduledExport.fingerprint === scheduledFingerprint) {
      return { personKey: personKey, fullName: record.payload.fullName, week: weekStart,
        status: 'SKIPPED', reason: 'UNCHANGED', pdfUrl: week.scheduledExport.pdfUrl };
    }
  }
  var book = SpreadsheetApp.openById(week.fileId);
  var filename = 'Voucher - ' + config.eventCode + ' - ' + weekStart + ' - r' + week.revision + ' - ' + Utilities.getUuid().slice(0, 8) + '.pdf';
  var pdf = VoucherRenderer.exportPdf(book, week.rendered, DriveApp.getFolderById(person.folderId), filename);
  if (options && options.scheduled) {
    week.scheduledExport = { fingerprint: scheduledFingerprint, pdfUrl: pdf.getUrl(), exportedAt: new Date().toISOString() };
    store.saveMeta('Weeks', ClaimCore.weekKey(record), week);
  }
  return {
    personKey: personKey, fullName: record.payload.fullName, week: weekStart, status: 'EXPORTED',
    pdfUrl: pdf.getUrl(), workbookUrl: book.getUrl(), revision: week.revision,
    claimCount: week.rendered.claimCount, totalCents: week.rendered.totalCents, needsPrintReview: true
  };
}

// Keep the previously documented entry point usable with the corrected batch behaviour.
function exportLatestClaimVoucher() {
  return exportWeeklyClaimVouchers();
}
