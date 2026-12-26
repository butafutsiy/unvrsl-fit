'use strict';
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const W=require('../arcade-wardrobe.js');
test('50 monochrome costume presets for each of four mascots and all original vectors are retained',()=>{
 const pack=JSON.parse(fs.readFileSync('assets/arcade/vector.json'));
 const manifest=JSON.parse(fs.readFileSync('assets/arcade/manifest.json'));
 for(const who of W.HEROES){const skins=W.skins(who);assert.equal(skins.length,50);assert.equal(new Set(skins.map(x=>x.name)).size,50);assert.equal(new Set(skins.map(x=>JSON.stringify(x.preset))).size,50);assert.equal(Object.keys(pack[who]).length,14);
  for(const pose of manifest[who])assert.equal(pack[who][pose],fs.readFileSync('assets/arcade/'+who+'/'+pose+'.svg','utf8'));
 }
 assert.equal(W.slots.length,6);assert.ok(W.slots.reduce((a,s)=>a+s.items.length-2,0)>=30);
 const js=fs.readFileSync('arcade-wardrobe.js','utf8');
 for(const color of js.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)||[]){const c=color.slice(1).toLowerCase();assert.ok(c.length===3?c[0]===c[1]&&c[1]===c[2]:c.slice(0,2)===c.slice(2,4)&&c.slice(2,4)===c.slice(4,6),color)}
});
test('equipping is local and gated by Arcade credits, final outfit not purchasable; auto inherits preset',()=>{
 const raw={skin:'s11',head:'crown',eyes:'sport',neck:'sash',wrist:'cuff',back:'cape',badge:'medal'};
 assert.deepEqual(W.normalize(raw,'plate',{credits:0,finals:0}),W.defaultLook());
 assert.equal(W.normalize(raw,'plate',{credits:60,finals:0}).skin,'s0');
 assert.equal(W.normalize(raw,'plate',{credits:60,finals:1}).skin,'s11');
 assert.deepEqual(W.normalize(raw,'plate',{credits:60,finals:1}),raw);
 assert.equal(W.resolve({...W.defaultLook(),skin:'s11'},'plate').head,'crown');
 assert.equal(W.resolve({...W.defaultLook(),skin:'s11',head:'none'},'plate').head,'none');
 assert.equal(W.normalize({skin:'__proto__',head:'<svg>'},'plate',{credits:999}).head,'auto');
 assert.equal(W.eligible('final',{credits:999,finals:0}),false);
});
test('route has no second mascot and wardrobe is in the existing shell',()=>{
 const js=fs.readFileSync('arcade-ui.js','utf8'),html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.doesNotMatch(js.slice(js.indexOf('function route(m)'),js.indexOf('function weekMarkup(m)')),/mascot\(/);
 assert.match(html,/arcade-wardrobe\.js\?v=(?:83[3456789]|84[01238]|85[126])/);assert.match(sw,/vector\.json\?v=840/);
 assert.match(js,/ward\.eligible\(item\.req,h\.progress\)/);
});

