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

test('bench contacts use the drawn front edge and tread; goblet uses one centered weight',()=>{
 const bench=G.available(3).find(s=>s.id==='bench');
 const project=p=>G.project(bench.x,bench.y,p).map(n=>Math.round(n*10)/10);
 for(const who of W.HEROES){
  for(const action of ['dip','benchIncline']){
   for(const t of [0,.25,.5,.75,1]){
    const expected=action==='dip'?[[175,133],[183,133]]:[[139,139],[152,139]];
    assert.deepEqual(G.pose(action,t,who).arms.map(project),expected);
   }
  }
  assert.deepEqual(G.pose('stepUp',.5,who).feet.map(project),[[144,134],[158,134]]);
  for(const t of [0,.25,.5,.75,1]){
   const p=G.pose('gobletSquat',t,who);
   assert.equal(p.goblet,true);
   assert.equal(p.prop,false);
   assert.equal((p.arms[0][0]+p.arms[1][0])/2,250);
  }
 }
});

test('all station actions have finite limbs at every sample for every character',()=>{
 const names=new Set([...G.available(8),...G.baseStations].flatMap(station=>station.actions));
 for(const who of W.HEROES)for(const action of names)for(let step=0;step<=32;step++){
  const p=G.pose(action,step/32,who);
  assert.ok([p.dx,p.dy,p.angle,...p.arms.flat(),...p.feet.flat()].every(Number.isFinite),who+' '+action);
  for(const joint of [...p.anchors.shoulders,...p.anchors.hips]){
   assert.ok(G.bodyPoint(joint,p).every(Number.isFinite),who+' '+action);
  }
 }
});

test('dips place the torso and both heels past the bench while only the torso lowers',()=>{
 const bench=G.available(3).find(station=>station.id==='bench');
 const project=p=>G.project(bench.x,bench.y,p);
 for(const who of W.HEROES){
  const top=G.pose('dip',0,who),bottom=G.pose('dip',.5,who);
  assert.deepEqual(top.feet,bottom.feet);
  assert.deepEqual(top.arms,bottom.arms);
  assert.deepEqual(bottom.feet.map(project),[[213,153],[225,155]]);
  for(const pose of [top,bottom]){
   assert.equal(pose.profileForward,true);
   assert.ok(pose.anchors.hips.every(hip=>project(G.bodyPoint(hip,pose))[0]>188));
  }
  assert.ok(project(G.bodyPoint(bottom.anchors.hips[0],bottom))[1]-project(G.bodyPoint(top.anchors.hips[0],top))[1]>8);
 }
});
