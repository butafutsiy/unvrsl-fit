'use strict';
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const W=require('../arcade-wardrobe.js'),A=require('../arcade-domain.js');
test('every equipment slot has exactly a multiple of three options, all items have distinct identifiers and actual monochrome icon',()=>{
 assert.deepEqual(W.slots.map(x=>x.items.length),[15,9,12,9,6,9]);
 assert.equal(W.slots.reduce((a,s)=>a+s.items.length-2,0),48);
 for(const slot of W.slots){assert.equal(new Set(slot.items.map(x=>x.id)).size,slot.items.length);assert.equal(new Set(slot.items.map(x=>W.gearIcon(slot.id,x.id))).size,slot.items.length)}
});
test('new pose unlocks at 60 unique Arcade credits without changing existing ranks or trophy gate',()=>{
 const ledger=n=>({tracks:{test:{records:Array.from({length:n},(_,i)=>({sessionId:'s'+i,weekNumber:i+1,dayId:'d'+i}))}}});
 const p=A.heroProgress(ledger(59));assert.equal(p.level,7);assert.equal(p.next,60);
 const q=A.heroProgress(ledger(60));assert.equal(q.level,8);assert.equal(q.next,null);assert.equal(q.finals,0);
 const js=fs.readFileSync('arcade-ui.js','utf8'),manifest=JSON.parse(fs.readFileSync('assets/arcade/manifest.json'));
 for(const [who,pose] of Object.entries({kettlebell:'encourage',plate:'cheer',shaker:'checklist',sneaker:'laces'})){
  assert.ok(manifest[who].includes(pose));assert.match(js,new RegExp(who+":\\['normal'[^\\]]*'"+pose+"'\\]"));
 }
 assert.match(js,/\[\.\.\.basePoses,'trophy'\]\.map/);
});
