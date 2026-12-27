'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),W=require('../arcade-world'),G=require('../arcade-gym-life');
test('every room has movable decor slots, all offered locations are clear of equipment and persist',()=>{
 let tested=0;
 for(const r of W.rooms)for(const z of W.roomScenes(r.id)){
  const p=W.spacePlan(r.id,z.id);
  for(const slot of ['corner','rest','floor','wall']){
   const opts=p.placementOptions(slot);assert.ok(opts.length>=2,r.id+' '+z.id+' '+slot);
   for(const o of opts){
    const q=W.spacePlan(r.id,z.id,{[slot]:o.id}),f=W.spaceFurniture(q,{corner:'fridge',rest:'tea',floor:'minihurdle',wall:'poster'}),obs=G.sceneObstacles(8,q,f.obstacles);
    if(slot!=='wall'){
     assert.deepEqual(q.niches[slot],[o.x,o.y]);
     const [x,y]=q.niches[slot],b=[x-15,y-6,30,10];
     for(const a of q.equipmentOccupied)assert.ok(a[0]>=b[0]+b[2]||b[0]>=a[0]+a[2]||a[1]>=b[1]+b[3]||b[1]>=a[1]+a[3],r.id+' '+z.id+' '+slot);
    }else assert.equal(q.wall.wall.height,o.height);
    for(const s of f.stations)assert.ok(G.walkRoute(q.spawn,[s.x,s.y],obs,q).length>=2,r.id+' '+z.id+' '+slot+' '+s.id);
    tested++;
   }
  }
 }
 assert.ok(tested>300);
});
test('garage cushions stay away from pull-up landing, and tampered placement is ignored',()=>{
 const p=W.spacePlan('garage'),rack=p.anchors.rack,rest=p.niches.rest;
 assert.ok(Math.abs(rack[0]-rest[0])>29||Math.abs(rack[1]-rest[1])>16);
 const q=W.spacePlan('garage','main',{rest:rack.join(',')});assert.deepEqual(q.niches.rest,rest);
 const opt=p.placementOptions('rest').find(x=>x.x!==rest[0]||x.y!==rest[1]);assert.ok(opt);
 const a=W.spacePlan('garage','main',{rest:opt.id});assert.deepEqual(a.niches.rest,[opt.x,opt.y]);
 assert.deepEqual(W.spacePlan('garage').niches.rest,rest);
});
