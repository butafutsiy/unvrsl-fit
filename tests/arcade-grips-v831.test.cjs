'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const root='assets/arcade';
const cases={kettlebell:['coach','lift','medal','trophy'],plate:['cheer','record','spotter','trophy'],shaker:['checklist','meal','protein','refill','sleep','trophy','water'],sneaker:['finish','laces','trophy']};
test('all 18 corrected poses layer anchored items behind the hand, unchanged 14-tile layout',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
 for(const [who,poses] of Object.entries(cases)){
   assert.equal(manifest[who].length,14);
   const p=fs.readFileSync(path.join(root,who+'.png'));assert.equal(p.readUInt32BE(16),1280);assert.equal(p.readUInt32BE(20),1280);assert.ok(p.length<150000);
   for(const pose of poses){
     assert.ok(manifest[who].includes(pose));const source=fs.readFileSync(path.join(root,who,pose+'.svg'),'utf8');
     assert.match(source,/data-grip="(?:left|right|laces)"/);
     const hand=source.search(/<g transform="translate\([\d.]+ [\d.]+\) rotate\([-\d.]+\) scale\(1 1\)">/);
     assert.ok(hand>=0);assert.ok(source.indexOf('data-grip=')<hand,who+'/'+pose);
   }
 }
 assert.match(fs.readFileSync('arcade-ui.js','utf8'),/\.png\?v=831/);
});
