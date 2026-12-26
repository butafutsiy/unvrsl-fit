'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),W=require('../arcade-world'),G=require('../arcade-gym-life');
const intersects=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
const close=(a,b)=>Math.abs(a-b)<1e-8;
test('all 24336 fully furnished combinations fit dedicated disjoint decor niches',()=>{
 const groups=W.decorGroups.map(([slot])=>W.decor.filter(d=>d.slot===slot));
 let checked=0;
 for(const a of groups[0])for(const b of groups[1])for(const c of groups[2])for(const d of groups[3]){
  const entries=[a,b,c,d],layout=Object.fromEntries(entries.map(e=>[e.slot,e.id]));
  const shapes=entries.map(e=>W.decorationPlacement(e));
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)assert.equal(intersects(shapes[i].hit,shapes[j].hit),false,entries[i].id+' / '+entries[j].id);
  const stations=W.stations(layout);assert.equal(stations.length,4);
  for(const [i,p] of shapes.entries()){
   const station=stations[i],z=W.zones[entries[i].slot];assert.deepEqual(station.hit,p.hit);assert.deepEqual([station.x,station.y],p.target);
   assert.ok(p.hit[2]<=z.width+1e-8&&p.hit[3]<=z.height+1e-8);assert.ok(close(p.hit[1]+p.hit[3],z.bottom));
   assert.ok(!intersects(p.hit,G.baseStations[0].hit),'cooler overlap: '+entries[i].id);
  }
  assert.equal((W.furniture(layout).match(/data-world-decor=/g)||[]).length,4);checked++;
 }
 assert.equal(checked,24336);
});
test('new layout keeps all items away from the newly unlocked equipment',()=>{
 // Equipment footprint envelopes, excluding floor mats that intentionally
 // underlay the workout surface and slanted wall panels.
 const obstacles=[...G.groundObstacles(2).filter(o=>o.id==='rack').map(o=>o.box),...G.rackGeometry().posts.map(p=>[p.x-3,p.top,6,p.foot-p.top]),[111,123,79,35],[257,63,34,31],[221,103,49,44],[135,159,42,14],[115,54,38,30],[113,39,41,23]];
 for(const d of W.decor){const p=W.decorationPlacement(d);for(const box of obstacles)assert.ok(!intersects(p.hit,box),d.id+' overlaps '+box.join(','))}
 assert.equal(G.available(8).find(s=>s.id==='recovery').y,166);
});
test('saved selections are not reset by new positions in any room',()=>{
 let state={};for(const r of W.rooms){
  for(const [slot] of W.decorGroups){const d=W.decor.filter(x=>x.slot===slot).at(-1);state=W.place(state,r.id,slot,d.id,80)}
  const layout=W.placed(state,r.id,80);assert.equal(Object.values(layout).filter(v=>v!=='none').length,4);assert.equal(W.stations(layout).length,4);
 }
 assert.equal(Object.keys(state).length,12);
});
