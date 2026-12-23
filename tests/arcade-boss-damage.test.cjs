'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../arcade-boss-damage.js');
const A=require('../arcade-domain.js');
const ids=['inertia','excuses','plateau','impatience','monotony','doubt','barrier','final'];
test('visual damage follows the existing HP values; five credits show all six stages',()=>{
 for(let hp=5;hp>=0;hp--)assert.equal(D.stage({total:5,remaining:hp}),5-hp);
 assert.equal(D.stage({total:2,remaining:1}),2);
 assert.equal(D.stage({total:1,remaining:1}),0);
 assert.equal(D.stage({total:0,remaining:0}),0);
 assert.equal(D.stage({total:5,remaining:-1}),0);
 assert.equal(D.stage({total:5,remaining:2,defeated:true}),3);
 const w={index:0,total:5,completed:3,closed:true};
 const b=A.weeklyBoss({week:w,weeks:[w,{index:1}]});
 assert.equal(b.closed,true);assert.equal(b.defeated,false);assert.equal(D.stage(b),3);
});
test('all eight body types preserve their silhouette and have five unique cumulative scuff patterns and different poses',()=>{
 const patterns=[];
 for(const id of ids){
  const rival={id,body:'<rect data-test-body="1" x="40" y="40" width="100" height="80" />'};
  const renders=Array.from({length:6},(_,i)=>D.render(rival,{total:5,remaining:5-i}));
  assert.equal(new Set(renders).size,6);
  for(let i=0;i<6;i++){
   assert.match(renders[i],new RegExp('data-rival="'+id+'"'));
   assert.match(renders[i],new RegExp('data-damage-stage="'+D.tiers[i]+'"'));
   assert.equal((renders[i].match(/class="rival-arm /g)||[]).length,2);
   assert.match(renders[i],/data-test-body/);
   assert.equal(renders[i].includes('rival-dizzy'),i===5);
   assert.equal(renders[i].includes('rival-damage'),i>0);
   if(i>0)assert.notEqual(renders[i].match(/<g class="rival-face">(.*?)<\/g>/)?.[1],renders[i-1].match(/<g class="rival-face">(.*?)<\/g>/)?.[1]);
  }
  patterns.push(renders[4].match(/<g class="rival-damage".*?<\/g>/)[0]);
 }
 assert.equal(new Set(patterns).size,8);
});
