'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),W=require('../arcade-world'),G=require('../arcade-gym-life');
test('12 location shells and features are distinct, with 50 unique decor entries',()=>{
 assert.equal(W.rooms.length,12);assert.equal(new Set(W.rooms.map(r=>W.roomShell(r.id)+W.frame(r.id))).size,12);
 assert.equal(W.decor.length,50);assert.equal(new Set(W.decor.map(d=>d.id)).size,50);
 for(const d of W.decor)assert.ok(W.stations({[d.slot]:d.id})[0].actions.every(a=>G.actions[a]),d.id);
});
test('route planner respects obstacles and retains exact end points',()=>{
 const obs=[{id:'bench',box:[130,127,45,24]}],a=[120,143],b=[185,143];
 assert.ok(G.crosses(a,b,obs[0].box));
 const path=G.walkRoute(a,b,obs);assert.ok(path.length>2);assert.deepEqual(path[0],a);assert.deepEqual(path.at(-1),b);
 for(let i=1;i<path.length;i++)assert.equal(G.crosses(path[i-1],path[i],obs[0].box),false);
 assert.ok(G.routeLength(path)>65);assert.deepEqual(G.routePoint(path,0),a);assert.deepEqual(G.routePoint(path,1),b);
});
test('all stations remain reachable with furniture installed at every level',()=>{
 let attempts=0;
 const layouts=[{corner:'plant',rest:'guitar',wall:'clock',floor:'roller'},{corner:'vending',rest:'headphones',wall:'shelf',floor:'minihurdle'},{corner:'tree',rest:'towel',wall:'record',floor:'plates'}];
 for(let level=1;level<=8;level++)for(const d of layouts){
  const blocks=G.groundObstacles(level,W.obstacles(d)),stations=[...G.available(level),...G.baseStations,...W.stations(d)];
  for(const a of stations)for(const b of stations){
   const from=[a.x,a.y],to=[b.x,b.y],p=G.walkRoute(from,to,blocks);assert.ok(p.length>=2,a.id+' to '+b.id);assert.deepEqual(p[0],from);assert.deepEqual(p.at(-1),to);attempts++;
  }
 }
 assert.equal(attempts,2292);
});
