'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('public modal inherits global theme tokens instead of defining a private dark palette',()=>{
 const css=read('meal-planner.css'),rule=css.match(/\.mp-public-modal\{([^}]+)\}/)[1];
 assert.doesNotMatch(rule,/--(?:text|panel2?|line|muted|green|red)\s*:/);
 assert.match(rule,/color:var\(--text\)/);
 assert.match(css,/\.mp-public-dialog\{[^}]*background:var\(--panel\)/);
 assert.match(css,/\.mp-public-dialog>header button\{[^}]*background:var\(--panel2\)/);
});
test('weekly, session and readiness rating controls follow the configured action colors',()=>{
 const f=read('client-feedback.js'),r=read('readiness-questionnaire.js');
 assert.match(f,/\.ufb-scale button\.on,\.ufb-choice button\.on\{background:var\(--action\)!important;color:var\(--action-text\)!important/);
 assert.match(f,/\.ufb-main\{[^}]*background:var\(--action\)!important;color:var\(--action-text\)!important/);
 assert.match(r,/\.rq227-score\.on\{background:var\(--action\)!important;color:var\(--action-text\)!important/);
 assert.match(f,/mpPublicModal #sheet > \.ufb-root > h2/);
});
test('app and public preview load identical revised feedback and modal assets',()=>{
 const main=read('index.html'),pub=read('progress.html');
 for(const name of ['client-feedback.js','meal-planner.css']){
 const version=h=>h.match(new RegExp(name.replace('.','\\.')+'\\?v=(\\d+)'))?.[1];
 assert.ok(version(main));assert.equal(version(main),version(pub));
 }
 assert.equal(main.match(/__unvrslRelease='(v\d+)'/)[1],read('public-progress.js').match(/PUBLIC_RELEASE='(v\d+)'/)[1]);
});
