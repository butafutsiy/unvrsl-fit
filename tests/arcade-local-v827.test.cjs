'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../arcade-domain.js'),W=require('../workout-domain.js'),registry=W.registry([]);
const raw={id:'p',name:'Test',weeks:Array.from({length:8},(_,i)=>({days:[{id:'a'+(i+1),name:'A',date:'2026-01-01',ex:[{n:'Жим',sets:[{w:100,r:8},{w:100,r:8}]}]},{id:'b'+(i+1),name:'B',ex:[{n:'Присед',sets:[{w:100,r:8}]}]}]}))};
const plan=A.normalizeProgram(raw);
const session=(id,d='a1',w=1,extra={})=>({id,programId:'p',programDayId:d,w,date:'2026-12-23',ended:Date.now(),userId:'qa',ex:[{n:'Жим',method:'STANDARD',loadType:'external_total',set:[{ok:true,w:90,r:8,targetRepMin:8,targetRepMax:10}]}],...extra});
const ticket=(id,d='a1',n=1,extra={})=>({sessionId:id,owner:'qa',planKey:'p',planId:'p',kind:'program',dayId:d,weekNumber:n,...extra});
const opts={domain:W,registry,owner:'qa'};
test('zero Arcade credit always starts W1, independent of old Classic sessions, dates and progress',()=>{
 const classic=[session('old1'),session('old8','a8',8)];
 const m=A.deriveLocal(plan,{}, {today:'2026-12-23',sessions:classic,selectedIndex:7,anchorDate:'2026-01-01'});
 assert.equal(m.week.n,1);assert.equal(m.week.completed,0);assert.equal(m.completedWeeks,0);assert.equal(m.nextWeekOpen,false);
 assert.equal(A.completedArcadeRecord(null,classic[0],opts),null);
});
test('receipt must match owner, exact workout id, program, day and week, and saved valid result',()=>{
 const s=session('arcade');
 assert.equal(A.completedArcadeRecord(ticket('different'),s,opts),null);
 assert.equal(A.completedArcadeRecord(ticket('arcade','b1'),s,opts),null);
 assert.equal(A.completedArcadeRecord(ticket('arcade','a1',1,{owner:'other'}),s,opts),null);
 assert.equal(A.completedArcadeRecord(ticket('arcade'),{...s,pendingCompletion:true},opts),null);
 assert.equal(A.completedArcadeRecord(ticket('arcade'),{...s,userId:'other'},opts),null);
 assert.equal(A.completedArcadeRecord(ticket('arcade'),{...s,ex:[{...s.ex[0],set:[{w:90,r:8,ok:false}]}]},opts),null);
 const record=A.completedArcadeRecord(ticket('arcade'),s,opts);assert.equal(record.dayId,'a1');assert.equal(record.work,1);assert.equal(record.sessionId,'arcade');assert.ok(!('ex' in record));
});
test('credit counts once, next week only opens from real local records, no false skipped credit',()=>{
 const a=A.completedArcadeRecord(ticket('a'),session('a'),opts),b=A.completedArcadeRecord(ticket('b','b1'),session('b','b1'),opts);
 const first=A.deriveLocal(plan,{records:[a,a]}, {today:'2026-12-23'});
 assert.equal(first.week.completed,1);assert.equal(first.nextWeekOpen,false);
 const later=A.deriveLocal(plan,{records:[a]}, {today:'2026-12-31'});
 assert.equal(later.current,0);assert.equal(later.nextWeekOpen,true);assert.equal(later.completedWeeks,0);
 const skipped=A.deriveLocal(plan,{records:[a],closedWeeks:[1]}, {today:'2026-12-31'});
 assert.equal(skipped.week.n,2);assert.equal(skipped.completedWeeks,0);assert.equal(skipped.weeks[0].completed,1);
 const passed=A.deriveLocal(plan,{records:[a,b]}, {today:'2026-12-23'});
 assert.equal(passed.week.complete,true);assert.equal(passed.nextWeekOpen,true);
 const advanced=A.deriveLocal(plan,{records:[a,b],closedWeeks:[1]}, {today:'2026-12-23'});
 assert.equal(advanced.week.n,2);assert.equal(advanced.completedWeeks,1);
});
test('local campaign receipt is separate from application state; canonical training engine has one explicit entry',()=>{
 const ui=fs.readFileSync('arcade-ui.js','utf8'),te=fs.readFileSync('training-engine.js','utf8');
 assert.match(ui,/unvrsl-arcade-ledger-v2/);assert.match(ui,/localStorage\.setItem\(gameKey\(\)/);
 assert.match(ui,/deriveLocal\(p\.plan,trackFor\(p\)/);
 assert.match(te,/trainingRequestArcadeStartV827=requestArcadeStart/);
 assert.match(te,/captureStarted\(cur,p\.arcadeTicket\)/);
 assert.doesNotMatch(te,/cur\.arcadeTicket\s*=/);
});
