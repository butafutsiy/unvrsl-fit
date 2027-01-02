'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const A=require('../workout-domain'),S=require('../strength-analytics');
const reg=A.registry([{id:'bench',n:'Bench',type:'compound',loadType:'external_total'}]);
const set=(w,r=5,rpe=9,extra={})=>({w,r,rpe,ok:true,targetRepMin:6,targetRepMax:8,targetRpeMin:7,targetRpeMax:8,...extra});
const ex=(sets,extra={})=>({exerciseId:'bench',n:'Bench',set:sets,...extra});
const past=(id,date,w,r,rpe,extra={},extraEx={})=>({id,date,ended:1,ex:[ex([set(w,r,rpe)],extraEx)],...extra});
const now=(extra={},s={})=>({id:'now',date:'2026-11-20',ex:[ex([set(100,'','',{ok:false,...s})])],...extra});
const rec=(n,h,index=0)=>A.recommend(n.ex[0],n.ex[0].set[index],n,h,reg);
const heavy=past('heavy','2026-11-01',100,5,9),light=past('light','2026-11-05',75,6,9,{dayRole:'Light'}),
 low=past('low','2026-11-09',70,6,9,{programWeekIntensityMin:60,programWeekIntensityMax:65}),
 recovery=past('recovery','2026-11-12',65,6,9,{phase:'recovery'}),
 ready=past('ready','2026-11-15',75,5,9,{trainingReadinessDone:true,readinessAdjusted:true,readiness:{factor:.95}});
const history=[heavy,light,low,recovery,ready];
test('light days, low prescriptions, recovery and readiness reductions cannot replace ordinary strength or working load',()=>{
 const n=now(),before=rec(n,[heavy]),after=rec(n,history);
 assert.equal(before.currentOneRepMax,120);
 assert.equal(after.currentOneRepMax,before.currentOneRepMax);
 assert.equal(after.previous,100);
 assert.equal(after.weight,before.weight);
 assert.equal(after.strength.currentSessionCount,1);
});
test('light data stay visible in the graph without lowering current strength summary',()=>{
 const [row]=S.build(history,reg,[],A,{now:new Date('2026-11-20T12:00:00')});
 assert.equal(row.points.length,5);assert.equal(row.currentStrength.estimate,120);
 assert.equal(row.currentStrength.sessionCount,1);
 assert.equal(row.last.maxWeight,75);
});
test('a different equipment profile cannot replace the original strength baseline',()=>{
 const wrong=past('wrong','2026-11-18',40,5,9,{}, {equipmentProfileId:'other'});
 assert.equal(rec(now(),[...history,wrong]).currentOneRepMax,120);
 assert.equal(rec(now(),[...history,wrong]).previous,100);
});
test('actual maximal single is not a projected 103.3 percent single',()=>{
 assert.equal(A.e1rm(ex([]),set(150,1,10),{},reg),150);
 assert.equal(A.strengthEvidence(150,1,10).estimate,150);
 assert.equal(A.estimateMaxFromSet(set(150,1,10)),150);
 assert.equal(S.estimate(150,1,'external_total',10),150);
});
test('weekly midpoint substantially beyond compatible effort corridor is clamped',()=>{
 const n=now({programWeekIntensityMin:75,programWeekIntensityMax:85},{targetRepMin:8,targetRepMax:10});
 const r=rec(n,[heavy]);assert.equal(r.raw,90);assert.equal(r.weight,90);
 assert.ok(r.reasonCodes.includes('WEEKLY_EFFORT_CLAMP'));
});
test('generic pain report blocks application of a next-set recommendation',()=>{
 const n=now();n.ex[0].set=[set(100,5,9,{pain:true}),set(100,'','',{ok:false})];
 const r=rec(n,[heavy],1);assert.equal(r.nextSetSuggestion.action,'stop');assert.equal(r.canApply,false);
 assert.equal(A.applyAuto(n.ex[0].set[1],r),false);
});
test('live auto refreshes the immediate next set, preserving manual and completed weights',()=>{
 const n=now();n.ex[0].programWeightMode='adaptive';
 const auto={ok:false,weightMode:'auto',weightSource:'auto',autoInitialApplied:true};
 n.ex[0].set=[set(100,4,10),set(100,'','',auto),set(100,'','',auto),
 set(100,'','',{...auto,weightSource:'manual',manualOverride:true})];
 const c={WorkoutDomain:A,workoutRegistry:reg,st:{current:n,sessions:[heavy],exerciseWeightProfiles:{}},save(){},addEventListener(){}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../training-load-model.js'),'utf8'),c);
 c.trainingLoadModel292.run();
 assert.deepEqual(n.ex[0].set.map(s=>s.w),[100,95,100,100]);
 c.trainingLoadModel292.run();assert.deepEqual(n.ex[0].set.map(s=>s.w),[100,95,100,100]);
});

test('prolonged absence temporarily reduces starting load without changing the historical strength',()=>{
 const n=now({date:'2027-01-15'}),r=rec(n,[heavy]);
 assert.equal(r.returnPlan.factor,.90);assert.equal(r.returnPlan.applied,true);
 assert.equal(r.currentOneRepMax,120);assert.ok(r.weight<100);
 const recentLight=past('recent-light','2027-01-05',75,6,9,{dayRole:'Light'});
 const back=rec(n,[heavy,recentLight]);
 assert.equal(back.returnPlan.active,true);assert.equal(back.returnPlan.exposureDays,10);
 assert.ok(back.returnPlan.workingDays>60);assert.equal(back.weight,r.weight);assert.equal(back.currentOneRepMax,120);
});
test('readiness and return factors are not multiplied together',()=>{
 const n=now({date:'2027-01-15',trainingReadinessDone:true,readinessAdjusted:true,readiness:{factor:.90}});
 assert.equal(rec(n,[heavy]).weight,rec(now({date:'2027-01-15'}),[heavy]).weight);
});
test('fatigue index is explainable and missing observations stay unknown',()=>{
 assert.equal(A.fatigueSignals([]).score,null);
 const f=A.fatigueSignals([{actualRpe:10,targetRpe:8,actualReps:5,minReps:8}]);
 assert.equal(f.score,40);assert.equal(f.suggestDeload,false);assert.equal(f.evidenceCount,1);
});
test('accepted weight cannot be overwritten by direct auto application',()=>{
 const n=now(),s=n.ex[0].set[0],r=rec(n,[heavy]);
 s.recommendationDecision={status:'applied',weight:100};s.w=100;
 assert.equal(A.applyAuto(s,r),false);assert.equal(s.w,100);
});
test('a later stage cannot auto-apply after an earlier compatible pain report',()=>{
 const n=now();n.ex[0].set=[set(100,5,9,{pain:true}),set(100,6,8),set(100,'','',{ok:false})];
 const r=rec(n,[heavy],2);
 assert.equal(r.action,'stop');assert.equal(r.canApply,false);
});
test('readiness reduction increases assistance instead of making pull-ups harder',()=>{
 const n=now({bodyWeight:100,trainingReadinessDone:true,readinessAdjusted:true,readiness:{factor:.9}});
 const c={WorkoutDomain:A,workoutRegistry:reg,st:{current:null,sessions:[],exerciseWeightProfiles:{}},save(){},addEventListener(){}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../training-load-model.js'),'utf8'),c);
 const assisted={n:'Assisted pull-up',loadType:'bodyweight_assisted',equipmentProfile:{weightStep:5}};
 assert.equal(c.trainingLoadModel292.readinessWeight(20,assisted,n),30);
});

test('personal curve requires independent days and out-of-sample improvement before a bounded adjustment',()=>{
 const n=now({date:'2026-11-25'},{targetRepMin:9,targetRepMax:9,targetRpeMin:8,targetRpeMax:8});
 const samples=Array.from({length:6},(_,i)=>({id:'curve'+i,date:'2026-11-'+String(i*3+1).padStart(2,'0'),ended:1,
   ex:[ex([set(120,3,9),set(120*28/34,8,8)])]}));
 const rows=A.history(n.ex[0],samples,reg);
 const reference=rows.find(x=>x.set.w===120);
 const fit=A.personalRepCurve(n.ex[0],n.ex[0].set[0],n,rows,reg,reference);
 assert.equal(fit.days,6);assert.equal(fit.validationDays,3);
 assert.equal(fit.applied,true);assert.ok(fit.personalError<fit.standardError);assert.ok(fit.factor>=.975&&fit.factor<1);
 assert.equal(A.personalRepCurve(n.ex[0],n.ex[0].set[0],n,A.history(n.ex[0],samples.slice(0,5),reg),reg,reference).applied,false);
 const r=rec(n,samples);assert.equal(r.personalCurve.applied,true);
});

test('invalid heavy history never anchors working weights, pain requires review',()=>{
 for(const flag of ['techniqueFailed','partial','incomplete','painReported','techniqueDangerous']){
  const bad=past('bad','2026-11-18',200,5,9);bad.ex[0].set[0][flag]=true;
  const r=rec(now(),[heavy,bad]);assert.equal(r.previous,100,flag);assert.ok(r.weight<=100,flag);
  assert.equal(r.currentOneRepMax,120);assert.equal(r.unsafeHistoryExcluded,1);
  if(['painReported','techniqueDangerous'].includes(flag))assert.equal(r.canApply,false);
 }
});
test('pain on a light day is not hidden by normal-history filtering',()=>{
 const bad=past('bad','2026-11-18',70,5,9,{dayRole:'Light'});bad.ex[0].set[0].pain=true;
 assert.equal(rec(now(),[heavy,bad]).canApply,false);
});
test('coarse rack permits an easier step after severe failure and stops if none exists',()=>{
 for(const [loads,expected,canApply] of [[[60,80,100,120],80,true],[[100,120],100,false]]){
  const n=now();n.ex[0].equipmentProfile={availableLoads:loads};
  n.ex[0].set=[set(100,3,10),set(100,'','',{ok:false})];
  const r=rec(n,[heavy],1);
  assert.equal(r.nextSetSuggestion.weight,expected);assert.equal(r.canApply,canApply);
  assert.equal(r.nextSetSuggestion.safetyOverride,true);
 }
});
test('assisted top working set means the least assistance',()=>{
 const R=A.registry([{id:'assist',n:'Assisted',loadType:'bodyweight_assisted',type:'compound'}]);
 const e={exerciseId:'assist',n:'Assisted',set:[set(20,8,8),set(40,8,8)]};
 const old={id:'a',date:'2026-11-01',ended:1,bodyWeight:100,ex:[e]};
 const n={id:'b',date:'2026-11-20',bodyWeight:100,ex:[{...e,set:[set(30,'','',{ok:false})]}]};
 assert.equal(A.recommend(n.ex[0],n.ex[0].set[0],n,[old],R).previous,20);
});
test('pull-up system strength is separate, and mass change can reduce added load to zero',()=>{
 const R=A.registry([{id:'pull',n:'Pull-up',loadType:'bodyweight_added',type:'compound'}]);
 const e={exerciseId:'pull',n:'Pull-up',set:[set(20,8,8)]};
 const old={id:'a',date:'2026-11-01',ended:1,bodyWeight:80,ex:[e]};
 const n={id:'b',date:'2026-11-20',bodyWeight:100,ex:[{...e,set:[set(20,'','',{ok:false,weightMode:'auto'})]}]};
 const r=A.recommend(n.ex[0],n.ex[0].set[0],n,[old],R);
 assert.equal(r.currentOneRepMax,26.7);assert.equal(r.systemStrength.estimate,133.3);
 assert.equal(r.systemMassAdjusted,true);assert.equal(r.weight,0);assert.equal(r.canApply,true);
 assert.equal(A.applyAuto(n.ex[0].set[0],r),true);assert.equal(n.ex[0].set[0].w,0);
 delete old.bodyWeight;
 assert.equal(A.recommend(n.ex[0],n.ex[0].set[0],n,[old],R).systemMassAdjusted,false);
 assert.equal(A.wholeBodyAdded({n:'Push-up',loadType:'bodyweight_added'},R),false);
});

test('isolated 1000 kg or 250 kg entry cannot replace two independent normal days',()=>{
 const older=past('older','2026-10-24',100,5,9);
 for(const w of [250,1000]){
  const wrong=past('wrong','2026-11-18',w,5,9);const n=now({}, {weightMode:'auto'});
  const r=rec(n,[older,heavy,wrong]);
  assert.equal(r.previous,100);assert.equal(r.currentOneRepMax,120);
  assert.equal(r.suspectHistoryExcluded,1);assert.ok(r.weight<=105);
  assert.equal(wrong.ex[0].set[0].w,w);
 }
});
test('generic conflicting effort and contradictory low reps cannot trigger load changes',()=>{
 const n=now();n.ex[0].set=[set(100,8,5,{rir:0}),set(100,'','',{ok:false})];
 let r=rec(n,[heavy],1);assert.equal(r.canApply,false);assert.equal(r.nextSetSuggestion.weight,100);
 n.ex[0].set[0]=set(100,3,5);r=rec(n,[heavy],1);
 assert.equal(r.nextSetSuggestion.reasonCode,'REPS_EFFORT_CONFLICT');assert.equal(r.nextSetSuggestion.weight,100);
});
test('partial set without effort requires review',()=>{
 const n=now();n.ex[0].set=[set(100,5,'',{partial:true}),set(100,'','',{ok:false})];
 assert.equal(rec(n,[heavy],1).canApply,false);
});
test('declared equipment maximum is enforced by final validation',()=>{
 const n=now();n.ex[0].weightProfile={max:90};
 const r=rec(n,[heavy]);assert.equal(r.weight,90);assert.equal(r.finalValidation.valid,true);
 assert.ok(r.reasonCodes.includes('FINAL_LOAD_LIMIT'));
});
test('assisted readiness correction is not undone by a generic percentage cap',()=>{
 const R=A.registry([{id:'assist',n:'Assisted',loadType:'bodyweight_assisted',type:'compound'}]);
 const e={exerciseId:'assist',n:'Assisted',set:[set(20,8,8),set(20,8,8),set(20,8,8)]};
 const old={id:'a',date:'2026-11-01',ended:1,bodyWeight:100,ex:[e]};
 const n={id:'b',date:'2026-11-20',bodyWeight:100,trainingReadinessDone:true,readinessAdjusted:true,readiness:{factor:.9},ex:[{...e,set:[set(20,'','',{ok:false})]}]};
 const r=A.recommend(n.ex[0],n.ex[0].set[0],n,[old],R);assert.ok(r.weight>=25);assert.equal(r.wellbeingApplied,true);
});
test('SLDR extreme repetition failure stops automatic continuation',()=>{
 const n=now();n.ex[0].method='SLDR';
 n.ex[0].set=[set(100,2,10,{method:'SLDR',plannedReps:8}),set(100,'','',{ok:false,method:'SLDR',plannedReps:8})];
 const r=rec(n,[heavy],1);assert.equal(r.canApply,false);assert.ok(r.reasonCodes.includes('SLDR_STOP'));
});

test('auto and accept cannot bypass final bounds with a rewritten proposal weight',()=>{
 const n=now();n.ex[0].weightProfile={max:90};
 const r=rec(n,[heavy]);const forged={...r,weight:1000,nextSetSuggestion:null,weeklyCalculated:false,peakRebase:false};
 assert.equal(A.applyAuto(n.ex[0].set[0],forged),true);assert.equal(n.ex[0].set[0].w,90);
 const target=set(100,'','',{ok:false});
 assert.equal(A.acceptRecommendation(target,forged),true);assert.equal(target.w,90);
});

function predictiveFixture(count=6){
 const R=A.registry([{id:'bench',n:'Bench',type:'compound',loadType:'external_total'}]);
 const f=(w,r,rpe,extra={})=>set(w,r,rpe,{targetRepMin:6,targetRepMax:10,targetRpeMin:7,targetRpeMax:8,...extra});
 const e=sets=>({exerciseId:'bench',n:'Bench',rest:120,set:sets});
 const hist=Array.from({length:count},(_,i)=>({id:'h'+i,date:'2026-10-'+String(1+3*i).padStart(2,'0'),ended:1,ex:[e([f(100,10,8),f(100,8,8),f(100,6,9)])]}));
 const current={id:'forecast',date:'2026-11-20',ex:[e([f(100,10,8),f(100,'','',{ok:false,weightMode:'auto'}),f(100,'','',{ok:false,weightMode:'auto'})])]};
 const rec=(session=current,history=hist,index=1)=>A.recommend(session.ex[0],session.ex[0].set[index],session,history,R);
 return {R,f,e,hist,current,rec};
}
test('per-position endurance is learned from six independent days and later validation, not applied to load',()=>{
 const f=predictiveFixture(),r=f.rec();
 assert.equal(r.enduranceModel.days,6);assert.equal(r.enduranceModel.validationDays,3);
 assert.equal(r.enduranceModel.applied,true);assert.ok(Math.abs(r.enduranceModel.retention-20/21)<1e-6);
 assert.equal(r.prediction.predictedReps,7.5);assert.equal(r.prediction.predictedRpe,8);
 assert.equal(A.recommendationWeight(r),100);assert.equal(r.predictionStats.count,0);
 assert.equal(predictiveFixture(5).rec().enduranceModel.applied,false);
 const third=f.rec(f.current,f.hist,2);assert.ok(third.enduranceModel.retention<r.enduranceModel.retention);
 f.current.ex[0].rest=180;assert.equal(f.rec().enduranceModel.applied,false);
});
test('a forecast is saved only for the actual applied weight, frozen when completed and scored prospectively',()=>{
 const f=predictiveFixture(),r=f.rec(),s=f.current.ex[0].set[1];
 assert.equal(s.predictionSnapshot,undefined);assert.equal(A.applyAuto(s,r),true);
 assert.equal(s.predictionSnapshot.predictedReps,7.5);
 const snapshot=JSON.stringify(s.predictionSnapshot);
 s.ok=true;s.r=8;s.rpe=8;assert.equal(A.applyAuto(s,r),false);assert.equal(JSON.stringify(s.predictionSnapshot),snapshot);
 f.current.ended=1;
 const next={id:'next',date:'2026-11-21',ex:[f.e([f.f(100,'','',{ok:false})])]};
 const stats=f.rec(next,[...f.hist,f.current],0).predictionStats;
 assert.equal(stats.count,1);assert.equal(stats.days,1);assert.equal(stats.repMAE,0);assert.equal(stats.rpeMAE,0);assert.equal(stats.jointHit,100);
 s.r=7;s.rpe=9;const missed=f.rec(next,[...f.hist,f.current],0).predictionStats;
 assert.equal(missed.repMAE,2);assert.equal(missed.rpeMAE,2);assert.equal(missed.tooHeavy,1);
 s.w=105;assert.equal(f.rec(next,[...f.hist,f.current],0).predictionStats.count,0);
 s.w=100;s.weightSource='manual';assert.equal(f.rec(next,[...f.hist,f.current],0).predictionStats.count,0);
});
test('accepted prediction disappears on dismissal; unmatched auto proposal never creates a false forecast',()=>{
 const f=predictiveFixture(),r=f.rec(),s=f.current.ex[0].set[1];
 assert.equal(A.acceptRecommendation(s,r),true);assert.ok(s.predictionSnapshot);
 assert.equal(A.dismissRecommendation(s,r),true);assert.equal(s.predictionSnapshot,undefined);
 const other=f.f(95,'','',{ok:false});const changed={...r,weight:95,nextSetSuggestion:null,weeklyCalculated:false,peakRebase:false};
 assert.equal(A.applyAuto(other,changed),true);assert.equal(other.predictionSnapshot,undefined);
});
test('light days and duplicate dates cannot supply independent endurance validation',()=>{
 const f=predictiveFixture();f.hist[5].dayRole='Light';assert.equal(f.rec().enduranceModel.applied,false);
 delete f.hist[5].dayRole;f.hist[5].date=f.hist[4].date;assert.equal(f.rec().enduranceModel.days,5);
 assert.equal(f.rec().enduranceModel.applied,false);
});
