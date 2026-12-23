'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life.js');
test('equipment actions follow earned gym level and all 8 are interactive',()=>{
 for(let n=1;n<=8;n++){const list=G.available(n);assert.equal(list.length,n);assert.ok(list.every(s=>s.actions.every(a=>G.actions[a])));assert.equal((G.hitAreas(n).match(/role="button"/g)||[]).length,n);assert.equal((G.hitAreas(n).match(/data-hq-station=/g)||[]).length,n)}
 assert.deepEqual(G.available(1)[0].actions,['squat','pushup','stretch']);assert.equal(G.available(2)[1].actions[0],'pullup');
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
