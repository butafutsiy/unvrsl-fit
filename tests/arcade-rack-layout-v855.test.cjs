'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life');
test('rack follows the isometric wall and its feet sit outside the central floor mat',()=>{
 const r=G.rackGeometry();
 assert.ok(Math.abs(r.slope+38/144)<.01);
 const matLeft=24+75*.93,matRight=24+237*.93,matCenter=24+156*.93;
 for(const p of r.posts){
  const edge=97+Math.abs(p.x-156)*38/144;
  assert.ok(p.foot>edge&&p.foot<175-Math.abs(p.x-156)*40/144);
  // Foot plate must be behind or to the left of the central mat.
  const matTop=111+Math.abs(p.x-matCenter)*22/(matRight-matCenter);
  assert.ok(p.x+12<matLeft||p.foot+5<matTop);
 }
 for(const who of Object.keys(G.mouths))for(const action of ['pullup','hang','scapPull','kneeRaise']){
  const station=G.available(2)[1],pose=G.pose(action,.5,who);
  assert.deepEqual(pose.arms.map(p=>G.project(station.x,station.y,p)),G.rackGrips());
 }
});
