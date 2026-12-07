'use strict';
const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const css=fs.readFileSync('beta-basecoat.css','utf8'),home=fs.readFileSync('home-stats.js','utf8');
test('Studio mono startup preserves contrast in light and dark',()=>{assert.match(css,/\[data-theme="light"\]\[data-accent-mode="mono"\][^\n]*\.u-progress i\{background:#27272a!important/);assert.match(css,/\[data-theme="dark"\]\[data-accent-mode="mono"\][^\n]*\.u-progress i\{background:#ffffff!important/)});
test('Studio targets actual activity grid and removes touching backgrounds',()=>{assert.match(home,/class="sd2-activity-summary"/);assert.match(css,/\.sd2-activity-summary\{background:transparent!important/);assert.match(css,/\.sd2-activity-metric\{[^}]*background:transparent!important/)});
test('Studio bar shows one play glyph and active label',()=>{assert.match(css,/button\[data-p="start"\] \.ico>\*\{display:none!important/);assert.match(css,/button\.active::after\{content:attr\(aria-label\)!important/);assert.match(css,/button\.active\[data-p="programs"\]::after\{content:"Программы"!important;font-size:8px!important/) });
