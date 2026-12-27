'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),W=require('../arcade-world'),G=require('../arcade-gym-life');
test('22 individually planned spaces use one projection, valid stations, collision-free routes and decor',()=>{
 const plans=new Set();let count=0;
 for(const room of W.rooms)for(const zone of W.roomScenes(room.id)){
  const p=W.spacePlan(room.id,zone.id),stations=G.sceneStations(8,p),obstacles=G.sceneObstacles(8,p);
  count++;plans.add(JSON.stringify([p.w,p.d,p.anchors]));
  assert.deepEqual(p.floor,[p.point(0,0),p.point(p.w,0),p.point(p.w,p.d),p.point(0,p.d)]);
  for(const s of stations){
   assert.ok(p.floorValid([s.x,s.y]),room.id+' '+zone.id+' '+s.id);
   assert.ok(G.walkRoute(p.spawn,[s.x,s.y],obstacles,p).length>=2);
  }
  for(let i=0;i<obstacles.length;i++)for(let j=i+1;j<obstacles.length;j++){
   const a=obstacles[i].box,b=obstacles[j].box;
   assert.ok(a[0]>=b[0]+b[2]||b[0]>=a[0]+a[2]||a[1]>=b[1]+b[3]||b[1]>=a[1]+a[3],room.id+' '+zone.id);
  }
  for(const d of W.decor){const f=W.spaceFurniture(p,{[d.slot]:d.id});assert.ok(f.art.includes('data-world-decor="'+d.id+'"'));assert.ok(p.floorValid([f.stations[0].x,f.stations[0].y]));}
  assert.ok(W.spaceShell(p).includes('polygon'));
  const rack=stations.find(s=>s.id==='rack');if(rack)for(const who of Object.keys(G.mouths))for(const t of [0,.5,1]){
   const pose=G.pose('pullup',t,who);assert.deepEqual(pose.arms.map(a=>G.project(rack.x,rack.y,a).map(x=>Math.round(x*100)/100)),G.rackGrips().map(([x,y])=>[Math.round((x+rack.dx)*100)/100,Math.round((y+rack.dy)*100)/100]));
  }
 }
 assert.equal(count,22);assert.equal(plans.size,count);
});
test('each room has its own landmark and independent decor in secondary rooms',()=>{
 assert.equal(new Set(W.rooms.map(r=>W.landmark(r.id))).size,12);
 const d=W.decor.find(x=>x.slot==='corner'),a=W.place({},'iron','corner',d.id,1000),b=W.place(a,'iron','corner','none',1000,'free');
 assert.equal(W.placed(b,'iron',1000).corner,d.id);assert.equal(W.placed(b,'iron',1000,'free').corner,'none');
});
