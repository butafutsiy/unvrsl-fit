'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),W=require('../arcade-world'),G=require('../arcade-gym-life');
test('wall-side water dispenser uses its own floor contact, click target and clear approach in every room',()=>{
 for(const r of W.rooms)for(const z of W.roomScenes(r.id)){
  const p=W.spacePlan(r.id,z.id),h=p.hydration, water=G.sceneStations(8,p).find(s=>s.id==='water-station');
  assert.ok(h.v<20);assert.ok(h.u>p.w-35);
  assert.deepEqual([water.x,water.y],h.target);assert.deepEqual(water.hit,h.hit);
  assert.deepEqual(G.sceneObstacles(8,p).find(s=>s.id==='water-station').box,h.box);
  assert.ok(h.base.every(q=>p.floorValid(q,1)));
  assert.match(W.hydrationArt(p),/data-hq-equipment="water-station"/);
  const layout={corner:'fridge',rest:'tea',floor:'minihurdle',wall:'poster'},f=W.spaceFurniture(p,layout),obs=G.sceneObstacles(8,p,f.obstacles);
  for(let i=0;i<obs.length;i++)for(let j=i+1;j<obs.length;j++){
   const a=obs[i].box,b=obs[j].box;
   assert.ok(a[0]>=b[0]+b[2]||b[0]>=a[0]+a[2]||a[1]>=b[1]+b[3]||b[1]>=a[1]+a[3],r.id+' '+z.id+' '+obs[i].id+' '+obs[j].id);
  }
  for(const s of G.sceneStations(8,p,f.stations))assert.ok(G.walkRoute(p.spawn,[s.x,s.y],obs,p).length>=2,r.id+' '+z.id+' '+s.id);
 }
});
