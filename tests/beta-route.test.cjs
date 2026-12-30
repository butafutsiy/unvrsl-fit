'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('beta storage never reads, clears or writes stable state',()=>{
 const map=new Map([['unvrsl-fit-v3','stable'],['unvrsl-appearance-v1','stable appearance']]);
 const storage={get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const calls=[];const window={localStorage:storage,sessionStorage:storage,indexedDB:{open:(...a)=>calls.push(a),deleteDatabase(){},cmp(){}},addEventListener(){}};
 vm.runInNewContext(fs.readFileSync('scripts/beta-storage.js','utf8'),{window,console});
 assert.equal(window.__unvrslBetaStorageReady,true);assert.equal(window.localStorage.getItem('unvrsl-fit-v3'),null);
 window.localStorage.setItem('unvrsl-fit-v3','beta');assert.equal(map.get('unvrsl-fit-v3'),'stable');assert.equal(window.localStorage.getItem('unvrsl-fit-v3'),'beta');
 assert.equal(window.localStorage.length,1);window.localStorage.clear();assert.equal(map.size,2);
 window.indexedDB.open('unvrsl-fit-fallback',1);assert.deepEqual(calls,[['unvrsl-ui-beta-v1:unvrsl-fit-fallback',1]]);
});
test('published beta is gated, local only, without worker or alternate HTML entry points',()=>{
 const html=fs.readFileSync('dist/beta/index.html','utf8');
 assert.match(html,/__unvrslBetaStorageReady/);assert.match(html,/Content-Security-Policy/);
 assert.doesNotMatch(html,/serviceWorker\.register\(/);assert.equal(fs.existsSync('dist/beta/sw.js'),false);
 assert.equal(fs.existsSync('dist/beta/manifest.webmanifest'),false);
 assert.match(fs.readFileSync('dist/beta/cloud.js','utf8'),/function cloudConfig\(\)\{return \{url:'',anonKey:''\}\}/);
 assert.ok(fs.statSync('dist/beta/basecoat-vendor.css').size>1000);
 // Beta must leave the production build untouched, including the split catalog.
 const names=['meal-recipes-data','nutrition-foods-data','nutrition-labels-data','everyday-recipes-data','meal-catalog'];
 const data=names.map(name=>fs.readFileSync(name+'.js','utf8')).join('\n;\n');
 const hash=require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,16);
 const asset='meal-reference-'+hash+'.js';
 assert.equal(fs.readFileSync('dist/'+asset,'utf8'),data);
 const expected=fs.readFileSync('index.html','utf8')
   .replace(/<script src="(?:meal-recipes-data|nutrition-foods-data|nutrition-labels-data|everyday-recipes-data|meal-catalog)\.js\?v=\d+"><\/script>/g,'')
   .replace('</head>','<link rel="unvrsl-catalog" href="'+asset+'"></head>');
 const actual=fs.readFileSync('dist/index.html','utf8');
 const tags=s=>[...s.matchAll(/<script src="([^"]+)"([^>]*)>/g)].flatMap(([,url,attrs])=>{
   const packed=attrs.match(/data-packed="([^"]+)"/)?.[1];
   if(packed){
     const names=packed.split(' ');
     assert.equal(fs.readFileSync('dist/'+url,'utf8'),names.map(n=>fs.readFileSync(n+'.js','utf8')).join('\n;\n'));
     return names;
   }
   return [url.replace(/^catalog-[a-f0-9]+\.js$/,'exercise-catalog.js').split('.')[0]];
 });
 assert.deepEqual(tags(actual),tags(expected));
 assert.ok(actual.includes(asset));
 assert.ok(actual.length<expected.length);
 assert.ok(html.includes(asset));
 assert.equal(fs.readFileSync('dist/beta/'+asset,'utf8'),data);
});
