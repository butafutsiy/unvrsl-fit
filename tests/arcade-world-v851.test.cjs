'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../arcade-world.js'),ward=require('../arcade-wardrobe.js'),G=require('../arcade-gym-life.js'),A=require('../arcade-domain.js');
test('city uses twelve distinct rooms unlocked by real campaign credits, including archived campaigns',()=>{
 assert.equal(W.rooms.length,12);assert.equal(new Set(W.rooms.map(x=>W.roomShell(x.id)+W.frame(x.id))).size,12);assert.equal(new Set(W.rooms.map(x=>W.landmark(x.id))).size,12);
 assert.equal(W.room('arena',79).id,'garage');assert.equal(W.room('arena',80).id,'arena');
 assert.equal(W.rooms.filter(r=>W.unlock(r,0)).length,1);
 let ledger={tracks:{p:{records:[],archive:[{records:Array.from({length:9},(_,i)=>({sessionId:'old'+i}))}]}}};
 assert.equal(W.rooms.filter(r=>W.unlock(r,A.gymProgress(ledger).credits)).length,4);
});
test('50 placeable objects support independent room inventories, verified gates and interaction actions',()=>{
 assert.equal(W.decor.length,50);assert.equal(new Set(W.decor.map(x=>x.id)).size,50);
 assert.equal(W.placed(W.place({},'garage','wall','poster',0),'garage',0).wall,'none');
 let state=W.place({},'garage','wall','poster',1);
 assert.equal(W.placed(state,'garage',1).wall,'poster');
 assert.equal(W.place(state,'garage','wall','crest',0),state);
 assert.equal(W.place(state,'arena','wall','poster',3),state);
 assert.equal(W.place(state,'garage','floor','poster',80),state);
 state=W.place(state,'iron','wall','clock',3);
 assert.equal(W.placed(state,'iron',3).wall,'clock');assert.equal(W.placed(state,'garage',3).wall,'poster');
 assert.equal(W.placed(W.place(state,'garage','wall','none',3),'garage',3).wall,'none');
 for(const d of W.decor){const layout={[d.slot]:d.id};assert.match(W.furniture(layout),new RegExp(d.id));const stations=W.stations(layout);assert.equal(stations.length,1);assert.ok(stations[0].actions.every(a=>G.actions[a]));assert.ok(G.hitAreas(1,stations).includes('decor-'+d.id))}
});
test('pet care has a cooldown and no decay of earned bond, local time travel is bounded',()=>{
 const t=1000000,p=W.pet({},t),q=W.care(p,'dance',t);
 assert.ok(q.bond>p.bond&&q.mood>p.mood);assert.equal(W.care(q,'dance',t+1000).bond,q.bond);
 assert.equal(W.pet(q,t+86400000).bond,q.bond);assert.ok(W.pet(q,t+86400000).energy>=q.energy);
 assert.equal(W.pet({at:t+100000,energy:990,bond:-500},t).energy,100);
 for(const x of [-10,12,120,156,300])for(const y of [-20,110,180]){const [a,b]=W.floorPoint(x,y),side=Math.abs(a-156)*40/144;assert.ok(b>=100+side&&b<=170-side)}
});
test('new costumes preserve 15 legacy IDs; 35 new outfits have wearable combinations and personal gates',()=>{
 for(const who of ward.HEROES){const skins=ward.skins(who);
 assert.equal(skins.length,50);assert.equal(new Set(skins.map(x=>JSON.stringify(x.preset))).size,50);
 assert.ok(ward.slotsFor(who).flatMap(x=>x.items).filter(x=>!x.challenge&&!['none','auto'].includes(x.id)).length>=50);
 for(const skin of skins.slice(15)){assert.equal(ward.eligible(skin.req,{personal:0,credits:999,finals:5}),false);assert.equal(ward.eligible(skin.req,{personal:999,personalFinals:1}),true);if(skin.req.final)assert.equal(ward.eligible(skin.req,{personal:999,finals:99}),false);
 for(const [slot,id] of Object.entries(skin.preset))assert.ok(id==='none'||ward.slotsFor(who).find(x=>x.id===slot)?.items.some(x=>x.id===id),who+' '+skin.id+' '+slot+' '+id)}
 }
});
