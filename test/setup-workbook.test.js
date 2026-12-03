'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const VoucherCore = require('../src/VoucherCore.js');
const { fixture } = require('./helpers/sheets-fake.js');

function environment() {
  const book = fixture().workbook;
  book.sheets.clear(); book.id = 'book-A';
  const properties = new Map(); const effects = []; const menus = [];
  const env = { scriptId: 'script-A', locked: false, failPrepare: false, records: [], prompts: [], alerts: [] };
  const insert = book.insertSheet.bind(book);
  book.insertSheet = name => {
    const sheet = insert(name); sheet.maxRows = 1000;
    const range = sheet.getRange.bind(sheet);
    sheet.getRange = (...args) => {
      const result = range(...args);
      for (const method of ['setFontFamily', 'setFontSize', 'setVerticalAlignment', 'setWrap', 'setNumberFormat', 'setBackground', 'setFontColor', 'setFontWeight']) result[method] = () => result;
      result.clearContent = () => {
        for (let r=0;r<result.rows;r++) for (let c=0;c<result.cols;c++) sheet.cells.delete(`${result.row+r},${result.col+c}`);
        return result;
      };
      result.insertCheckboxes = () => {
        result.setValues(Array.from({length:result.rows},()=>Array(result.cols).fill(false)));
        return result;
      };
      return result;
    };
    for (const method of ['setColumnWidth', 'setColumnWidths', 'setRowHeights', 'setFrozenRows', 'hideColumns']) sheet[method] = () => sheet;
    // Native Sheet.setFrozenRows returns void, so subsequent layout calls cannot chain from it.
    sheet.setFrozenRows = count => { sheet.frozenRows = count; };
    const setRowHeight = sheet.setRowHeight.bind(sheet);
    sheet.setRowHeight = (row, height) => { setRowHeight(row, height); return sheet; };
    sheet.getLastRow = () => Math.max(0, ...[...sheet.cells.keys()].map(key => Number(key.split(',')[0])));
    sheet.getMaxRows = () => sheet.maxRows;
    sheet.insertRowsAfter = (start, count) => { sheet.maxRows += count; return sheet; };
    return sheet;
  };
  book.setActiveSheet = sheet => { book.active = sheet; return sheet; };
  book.toast = (message, title) => effects.push(['toast', title, message]);
  const menu = { addItem(label, handler) { menus.push([label,handler]); return this; }, addSeparator() {return this;}, addToUi() {return this;} };
  const ui = {
    createMenu: () => menu, Button: { OK: 'OK', YES: 'YES', NO: 'NO', CANCEL: 'CANCEL' }, ButtonSet: { OK_CANCEL: 'OK_CANCEL', YES_NO: 'YES_NO', YES_NO_CANCEL: 'YES_NO_CANCEL' },
    prompt(...args) {
      assert.equal(env.locked, false, 'prompts must never hold the lock'); env.prompts.push(args);
      const reply = env.replies.shift();
      return { getSelectedButton: () => reply.button, getResponseText: () => reply.text };
    },
    alert(...args) {
      assert.equal(env.locked, false); env.alerts.push(args);
      if (env.onAlert) env.onAlert(args);
      return env.confirms && env.confirms.length ? env.confirms.shift() : env.confirm || 'NO';
    }
  };
  const context = vm.createContext({
    ClaimCore: require('../src/ClaimCore.js'),
    VoucherCore, console:{log(){},error(){}},
    SpreadsheetApp: { getActiveSpreadsheet: () => book, getUi: () => ui, openById: () => ({}) },
    PropertiesService: {getScriptProperties: () => ({
      getProperty: key => properties.get(key) ?? null,
      setProperty(key,value) {properties.set(key,value); return this;},
      deleteProperty(key) {properties.delete(key); return this;}
    })},
    ScriptApp: {getScriptId: () => env.scriptId},
    LockService: {getScriptLock: () => ({
      waitLock() { assert.equal(env.locked,false,'lock must not be re-entered'); env.locked=true; },
      releaseLock() {env.locked=false;}
    })},
    FormApp: {openById: () => ({getEditUrl: () => 'https://docs.google.com/forms/d/form/edit',getPublishedUrl: () => 'https://docs.google.com/forms/d/form/viewform'})},
    Utilities: {formatDate: () => '2026-11-13 12:00:00'},
    claimStore_: () => ({records: () => env.records})
  });
  vm.runInContext(fs.readFileSync('src/ClaimPipeline.gs','utf8'),context);
  vm.runInContext(fs.readFileSync('src/SetupWorkbook.gs','utf8'),context);
  context.setupClaimPipeline_ = () => {
    assert.equal(env.locked,true); effects.push(['prepare']);
    const existing = context.claimConfig_(false);
    const config = existing || {eventCode:properties.get('PIPELINE_EVENT_CODE'),eventTitle:properties.get('PIPELINE_EVENT_TITLE'),questions:{},active:false};
    config.formId='form';config.registerId='register';config.rootFolderId='folder';
    config.categories=JSON.parse(properties.get('PIPELINE_CATEGORIES') || '[]');
    context.saveClaimConfig_(config);
    if(env.failPrepare) throw new Error('Temporary destination failure');
    return context.claimStatus_(config);
  };
  context.activateClaimPipeline_ = () => {
    assert.equal(env.locked,true);effects.push(['activate']);
    const config=context.claimConfig_(true);config.active=true;context.saveClaimConfig_(config);
    return context.claimStatus_(config);
  };
  context.retryPendingClaimSubmissions = () => {effects.push(['retry']);return env.retryResults || [];};
  context.exportWeeklyClaimVouchers = () => {effects.push(['export']);return env.exportSummary || {week:'2026-11-09',exported:0,failed:0,skipped:0,results:[]};};
  env.init=()=>context.initializeClaimSetupWorkbook();
  env.sheet=()=>book.getSheetByName('KY Setup');
  env.settings=(code='CAMP26',title='Sample Camp')=>{
    env.sheet().getRange('B5:B8').setValues([[code],[title],[''],[false]]);
  };
  return Object.assign(env,{book,properties,effects,menus,context});
}

test('opening adds menu actions without creating resources or configuration',()=>{
  const env=environment();env.context.onOpen();
  assert.deepEqual(env.menus.map(item=>item[1]),['initializeClaimSetupWorkbook','configureClaimCurrencyEvent','prepareClaimEvent','activateClaimEvent','refreshClaimSetup','addClaimForSomeoneEvent','prepareReceiptPrintPackEvent','retryClaimEvent','cancelClaimEvent','correctClaimEvent','regenerateClaimEvent','retryClaimRecoveryEvent','exportClaimEvent','exportPreviousClaimEvent','scheduleClaimEvent']);
  assert.equal(env.properties.size,0);assert.equal(env.book.sheets.size,0);assert.equal(env.effects.length,0);
});
test('initialisation is repeatable and retains edited settings and unrelated tabs',()=>{
  const env=environment();env.book.insertSheet('Finance notes').getRange('A1').setValue('Keep');
  env.init();env.settings();env.init();
  assert.equal(env.sheet().getRange('B5').getValue(),'CAMP26');assert.equal(env.book.sheets.size,4);
  assert.equal(env.book.getSheetByName('Finance notes').getRange('A1').getValue(),'Keep');
  env.sheet().getRange('B33').setValue('');env.init();
  assert.equal(env.sheet().getRange('B33').getValue(),0);
});
test('invalid settings do not create resources or write pipeline properties',()=>{
  for(const [code,title] of [['','Camp'],['bad code','Camp'],['CAMP26','']]){
    const env=environment();env.init();env.settings(code,title);
    assert.equal(env.context.prepareClaimEvent().status,'ERROR');
    assert.equal(env.properties.has('PIPELINE_EVENT_CODE'),false);assert.equal(env.effects.some(call=>call[0]==='prepare'),false);
  }
});
test('preparation applies normalised settings and binds the event to its script',()=>{
  const env=environment();env.init();env.settings(' camp26 ',' Sample Camp ');
  env.sheet().getRange('B7').setValue('https://drive.google.com/drive/folders/event-folder?usp=sharing');
  env.context.prepareClaimEvent();
  assert.equal(env.properties.get('PIPELINE_EVENT_CODE'),'CAMP26');assert.equal(env.properties.get('PIPELINE_PARENT_FOLDER_ID'),'event-folder');
  const config=env.context.claimConfig_(true);assert.equal(config.installationScriptId,'script-A');assert.equal(config.setupWorkbookPrepared,true);
  assert.equal(env.sheet().getRange('B15').getValue(),'Form checks needed');assert.equal(env.locked,false);
});
test('a prepared event cannot be changed into another event through the workbook',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  env.settings('OTHER','Other');assert.equal(env.context.prepareClaimEvent().status,'ERROR');
  assert.equal(env.properties.get('PIPELINE_EVENT_CODE'),'CAMP26');
  assert.equal(env.effects.filter(call=>call[0]==='prepare').length,1);
});
test('activation requires both manual checks and applied settings',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  assert.equal(env.context.activateClaimEvent().status,'ERROR');
  env.sheet().getRange('B11:B12').setValues([[true],[true]]);
  env.sheet().getRange('B8').setValue(true);assert.equal(env.context.activateClaimEvent().status,'ERROR');
  assert.equal(env.effects.some(call=>call[0]==='activate'),false);
  env.context.prepareClaimEvent();env.context.activateClaimEvent();
  assert.equal(env.context.claimConfig_(true).active,true);assert.equal(env.sheet().getRange('B15').getValue(),'Accepting submissions');
});
test('an interrupted preparation cannot be activated until preparation finishes',()=>{
  const env=environment();env.init();env.settings();env.failPrepare=true;
  assert.equal(env.context.prepareClaimEvent().status,'ERROR');
  env.sheet().getRange('B11:B12').setValues([[true],[true]]);
  assert.match(env.context.activateClaimEvent().error,/Preparation is incomplete/);
  env.context.refreshClaimSetup();assert.match(env.sheet().getRange('B15').getValue(),/incomplete/);
  env.failPrepare=false;env.context.prepareClaimEvent();env.context.activateClaimEvent();assert.equal(env.context.claimConfig_(true).active,true);
});
test('copied workbooks cannot prepare, retry, export or use inherited core configuration before initialisation',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  env.book.id='book-B';env.scriptId='script-B';
  for(const action of ['configureClaimCurrencyEvent','prepareClaimEvent','retryClaimEvent','cancelClaimEvent','correctClaimEvent','regenerateClaimEvent','retryClaimRecoveryEvent','exportClaimEvent','exportPreviousClaimEvent','scheduleClaimEvent']) assert.equal(env.context[action]().status,'ERROR');
  assert.throws(()=>env.context.claimConfig_(false),/copied setup workbook/);
  assert.equal(env.effects.filter(call=>['prepare','retry','export'].includes(call[0])).length,1);
});
test('initialising a true copy drops inherited IDs/settings/results without deleting resources or unknown properties',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  const original=env.properties.get('KY_CLAIM_PIPELINE');
  env.book.getSheetByName('KY Results').getRange('A6').setValue('Old claimant result');
  env.properties.set('PERSONAL_SETTING','keep');env.book.id='book-B';env.scriptId='script-B';env.init();
  assert.equal(env.properties.has('KY_CLAIM_PIPELINE'),false);assert.equal(env.properties.get('PERSONAL_SETTING'),'keep');
  assert.equal(env.sheet().getRange('B5').getValue(),'');assert.equal(env.sheet().getRange('B18').getValue(),'');
  assert.equal(env.book.getSheetByName('KY Results').getRange('A6').getValue(),'');
  assert.equal(JSON.parse(original).installationScriptId,'script-A');
  env.settings('SECOND','Second Event');env.context.prepareClaimEvent();assert.equal(env.context.claimConfig_(true).installationScriptId,'script-B');
});
test('the same script cannot reset an event just because worksheet metadata was moved',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();const original=env.properties.get('KY_CLAIM_PIPELINE');
  env.book.id='other-book';assert.equal(env.init().status,'ERROR');assert.equal(env.properties.get('KY_CLAIM_PIPELINE'),original);
});
test('copies without any transferred Script Properties initialise independently',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  env.book.id='book-B';env.scriptId='script-B';env.properties.clear();env.init();
  assert.equal(env.sheet().getRange('B5').getValue(),'');assert.equal(env.properties.get('KY_SETUP_SCRIPT_ID'),'script-B');
});
test('an interrupted initial layout can be rebuilt before any event exists',()=>{
  const env=environment();env.init();env.properties.clear();
  env.sheet().getRange('E4').setValue('BUILDING');env.sheet().getRange('A1').setValue('Partial layout');
  env.init();assert.equal(env.sheet().getRange('A1').getValue(),'KY SPEEDY CLAIMS');assert.equal(env.sheet().getRange('E4').getValue(),'READY');
});
test('unknown event state in a copied workbook is not silently discarded',()=>{
  const env=environment();env.init();env.book.id='book-B';env.scriptId='script-B';env.properties.clear();
  env.properties.set('KY_CLAIM_PIPELINE','{"eventCode":"LOCAL"}');
  assert.equal(env.init().status,'ERROR');assert.equal(env.properties.get('KY_CLAIM_PIPELINE'),' {"eventCode":"LOCAL"}'.trim());
});
test('unowned reserved worksheets and unbound legacy event state are preserved',()=>{
  for(const name of ['KY Setup','KY Results']){
    const env=environment();env.book.insertSheet(name).getRange('A1').setValue('User content');
    assert.equal(env.init().status,'ERROR');assert.equal(env.book.getSheetByName(name).getRange('A1').getValue(),'User content');assert.equal(env.properties.size,0);
  }
  const env=environment();env.properties.set('KY_CLAIM_PIPELINE','{"eventCode":"OLD"}');assert.equal(env.init().status,'ERROR');assert.equal(env.properties.get('KY_CLAIM_PIPELINE'),' {"eventCode":"OLD"}'.trim());
});
test('foreign results collisions block a copied reset before inherited properties are cleared',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();const original=env.properties.get('KY_CLAIM_PIPELINE');
  env.book.getSheetByName('KY Results').getRange('J1').setValue('Other data');env.book.id='book-B';env.scriptId='script-B';
  assert.equal(env.init().status,'ERROR');assert.equal(env.properties.get('KY_CLAIM_PIPELINE'),original);
});
test('PDF results expose links and partial failures with literal text and exact displayed totals',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  env.exportSummary={week:'2026-11-09',exported:1,failed:1,skipped:0,results:[
    {fullName:'=1+1',week:'2026-11-09',status:'EXPORTED',pdfUrl:'https://drive.google.com/file/d/pdf/view',workbookUrl:'https://docs.google.com/spreadsheets/d/week/edit',claimCount:2,totalCents:1975},
    {personKey:'b@example.com',week:'2026-11-09',status:'ERROR',error:'Needs review'}
  ]};
  env.context.exportClaimEvent();const sheet=env.book.getSheetByName('KY Results');
  assert.equal(sheet.cells.get('6,1').value,"'=1+1");assert.equal(sheet.getRange('G6').getValue(),19.75);
  assert.equal(sheet.getRange('D6').getValue(),'https://drive.google.com/file/d/pdf/view');assert.equal(sheet.getRange('H7').getValue(),'Needs review');
  assert.equal(env.book.active,sheet);
});
test('refresh counts canonical processed records and retry reports an empty scan clearly',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  env.records=[{status:'DONE'},{status:'ERROR'},{status:'PENDING'}];env.context.refreshClaimSetup();
  assert.equal(env.sheet().getRange('B24').getValue(),1);assert.equal(env.sheet().getRange('B25').getValue(),2);
  env.context.retryClaimEvent();assert.equal(env.book.getSheetByName('KY Results').getRange('A2').getValue(),'No pending responses found.');
});

test('event category table applies normalised names and letters while rejecting invalid rows before setup',()=>{
  const env=environment();env.init();env.settings();
  const table=env.book.getSheetByName('KY Categories');
  table.getRange('A6:B8').setValues([[' Games ','g'],['',''],['Hospitality','H']]);
  assert.notEqual(env.context.prepareClaimEvent().status,'ERROR');
  assert.deepEqual(JSON.parse(env.properties.get('PIPELINE_CATEGORIES')),[{name:'Games',prefix:'G'},{name:'Hospitality',prefix:'H'}]);
  table.getRange('A9:B9').setValues([['Decor','G']]);
  const before=env.properties.get('PIPELINE_CATEGORIES');
  assert.match(env.context.prepareClaimEvent().error,/different letter/);
  assert.equal(env.properties.get('PIPELINE_CATEGORIES'),before);
  assert.equal(env.effects.filter(call=>call[0]==='prepare').length,1);
  table.getRange('A9:B9').setValues([['Decor','']]);
  assert.match(env.context.prepareClaimEvent().error,/Category letter/);
});

test('activation rejects category edits until applied and active mappings cannot be changed',()=>{
  const env=environment();env.init();env.settings();
  const table=env.book.getSheetByName('KY Categories');table.getRange('A6:B6').setValues([['Games','G']]);
  env.context.prepareClaimEvent();env.sheet().getRange('B11:B12').setValues([[true],[true]]);
  table.getRange('A7:B7').setValues([['Decor','D']]);
  assert.match(env.context.activateClaimEvent().error,/Settings changed/);
  env.context.prepareClaimEvent();assert.notEqual(env.context.activateClaimEvent().status,'ERROR');
  table.getRange('B6').setValue('H');
  assert.match(env.context.prepareClaimEvent().error,/Keep existing/);
  assert.equal(JSON.parse(env.properties.get('PIPELINE_CATEGORIES'))[0].prefix,'G');
});

test('category lists persist on reopen but are cleared in a new event copy',()=>{
  const env=environment();env.init();env.settings();
  env.book.getSheetByName('KY Categories').getRange('A6:B6').setValues([['Games','G']]);
  env.context.prepareClaimEvent();env.init();
  assert.equal(env.book.getSheetByName('KY Categories').getRange('A6').getValue(),'Games');
  env.book.id='book-B';env.scriptId='script-B';env.init();
  assert.equal(env.book.getSheetByName('KY Categories').getRange('A6').getValue(),'');
  assert.equal(env.properties.has('PIPELINE_CATEGORIES'),false);
  env.settings('RETREAT','Retreat');
  env.book.getSheetByName('KY Categories').getRange('A6:B6').setValues([['Transport','T']]);
  env.context.prepareClaimEvent();
  assert.deepEqual(JSON.parse(env.properties.get('PIPELINE_CATEGORIES')),[{name:'Transport',prefix:'T'}]);
});

test('foreign category tables are preserved before a copied installation can reset any properties',()=>{
  const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
  const old=env.properties.get('KY_CLAIM_PIPELINE');
  env.book.getSheetByName('KY Categories').getRange('J1').setValue('User data');
  env.book.id='book-B';env.scriptId='script-B';
  assert.equal(env.init().status,'ERROR');assert.equal(env.properties.get('KY_CLAIM_PIPELINE'),old);
});

test('an interrupted category-table layout is completed by reopening setup',()=>{
  const env=environment();env.init();
  env.book.getSheetByName('KY Categories').getRange('J2').setValue('BUILDING');
  env.settings();assert.match(env.context.prepareClaimEvent().error,/category table is incomplete/);
  env.init();assert.equal(env.book.getSheetByName('KY Categories').getRange('J2').getValue(),'READY');
});

test('status counts cancelled claims separately and includes pending voucher repairs as incomplete', () => {
  const env=environment(); env.init(); env.settings(); env.context.prepareClaimEvent();
  env.records=[{status:'DONE'}, {status:'ERROR'}, {status:'CANCELLED',cancellation:{pending:false}}, {status:'CANCELLED',cancellation:{pending:true}}];
  env.context.refreshClaimSetup();
  assert.equal(env.sheet().getRange('B24').getValue(),1);
  assert.equal(env.sheet().getRange('B25').getValue(),2);
  assert.equal(env.sheet().getRange('B33').getValue(),2);
});

test('cancel menu previews the exact claim, requires a reason and confirmation, then displays the result', () => {
  const env=environment(); env.init(); env.settings(); env.context.prepareClaimEvent();
  env.records=[{id:'r1',receiptNumber:1,reference:'CAMP26-000001',week:'2026-11-09',status:'DONE',weeklyFileId:'week',payload:{fullName:'SAMPLE',amountCents:1250,description:'Printing'}}];
  env.replies=[{button:'OK',text:'000001'},{button:'OK',text:' Wrong amount '}]; env.confirm='YES';
  env.context.cancelClaimSubmission=(number, reason)=>{
    assert.equal(number,1); assert.equal(reason,'Wrong amount');
    const record=env.records[0]; record.status='CANCELLED'; record.cancellation={reason,pending:false}; return record;
  };
  assert.equal(env.context.cancelClaimEvent().status,'CANCELLED');
  assert.match(env.alerts[0][1],/CAMP26-000001\nSAMPLE/);
  assert.match(env.alerts[0][1],/SGD 12.50/); assert.match(env.alerts[0][1],/Wrong amount/);
  const results=env.book.getSheetByName('KY Results');
  assert.equal(results.getRange('C6').getValue(),'CANCELLED');
  assert.equal(results.getRange('H6').getValue(),'Wrong amount');
  assert.match(results.getRange('A2').getValue(),/replace any previously prepared or submitted voucher/);
});

test('cancel menu closes and declined confirmations produce no cancellation', () => {
  for (const replies of [
    [{button:'CANCEL',text:''}],
    [{button:'OK',text:'1'},{button:'CANCEL',text:''}],
    [{button:'OK',text:'1'},{button:'OK',text:'Wrong amount'}]
  ]) {
    const env=environment(); env.init(); env.settings(); env.context.prepareClaimEvent();
    env.records=[{id:'r1',receiptNumber:1,reference:'CAMP26-000001',week:'2026-11-09',status:'DONE',payload:{fullName:'SAMPLE',amountCents:1250,description:'Printing'}}];
    env.replies=replies;
    env.context.cancelClaimSubmission=()=>assert.fail('Must not cancel');
    assert.equal(env.context.cancelClaimEvent().status,'ABORTED');
    assert.equal(env.records[0].status,'DONE');
  }
});

test('cancel menu refuses blank reasons and already-cancelled claims', () => {
  const env=environment(); env.init(); env.settings(); env.context.prepareClaimEvent();
  env.records=[{id:'r1',receiptNumber:1,status:'DONE'}];
  env.replies=[{button:'OK',text:'1'},{button:'OK',text:'  '}];
  assert.match(env.context.cancelClaimEvent().error,/reason/);
  env.records[0].status='CANCELLED'; env.replies=[{button:'OK',text:'1'}];
  assert.match(env.context.cancelClaimEvent().error,/already cancelled/);
  assert.equal(env.alerts.length,0);
});


test('new setup options preserve edited inputs and reject occupied extension rows',()=>{
  const env=environment(); env.init();
  assert.equal(env.sheet().getRange('B38').getValue(),false);
  assert.equal(env.sheet().getRange('B39').getValue(),20);
  env.sheet().getRange('B35:B36').setValues([['MYR'],['0.3']]);
  env.sheet().getRange('B38').setValue(true); env.init();
  assert.equal(env.sheet().getRange('B35').getValue(),'MYR');
  assert.equal(env.sheet().getRange('B38').getValue(),true);
  env.sheet().getRange('E5').setValue(''); env.sheet().getRange('A35').setValue('Unrelated notes');
  assert.equal(env.init().status,'ERROR');
  assert.equal(env.sheet().getRange('A35').getValue(),'Unrelated notes');
});
test('alternate currency validation happens before preparation and rate is saved explicitly',()=>{
  const env=environment();env.init();env.settings();
  env.sheet().getRange('B35:B36').setValues([['MYR'],['']]);
  assert.equal(env.context.prepareClaimEvent().status,'ERROR');
  assert.equal(env.effects.some(effect=>effect[0]==='prepare'),false);
  env.sheet().getRange('B36').setValue('0.3');
  assert.notEqual(env.context.prepareClaimEvent().status,'ERROR');
  assert.equal(env.properties.get('PIPELINE_ALTERNATE_CURRENCY'),'MYR');
  assert.equal(env.properties.get('PIPELINE_EXCHANGE_RATE'),'0.3');
});
test('optional currency setup saves a confirmed IDR draft before event details without preparing resources',()=>{
  const env=environment();env.init();const properties=[...env.properties];
  assert.equal(env.sheet().getRange('B35').getValue(),'');
  assert.equal(env.sheet().getRange('B36').getValue(),'');
  env.confirms=['YES','YES'];env.replies=[{button:'OK',text:' idr '},{button:'OK',text:'0.000080'}];
  const result=env.context.configureClaimCurrencyEvent();
  assert.equal(result.status,'SAVED');
  assert.equal(env.sheet().getRange('B35').getValue(),'IDR');
  assert.equal(env.sheet().getRange('B36').getValue(),'0.00008');
  assert.deepEqual([...env.properties],properties);
  assert.equal(env.effects.some(call=>['prepare','activate'].includes(call[0])),false);
  assert.match(env.alerts[1][1],/1 IDR = 0\.00008 SGD/);
  assert.match(env.effects.at(-1)[2],/Prepare event/);
  env.settings();env.context.prepareClaimEvent();
  assert.equal(env.properties.get('PIPELINE_ALTERNATE_CURRENCY'),'IDR');
  assert.equal(env.properties.get('PIPELINE_EXCHANGE_RATE'),'0.00008');
});
test('SGD-only choice clears only the draft until Prepare applies it',()=>{
  const env=environment();env.init();env.settings();
  env.sheet().getRange('B35:B36').setValues([['MYR'],['0.3']]);env.context.prepareClaimEvent();
  const properties=[...env.properties];const preparations=env.effects.filter(call=>call[0]==='prepare').length;
  env.confirms=['NO','YES'];
  assert.equal(env.context.configureClaimCurrencyEvent().status,'SAVED');
  assert.equal(env.sheet().getRange('B35').getValue(),'');assert.equal(env.sheet().getRange('B36').getValue(),'');
  assert.deepEqual([...env.properties],properties);assert.equal(env.prompts.length,0);
  assert.equal(env.effects.filter(call=>call[0]==='prepare').length,preparations);
  assert.match(env.alerts[1][1],/Use SGD only/);
  env.context.prepareClaimEvent();
  assert.equal(env.properties.get('PIPELINE_ALTERNATE_CURRENCY'),'');assert.equal(env.properties.get('PIPELINE_EXCHANGE_RATE'),'1');
});
test('cancelling any currency setup prompt or declining either preview preserves draft and properties',()=>{
  const cases=[
    {confirms:['CANCEL'],replies:[]},
    {confirms:['YES'],replies:[{button:'CANCEL',text:''}]},
    {confirms:['YES'],replies:[{button:'OK',text:'IDR'},{button:'CANCEL',text:''}]},
    {confirms:['YES','NO'],replies:[{button:'OK',text:'IDR'},{button:'OK',text:'0.00008'}]},
    {confirms:['NO','NO'],replies:[]}
  ];
  for(const choice of cases){
    const env=environment();env.init();env.sheet().getRange('B35:B36').setValues([['MYR'],['0.3']]);
    const properties=[...env.properties];env.confirms=choice.confirms;env.replies=choice.replies;
    assert.equal(env.context.configureClaimCurrencyEvent().status,'ABORTED');
    assert.equal(env.sheet().getRange('B35').getValue(),'MYR');assert.equal(env.sheet().getRange('B36').getValue(),'0.3');
    assert.deepEqual([...env.properties],properties);
    assert.equal(env.effects.some(call=>call[0]==='prepare'),false);
  }
});
test('invalid currency codes and rates never save a partial draft',()=>{
  const cases=[
    ...['','SGD','IDR1','RUPIAH'].map(code=>[{button:'OK',text:code}]),
    ...['','0','-1','1e-4','0.1234567'].map(rate=>[{button:'OK',text:'IDR'},{button:'OK',text:rate}])
  ];
  for(const replies of cases){
    const env=environment();env.init();env.sheet().getRange('B35:B36').setValues([['MYR'],['0.3']]);
    const properties=[...env.properties];env.confirms=['YES'];env.replies=replies;
    assert.equal(env.context.configureClaimCurrencyEvent().status,'ERROR');
    assert.equal(env.sheet().getRange('B35').getValue(),'MYR');assert.equal(env.sheet().getRange('B36').getValue(),'0.3');
    assert.deepEqual([...env.properties],properties);
    assert.equal(env.alerts.length,1);assert.equal(env.effects.some(call=>call[0]==='prepare'),false);
  }
});
test('currency setup refuses stale draft values and a changed workbook binding after confirmation',()=>{
  for(const bindingChanged of [false,true]){
    const env=environment();env.init();env.sheet().getRange('B35:B36').setValues([['MYR'],['0.3']]);
    env.confirms=['YES','YES'];env.replies=[{button:'OK',text:'IDR'},{button:'OK',text:'0.00008'}];
    env.onAlert=args=>{if(args[0]==='Confirm currency setup')env.sheet().getRange(bindingChanged?'E3':'B36').setValue(bindingChanged?'other-script':'0.4');};
    const result=env.context.configureClaimCurrencyEvent();
    assert.equal(result.status,'ERROR');assert.match(result.error,bindingChanged?/copy/:/changed while/);
    assert.equal(env.sheet().getRange('B35').getValue(),'MYR');assert.equal(env.sheet().getRange('B36').getValue(),bindingChanged?'0.3':'0.4');
    assert.equal(env.properties.has('PIPELINE_ALTERNATE_CURRENCY'),false);assert.equal(env.locked,false);
  }
});
test('currency heading upgrade preserves prior option inputs and schedule settings',()=>{
  const env=environment();env.init();env.sheet().getRange('A34:C34').clearContent();
  env.sheet().getRange('B35:B36').setValues([['IDR'],['0.00008']]);env.sheet().getRange('B38:B39').setValues([[true],[21]]);
  assert.notEqual(env.init().status,'ERROR');
  assert.equal(env.sheet().getRange('A34').getValue(),'CURRENCY (OPTIONAL)');
  assert.equal(env.sheet().getRange('B35').getValue(),'IDR');assert.equal(env.sheet().getRange('B36').getValue(),'0.00008');
  assert.equal(env.sheet().getRange('B38').getValue(),true);assert.equal(env.sheet().getRange('B39').getValue(),21);
  assert.match(env.sheet().getRange('C3').getValue(),/Set up currency \(optional\)/);
});
test('foreign row34 notes block reopening and copied reset before inputs or inherited properties change',()=>{
  for(const copied of [false,true]){
    const env=environment();env.init();env.settings();env.context.prepareClaimEvent();
    env.sheet().getRange('C34').setValue('Keep this finance note');const properties=[...env.properties];
    if(copied){env.book.id='book-B';env.scriptId='script-B';}
    assert.match(env.init().error,/Row 34 contains other content/);
    assert.deepEqual([...env.properties],properties);assert.equal(env.sheet().getRange('B5').getValue(),'CAMP26');
    assert.equal(env.sheet().getRange('C34').getValue(),'Keep this finance note');
  }
});
test('previous-week export rejects an unavailable date and cancellation causes no export',()=>{
  const env=environment();env.init();env.settings();env.context.getClaimExportWeeks=()=>['2026-11-02'];
  env.replies=[{button:'OK',text:'2026-10-26'}];
  assert.equal(env.context.exportPreviousClaimEvent().status,'ERROR');
  assert.equal(env.effects.some(effect=>effect[0]==='export'),false);
  env.replies=[{button:'CANCEL',text:''}];
  assert.equal(env.context.exportPreviousClaimEvent().status,'ABORTED');
});
test('schedule applies only explicit valid checkbox/hour settings without nested locks',()=>{
  const env=environment();env.init();env.settings();let applied;
  env.context.configureWeeklyClaimExport=(enabled,hour)=>{assert.equal(env.locked,false);applied={enabled,hour};return applied;};
  env.sheet().getRange('B38').setValue(true);env.sheet().getRange('B39').setValue(20);
  env.context.scheduleClaimEvent();assert.deepEqual(applied,{enabled:true,hour:20});
  env.sheet().getRange('B39').setValue('');applied=null;
  assert.equal(env.context.scheduleClaimEvent().status,'ERROR');assert.equal(applied,null);
});

test('interrupted extension layout resumes its owned rows without treating them as foreign',()=>{
 const env=environment();env.init();env.sheet().getRange('E5').setValue('KY_OPTIONS_BUILDING');
 env.sheet().getRange('A35').setValue('Partial own layout');
 assert.notEqual(env.init().status,'ERROR');assert.equal(env.sheet().getRange('E5').getValue(),'KY_OPTIONS_V1');
});

test('correction accepts multiple invalid fields and previews original and SGD converted amounts before apply',()=>{
 const env=environment();env.init();env.settings();env.confirm='YES';let applied=0;
 env.context.listClaimCorrectionCandidates=()=>[{responseId:'raw1',email:'synthetic@example.com',status:'UNRECORDED',error:'Invalid amount'}];
 env.replies=[{button:'OK',text:'RAW1'},{button:'OK',text:'Amount, Currency'},{button:'OK',text:'50.00'},{button:'OK',text:'MYR'},{button:'OK',text:'Correct original currency'}];
 env.context.previewClaimCorrection=(selector,changes)=>{
  assert.equal(selector,'raw1');assert.equal(changes.amount,'50.00');assert.equal(changes.currency,'MYR');
  return {week:'2026-11-09',affected:[{id:'raw1',before:null,after:{currency:'MYR',originalAmountCents:5000,exchangeRate:'0.3',amountCents:1500}}]};
 };
 env.context.applyClaimCorrection=(plan,reason)=>{assert.equal(env.locked,false);assert.equal(reason,'Correct original currency');applied++;return {state:'DONE'};};
 assert.equal(env.context.correctClaimEvent().state,'DONE');assert.equal(applied,1);
 assert.match(env.alerts[0][1],/MYR 50.00 = SGD 15.00/);
});
test('incomplete response chooser pages beyond twenty and a declined preview never applies',()=>{
 const env=environment();env.init();env.settings();let selected,applied=0;
 env.context.listClaimCorrectionCandidates=()=>Array.from({length:25},(_,i)=>({responseId:'raw'+i,email:'synthetic@example.com',status:'UNRECORDED',error:'Invalid'}));
 env.replies=[{button:'OK',text:'NEXT'},{button:'OK',text:'RAW21'},{button:'OK',text:'Description'},{button:'OK',text:'Corrected'},{button:'OK',text:'Typo'}];
 env.context.previewClaimCorrection=selector=>{selected=selector;return {affected:[]};};
 env.context.applyClaimCorrection=()=>{applied++;};
 assert.equal(env.context.correctClaimEvent().status,'ABORTED');assert.equal(selected,'raw20');assert.equal(applied,0);
 assert.match(env.prompts[1][1],/Page 2 of 2/);
});
test('recovery results summarize large journals and explicitly retain skipped raw errors',()=>{
 const env=environment();env.init();
 const job={id:'job',personKey:'synthetic@example.com',state:'DONE',weeks:['2026-11-09'],records:Array.from({length:80},(_,i)=>({week:'2026-11-09',status:'DONE',weeklyFileId:'week',payload:{amountCents:100,description:'x'.repeat(1000)}})),unrecordedResponses:[{id:'raw-invalid',processable:false,error:'Invalid amount'}]};
 const rows=env.context.claimSetupRecoveryRows_(job);
 assert.equal(rows.length,2);assert.equal(rows[0][5],80);assert.equal(rows[0][6],80);
 assert.ok(JSON.stringify(rows).length<2000);assert.equal(rows[1][2],'NEEDS CORRECTION');
});


test('category receipt R1 is never mistaken for the incomplete-response chooser', () => {
  const env=environment();env.init();env.settings();let selected;
  env.context.listClaimCorrectionCandidates=()=>[{responseId:'raw-other',email:'synthetic@example.com',status:'UNRECORDED',error:'Invalid'}];
  env.replies=[{button:'OK',text:'R1'},{button:'OK',text:'Description'},{button:'OK',text:'Corrected'},{button:'OK',text:'Typo'}];
  env.context.previewClaimCorrection=selector=>{selected=selector;return {affected:[]};};
  assert.equal(env.context.correctClaimEvent().status,'ABORTED');assert.equal(selected,'R1');
  assert.match(env.prompts[0][1],/RAW1/);
});
