/** Pure receipt-pack policy and structural manifest validation. No file or account access. */
var ReceiptPrintCore = (function () {
  'use strict';
  var limits = { maxEntries: 20, maxSourcePages: 40, maxOutputPages: 80 };
  var fields = ['receiptType', 'physicalOriginalReceived', 'includeBackup', 'exclude', 'widthMm', 'rotation', 'label'];
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function object(value) { return value && typeof value === 'object' && !Array.isArray(value); }
  function text(value, name, max) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(name + ' is required (1–' + max + ' characters).');
    return value.trim();
  }
  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
  function integer(value, min, max) { return Number.isSafeInteger(value) && value >= min && value <= max; }
  function origin(record, handling) { return handling.receiptType === undefined ? (record.payload || {}).receiptType : handling.receiptType; }
  function eligibility(record, handling) {
    handling = handling || {};
    function result(mode, eligible, reason, backup) { return { mode: mode, eligible: eligible, reason: reason, backup: Boolean(backup) }; }
    if (!record || record.status === 'CANCELLED') return result('excluded', false, 'Cancelled claim');
    if (record.status !== 'DONE' || !record.receiptsReady) return result('review', false, 'Claim processing is incomplete');
    if (record.correctionPending || record.regenerationPending || record.recoveryPending || (record.cancellation && record.cancellation.pending)) return result('review', false, 'Claim recovery is pending');
    if (handling.exclude) return result('excluded', false, 'Excluded by finance');
    var type = origin(record, handling);
    if (type === 'E-receipt') return result('receipt', true, 'Electronic receipt');
    if (type !== 'Hardcopy') return result('review', false, 'Receipt origin needs classification');
    if (handling.physicalOriginalReceived === 'Yes') return result('physical', true, 'Attach physical original; backup image excluded');
    if (handling.includeBackup === true && typeof handling.backupReason === 'string' && handling.backupReason.trim()) return result('receipt', true, 'Backup copy — ' + handling.backupReason.trim(), true);
    return result('review', false, 'Physical original missing or unknown; review and explicitly request a labelled backup');
  }
  function validateLabel(label) {
    if (label === null) return;
    if (!object(label) || Object.keys(label).some(function (key) { return ['xMm', 'yMm', 'widthMm', 'heightMm', 'reviewed'].indexOf(key) < 0; }) || label.reviewed !== true) throw new Error('Confirm a reviewed blank margin for the receipt label.');
    if (![label.xMm, label.yMm, label.widthMm, label.heightMm].every(finite) || label.xMm < 0 || label.yMm < 0 || label.widthMm <= 0 || label.heightMm <= 0 || !((label.xMm + label.widthMm <= 210 && label.yMm + label.heightMm <= 297) || (label.xMm + label.widthMm <= 297 && label.yMm + label.heightMm <= 210))) throw new Error('Receipt label must fit inside the A4 page.');
  }
  function validateHandling(value) {
    if (value.receiptType !== undefined && ['Hardcopy', 'E-receipt'].indexOf(value.receiptType) < 0) throw new Error('Choose Hardcopy or E-receipt.');
    if (value.physicalOriginalReceived !== undefined && ['Yes', 'No', 'Unknown'].indexOf(value.physicalOriginalReceived) < 0) throw new Error('Physical original received must be Yes, No or Unknown.');
    ['includeBackup', 'exclude'].forEach(function (key) { if (value[key] !== undefined && typeof value[key] !== 'boolean') throw new Error(key + ' must be a yes/no choice.'); });
    if (value.widthMm !== undefined && (!finite(value.widthMm) || value.widthMm < 20 || value.widthMm > 297)) throw new Error('Receipt width must be 20 to 297 mm.');
    if (value.rotation !== undefined && [0, 90, 180, 270].indexOf(value.rotation) < 0) throw new Error('Choose rotation 0, 90, 180 or 270.');
    if (value.label !== undefined) validateLabel(value.label);
  }
  function auditState(value) {
    var result = {};
    fields.concat(['backupReason']).forEach(function (key) { if (value[key] !== undefined) result[key] = clone(value[key]); });
    return result;
  }
  function updateHandling(record, old, changes, reason, at) {
    old = old || {};
    reason = text(reason, 'Handling reason', 500);
    if (typeof at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(at) || !Number.isFinite(new Date(at).getTime()) || new Date(at).toISOString().slice(0, 10) !== at.slice(0, 10)) throw new Error('A valid UTC handling audit timestamp is required.');
    if (!object(changes) || !Object.keys(changes).length || Object.keys(changes).some(function (key) { return fields.indexOf(key) < 0; })) throw new Error('Choose supported receipt-handling fields only.');
    var next = Object.assign(clone(old), clone(changes));
    validateHandling(next);
    if (next.includeBackup && origin(record, next) !== 'Hardcopy') throw new Error('Classify this receipt as Hardcopy before requesting a backup.');
    if (changes.includeBackup === true) next.backupReason = reason;
    if (changes.includeBackup === false) delete next.backupReason;
    if (old.audit !== undefined && !Array.isArray(old.audit)) throw new Error('Receipt handling audit needs review.');
    next.audit = (old.audit || []).map(clone).concat([{ at: new Date(at).toISOString(), reason: reason, before: auditState(old), after: auditState(next) }]);
    if (JSON.stringify(next).length > 45000) throw new Error('Receipt handling audit is too large for safe storage.');
    return next;
  }
  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (object(value)) {
      var result = Object.create(null);
      Object.keys(value).sort().forEach(function (key) { if (value[key] !== undefined) result[key] = canonical(value[key]); });
      return result;
    }
    return value;
  }
  function fingerprint(records, handlingById, selection, config) {
    var sorted = records.slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
    return JSON.stringify(canonical({ records: sorted, handling: handlingById || {}, selection: selection, config: config }));
  }
  function monday(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
    var date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getUTCDay() === 1;
  }
  function list(value, field) {
    if (value === undefined) return null;
    if (!Array.isArray(value) || value.some(function (id) { return typeof id !== 'string' || !id; }) || new Set(value).size !== value.length) throw new Error(field + ' must contain different valid identities.');
    return new Set(value);
  }
  function freeze(value) {
    if (value && typeof value === 'object') { Object.keys(value).forEach(function (key) { freeze(value[key]); }); Object.freeze(value); }
    return value;
  }
  function plan(records, handlingById, selection, config) {
    if (!Array.isArray(records) || !object(selection) || !monday(selection.week)) throw new Error('Choose one recorded Monday week in YYYY-MM-DD format.');
    if (!object(config)) throw new Error('Event configuration is required.');
    if (Object.keys(selection).some(function (key) { return ['week', 'personKeys', 'selectedIds', 'excludedIds', 'exclusionReasons'].indexOf(key) < 0; })) throw new Error('Unsupported receipt selection field.');
    handlingById = handlingById || {};
    var people = list(selection.personKeys, 'Claimants'), selected = list(selection.selectedIds, 'Selected receipts'), excluded = list(selection.excludedIds, 'Excluded receipts');
    if (people && !people.size) people = null; // The finance selector uses an empty claimant list for everyone.
    var ids = new Set(), numbers = new Set(), labels = new Set();
    records.forEach(function (record) {
      if (!record || typeof record.id !== 'string' || !record.id || ids.has(record.id) || !integer(record.receiptNumber, 1, Number.MAX_SAFE_INTEGER) || numbers.has(record.receiptNumber)) throw new Error('Duplicate or invalid receipt identity/number.');
      if (Object.prototype.hasOwnProperty.call(record, 'receiptLabel')) {
        var value = record.receiptLabel;
        if (typeof value !== 'string' || !/^[A-Z][1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value.slice(1))) || labels.has(value)) throw new Error('Duplicate or invalid category receipt number.');
        labels.add(value);
      }
      ids.add(record.id); numbers.add(record.receiptNumber);
    });
    var scope = records.filter(function (record) { return record.week === selection.week && (!people || people.has(record.personKey)); }).sort(function (a, b) { return a.receiptNumber - b.receiptNumber; });
    var scopedIds = new Set(scope.map(function (record) { return record.id; }));
    [selected, excluded].filter(Boolean).forEach(function (set) { set.forEach(function (id) { if (!scopedIds.has(id)) throw new Error('Receipt is outside this selection: ' + id); }); });
    var entries = [], exclusions = [], warnings = [];
    scope.forEach(function (record) {
      var h = handlingById[record.id] || {}, status = eligibility(record, h), reference = text(record.reference, 'Canonical reference', 200);
      validateHandling(h);
      var explicit = selected && selected.has(record.id);
      if (explicit && (!status.eligible || (excluded && excluded.has(record.id)))) throw new Error(reference + ': ' + (status.eligible ? 'Conflicting include/exclude choices' : status.reason));
      var why = '', mode = status.mode;
      if (excluded && excluded.has(record.id)) why = text((selection.exclusionReasons || {})[record.id], reference + ' exclusion reason', 500);
      else if (selected && !explicit) why = 'Not selected';
      else if (!status.eligible) why = status.reason;
      if (why) {
        exclusions.push({ id: record.id, reference: reference, reason: why, mode: mode });
        if (status.mode === 'review') warnings.push({ id: record.id, reference: reference, reason: status.reason });
        return;
      }
      var fileId = mode === 'physical' ? null : (record.receiptCopyId || (record.payload || {}).receiptFileId);
      if (mode === 'receipt' && (typeof fileId !== 'string' || !/^[\w-]+$/.test(fileId))) throw new Error(reference + ': receipt source is missing or invalid.');
      entries.push({ id: record.id, reference: reference, receiptNumber: record.receiptNumber, receiptLabel: record.receiptLabel, fullName: text((record.payload || {}).fullName, 'Claimant name', 200), week: record.week,
        mode: mode, backup: status.backup, receiptFileId: fileId, widthMm: h.widthMm === undefined ? 80 : h.widthMm,
        rotation: h.rotation === undefined ? 0 : h.rotation, label: h.label ? clone(h.label) : null, scaleMode: 'actual-size', slotWidthMm: 80, slotHeightMm: 120 });
    });
    if (entries.length > limits.maxEntries) throw new Error('Select at most ' + limits.maxEntries + ' receipts or physical attachment slots per pack.');
    return freeze({ week: selection.week, entries: entries, exclusions: exclusions, warnings: warnings, token: fingerprint(records, handlingById, selection, config), limits: clone(limits) });
  }
  function validateMappings(job, rendered) {
    if (!job || !Array.isArray(job.entries) || !job.entries.length || job.entries.length > limits.maxEntries) throw new Error('Receipt pack has no valid selected entries.');
    if (!rendered || !integer(rendered.pageCount, 1, limits.maxOutputPages) || !Array.isArray(rendered.pages) || rendered.pages.length !== rendered.pageCount || !Array.isArray(rendered.sources) || !Array.isArray(rendered.mappings) || rendered.mappings.length > limits.maxSourcePages * limits.maxOutputPages) throw new Error('Receipt pack page manifest is invalid or exceeds its limits.');
    function close(a, b) { return finite(a) && Math.abs(a - b) < 0.01; }
    function paperClose(value, expected) { return finite(value) && Math.abs(value - expected) <= 0.3; }
    // Common source PDFs use rounded 595 × 842 pt A4 boxes. Preserve their size rather than shrink.
    rendered.pages.forEach(function (page) { if (!page || !(paperClose(page.widthMm, 210) && paperClose(page.heightMm, 297)) && !(paperClose(page.widthMm, 297) && paperClose(page.heightMm, 210))) throw new Error('Receipt output must contain A4 pages only.'); });
    var entries = new Map(), sources = new Map(), seenFiles = new Set(), total = 0, byEntry = new Map(), usedPages = new Set();
    job.entries.forEach(function (entry, index) {
      if (!entry || typeof entry.id !== 'string' || entries.has(entry.id) || ['receipt', 'physical'].indexOf(entry.mode) < 0) throw new Error('Receipt pack contains invalid entries.');
      entries.set(entry.id, { entry: entry, order: index }); byEntry.set(entry.id, []);
    });
    rendered.sources.forEach(function (source) {
      var item = source && entries.get(source.id);
      if (!item || item.entry.mode !== 'receipt' || sources.has(source.id) || source.fileId !== item.entry.receiptFileId || seenFiles.has(source.fileId) || !integer(source.pageCount, 1, limits.maxSourcePages)) throw new Error('Unexpected or invalid receipt source: ' + (source && source.id));
      sources.set(source.id, source); seenFiles.add(source.fileId); total += source.pageCount;
    });
    if (total > limits.maxSourcePages) throw new Error('Receipt sources exceed ' + limits.maxSourcePages + ' pages.');
    var lastOrder = -1, lastOutput = 0;
    rendered.mappings.forEach(function (mapping) {
      var item = mapping && entries.get(mapping.id);
      if (!item || !integer(mapping.outputPage, 1, rendered.pageCount)) throw new Error('Unexpected receipt/page mapping: ' + (mapping && mapping.id));
      var entry = item.entry, prefix = entry.reference || entry.id, page = rendered.pages[mapping.outputPage - 1], b = mapping.bounds;
      if (item.order < lastOrder || mapping.outputPage < lastOutput) throw new Error(prefix + ': receipt/page order changed.');
      lastOrder = item.order; lastOutput = mapping.outputPage; usedPages.add(mapping.outputPage);
      if (!object(b) || ![b.xMm, b.yMm, b.widthMm, b.heightMm].every(finite) || b.xMm < 0 || b.yMm < 0 || b.widthMm <= 0 || b.heightMm <= 0 || b.xMm + b.widthMm > page.widthMm + 0.01 || b.yMm + b.heightMm > page.heightMm + 0.01) throw new Error(prefix + ': receipt bounds are invalid.');
      if ([0, 90, 180, 270].indexOf(mapping.rotation) < 0 || mapping.rotation !== (entry.rotation || 0)) throw new Error(prefix + ': receipt rotation differs from the reviewed selection.');
      if (entry.scaleMode === 'actual-size' && mapping.scale !== 1) throw new Error(prefix + ': receipt must remain at 100% scale.');
      if (entry.mode === 'physical') {
        if (mapping.sourcePage !== 0 || mapping.sourceFileId || mapping.sourcePageCount || mapping.fragment !== 1 || mapping.fragmentCount !== 1 || !((close(b.widthMm, 80) && close(b.heightMm, 120)) || (close(b.widthMm, 120) && close(b.heightMm, 80)))) throw new Error(prefix + ': physical attachment slot must be 80 × 120 mm and contain no backup source.');
      } else {
        var source = sources.get(entry.id);
        if (!source || mapping.sourceFileId !== source.fileId || mapping.sourcePageCount !== source.pageCount || !integer(mapping.sourcePage, 1, source.pageCount) || !integer(mapping.fragmentCount, 1, limits.maxOutputPages) || !integer(mapping.fragment, 1, mapping.fragmentCount)) throw new Error(prefix + ': source page or continuation metadata is invalid.');
        if ((entry.mime === 'image/png' || entry.mime === 'image/jpeg') && !close(b.widthMm, entry.widthMm)) throw new Error(prefix + ': image print width differs from the reviewed millimetre size.');
        if (entry.mime === 'application/pdf') {
          var crop = mapping.cropBox, unit = mapping.userUnit, angle = mapping.intrinsicRotation;
          if (!object(crop) || ![crop.x, crop.y, crop.width, crop.height].every(finite) || crop.width <= 0 || crop.height <= 0 || !finite(unit) || unit < 0.01 || unit > 75000 || [0, 90, 180, 270].indexOf(angle) < 0 || mapping.fragmentCount !== 1) throw new Error(prefix + ': natural PDF page geometry is missing or invalid.');
          var width = (angle % 180 ? crop.height : crop.width) * unit * 25.4 / 72;
          var height = (angle % 180 ? crop.width : crop.height) * unit * 25.4 / 72;
          if (!close(b.widthMm, width) || !close(b.heightMm, height)) throw new Error(prefix + ': PDF page dimensions differ from 100% source size.');
        }
      }
      byEntry.get(entry.id).push(mapping);
    });
    entries.forEach(function (item, id) {
      var entry = item.entry, mappings = byEntry.get(id), prefix = entry.reference || id;
      if (entry.mode === 'physical') { if (mappings.length !== 1) throw new Error(prefix + ': physical attachment slot is missing or duplicated.'); return; }
      var source = sources.get(id);
      if (!source) throw new Error(prefix + ': receipt source is missing.');
      var cursor = 0;
      for (var page = 1; page <= source.pageCount; page += 1) {
        var first = mappings[cursor];
        if (!first || first.sourcePage !== page || first.fragment !== 1) throw new Error(prefix + ': source page ' + page + ' is missing or out of order.');
        for (var fragment = 1; fragment <= first.fragmentCount; fragment += 1) {
          var current = mappings[cursor++];
          if (!current || current.sourcePage !== page || current.fragment !== fragment || current.fragmentCount !== first.fragmentCount) throw new Error(prefix + ': source page ' + page + ' has missing or duplicated fragments.');
        }
      }
      if (cursor !== mappings.length) throw new Error(prefix + ': duplicated or unexpected source-page mappings.');
    });
    if (usedPages.size !== rendered.pageCount) throw new Error('Receipt pack contains an unaccounted blank page.');
    return true;
  }
  return { eligibility: eligibility, updateHandling: updateHandling, plan: plan, fingerprint: fingerprint, validateMappings: validateMappings };
}());
if (typeof module !== 'undefined') module.exports = ReceiptPrintCore;
