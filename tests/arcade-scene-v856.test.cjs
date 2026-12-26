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
