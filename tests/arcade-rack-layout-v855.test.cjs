'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life');
test('rack is front-facing and the rig remains attached to its horizontal beam',()=>{
 const r=G.rackGeometry();
 assert.equal(r.slope,0);
 assert.equal(r.posts[0].foot,r.posts[1].foot);
 for(const p of r.posts)assert.ok(p.foot>p.top);
 for(const who of Object.keys(G.mouths))for(const action of ['pullup','hang','scapPull','kneeRaise']){
  const station=G.available(2)[1],pose=G.pose(action,.5,who);
  assert.deepEqual(pose.arms.map(p=>G.project(station.x,station.y,p)),G.rackGrips());
 }
});
