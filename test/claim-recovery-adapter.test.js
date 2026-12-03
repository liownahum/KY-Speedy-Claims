'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../src/ClaimCore.js');
const recovery = require('../src/ClaimRecovery.js');
const clone = value => JSON.parse(JSON.stringify(value));
const config = { eventCode: 'TEST', eventTitle: 'Sample', congregations: ['Youth'], registerId: 'register', formId: 'form' };
function raw(id = 'r1') {
  return { id, email: 'a@example.com', fullName: 'SAMPLE', paymentDetails: 'TEST ONLY', submittedAt: '2026-11-12T00:00:00Z',
    localSubmittedDate: '2026-11-12', purchaseDate: '2026-11-01', description: 'TEST', congregation: 'Youth', amount: '12.50', fileIds: ['receipt-' + id] };
}
function environment({ saved = true, pending = false } = {}) {
  const record = Object.assign(core.normalize(raw(), config), { receiptNumber: 1, reference: 'TEST-000001', status: 'DONE', receiptsReady: true });
  const records = saved ? [record] : [];
  const metadata = new Map();
  if (pending) metadata.set('RecoveryPeoplea@example.com', { pending: 'existing-job' });
  const files = new Map(), inputs = [raw()]; let writes = 0, effects = 0, uuids = 0;
  const store = {
    records: () => clone(records),
    saveRecord(value) { writes++; const index = records.findIndex(r => r.id === value.id); if (index < 0) records.push(clone(value)); else records[index] = clone(value); },
    getMeta: (name, key) => metadata.has(name + key) ? clone(metadata.get(name + key)) : null,
    saveMeta(name, key, value) { writes++; metadata.set(name + key, clone(value)); }
  };
  const context = vm.createContext({ ClaimCore: core, ClaimRecovery: recovery,
    claimLock_: fn => fn(), claimConfig_: () => config, claimStore_: () => store,
    SpreadsheetApp: { openById: () => ({}) }, Utilities: { getUuid: () => { uuids++; return 'new-job'; } },
    FormApp: { openById: () => ({ getResponses: () => inputs }) }, claimInput_: value => value,
    DriveApp: { getFileById(id) { if (!files.has(id)) throw new Error('File unavailable'); return files.get(id); } },
    claimFilePorts_: () => ({ regeneratePerson(job) { effects++; job.records.forEach(r => { r.status = 'DONE'; store.saveRecord(r); }); } })
  });
  vm.runInContext(fs.readFileSync('src/ClaimRecovery.gs', 'utf8'), context);
  const file = (id, mime = 'image/png', trashed = false) => files.set(id, { getMimeType: () => mime, isTrashed: () => trashed });
  return { context, store, records, metadata, files, file, inputs, stats: () => ({ writes, effects, uuids }) };
}
test('known missing canonical receipt is reported and apply performs no journal, block or effects', () => {
  const e = environment();
  const plan = e.context.previewClaimantRegeneration('a@example.com');
  assert.equal(plan.missingReceipts.length, 1);
  assert.equal(plan.missingReceipts[0].reference, 'TEST-000001');
  delete plan.missingReceipts; // Removing the preview warning must not bypass apply preflight.
  assert.throws(() => e.context.regenerateClaimantClaims(plan), /No recovery job was started/);
  assert.deepEqual(e.stats(), { writes: 0, effects: 0, uuids: 0 });
  assert.equal(e.records[0].receiptNumber, 1);
  assert.equal(e.metadata.size, 0);
});
test('missing valid unrecorded receipt is not assigned a canonical number or recovery block', () => {
  const e = environment({ saved: false });
  const plan = e.context.previewClaimantRegeneration('a@example.com');
  assert.equal(plan.importRecords.length, 1);
  assert.equal(plan.missingReceipts.length, 1);
  assert.throws(() => e.context.regenerateClaimantClaims(plan), /missing, inaccessible or unsupported/);
  assert.deepEqual(e.stats(), { writes: 0, effects: 0, uuids: 0 });
  assert.equal(e.records.length, 0);
});
test('trashed and unsupported receipts are reported without changing an existing pending job', () => {
  for (const [mime, trashed] of [['image/png', true], ['text/plain', false]]) {
    const e = environment({ pending: true }); e.file('receipt-r1', mime, trashed);
    const plan = e.context.previewClaimantRegeneration('a@example.com');
    assert.equal(plan.missingReceipts.length, 1);
    assert.throws(() => e.context.regenerateClaimantClaims(plan), /No recovery job was started/);
    assert.deepEqual(e.store.getMeta('RecoveryPeople', 'a@example.com'), { pending: 'existing-job' });
    assert.equal(e.stats().writes, 0);
  }
});
test('a readable filed copy permits rebuild when original upload is missing; original is fallback for a missing copy', () => {
  for (const available of ['filed-copy', 'receipt-r1']) {
    const e = environment(); e.records[0].receiptCopyId = 'filed-copy'; e.file(available, 'application/pdf');
    const plan = e.context.previewClaimantRegeneration('a@example.com');
    assert.equal(plan.missingReceipts.length, 0);
    const result = e.context.regenerateClaimantClaims(plan);
    assert.equal(result.state, 'DONE');
    assert.equal(e.stats().effects, 1);
  }
});
test('receipt deletion after preview is rechecked before any recovery writes', () => {
  const e = environment(); e.file('receipt-r1');
  const plan = e.context.previewClaimantRegeneration('a@example.com');
  assert.equal(plan.missingReceipts.length, 0);
  e.files.clear();
  assert.throws(() => e.context.regenerateClaimantClaims(plan), /No recovery job was started/);
  assert.deepEqual(e.stats(), { writes: 0, effects: 0, uuids: 0 });
});
test('only rejected raw responses cannot start an empty permanently pending regeneration', () => {
  const e = environment({ saved: false }); e.inputs[0].amount = 'invalid';
  const plan = e.context.previewClaimantRegeneration('a@example.com');
  assert.equal(plan.importRecords.length, 0);
  assert.equal(plan.unrecordedResponses[0].processable, false);
  assert.throws(() => e.context.regenerateClaimantClaims(plan), /Correct the rejected form responses first/);
  assert.deepEqual(e.stats(), { writes: 0, effects: 0, uuids: 0 });
});

test('canonical finance correction never requires a nonexistent Form response', () => {
  const e=environment();e.records[0].id='finance:draft-1';e.records[0].source={kind:'FINANCE_ENTRY',reason:'Paper request'};
  e.context.FormApp.openById=()=>{throw new Error('Form inaccessible');};
  const preview=e.context.previewClaimCorrection('TEST-000001',{description:'Reviewed finance description'});
  assert.equal(preview.isNew,false);assert.equal(e.stats().writes,0);
});

test('regeneration reports unavailable Form discovery explicitly and never treats it as no raw responses', () => {
  const e=environment();e.records[0].id='finance:draft-1';e.records[0].source={kind:'FINANCE_ENTRY'};
  e.context.FormApp.openById=()=>{throw new Error('Synthetic form inaccessible');};
  assert.throws(()=>e.context.previewClaimantRegeneration('a@example.com'),/Form response discovery failed.*no recovery job/i);
  assert.deepEqual(e.stats(),{writes:0,effects:0,uuids:0});
});
