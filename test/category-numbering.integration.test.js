'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../src/ClaimCore.js');
const processor = require('../src/ClaimProcessor.js');
const recovery = require('../src/ClaimRecovery.js');
const voucher = require('../src/VoucherCore.js');
const print = require('../src/ReceiptPrintCore.js');
const copy = x => JSON.parse(JSON.stringify(x));
const cfg = { eventCode: 'CAT', eventTitle: 'Synthetic', congregations: ['Youth'], categories: [{name:'Games',prefix:'G'},{name:'Hospitality',prefix:'H'}] };
function raw(id, category='Games', email='person@example.com', date='2026-12-03') {
  return {id,email,fullName:'Synthetic Person',paymentDetails:'TEST ONLY',submittedAt:date+'T03:00:00Z',localSubmittedDate:date,
    purchaseDate:'2026-11-01',description:'Synthetic item',congregation:'Youth',amount:'10.00',fileIds:['file-'+id],category,receiptType:'E-receipt'};
}
function env() {
  const rows = new Map(), meta = new Map(), renders=[]; let fail=false;
  const store={records:()=>copy([...rows.values()]),saveRecord:r=>rows.set(r.id,copy(r)),
    getMeta:(n,k)=>meta.has(n+k)?copy(meta.get(n+k)):null,saveMeta:(n,k,v)=>meta.set(n+k,copy(v))};
  const ports={ensurePerson:()=>({folderId:'folder'}),ensureWeek:r=>({fileId:'book-'+r.week}),fileReceipt:r=>'https://example.com/'+r.id,
    renderWeek(w,p){ if(fail){fail=false;throw new Error('Synthetic interruption');} renders.push(copy(p)); },rebuildCancelledWeek(){},
    regeneratePerson(job){job.records.forEach(r=>{r.status='DONE';r.receiptsReady=true;store.saveRecord(r);});}};
  return {rows,store,ports,renders,process:r=>processor.process(r,cfg,store,ports),fail(){fail=true;}};
}
test('category counters span claimants and weeks while internal references remain unique',()=>{
  const e=env(), a=e.process(raw('a')), b=e.process(raw('b')), c=e.process(raw('c','Hospitality')),d=e.process(raw('d','Games','other@example.com','2026-12-10'));
  assert.deepEqual([a,b,c,d].map(r=>r.receiptLabel),['G1','G2','H1','G3']);
  assert.deepEqual([a,b,c,d].map(r=>r.receiptNumber),[1,2,3,4]);
  assert.equal(new Set([a,b,c,d].map(r=>r.reference)).size,4);
  const payload=core.weeklyPayload(e.store.records(),a,cfg);
  assert.deepEqual(voucher.plan(payload).rows.map(r=>r[0]),['G1','G2','H1']);
});
test('interrupted filing reserves the category number once and cancellation never recycles it',()=>{
  const e=env(); e.fail(); assert.throws(()=>e.process(raw('a')),/interruption/);
  assert.equal(e.rows.get('a').receiptLabel,'G1');
  assert.equal(e.process(raw('b')).receiptLabel,'G2');
  assert.equal(e.process({id:'a'}).receiptLabel,'G1');
  processor.cancel('a','Duplicate expense','',cfg,e.store,e.ports);
  assert.equal(e.process(raw('c')).receiptLabel,'G3');
  assert.equal(e.rows.get('a').receiptLabel,'G1');
});
test('legacy category records are not relabelled and no-category events keep numeric vouchers',()=>{
  const e=env(); const old=core.normalize(raw('old'),cfg); Object.assign(old,{receiptNumber:8,reference:'CAT-000008',status:'DONE',receiptsReady:true});e.store.saveRecord(old);
  assert.equal(e.process(raw('new')).receiptLabel,'G1');
  assert.equal(e.rows.get('old').receiptLabel,undefined);
  const e2=env(), config={...cfg,categories:[]};const r=raw('plain');delete r.category;
  const saved=processor.process(r,config,e2.store,e2.ports);
  assert.equal(saved.receiptLabel,undefined);
  assert.equal(core.weeklyPayload(e2.store.records(),saved,config).claims[0].receiptNumber,1);
});
test('category correction preserves assigned label and keeps old prefix reserved',()=>{
  const e=env();e.process(raw('a'));
  const plan=recovery.preview(e.store.records(),'G1',{category:'Hospitality'},cfg);
  const job=recovery.createCorrection(plan,'Wrong category',cfg,e.store,'correction','2026-12-03T04:00:00Z');
  recovery.resume(job,cfg,e.store,e.ports);
  assert.equal(e.rows.get('a').payload.category,'Hospitality');assert.equal(e.rows.get('a').receiptLabel,'G1');
  assert.equal(e.process(raw('b')).receiptLabel,'G2');assert.equal(e.process(raw('c','Hospitality')).receiptLabel,'H1');
});
test('new correction import rechecks category reservations after another claimant files',()=>{
  const e=env(), input=raw('rejected');
  const plan=recovery.preview(e.store.records(),'rejected',{description:'Reviewed'},cfg,input);
  assert.equal(e.rows.size,0);
  const job=recovery.createCorrection(plan,'Reviewed rejected form',cfg,e.store,'import','2026-12-03T04:00:00Z');
  assert.equal(e.process(raw('other','Games','other@example.com')).receiptLabel,'G1');
  recovery.resume(job,cfg,e.store,e.ports);
  assert.equal(e.rows.get('rejected').receiptLabel,'G2');assert.equal(e.rows.get('rejected').receiptNumber,2);
  assert.equal(recovery.resume(job,cfg,e.store,e.ports).state,'DONE');
});
test('regeneration imports allocate against current ledger after another claimant files',()=>{
  const e=env(), inputs=[raw('a'),raw('b','Hospitality'),raw('c')];
  const plan=recovery.regenerationPreview([], 'person@example.com',inputs,cfg);
  const job=recovery.createRegeneration(plan,cfg,e.store,inputs,'regen','2026-12-03T04:00:00Z');
  e.process(raw('other','Games','other@example.com'));
  recovery.resume(job,cfg,e.store,e.ports);
  assert.deepEqual(['a','b','c'].map(id=>e.rows.get(id).receiptLabel),['G2','H1','G3']);
});
test('receipt packs preserve category number alongside canonical reference and chronological ordering',()=>{
  const e=env();const a=e.process(raw('a','Hospitality')),b=e.process(raw('b'));
  const plan=print.plan([b,a],{}, {week:'2026-11-30'},cfg);
  assert.deepEqual(plan.entries.map(x=>x.id),['a','b']);
  assert.deepEqual(plan.entries.map(x=>x.receiptLabel),['H1','G1']);
  assert.deepEqual(plan.entries.map(x=>x.reference),[a.reference,b.reference]);
});
test('duplicate or corrupt persisted category labels stop allocation before file effects',()=>{
  for(const label of ['G0','G01','g1','G9007199254740992','G1.5','G-1','']){
    const e=env(),r=e.process(raw('a'));r.receiptLabel=label;e.store.saveRecord(r);
    assert.throws(()=>e.process(raw('b')),undefined,'accepted corrupt label '+JSON.stringify(label));
  }
  const e=env();e.process(raw('a'));const b=e.process(raw('b'));b.receiptLabel='G1';e.store.saveRecord(b);
  assert.throws(()=>e.process(raw('c')));
});

test('category sequence uses the highest saved suffix and handles exhaustion independently',()=>{
  const e=env(),r=e.process(raw('a'));r.receiptLabel='G7';r.status='CANCELLED';r.payload.category='Hospitality';r.payload.categoryPrefix='H';e.store.saveRecord(r);
  assert.equal(e.process(raw('b')).receiptLabel,'G8');
  const b=e.rows.get('b');b.receiptLabel='G'+Number.MAX_SAFE_INTEGER;e.store.saveRecord(b);
  assert.throws(()=>e.process(raw('c')),/exhausted/);
  assert.equal(e.process(raw('h','Hospitality')).receiptLabel,'H1');
});
test('voucher allows distinct legacy/category numbers and rejects duplicate or malformed category numbers',()=>{
  const payload=voucher.sample(3);payload.claims[0].receiptNumber=1;payload.claims[1].receiptNumber='G1';payload.claims[2].receiptNumber='H1';
  assert.deepEqual(voucher.plan(payload).rows.map(r=>r[0]),[1,'G1','H1']);
  payload.claims[2].receiptNumber='G1';assert.throws(()=>voucher.plan(payload),/Duplicate/);
  for(const label of ['G01','G0','g1','G9007199254740992']){payload.claims[2].receiptNumber=label;assert.throws(()=>voucher.plan(payload),/receipt number/);}
});
