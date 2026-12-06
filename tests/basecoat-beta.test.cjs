'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('beta shell opts into a separate design layer without Basecoat JS',()=>{
 const html=read('index.html'),css=read('basecoat-beta.css');
 assert.match(html,/data-ui-beta="basecoat"/);
 assert.match(html,/basecoat-beta\.css\?v=615/);
 assert.match(css,/@import url\("\.\/basecoat-vendor\.css"\) layer\(unvrsl-basecoat\)/);
 assert.doesNotMatch(html,/<script[^>]+src="[^"]*basecoat/);
 assert.match(css,/data-theme="light"/);
});
test('existing accent and theme preferences remain authoritative',()=>{
 const css=read('basecoat-beta.css'),app=read('app.js');
 assert.doesNotMatch(css,/--(?:accent|green|action)\s*:/);
 assert.match(css,/--primary:var\(--action\)/);
 assert.match(app,/function setAccent\(c\)/);
 assert.match(app,/function setTheme\(theme\)/);
 assert.match(css,/background:var\(--action\)!important/);
});
test('beta does not register a worker on the existing production hostname',()=>{
 assert.match(read('index.html'),/location\.hostname!=='butafutsiy\.github\.io'/);
 assert.match(read('.github/workflows/pages.yml'),/branches: \["main"\]/);
});
