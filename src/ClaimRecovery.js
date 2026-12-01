/** Reviewed corrections and resumable recovery. State is private finance metadata. */
var ClaimRecovery = (function () {
  'use strict';
  var allowed = ['fullName', 'paymentDetails', 'paymentType', 'purchaseDate', 'description', 'congregation', 'category', 'receiptType', 'amount', 'currency'];
  var headers = ['fullName', 'paymentDetails', 'paymentType'];
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function reason(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 500) throw new Error('Enter a correction reason of 1 to 500 characters.');
    return value.trim();
  }
  function inputFor(record) {
    var p = record.payload;
    var value = { id: record.id, email: p.email, submittedAt: record.submittedAt, localSubmittedDate: record.week,
      fullName: p.fullName, paymentDetails: p.paymentDetails, paymentType: p.paymentType,
      purchaseDate: p.purchaseDate, description: p.description, congregation: p.congregation,
      category: p.category, receiptType: p.receiptType, currency: p.currency || 'SGD',
      amount: ((p.originalAmountCents || p.amountCents) / 100).toFixed(2), fileIds: [p.receiptFileId] };
    return value;
  }
  function corrected(record, changes, config) {
    var input = Object.assign(inputFor(record), changes);
    var validation = Object.assign({}, config);
    delete validation.detailsRequiredAfter;
    // Historical selections remain valid when another installation setting changed.
    validation.congregations = Array.from(new Set((config.congregations || []).concat(record.payload.congregation)));
    var next = ClaimCore.normalize(input, validation, record.payload);
    var p = clone(record.payload);
    allowed.forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(changes, field) && ['amount', 'currency'].indexOf(field) < 0) {
        if (next.payload[field] === undefined) delete p[field]; else p[field] = next.payload[field];
      }
    });
    if (Object.prototype.hasOwnProperty.call(changes, 'category')) {
      p.category = next.payload.category; p.categoryPrefix = next.payload.categoryPrefix;
    }
    if (Object.prototype.hasOwnProperty.call(changes, 'amount') || Object.prototype.hasOwnProperty.call(changes, 'currency')) {
      ['currency', 'originalAmountCents', 'exchangeRate', 'amountCents'].forEach(function (field) {
        if (next.payload[field] !== undefined) p[field] = next.payload[field];
      });
    }
    return p;
  }
  function validateChanges(changes) {
    if (!changes || typeof changes !== 'object' || Array.isArray(changes) || !Object.keys(changes).length) throw new Error('Choose at least one field to correct.');
    Object.keys(changes).forEach(function (field) {
      if (allowed.indexOf(field) < 0) throw new Error('This field cannot be corrected here: ' + field);
      if (typeof changes[field] !== 'string') throw new Error('Enter a text value for ' + field + '.');
    });
  }
  function preview(records, selector, changes, config, raw) {
    validateChanges(changes);
    var value = String(selector || '').trim();
    var target = records.find(function (r) { return r.id === value || r.reference === value || String(r.receiptNumber) === value; });
    if (target && target.status === 'CANCELLED') throw new Error('Cancelled claims cannot be corrected or restored. Submit a new claim.');
    if (!target && !raw) throw new Error('No matching receipt, reference or original response ID was found.');
    var isNew = !target;
    if (isNew) {
      var normalized = ClaimCore.normalize(Object.assign({}, raw, changes), config);
      if (records.some(function (r) { return r.payload.receiptFileId === normalized.payload.receiptFileId; })) throw new Error('This uploaded receipt is already linked to another claim.');
      target = Object.assign(normalized, { receiptNumber: ClaimCore.nextReceipt(records), status: 'PENDING', receiptsReady: false, error: '' });
      target.reference = config.eventCode + '-' + String(target.receiptNumber).padStart(6, '0');
    }
    var matching = records.filter(function (r) { return r.personKey === target.personKey && r.week === target.week; });
    if (matching.some(function (r) { return r.correctionPending || r.regenerationPending; })) throw new Error('This week has pending recovery. Retry recovery first.');
    var headerChanges = {};
    headers.forEach(function (field) { if (Object.prototype.hasOwnProperty.call(changes, field)) headerChanges[field] = changes[field]; });
    var affected = (isNew ? matching.concat([target]) : matching).filter(function (r) {
      return r.status !== 'CANCELLED' && (r.id === target.id || Object.keys(headerChanges).length);
    }).map(function (r) {
      var fields = r.id === target.id ? changes : headerChanges;
      var after = isNew && r.id === target.id ? clone(target.payload) : corrected(r, fields, config);
      return { id: r.id, reference: r.reference, before: isNew && r.id === target.id ? null : clone(r.payload), after: after };
    });
    var projected = matching.filter(function (r) { return r.status !== 'CANCELLED'; }).map(function (r) {
      var item = affected.find(function (a) { return a.id === r.id; });
      return Object.assign({}, r, { payload: item ? item.after : r.payload, receiptsReady: true });
    });
    if (isNew) projected.push(Object.assign({}, target, { receiptsReady: true }));
    ClaimCore.weeklyPayload(projected, target, config); // Refuse unresolved header conflicts before writing.
    return { kind: 'correction', responseId: target.id, selector: value, changes: clone(changes), personKey: target.personKey, week: target.week,
      isNew: isNew, newRecord: isNew ? target : null, rawOriginal: isNew ? clone(raw) : null, affected: affected,
      token: JSON.stringify({ records: matching, next: isNew ? ClaimCore.nextReceipt(records) : null, raw: isNew ? raw : null, config: config }) };
  }
  function regenerationPreview(records, personKey, rawInputs, config) {
    personKey = String(personKey || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personKey)) throw new Error('Enter the collected claimant email.');
    var selected = records.filter(function (r) { return r.personKey === personKey; });
    var raw = (rawInputs || []).filter(function (r) { return String(r.email || '').trim().toLowerCase() === personKey && !records.some(function (saved) { return saved.id === r.id; }); });
    if (!selected.length && !raw.length) throw new Error('No saved claims or form responses were found for that email.');
    if (selected.some(function (r) { return r.correctionPending; })) throw new Error('Finish pending corrections before regenerating this person.');
    var imported = [], unrecorded = [], ledger = records.slice();
    raw.forEach(function (input) {
      try {
        var normalized = ClaimCore.normalize(input, config);
        if (ledger.some(function (r) { return r.payload.receiptFileId === normalized.payload.receiptFileId; })) throw new Error('Receipt upload is already linked to another claim.');
        var candidate = Object.assign(normalized, { receiptNumber: ClaimCore.nextReceipt(ledger), status: 'PENDING', receiptsReady: false, error: '', originalResponse: clone(input) });
        candidate.reference = config.eventCode + '-' + String(candidate.receiptNumber).padStart(6, '0');
        ClaimCore.weeklyPayload(ledger.concat([candidate]).map(function (r) { return Object.assign({}, r, { receiptsReady: true }); }), candidate, config);
        imported.push(candidate); ledger.push(candidate);
        unrecorded.push({ id: input.id, submittedAt: input.submittedAt, processable: true, error: '' });
      } catch (error) { unrecorded.push({ id: input.id, submittedAt: input.submittedAt, processable: false, error: String(error.message || error) }); }
    });
    var all = selected.concat(imported);
    return { kind: 'regeneration', personKey: personKey, weeks: Array.from(new Set(all.map(function (r) { return r.week; }))).sort(),
      receipts: all.map(function (r) { return { id: r.id, reference: r.reference, week: r.week, status: r.status }; }),
      importRecords: imported, unrecordedResponses: unrecorded,
      token: JSON.stringify({ records: selected, raw: raw, next: imported.length ? ClaimCore.nextReceipt(records) : null, config: config }) };
  }
  // A whole-person journal can exceed Sheets' per-cell text limit. Store bounded chunks.
  function readSaved(store, key) {
    var value = store.getMeta('Recovery', key);
    if (!value || !value.chunked) return value;
    var text = '';
    for (var part = 0; part < value.parts; part += 1) {
      var chunk = store.getMeta('RecoveryParts', key + ':' + value.version + ':' + part);
      if (!chunk || typeof chunk.text !== 'string') throw new Error('Recovery journal is incomplete. Ask the maintainer to review it.');
      text += chunk.text;
    }
    return JSON.parse(text);
  }
  function writeSaved(store, key, value) {
    var text = JSON.stringify(value);
    if (text.length <= 30000) { store.saveMeta('Recovery', key, value); return; }
    // Write a new chunk generation before publishing its pointer. Retain old chunks for recovery.
    var previous = store.getMeta('Recovery', key);
    var version = ((previous && previous.version) || 0) + 1;
    var parts = Math.ceil(text.length / 20000);
    for (var part = 0; part < parts; part += 1) store.saveMeta('RecoveryParts', key + ':' + version + ':' + part, { text: text.slice(part * 20000, (part + 1) * 20000) });
    store.saveMeta('Recovery', key, { chunked: true, version: version, parts: parts, kind: value.kind, state: value.state, personKey: value.personKey });
  }
  function jobIndex(store) { return readSaved(store, 'index') || { jobs: [] }; }
  function saveJob(store, job) {
    writeSaved(store, job.id, job);
    var index = jobIndex(store);
    if (index.jobs.indexOf(job.id) < 0) { index.jobs.push(job.id); writeSaved(store, 'index', index); }
  }
  function blockWeek(store, record, jobId) {
    var key = ClaimCore.weekKey(record);
    var week = store.getMeta('Weeks', key) || { key: key, week: record.week };
    week.recoveryPending = jobId;
    store.saveMeta('Weeks', key, week);
  }
  function assertRecordSizes(records) {
    records.forEach(function (r) {
      if (JSON.stringify(r).length > 45000) throw new Error('This claim history is too large for a safe register update. Ask the maintainer to archive the audit before retrying.');
    });
  }
  function createCorrection(plan, why, config, store, id, now) {
    why = reason(why);
    var records = store.records();
    var fresh = preview(records, plan.selector, plan.changes, config, plan.rawOriginal);
    var pendingPerson = store.getMeta('RecoveryPeople', fresh.personKey);
    if (pendingPerson && pendingPerson.pending) throw new Error('This person has pending regeneration. Retry recovery first.');
    var pendingWeek = store.getMeta('Weeks', fresh.personKey + '|' + fresh.week);
    if (pendingWeek && pendingWeek.recoveryPending) throw new Error('This week has pending recovery. Retry recovery first.');
    if (fresh.token !== plan.token || JSON.stringify(fresh.affected) !== JSON.stringify(plan.affected)) throw new Error('Claims or settings changed since preview. Review the correction again.');
    var desired = fresh.affected.map(function (change) {
      var r = clone(records.find(function (item) { return item.id === change.id; }) || fresh.newRecord);
      r.payload = change.after;
      r.corrections = (r.corrections || []).concat([{ at: now, reason: why, before: change.before, after: change.after }]);
      if (fresh.isNew && r.id === fresh.responseId) r.originalResponse = fresh.rawOriginal;
      r.correctionPending = id; r.status = 'ERROR'; r.error = 'Reviewed correction saved; voucher recovery pending.';
      return r;
    });
    assertRecordSizes(desired);
    var job = { id: id, kind: 'correction', state: 'PREPARED', at: now, personKey: fresh.personKey, records: desired, weeks: [fresh.week], newIds: fresh.isNew ? [fresh.responseId] : [],
      expectedRecords: records.filter(function (r) { return r.personKey === fresh.personKey && r.week === fresh.week; }), results: [] };
    saveJob(store, job);
    armPrepared(job, store);
    return job;
  }
  function createRegeneration(plan, config, store, rawInputs, id, now) {
    var records = store.records();
    var fresh = regenerationPreview(records, plan.personKey, rawInputs, config);
    if (fresh.token !== plan.token) throw new Error('Claims or responses changed since preview. Review regeneration again.');
    var personRecovery = store.getMeta('RecoveryPeople', fresh.personKey);
    if (personRecovery && personRecovery.pending) throw new Error('This person has pending regeneration. Retry recovery first.');
    var selected = records.filter(function (r) { return r.personKey === fresh.personKey; }).map(clone).concat(fresh.importRecords);
    selected.forEach(function (r) { var w = store.getMeta('Weeks', ClaimCore.weekKey(r)); if (w && w.recoveryPending) throw new Error('This person has pending recovery. Retry recovery first.'); });
    assertRecordSizes(selected);
    var job = { id: id, kind: 'regeneration', state: 'PREPARED', at: now, personKey: fresh.personKey, records: selected,
      weeks: fresh.weeks, newIds: fresh.importRecords.map(function (r) { return r.id; }),
      expectedRecords: records.filter(function (r) { return r.personKey === fresh.personKey; }), results: [], unrecordedResponses: fresh.unrecordedResponses };
    saveJob(store, job);
    armPrepared(job, store);
    return job;
  }
  function clearBlocks(job, store) {
    job.records.forEach(function (r) {
      var key = ClaimCore.weekKey(r), week = store.getMeta('Weeks', key);
      if (week && week.recoveryPending === job.id) { delete week.recoveryPending; store.saveMeta('Weeks', key, week); }
    });
    if (job.kind === 'regeneration') {
      var person = store.getMeta('RecoveryPeople', job.personKey);
      if (person && person.pending === job.id) store.saveMeta('RecoveryPeople', job.personKey, { pending: '' });
    }
  }
  function armPrepared(job, store) {
    var current = store.records().filter(function (r) { return r.personKey === job.personKey && (job.kind === 'regeneration' || job.weeks.indexOf(r.week) >= 0); });
    var otherPerson = store.getMeta('RecoveryPeople', job.personKey);
    var conflict = otherPerson && otherPerson.pending && otherPerson.pending !== job.id;
    job.records.forEach(function (r) {
      var w = store.getMeta('Weeks', ClaimCore.weekKey(r));
      if (w && w.recoveryPending && w.recoveryPending !== job.id) conflict = true;
    });
    if (conflict || JSON.stringify(current) !== JSON.stringify(job.expectedRecords || [])) {
      // No canonical effects are permitted before the PENDING transition.
      // A stale prepared journal is terminal; it must never replay over later edits.
      job.state = 'ABORTING'; job.error = 'Claims changed before recovery started. Review and submit a fresh preview.';
      saveJob(store, job); clearBlocks(job, store); job.state = 'ABORTED'; saveJob(store, job); throw new Error(job.error);
    }
    if (job.kind === 'regeneration') store.saveMeta('RecoveryPeople', job.personKey, { pending: job.id });
    job.records.forEach(function (r) { blockWeek(store, r, job.id); });
    job.state = 'PENDING'; saveJob(store, job);
  }
  function reserveNewRecords(job, config, store) {
    var ledger = store.records();
    (job.newIds || []).forEach(function (id) {
      var desired = job.records.find(function (r) { return r.id === id; });
      var existing = ledger.find(function (r) { return r.id === id; });
      if (existing) {
        if (existing.status === 'CANCELLED') throw new Error('A recovery response was cancelled; it cannot be restored.');
        desired.receiptNumber = existing.receiptNumber; desired.reference = existing.reference;
      } else {
        desired.receiptNumber = ClaimCore.nextReceipt(ledger);
        desired.reference = config.eventCode + '-' + String(desired.receiptNumber).padStart(6, '0');
        ledger.push(desired);
      }
    });
    saveJob(store, job); // A retry may reallocate only while no canonical identity exists.
  }
  function resume(job, config, store, ports) {
    if (job.state === 'DONE' || job.state === 'ABORTED') return job;
    var save = function () { saveJob(store, job); };
    try {
      if (job.state === 'ABORTING') { clearBlocks(job, store); job.state = 'ABORTED'; save(); return job; }
      if (job.state === 'PREPARED') armPrepared(job, store);
      if (job.state !== 'APPLIED') {
      reserveNewRecords(job, config, store);
      if (job.kind === 'regeneration') {
        job.records.forEach(function (r) { blockWeek(store, r, job.id); store.saveRecord(r); });
        if (!job.records.length) throw new Error('Only unrecorded responses exist. Correct and process these responses before rebuilding.');
        ports.regeneratePerson(job, save);
      } else {
        // Reapply the complete journal before rendering, including after interrupted writes.
        job.records.forEach(function (r) { blockWeek(store, r, job.id); store.saveRecord(r); });
        var person = ports.ensurePerson(job.records[0]);
        job.records.forEach(function (r) {
          var week = ports.ensureWeek(r, person);
          r.weeklyFileId = week.fileId;
          r.receiptUrl = ports.fileReceipt(r, person); r.receiptsReady = true;
          store.saveRecord(r);
        });
        var current = job.records[0];
        var week = ports.ensureWeek(current, person);
        // Force rebuilding even if finance manually edited the generated sheet.
        week.fingerprint = ''; store.saveMeta('Weeks', ClaimCore.weekKey(current), week);
        ports.renderWeek(week, ClaimCore.weeklyPayload(store.records(), current, config));
        job.records.forEach(function (r) {
          r.status = 'DONE'; r.error = ''; delete r.correctionPending; store.saveRecord(r);
        });
      }
      // Durably acknowledge all canonical effects BEFORE allowing unrelated changes.
      // An APPLIED retry performs cleanup only and can never replay stale records.
      job.state = 'APPLIED'; job.error = ''; save();
      }
      clearBlocks(job, store);
      job.state = 'DONE'; job.error = ''; save();
      return job;
    } catch (error) {
      job.error = String(error.message || error).slice(0, 1000); save(); throw error;
    }
  }
  return { preview: preview, regenerationPreview: regenerationPreview, createCorrection: createCorrection, createRegeneration: createRegeneration,
    resume: resume, jobIndex: jobIndex, loadJob: readSaved, inputFor: inputFor };
}());
if (typeof module !== 'undefined') { var ClaimCore = require('./ClaimCore.js'); module.exports = ClaimRecovery; }
