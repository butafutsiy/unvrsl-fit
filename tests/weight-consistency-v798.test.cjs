'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const A=require('../workout-domain'),F=require('../focus-flow');
const reg=A.registry([{id:'machine',n:'Тяга тренажёра',type:'compound',loadType:'machine_stack',weightProfile:{step:5}}]);
const targets={targetRepMin:8,targetRepMax:12,targetRpeMin:8,targetRpeMax:8};
function fixture(){
 const done={...targets,w:68,r:10,rpe:8,rir:2,ok:true},next={...targets,w:50,weightMode:'auto',weightSource:'auto',autoInitialApplied:true,autoInitialWeight:50,rollingAutoRevision:584},later={...next};
 const e={exerciseId:'machine',n:'Тяга тренажёра',programWeightMode:'adaptive',set:[done,next,later]};
 const cur={id:'now',date:'2026-12-17',ex:[e]};
 const history=[{id:'old',date:'2026-11-11',ended:Date.parse('2026-11-11'),ex:[{...e,set:[{w:54.4,r:15,rpe:8,ok:true}]}]}];
 return {e,cur,history,done,next,later};
}
test('real 68 x 10 @8 / RIR 2 recommendation, auto applies 68 only to immediate next set',()=>{
 const {e,cur,history,done,next,later}=fixture();
 const c={st:{current:cur,sessions:history},WorkoutDomain:A,workoutRegistry:reg,save(){},addEventListener(){}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('training-load-model.js','utf8'),c);c.trainingLoadModel292.run();
 assert.equal(A.applicationWeight(next.recommendation),68);
 assert.deepEqual(e.set.map(s=>s.w),[68,68,50]);
 assert.equal(next.selectedW,68);assert.equal(next.plannedW,68);assert.equal(next.autoInitialWeight,68);
 A.normalizePendingWeights(cur,reg);assert.deepEqual(e.set.map(s=>s.w),[68,68,50]);
 c.trainingLoadModel292.run();assert.deepEqual(e.set.map(s=>s.w),[68,68,50]);
 assert.equal(done.r,10);assert.equal(later.w,50);
});
test('all canonical entry points retain exact validated load, including explicit rack and paired load',()=>{
 for(const profile of [{step:5},{step:2.5,available:[54.4,68,70]},{step:.25},{step:.5,loadType:'per_dumbbell'}]){
   const rec={weight:68,proposalKey:'68',canApply:true,finalLoadConstraints:{profile:{min:0,...profile}}};
   for(const action of ['applyAuto','acceptRecommendation']){
    const s={w:50};assert.equal(A[action](s,rec),true);assert.equal(s.w,68);assert.equal(s.selectedW,68);assert.equal(s.plannedW,68);
    assert.equal(A.normalizePendingWeights({ex:[{exerciseId:'machine',set:[s]}]},reg),false);
   }
 }
});
test('validated metadata and fallback display match; blocked proposals cannot apply',()=>{
 const rec={weight:68,proposalKey:'x',canApply:true,finalLoadConstraints:{profile:{min:0,available:[65,70],step:5}}};
 const set={w:50,recommendation:rec,recommendedW:68};
 const cur={ex:[{exerciseId:'machine',set:[set]}]};
 assert.equal(A.applicationWeight(rec),65);assert.equal(A.normalizePendingWeights(cur,reg),true);assert.equal(set.recommendedW,65);
 for(const r of [{...rec,planPreserved:true},{...rec,action:'stop'},{...rec,canApply:false}]){assert.equal(A.acceptRecommendation(set,r),false);assert.equal(A.applyAuto(set,r),false);}
 assert.equal(set.w,50);
});
test('focus updates untouched weight drafts but retains manually entered or legacy touched values',()=>{
 const set={w:68};
 assert.equal(F.syncDraftWeight({weight:'70',weightTouched:false,touched:true},set,false).weight,'68');
 assert.equal(F.syncDraftWeight({weight:'66',weightTouched:true},set,false).weight,'66');
 assert.equal(F.syncDraftWeight({weight:'66',touched:true},set,false).weight,'66');
 assert.equal(F.syncDraftWeight({weight:'70',weightTouched:false},set,true).weight,'');
});
test('new equipment or movement clears old load decisions without changing recorded facts',()=>{
 const set={w:68,actualReps:10,assignedW:50,weightSource:'auto',autoInitialWeight:68,autoInitialApplied:true,liveAutoKey:'old',initialAutoKey:'old',recommendation:{weight:68},recommendationRestore:{w:50},recommendationDecision:{status:'applied'},predictionSnapshot:{weight:68},selectedW:68,baselineW:68};
 A.clearLoadDecision(set);
 for(const k of ['weightSource','autoInitialWeight','autoInitialApplied','liveAutoKey','initialAutoKey','recommendation','recommendationRestore','recommendationDecision','predictionSnapshot','selectedW','baselineW'])assert.equal(set[k],undefined,k);
 assert.equal(set.w,68);assert.equal(set.actualReps,10);assert.equal(set.assignedW,50);
});
test('0% readiness preserves manually prescribed 68 kg without rounding',()=>{
 const {cur}=fixture();const c={st:{current:cur,sessions:[]},WorkoutDomain:A,workoutRegistry:reg,save(){},addEventListener(){}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('training-load-model.js','utf8'),c);
 assert.equal(c.trainingLoadModel292.readinessWeight(68,cur.ex[0],cur),68);
});
