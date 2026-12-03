/** Finance-owned reviewed recovery. Never edits raw Forms responses or adds scopes. */
function claimRecoverySources_(config) {
  try {
    return FormApp.openById(config.formId).getResponses().map(function (response) { return claimInput_(response, config); });
  } catch (error) {
    throw new Error('Form response discovery failed. Unregistered responses could not be checked; no recovery job was started. Restore access to the configured Form before retrying. ' + String(error.message || error));
  }
}
function previewClaimCorrection(receiptOrResponseId, changes) {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var records = store.records();
    var saved = records.some(function (r) { return r.id === String(receiptOrResponseId) || r.reference === String(receiptOrResponseId) || String(r.receiptNumber) === String(receiptOrResponseId); });
    var raw = saved ? null : claimRecoverySources_(config).find(function (r) { return r.id === String(receiptOrResponseId); });
    return ClaimRecovery.preview(records, receiptOrResponseId, changes, config, raw);
  });
}
function applyClaimCorrection(plan, reason) {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    // Re-read the original response rather than trusting a caller-supplied replacement.
    var saved = store.records().some(function (r) { return r.id === String(plan.selector) || r.reference === String(plan.selector) || String(r.receiptNumber) === String(plan.selector); });
    if (!saved) {
      var raw = claimRecoverySources_(config).find(function (r) { return r.id === plan.responseId; });
      if (!raw || JSON.stringify(raw) !== JSON.stringify(plan.rawOriginal)) throw new Error('Original response changed or is missing. Review the correction again.');
    }
    var job = ClaimRecovery.createCorrection(plan, reason, config, store, Utilities.getUuid(), new Date().toISOString());
    return ClaimRecovery.resume(job, config, store, claimFilePorts_(config, store));
  });
}
function claimRecoveryReceiptPreflight_(records) {
  return records.map(function (record) {
    var ids = Array.from(new Set([record.receiptCopyId, record.payload.receiptFileId].filter(Boolean)));
    var errors = [];
    for (var index = 0; index < ids.length; index += 1) {
      try {
        var file = DriveApp.getFileById(ids[index]);
        if (!file || (file.isTrashed && file.isTrashed())) throw new Error('Receipt is deleted or unavailable.');
        var mime = file.getMimeType();
        if (!/^image\//.test(mime) && mime !== 'application/pdf') return { reference: record.reference || record.id, id: record.id, error: 'Receipt is not a supported image or PDF.' };
        return null;
      } catch (error) { errors.push(String(error.message || error)); }
    }
    return { reference: record.reference || record.id, id: record.id,
      error: errors.join(' ') || 'No saved receipt file ID is available.' };
  }).filter(Boolean);
}
function previewClaimantRegeneration(email) {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var records = store.records();
    var plan = ClaimRecovery.regenerationPreview(records, email, claimRecoverySources_(config), config);
    plan.missingReceipts = claimRecoveryReceiptPreflight_(records.filter(function (r) { return r.personKey === plan.personKey; }).concat(plan.importRecords || []));
    return plan;
  });
}
function regenerateClaimantClaims(plan) {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var records = store.records(), raw = claimRecoverySources_(config);
    var fresh = ClaimRecovery.regenerationPreview(records, plan.personKey, raw, config);
    if (fresh.token !== plan.token) throw new Error('Claims or responses changed since preview. Review regeneration again.');
    // Recheck receipt availability immediately before creating any journal/block/identity.
    // A caller cannot bypass this check by removing missingReceipts from its preview.
    var candidates = records.filter(function (r) { return r.personKey === fresh.personKey; }).concat(fresh.importRecords || []);
    if (!candidates.length) throw new Error('No processable claims are available. Correct the rejected form responses first. No recovery job was started.');
    var missing = claimRecoveryReceiptPreflight_(candidates);
    if (missing.length) throw new Error('Cannot rebuild: missing, inaccessible or unsupported receipts: ' + missing.map(function (item) { return item.reference; }).join(', ') + '. Restore the files or access before trying again. No recovery job was started.');
    var job = ClaimRecovery.createRegeneration(plan, config, store, raw, Utilities.getUuid(), new Date().toISOString());
    return ClaimRecovery.resume(job, config, store, claimFilePorts_(config, store));
  });
}
function retryClaimRecovery() {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    return ClaimRecovery.jobIndex(store).jobs.map(function (id) { return ClaimRecovery.loadJob(store, id); }).filter(function (job) { return job && job.state !== 'DONE' && job.state !== 'ABORTED'; }).slice(0, 10).map(function (job) {
      try { return ClaimRecovery.resume(job, config, store, claimFilePorts_(config, store)); }
      catch (error) { return { id: job.id, kind: job.kind, state: 'PENDING', error: String(error.message || error) }; }
    });
  });
}
function listClaimCorrectionCandidates() {
  return claimLock_(function () {
    var config = claimConfig_(true), store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var records = store.records();
    var candidates = records.filter(function (r) { return r.status !== 'CANCELLED'; }).map(function (r) {
      return { responseId: r.id, reference: r.reference, receiptNumber: ClaimCore.receiptDisplay(r), email: r.personKey, week: r.week, status: r.status, error: r.error || '' };
    });
    claimRecoverySources_(config).filter(function (input) { return !records.some(function (r) { return r.id === input.id; }); }).forEach(function (input) {
      var error = '';
      try { ClaimCore.normalize(input, config); } catch (failure) { error = String(failure.message || failure); }
      candidates.push({ responseId: input.id, email: input.email, submittedAt: input.submittedAt, status: 'UNRECORDED', error: error });
    });
    return candidates;
  });
}
