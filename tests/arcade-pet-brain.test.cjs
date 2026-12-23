'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),B=require('../arcade-pet-brain.js'),G=require('../arcade-gym-life.js');
test('agent selects only unlocked actions and avoids immediate repetition, varies with character',()=>{
 const trajectories=[];
 for(const who of ['kettlebell','plate','shaker','sneaker']){
  const s=B.create(who,123),list=G.available(1),choices=[];
  for(let i=0;i<20;i++){const c=B.choose(s,list);assert.equal(c.station.id,'mat');assert.ok(list[0].actions.includes(c.action));if(i)assert.notEqual(c.action,choices.at(-1));choices.push(c.action);B.record(s,c.action,c.station.id);B.rest(s,8)}
  assert.ok(new Set(choices).size>=9);trajectories.push(choices.join(','));
 }
 assert.equal(new Set(trajectories).size,4);
});
test('fatigue drives recovery, curiosity responds to pet touch, state bounded',()=>{
 const s=B.create('kettlebell',1);for(let i=0;i<8;i++)B.record(s,'pullup','rack');assert.ok(s.energy<=34);
 const c=B.choose(s,G.available(8));assert.ok(B.effort[c.action]<0);
 const old=s.energy;B.record(s,c.action,c.station.id);assert.ok(s.energy>old);
 const last=s.curiosity;B.touch(s);assert.ok(s.curiosity>last);
 for(let i=0;i<100;i++){B.record(s,'nap','recovery');B.rest(s,10)}assert.equal(s.energy,100);assert.ok(s.history.length<=8);assert.ok(s.curiosity<=100);
});
