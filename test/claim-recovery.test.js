'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const recovery = require('../src/ClaimRecovery.js');
const processor = require('../src/ClaimProcessor.js');
const core = require('../src/ClaimCore.js');
const clone = value => JSON.parse(JSON.stringify(value));
const config = { eventCode: 'TEST', eventTitle: 'Sample', congregations: ['Youth'] };
function raw(id = 'r1', date = '2026-11-12') {
  return { id, email: 'a@example.com', fullName: 'Sample', paymentDetails: 'TEST ONLY', submittedAt: date + 'T03:00:00Z',
    localSubmittedDate: date, purchaseDate: '2026-11-01', description: 'Paper', congregation: 'Youth', amount: '12.50', fileIds: ['file-' + id] };
}
function record(id = 'r1', date) {
  const r = core.normalize(raw(id, date), config);
  return Object.assign(r, { receiptNumber: Number(id.slice(1)), reference: 'TEST-00000' + id.slice(1), status: 'DONE', receiptsReady: true });
}
function env(values = [record()]) {
  const records = new Map(values.map(r => [r.id, clone(r)]));
  const metadata = new Map();
  const store = { records: () => clone([...records.values()]), saveRecord: r => records.set(r.id, clone(r)),
    getMeta: (name, key) => metadata.has(name + key) ? clone(metadata.get(name + key)) : null,
    saveMeta: (name, key, value) => metadata.set(name + key, clone(value)) };
  const result = { records, metadata, store, rendered: [], fail: false };
  const ports = {
    ensurePerson: () => ({ folderId: 'person' }),
    ensureWeek(r) {
      const key = core.weekKey(r); const w = store.getMeta('Weeks', key) || { key };
      w.fileId = 'book'; store.saveMeta('Weeks', key, w); return w;
    },
    fileReceipt(r) { if (result.fail === 'receipt') throw new Error('Missing receipt'); return 'receipt/' + r.id; },
    renderWeek(w, payload) { if (result.fail === 'render') throw new Error('Render interrupted'); result.rendered.push(clone(payload)); },
    regeneratePerson(job) { if (result.fail) throw new Error('Missing receipt bytes'); job.records.forEach(r => { if (r.status !== 'CANCELLED') r.status = 'DONE'; store.saveRecord(r); }); }
  };
  result.ports = ports;
  result.preview = (selector, changes, input) => recovery.preview(store.records(), selector, changes, config, input);
  result.apply = (plan, why = 'Correct typo') => {
    const job = recovery.createCorrection(plan, why, config, store, 'job-1', '2026-12-01T00:00:00Z');
    return recovery.resume(job, config, store, ports);
  };
  return result;
}
test('same-week header correction previews every active claim and preserves cancelled and other weeks', () => {
  const cancelled = record('r3'); cancelled.status = 'CANCELLED'; cancelled.cancellation = { reason: 'Not payable', pending: false };
  const e = env([record(), record('r2'), cancelled, record('r4', '2026-11-19')]);
  const plan = e.preview('1', { fullName: 'Correct name' });
  assert.deepEqual(plan.affected.map(r => r.id), ['r1', 'r2']);
  e.apply(plan);
  assert.equal(e.records.get('r1').payload.fullName, 'Correct name');
  assert.equal(e.records.get('r2').payload.fullName, 'Correct name');
  assert.equal(e.records.get('r3').payload.fullName, 'Sample');
  assert.equal(e.records.get('r4').payload.fullName, 'Sample');
  assert.equal(e.records.get('r1').receiptNumber, 1);
  assert.equal(e.records.get('r1').corrections[0].before.fullName, 'Sample');
  assert.equal(e.records.get('r1').corrections[0].reason, 'Correct typo');
  assert.equal(e.rendered[0].claims.length, 2);
});
test('claim fields affect only the selected claim', () => {
  const e = env([record(), record('r2')]);
  e.apply(e.preview('TEST-000001', { description: 'Correct description' }));
  assert.equal(e.records.get('r1').payload.description, 'Correct description');
  assert.equal(e.records.get('r2').payload.description, 'Paper');
});
test('preview rejects cancelled, forbidden fields, invalid values and stale data', () => {
  const e = env();
  assert.throws(() => e.preview('1', { email: 'new@example.com' }), /cannot be corrected/);
  assert.throws(() => e.preview('1', { amount: '0' }), /outside/);
  const plan = e.preview('1', { description: 'New' });
  e.records.get('r1').payload.description = 'Changed while reviewing';
  assert.throws(() => e.apply(plan), /changed since preview/);
  e.records.get('r1').status = 'CANCELLED';
  assert.throws(() => e.preview('1', { description: 'New' }), /cannot be corrected/);
});
test('tampered plan cannot alter unreviewed fields and reason is required', () => {
  const e = env(); const plan = e.preview('1', { description: 'New' });
  plan.affected[0].after.amountCents = 9999;
  assert.throws(() => e.apply(plan), /changed since preview/);
  assert.throws(() => e.apply(e.preview('1', { description: 'New' }), ''), /reason/);
});
test('invalid unrecorded raw response is corrected and gets one new number without altering original', () => {
  const e = env(); const original = raw('r2'); original.amount = 'bad';
  const plan = e.preview('r2', { amount: '7.25' }, original);
  assert.equal(plan.isNew, true); assert.equal(plan.newRecord.receiptNumber, 2);
  e.apply(plan);
  assert.equal(e.records.size, 2);
  assert.equal(e.records.get('r2').payload.amountCents, 725);
  assert.equal(e.records.get('r2').originalResponse.amount, 'bad');
  assert.equal(original.amount, 'bad');
});
test('raw response with already-linked upload cannot be imported again', () => {
  const e = env(); const original = raw('r2'); original.fileIds = ['file-r1'];
  assert.throws(() => e.preview('r2', { description: 'New' }, original), /already linked/);
});
test('new corrected raw response cannot silently conflict with existing header', () => {
  const e = env(); const original = raw('r2'); original.fullName = 'Conflicting';
  assert.throws(() => e.preview('r2', { description: 'New' }, original), /conflict/);
});
test('interrupted correction blocks ordinary replay and resumes same audit/number', () => {
  const e = env(); const plan = e.preview('1', { description: 'Corrected' });
  e.fail = 'render'; assert.throws(() => e.apply(plan), /interrupted/);
  assert.equal(e.store.getMeta('Weeks', 'a@example.com|2026-11-09').recoveryPending, 'job-1');
  assert.equal(e.records.get('r1').status, 'ERROR');
  assert.throws(() => processor.process(raw(), config, e.store, e.ports), /pending/);
  const job = e.store.getMeta('Recovery', 'job-1'); e.fail = false;
  recovery.resume(job, config, e.store, e.ports);
  assert.equal(e.records.get('r1').status, 'DONE');
  assert.equal(e.records.get('r1').payload.description, 'Corrected');
  assert.equal(e.records.get('r1').corrections.length, 1);
  assert.equal(e.records.get('r1').receiptNumber, 1);
  assert.equal(e.store.getMeta('Weeks', 'a@example.com|2026-11-09').recoveryPending, undefined);
  const count = e.rendered.length;
  recovery.resume(job, config, e.store, e.ports);
  assert.equal(e.rendered.length, count);
});
test('pending week refuses new allocations, cancellations and stacked recovery jobs', () => {
  const e = env(); e.fail = 'render'; const plan = e.preview('1', { description: 'New' });
  assert.throws(() => e.apply(plan));
  assert.throws(() => processor.process(raw('r2'), config, e.store, e.ports), /pending recovery/);
  assert.equal(e.records.size, 1);
  assert.throws(() => processor.cancel('r1', 'Reason', '', config, e.store, e.ports), /pending correction/);
  assert.throws(() => recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config), /pending corrections/);
});
test('unrelated description correction preserves historical currency/payment snapshots exactly', () => {
  const r = record(); Object.assign(r.payload, { currency: 'MYR', originalAmountCents: 5000, exchangeRate: '0.25', paymentType: 'PayNow' });
  const e = env([r]);
  // In the combined build current config may have another event rate; unchanged fields retain history.
  const plan = e.preview('1', { description: 'New' });
  assert.equal(plan.affected[0].after.exchangeRate, '0.25');
  assert.equal(plan.affected[0].after.amountCents, 1250);
  assert.equal(plan.affected[0].after.currency, 'MYR');
});
test('receipt-origin upgrade preserves legacy unknowns during corrections and permits explicit classification', () => {
  const legacy = record();
  const upgraded = { ...config, receiptTypeRequiredAfter: '2026-12-03T00:00:00Z' };
  const unrelated = recovery.preview([legacy], '1', { description: 'Reviewed legacy description' }, upgraded);
  assert.equal(unrelated.affected[0].after.receiptType, undefined);
  for (const receiptType of ['Hardcopy', 'E-receipt']) {
    const classified = recovery.preview([legacy], '1', { receiptType }, upgraded);
    assert.equal(classified.affected[0].after.receiptType, receiptType);
    assert.equal(classified.affected[0].after.amountCents, legacy.payload.amountCents);
  }
  assert.throws(() => recovery.preview([legacy], '1', { receiptType: 'Photo' }, upgraded), /receipt type/);
  const current = record('r2', '2026-12-04'); current.payload.receiptType = 'E-receipt';
  assert.throws(() => recovery.preview([current], '2', { receiptType: '' }, upgraded), /receipt type/);
});
test('regeneration identifies all weeks and unrecorded forms without resurrecting cancelled claims', () => {
  const cancelled = record('r2'); cancelled.status = 'CANCELLED'; cancelled.cancellation = { reason: 'Duplicate', pending: false };
  const e = env([record(), cancelled, record('r3', '2026-11-19')]);
  const plan = recovery.regenerationPreview(e.store.records(), ' A@EXAMPLE.COM ', [raw('r4')], config);
  assert.deepEqual(plan.weeks, ['2026-11-09', '2026-11-16']);
  assert.equal(plan.unrecordedResponses[0].id, 'r4');
  const job = recovery.createRegeneration(plan, config, e.store, [raw('r4')], 'regen', 'now');
  recovery.resume(job, config, e.store, e.ports);
  assert.equal(e.records.size, 4);
  assert.equal(e.records.get('r2').status, 'CANCELLED');
  assert.equal(e.records.get('r2').cancellation.reason, 'Duplicate');
});
test('missing receipt during regeneration remains pending and can resume after restoration', () => {
  const e = env(); const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config);
  const job = recovery.createRegeneration(plan, config, e.store, [], 'regen', 'now');
  e.fail = true; assert.throws(() => recovery.resume(job, config, e.store, e.ports), /Missing receipt/);
  assert.equal(e.store.getMeta('Recovery', 'regen').state, 'PENDING');
  assert.equal(e.records.get('r1').receiptNumber, 1);
  e.fail = false; recovery.resume(e.store.getMeta('Recovery', 'regen'), config, e.store, e.ports);
  assert.equal(e.store.getMeta('Recovery', 'regen').state, 'DONE');
});
test('regeneration processes valid unrecorded form responses while reporting invalid ones separately', () => {
  const e = env(); const valid = raw('r2'), invalid = raw('r3'); invalid.amount = 'invalid';
  const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [valid, invalid], config);
  assert.equal(plan.importRecords.length, 1);
  assert.equal(plan.importRecords[0].receiptNumber, 2);
  assert.equal(plan.unrecordedResponses[1].processable, false);
  assert.match(plan.unrecordedResponses[1].error, /Amount/);
  const job = recovery.createRegeneration(plan, config, e.store, [valid, invalid], 'regen', 'now');
  recovery.resume(job, config, e.store, e.ports);
  assert.equal(e.records.get('r2').receiptNumber, 2);
  assert.equal(e.records.has('r3'), false);
});
test('regeneration pending blocks later-week allocation until recovery finishes', () => {
  const e = env(); const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config);
  const job = recovery.createRegeneration(plan, config, e.store, [], 'regen', 'now');
  e.fail = true; assert.throws(() => recovery.resume(job, config, e.store, e.ports));
  assert.throws(() => processor.process(raw('r2', '2026-12-05'), config, e.store, e.ports), /pending regeneration/);
  assert.equal(e.records.size, 1);
});
test('large person journals are sharded below Sheets cell limits and reload exactly', () => {
  const records = Array.from({ length: 40 }, (_, i) => { const r = record('r' + (i + 1)); r.payload.description = 'x'.repeat(900); return r; });
  const e = env(records); const save = e.store.saveMeta;
  e.store.saveMeta = (name, key, value) => { assert.ok(JSON.stringify(value).length < 50000); save(name, key, value); };
  const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config);
  const job = recovery.createRegeneration(plan, config, e.store, [], 'large', 'now');
  assert.equal(e.store.getMeta('Recovery', 'large').chunked, true);
  assert.deepEqual(recovery.loadJob(e.store, 'large').records, job.records);
  recovery.resume(recovery.loadJob(e.store, 'large'), config, e.store, e.ports);
  assert.equal(recovery.loadJob(e.store, 'large').state, 'DONE');
});
test('oversized per-record correction history is rejected before journal or week writes', () => {
  const r = record(); r.corrections = [{ before: { description: 'x'.repeat(45000) } }];
  const e = env([r]); const plan = e.preview('1', { description: 'New' });
  assert.throws(() => e.apply(plan), /history is too large/);
  assert.equal(e.metadata.size, 0);
  assert.equal(e.records.get('r1').payload.description, 'Paper');
});
test('failed APPLIED acknowledgement keeps the week blocked until a safe resume', () => {
  const e = env(); const plan = e.preview('1', { description: 'Reviewed' });
  const job = recovery.createCorrection(plan, 'Reason', config, e.store, 'phase-job', 'now');
  const save = e.store.saveMeta; let failures = 2;
  e.store.saveMeta = (name, key, value) => {
    if (name === 'Recovery' && key === 'phase-job' && value.state === 'APPLIED' && failures-- > 0) throw new Error('Acknowledgement failed');
    save(name, key, value);
  };
  assert.throws(() => recovery.resume(job, config, e.store, e.ports), /Acknowledgement failed/);
  assert.equal(recovery.loadJob(e.store, 'phase-job').state, 'PENDING');
  assert.equal(e.store.getMeta('Weeks', 'a@example.com|2026-11-09').recoveryPending, 'phase-job');
  assert.throws(() => processor.cancel('r1', 'Cancel', '', config, e.store, e.ports), /pending recovery/);
  recovery.resume(recovery.loadJob(e.store, 'phase-job'), config, e.store, e.ports);
  assert.equal(recovery.loadJob(e.store, 'phase-job').state, 'DONE');
});
test('failed final DONE acknowledgement cannot replay over later cancellation or new claims', () => {
  const e = env(); const plan = e.preview('1', { description: 'Reviewed' });
  const job = recovery.createCorrection(plan, 'Reason', config, e.store, 'phase-job', 'now');
  const save = e.store.saveMeta; let rejectDone = true;
  e.store.saveMeta = (name, key, value) => {
    if (name === 'Recovery' && key === 'phase-job' && value.state === 'DONE' && rejectDone) throw new Error('Final acknowledgement failed');
    save(name, key, value);
  };
  assert.throws(() => recovery.resume(job, config, e.store, e.ports), /Final acknowledgement failed/);
  assert.equal(recovery.loadJob(e.store, 'phase-job').state, 'APPLIED');
  assert.equal(e.store.getMeta('Weeks', 'a@example.com|2026-11-09').recoveryPending, undefined);
  e.ports.rebuildCancelledWeek = () => {};
  processor.cancel('r1', 'Now cancelled', '', config, e.store, e.ports);
  processor.process(raw('r2'), config, e.store, e.ports);
  const effects = e.rendered.length; rejectDone = false;
  recovery.resume(recovery.loadJob(e.store, 'phase-job'), config, e.store, e.ports);
  assert.equal(e.records.get('r1').status, 'CANCELLED');
  assert.equal(e.records.get('r1').cancellation.reason, 'Now cancelled');
  assert.equal(e.records.get('r2').status, 'DONE');
  assert.equal(e.records.size, 2);
  assert.equal(e.rendered.length, effects);
});
test('partial unblock after regeneration APPLIED resumes cleanup without rewriting records', () => {
  const e = env([record(), record('r2', '2026-11-19')]);
  const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config);
  const job = recovery.createRegeneration(plan, config, e.store, [], 'regen-phase', 'now');
  const save = e.store.saveMeta; let failCleanup = true;
  e.store.saveMeta = (name, key, value) => {
    if (name === 'Weeks' && key.endsWith('2026-11-16') && !value.recoveryPending && failCleanup) throw new Error('Cleanup failed');
    save(name, key, value);
  };
  assert.throws(() => recovery.resume(job, config, e.store, e.ports), /Cleanup failed/);
  assert.equal(recovery.loadJob(e.store, 'regen-phase').state, 'APPLIED');
  assert.equal(e.store.getMeta('Weeks', 'a@example.com|2026-11-09').recoveryPending, undefined);
  assert.equal(e.store.getMeta('RecoveryPeople', 'a@example.com').pending, 'regen-phase');
  const changed = e.records.get('r1'); changed.payload.description = 'Later trusted update';
  // A prior APPLIED job must never rewrite a newer canonical state even on cleanup retry.
  e.ports.regeneratePerson = () => { throw new Error('Must not rebuild again'); };
  failCleanup = false; recovery.resume(recovery.loadJob(e.store, 'regen-phase'), config, e.store, e.ports);
  assert.equal(e.records.get('r1').payload.description, 'Later trusted update');
  assert.equal(e.store.getMeta('RecoveryPeople', 'a@example.com').pending, '');
});
test('unreserved raw correction receipt number is reconciled after another person claims during interruption', () => {
  const e = env(); const bad = raw('r2'); bad.amount = 'bad';
  const plan = e.preview('r2', { amount: '7.25' }, bad);
  const job = recovery.createCorrection(plan, 'Fix amount', config, e.store, 'raw-job', 'now');
  // Simulate interruption before canonical reservation, then an unrelated person's submission.
  const other = raw('r3'); other.email = 'b@example.com';
  processor.process(other, config, e.store, e.ports);
  assert.equal(e.records.get('r3').receiptNumber, 2);
  recovery.resume(job, config, e.store, e.ports);
  assert.equal(e.records.get('r2').receiptNumber, 3);
  assert.equal(e.records.get('r2').reference, 'TEST-000003');
  assert.equal(e.records.get('r3').receiptNumber, 2);
  assert.equal(core.nextReceipt(e.store.records()), 4);
});
test('PREPARED journal before failed block cannot overwrite a later cancellation', () => {
  const e = env(); const plan = e.preview('1', { description: 'Reviewed' });
  const save = e.store.saveMeta; let blockFailure = true;
  e.store.saveMeta = (name, key, value) => { if (name === 'Weeks' && blockFailure) throw new Error('Before block'); save(name, key, value); };
  assert.throws(() => recovery.createCorrection(plan, 'Reason', config, e.store, 'prepared', 'now'), /Before block/);
  assert.equal(recovery.loadJob(e.store, 'prepared').state, 'PREPARED');
  blockFailure = false; e.ports.rebuildCancelledWeek = () => {};
  processor.cancel('r1', 'Cancelled after interruption', '', config, e.store, e.ports);
  assert.throws(() => recovery.resume(recovery.loadJob(e.store, 'prepared'), config, e.store, e.ports), /changed before recovery/);
  assert.equal(recovery.loadJob(e.store, 'prepared').state, 'ABORTED');
  assert.equal(e.records.get('r1').status, 'CANCELLED');
  assert.equal(e.records.get('r1').payload.description, 'Paper');
  assert.equal(e.rendered.length, 0);
});
test('person regeneration pending rejects correction to a new week raw response', () => {
  const e = env(); const plan = recovery.regenerationPreview(e.store.records(), 'a@example.com', [], config);
  recovery.createRegeneration(plan, config, e.store, [], 'regen', 'now');
  const bad = raw('r2', '2026-12-05'); bad.amount = 'bad';
  const correction = e.preview('r2', { amount: '2.00' }, bad);
  assert.throws(() => recovery.createCorrection(correction, 'Fix', config, e.store, 'other', 'now'), /pending regeneration/);
});
