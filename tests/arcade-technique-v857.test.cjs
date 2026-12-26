'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life'),W=require('../arcade-wardrobe');
test('floor movements retain planted palms facing forward, and toes behind the torso',()=>{
 for(const who of W.HEROES)for(const action of ['pushup','plank','benchIncline','mountainClimber','shoulderTap']){
  const start=G.pose(action,0,who);
  for(let i=0;i<=24;i++){
   const p=G.pose(action,i/24,who);assert.equal(p.palmFacing,-1);assert.equal(p.profileFeet,true);
   const shoulder=G.bodyPoint(p.anchors.shoulders[0],p),hip=G.bodyPoint(p.anchors.hips[0],p);assert.ok(shoulder[0]<hip[0]);
   if(action==='pushup'||action==='plank'||action==='benchIncline'){assert.deepEqual(p.arms,start.arms);assert.deepEqual(p.feet,start.feet)}
  }
 }
});
test('rack elbows stay below fixed grips, outside the mascot, and knees emerge in front',()=>{
 for(const who of W.HEROES)for(const action of ['pullup','hang','scapPull','kneeRaise']){
  const start=G.pose(action,0,who);
  for(let i=0;i<=24;i++){const p=G.pose(action,i/24,who);assert.deepEqual(p.arms,start.arms);for(let j=0;j<2;j++){assert.ok(p.armJoints[j][1]>p.arms[j][1]);assert.ok(j?p.armJoints[j][0]>p.arms[j][0]:p.armJoints[j][0]<p.arms[j][0])}if(action==='kneeRaise')assert.equal(p.foreFeet,true)}
 }
});
test('curl uses a stationary elbow and constant forearm radius for both hands',()=>{
 for(const who of W.HEROES){const start=G.pose('curl',0,who);for(let i=0;i<=24;i++){const p=G.pose('curl',i/24,who);assert.deepEqual(p.armJoints,start.armJoints);for(let j=0;j<2;j++)assert.ok(Math.abs(Math.hypot(p.arms[j][0]-p.armJoints[j][0],p.arms[j][1]-p.armJoints[j][1])-77)<1e-8)}}
});
