'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../workout-domain');
const fixture=(name='Отжимания на брусьях с дополнительным весом',type='bodyweight_added')=>{
 const reg=A.registry([{id:'movement',n:name,type:'compound',loadType:type}]);
 const target=()=>({w:50,weightMode:'auto',targetRepMin:10,targetRepMax:12,targetRpeMin:7,targetRpeMax:8,ok:false});
 const e={exerciseId:'movement',n:name,set:Array.from({length:4},target)};
 const history=[{id:'prev',date:'2026-12-17',ended:1,ex:[{...e,set:[{w:20,r:12,rpe:8,ok:true},{w:40,r:6,rpe:8,ok:true},{w:60,r:2,rpe:8,ok:true}]}]}];
 const cur={id:'now',date:'2026-12-26',programWeekIntensityMin:70,programWeekIntensityMax:75,dayRole:'Light',w:1,ex:[e]};
 const weights=[{d:'2026-12-16',w:95}];
 const recommend=(i=0,bw=weights)=>A.recommend(e,e.set[i],cur,history,reg,{},undefined,bw);
 return {reg,e,history,cur,weights,recommend};
};
test('reported W1 dips: 20x12,40x6,60x2 at RPE8 + dated 95kg body mass => 25kg, not 50',()=>{
 const f=fixture(),before=JSON.stringify(f.history),r=f.recommend();
 a.equal(r.weight,25);a.equal(r.calculatedWeight,25);a.equal(A.applicationWeight(r),25);a.equal(r.canApply,true);
 a.ok(r.systemStrength.estimate>170&&r.systemStrength.estimate<176);
 a.equal(r.systemLoadPrescription.bodyWeight,95);a.ok(r.weeklyIntensity.estimatedMin>26);
 a.equal(r.weeklyIntensity.applied,false);a.match(r.reason,/Приоритет — повторы и запас/);
 a.equal(A.applyAuto(f.e.set[0],r),true);a.equal(f.e.set[0].w,25);a.equal(JSON.stringify(f.history),before);
});
test('weighted pull-ups use the same total-mass basis, floor push-ups do not',()=>{
 const p=fixture('Подтягивания с дополнительным весом');a.equal(p.recommend().weight,25);
 const f=fixture('Отжимания от пола с дополнительным весом');a.equal(f.recommend().systemLoadPrescription,undefined);
});
test('missing/future-only historical weight prevents automatic percentage recommendation',()=>{
 const f=fixture();for(const weights of [[],[{d:'2026-12-25',w:95}],[{d:'2026-12-27',w:95}]]){
 const r=f.recommend(0,weights);a.equal(r.canApply,false);a.equal(r.weight,null);a.equal(A.applyAuto(f.e.set[0],r),false);
 }
});
test('recorded historical body mass and current mass can differ; manual or accepted loads stay untouched',()=>{
 const f=fixture();f.history[0].bodyWeight=95;f.cur.bodyWeight=100;
 const r=f.recommend();a.ok(r.weight<25);a.equal(r.systemLoadPrescription.bodyWeight,100);
 f.e.set[0].manualOverride=true;f.e.set[0].weightSource='manual';a.equal(A.applyAuto(f.e.set[0],r),false);
 a.equal(f.e.set[0].w,50);
});
test('coarse equipment cannot silently round the recommendation upwards',()=>{
 const f=fixture();f.e.equipmentProfile={availableLoads:[30,40,50]};const r=f.recommend();
 a.equal(r.canApply,false);a.equal(r.weight,null);
});
test('a hard first set cannot restore the legacy 50kg recommendation',()=>{
 const f=fixture();Object.assign(f.e.set[0],{w:45,r:6,rpe:9,ok:true});
 const r=f.recommend(1);a.ok(r.weight<=25);a.ok(A.applicationWeight(r)<=25);
});

test('UNVRSL pull-ups use earlier heavy stages when regular strength history is unavailable',()=>{
 const f=fixture('Подтягивания с дополнительным весом');
 const working=(role,weight,reps,extra={})=>({role,w:weight,weightMode:'auto',targetRepMin:reps,targetRepMax:reps,targetRpeMin:8,targetRpeMax:9,...extra});
 f.e.method='UNVRSL';
 f.cur.dayRole='Heavy';f.cur.programWeekIntensityMin=85;f.cur.programWeekIntensityMax=88;
 f.history[0].ex=[{...f.e,set:[
   working('heavy',27.5,3,{r:3,actualRpe:8.5,ok:true}),working('light',20,9,{r:9,actualRpe:9,ok:true})
 ]}];
 f.e.set=[working('heavy',0,3),working('light',0,9),working('middle',0,6)];
 const weights=f.e.set.map((_,i)=>f.recommend(i));
 a.deepEqual(weights.map(x=>A.applicationWeight(x)),[27.5,20,17.5]);
 a.ok(weights.every(x=>x.canApply&&x.systemLoadPrescription.stage));
 const [heavy,light]=weights;
 a.equal(heavy.systemStrength.stageEvidence,true);
 a.equal(heavy.systemStrength.estimate,140.9);
 a.ok(Math.abs(light.systemLoadPrescription.effectivePercent-115/140.9*100)<.001);
 a.equal(f.recommend(0,[]).canApply,false,'a missing mass must not produce a percentage load');
});

test('a single test and its volume stages use the full load and stop after a hard attempt',()=>{
 const f=fixture('Подтягивания с дополнительным весом');
 f.cur.w=8;f.cur.testWeek=true;
 f.e.set=[
  {w:0,role:'test_preparation',targetPercentage:85,targetRepMin:2,targetRepMax:2,targetRpeMin:6,targetRpeMax:7},
  {w:0,role:'test_attempt',targetPercentage:95,attemptNumber:1,targetRepMin:1,targetRepMax:1,targetRpeMin:8,targetRpeMax:9},
  {w:0,role:'test_attempt',targetPercentage:100,attemptNumber:2,targetRepMin:1,targetRepMax:1,targetRpeMin:9,targetRpeMax:10},
  {w:0,role:'backoff',backoffPercent:80,targetRepMin:5,targetRepMax:5,targetRpeMin:7,targetRpeMax:8},
  {w:0,role:'backoff',backoffPercent:80,targetRepMin:5,targetRepMax:5,targetRpeMin:7,targetRpeMax:8}
 ].map(s=>({...s,weightMode:'auto',ok:false}));
 const first=f.recommend(1);
 a.equal(first.action,'test_attempt');a.equal(first.canApply,true);
 a.equal(A.applicationWeight(first),Math.floor((first.systemStrength.estimate*.95-95)/2.5)*2.5);
 a.equal(f.recommend(3).backoffPending,true);
 Object.assign(f.e.set[1],{w:35,ok:true,r:1,rpe:9.5});
 a.equal(f.recommend(2).canApply,false);
 const volume=f.recommend(3);
 a.equal(volume.action,'backoff');a.equal(A.applicationWeight(volume),7.5);
 a.equal(volume.systemLoadPrescription.percentLabel,'результата проходки');
 Object.assign(f.e.set[3],{w:7.5,ok:true,r:5,rpe:5});
 a.equal(A.applicationWeight(f.recommend(4)),7.5,'an easy volume set does not exceed the percentage of the attempt');
});
