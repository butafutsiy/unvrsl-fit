'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const motion=require('../arcade-skin-motion.js');
const wardrobe=require('../arcade-wardrobe.js');
const css=fs.readFileSync(path.join(__dirname,'../arcade-skin-motion.css'),'utf8');
test('every one of the 60 existing hero skins has a unique purposeful choreography',()=>{
 const ids=new Set(),frames=new Set();
 for(const who of wardrobe.HEROES)for(const skin of wardrobe.skins(who)){
   const p=motion.profile(who,skin.id);
   assert.ok(p,who+':'+skin.id);
   assert.equal(p.id,who+'-'+skin.id);
   ids.add(p.id);
   frames.add(JSON.stringify(p.frames)); // distinct paths, not just distinct names or timings
   assert.equal(p.id,motion.profile(who,{skin:skin.id}).id);
   assert.ok(p.name.length>4);
   assert.match(css,new RegExp('data-arcade-skin-motion="'+p.id+'"'));
   assert.ok(css.includes('arcade-skin-'+p.id+' '+p.duration+'ms ease-in-out 1!important'));
   assert.ok(css.includes('@keyframes arcade-skin-'+p.id+'{'));
 }
 assert.equal(ids.size,60);assert.equal(frames.size,60);
 assert.equal(Object.keys(motion.profiles).length,60);
});
test('all motion is finite, gentle, with unchanged start and final poses',()=>{
 for(const profile of Object.values(motion.profiles)){
   assert.ok(profile.duration>=1400&&profile.duration<=3400);
   assert.deepEqual(profile.frames[0],[0,0,0,0,1,1]);
   assert.deepEqual(profile.frames.at(-1),[100,0,0,0,1,1]);
   for(let i=1;i<profile.frames.length;i++){
     const [t,x,y,r,sx,sy]=profile.frames[i];
     assert.ok(t>profile.frames[i-1][0]);
     assert.ok(Math.abs(x)<=3&&y>=-6&&y<=0&&Math.abs(r)<=6);
     assert.ok(sx>=.95&&sx<=1.05&&sy>=.94&&sy<=1.055);
   }
 }
 assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important;transform:none!important/);
});
test('only explicit hero or preview nodes are decorated; apply is idempotent and keeps wardrobe/pose values',()=>{
 const attrs=new Map(),written=[];
 const node={dataset:{arcadeWho:'shaker',arcadePose:'water',arcadeLook:'{"skin":"s12","head":"sh_chef"}'},getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>{written.push([k,v]);attrs.set(k,v)},removeAttribute:k=>attrs.delete(k)};
 assert.equal(motion.apply(node).id,'shaker-s12');assert.equal(motion.apply(node).id,'shaker-s12');
 assert.equal(written.length,1);assert.equal(node.dataset.arcadePose,'water');assert.equal(JSON.parse(node.dataset.arcadeLook).head,'sh_chef');
 assert.equal(motion.replay(node).id,'shaker-s12');assert.equal(written.length,2);
 assert.equal(motion.decorate({querySelectorAll:s=>{assert.equal(s,'.arcade-hq-hero[data-arcade-who][data-arcade-look]');return [node]}}),1);
 assert.equal(motion.apply({dataset:{arcadeWho:'unknown',arcadeLook:'{}'}}),false);
 assert.equal(motion.apply({dataset:{arcadeWho:'shaker',arcadeLook:'{broken'}}),false);
});
