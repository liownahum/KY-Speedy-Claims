/** Optional Sunday exports. No spreadsheet UI is used from timer handlers. */
var CLAIM_EXPORT_SCHEDULE_ = 'KY_CLAIM_EXPORT_SCHEDULE';
var CLAIM_EXPORT_CONTINUATION_ = 'continueScheduledClaimVouchers';
var CLAIM_EXPORT_BATCH_SIZE_ = 10;

function claimExportScheduleRead_(config) {
  var raw = PropertiesService.getScriptProperties().getProperty(CLAIM_EXPORT_SCHEDULE_);
  var value = raw ? JSON.parse(raw) : {};
  if (value.ownerScriptId && value.ownerScriptId !== ScriptApp.getScriptId()) {
    throw new Error('This export schedule belongs to another script project. Initialise this copied setup workbook first.');
  }
  if (value.eventId && value.eventId !== config.eventId) throw new Error('This export schedule belongs to another event.');
  return value;
}
function claimExportScheduleSave_(value) {
  PropertiesService.getScriptProperties().setProperty(CLAIM_EXPORT_SCHEDULE_, JSON.stringify(value));
}
function getWeeklyClaimExportSettings() {
  var config = claimConfig_(true);
  var settings = claimExportScheduleRead_(config);
  return {
    enabled: settings.enabled === true, hour: settings.hour === undefined ? 20 : settings.hour,
    timezone: 'Asia/Singapore', day: 'Sunday', lastRun: settings.lastRun || null,
    ownerScriptId: settings.ownerScriptId || null
  };
}
function claimRemoveExportTriggers_(handler) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === handler) ScriptApp.deleteTrigger(trigger);
  });
}
function configureWeeklyClaimExport(enabled, hour) {
  if (typeof enabled !== 'boolean') throw new Error('Choose whether automatic Sunday exports are enabled.');
  hour = hour === undefined || hour === '' ? 20 : Number(hour);
  if (!Number.isInteger(hour) || hour < 18 || hour > 23) throw new Error('Choose a Sunday evening hour from 18 to 23.');
  return claimLock_(function () {
    var config = claimConfig_(true);
    if (enabled && !config.active) throw new Error('Activate the form before enabling automatic exports.');
    var settings = claimExportScheduleRead_(config);
    // Disable first so a trigger-creation failure cannot leave the old schedule active.
    settings.enabled = false;
    settings.ownerScriptId = ScriptApp.getScriptId();
    settings.eventId = config.eventId;
    settings.hour = hour;
    claimExportScheduleSave_(settings);
    claimRemoveExportTriggers_('exportScheduledClaimVouchers');
    claimRemoveExportTriggers_(CLAIM_EXPORT_CONTINUATION_);
    if (enabled) {
      ScriptApp.newTrigger('exportScheduledClaimVouchers').timeBased()
        .onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(hour).inTimezone('Asia/Singapore').everyWeeks(1).create();
      settings.enabled = true;
      claimExportScheduleSave_(settings);
    }
    return getWeeklyClaimExportSettings();
  });
}
function claimScheduledFingerprint_(week) {
  var value = JSON.stringify([week.fileId, week.revision, week.rendered, week.fingerprint]);
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(function (byte) { return ('0' + ((byte + 256) % 256).toString(16)).slice(-2); }).join('');
}
function claimScheduleContinuation_() {
  claimRemoveExportTriggers_(CLAIM_EXPORT_CONTINUATION_);
  ScriptApp.newTrigger(CLAIM_EXPORT_CONTINUATION_).timeBased().after(60000).create();
}
function exportScheduledClaimVouchers() {
  return claimRunScheduledExports_(false);
}
function continueScheduledClaimVouchers() {
  return claimRunScheduledExports_(true);
}
function claimRunScheduledExports_(continuation) {
  // Lock the scheduler job, including its checkpoint, to prevent overlapping timer runs.
  // Each execution handles at most ten people; the form trigger can proceed between executions.
  return claimLock_(function () {
    var config = claimConfig_(true);
    var settings = claimExportScheduleRead_(config);
    if (!settings.enabled) return { status: 'DISABLED' };
    if (!config.active) throw new Error('The event is not active.');
    var store = claimStore_(SpreadsheetApp.openById(config.registerId));
    var currentWeek = ClaimCore.monday(Utilities.formatDate(new Date(), 'Asia/Singapore', 'yyyy-MM-dd'));
    // Pending is saved separately from lastRun. Continuations retain Sunday's week past midnight.
    var state = store.getMeta('ExportRuns', 'scheduled');
    if (!state || !state.pending) {
      if (continuation) return settings.lastRun || { status: 'IDLE' };
      state = { pending: true, week: currentWeek, pass: 1, cursor: '', exported: 0,
        failed: 0, unchanged: 0, startedAt: new Date().toISOString(), lastErrors: [] };
      store.saveMeta('ExportRuns', 'scheduled', state);
    }
    if (state.retryPassPending) {
      state.failed = 0; state.lastErrors = []; delete state.retryPassPending;
    }
    if (!continuation && state.week !== currentWeek) state.nextWeek = currentWeek;
    var records = store.records();
    var people = Array.from(new Set(records.filter(function (record) {
      return record.week === state.week && (record.status !== 'CANCELLED' || !record.cancellation || record.cancellation.pending);
    }).map(function (record) { return record.personKey; }))).sort();
    var remaining = people.filter(function (key) { return key > state.cursor; });
    var batch = remaining.slice(0, CLAIM_EXPORT_BATCH_SIZE_);
    batch.forEach(function (personKey) {
      try {
        var result = claimExportPersonWeek_(config, store, personKey, state.week, { scheduled: true });
        if (result.status === 'EXPORTED') state.exported += 1;
        else state.unchanged += 1;
      } catch (error) {
        state.failed += 1;
        if (state.lastErrors.length < 5) state.lastErrors.push({ personKey: personKey, error: String(error.message || error).slice(0, 300) });
      }
      state.cursor = personKey;
      // A failed checkpoint stops this run; successful PDF fingerprints are saved individually.
      store.saveMeta('ExportRuns', 'scheduled', state);
    });
    if (remaining.length > batch.length) {
      claimScheduleContinuation_();
    } else if (state.failed && state.pass < 3) {
      state.pass += 1; state.cursor = ''; state.retryPassPending = true;
      claimScheduleContinuation_();
    } else {
      state.pending = false;
      state.completedAt = new Date().toISOString();
      claimRemoveExportTriggers_(CLAIM_EXPORT_CONTINUATION_);
    }
    store.saveMeta('ExportRuns', 'scheduled', state);
    settings.lastRun = {
      week: state.week, status: state.pending ? 'RUNNING' : state.failed ? 'PARTIAL' : 'COMPLETE',
      peopleWithClaims: people.length, exported: state.exported, failed: state.failed,
      unchanged: state.unchanged, pass: state.pass, startedAt: state.startedAt,
      completedAt: state.completedAt || null, lastErrors: state.lastErrors
    };
    claimExportScheduleSave_(settings);
    if (!state.pending && state.nextWeek && state.nextWeek !== state.week) {
      store.saveMeta('ExportRuns', 'scheduled', { pending: true, week: state.nextWeek, pass: 1, cursor: '',
        exported: 0, failed: 0, unchanged: 0, startedAt: new Date().toISOString(), lastErrors: [] });
      claimScheduleContinuation_();
    }
    console.log(JSON.stringify(settings.lastRun));
    return settings.lastRun;
  });
}
