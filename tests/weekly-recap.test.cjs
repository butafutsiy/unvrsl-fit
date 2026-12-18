'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../weekly-recap.js'),A=require('../activity-summary.js'),L=require('../unvrsl-level.js');
test('ISO weeks across year boundary',()=>assert.deepEqual(R.bounds('2027-01-01'),{from:'2026-12-28',until:'2027-01-03'}));
test('previous closed week; duplicate and pending sessions excluded; canonical XP',()=>{const s={id:'a',date:'2026-12-01',ended:1,ex:[{set:[{ok:true,r:10},{ok:true,r:8},{ok:false,r:12}]}]},rows=A.completedWorkouts([s,{...s,id:'b',pendingCompletion:true}], [s],{includeWorkload:true,includeSession:true});const m=R.derive(rows,'2026-12-11',{previous:true,level:L});assert.equal(m.workouts,1);assert.equal(m.sets,2);assert.equal(m.xp,L.rankScore(rows,m.end).lifetimeXP);assert.equal(m.tonnage,null);assert.equal(m.records,null);assert.equal(m.closed,true)});
test('current week future and no fabricated plan',()=>{const m=R.derive([{date:'2026-12-11',workload:{sets:3,reps:18},duration:40},{date:'2026-12-12',workload:{sets:8,reps:80}}],'2026-12-11',{level:L});assert.equal(m.workouts,1);assert.equal(m.planned,null);assert.equal(m.calendar.filter(d=>d.future).length,2);assert.equal(m.closed,false)});
test('working weight and estimated max from the same press share a single labeled entry',()=>{
 const name='Жим гантелей сидя',date='2026-02-02',key='["press","per_dumbbell",null,[2],""]';
 const records=[
  {id:JSON.stringify(['s1',key,'estimate']),name,date,kind:'estimate',label:'25,4 → 29,8 кг на гантель'},
  {id:JSON.stringify(['s1',key,'weight']),name,date,kind:'weight',label:'20 → 22 кг на гантель'},
 ];
 assert.equal(R.strengthGroups(records).length,1);
 const markup=R.strengthMarkup(records);
 assert.equal(markup.split(name).length-1,1);
 assert.match(markup,/Расчётный 1ПМ \(оценка\): 25,4 → 29,8 кг на гантель/);
 assert.match(markup,/Рекорд рабочего веса: 20 → 22 кг на гантель/);
 const m={...R.derive([],'2026-02-05'),records};
 assert.match(R.message(m),/Упражнений с прогрессом: 1/);
 assert.equal(R.strengthGroups([...records,{...records[0],id:JSON.stringify(['s2','other setup','estimate'])}]).length,2);
});
test('a same-load repetition record uses the logged set weight, not a stale draft weight',()=>{
 const D=require('../workout-domain.js'),M=require('../strength-monitor.js');
 const exercise={n:'Тяга блока',exerciseId:'cable-test',loadType:'machine_stack',method:'STANDARD',equipmentProfileId:'cable-a',implementCount:1};
 const registry=D.registry([exercise]);
 const mk=(id,date,w,actualWeight,r,extra={})=>({id,date,ended:1,ex:[{...exercise,...extra,set:[{ok:true,w,actualWeight,r,rpe:8}]}]});
 const a=mk('a','2026-03-01',29,32,12),b=mk('b','2026-03-02',29,32,16);
 const sameNameOtherMachine=mk('c','2026-03-03',29,32,18,{equipmentProfileId:'cable-b'});
 const rows=A.completedWorkouts([a,b,sameNameOtherMachine],[],{includeSession:true,includeWorkload:true});
 const m=R.derive(rows,'2026-03-04',{domain:D,registry,monitor:M});
 assert.equal(m.tonnage,32*(16+18));
 assert.deepEqual(m.records.map(r=>[r.sessionId,r.kind,r.from,r.to]),[['b','reps',12,16]]);
 assert.match(R.strengthMarkup(m.records),/Рекорд повторов при том же весе: 32 кг на стеке/);
 assert.equal(b.ex[0].set[0].w,29);
 const legacy=mk('d','2026-03-04',32,null,17);
 const legacyRows=A.completedWorkouts([a,b,legacy],[],{includeSession:true,includeWorkload:true});
 assert.ok(R.derive(legacyRows,'2026-03-04',{domain:D,registry,monitor:M}).records.some(r=>r.sessionId==='d'&&r.to===17));
});
test('shared text uses the actual HUD rank and Russian streak plural; old reports label it current',()=>{
 const progress={level:12,name:'LEGEND',streak:3};
 const current=R.derive([],'2026-12-18',{level:L,progress});
 assert.deepEqual(R.progressMetrics(current),[['12 · LEGEND','Уровень'],['3 недели','Ударный режим']]);
 assert.match(R.message(current),/Ударный режим: 3 недели/);
 const previous=R.derive([],'2026-12-18',{previous:true,level:L,progress:{...progress,streak:11}});
 assert.deepEqual(R.progressMetrics(previous),[['12 · LEGEND','Уровень сейчас'],['11 недель','Ударный режим сейчас']]);
 assert.deepEqual(R.progressMetrics(R.derive([],'2026-12-18')),[]);
});
