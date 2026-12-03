/** Restricted finance receipt packs. Never call an external receipt processor. */
var KY_RECEIPT_PACK_LIMITS_ = { files: 20, pages: 40, fileBytes: 10485760, totalBytes: 20971520, outputBytes: 26214400, outputPages: 80, chunkChars: 300000 };

function claimPackSession_() {
  var book = claimSetupBook_();
  claimSetupSheet_(book);
  var config = claimConfig_(true);
  return { book: book, config: config, store: claimStore_(SpreadsheetApp.openById(config.registerId)) };
}
function claimPackHash_(value) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value);
  return bytes.map(function (v) { return ('0' + ((v + 256) % 256).toString(16)).slice(-2); }).join('');
}
function claimPackRead_(store, key) {
  var saved = store.getMeta('ReceiptPackJobs', key);
  if (!saved || !saved.chunked) return saved;
  var text = '';
  for (var i = 0; i < saved.parts; i += 1) {
    var part = store.getMeta('ReceiptPackParts', key + ':' + saved.version + ':' + i);
    if (!part || typeof part.text !== 'string') throw new Error('Receipt pack journal is incomplete. Ask the maintainer to review it.');
    text += part.text;
  }
  return JSON.parse(text);
}
function claimPackWrite_(store, key, value) {
  var text = JSON.stringify(value);
  if (text.length <= 30000) { store.saveMeta('ReceiptPackJobs', key, value); return; }
  var version = Utilities.getUuid(), parts = Math.ceil(text.length / 20000);
  for (var i = 0; i < parts; i += 1) store.saveMeta('ReceiptPackParts', key + ':' + version + ':' + i, { text: text.slice(i * 20000, (i + 1) * 20000) });
  store.saveMeta('ReceiptPackJobs', key, { chunked: true, version: version, parts: parts });
}
function claimPackJob_(session, id) {
  if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) throw new Error('Choose a saved receipt-pack preview.');
  var job = claimPackRead_(session.store, id);
  if (!job || job.eventId !== session.config.eventId || job.scriptId !== ScriptApp.getScriptId() || job.bookId !== session.book.getId()) throw new Error('This receipt pack belongs to a different event or controller.');
  return job;
}
function claimPackHistory_(store) { return claimPackRead_(store, 'index') || { ids: [] }; }
function claimPackIndex_(store, job) {
  var history = claimPackHistory_(store);
  if (history.ids.indexOf(job.id) < 0) { history.ids.push(job.id); claimPackWrite_(store, 'index', history); }
}
function claimPackHandling_(store, records) {
  var result = {};
  records.forEach(function (record) { result[record.id] = store.getMeta('ReceiptHandling', record.id) || {}; });
  return result;
}
function claimPackRecovery_(store, record) {
  var person = store.getMeta('RecoveryPeople', record.personKey), week = store.getMeta('Weeks', ClaimCore.weekKey(record));
  return Boolean(record.correctionPending || record.regenerationPending || (person && person.pending) || (week && week.recoveryPending));
}
function getReceiptPackContext(selectedWeek) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), records = s.store.records();
    var weeks = Array.from(new Set(records.map(function (r) { return r.week; }))).sort().reverse();
    var week = selectedWeek || weeks[0] || claimExportWeek_(null, s.config);
    if (claimExportWeek_(week, s.config) !== week) throw new Error('Choose a recorded Monday date.');
    var history = claimPackHistory_(s.store).ids.map(function (id) { return claimPackRead_(s.store, id); }).filter(function (j) { return j && j.status === 'SAVED'; });
    return { eventId: s.config.eventId, eventCode: s.config.eventCode, eventTitle: s.config.eventTitle, week: week, weeks: weeks, limits: KY_RECEIPT_PACK_LIMITS_,
      claims: records.filter(function (r) { return r.week === week; }).sort(function (a, b) { return a.receiptNumber - b.receiptNumber; }).map(function (r) {
        var handling = s.store.getMeta('ReceiptHandling', r.id) || {}, eligibility = ReceiptPrintCore.eligibility(r, handling);
        if (claimPackRecovery_(s.store, r)) eligibility = { mode: 'review', eligible: false, reason: 'Finish pending recovery before preparing this receipt.', backup: false };
        return { id: r.id, status: r.status, reference: r.reference, receiptNumber: r.receiptNumber, receiptLabel: r.receiptLabel, fullName: r.payload.fullName, personKey: r.personKey, receiptFileId: r.receiptCopyId || r.payload.receiptFileId, receiptUrl: r.receiptUrl || '', receiptType: handling.receiptType || r.payload.receiptType || '', handling: handling, eligibility: eligibility,
          priorPacks: history.filter(function (j) { return j.entries.some(function (e) { return e.id === r.id; }); }).map(function (j) { return { id: j.id, pdfUrl: j.pdfUrl }; }) };
      }), history: history.map(function (j) { return { id: j.id, week: j.week, createdAt: j.createdAt, pdfUrl: j.pdfUrl, indexUrl: j.indexUrl }; }) };
  });
}
function updateReceiptHandling(ids, changes, reason) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), records = s.store.records();
    if (!Array.isArray(ids) || !ids.length || ids.length > 20 || new Set(ids).size !== ids.length) throw new Error('Select one to twenty different receipt records.');
    var updates = ids.map(function (id) {
      var record = records.find(function (r) { return r.id === id; });
      if (!record) throw new Error('Receipt does not belong to this event.');
      if (claimPackRecovery_(s.store, record)) throw new Error(record.reference + ': finish pending recovery first.');
      var handling = ReceiptPrintCore.updateHandling(record, s.store.getMeta('ReceiptHandling', id) || {}, changes, reason, new Date().toISOString());
      if (JSON.stringify(handling).length > 40000) throw new Error(record.reference + ': receipt handling history needs maintainer review before another update.');
      return { id: id, handling: handling };
    });
    updates.forEach(function (u) { s.store.saveMeta('ReceiptHandling', u.id, u.handling); });
    return updates;
  });
}
function claimPackSource_(entry) {
  try {
    var file = DriveApp.getFileById(entry.receiptFileId);
    if (!file || file.isTrashed()) throw new Error('Receipt is unavailable or in the trash.');
    var mime = file.getMimeType(), size = file.getSize();
    if (['application/pdf', 'image/png', 'image/jpeg'].indexOf(mime) < 0) throw new Error('Use an unencrypted, flattened PDF, PNG or JPEG receipt.');
    if (size < 1 || size > KY_RECEIPT_PACK_LIMITS_.fileBytes) throw new Error('Receipt is empty or exceeds 10 MiB.');
    var bytes = file.getBlob().getBytes();
    if (bytes.length < 1 || bytes.length > KY_RECEIPT_PACK_LIMITS_.fileBytes) throw new Error('Receipt is empty or exceeds 10 MiB.');
    return { file: file, bytes: bytes, mime: mime, size: bytes.length, sha256: claimPackHash_(bytes), modifiedAt: file.getLastUpdated().toISOString() };
  } catch (error) { throw new Error(entry.reference + ': ' + String(error.message || error)); }
}
function claimPackRecordStamp_(store, record) {
  return claimPackHash_(JSON.stringify({ record: record, handling: store.getMeta('ReceiptHandling', record.id) || {} }));
}
function claimPackRevalidate_(s, job, sourceBytes) {
  if (job.configStamp !== claimPackHash_(JSON.stringify(s.config))) throw new Error('Event settings changed. Prepare and review a new receipt pack.');
  var records = s.store.records();
  job.entries.forEach(function (e) {
    var record = records.find(function (r) { return r.id === e.id; });
    if (!record || claimPackRecovery_(s.store, record) || claimPackRecordStamp_(s.store, record) !== e.recordStamp) throw new Error(e.reference + ': claim or receipt handling changed. Prepare a new preview.');
    var eligibility = ReceiptPrintCore.eligibility(record, s.store.getMeta('ReceiptHandling', record.id) || {});
    if (!eligibility.eligible || eligibility.mode !== e.mode) throw new Error(e.reference + ': receipt eligibility changed. Prepare a new preview.');
    if (sourceBytes && e.mode === 'receipt') {
      var current = claimPackSource_(e);
      if (current.sha256 !== e.sha256 || current.mime !== e.mime || current.modifiedAt !== e.modifiedAt) throw new Error(e.reference + ': source file changed. Prepare and review a new preview.');
    }
  });
}
function claimPackPublic_(job) {
  return { id: job.id, status: job.status, eventId: job.eventId, eventCode: job.eventCode, eventTitle: job.eventTitle, week: job.week, createdAt: job.createdAt, entries: job.entries, exclusions: job.exclusions, warnings: job.warnings, limits: KY_RECEIPT_PACK_LIMITS_, pdfUrl: job.pdfUrl || '', indexUrl: job.indexUrl || '' };
}
function getReceiptPackPreview(jobId) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), job = claimPackJob_(s, jobId);
    if (job.status === 'SAVED') claimPackIndex_(s.store, job);
    else claimPackRevalidate_(s, job, true);
    return claimPackPublic_(job);
  });
}
function previewReceiptPack(selection) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), records = s.store.records(), handling = claimPackHandling_(s.store, records);
    if (!selection || !selection.week) throw new Error('Choose one recorded week.');
    var plan = ReceiptPrintCore.plan(records, handling, selection, s.config), total = 0;
    var entries = plan.entries.map(function (entry) {
      var r = records.find(function (record) { return record.id === entry.id; });
      if (claimPackRecovery_(s.store, r)) throw new Error(r.reference + ': finish pending recovery first.');
      var result = Object.assign({}, entry, { recordStamp: claimPackRecordStamp_(s.store, r) });
      if (result.mode === 'receipt') {
        var source = claimPackSource_(result);
        total += source.size;
        if (total > KY_RECEIPT_PACK_LIMITS_.totalBytes) throw new Error('Selected receipt files exceed 20 MiB. Split the pack.');
        result.mime = source.mime; result.bytes = source.size; result.sha256 = source.sha256; result.modifiedAt = source.modifiedAt;
      }
      return result;
    });
    if (!entries.length || entries.length > 20) throw new Error('Select one to twenty eligible receipts or physical attachment spaces.');
    var job = { id: Utilities.getUuid(), status: 'PREVIEW', eventId: s.config.eventId, eventCode: s.config.eventCode, eventTitle: s.config.eventTitle,
      scriptId: ScriptApp.getScriptId(), bookId: s.book.getId(), week: plan.week, createdAt: new Date().toISOString(), entries: entries,
      exclusions: plan.exclusions, warnings: plan.warnings || [], configStamp: claimPackHash_(JSON.stringify(s.config)), chunks: [] };
    claimPackWrite_(s.store, job.id, job);
    return claimPackPublic_(job);
  });
}
function getReceiptPackSource(jobId, entryId, offset) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), job = claimPackJob_(s, jobId);
    claimPackRevalidate_(s, job, false);
    var entry = job.entries.find(function (e) { return e.id === entryId; });
    if (!entry || entry.mode !== 'receipt') throw new Error('This pack does not include receipt bytes for that record.');
    if (!Number.isSafeInteger(offset) || offset < 0 || offset % KY_RECEIPT_PACK_LIMITS_.chunkChars !== 0) throw new Error('Invalid receipt transfer offset.');
    var source = claimPackSource_(entry);
    if (source.sha256 !== entry.sha256 || source.mime !== entry.mime || source.modifiedAt !== entry.modifiedAt) throw new Error(entry.reference + ': receipt changed since preview.');
    var encoded = Utilities.base64Encode(source.bytes);
    if (offset >= encoded.length) throw new Error('Receipt transfer offset is outside this source.');
    var end = Math.min(offset + KY_RECEIPT_PACK_LIMITS_.chunkChars, encoded.length);
    return { data: encoded.slice(offset, end), offset: offset, next: end, total: encoded.length, done: end === encoded.length, mime: source.mime, sha256: source.sha256 };
  });
}
function claimPackFolder_(s, kind) {
  var root = DriveApp.getFolderById(s.config.rootFolderId), name = kind === 'chunks' ? 'Receipt pack transfer files' : 'Receipt packs';
  var marker = 'KYCLAIMS:' + s.config.eventId + ':receipt-packs:' + kind, found = [], it = root.getFoldersByName(name);
  while (it.hasNext()) { var f = it.next(); if (f.getDescription() === marker) found.push(f); }
  if (found.length > 1) throw new Error('Duplicate receipt-pack folders require maintainer review.');
  return found.length ? found[0] : root.createFolder(name).setDescription(marker);
}
function claimPackOutputFile_(folder, name, blob, marker) {
  var found = [], files = folder.getFilesByName(name);
  while (files.hasNext()) { var file = files.next(); if (!file.isTrashed()) found.push(file); }
  if (found.length > 1) throw new Error('Duplicate pack output files require review.');
  if (found.length) {
    // Unique immutable operation filename recovers a createFile acknowledgement loss.
    var saved = found[0];
    if (claimPackHash_(saved.getBlob().getBytes()) !== claimPackHash_(blob.getBytes())) throw new Error('Existing pack output content does not match this operation.');
    if (saved.getDescription() && saved.getDescription() !== marker) throw new Error('Pack output name is occupied by another file.');
    saved.setDescription(marker); return saved;
  }
  return folder.createFile(blob.setName(name)).setDescription(marker);
}
function putReceiptPackChunk(jobId, index, data) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), job = claimPackJob_(s, jobId);
    if (job.status === 'SAVED') return { next: index + 1, status: 'SAVED', pdfUrl: job.pdfUrl, indexUrl: job.indexUrl };
    claimPackRevalidate_(s, job, false);
    if (!Number.isSafeInteger(index) || index < 0 || index > job.chunks.length || typeof data !== 'string' || !data.length || data.length > KY_RECEIPT_PACK_LIMITS_.chunkChars || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new Error('Invalid receipt-pack transfer chunk.');
    var hash = claimPackHash_(data);
    if (index < job.chunks.length) {
      if (job.chunks[index].hash !== hash) throw new Error('This transfer chunk differs from the saved operation. Prepare a new preview.');
      return { next: index + 1 };
    }
    var chars = job.chunks.reduce(function (sum, c) { return sum + c.chars; }, 0) + data.length;
    if (chars > Math.ceil(KY_RECEIPT_PACK_LIMITS_.outputBytes / 3) * 4) throw new Error('Receipt pack exceeds 25 MiB. Split the pack.');
    var file = claimPackOutputFile_(claimPackFolder_(s, 'chunks'), job.id + '-part-' + index + '.txt', Utilities.newBlob(data, 'text/plain'), 'KY_RECEIPT_PACK_CHUNK:' + job.id + ':' + index);
    job.chunks.push({ index: index, fileId: file.getId(), chars: data.length, hash: hash }); job.status = 'UPLOADING';
    claimPackWrite_(s.store, job.id, job);
    return { next: index + 1 };
  });
}
function finalizeReceiptPack(jobId, rendered, reviewed) {
  claimPackSession_();
  return claimLock_(function () {
    var s = claimPackSession_(), job = claimPackJob_(s, jobId);
    if (job.status === 'SAVED') { claimPackIndex_(s.store, job); return claimPackPublic_(job); }
    if (reviewed !== true) throw new Error('Review every preview page and confirm readability and safe label placement first.');
    if (!rendered || typeof rendered !== 'object' || JSON.stringify(rendered).length > 150000 || !Array.isArray(rendered.mappings) || rendered.mappings.length > 160) throw new Error('Receipt-pack page manifest is invalid or too large.');
    claimPackRevalidate_(s, job, true);
    ReceiptPrintCore.validateMappings(job, rendered);
    if (!job.chunks.length) throw new Error('Upload the complete reviewed receipt pack first.');
    var encoded = job.chunks.map(function (c) {
      var text = DriveApp.getFileById(c.fileId).getBlob().getDataAsString('UTF-8');
      if (text.length !== c.chars || claimPackHash_(text) !== c.hash) throw new Error('Receipt-pack transfer is incomplete or changed. Retry the saved transfer.');
      return text;
    }).join('');
    var bytes = Utilities.base64Decode(encoded);
    if (!bytes.length || bytes.length > KY_RECEIPT_PACK_LIMITS_.outputBytes || bytes.length !== rendered.bytes || claimPackHash_(bytes) !== rendered.pdfSha256) throw new Error('Receipt-pack output checksum or size does not match the reviewed preview.');
    var header = String.fromCharCode.apply(null, bytes.slice(0, 5));
    var tail = String.fromCharCode.apply(null, bytes.slice(-1024));
    if (header !== '%PDF-' || tail.indexOf('%%EOF') < 0) throw new Error('The reviewed output is not a complete PDF.');
    var renderedHash = claimPackHash_(JSON.stringify(rendered));
    if (job.renderedHash && job.renderedHash !== renderedHash) throw new Error('The finalised preview changed. Prepare a separate pack.');
    job.renderedHash = renderedHash; job.status = 'FINALIZING';
    claimPackWrite_(s.store, job.id, job);
    var folder = claimPackFolder_(s, 'outputs'), base = 'Receipts - ' + job.eventCode + ' - ' + job.week + ' - ' + job.id;
    var pdf = claimPackOutputFile_(folder, base + '.pdf', Utilities.newBlob(bytes, 'application/pdf'), 'KY_RECEIPT_PACK:' + job.id);
    var manifest = { schemaVersion: 1, id: job.id, eventCode: job.eventCode, eventTitle: job.eventTitle, week: job.week, createdAt: job.createdAt,
      entries: job.entries, exclusions: job.exclusions, warnings: job.warnings.concat(rendered.warnings || []), rendered: rendered, outputId: pdf.getId(), outputUrl: pdf.getUrl(), includedNotPrinted: true };
    var indexFile = claimPackOutputFile_(folder, base + '.json', Utilities.newBlob(JSON.stringify(manifest, null, 2), 'application/json'), 'KY_RECEIPT_PACK_INDEX:' + job.id);
    claimPackRevalidate_(s, job, true);
    job.pdfUrl = pdf.getUrl(); job.indexUrl = indexFile.getUrl(); job.outputId = pdf.getId(); job.indexId = indexFile.getId(); job.status = 'SAVED';
    claimPackWrite_(s.store, job.id, job);
    claimPackIndex_(s.store, job);
    return claimPackPublic_(job);
  });
}
