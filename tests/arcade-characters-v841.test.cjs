'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../arcade-domain.js'),W=require('../arcade-wardrobe.js');
const rec=(sessionId,hero)=>({sessionId,...(hero?{hero}:{}),work:1});
test('new campaign credits and finisher trophies are personal while legacy rewards remain unlocked',()=>{
 const ledger={tracks:{a:{records:[rec('old'),rec('p1','plate'),rec('p2','plate'),rec('s1','shaker'),rec('p1','plate')],victory:true,victoryHero:'plate',archive:[{records:[rec('old2')]}]}}};
 const p=A.characterProgress(ledger,'plate'),s=A.characterProgress(ledger,'shaker'),k=A.characterProgress(ledger,'kettlebell');
 assert.deepEqual([p.personal,p.legacy,p.credits,p.finals,p.personalFinals],[2,2,4,2,1]);
 assert.deepEqual([s.personal,s.legacy,s.credits,s.finals,s.personalFinals],[1,2,3,1,0]);
 assert.deepEqual([k.personal,k.legacy,k.credits,k.finals],[0,2,2,1]);
 assert.equal(A.heroProgress(ledger).credits,5);assert.equal(A.gymProgress(ledger).credits,5);
 assert.equal(A.characterProgress({tracks:{a:{records:[rec('x','plate')]}}},'shaker').credits,0);
 assert.equal(A.weekWinner({complete:true,days:[{done:true,result:{hero:'plate',completedAt:1}},{done:true,result:{hero:'shaker',completedAt:3}}]}),'shaker');
 assert.equal(A.weekWinner({complete:false,days:[{done:true,result:{hero:'plate',completedAt:1}}]}),null);
 assert.equal(A.weekWinner({complete:true,days:[{done:true,result:{completedAt:1}}]}),null);
});
test('each hero has three personal signature skins and six own gear items, with complete three-column groups',()=>{
 const items=new Set();
 for(const h of W.HEROES){
  const skins=W.skins(h),special=skins.filter(x=>x.exclusive);
  assert.equal(skins.length,50);assert.equal(special.length,3);assert.equal(special.filter(x=>W.eligible(x.req,{credits:60,personal:0,finals:1})).length,0);
  assert.equal(special.filter(x=>W.eligible(x.req,{personal:6})).length,2);
  assert.equal(W.normalize({skin:'s12'},h,{credits:60,personal:0}).skin,'s0');
  assert.equal(W.normalize({skin:'s12'},h,{credits:1,personal:1}).skin,'s12');
  const slots=W.slotsFor(h);assert.deepEqual(slots.map(x=>x.items.length),[18,9,12,9,6,36]);
  const gear=slots.flatMap(s=>s.items.filter(x=>x.exclusive).map(x=>({...x,slot:s.id})));
  assert.equal(gear.length,6);
  for(const g of gear){
   assert.ok(!items.has(g.id));items.add(g.id);
   assert.match(W.gearIcon(g.slot,g.id),/<svg/);
   assert.equal(W.normalize({[g.slot]:g.id},h,{personal:60})[g.slot],g.id);
   for(const other of W.HEROES.filter(x=>x!==h))assert.equal(W.normalize({[g.slot]:g.id},other,{personal:60})[g.slot],'auto');
  }
  for(const skin of special){const personal=skin.req.personal,look=W.resolve({...W.defaultLook(),skin:skin.id},h);for(const slot of slots){const row=slot.items.find(x=>x.id===look[slot.id]);assert.ok(row&&W.eligible(row.req,{personal,credits:personal}),h+' '+skin.id+' '+slot.id)}}
 }
 assert.equal(items.size,24);
});

