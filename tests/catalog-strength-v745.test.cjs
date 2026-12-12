'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const A=require('../workout-domain'),P=require('../exercise-load-policies');
const w={};vm.runInNewContext(fs.readFileSync(require.resolve('../exercise-catalog'),'utf8'),{window:w});
const rows=w.UNVRSL_EXERCISES,reg=A.registry(rows);
test('new movements have distinct media, Russian instructions and explicit load rules',()=>{
  const fresh=rows.filter(e=>e.addedIn===745);
  assert.equal(fresh.length,48);
  for(const e of fresh){
    for(const k of [e.id,e.rawId,e.n,e.sourceName])assert.equal(reg.resolve(k),e,k);
    assert.equal(rows.filter(x=>x.gif===e.gif).length,1,e.id);
    assert.equal(P.definitions[e.id].loadType,e.loadType);
    assert.match(e.coaching.start,/[а-я]/);
    assert.match(e.coaching.sequence[0],/[а-я]/);
    assert.equal(e.coaching.mistakes.length,3);
  }
  assert.equal(reg.resolve('Dead Bug').id,'og:0276');
  assert.match(reg.resolve('og:1325').gif,/0197-/);
});
test('weighted pull-ups keep whole-body and programme estimates separate',()=>{
  const e=reg.resolve('canon:weighted_pullup'),s={ok:true,w:20,r:6,rpe:10};
  assert.equal(A.manualTotalMax(e,20,6,reg,80),120);
  assert.equal(A.manualTotalMax(e,20,6,reg),null);
  assert.equal(A.e1rm(e,s,{bodyWeight:80},reg),24);
  assert.equal(A.e1rm(e,s,{date:'2026-12-10'},reg,[{d:'2026-12-09',w:80},{d:'2026-12-11',w:95}]),24);
  assert.equal(A.tonnage({ex:[{...e,set:[s]}]},reg),120);
});
test('single, reserve, unilateral reps and exclusions',()=>{
  const e=reg.resolve('Жим штанги лёжа');
  assert.equal(A.manualOneRepMax(reg.resolve("canon:weighted_pullup"),20,6,reg,80),24);
  assert.equal(A.manualOneRepMax(e,100,1,reg),100);
  assert.equal(A.manualOneRepMax(e,90,4,reg,null,2),108);
  assert.equal(A.manualOneRepMax(e,90,11,reg,null,2),null);
  assert.equal(A.manualOneRepMax(reg.resolve('og:0078'),50,6,reg),60);
  assert.equal(A.manualOneRepMax(reg.resolve('og:0361'),20,6,reg),24);
  assert.equal(A.manualOneRepMax(reg.resolve('og:0235'),10,6,reg),null);
  for(const extra of [{r:13},{pain:true},{failedAttempt:true},{partial:true},{rpe:10,rir:2}]){
    assert.equal(A.e1rm(e,{ok:true,w:70,r:5,...extra},{},reg),null);
  }
});

test('manual calculator synchronizes RPE/RIR and keeps the existing estimate and limits',()=>{
  const source=fs.readFileSync(require.resolve('../exercise-catalog-ui'),'utf8');
  const start=source.indexOf('  W.syncManualMaximumEffort ='),end=source.indexOf('  W.renderExerciseDetail =',start);
  assert.ok(start>=0&&end>start);
  const fields={manualMaxWeight:{value:'90'},manualMaxReps:{value:'4'},manualRpe:{value:'8'},manualReserve:{value:'0'},manualMaxResult:{textContent:'',dataset:{history:'100'}},manualMaxDelta:{hidden:true,textContent:''},manualMaxMeta:{hidden:true,textContent:''}};
  const W={},D={getElementById:id=>fields[id]};
  vm.runInNewContext(source.slice(start,end),{W,D,A,workoutRegistry:reg});
  const token=encodeURIComponent(reg.resolve('Жим штанги лёжа').id);
  W.syncManualMaximumEffort(token,'rpe');
  assert.equal(fields.manualReserve.value,'2');
  assert.match(fields.manualMaxResult.textContent,/108 кг/);
  assert.equal(fields.manualMaxDelta.textContent,'+8 кг к истории');
  assert.equal(fields.manualMaxDelta.hidden,false);
  assert.equal(fields.manualMaxMeta.textContent,'90 кг × 4 · RPE 8');
  fields.manualReserve.value='1';
  W.syncManualMaximumEffort(token,'rir');
  assert.equal(fields.manualRpe.value,'9');
  assert.match(fields.manualMaxResult.textContent,/105 кг/);
  fields.manualMaxReps.value='12';
  W.calculateExerciseMaximum(token);
  assert.match(fields.manualMaxResult.textContent,/до 12/);
  assert.equal(fields.manualMaxDelta.hidden,true);
  assert.equal(fields.manualMaxMeta.hidden,true);
  fields.manualMaxReps.value='';
  W.calculateExerciseMaximum(token);
  assert.match(fields.manualMaxResult.textContent,/Введи вес/);
});
