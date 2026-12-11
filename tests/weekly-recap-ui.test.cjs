'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('weekly recap uses the original wordmark, theme, and one home entry',()=>{const r=read('weekly-recap.js'),logo=read('index.html').match(/<svg class="unvrsl-wordmark"[^]*?<\/svg>/)[0].match(/ d="([^"]+)"/)[1];assert.ok(r.includes(logo));assert.ok(r.includes('html[data-theme=light] .uwr-story'));assert.ok(r.includes("dataset.theme==='light'"));assert.match(require('../weekly-recap.js').teaser(),/Итоги недели/);assert.match(read('unvrsl-level.js'),/card\.append\(t\.content\.firstElementChild\)/);assert.doesNotMatch(read('home-stats.js'),/WeeklyRecap\?\.teaser/)});
