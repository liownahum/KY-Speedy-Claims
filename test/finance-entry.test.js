'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const core = require('../src/ClaimCore.js');
const processor = require('../src/ClaimProcessor.js');
const recovery = require('../src/ClaimRecovery.js');
const clone = value => JSON.parse(JSON.stringify(value));
function environment() {
  let now = '2026-12-03T03:00:00Z', uuid = 0, locked = false, effectFailure = false, guardFailure = false;
  const records = new Map(), metadata = new Map(), files = new Map(), effects = [];
  const config = { eventId: 'event-1', eventCode: 'TEST', eventTitle: 'Synthetic event', timezone: 'Asia/Singapore', active: true,
    installationScriptId: 'script-1', registerId: 'register-1', formId: 'form-1', congregations: ['Youth', 'English'], questions: {}, categories: [],
    receiptTypeRequiredAfter: '2026-12-03T00:00:00Z' };
  const store = { records: () => clone([...records.values()]), saveRecord(r) { assert.ok(locked); records.set(r.id, clone(r)); },
    getMeta: (name, key) => metadata.has(name + ':' + key) ? clone(metadata.get(name + ':' + key)) : null,
    saveMeta(name, key, value) { assert.ok(locked); assert.ok(JSON.stringify(value).length < 45000); metadata.set(name + ':' + key, clone(value)); } };
  function file(id = 'source-1', extra = {}) {
    const value = { id, name: 'synthetic.png', mime: 'image/png', bytes: [1,2,3], trashed: false,
      getId() { return this.id; }, getName() { return this.name; }, getMimeType() { return this.mime; }, getSize() { return this.bytes.length; },
      getLastUpdated: () => new Date('2026-12-01T00:00:00Z'), isTrashed() { return this.trashed; },
      getBlob() { return { getBytes: () => this.bytes }; }, getUrl() { return 'https://drive.google.com/file/d/' + this.id + '/view'; }, ...extra };
    files.set(id, value); return value;
  }
  file();
  const ports = {
    ensurePerson(record) { effects.push('person'); return { folderId: 'person-folder' }; },
    ensureWeek(record) { effects.push('week'); return { fileId: 'week-file' }; },
    fileReceipt(record) { effects.push('receipt'); record.receiptCopyId = 'owned-' + record.id; store.saveRecord(record); return 'receipt/' + record.id; },
    renderWeek() { effects.push('render'); if (effectFailure) { effectFailure = false; throw new Error('Synthetic render failure'); } },
    rebuildCancelledWeek() { effects.push('cancel-render'); }
  };
  const context = vm.createContext({ ClaimCore: core, ClaimProcessor: processor,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } },
    claimSetupBook_: () => ({ getId: () => 'controller-1' }), claimSetupSheet_() { if (guardFailure) throw new Error('Copied workbook'); },
    claimConfig_: () => clone(config), claimStore_: () => store,
    claimLock_(fn) { assert.equal(locked, false); locked = true; try { return fn(); } finally { locked = false; } },
    claimFilePorts_: () => ports, SpreadsheetApp: { openById: () => ({}) }, ScriptApp: { getScriptId: () => 'script-1' },
    Utilities: { getUuid: () => '00000000-0000-4000-8000-' + String(++uuid).padStart(12,'0'),
      formatDate: date => new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0,10),
      computeDigest: (algorithm, bytes) => [...crypto.createHash('sha256').update(typeof bytes === 'string' ? bytes : Buffer.from(bytes)).digest()],
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' } },
    DriveApp: { getFileById(id) { if (!files.has(id)) throw new Error('File unavailable'); return files.get(id); } }
  });
  vm.runInContext(fs.readFileSync('src/FinanceEntry.gs', 'utf8'), context);
  return { context, records, metadata, files, effects, config, store, file,
    setNow(value) { now = value; }, failRender() { effectFailure = true; }, failBinding() { guardFailure = true; } };
}
function fields(extra = {}) {
  return { email: 'claimant@example.com', fullName: 'SYNTHETIC Claimant', paymentDetails: 'SAMPLE ONLY', paymentType: 'PayNow',
    purchaseDate: '2026-11-01', description: 'Synthetic paper', amount: '12.50', currency: 'SGD', congregation: 'Youth',
    receiptType: 'E-receipt', receiptFile: 'source-1', reason: 'Entered from a paper request', ...extra };
}
test('finance preview is server-owned and confirmation reserves one canonical claim with explicit provenance', () => {
  const e = environment(); const preview = e.context.previewFinanceEntry(fields());
  assert.ok(preview.draftId); assert.equal(preview.preview.week, '2026-11-30');
  assert.equal(e.records.size, 0); assert.equal(e.effects.length, 0);
  e.setNow('2026-12-03T03:05:00Z');
  const result = e.context.submitFinanceEntry(preview.draftId);
  const record = [...e.records.values()][0];
  assert.equal(result.status, 'DONE'); assert.equal(record.id, 'finance:' + preview.draftId);
  assert.equal(record.receiptNumber, 1); assert.equal(record.source.kind, 'FINANCE_ENTRY');
  assert.equal(record.source.identityVerification, 'FINANCE_ENTERED'); assert.equal(record.source.reason, fields().reason);
  assert.equal(record.source.enteredAt, '2026-12-03T03:05:00.000Z'); assert.equal(record.submittedAt, record.source.enteredAt);
  assert.equal(record.source.receiptSha256, crypto.createHash('sha256').update(Buffer.from([1,2,3])).digest('hex'));
  assert.equal(record.source.receiptMimeType, 'image/png');assert.equal(record.source.receiptSize,3);
  assert.equal(record.personKey, 'claimant@example.com'); assert.equal(record.payload.receiptType, 'E-receipt');
  const before = e.effects.length; assert.equal(e.context.submitFinanceEntry(preview.draftId).reference, result.reference);
  assert.equal(e.effects.length, before); assert.equal(e.records.size, 1);
});
test('entry rejects malformed, missing and inaccessible input before reservation and effects', () => {
  for (const extra of [{email:'Wrong'}, {amount:'0'}, {purchaseDate:'2026-02-30'}, {receiptType:''}, {paymentType:''},
    {reason:''}, {receiptFile:'https://example.com/file'}, {receiptFile:'missing'}, {currency:'USD'}]) {
    const e = environment(); assert.throws(() => e.context.previewFinanceEntry(fields(extra)));
    assert.equal(e.records.size, 0); assert.equal(e.effects.length, 0); assert.equal(e.metadata.size, 0);
  }
  const congregation = environment(); congregation.config.questions.congregation = 'congregation-question';
  assert.throws(() => congregation.context.previewFinanceEntry(fields({congregation:'Other'})), /congregation/);
  for (const extra of [{ mime:'text/plain' }, { trashed:true }, { getSize: () => 10 * 1024 * 1024 + 1 }]) {
    const e = environment(); e.file('source-1', extra); assert.throws(() => e.context.previewFinanceEntry(fields()));
    assert.equal(e.metadata.size, 0);
  }
});
test('all finance APIs validate the controller binding and expose payment prefill only by explicit email', () => {
  const e = environment();
  const context = e.context.getFinanceEntryContext(); assert.equal(context.week, '2026-11-30'); assert.equal(context.paymentDetails, undefined);
  assert.equal(e.context.getFinanceClaimant('claimant@example.com').found, false);
  e.context.submitFinanceEntry(e.context.previewFinanceEntry(fields()).draftId);
  const person = e.context.getFinanceClaimant('CLAIMANT@example.com'); assert.equal(person.found, true); assert.equal(person.paymentDetails, 'SAMPLE ONLY');
  e.failBinding();
  for (const action of [() => e.context.getFinanceEntryContext(), () => e.context.getFinanceClaimant('claimant@example.com'),
    () => e.context.previewFinanceEntry(fields()), () => e.context.submitFinanceEntry('missing')]) assert.throws(action, /Copied workbook/);
});
test('same name different email stays separate, while shared event numbering includes form claims', () => {
  const e = environment();
  const existing = core.normalize({ id:'form-response', email:'form@example.com', submittedAt:'2026-12-03T00:00:00Z', localSubmittedDate:'2026-12-03',
    ...fields(), email:'form@example.com', fileIds:['form-receipt'] }, e.config);
  Object.assign(existing, { receiptNumber:1, reference:'TEST-000001', status:'DONE', receiptsReady:true }); e.records.set(existing.id, existing);
  e.context.submitFinanceEntry(e.context.previewFinanceEntry(fields()).draftId);
  e.file('source-2'); e.context.submitFinanceEntry(e.context.previewFinanceEntry(fields({email:'other@example.com',receiptFile:'source-2'})).draftId);
  assert.deepEqual([...e.records.values()].map(r => r.receiptNumber), [1,2,3]);
  assert.equal(new Set([...e.records.values()].map(r => r.personKey)).size, 3);
});
test('conflicting headers and pending recovery stop before a draft or receipt number is created', () => {
  const e = environment(); e.context.submitFinanceEntry(e.context.previewFinanceEntry(fields()).draftId); e.file('source-2');
  assert.throws(() => e.context.previewFinanceEntry(fields({fullName:'Changed name',receiptFile:'source-2'})), /conflict/);
  e.metadata.set('RecoveryPeople:other@example.com', {pending:'job-1'});
  assert.throws(() => e.context.previewFinanceEntry(fields({email:'other@example.com',receiptFile:'source-2'})), /recovery|regeneration/);
  assert.equal(e.records.size, 1);
});
test('confirmation rejects changed settings, week, claimant state and receipt bytes', () => {
  for (const mutate of [e => {e.config.eventTitle='Changed';}, e => e.setNow('2026-12-07T00:00:00Z'),
    e => { e.files.get('source-1').bytes = [9,9,9]; }, e => e.metadata.set('Weeks:claimant@example.com|2026-11-30',{recoveryPending:'job'})]) {
    const e = environment(); const preview=e.context.previewFinanceEntry(fields()); mutate(e);
    assert.throws(() => e.context.submitFinanceEntry(preview.draftId), /changed|week|recovery|regeneration/);
    assert.equal(e.records.size, 0); assert.equal(e.effects.length, 0);
  }
});
test('canonical failures retry the same draft and saved snapshot after configuration/source changes', () => {
  const e = environment(); const preview=e.context.previewFinanceEntry(fields()); e.failRender();
  assert.throws(() => e.context.submitFinanceEntry(preview.draftId), /Synthetic render failure/);
  const reserved=[...e.records.values()][0]; assert.equal(reserved.status,'ERROR'); assert.equal(reserved.receiptNumber,1);
  e.config.eventTitle='New display title'; e.files.clear();
  const result=e.context.submitFinanceEntry(preview.draftId); assert.equal(result.status,'DONE');
  assert.equal(e.records.size,1); assert.equal([...e.records.values()][0].receiptNumber,1);
  assert.deepEqual([...e.records.values()][0].source,reserved.source);
});
test('a receipt already linked as original, current or historical copy cannot create another claim', () => {
  for (const slot of ['original','copy','history']) {
    const e=environment(); e.context.submitFinanceEntry(e.context.previewFinanceEntry(fields()).draftId);
    const first=[...e.records.values()][0]; e.file('linked-copy');
    if(slot==='copy') first.receiptCopyId='linked-copy';
    if(slot==='history') first.receiptCopyHistory=['linked-copy'];
    e.records.set(first.id,first);
    assert.throws(() => e.context.previewFinanceEntry(fields({receiptFile:slot==='original'?'source-1':'linked-copy'})), /already linked/);
    assert.equal(e.records.size,1);
  }
});
test('foreign entry snapshots the configured rate and confirmation never substitutes a changed rate', () => {
  const e=environment(); Object.assign(e.config,{alternateCurrency:'MYR',exchangeRate:'0.3',currencyHistory:[{effectiveAt:'2026-12-01T00:00:00Z',alternateCurrency:'MYR',exchangeRate:'0.3'}]});
  const preview=e.context.previewFinanceEntry(fields({currency:'MYR',amount:'50'})); assert.equal(preview.preview.amountCents,1500);
  e.config.exchangeRate='0.4'; assert.throws(() => e.context.submitFinanceEntry(preview.draftId), /changed/); assert.equal(e.records.size,0);
});

test('large same-week histories are fingerprinted without making entry drafts exceed a Sheets cell', () => {
  const e=environment();
  for(let i=1;i<=30;i++) {
    const saved=core.normalize({id:'form-'+i,email:'claimant@example.com',submittedAt:'2026-12-03T00:00:00Z',localSubmittedDate:'2026-12-03',
      ...fields(),fileIds:['old-file-'+i]},e.config);
    Object.assign(saved,{receiptNumber:i,reference:'TEST-'+i,status:'DONE',receiptsReady:true,
      corrections:[{reason:'Large synthetic historical note'.repeat(200)}]});e.records.set(saved.id,saved);
  }
  const preview=e.context.previewFinanceEntry(fields());
  const draft=e.store.getMeta('FinanceDrafts',preview.draftId);
  assert.equal(draft.configState.length,64);assert.equal(draft.personState.length,64);assert.ok(JSON.stringify(draft).length<5000);
  const result=e.context.submitFinanceEntry(preview.draftId);assert.equal(result.receiptNumber,31);
});

test('draft controller/script identity is rechecked even when the event identity matches', () => {
  for(const key of ['controllerId','scriptId']) {
    const e=environment(),preview=e.context.previewFinanceEntry(fields());
    const draft=e.metadata.get('FinanceDrafts:'+preview.draftId);draft[key]='different-controller';
    assert.throws(()=>e.context.submitFinanceEntry(preview.draftId),/another event\/controller/);assert.equal(e.records.size,0);
  }
});

test('a confirmed draft survives lost canonical reservation acknowledgement without a second number', () => {
  const e=environment(),preview=e.context.previewFinanceEntry(fields());const save=e.store.saveRecord;let fail=true;
  e.store.saveRecord=function(record){save(record);if(fail){fail=false;throw new Error('Lost reservation acknowledgement');}};
  assert.throws(()=>e.context.submitFinanceEntry(preview.draftId),/Lost reservation acknowledgement/);
  const reserved=[...e.records.values()][0];assert.equal(reserved.status,'PENDING');assert.equal(e.effects.length,0);
  const result=e.context.submitFinanceEntry(preview.draftId);assert.equal(result.receiptNumber,1);assert.equal(result.status,'DONE');
  assert.equal(e.records.size,1);assert.deepEqual([...e.records.values()][0].source,reserved.source);
});

test('a Form submission between finance preview and confirmation shares the locked event sequence', () => {
  const e=environment(),preview=e.context.previewFinanceEntry(fields());
  e.context.claimLock_(()=>processor.process({id:'form-between',email:'form-person@example.com',submittedAt:'2026-12-03T03:01:00Z',
    localSubmittedDate:'2026-12-03',...fields(),email:'form-person@example.com',fileIds:['form-upload']},e.config,e.store,e.context.claimFilePorts_()));
  const manual=e.context.submitFinanceEntry(preview.draftId);
  assert.equal(manual.receiptNumber,2);assert.deepEqual([...e.records.values()].map(r=>r.receiptNumber),[1,2]);
});

test('manual provenance survives reviewed correction and permanent cancellation', () => {
  const e=environment(),preview=e.context.previewFinanceEntry(fields());e.context.submitFinanceEntry(preview.draftId);
  const original=clone([...e.records.values()][0].source),id=[...e.records.keys()][0];
  e.context.claimLock_(()=>{
    const plan=recovery.preview(e.store.records(),'1',{description:'Reviewed manual receipt'},e.config);
    const job=recovery.createCorrection(plan,'Clarified item',e.config,e.store,'correction-1','2026-12-03T04:00:00Z');
    recovery.resume(job,e.config,e.store,e.context.claimFilePorts_());
    processor.cancel(id,'Replacement needed','',e.config,e.store,e.context.claimFilePorts_());
  });
  const updated=e.records.get(id);assert.equal(updated.status,'CANCELLED');assert.equal(updated.receiptNumber,1);
  assert.equal(updated.payload.description,'Reviewed manual receipt');assert.deepEqual(updated.source,original);
  assert.equal(updated.corrections[0].reason,'Clarified item');assert.equal(updated.cancellation.by,'');
});


test('finance and Form allocations share the category counter and finance results show it', () => {
  const e=environment();e.config.categories=[{name:'Games',prefix:'G'},{name:'Hospitality',prefix:'H'}];
  const existing=core.normalize({id:'form1',email:'other@example.com',fullName:'Other Synthetic',paymentDetails:'TEST',paymentType:'PayNow',purchaseDate:'2026-11-01',description:'Synthetic',amount:'1.00',fileIds:['other-file'],category:'Games',receiptType:'E-receipt',congregation:'Youth',submittedAt:'2026-12-03T02:00:00Z',localSubmittedDate:'2026-12-03'},e.config);
  Object.assign(existing,{receiptNumber:1,reference:'TEST-000001',receiptLabel:'G1',status:'DONE',receiptsReady:true});e.records.set(existing.id,existing);
  const preview=e.context.previewFinanceEntry(fields({category:'Games'}));assert.equal(e.records.size,1);
  const result=e.context.submitFinanceEntry(preview.draftId);assert.equal(result.receiptNumber,'G2');
  assert.equal(e.context.submitFinanceEntry(preview.draftId).receiptNumber,'G2');assert.equal(e.records.size,2);
});
