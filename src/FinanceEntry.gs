/** Restricted controller entry. Access uses the existing finance workbook/project permissions. */
var FINANCE_RECEIPT_MAX_BYTES_ = 10 * 1024 * 1024;
function financeEntryBinding_() {
  claimSetupSheet_(claimSetupBook_());
  var config = claimConfig_(true);
  if (!config.active) throw new Error('Activate this event before adding finance claims.');
  return config;
}
function financeEntryLocked_(callback) {
  financeEntryBinding_();
  return claimLock_(function () {
    var config = financeEntryBinding_();
    return callback(config, claimStore_(SpreadsheetApp.openById(config.registerId)));
  });
}
function financeEntryWeek_(config, instant) {
  return ClaimCore.monday(Utilities.formatDate(instant || new Date(), config.timezone, 'yyyy-MM-dd'));
}
function financeEntryDigest_(value) {
  var digest = typeof value === 'string' ? Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8) : Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value);
  return digest.map(function (byte) {
    return ('0' + ((byte + 256) % 256).toString(16)).slice(-2);
  }).join('');
}
function financeEntryEmail_(value) {
  if (typeof value !== 'string' || value.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) throw new Error('Enter the claimant\'s real email address.');
  return value.trim().toLowerCase();
}
function financeEntryFileId_(value) {
  value = String(value || '').trim();
  if (/^[\w-]+$/.test(value)) return value;
  var match = value.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)(?:\/[^?#]*)?(?:\?[^#]*)?(?:#.*)?$/) ||
    value.match(/^https:\/\/drive\.google\.com\/(?:open|uc)\?id=([\w-]+)(?:&[^#]*)?(?:#.*)?$/);
  if (!match) throw new Error('Choose one receipt using its Google Drive file link or file ID.');
  return match[1];
}
function financeEntryReceipt_(id) {
  try {
    var file = DriveApp.getFileById(id);
    if (!file || file.isTrashed()) throw new Error('The selected receipt is in the trash or unavailable.');
    var mime = file.getMimeType(), size = Number(file.getSize());
    if (!/^image\//.test(mime) && mime !== 'application/pdf') throw new Error('Choose one receipt image or PDF.');
    if (!Number.isFinite(size) || size < 1 || size > FINANCE_RECEIPT_MAX_BYTES_) throw new Error('The receipt must be nonempty and at most 10 MiB.');
    var bytes = file.getBlob().getBytes();
    if (bytes.length !== size) throw new Error('The receipt changed while being checked. Review it again.');
    return { id: id, name: file.getName(), mimeType: mime, size: size,
      updatedAt: file.getLastUpdated().toISOString(), sha256: financeEntryDigest_(bytes) };
  } catch (error) {
    throw new Error('Receipt unavailable or invalid. ' + String(error.message || error));
  }
}
function financeEntryLinked_(records, id) {
  return records.some(function (record) {
    return record.payload.receiptFileId === id || record.receiptCopyId === id ||
      (record.receiptCopyHistory || []).indexOf(id) !== -1 || (record.source && record.source.originalFileId === id);
  });
}
function financeEntryPersonState_(records, personKey, week) {
  return financeEntryDigest_(JSON.stringify(records.filter(function (record) { return record.personKey === personKey && record.week === week; })));
}
function financeEntryCheck_(normalized, store, records) {
  var person = store.getMeta('RecoveryPeople', normalized.personKey);
  if (person && person.pending) throw new Error('This claimant has pending regeneration. Retry recovery first.');
  var week = store.getMeta('Weeks', ClaimCore.weekKey(normalized));
  if (week && week.recoveryPending) throw new Error('This claimant/week has pending recovery. Retry recovery first.');
  var payload = normalized.payload;
  if (records.some(function (record) {
    return record.personKey === normalized.personKey && record.week === normalized.week && record.status !== 'CANCELLED' &&
      (record.payload.fullName !== payload.fullName || record.payload.paymentDetails !== payload.paymentDetails || (record.payload.paymentType || '') !== payload.paymentType);
  })) throw new Error('Name/payment details conflict with this claimant\'s active claims this week. Review the existing claims first.');
  if (financeEntryLinked_(records, payload.receiptFileId)) throw new Error('This receipt file is already linked to a claim.');
}
function financeEntrySaveDraft_(store, draft) {
  if (JSON.stringify(draft).length > 44000) throw new Error('The finance entry draft is too large. Shorten the entry before previewing again.');
  store.saveMeta('FinanceDrafts', draft.id, draft);
}
function financeEntryDisplay_(record, receipt) {
  var p = record.payload;
  return { source: 'Finance entry', identityVerification: 'Finance entered; not Google verified', email: p.email, fullName: p.fullName,
    paymentDetails: p.paymentDetails, paymentType: p.paymentType, purchaseDate: p.purchaseDate, description: p.description,
    congregation: p.congregation, category: p.category || '', receiptType: p.receiptType, week: record.week,
    amountCents: p.amountCents, originalAmountCents: p.originalAmountCents, currency: p.currency, exchangeRate: p.exchangeRate,
    receipt: receipt ? { id: receipt.id, name: receipt.name, mimeType: receipt.mimeType, size: receipt.size } : null };
}
function financeEntryResult_(record) {
  return { id: record.id, reference: record.reference, receiptNumber: ClaimCore.receiptDisplay(record), status: record.status,
    week: record.week, fullName: record.payload.fullName, amountCents: record.payload.amountCents,
    receiptUrl: record.receiptUrl || '', weeklyFileId: record.weeklyFileId || '', source: 'Finance entry' };
}
function getFinanceEntryContext() {
  return financeEntryLocked_(function (config) {
    return { eventId: config.eventId, eventCode: config.eventCode, eventTitle: config.eventTitle, active: true, week: financeEntryWeek_(config),
      categories: config.categories || [], congregations: config.questions.congregation ? config.congregations : ['Youth'],
      askCongregation: Boolean(config.questions.congregation), alternateCurrency: config.alternateCurrency || '', exchangeRate: config.exchangeRate || '1',
      receiptTypes: ['Hardcopy', 'E-receipt'], paymentTypes: ['PayNow', 'Bank account'], maxReceiptBytes: FINANCE_RECEIPT_MAX_BYTES_ };
  });
}
function getFinanceClaimant(email) {
  return financeEntryLocked_(function (config, store) {
    email = financeEntryEmail_(email);
    var week = financeEntryWeek_(config);
    var active = store.records().filter(function (record) { return record.personKey === email && record.week === week && record.status !== 'CANCELLED'; });
    if (!active.length) return { email: email, week: week, found: false };
    var first = active[0].payload;
    if (active.some(function (record) { return record.payload.fullName !== first.fullName || record.payload.paymentDetails !== first.paymentDetails || (record.payload.paymentType || '') !== (first.paymentType || ''); })) {
      throw new Error('This claimant has conflicting active payment/name details. Resolve the existing claims before adding another.');
    }
    return { email: email, week: week, found: true, fullName: first.fullName, paymentDetails: first.paymentDetails, paymentType: first.paymentType || '' };
  });
}
function previewFinanceEntry(fields) {
  return financeEntryLocked_(function (config, store) {
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error('Enter the claim details first.');
    var now = new Date(), reason = typeof fields.reason === 'string' ? fields.reason.trim() : '';
    if (!reason || reason.length > 500) throw new Error('Enter a finance entry reason of 1 to 500 characters.');
    if (['Hardcopy', 'E-receipt'].indexOf(fields.receiptType) === -1) throw new Error('Choose Hardcopy or E-receipt for the receipt type.');
    if (['PayNow', 'Bank account'].indexOf(fields.paymentType) === -1) throw new Error('Choose PayNow or Bank account as the payment method.');
    var id = Utilities.getUuid();
    var input = { id: 'finance:' + id, email: financeEntryEmail_(fields.email), submittedAt: now.toISOString(),
      localSubmittedDate: Utilities.formatDate(now, config.timezone, 'yyyy-MM-dd'), fullName: fields.fullName, paymentDetails: fields.paymentDetails,
      paymentType: fields.paymentType, purchaseDate: fields.purchaseDate, description: fields.description,
      amount: fields.amount, currency: fields.currency || 'SGD', congregation: config.questions.congregation ? fields.congregation : 'Youth',
      category: fields.category, receiptType: fields.receiptType, fileIds: [financeEntryFileId_(fields.receiptFile)] };
    var normalized = ClaimCore.normalize(input, config), records = store.records();
    financeEntryCheck_(normalized, store, records);
    var receipt = financeEntryReceipt_(input.fileIds[0]);
    var draft = { id: id, eventId: config.eventId, controllerId: claimSetupBook_().getId(), scriptId: ScriptApp.getScriptId(), createdAt: now.toISOString(), status: 'PREVIEW', input: input, reason: reason,
      normalized: normalized, configState: financeEntryDigest_(JSON.stringify(config)), personState: financeEntryPersonState_(records, normalized.personKey, normalized.week), receipt: receipt };
    financeEntrySaveDraft_(store, draft);
    return { draftId: id, preview: financeEntryDisplay_(normalized, receipt), reason: reason };
  });
}
/** Calling this action confirms the saved preview. Canonical claims always win over a stale draft. */
function submitFinanceEntry(draftId) {
  return financeEntryLocked_(function (config, store) {
    if (typeof draftId !== 'string' || !/^[\w-]{1,80}$/.test(draftId)) throw new Error('Review a finance entry before confirming it.');
    var draft = store.getMeta('FinanceDrafts', draftId);
    if (!draft || draft.eventId !== config.eventId || draft.controllerId !== claimSetupBook_().getId() || draft.scriptId !== ScriptApp.getScriptId()) {
      throw new Error('This finance entry preview is missing or belongs to another event/controller.');
    }
    var records = store.records();
    var existing = records.find(function (record) { return record.id === 'finance:' + draftId; });
    if (existing) {
      if (!existing.source || existing.source.kind !== 'FINANCE_ENTRY' || existing.source.draftId !== draftId) throw new Error('The saved finance entry identity needs maintainer review.');
      var replay = ClaimProcessor.process({ id: existing.id }, config, store, claimFilePorts_(config, store));
      return financeEntryResult_(replay);
    }
    var now = new Date();
    if (draft.configState !== financeEntryDigest_(JSON.stringify(config)) || financeEntryWeek_(config, now) !== draft.normalized.week ||
      draft.personState !== financeEntryPersonState_(records, draft.normalized.personKey, draft.normalized.week)) {
      throw new Error('Settings, week or claimant records changed since preview. Review a fresh finance entry before confirming.');
    }
    financeEntryCheck_(draft.normalized, store, records);
    if (JSON.stringify(financeEntryReceipt_(draft.receipt.id)) !== JSON.stringify(draft.receipt)) throw new Error('Receipt changed since preview. Review a fresh finance entry.');
    if (draft.status === 'PREVIEW') {
      draft.input.submittedAt = now.toISOString();
      draft.input.localSubmittedDate = Utilities.formatDate(now, config.timezone, 'yyyy-MM-dd');
      draft.input.source = { kind: 'FINANCE_ENTRY', identityVerification: 'FINANCE_ENTERED', enteredAt: now.toISOString(),
        reason: draft.reason, draftId: draftId, originalFileId: draft.receipt.id, originalName: draft.receipt.name,
        receiptSha256: draft.receipt.sha256, receiptMimeType: draft.receipt.mimeType, receiptSize: draft.receipt.size };
      draft.status = 'CONFIRMED';
      financeEntrySaveDraft_(store, draft);
    } else if (draft.status !== 'CONFIRMED') throw new Error('This finance entry draft needs review.');
    // Shared processor reserves identity and category receipt number before any Drive effects.
    return financeEntryResult_(ClaimProcessor.process(draft.input, config, store, claimFilePorts_(config, store)));
  });
}
