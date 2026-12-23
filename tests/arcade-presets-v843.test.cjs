'use strict';
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict'),P=require('../arcade-presets.js'),C=require('../conditioning-clock.js'),D=require('../workout-domain.js'),W=require('../arcade-wardrobe.js'),A=require('../arcade-domain.js');
global.window={};require('../exercise-catalog.js');const registry=D.registry(window.UNVRSL_EXERCISES);delete global.window;
function fakeSession(p){
 const plan=P.build(p,registry,C),ex=plan.ex.flatMap(e=>e.method==='SUPERSET'?e.items.map(x=>({...x,superGroup:e.id,method:'STANDARD',set:Array.from({length:e.rounds},()=>({w:10,r:e.itemSettings[0].r,actualReps:e.itemSettings[0].r,ok:true}))})):[{...e,set:e.sets.map((s,i)=>({...s,w:e.method==='DS'?20-i*5:10,actualReps:s.r,ok:true}))}]);
 const conditioning=plan.conditioning.map(c=>({config:c,status:'completed',result:{type:c.type,elapsedSeconds:c.total,rounds:c.rounds,reps:6,intervals:c.type==='EMOM'?c.total/c.interval:c.rounds*c.stations.length,outcome:'timecap'}}));
 return {ended:1,ex,conditioning}
}
test('all 15 optional presets resolve real exercises and normalize canonical timers; every full result qualifies',()=>{
 assert.equal(P.presets.length,15);assert.equal(new Set(P.presets.map(p=>p.id)).size,15);
 for(const p of P.presets){
   const plan=P.build(p,registry,C);
   const count=plan.ex.reduce((n,e)=>n+(e.items?.length||1),0);
   assert.ok(count>=4,p.id+' full workout');
   assert.ok(P.prescription(p).lines.length>=6);
   assert.ok(plan.ex.reduce((n,e)=>n+(e.sets?.length||e.rounds*e.items.length),0)>=8,p.id);
   assert.ok(P.prescription(p).lines.length>0);
   assert.ok(plan.ex.every(e=>e.rpe<=6),p.id);
   const s=fakeSession(p);assert.ok(P.completed(p,s,D,registry),p.id);
   assert.equal(P.completed(p,{...s,ended:null},D,registry),false);
   assert.equal(P.completed(p,{...s,discarded:true},D,registry),false);
   const partial=fakeSession(p);partial.ex[0].set[0].ok=false;assert.equal(P.completed(p,partial,D,registry),false,p.id+' incomplete strength');
   if(p.clock){s.conditioning[0].result.elapsedSeconds=1;s.conditioning[0].result.rounds=0;s.conditioning[0].result.intervals=0;assert.equal(P.completed(p,s,D,registry),false,p.id)}
   else {s.ex[0].set[0].ok=false;assert.equal(P.completed(p,s,D,registry),false,p.id)}
 }
});
test('drop-set requires lowered weights; prescribed tempo stays explicit; badge unlock stays personal',()=>{
 const s=fakeSession(P.byId('drop'));s.ex.find(e=>e.method==='DS').set.forEach(x=>x.w=20);assert.equal(P.completed('drop',s,D,registry),false);
 const temp=fakeSession(P.byId('tempo'));temp.ex[0].set[0].tempo='2-0-2';assert.equal(P.completed('tempo',temp,D,registry),false);
 const ledger={tracks:{},challengeRecords:[{sessionId:'a',hero:'plate',challengeId:'preset:straight',presetCompleted:true},{sessionId:'b',hero:'shaker',challengeId:'preset:tempo',presetCompleted:false}]};
 assert.deepEqual(A.characterProgress(ledger,'plate').presetAwards,['straight']);
 assert.deepEqual(A.characterProgress(ledger,'shaker').presetAwards,[]);
 assert.equal(A.heroProgress(ledger).credits,0);
 assert.equal(W.normalize({badge:'preset_straight'},'plate',A.characterProgress(ledger,'plate')).badge,'preset_straight');
 assert.equal(W.normalize({badge:'preset_straight'},'shaker',A.characterProgress(ledger,'shaker')).badge,'auto');
 assert.equal(W.slotsFor('plate').find(s=>s.id==='badge').items.length,36);
});

test('For Time badge says three rounds and requires all three under the existing 12-minute cap',()=>{
 const p=P.byId('fortime'),s=fakeSession(p);assert.equal(p.reward,'Три круга');assert.equal(p.mark,'3R');assert.equal(W.slotsFor('plate').find(x=>x.id==='badge').items.find(x=>x.id==='preset_fortime').name,'Три круга');assert.equal(p.clock.duration,720);
 s.conditioning[0].result.elapsedSeconds=700;s.conditioning[0].result.rounds=2;assert.equal(P.completed(p,s,D,registry),false);
 s.conditioning[0].result.rounds=3;assert.equal(P.completed(p,s,D,registry),true);
});
