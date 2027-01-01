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
    const expected=action==='dip'?[[175,133],[183,133]]:[[168,133],[178,133]];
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

test('taps contact the opposite shoulder and keep the grounded hand still',()=>{
 for(const who of W.HEROES)for(const [t,moving] of [[.25,0],[.75,1]]){
  const p=G.pose('shoulderTap',t,who),base=G.pose('shoulderTap',0,who);
  assert.deepEqual(p.arms[1-moving],base.arms[1-moving]);
  assert.deepEqual(p.arms[moving],G.bodyPoint(p.anchors.shoulders[1-moving],p));
  assert.deepEqual(p.feet,base.feet);
 }
});
test('incline and alternating step-ups use the bench; front raises arc forward',()=>{
 for(const who of W.HEROES){
  const first=G.pose('stepUp',.25,who),second=G.pose('stepUp',1.25,who);
  assert.ok(first.feet[0][1]<first.feet[1][1]);
  assert.ok(second.feet[1][1]<second.feet[0][1]);
  const low=G.pose('frontRaise',0,who),high=G.pose('frontRaise',.5,who);
  assert.equal(high.profile,true);
  for(let i=0;i<2;i++){
   assert.ok(low.arms[i][0]-high.arms[i][0]>110);
   assert.ok(low.arms[i][1]-high.arms[i][1]>110);
  }
  assert.deepEqual(G.pose('triceps',0,who).armJoints[1],G.pose('triceps',.5,who).armJoints[1]);
 }
});

test('walking stance foot is stationary in scene coordinates while the body advances',()=>{
 const distance=G.walkSpeed/G.walkCadence,pass=.23;
 for(const direction of [[1,0],[-1,0],[.8,.6]]){
  const p0=G.project(100,140,G.pose('walk',0,'sneaker',direction).feet[0]);
  const p1=G.project(100+direction[0]*distance*pass,140+direction[1]*distance*pass,G.pose('walk',pass,'sneaker',direction).feet[0]);
  assert.ok(Math.hypot(p0[0]-p1[0],p0[1]-p1[1])<1e-8);
 }
});
