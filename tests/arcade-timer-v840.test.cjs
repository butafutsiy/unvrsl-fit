'use strict';
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const W=require('../arcade-wardrobe.js');
test('the timer keeps sneaker IDs, 14 vector poses, PNG atlas, and all prior equipment',()=>{
 const vector=JSON.parse(fs.readFileSync('assets/arcade/vector.json')),manifest=JSON.parse(fs.readFileSync('assets/arcade/manifest.json'));
 assert.equal(W.HEROES.length,4);assert.ok(W.HEROES.includes('sneaker'));
 assert.equal(manifest.sneaker.length,14);assert.deepEqual(Object.keys(vector.sneaker),manifest.sneaker);
 for(const pose of manifest.sneaker){
  const svg=vector.sneaker[pose];assert.match(svg,/data-timer-base="true"/);assert.match(svg,/data-timer-body="true"/);
  assert.equal(svg,fs.readFileSync('assets/arcade/sneaker/'+pose+'.svg','utf8'));
  assert.doesNotMatch(svg,/M119 129 Q122/);
 }
 const raw={skin:'s11',head:'crown',eyes:'sport',neck:'sash',wrist:'watch',back:'pack',badge:'medal'};
 assert.deepEqual(W.normalize(raw,'sneaker',{credits:60,finals:1}),raw);
 assert.equal(W.skins('sneaker').length,50);
 const ui=fs.readFileSync('arcade-ui.js','utf8'),sw=fs.readFileSync('sw.js','utf8'),ward=fs.readFileSync('arcade-wardrobe.js','utf8');
 assert.match(ui,/sneaker:'Секундомер'/);assert.match(ui,/sneaker\.png\?v=840/);assert.match(sw,/sneaker\.png\?v=840/);assert.match(ward,/vector\.json\?v=840/);assert.match(sw,/vector\.json\?v=840/);
});

