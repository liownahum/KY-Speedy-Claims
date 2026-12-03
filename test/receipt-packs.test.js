'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const clone = value => JSON.parse(JSON.stringify(value));

function environment() {
  let serial = 0, locked = false;
  const meta = new Map(), files = new Map(), folders = new Map();
  const env = { denyBinding: false, checks: 0, failHistory: false, loseOutputAck: false };
  const config = { eventId: 'event', eventCode: 'SYNTH', eventTitle: 'Synthetic event', timezone: 'Asia/Singapore', registerId: 'register', rootFolderId: 'root' };
  const records = [{ id: 'r2', receiptNumber: 2, reference: 'SYNTH-000002', personKey: 'sample@example.com', week: '2026-11-30', status: 'DONE', receiptsReady: true,
    payload: { fullName: 'Synthetic person', email: 'sample@example.com', paymentDetails: 'PRIVATE-PAYMENT-MUST-NOT-PRINT', receiptType: 'E-receipt', receiptFileId: 'source' } }];
  const blob = (data, type = 'application/octet-stream') => {
    const bytes = typeof data === 'string' ? Buffer.from(data) : Buffer.from(data);
    return { name: '', type, getBytes: () => [...bytes], getDataAsString: () => bytes.toString('utf8'), setName(name) { this.name = name; return this; } };
  };
  function file(id, name, data, type) {
    const obj = { id, name, data: Buffer.from(data), type, description: '', trashed: false, updated: new Date('2026-12-03T00:00:00Z'),
      getId: () => id, getName() { return this.name; }, getMimeType() { return this.type; }, getSize() { return this.data.length; }, getLastUpdated() { return this.updated; },
      getBlob() { return blob(this.data, this.type); }, isTrashed() { return this.trashed; }, getDescription() { return this.description; },
      setDescription(value) { this.description = value; return this; }, getUrl: () => 'https://drive.google.com/file/d/' + id + '/view' };
    files.set(id, obj); return obj;
  }
  const iterator = values => { let i = 0; return { hasNext: () => i < values.length, next: () => values[i++] }; };
  function folder(id, name, parent) {
    const value = { id, name, parent, description: '', getId: () => id, getDescription() { return this.description; }, setDescription(v) { this.description = v; return this; },
      getFoldersByName: name => iterator([...folders.values()].filter(f => f.parent === id && f.name === name)),
      createFolder: name => folder('folder-' + (++serial), name, id),
      getFilesByName: name => iterator([...files.values()].filter(f => f.parent === id && f.name === name)),
      createFile(b) { const created = file('output-' + (++serial), b.name, b.getBytes(), b.type); created.parent = id;
        if (env.loseOutputAck && b.type === 'application/pdf') { env.loseOutputAck = false; throw new Error('Lost createFile acknowledgement'); } return created; } };
    folders.set(id, value); return value;
  }
  folder('root', 'root'); file('source', 'receipt.pdf', '%PDF-1.7\nsource\n%%EOF', 'application/pdf');
  const store = { records: () => clone(records), getMeta: (name, key) => clone(meta.get(name + ':' + key) || null), saveMeta(name, key, value) {
    assert.equal(locked, true, 'metadata writes need installation lock');
    assert.ok(JSON.stringify(value).length < 45000, 'metadata cells must be bounded');
    if (env.failHistory && name === 'ReceiptPackJobs' && key === 'index') { env.failHistory = false; throw new Error('Lost history acknowledgement'); }
    meta.set(name + ':' + key, clone(value));
  } };
  const core = {
    eligibility: (r, h) => r.status === 'CANCELLED' ? { mode: 'excluded', eligible: false, reason: 'Cancelled' } : { mode: h.physicalOriginalReceived === 'Yes' ? 'physical' : 'receipt', eligible: true, backup: false },
    updateHandling: (r, old, changes, reason, at) => { if (!reason) throw new Error('Reason required'); return { ...old, ...changes, audit: [{ reason, at }] }; },
    plan: (rs, hs, selected) => ({ week: selected.week, entries: rs.filter(r => r.week === selected.week && r.status !== 'CANCELLED').map(r => ({ id: r.id, reference: r.reference, receiptNumber: r.receiptNumber, fullName: r.payload.fullName,
      mode: hs[r.id]?.physicalOriginalReceived === 'Yes' ? 'physical' : 'receipt', receiptFileId: r.receiptCopyId || r.payload.receiptFileId, widthMm: 80, rotation: 0 })), exclusions: [], warnings: [] }),
    validateMappings: (job, rendered) => { if (!rendered.mappings.length || rendered.mappings[0].id !== job.entries[0].id) throw new Error('Page coverage is incomplete'); return true; }
  };
  const context = vm.createContext({ Date, Number, Set, console: { log() {} }, ClaimCore: require('../src/ClaimCore'), ReceiptPrintCore: core,
    claimSetupBook_: () => ({ getId: () => 'controller' }), claimSetupSheet_: () => { env.checks++; if (env.denyBinding) throw new Error('Copied controller'); },
    claimConfig_: () => clone(config), claimStore_: () => store, SpreadsheetApp: { openById: () => ({}) }, ScriptApp: { getScriptId: () => 'script' },
    claimLock_: callback => { assert.equal(locked, false); locked = true; try { return callback(); } finally { locked = false; } },
    claimExportWeek_: value => value || '2026-11-30',
    Utilities: { getUuid: () => 'job-' + (++serial), DigestAlgorithm: { SHA_256: 'sha256' }, computeDigest: (_, value) => [...crypto.createHash('sha256').update(typeof value === 'string' ? value : Buffer.from(value)).digest()],
      base64Encode: bytes => Buffer.from(bytes).toString('base64'), base64Decode: data => [...Buffer.from(data, 'base64')], newBlob: blob },
    DriveApp: { getFileById: id => { if (!files.has(id)) throw new Error('Missing file'); return files.get(id); }, getFolderById: id => folders.get(id) }
  });
  vm.runInContext(fs.readFileSync('src/ReceiptPacks.gs', 'utf8'), context);
  return Object.assign(env, { context, config, records, meta, files, store, core });
}
function preview(env) { return env.context.previewReceiptPack({ week: '2026-11-30' }); }
function output(env, job) {
  const pdf = Buffer.from('%PDF-1.7\nsynthetic reviewed output\n%%EOF');
  return { data: pdf.toString('base64'), rendered: { bytes: pdf.length, pdfSha256: crypto.createHash('sha256').update(pdf).digest('hex'), pageCount: 1,
    pages: [{ widthMm: 210, heightMm: 297 }], mappings: [{ id: job.entries[0].id }], sources: [{ id: job.entries[0].id, pageCount: 1, fileId: 'source' }], warnings: [] } };
}
test('all receipt APIs reject copied controller before data writes', () => {
  const e = environment(); e.denyBinding = true;
  for (const call of [() => e.context.getReceiptPackContext(), () => preview(e), () => e.context.updateReceiptHandling(['r2'], {}, 'reason'), () => e.context.getReceiptPackSource('x', 'r2', 0), () => e.context.putReceiptPackChunk('x', 0, 'AAAA'), () => e.context.finalizeReceiptPack('x', {}, true), () => e.context.getReceiptPackPreview('x')]) assert.throws(call, /Copied controller/);
  assert.equal(e.meta.size, 0);
});
test('preview keeps source untouched, transfers bounded source bytes and exposes no payment text', () => {
  const e = environment(), job = preview(e), source = e.files.get('source');
  assert.equal(source.name, 'receipt.pdf'); assert.equal(e.files.size, 1);
  const transfer = e.context.getReceiptPackSource(job.id, 'r2', 0);
  assert.equal(Buffer.from(transfer.data, 'base64').toString(), source.data.toString()); assert.equal(transfer.done, true);
  assert.ok(!JSON.stringify(job).includes('PRIVATE-PAYMENT')); assert.ok(!JSON.stringify(e.context.getReceiptPackContext()).includes('PRIVATE-PAYMENT'));
  assert.throws(() => e.context.getReceiptPackSource(job.id, 'r2', 1), /offset/);
});
test('physical original slot does not read backup bytes and cannot fetch them through source API', () => {
  const e = environment(); e.context.updateReceiptHandling(['r2'], { physicalOriginalReceived: 'Yes' }, 'Original received');
  e.files.delete('source');
  const job = preview(e); assert.equal(job.entries[0].mode, 'physical');
  assert.throws(() => e.context.getReceiptPackSource(job.id, 'r2', 0), /does not include receipt bytes/);
});
test('concurrent cancellation, financial correction, handling change and recovery block stale publication', () => {
  for (const mutation of [e => e.records[0].status = 'CANCELLED', e => e.records[0].payload.description = 'corrected', e => e.context.updateReceiptHandling(['r2'], { exclude: true }, 'Exclude'), e => e.meta.set('RecoveryPeople:sample@example.com', { pending: 'rebuild' })]) {
    const e = environment(), job = preview(e); mutation(e);
    assert.throws(() => e.context.putReceiptPackChunk(job.id, 0, 'AAAA'), /changed|recovery|eligibility/i);
    assert.equal(e.files.size, 1);
  }
});
test('source replacement, corruption and settings changes visibly reject the saved preview', () => {
  const e = environment(), job = preview(e);
  e.files.get('source').data = Buffer.from('changed');
  assert.throws(() => e.context.getReceiptPackSource(job.id, 'r2', 0), /changed/);
  const f = environment(), another = preview(f); f.config.eventTitle = 'changed';
  assert.throws(() => f.context.getReceiptPackPreview(another.id), /settings changed/);
});
test('reviewed output and digital index are retained; retry reuses both and history says included', () => {
  const e = environment(), job = preview(e), result = output(e, job);
  assert.throws(() => e.context.finalizeReceiptPack(job.id, result.rendered, false), /Review every/);
  e.context.putReceiptPackChunk(job.id, 0, result.data);
  assert.throws(() => e.context.putReceiptPackChunk(job.id, 0, 'AAAA'), /differs/);
  const saved = e.context.finalizeReceiptPack(job.id, result.rendered, true), count = e.files.size;
  assert.equal(saved.status, 'SAVED'); assert.ok(saved.pdfUrl); assert.ok(saved.indexUrl);
  const again = e.context.finalizeReceiptPack(job.id, result.rendered, true);
  assert.equal(again.pdfUrl, saved.pdfUrl); assert.equal(e.files.size, count);
  const context = e.context.getReceiptPackContext(); assert.equal(context.claims[0].priorPacks.length, 1);
  const manifest = [...e.files.values()].find(f => f.type === 'application/json').data.toString();
  assert.ok(manifest.includes('includedNotPrinted')); assert.ok(!manifest.includes('PRIVATE-PAYMENT'));
});
test('lost output-create acknowledgement resumes same output without a duplicate', () => {
  const e = environment(), job = preview(e), result = output(e, job);
  e.context.putReceiptPackChunk(job.id, 0, result.data); e.loseOutputAck = true;
  assert.throws(() => e.context.finalizeReceiptPack(job.id, result.rendered, true), /Lost createFile/);
  e.context.finalizeReceiptPack(job.id, result.rendered, true);
  assert.equal([...e.files.values()].filter(f => f.type === 'application/pdf' && f.id !== 'source').length, 1);
});
test('lost history write repairs history on saved-job retry without rewriting outputs', () => {
  const e = environment(), job = preview(e), result = output(e, job);
  e.context.putReceiptPackChunk(job.id, 0, result.data); e.failHistory = true;
  assert.throws(() => e.context.finalizeReceiptPack(job.id, result.rendered, true), /Lost history/);
  const count = e.files.size;
  assert.equal(e.context.finalizeReceiptPack(job.id, result.rendered, true).status, 'SAVED');
  assert.equal(e.files.size, count); assert.equal(e.context.getReceiptPackContext().history.length, 1);
});
test('bad output checksum and incomplete page mappings cannot publish a PDF', () => {
  const e = environment(), job = preview(e), result = output(e, job); e.context.putReceiptPackChunk(job.id, 0, result.data);
  assert.throws(() => e.context.finalizeReceiptPack(job.id, { ...result.rendered, mappings: [] }, true), /coverage/);
  assert.throws(() => e.context.finalizeReceiptPack(job.id, { ...result.rendered, pdfSha256: 'wrong' }, true), /checksum/);
  assert.equal([...e.files.values()].filter(f => f.parent && f.type === 'application/pdf').length, 0);
});
test('large receipt journals shard below cell limit and reload exactly', () => {
  const e = environment(), text = 'synthetic'.repeat(20000);
  e.context.claimLock_(() => e.context.claimPackWrite_(e.store, 'large', { text }));
  assert.equal(e.context.claimPackRead_(e.store, 'large').text, text);
});
test('actual policy core and server publish a complete manifest and reject shrunken receipts', () => {
  const e = environment(); e.context.ReceiptPrintCore = require('../src/ReceiptPrintCore');
  const job = preview(e), result = output(e, job);
  const mapping = { id: 'r2', sourceFileId: 'source', sourcePage: 1, sourcePageCount: 1, fragment: 1, fragmentCount: 1, outputPage: 1,
    bounds: { xMm: 0, yMm: 0, widthMm: 210, heightMm: 297 }, scale: 1, rotation: 0, intrinsicRotation: 0, cropBox: { x: 0, y: 0, width: 210 * 72 / 25.4, height: 297 * 72 / 25.4 }, userUnit: 1 };
  result.rendered.mappings = [mapping];
  e.context.putReceiptPackChunk(job.id, 0, result.data);
  assert.throws(() => e.context.finalizeReceiptPack(job.id, { ...result.rendered, mappings: [{ ...mapping, scale: 0.9 }] }, true), /scale|100%|size/i);
  assert.equal(e.context.finalizeReceiptPack(job.id, result.rendered, true).status, 'SAVED');
});
test('actual policy handles all claimants and prints physical spaces without backup sources', () => {
  const e = environment(); e.context.ReceiptPrintCore = require('../src/ReceiptPrintCore'); e.records[0].payload.receiptType = 'Hardcopy';
  e.context.updateReceiptHandling(['r2'], { physicalOriginalReceived: 'Yes' }, 'Received the paper original');
  const job = e.context.previewReceiptPack({ week: '2026-11-30', personKeys: [] });
  assert.equal(job.entries.length, 1); assert.equal(job.entries[0].receiptFileId, null);
  const result = output(e, job); result.rendered.sources = [];
  result.rendered.mappings = [{ id: 'r2', sourcePage: 0, sourcePageCount: 0, fragment: 1, fragmentCount: 1, outputPage: 1, scale: 1, rotation: 0,
    bounds: { xMm: 10, yMm: 10, widthMm: 80, heightMm: 120 } }];
  e.context.putReceiptPackChunk(job.id, 0, result.data);
  assert.equal(e.context.finalizeReceiptPack(job.id, result.rendered, true).status, 'SAVED');
});
