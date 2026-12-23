'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../arcade-domain.js');
const plan=A.normalizeProgram({id:'rpg',weeks:[{days:[{id:'a',ex:[{sets:[{}]}]},{id:'b',ex:[{sets:[{}]}]}]},{days:[{id:'c',ex:[{sets:[{}]}]}]}]});
const rec=(n,id,sid)=>({weekNumber:n,dayId:id,sessionId:sid,work:1,completedAt:1,date:'2026-12-23'});
test('hero counts distinct credited sessions across programs/cycles, never closed weeks or classic history',()=>{
 const empty=A.heroProgress({tracks:{rpg:{closedWeeks:[1,2],records:[]}},sessions:[rec(1,'a','classic')]});
 assert.deepEqual(empty,{credits:0,level:1,finals:0,next:1,base:0});
 const a=rec(1,'a','x'),b=rec(1,'b','y'),c=rec(2,'c','z');
 const ledger={tracks:{rpg:{records:[a,b],archive:[{records:[a,c]}]},another:{records:[c]}}};
 const p=A.heroProgress(ledger);assert.equal(p.credits,3);assert.equal(p.level,3);assert.equal(p.finals,1);assert.equal(p.next,6);
});
test('final victory reports missed earlier days honestly and reward survives new cycle',()=>{
 const track={records:[rec(1,'a','x'),rec(2,'c','z')],closedWeeks:[1]};
 const m=A.deriveLocal(plan,track);assert.equal(m.finished,true);
 assert.deepEqual([A.bossReport(m).completed,A.bossReport(m).total,A.bossReport(m).missed],[2,3,1]);
 assert.equal(A.heroProgress({tracks:{rpg:track}},m).finals,1);
 assert.equal(A.heroProgress({tracks:{rpg:{...track,victory:true}}},m).finals,1);
 const fresh={records:[],closedWeeks:[],archive:[track],cycle:2};
 const p=A.heroProgress({tracks:{rpg:fresh}},A.deriveLocal(plan,fresh));assert.equal(p.finals,1);assert.equal(p.credits,2);assert.equal(p.level,2);
});
test('empty unfinished final is not a victory; partial credit never earns trophy',()=>{
 const m=A.deriveLocal(plan,{records:[rec(1,'a','x')],closedWeeks:[1]});
 assert.equal(m.finished,false);assert.equal(A.bossReport(m).victory,false);assert.equal(A.heroProgress({tracks:{rpg:{records:[rec(1,'a','x')]}}},m).finals,0);
});
