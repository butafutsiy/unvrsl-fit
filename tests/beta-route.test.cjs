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
 assert.deepEqual(fs.readFileSync('dist/index.html'),fs.readFileSync('index.html'));
});
