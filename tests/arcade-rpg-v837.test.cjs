'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../arcade-domain.js');
const plan=A.normalizeProgram({id:'p',name:'QA',weeks:[{n:1,days:[{id:'a',name:'A',ex:[{id:'e',n:'Bench',sets:[{w:20,r:8}]}]},{id:'b',name:'B',ex:[{id:'e',n:'Bench',sets:[{w:20,r:8}]}]}]},{n:2,days:[{id:'c',name:'C',ex:[{id:'e',n:'Bench',sets:[{w:20,r:8}]}]}]}]});
const rec=(weekNumber,dayId,sessionId)=>({weekNumber,dayId,sessionId,work:1,date:'2026-12-01'});
test('weekly bosses use only local planned-day completion; incomplete archived bosses never defeated',()=>{
 let m=A.deriveLocal(plan,{}, {today:'2026-12-23'});
 assert.deepEqual([A.weeklyBoss(m).remaining,A.weeklyBoss(m).defeated],[2,false]);
 const track={records:[rec(1,'a','s1')]};
 m=A.deriveLocal(plan,track,{today:'2026-12-23'});
 assert.equal(A.weeklyBoss(m).remaining,1);
 assert.equal(m.canAdvanceIncomplete,true);
 m=A.deriveLocal(plan,{...track,closedWeeks:[1]},{today:'2026-12-23'});
 assert.equal(A.weeklyBoss({...m,week:m.weeks[0]}).closed,true);
 assert.equal(A.weeklyBoss({...m,week:m.weeks[0]}).defeated,false);
 assert.equal(A.weeklyBoss(m).final,true);
 assert.equal(A.weeklyBoss(m).remaining,1);
 m=A.deriveLocal(plan,{...track,closedWeeks:[1],records:[...track.records,rec(2,'c','s2')]},{today:'2026-12-23'});
 assert.equal(A.weeklyBoss(m).defeated,true);
 assert.equal(m.finished,true);
 assert.equal(A.weeklyBoss({...m,week:{total:0}}),null);
});
test('gym thresholds are monotonic, dedup and persist across archived cycles, no Classic history',()=>{
 const records=Array.from({length:60},(_,i)=>rec(i+1,'d'+i,'s'+i));
 for(const [n,level] of [[0,1],[1,2],[2,2],[3,3],[6,4],[12,5],[24,6],[40,7],[59,7],[60,8]]){
   const ledger={tracks:{p:{records:records.slice(0,n)}}},g=A.gymProgress(ledger);
   assert.equal(g.level,level);assert.equal(g.credits,n);assert.equal(g.stages.filter(s=>s.unlocked).length,level);
 }
 const g=A.gymProgress({tracks:{p:{records:[records[0]],archive:[{records}]}}});
 assert.equal(g.level,8);assert.equal(g.credits,60);assert.equal(g.finals,1);assert.equal(g.next,null);
 assert.equal(A.gymProgress({tracks:{},sessions:records}).credits,0);
});
