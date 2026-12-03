/** Called under one installation-wide lock by the Google adapter. */
var ClaimProcessor = (function () {
  'use strict';
  function process(input, config, store, ports) {
    var records = store.records();
    var record = records.find(function (item) { return item.id === input.id; });
    if (record && record.correctionPending) throw new Error('A reviewed correction is pending. Use Retry recovery before ordinary submission retries.');
    if (record && (record.status === 'DONE' || record.status === 'CANCELLED')) return record;
    if (!record) {
      var normalized = ClaimCore.normalize(input, config);
      var pendingPerson = store.getMeta && store.getMeta('RecoveryPeople', normalized.personKey);
      if (pendingPerson && pendingPerson.pending) throw new Error('This claimant has pending regeneration. Retry recovery before processing new submissions.');
      var pendingWeek = store.getMeta && store.getMeta('Weeks', ClaimCore.weekKey(normalized));
      if (pendingWeek && pendingWeek.recoveryPending) throw new Error('This claimant/week has pending recovery. Retry recovery before processing new submissions.');
      if (records.some(function (item) {
        var fileId = normalized.payload.receiptFileId;
        return item.payload.receiptFileId === fileId || item.receiptCopyId === fileId || (item.receiptCopyHistory || []).indexOf(fileId) !== -1;
      })) {
        throw new Error('This uploaded receipt file is already linked to a different submission.');
      }
      if (input.source && input.source.kind === 'FINANCE_ENTRY') normalized.source = JSON.parse(JSON.stringify(input.source));
      record = Object.assign(normalized, {
        receiptNumber: ClaimCore.nextReceipt(records), status: 'PENDING', receiptsReady: false, error: ''
      });
      record.reference = config.eventCode + '-' + String(record.receiptNumber).padStart(6, '0');
      store.saveRecord(record); // Persist number and response ID before any Drive side effects.
    }
    var recoveryPerson = store.getMeta && store.getMeta('RecoveryPeople', record.personKey);
    if (recoveryPerson && recoveryPerson.pending) throw new Error('This claimant has pending regeneration. Use Retry recovery.');
    var recoveryWeek = store.getMeta && store.getMeta('Weeks', ClaimCore.weekKey(record));
    if (recoveryWeek && recoveryWeek.recoveryPending) throw new Error('This claimant/week has pending recovery. Use Retry recovery.');
    try {
      var person = ports.ensurePerson(record);
      var week = ports.ensureWeek(record, person);
      record.weeklyFileId = week.fileId;
      store.saveRecord(record);
      record.receiptUrl = ports.fileReceipt(record, person);
      record.receiptsReady = true;
      store.saveRecord(record);
      var payload = ClaimCore.weeklyPayload(store.records(), record, config);
      ports.renderWeek(week, payload);
      record.status = 'DONE'; record.error = '';
      store.saveRecord(record);
      return record;
    } catch (error) {
      record.status = 'ERROR'; record.error = String(error.message || error).slice(0, 1000);
      store.saveRecord(record);
      throw error;
    }
  }
  function cancel(id, reason, actor, config, store, ports) {
    var record = store.records().find(function (item) { return item.id === id; });
    if (!record) throw new Error('Claim not found in this event.');
    if (record.correctionPending) throw new Error('Finish the pending correction before cancelling this claim.');
    var recoveryPerson = store.getMeta && store.getMeta('RecoveryPeople', record.personKey);
    if (recoveryPerson && recoveryPerson.pending) throw new Error('This claimant has pending regeneration. Use Retry recovery.');
    var recoveryWeek = store.getMeta && store.getMeta('Weeks', ClaimCore.weekKey(record));
    if (recoveryWeek && recoveryWeek.recoveryPending) throw new Error('Finish pending recovery before cancelling a claim in this week.');
    if (record.status !== 'CANCELLED') {
      if (typeof reason !== 'string' || !reason.trim() || reason.trim().length > 500) {
        throw new Error('Enter a cancellation reason of 1 to 500 characters.');
      }
      record.status = 'CANCELLED';
      record.cancellation = { reason: reason.trim(), at: new Date().toISOString(), by: actor || '', pending: true };
      record.error = '';
      // Publish the exclusion before touching the voucher. A failure must never restore the claim.
      store.saveRecord(record);
    }
    return repairCancellation(record, config, store, ports);
  }
  function repairCancellation(record, config, store, ports) {
    if (record.status !== 'CANCELLED' || !record.cancellation) throw new Error('Cancellation audit record is missing.');
    if (!record.cancellation.pending) return record;
    try {
      ports.rebuildCancelledWeek(record, ClaimCore.weeklyPayload(store.records(), record, config));
      record.cancellation.pending = false;
      record.error = '';
      store.saveRecord(record);
      return record;
    } catch (error) {
      record.cancellation.pending = true;
      record.error = 'Claim cancelled; voucher update pending. Retry incomplete submissions. ' + String(error.message || error).slice(0, 800);
      store.saveRecord(record);
      throw new Error(record.error);
    }
  }
  return { process: process, cancel: cancel, repairCancellation: repairCancellation };
}());
if (typeof module !== 'undefined') {
  var ClaimCore = require('./ClaimCore.js');
  module.exports = ClaimProcessor;
}
