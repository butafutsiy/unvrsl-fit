'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../workout-domain');
const reg=A.registry([{id:'press',n:'Press',kind:'compound',loadType:'external_total'}]);
const targets={targetRepMin:10,targetRepMax:12,targetRpeMin:7,targetRpeMax:8};
const ex=(set,extra={})=>({exerciseId:'press',n:'Press',kind:'compound',tempo:'3-1-2',rest:150,set,...extra});
const past=(id,date,w,r,n,range=[r,r],extra={},extraEx={})=>({id,date,ended:1,ex:[ex(Array.from({length:n},()=>({w,r,rpe:8,ok:true,targetRepMin:range[0],targetRepMax:range[1],targetRpeMin:7,targetRpeMax:8})),extraEx)],...extra});
const history=[past('sep','2026-09-13',70,8,5),past('oct','2026-10-11',82.5,4,3),past('oct2','2026-10-31',70,10,2,[10,12]),past('dec','2026-12-15',72.5,6,3)];
const now=(extra={},setExtra={},exerciseExtra={})=>({id:'now',date:'2026-12-27',dayRole:'Light',programWeekIntensityMin:70,programWeekIntensityMax:75,ex:[ex(Array.from({length:4},()=>({w:70,ok:false,weightMode:'auto',...targets,...setExtra})),exerciseExtra)],...extra});
const rec=(n,h=history,i=0)=>A.recommend(n.ex[0],n.ex[0].set[i],n,h,reg);
test('reported press example: 70 kg gives way to 65, without rewriting programme strength',()=>{
 const n=now(),r=rec(n),legacy=rec(now({adaptiveStartMode:'shadow'}));
 assert.equal(legacy.weight,70);
 assert.equal(r.weight,65);assert.equal(r.calculatedWeight,65);assert.equal(A.recommendationWeight(r),65);
 assert.equal(r.currentOneRepMax,legacy.currentOneRepMax);assert.equal(r.trainingMax,legacy.trainingMax);
 assert.equal(r.adaptiveStart.date,'2026-12-15');assert.equal(r.adaptiveStart.applied,true);
 assert.equal(r.weeklyIntensity.applied,false);assert.ok(r.conflict);
 assert.equal(r.canApply,true);assert.ok(r.adaptiveStart.selected.estimatedRpe>=7&&r.adaptiveStart.selected.estimatedRpe<=8);
 assert.ok(A.applyAuto(n.ex[0].set[0],r));assert.equal(n.ex[0].set[0].w,65);
});
test('shadow comparison preserves legacy and manual weights',()=>{
 const n=now({adaptiveStartMode:'shadow'}),r=rec(n);
 assert.equal(r.adaptiveStart.mode,'shadow');assert.equal(r.adaptiveStart.applied,false);assert.equal(r.weight,70);
 const manual=now({}, {weightMode:'manual',manualOverride:true,weightSource:'manual'});
 assert.equal(rec(manual).adaptiveStart,null);assert.equal(A.applyAuto(manual.ex[0].set[0],rec(manual)),false);
 assert.equal(manual.ex[0].set[0].w,70);
});
test('one recent set or incompatible tempo is insufficient to rebase the start',()=>{
 const earlier=history.slice(0,-1);
 assert.equal(rec(now(),[...earlier,past('dec','2026-12-15',72.5,6,1)]).adaptiveStart,null);
 assert.notEqual(rec(now(),[...earlier,past('dec','2026-12-15',72.5,6,3,[6,6],{}, {tempo:'1-0-1'})]).adaptiveStart?.date,'2026-12-15');
});
test('newest comparable exposure without effort prevents a stale forecast',()=>{
 const missing=past('missing','2026-12-20',70,6,2);
 for(const s of missing.ex[0].set) delete s.rpe;
 assert.equal(rec(now(),[...history,missing]).adaptiveStart,null);
});
test('coarse or discrete equipment never rounds above the effort ceiling',()=>{
 const n=now({}, {}, {equipmentProfile:{availableLoads:[60,65,70,75]}});
 const r=rec(n);assert.equal(r.weight,65);assert.ok(r.weight<=r.allowedWeightRange.max);
 const impossible=rec(now({}, {}, {equipmentProfile:{availableLoads:[70,75]}}));
 assert.equal(impossible.canApply,false);assert.equal(impossible.action,'stop');
});
test('a live next-set decision, test week and accepted weight cannot be replaced by the start optimizer',()=>{
 const n=now();n.ex[0].set[0]={w:65,r:10,rpe:8,ok:true,...targets};
 assert.equal(rec(n,history,1).adaptiveStart,null);
 assert.equal(rec(now({testWeek:true,programWeekIntensityMin:90,programWeekIntensityMax:95})).adaptiveStart,null);
 assert.equal(rec(now({}, {recommendationDecision:{status:'applied',weight:70}})).adaptiveStart,null);
});
test('no future data leakage and no positive change from the candidate optimizer',()=>{
 const future=past('future','2027-01-03',40,5,3);
 const a=rec(now(),history),b=rec(now(),[...history,future]);
 assert.equal(a.weight,b.weight);assert.equal(a.adaptiveStart.date,b.adaptiveStart.date);
 assert.ok(a.weight<=a.adaptiveStart.preferred);
});
