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
  assert.match(W.spaceShell(p),/<rect y="121"/);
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

test('equipment sets, floor designs and room anchors are individually authored; extra equipment is earned',()=>{
 const kits=new Set(),floorDesigns=new Set();
 for(const room of W.rooms)for(const zone of W.roomScenes(room.id)){
  const plan=W.spacePlan(room.id,zone.id);
  kits.add(G.kitFor(plan).join('/'));
  floorDesigns.add([plan.accent,plan.mark].join('/'));
  assert.deepEqual(G.sceneStations(1,plan).map(s=>s.id),['mat']);
  assert.ok(G.sceneStations(2,plan).some(s=>s.id==='water-station'));
  assert.equal(W.specialtyRack(plan,3),'');
  assert.equal(W.specialtyRack(plan,4).match(/data-specialty-gear="([^"]+)/)[1].split(' ').length,1);
  const fixed=G.sceneObstacles(8,plan);
  for(const rack of G.sceneStations(8,plan).filter(s=>s.id==='weights')){
   const stance=G.stationStance(rack,plan,fixed);
   assert.ok(stance[1]>rack.y&&G.walkRoute(plan.spawn,stance,fixed,plan).length>=2);
  }
  assert.match(W.spaceShell(plan),new RegExp('data-floor-markings="'+room.id+'-'+zone.id+'"'));
  for(const movement of ['dip','benchIncline','stepUp']){
   const bench=G.sceneStations(8,plan).find(s=>s.id==='bench');
   if(!bench)continue;
   const obstacles=G.sceneObstacles(8,plan).filter(s=>s.id!=='bench');
   const side=movement!=='stepUp'?G.dipSide(plan,bench,obstacles):1;
   assert.ok(side,room.id+' '+zone.id+' '+movement+' clearance');
   for(let phase=0;phase<=1;phase+=.125){
    const {feet}=G.pose(movement,phase);
    for(const foot of feet){
     const [projectedX,y]=G.project(bench.x,bench.y,foot);
     const x=side===-1?2*(bench.x-5)-projectedX:projectedX;
     assert.ok(obstacles.every(({box:[left,top,w,h]})=>x<=left||x>=left+w||y<=top||y>=top+h),room.id+' '+zone.id+' '+movement);
    }
   }
  }
 }
 assert.equal(kits.size,22);
 assert.equal(floorDesigns.size,22);
 assert.equal(W.decor.filter(item=>W.unlock(item,0)).length,0);
});

test('each room gets a distinct story and automatic props leave stations accessible at every unlock',()=>{
 const signatures=new Set();
 for(const room of W.rooms)for(const zone of W.roomScenes(room.id)){
  const plan=W.spacePlan(room.id,zone.id),latest=W.decorStory(room.id,zone.id,100);
  signatures.add(JSON.stringify(latest.events.map(e=>e.item.id)));
  assert.deepEqual(W.decorStory(room.id,zone.id,room.at-1).layout,{});
  for(const credits of new Set([room.at,...latest.events.map(e=>e.at),100])){
   const story=W.decorStory(room.id,zone.id,credits),furniture=W.spaceFurniture(plan,story.layout);
   assert.ok(story.events.every(event=>event.unlocked===(event.at<=credits)));
   assert.equal(furniture.stations.length,Object.keys(story.layout).length);
   const level=[0,1,3,6,12,24,40,60].filter(at=>at<=credits).length;
   const obstacles=G.sceneObstacles(level,plan,furniture.obstacles);
   const stations=G.sceneStations(level,plan,furniture.stations);
   for(const station of stations){
    const target=G.stationStance(station,plan,obstacles);
    assert.ok(G.walkRoute(plan.spawn,target,obstacles,plan).length>=2,room.id+' '+zone.id+' '+station.id);
    if(station.id==='bench')assert.ok(G.dipSide(plan,station,obstacles),room.id+' '+zone.id+' bench');
   }
  }
 }
 assert.equal(signatures.size,22);
 for(const [credits,expected] of [[0,{}],[1,{wall:'poster'}],[4,{wall:'poster',floor:'rope',rest:'towel'}],[9,{wall:'photo',floor:'rope',rest:'towel'}]]){
  const story=W.decorStory('garage','main',credits);
  assert.deepEqual(story.layout,expected);
  const furniture=W.spaceFurniture(W.spacePlan('garage'),story.layout);
  if(credits>=4){
   assert.equal((furniture.mounted.match(/data-decor-shelf/g)||[]).length,1);
   assert.match(furniture.mounted,/data-world-decor="rope"[^>]*data-decor-stored/);
   assert.match(furniture.mounted,/data-world-decor="towel"[^>]*data-decor-stored/);
   assert.equal(furniture.obstacles.length,0);
  }
 }
});
