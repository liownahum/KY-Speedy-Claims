'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ClaimCore = require('../src/ClaimCore.js');
const VoucherCore = require('../src/VoucherCore.js');
const clone = value => JSON.parse(JSON.stringify(value));

function record(number, personKey, week = '2026-11-09', overrides = {}) {
  return {
    id: 'response-' + number, receiptNumber: number, personKey, week,
    status: 'DONE', receiptsReady: true, weeklyFileId: personKey + '|' + week,
    payload: {
      fullName: 'SAMPLE ' + personKey, paymentDetails: 'SAMPLE ONLY',
      email: personKey, purchaseDate: '2026-10-01', description: 'Test item ' + number,
      congregation: 'Youth', amountCents: 1250, receiptFileId: 'receipt-' + number
    },
    ...overrides
  };
}

function environment(initial, instant = '2026-11-12T04:00:00Z') {
  const config = { eventCode: 'TEST', eventTitle: 'Test Event', eventId: 'event-id', active: true, registerId: 'register', timezone: 'Asia/Singapore' };
  const properties = new Map();
  const schedules = [];
  const records = clone(initial);
  const people = new Map();
  const weeks = new Map();
  const books = new Map();
  const exports = [];
  const calls = [];
  const logs = [];
  const failures = new Set();
  let locked = false;
  let sequence = 0;
  for (const entry of records) {
    people.set(entry.personKey, { folderId: 'folder-' + entry.personKey });
    const key = ClaimCore.weekKey(entry);
    if (weeks.has(key)) continue;
    const payload = ClaimCore.weeklyPayload(records, entry, config);
    const plan = VoucherCore.plan(payload);
    const rendered = {
      spreadsheetId: key, sheetId: 1, helperSheetId: 2,
      claimCount: plan.claimCount, totalCents: plan.totalCents, lastPrintRow: plan.lastPrintRow
    };
    weeks.set(key, { fileId: key, revision: 1, rendered, fingerprint: JSON.stringify(payload) });
    books.set(key, { getId: () => key, getUrl: () => 'https://example.com/books/' + key });
  }
  const store = {
    records() { assert.equal(locked, true); return clone(records); },
    getMeta(name, key) { return clone((name === 'People' ? people : weeks).get(key) ?? null); },
    saveMeta(name, key, value) { (name === 'People' ? people : weeks).set(key, clone(value)); }
  };
  const context = vm.createContext({
    ClaimCore,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [instant])); }
    },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => key === 'KY_CLAIM_PIPELINE' ? JSON.stringify(config) : properties.get(key) ?? null,
      setProperty: (key, value) => properties.set(key, value)
    }) },
    ScriptApp: {
      getScriptId: () => 'script-id', WeekDay: { SUNDAY: 'SUNDAY' },
      getProjectTriggers: () => schedules,
      deleteTrigger: trigger => schedules.splice(schedules.indexOf(trigger), 1),
      newTrigger(handler) {
        const trigger = { getHandlerFunction: () => handler };
        const builder = { timeBased() { return this; },
          onWeekDay(day) { trigger.day = day; return this; }, atHour(hour) { trigger.hour = hour; return this; },
          inTimezone(timezone) { trigger.timezone = timezone; return this; }, everyWeeks(weeks) { trigger.weeks = weeks; return this; },
          after(ms) { trigger.after = ms; return this; }, create() { schedules.push(trigger); return trigger; } };
        return builder;
      }
    },
    LockService: { getScriptLock: () => ({
      waitLock() { assert.equal(locked, false); locked = true; calls.push('lock'); },
      releaseLock() { assert.equal(locked, true); locked = false; calls.push('unlock'); }
    }) },
    Utilities: {
      formatDate(date, timezone, format) {
        assert.equal(timezone, 'Asia/Singapore');
        assert.equal(format, 'yyyy-MM-dd');
        return new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
      },
      getUuid: () => String(++sequence).padStart(8, '0') + '-test',
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (algorithm, value) => [...require('node:crypto').createHash(algorithm).update(value).digest()]
    },
    SpreadsheetApp: { openById(id) {
      assert.equal(locked, true);
      calls.push('book:' + id);
      return id === 'register' ? { getId: () => id } : books.get(id);
    } },
    DriveApp: { getFolderById(id) { calls.push('folder:' + id); return { getId: () => id }; } },
    VoucherRenderer: { exportPdf(book, rendered, folder, filename) {
      assert.equal(locked, true);
      assert.equal(rendered.spreadsheetId, book.getId());
      if (failures.has(book.getId())) throw new Error('Simulated PDF export failure');
      const item = { bookId: book.getId(), rendered: clone(rendered), folderId: folder.getId(), filename };
      exports.push(item);
      return { getUrl: () => 'https://example.com/pdf/' + filename };
    } },
    claimStore_: () => store,
    console: { log: message => logs.push(JSON.parse(message)) }
  });
  vm.runInContext(fs.readFileSync('src/ClaimPipeline.gs', 'utf8'), context);
  vm.runInContext(fs.readFileSync('src/ClaimExports.gs', 'utf8'), context);
  return { context, records, people, weeks, exports, failures, calls, logs, store, config, properties, schedules };
}

test('exports every current-week claimant once into their own folder, including all their claims', () => {
  const env = environment([
    record(1, 'a@example.com'), record(2, 'b@example.com'), record(3, 'a@example.com'),
    record(4, 'prior@example.com', '2026-11-02'), record(5, 'future@example.com', '2026-11-16')
  ]);
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.week, '2026-11-09');
  assert.equal(result.peopleWithClaims, 2);
  assert.equal(result.exported, 2);
  assert.equal(result.failed, 0);
  assert.equal(env.exports.length, 2);
  assert.deepEqual(env.exports.map(item => item.folderId), ['folder-a@example.com', 'folder-b@example.com']);
  assert.deepEqual(env.exports.map(item => item.rendered.claimCount), [2, 1]);
  assert.deepEqual(env.exports.map(item => item.rendered.totalCents), [2500, 1250]);
  assert.ok(env.exports.every(item => item.filename.includes('2026-11-09 - r1')));
  assert.equal(result.results[0].status, 'EXPORTED');
  assert.equal(result.results[0].needsPrintReview, true);
  assert.deepEqual(env.logs.at(-1), clone(result));
  assert.equal(env.calls.filter(call => call === 'lock').length, 3);
  assert.equal(env.calls.filter(call => call === 'unlock').length, 3);
});

test('does nothing for people whose only claims are outside the current week', () => {
  const env = environment([record(1, 'prior@example.com', '2026-11-02')]);
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.peopleWithClaims, 0);
  assert.equal(result.exported, 0);
  assert.equal(result.failed, 0);
  assert.equal(result.results.length, 0);
  assert.equal(env.exports.length, 0);
  assert.equal(env.calls.filter(call => call.startsWith('folder:')).length, 0);
  assert.deepEqual(env.calls.filter(call => call.startsWith('book:')), ['book:register']);
});

test('an empty event produces an empty summary and no PDF', () => {
  const env = environment([]);
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.exported, 0);
  assert.equal(result.peopleWithClaims, 0);
  assert.equal(env.exports.length, 0);
});

test('week selection changes at Monday midnight in Singapore, regardless of the UTC date', () => {
  const data = [record(1, 'old@example.com'), record(2, 'new@example.com', '2026-11-16')];
  const sunday = environment(data, '2026-11-15T15:59:59Z');
  assert.equal(sunday.context.exportWeeklyClaimVouchers().week, '2026-11-09');
  assert.equal(sunday.exports[0].folderId, 'folder-old@example.com');
  const monday = environment(data, '2026-11-15T16:00:00Z');
  assert.equal(monday.context.exportWeeklyClaimVouchers().week, '2026-11-16');
  assert.equal(monday.exports[0].folderId, 'folder-new@example.com');
});

test('one person export failure is reported while the remaining people are still exported', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com'), record(3, 'c@example.com')]);
  env.failures.add('b@example.com|2026-11-09');
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.exported, 2);
  assert.equal(result.failed, 1);
  assert.equal(result.results[1].status, 'ERROR');
  assert.match(result.results[1].error, /Simulated PDF export failure/);
  assert.deepEqual(env.exports.map(item => item.folderId), ['folder-a@example.com', 'folder-c@example.com']);
});

test('an incomplete claim prevents a partial PDF for that person without blocking others', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'a@example.com'), record(3, 'b@example.com')]);
  env.records[1].status = 'ERROR';
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.exported, 1);
  assert.equal(result.failed, 1);
  assert.match(result.results[0].error, /incomplete claims/);
  assert.equal(env.exports[0].folderId, 'folder-b@example.com');
});

test('a person with only an incomplete current-week claim is reported without a PDF', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  env.records[0].status = 'ERROR';
  env.records[0].receiptsReady = false;
  env.weeks.delete('a@example.com|2026-11-09');
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.peopleWithClaims, 2);
  assert.equal(result.failed, 1);
  assert.equal(result.exported, 1);
  assert.match(result.results[0].error, /incomplete claims/);
  assert.equal(env.exports[0].folderId, 'folder-b@example.com');
});

test('incomplete claims from another week do not block this week export', () => {
  const env = environment([record(1, 'a@example.com', '2026-11-02'), record(2, 'a@example.com')]);
  env.records[0].status = 'ERROR';
  env.records[0].receiptsReady = false;
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.exported, 1);
  assert.equal(result.failed, 0);
  assert.equal(env.exports[0].rendered.claimCount, 1);
});

test('missing or stale weekly metadata is reported before exporting a misleading PDF', () => {
  for (const mutate of [
    env => env.people.delete('a@example.com'),
    env => env.weeks.delete('a@example.com|2026-11-09'),
    env => { env.weeks.get('a@example.com|2026-11-09').rendered = null; },
    env => { env.weeks.get('a@example.com|2026-11-09').fingerprint = 'outdated'; }
  ]) {
    const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
    mutate(env);
    const result = env.context.exportWeeklyClaimVouchers();
    assert.equal(result.failed, 1);
    assert.equal(result.exported, 1);
    assert.equal(env.exports[0].folderId, 'folder-b@example.com');
  }
});

test('rerunning exports retains separate revision PDFs and leaves claim records unchanged', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  const before = clone(env.records);
  env.context.exportWeeklyClaimVouchers();
  env.context.exportWeeklyClaimVouchers();
  assert.equal(env.exports.length, 4);
  assert.equal(new Set(env.exports.map(item => item.filename)).size, 4);
  assert.deepEqual(env.records, before);
});

test('the previous export entry point now exports all people for this week too', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  const result = env.context.exportLatestClaimVoucher();
  assert.equal(env.exports.length, 2);
  assert.equal(result.exported, 2);
});

test('cancelled claims are omitted from PDFs and completed all-cancelled weeks produce no PDF', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'a@example.com'), record(3, 'b@example.com')]);
  for (const index of [0, 2]) {
    env.records[index].status = 'CANCELLED'; env.records[index].cancellation = { pending: false };
  }
  const week = env.weeks.get('a@example.com|2026-11-09');
  week.fingerprint = JSON.stringify(ClaimCore.weeklyPayload(env.records, env.records[1], { eventTitle: 'Test Event' }));
  week.rendered.claimCount = 1; week.rendered.totalCents = 1250;
  const result = env.context.exportWeeklyClaimVouchers();
  assert.equal(result.exported, 1); assert.equal(result.failed, 0);
  assert.equal(result.peopleWithClaims, 1); assert.equal(env.exports[0].rendered.totalCents, 1250);
});

test('a pending cancellation blocks PDF export even when no active claims remain', () => {
  for (const allCancelled of [false, true]) {
    const env = environment([record(1, 'a@example.com'), record(2, 'a@example.com')]);
    env.records[0].status = 'CANCELLED'; env.records[0].cancellation = { pending: true };
    if (allCancelled) { env.records[1].status = 'CANCELLED'; env.records[1].cancellation = { pending: false }; }
    const result = env.context.exportWeeklyClaimVouchers();
    assert.equal(result.failed, 1); assert.equal(result.exported, 0);
    assert.match(result.results[0].error, /cancelled claim still needs its voucher updated/);
    assert.equal(env.exports.length, 0);
  }
});


test('an explicit prior week exports its current voucher and preserves every old PDF', () => {
  const env = environment([record(1, 'a@example.com', '2026-11-02'), record(2, 'a@example.com')]);
  assert.equal(env.context.exportWeeklyClaimVouchers('2026-11-02').week, '2026-11-02');
  env.context.exportWeeklyClaimVouchers('2026-11-02');
  assert.equal(env.exports.length, 2);
  assert.equal(env.exports[0].bookId, 'a@example.com|2026-11-02');
  assert.notEqual(env.exports[0].filename, env.exports[1].filename);
  assert.deepEqual([...env.context.getClaimExportWeeks()], ['2026-11-09', '2026-11-02']);
});

test('explicit week input rejects invalid dates and non-Mondays before exporting', () => {
  const env = environment([record(1, 'a@example.com')]);
  for (const value of ['2026-11-10', '2026-02-30', 'not-a-date', 20261109]) {
    assert.throws(() => env.context.exportWeeklyClaimVouchers(value), /Monday|date|Date/);
  }
  assert.equal(env.exports.length, 0);
});

test('pending recovery blocks manual and scheduled exports', () => {
  const env = environment([record(1, 'a@example.com')]);
  env.weeks.get('a@example.com|2026-11-09').recoveryPending = { reason: 'rebuilding' };
  assert.match(env.context.exportWeeklyClaimVouchers().results[0].error, /pending recovery/);
  env.context.configureWeeklyClaimExport(true);
  assert.equal(env.context.exportScheduledClaimVouchers().failed, 1, 'first failed pass schedules bounded retry and reports the failure');
  assert.equal(env.exports.length, 0);
});

test('schedule starts disabled and repeated configuration leaves one Sunday timer', () => {
  const env = environment([]);
  assert.equal(env.context.getWeeklyClaimExportSettings().enabled, false);
  assert.equal(env.context.exportScheduledClaimVouchers().status, 'DISABLED');
  env.context.configureWeeklyClaimExport(true);
  env.context.configureWeeklyClaimExport(true);
  assert.equal(env.schedules.length, 1);
  assert.equal(env.schedules[0].day, 'SUNDAY');
  assert.equal(env.schedules[0].hour, 20);
  assert.equal(env.schedules[0].timezone, 'Asia/Singapore');
  env.context.configureWeeklyClaimExport(false);
  assert.equal(env.schedules.length, 0);
  assert.equal(env.context.getWeeklyClaimExportSettings().enabled, false);
});

test('invalid scheduling choices and copied owner IDs fail before installing timers', () => {
  const env = environment([]);
  for (const args of [['yes', 20], [true, 12], [true, 24], [true, 20.5]]) {
    assert.throws(() => env.context.configureWeeklyClaimExport(...args));
  }
  env.properties.set('KY_CLAIM_EXPORT_SCHEDULE', JSON.stringify({ ownerScriptId: 'other-script', enabled: true }));
  assert.throws(() => env.context.exportScheduledClaimVouchers(), /another script/);
  assert.equal(env.schedules.length, 0);
});

test('scheduled reruns skip unchanged successes but manual exports always create a new file', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  env.context.configureWeeklyClaimExport(true);
  assert.equal(env.context.exportScheduledClaimVouchers().exported, 2);
  const rerun = env.context.exportScheduledClaimVouchers();
  assert.equal(rerun.exported, 0);
  assert.equal(rerun.unchanged, 2);
  assert.equal(env.exports.length, 2);
  env.context.exportWeeklyClaimVouchers();
  assert.equal(env.exports.length, 4);
});

test('changed vouchers receive a fresh scheduled PDF while unchanged people remain skipped', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  env.context.configureWeeklyClaimExport(true);
  env.context.exportScheduledClaimVouchers();
  env.records[0].payload.description = 'Corrected description';
  const week = env.weeks.get('a@example.com|2026-11-09');
  week.fingerprint = JSON.stringify(ClaimCore.weeklyPayload(env.records, env.records[0], env.config));
  week.revision += 1;
  const result = env.context.exportScheduledClaimVouchers();
  assert.equal(result.exported, 1); assert.equal(result.unchanged, 1);
  assert.equal(env.exports.length, 3);
});

test('scheduled failure retries preserve successful PDFs and report final unresolved failures', () => {
  const env = environment([record(1, 'a@example.com'), record(2, 'b@example.com')]);
  env.context.configureWeeklyClaimExport(true);
  env.failures.add('b@example.com|2026-11-09');
  assert.equal(env.context.exportScheduledClaimVouchers().status, 'RUNNING');
  assert.equal(env.context.continueScheduledClaimVouchers().status, 'RUNNING');
  const final = env.context.continueScheduledClaimVouchers();
  assert.equal(final.status, 'PARTIAL'); assert.equal(final.failed, 1);
  assert.equal(env.exports.length, 1);
  assert.match(final.lastErrors[0].error, /Simulated/);
  env.failures.clear();
  const recovered = env.context.exportScheduledClaimVouchers();
  assert.equal(recovered.status, 'COMPLETE'); assert.equal(recovered.exported, 1);
  assert.equal(env.exports.length, 2);
});

test('timer batches resume past ten people and continuations keep the original Sunday week', () => {
  const data = Array.from({ length: 12 }, (_, index) => record(index + 1, String(index).padStart(2, '0') + '@example.com'));
  const env = environment(data, '2026-11-15T15:59:59Z');
  env.context.configureWeeklyClaimExport(true);
  const first = env.context.exportScheduledClaimVouchers();
  assert.equal(first.status, 'RUNNING'); assert.equal(env.exports.length, 10);
  // Move clock past the boundary by overriding only formatting; pending week must remain unchanged.
  env.context.Utilities.formatDate = () => '2026-11-16';
  const final = env.context.continueScheduledClaimVouchers();
  assert.equal(final.week, '2026-11-09'); assert.equal(final.status, 'COMPLETE');
  assert.equal(env.exports.length, 12);
  assert.equal(env.schedules.filter(trigger => trigger.getHandlerFunction() === 'continueScheduledClaimVouchers').length, 0);
});

test('a new weekly timer queues its current week behind a surviving older pending batch', () => {
  const data = Array.from({ length: 11 }, (_, index) => record(index + 1, String(index).padStart(2, '0') + '@example.com'));
  data.push(record(12, 'new@example.com', '2026-11-16'));
  const env = environment(data);
  env.context.configureWeeklyClaimExport(true);
  env.context.exportScheduledClaimVouchers();
  env.context.Utilities.formatDate = () => '2026-11-22';
  assert.equal(env.context.exportScheduledClaimVouchers().week, '2026-11-09');
  const next = env.context.continueScheduledClaimVouchers();
  assert.equal(next.week, '2026-11-16');
  assert.equal(next.status, 'COMPLETE');
  assert.equal(env.exports.length, 12);
});
