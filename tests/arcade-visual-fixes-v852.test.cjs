'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../arcade-gym-life.js'),W=require('../arcade-wardrobe.js');
test('all 35 new themed costumes have distinct garment art and all four heroes have 50 skins',()=>{
 const outfits=Array.from({length:35},(_,i)=>W.collectionCostume('s'+(i+15)));
 assert.ok(outfits.every(Boolean));assert.equal(new Set(outfits).size,35);
 for(const who of ['kettlebell','plate','shaker','sneaker'])assert.equal(W.skins(who).length,50);
});
test('preview is attached before image request and eagerly decoded',()=>{
 const OldImage=global.Image;let child,animated=0,ready=false;
 class MockImage{constructor(){this.style={}}set src(value){assert.equal(child,this);assert.equal(this.loading,'eager');assert.equal(value,'data:image/svg+xml,test');this.onload()}}
 global.Image=MockImage;try{const node={isConnected:true,replaceChildren(img){child=img},classList:{add(c){assert.equal(c,'arcade-vector-ready');ready=true}}};assert.equal(W.mountPreview(node,'data:image/svg+xml,test',()=>animated++),true);assert.equal(animated,1);assert.equal(ready,true);assert.equal(child.style.visibility,'')}finally{global.Image=OldImage}
});
test('pull-up equipment and grip endpoints remain locked to the same bar for every hero',()=>{
 const rack=G.available(2)[1];assert.equal(rack.name,'Турник');assert.match(G.pullupArt(),/data-hq-equipment="pullup-bar"/);
 for(const who of Object.keys(G.mouths))for(const action of rack.actions)for(const t of [0,.25,.5,.75,1]){
  const p=G.pose(action,t,who);assert.deepEqual(p.arms.map(a=>G.project(rack.x,rack.y,a)),G.rackGrips());
 }
});
test('water bottle is upright at rest and the raised mouthpiece meets each hero mouth',()=>{
 assert.equal(G.baseStations[0].actions[0],'water');assert.match(G.waterStationArt(),/water-station/);
 for(const who of Object.keys(G.mouths)){
  assert.ok(G.sip(0,who).angle===0);assert.ok(G.sip(1,who).angle===0);
  const p=G.sip(.4,who),r=p.angle*Math.PI/180;assert.equal(p.angle,-105);
  const tip=[p.hand[0]-G.bottleTip[1]*Math.sin(r),p.hand[1]+G.bottleTip[1]*Math.cos(r)];assert.ok(tip.every((x,i)=>Math.abs(x-G.mouths[who][i])<1e-8));
 }
});
