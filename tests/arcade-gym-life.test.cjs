'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life.js');
test('equipment actions follow earned gym level and all 8 are interactive',()=>{
 for(let n=1;n<=8;n++){const list=G.available(n);assert.equal(list.length,n);assert.ok(list.every(s=>s.actions.every(a=>G.actions[a])));assert.equal((G.hitAreas(n).match(/role="button"/g)||[]).length,n);assert.equal((G.hitAreas(n).match(/data-hq-station=/g)||[]).length,n)}
 assert.deepEqual(G.available(1)[0].actions.slice(0,3),['squat','pushup','stretch']);assert.equal(G.available(2)[1].actions[0],'pullup');
});
test('articulated movement retains foot and hand contact on all heroes',()=>{
 for(const who of ['kettlebell','plate','shaker','sneaker']){
  const squat=G.pose('squat',0,who),bottom=G.pose('squat',.5,who);assert.deepEqual(squat.feet,bottom.feet);assert.ok(bottom.dy>squat.dy+50);
  for(const a of ['pullup','pushup','dip']){const p=G.pose(a,0,who),q=G.pose(a,.5,who);assert.deepEqual(p.arms,q.arms);assert.notEqual(p.dy,q.dy);assert.notDeepEqual(G.bodyPoint(p.anchors.shoulders[0],p),G.bodyPoint(q.anchors.shoulders[0],q))}
  const p=G.pose('pushup',.5,who);assert.ok(p.profile&&p.flatHands);assert.ok(G.bodyPoint([150,235],p)[1]>G.bodyPoint([250,235],p)[1]);
  const w=G.pose('walk',.25,who),w2=G.pose('walk',.75,who);assert.notDeepEqual(w.feet,w2.feet);assert.notDeepEqual(w.arms,w2.arms);
  const c=G.pose('curl',0,who),c2=G.pose('curl',.5,who);assert.ok(c.prop&&c2.prop&&c2.arms[0][1]<c.arms[0][1]);
 }
});
test('43 genuinely different station activities, slower walking and long uninterrupted sets',()=>{
 const ids=[...new Set(G.available(8).flatMap(s=>s.actions))];assert.equal(ids.length,43);assert.ok(G.available(1)[0].actions.length>=12);
 assert.equal(G.walkSpeed,32);assert.equal(G.walkCadence,1.25);assert.equal(G.walkProgress(0),0);assert.equal(G.walkProgress(1),1);assert.ok(Math.abs(G.walkProgress(.5)-.5)<1e-10);for(let n=0;n<100;n++)assert.ok(G.walkProgress(n/100)<=G.walkProgress((n+1)/100));for(let n=0;n<10;n++)assert.ok(G.restSeconds(n)>=6&&G.restSeconds(n)<=10);
 const signatures=ids.map(id=>JSON.stringify([.15,.37,.62,.86].map(t=>G.pose(id,t,'sneaker'))));assert.equal(new Set(signatures).size,ids.length);
 for(const id of ids){const a=G.actions[id];assert.ok(a.seconds>=14&&a.seconds<=30,id);assert.ok(a.seconds/a.cycles>=3,id);for(const who of ['kettlebell','plate','shaker','sneaker'])for(let i=0;i<17;i++){const p=G.pose(id,i/16,who);assert.ok([p.dx,p.dy,p.angle,...p.arms.flat(),...p.feet.flat()].every(Number.isFinite),id+' '+who)}}
});
