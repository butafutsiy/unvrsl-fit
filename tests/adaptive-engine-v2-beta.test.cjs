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
 assert.equal(back.returnPlan.active,false);assert.equal(back.currentOneRepMax,120);
});
test('readiness and return factors are not multiplied together',()=>{
 const n=now({date:'2027-01-15',trainingReadinessDone:true,readinessAdjusted:true,readiness:{factor:.90}});
 assert.equal(rec(n,[heavy]).weight,rec(now({date:'2027-01-15'}),[heavy]).weight);
});
test('fatigue index is explainable and missing observations stay unknown',()=>{
 assert.equal(A.fatigueSignals([]).score,null);
 const f=A.fatigueSignals([{actualRpe:10,targetRpe:8,actualReps:5,minReps:8}]);
 assert.equal(f.score,40);assert.equal(f.suggestDeload,true);assert.equal(f.evidenceCount,1);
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
