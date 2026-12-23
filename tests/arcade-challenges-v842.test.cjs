'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../arcade-domain.js'),W=require('../arcade-wardrobe.js');
const record=(id,hero,extra={})=>({sessionId:id,hero,work:1,...extra});
test('challenge evidence uses executed sets and finished conditioning only; no inferred tempo execution',()=>{
 const domain={complete:(e,s)=>s.ok&&!s.warmup&&!s.skipped,method:(e,s)=>s.method||e.method||'STANDARD',loadType:e=>e.loadType||'external_total'};
 const s={ex:[{method:'DS',tempo:'3-1-2',set:[{ok:false},{ok:true,warmup:true},{ok:true}]},{method:'SLDR',set:[{ok:false}]},{method:'SUPERSET',superGroup:'A',set:[{ok:true}]}],conditioning:[{status:'completed',result:{done:true},config:{type:'EMOM'}},{status:'running',result:{done:true},config:{type:'HIIT'}}]};
 const e=A.challengeEvidence(s,domain,null);assert.deepEqual(e.methods,['DS','SUPERSET']);assert.equal(e.prescribedTempo,true);assert.deepEqual(e.timers,['EMOM']);
 const omitted=A.challengeEvidence({ex:[{tempo:'2-0-2',method:'DS',set:[{ok:false},{ok:true,warmup:true}]}]},domain,null);assert.deepEqual(omitted,{methods:[],prescribedTempo:false,timers:[]});
});
test('personal badges are gated on real unique records, optional free challenge does not create campaign credits',()=>{
 const records=[record('s1','plate',{repKnown:2,repMet:1,effortKnown:1,effortMet:1,challengeEvidence:{prescribedTempo:true,methods:['DS'],timers:[]}}),record('s2','plate',{repKnown:1,repMet:1,effortKnown:1,effortMet:1}),record('s1','plate'),record('s1','shaker'),record('s3','shaker')];
 const ledger={tracks:{a:{records}},challengeRecords:[record('f1','plate',{challengeId:'free',challengeEvidence:{timers:['EMOM']}}),record('f1','plate',{challengeId:'free'})]};
 const p=A.characterProgress(ledger,'plate'),s=A.characterProgress(ledger,'shaker'),by=Object.fromEntries(p.challenges.map(c=>[c.id,c]));
 assert.equal(p.personal,2);assert.equal(s.personal,1);assert.equal(A.heroProgress(ledger).credits,3);
 assert.deepEqual(Object.keys(by).filter(id=>by[id].unlocked).sort(),['effort','first','free','method','reps','tempo','timer']);
 assert.equal(by.steady.progress,2);assert.equal(by.final.unlocked,false);
 assert.equal(s.challenges.find(x=>x.id==='free').unlocked,false);
 assert.equal(W.normalize({badge:'challenge_free'},'plate',p).badge,'challenge_free');
 assert.equal(W.normalize({badge:'challenge_free'},'shaker',s).badge,'auto');
 assert.equal(W.slotsFor('plate').find(x=>x.id==='badge').items.length,21);
});
