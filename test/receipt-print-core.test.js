'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/ReceiptPrintCore.js');
const week = '2026-11-30', config = {eventCode:'SYNTHETIC',eventTitle:'Synthetic event'};
function record(number=2, changes={}) {
  return Object.assign({id:'r'+number,receiptNumber:number,reference:'SYNTHETIC-'+String(number).padStart(6,'0'),week,personKey:'person'+number+'@example.com',status:'DONE',receiptsReady:true,
    payload:{fullName:'Synthetic same name',email:'person'+number+'@example.com',paymentDetails:'SECRET PAYMENT',receiptType:'E-receipt',receiptFileId:'source'+number}},changes);
}
function hardcopy(changes={}) { const r=record();r.payload.receiptType='Hardcopy';return Object.assign(r,changes); }
function plan(records=[record()], handling={}, selection={week}) {return Core.plan(records,handling,selection,config);}
function rendered() {return {pageCount:1,pages:[{widthMm:210,heightMm:297}],sources:[{id:'r2',fileId:'source2',pageCount:1}],mappings:[{id:'r2',sourceFileId:'source2',sourcePage:1,sourcePageCount:1,fragment:1,fragmentCount:1,outputPage:1,rotation:0,scale:1,bounds:{xMm:10,yMm:20,widthMm:80,heightMm:120}}]};}

test('eligibility distinguishes electronic, physical and explicitly labelled backups',()=>{
  assert.equal(Core.eligibility(record(),{}).mode,'receipt');
  for(const possession of ['No','Unknown',undefined]) assert.equal(Core.eligibility(hardcopy(),{physicalOriginalReceived:possession}).mode,'review');
  assert.equal(Core.eligibility(hardcopy(),{includeBackup:true,backupReason:'Original missing'}).backup,true);
  assert.equal(Core.eligibility(hardcopy(),{includeBackup:true}).eligible,false);
  const held=Core.eligibility(hardcopy(),{physicalOriginalReceived:'Yes',includeBackup:true,backupReason:'Requested'});
  assert.equal(held.mode,'physical');assert.equal(held.backup,false);
});
test('overrides cannot include cancellation, incomplete processing or recovery blocks',()=>{
  for(const changes of [{status:'CANCELLED'},{status:'ERROR'},{receiptsReady:false},{correctionPending:'job'},{regenerationPending:'job'},{cancellation:{pending:true}}]) {
    assert.equal(Core.eligibility(hardcopy(changes),{physicalOriginalReceived:'Yes',includeBackup:true,backupReason:'Override'}).eligible,false);
  }
  assert.equal(Core.eligibility(record(),{exclude:true}).mode,'excluded');
});
test('legacy origin is reviewed and never inferred from MIME or possession',()=>{
  const r=record();delete r.payload.receiptType;r.payload.mimeType='application/pdf';
  assert.equal(Core.eligibility(r,{physicalOriginalReceived:'Yes'}).mode,'review');
  assert.equal(Core.eligibility(r,{receiptType:'E-receipt'}).mode,'receipt');
});
test('handling updates retain auditable reasons without mutating financial claims',()=>{
  const r=hardcopy(),before=JSON.stringify(r),at='2026-12-03T01:00:00.000Z';
  const h=Core.updateHandling(r,{}, {physicalOriginalReceived:'No',includeBackup:true,widthMm:85,rotation:90},' Missing original ',at);
  assert.equal(h.backupReason,'Missing original');assert.equal(h.audit.length,1);assert.equal(h.audit[0].at,at);assert.equal(h.audit[0].reason,'Missing original');
  const next=Core.updateHandling(r,h,{physicalOriginalReceived:'Yes'},'Original arrived',at);
  assert.equal(h.audit.length,1);assert.equal(next.audit.length,2);assert.equal(Core.eligibility(r,next).mode,'physical');assert.equal(JSON.stringify(r),before);
});
test('handling rejects invalid dimensions, unreviewed labels, arbitrary fields and unsafe audit size',()=>{
  for(const changes of [{widthMm:19},{widthMm:298},{widthMm:Infinity},{rotation:45},{exclude:'true'},{physicalOriginalReceived:'Maybe'},{receiptType:'PDF'},{audit:[]},{backupReason:'Forged'},{label:{xMm:1,yMm:1,widthMm:20,heightMm:5}},{label:{xMm:295,yMm:1,widthMm:20,heightMm:5,reviewed:true}}]) assert.throws(()=>Core.updateHandling(record(),{},changes,'Review','2026-12-03T01:00:00Z'));
  assert.throws(()=>Core.updateHandling(record(),{}, {widthMm:80},'','invalid'));
  assert.throws(()=>Core.updateHandling(record(),{audit:[{reason:'x'.repeat(45000)}]},{widthMm:80},'Review','2026-12-03T01:00:00Z'));
  const label={xMm:10,yMm:1,widthMm:40,heightMm:6,reviewed:true};
  assert.deepEqual(Core.updateHandling(record(),{}, {label},'Blank margin checked','2026-12-03T01:00:00Z').label,label);
  assert.throws(()=>Core.updateHandling(record(),{}, {widthMm:80},'Review','2026-02-30T01:00:00Z'));
});
test('full-size A4 image width is explicit while normal receipt width stays 80 mm',()=>{
  for(const widthMm of [210,297]) {
    const h=Core.updateHandling(record(),{}, {widthMm},'A4 scan at original size','2026-12-03T01:00:00Z');
    assert.equal(h.widthMm,widthMm);assert.equal(plan([record()],{r2:h}).entries[0].widthMm,widthMm);
  }
  assert.equal(plan().entries[0].widthMm,80);
  assert.throws(()=>Core.updateHandling(record(),{}, {widthMm:298},'Too wide','2026-12-03T01:00:00Z'));
});
test('plan retains canonical numeric order, gaps and private data stays out of entry labels',()=>{
  const p=plan([record(11),record(2),record(10)]);
  assert.deepEqual(p.entries.map(e=>e.receiptNumber),[2,10,11]);assert.equal(p.entries[0].reference,'SYNTHETIC-000002');
  assert.equal(JSON.stringify(p.entries).includes('SECRET PAYMENT'),false);assert.equal(JSON.stringify(p.entries).includes('@example.com'),false);
  assert.equal(p.entries[0].widthMm,80);assert.equal(p.entries[0].scaleMode,'actual-size');
});
test('plan reserves physical slots without supplying backup file pointers',()=>{
  const r=hardcopy();r.receiptCopyId='filed';const p=plan([r],{r2:{physicalOriginalReceived:'Yes',includeBackup:true,backupReason:'Override'}});
  assert.equal(p.entries[0].mode,'physical');assert.ok(!p.entries[0].receiptFileId);assert.equal(p.entries[0].slotWidthMm,80);assert.equal(p.entries[0].slotHeightMm,120);
});
test('selection records every scoped exclusion and rejects explicitly selected invalid entries',()=>{
  const rows=[record(2),record(10,{status:'CANCELLED'}),record(11,{status:'ERROR'})];
  const p=plan(rows,{}, {week,selectedIds:['r2']});assert.equal(p.entries.length,1);assert.equal(p.exclusions.length,2);
  assert.throws(()=>plan(rows,{}, {week,selectedIds:['r10']}),/SYNTHETIC-000010/);
  assert.throws(()=>plan(rows,{}, {week,selectedIds:['unknown']}));
  assert.throws(()=>plan(rows,{}, {week,excludedIds:['r2']}),/reason/i);
  assert.equal(plan(rows,{}, {week,excludedIds:['r2'],exclusionReasons:{r2:'Not reimbursed this pack'}}).exclusions.find(e=>e.id==='r2').reason,'Not reimbursed this pack');
  assert.equal(plan(rows,{}, {week,personKeys:[]}).entries.length,1);
  assert.equal(plan(rows,{}, {week,selectedIds:[]}).entries.length,0);
});
test('scope, bounds, duplicate ledger identities and unsafe source pointers fail clearly',()=>{
  assert.throws(()=>plan([record()],{}, {week:'2026-12-01'}));
  assert.throws(()=>plan([record(),record()]));
  assert.throws(()=>plan([record(2),record(2,{id:'other'})]));
  assert.throws(()=>plan(Array.from({length:21},(_,i)=>record(i+1))));
  const r=record();delete r.payload.receiptFileId;assert.throws(()=>plan([r]),/SYNTHETIC-000002/);
});
test('fingerprints are deterministic and detect canonical, source and handling changes',()=>{
  const r=record(),sel={week};const original=Core.fingerprint([r],{},sel,config);
  assert.equal(Core.fingerprint([r],{},sel,{eventTitle:config.eventTitle,eventCode:config.eventCode}),original);
  for(const change of [x=>x.status='CANCELLED',x=>x.receiptCopyId='new',x=>x.payload.paymentDetails='corrected']) {
    const changed=JSON.parse(JSON.stringify(r));change(changed);assert.notEqual(Core.fingerprint([changed],{},sel,config),original);
  }
  assert.notEqual(Core.fingerprint([r],{r2:{physicalOriginalReceived:'Yes'}},sel,config),original);
});
test('mapping validation preserves every source page and fragment in order',()=>{
  const out=rendered();assert.equal(Core.validateMappings(plan(),out),true);
  out.sources[0].pageCount=2;out.mappings[0].sourcePageCount=2;
  out.mappings.push({...out.mappings[0],sourcePage:2});assert.equal(Core.validateMappings(plan(),out),true);
  out.mappings.splice(0,1);assert.throws(()=>Core.validateMappings(plan(),out),/r2|SYNTHETIC/);
  const fragments=rendered();fragments.mappings[0].fragmentCount=2;fragments.mappings.push({...fragments.mappings[0],fragment:2});assert.equal(Core.validateMappings(plan(),fragments),true);
  fragments.mappings.reverse();assert.throws(()=>Core.validateMappings(plan(),fragments));
});
test('mapping validator rejects missing, duplicate, foreign, mis-sized and out-of-bounds output',()=>{
  const mutations=[o=>o.mappings=[],o=>o.mappings.push({...o.mappings[0]}),o=>o.mappings[0].id='other',o=>o.mappings[0].sourceFileId='wrong',o=>o.sources[0].fileId='wrong',o=>o.mappings[0].sourcePageCount=2,o=>o.pages[0].widthMm=200,o=>o.mappings[0].bounds.widthMm=1000,o=>o.mappings[0].outputPage=2,o=>o.pageCount=81,o=>o.sources[0].pageCount=41];
  for(const mutate of mutations) {const out=rendered();mutate(out);assert.throws(()=>Core.validateMappings(plan(),out));}
  const landscape=rendered();landscape.pages[0]={widthMm:297,heightMm:210};assert.equal(Core.validateMappings(plan(),landscape),true);
});
test('physical mapping is exactly one slot and cannot smuggle a backup source',()=>{
  const p=plan([hardcopy()],{r2:{physicalOriginalReceived:'Yes'}}),out=rendered();out.sources=[];out.mappings[0]={id:'r2',sourcePage:0,fragment:1,fragmentCount:1,outputPage:1,rotation:0,scale:1,bounds:{xMm:10,yMm:20,widthMm:80,heightMm:120}};
  assert.equal(Core.validateMappings(p,out),true);out.sources=[{id:'r2',fileId:'source2',pageCount:1}];assert.throws(()=>Core.validateMappings(p,out));
});
test('mapping requires reviewed actual scale, rotation and image millimetre width',()=>{
  const p=JSON.parse(JSON.stringify(plan()));p.entries[0].mime='image/png';
  assert.equal(Core.validateMappings(p,rendered()),true);
  for(const mutate of [o=>delete o.mappings[0].scale,o=>o.mappings[0].scale=.5,o=>o.mappings[0].rotation=45,o=>o.mappings[0].rotation=90,o=>o.mappings[0].bounds.widthMm=79]) {
    const out=rendered();mutate(out);assert.throws(()=>Core.validateMappings(p,out));
  }
});
test('PDF mappings require natural geometry and preserve crop size, UserUnit and combined rotation',()=>{
  const p=JSON.parse(JSON.stringify(plan()));p.entries[0].mime='application/pdf';
  const out=rendered(),m=out.mappings[0];m.cropBox={x:10,y:15,width:80*72/25.4,height:120*72/25.4};m.userUnit=1;m.intrinsicRotation=0;
  assert.equal(Core.validateMappings(p,out),true);
  for(const mutate of [o=>delete o.mappings[0].cropBox,o=>delete o.mappings[0].userUnit,o=>o.mappings[0].userUnit=2,o=>o.mappings[0].intrinsicRotation=45,o=>o.mappings[0].bounds.heightMm=119]) {
    const changed=JSON.parse(JSON.stringify(out));mutate(changed);assert.throws(()=>Core.validateMappings(p,changed));
  }
  m.intrinsicRotation=90;m.bounds.widthMm=120;m.bounds.heightMm=80;assert.equal(Core.validateMappings(p,out),true);
  m.userUnit=2;m.cropBox.width/=2;m.cropBox.height/=2;assert.equal(Core.validateMappings(p,out),true);
});
test('A4 rounded point dimensions are accepted without loosening rectangle geometry',()=>{
  const out=rendered();out.pages[0]={widthMm:595*25.4/72,heightMm:842*25.4/72};assert.equal(Core.validateMappings(plan(),out),true);
  out.pages[0].heightMm=297.31;assert.throws(()=>Core.validateMappings(plan(),out));
});
