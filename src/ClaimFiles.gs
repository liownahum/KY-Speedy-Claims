/** Google Drive/Sheets effects for one event. Call only while holding claimLock_. */
function claimFilePorts_(config, store) {
  var root = DriveApp.getFolderById(config.rootFolderId);
  function markedFolder(parent, name, marker) {
    var folders = parent.getFoldersByName(name);
    var found = [];
    while (folders.hasNext()) {
      var folder = folders.next();
      if (folder.getDescription() === marker) found.push(folder);
    }
    if (found.length > 1) throw new Error('Duplicate marked folders need finance review.');
    if (found.length) return found[0];
    return parent.createFolder(name).setDescription(marker);
  }
  function ensurePerson(record) {
    var person = store.getMeta('People', record.personKey);
    if (person) return person;
    var marker = 'KYCLAIMS:' + config.eventId + ':' + record.personKey;
    var folder = markedFolder(root, record.payload.fullName, marker);
    var receipts = markedFolder(folder, 'Receipts', marker + ':receipts');
    person = { key: record.personKey, fullName: record.payload.fullName, folderId: folder.getId(), receiptFolderId: receipts.getId() };
    store.saveMeta('People', person.key, person);
    return person;
  }
  function ensureWeek(record, person) {
    var key = ClaimCore.weekKey(record);
    var week = store.getMeta('Weeks', key);
    if (week && week.fileId) {
      if (week.fullName !== record.payload.fullName || week.paymentDetails !== record.payload.paymentDetails) {
        var conflictingActive = store.records().some(function (item) {
          return ClaimCore.weekKey(item) === key && item.status !== 'CANCELLED' &&
            (item.payload.fullName !== record.payload.fullName || item.payload.paymentDetails !== record.payload.paymentDetails);
        });
        if (conflictingActive) throw new Error('Name/payment details changed within this week; finance review is required.');
        // All conflicting claims were cancelled: replacements may correct the header details.
        week.fullName = record.payload.fullName;
        week.paymentDetails = record.payload.paymentDetails;
      }
      DriveApp.getFileById(week.fileId).moveTo(DriveApp.getFolderById(person.folderId));
      return week;
    }
    var book = SpreadsheetApp.create('Claims - ' + record.payload.fullName + ' - week of ' + record.week);
    week = {
      key: key, fileId: book.getId(), week: record.week,
      fullName: record.payload.fullName, paymentDetails: record.payload.paymentDetails,
      recoveryPending: week && week.recoveryPending || '',
      revision: 0, rendered: null, fingerprint: '',
      garbage: book.getSheets().map(function (sheet) { return sheet.getSheetId(); })
    };
    store.saveMeta('Weeks', key, week);
    DriveApp.getFileById(book.getId()).moveTo(DriveApp.getFolderById(person.folderId));
    return week;
  }
  function verifyFinanceReceipt(record, file) {
    var saved = record.source;
    if (!saved || saved.kind !== 'FINANCE_ENTRY' || !saved.receiptSha256) return;
    if (!file || (file.isTrashed && file.isTrashed())) throw new Error(record.reference + ': confirmed receipt is missing or in the trash. Restore it before retrying.');
    if (file.getMimeType() !== saved.receiptMimeType || Number(file.getSize()) !== saved.receiptSize) {
      throw new Error(record.reference + ': file differs from the confirmed receipt. Restore the confirmed receipt bytes and retry this existing claim.');
    }
    var bytes = file.getBlob().getBytes();
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes).map(function (byte) {
      return ('0' + ((byte + 256) % 256).toString(16)).slice(-2);
    }).join('');
    if (bytes.length !== saved.receiptSize || digest !== saved.receiptSha256) {
      throw new Error(record.reference + ': file differs from the confirmed receipt. Restore the confirmed receipt bytes and retry this existing claim.');
    }
  }
  function verifiedTemporaryCopy(record, copy) {
    try { verifyFinanceReceipt(record, copy); }
    catch (error) {
      // Only an uncommitted operation-owned temporary copy is discarded. The
      // selected original and every committed filed copy remain untouched.
      try { copy.setTrashed(true); } catch (_) { /* Retain the error if cleanup fails. */ }
      throw error;
    }
    return copy;
  }
  function fileReceipt(record, person) {
    if (record.source && record.source.kind === 'FINANCE_ENTRY' && !record.receiptCopyId) {
      var destination = DriveApp.getFolderById(person.receiptFolderId);
      // The operation-specific name exists at creation time, so a lost makeCopy
      // acknowledgement can be recovered without changing the selected source.
      var temporaryName = '__KY_FINANCE_RECEIPT_' + config.eventId + '_' + record.source.draftId;
      var matches = destination.getFilesByName(temporaryName), copies = [];
      while (matches.hasNext()) {
        var candidate = matches.next();
        if (candidate.getId() !== record.payload.receiptFileId && !(candidate.isTrashed && candidate.isTrashed())) copies.push(candidate);
      }
      if (copies.length > 1) throw new Error('Duplicate finance receipt copies need maintainer review.');
      var source = copies.length ? null : DriveApp.getFileById(record.payload.receiptFileId);
      if (source && source.isTrashed && source.isTrashed()) throw new Error('The selected finance receipt is in the trash. Restore it and retry.');
      if (source) verifyFinanceReceipt(record, source);
      var owned = verifiedTemporaryCopy(record, copies[0] || source.makeCopy(temporaryName, destination));
      record.receiptCopyId = owned.getId();
      // Persist ownership before renaming the recoverable temporary file.
      store.saveRecord(record);
    }
    var file = DriveApp.getFileById(record.receiptCopyId || record.payload.receiptFileId);
    verifyFinanceReceipt(record, file);
    var originalName = record.source && record.source.kind === 'FINANCE_ENTRY' && record.source.originalName;
    var name = ClaimCore.receiptFilename(ClaimCore.receiptDisplay(record), originalName || file.getName(), file.getMimeType());
    file.setName(name);
    file.moveTo(DriveApp.getFolderById(person.receiptFolderId));
    return file.getUrl();
  }
  function removeOwnedSheets(book, week) {
    var active = week.rendered ? [week.rendered.sheetId, week.rendered.helperSheetId] : [];
    var garbage = new Set(week.garbage || []);
    book.getSheets().forEach(function (sheet) {
      var id = sheet.getSheetId();
      var staleStage = /^__KY_(STAGE|HELPER)_/.test(sheet.getName());
      if (active.indexOf(id) === -1 && (garbage.has(id) || staleStage)) book.deleteSheet(sheet);
    });
    week.garbage = [];
    store.saveMeta('Weeks', week.key, week);
  }
  function renderWeek(week, payload) {
    var book = SpreadsheetApp.openById(week.fileId);
    var fingerprint = JSON.stringify(payload);
    if (week.fingerprint === fingerprint && week.rendered) {
      removeOwnedSheets(book, week);
      activateRendered(book, week.rendered);
      return week.rendered;
    }
    if (week.rendered) removeOwnedSheets(book, week);
    else {
      // Keep the new workbook's default sheet until a rendered replacement exists.
      book.getSheets().forEach(function (sheet) {
        if (/^__KY_(STAGE|HELPER)_/.test(sheet.getName())) book.deleteSheet(sheet);
      });
    }
    var token = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    var name = '__KY_STAGE_' + token;
    var helperName = '__KY_HELPER_' + token;
    var rendered;
    if (!payload.claims.length) {
      var notice = book.insertSheet(name);
      notice.getRange('A1:B5').setValues([
        ['NO ACTIVE CLAIMS — DO NOT SUBMIT', ''],
        ['Claimant', VoucherCore.literal(payload.fullName)],
        ['Week starting', payload.voucherDate],
        ['Active total (SGD)', 0],
        ['Earlier PDFs', 'Retained for history. Replace any previously prepared or submitted voucher.']
      ]).setWrap(true);
      notice.setColumnWidth(1, 300).setColumnWidth(2, 520);
      notice.setRowHeight(5, 60);
      SpreadsheetApp.flush();
      if (notice.getRange('B4').getValue() !== 0) throw new Error('Empty voucher notice could not be verified.');
      rendered = { spreadsheetId: book.getId(), sheetId: notice.getSheetId(), claimCount: 0, totalCents: 0 };
    } else {
      var original = SpreadsheetApp.openById(config.nativeTemplateId).getSheetByName('Payment Voucher (full)');
      if (!original) throw new Error('Pristine full voucher template is missing.');
      original.copyTo(book).setName(name);
      rendered = VoucherRenderer.render(book, payload, config.nativeTemplateId, { sheetName: name, configName: helperName });
    }
    var previous = week.rendered;
    week.garbage = previous ? [previous.sheetId, previous.helperSheetId] : week.garbage;
    week.rendered = rendered;
    week.fullName = payload.fullName;
    week.paymentDetails = payload.paymentDetails;
    week.fingerprint = fingerprint;
    week.revision += 1;
    // Commit the verified sheet pointer before deleting the previous sheet.
    store.saveMeta('Weeks', week.key, week);
    removeOwnedSheets(book, week);
    activateRendered(book, rendered);
    return rendered;
  }
  function activateRendered(book, rendered) {
    var active = book.getSheets().find(function (sheet) { return sheet.getSheetId() === rendered.sheetId; });
    if (!active) throw new Error('Committed voucher worksheet is missing; finance review is required.');
    // Finance may already use the usual label for an unrelated worksheet.
    // Keep that sheet intact and choose an available display name for ours.
    var occupiedNames = book.getSheets().filter(function (sheet) {
      return sheet.getSheetId() !== rendered.sheetId;
    }).map(function (sheet) { return sheet.getName().toLowerCase(); });
    var name = 'Voucher';
    var suffix = 2;
    while (occupiedNames.indexOf(name.toLowerCase()) !== -1) {
      name = 'Voucher (' + suffix + ')';
      suffix += 1;
    }
    if (active.getName() !== name) active.setName(name);
    book.setActiveSheet(active);
  }
  function rebuildCancelledWeek(record, payload) {
    var week = store.getMeta('Weeks', ClaimCore.weekKey(record));
    if (!week) {
      if (record.weeklyFileId || payload.claims.length) throw new Error('Weekly voucher metadata is missing; ask the maintainer to review it.');
      return; // Processing stopped before creating a weekly workbook.
    }
    return renderWeek(week, payload);
  }
  function regeneratePerson(job, saveJob) {
    var first = job.records[0];
    job.previousPeople = job.previousPeople || store.getMeta('People', job.personKey);
    if (!job.targetPerson) {
      var marker = 'KYCLAIMS:' + config.eventId + ':' + job.personKey + ':rebuild:' + job.id;
      var folder = markedFolder(root, first.payload.fullName + ' — rebuilt ' + job.id.slice(0, 8), marker);
      var receipts = markedFolder(folder, 'Receipts', marker + ':receipts');
      job.targetPerson = { key: job.personKey, fullName: first.payload.fullName, folderId: folder.getId(), receiptFolderId: receipts.getId() };
      saveJob();
    }
    job.receiptCopies = job.receiptCopies || {};
    job.weekTargets = job.weekTargets || {};
    job.previousWeeks = job.previousWeeks || {};
    // Copy receipt bytes, preserving original uploads and all old folders/PDFs.
    job.records.forEach(function (record) {
      if (!job.receiptCopies[record.id]) {
        var source;
        try {
          try {
            source = DriveApp.getFileById(record.receiptCopyId || record.payload.receiptFileId);
            if (!source || (source.isTrashed && source.isTrashed())) throw new Error('Filed receipt unavailable.');
            verifyFinanceReceipt(record, source);
          } catch (missingFiled) {
            source = DriveApp.getFileById(record.payload.receiptFileId);
          }
          if (!source || (source.isTrashed && source.isTrashed())) throw new Error('Receipt is deleted or unavailable.');
          verifyFinanceReceipt(record, source);
          var name = ClaimCore.receiptFilename(ClaimCore.receiptDisplay(record), source.getName(), source.getMimeType());
          var copied = source.makeCopy(name, DriveApp.getFolderById(job.targetPerson.receiptFolderId));
          verifiedTemporaryCopy(record, copied);
          job.receiptCopies[record.id] = { id: copied.getId(), url: copied.getUrl() };
          saveJob();
        } catch (error) {
          throw new Error('Receipt ' + record.reference + ' could not be copied. Restore access or the receipt file, then Retry recovery. ' + String(error.message || error));
        }
      }
    });
    job.weeks.forEach(function (date) {
      var selected = job.records.filter(function (record) { return record.week === date; });
      var current = selected.find(function (record) { return record.status !== 'CANCELLED'; }) || selected[0];
      var key = ClaimCore.weekKey(current);
      if (!job.weekTargets[key]) {
        var book = SpreadsheetApp.create('Claims - ' + current.payload.fullName + ' - week of ' + date + ' - rebuilt ' + job.id.slice(0, 8));
        job.previousWeeks[key] = store.getMeta('Weeks', key);
        job.weekTargets[key] = { key: key, fileId: book.getId(), week: date, fullName: current.payload.fullName,
          paymentDetails: current.payload.paymentDetails, revision: 0, rendered: null, fingerprint: '', recoveryPending: job.id,
          garbage: book.getSheets().map(function (sheet) { return sheet.getSheetId(); }) };
        saveJob();
      }
      var week = job.weekTargets[key];
      DriveApp.getFileById(week.fileId).moveTo(DriveApp.getFolderById(job.targetPerson.folderId));
      var ready = job.records.map(function (record) { return Object.assign({}, record, { receiptsReady: true }); });
      var payload = ClaimCore.weeklyPayload(ready, current, config);
      // Reuse a committed replacement after interruption, but never alter the old workbook.
      var committed = store.getMeta('Weeks', key);
      if (committed && committed.fileId === week.fileId) week = committed;
      renderWeek(week, payload);
      job.weekTargets[key] = store.getMeta('Weeks', key);
      saveJob();
    });
    // Publish canonical person/receipt pointers only after every replacement is verified.
    store.saveMeta('People', job.personKey, job.targetPerson);
    job.records.forEach(function (record) {
      var week = job.weekTargets[ClaimCore.weekKey(record)];
      if (record.receiptCopyId && record.receiptCopyId !== job.receiptCopies[record.id].id) {
        record.receiptCopyHistory = Array.from(new Set((record.receiptCopyHistory || []).concat(record.receiptCopyId)));
      }
      record.receiptCopyId = job.receiptCopies[record.id].id;
      record.receiptUrl = job.receiptCopies[record.id].url;
      record.weeklyFileId = week.fileId;
      if (record.status === 'CANCELLED') {
        if (record.cancellation) record.cancellation.pending = false;
      } else { record.status = 'DONE'; record.receiptsReady = true; }
      record.error = '';
      store.saveRecord(record);
    });
  }
  return { ensurePerson: ensurePerson, ensureWeek: ensureWeek, fileReceipt: fileReceipt, renderWeek: renderWeek, rebuildCancelledWeek: rebuildCancelledWeek, regeneratePerson: regeneratePerson };
}
