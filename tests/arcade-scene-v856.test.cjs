'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../arcade-gym-life'),W=require('../arcade-world'),ward=require('../arcade-wardrobe');
test('all 12 destinations have unique illustrated landmarks and interiors',()=>{
 assert.equal(new Set(W.rooms.map(r=>W.landmark(r.id))).size,12);
 assert.equal(new Set(W.rooms.map(r=>W.roomShell(r.id)+W.frame(r.id))).size,12);
 for(const room of W.rooms){assert.match(W.landmark(room.id),/<svg viewBox="0 0 100 76"/);assert.match(W.roomShell(room.id),/clipPath/)}
});
test('all actions produce finite limb trajectories and stable grip contacts',()=>{
 for(const who of ward.HEROES)for(const action of Object.keys(G.actions))for(let i=0;i<=20;i++){
  const p=G.pose(action,i/20,who);
  for(const v of [p.dx,p.dy,p.angle,...p.arms.flat(),...p.feet.flat(),...p.armBend.flat(),...p.legBend.flat()])assert.ok(Number.isFinite(v),who+' '+action);
  if(['pullup','hang','scapPull','kneeRaise'].includes(action)){assert.equal(p.grip,true);assert.deepEqual(p.arms,G.pose(action,0,who).arms)}
  if(['pushup','plank','shoulderTap','mountainClimber','benchIncline'].includes(action)){assert.equal(p.profile,true);assert.ok(Math.sin(p.angle*Math.PI/180)<-.9)}
 }
});

test('all four outdoor locations are open stages, all indoor locations retain structural architecture',()=>{
 for(const r of W.rooms){
  const shell=W.roomShell(r.id);
  if(W.openAir.includes(r.id)){assert.match(shell,new RegExp('data-outdoor-landscape="'+r.id+'"'));assert.doesNotMatch(shell,/data-room-architecture/)}
  else assert.match(shell,new RegExp('data-room-signature="'+r.id+'"'));
 }
});
test('leaving the rack immediately releases the grip while training positions stay fixed',()=>{
 for(const who of ward.HEROES){const p=G.pose('pullup',.5,who),q=G.pose('idle',0,who);
  assert.equal(G.blendPose(p,q,.1).grip,false);
  assert.deepEqual(p.arms.map(a=>G.project(80,126,a)),G.rackGrips());
 }
});
