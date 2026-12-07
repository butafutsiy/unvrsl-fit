'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const {summary,chart,distributionHtml}=require('../studio-ui.js');
test('volume uses actual exercise primary groups, excludes warmups, skips and cardio',()=>{
 const s={ex:[{bp:'chest',set:[{ok:true},{ok:false},{warmup:true},{skipped:true},{setRole:'test_preparation'}]},{bp:'upper arms',set:[{ok:true}]},{bp:'lower legs',set:[{}]},{bp:'cardio',set:[{ok:true}]},{set:[{}]}]};
 const r=summary(s,()=>null,x=>x.warmup);assert.equal(r.total,5);assert.equal(r.done,2);assert.equal(r.exercises,4);assert.equal(r.counts.chest,2);assert.equal(r.counts.arms,1);assert.equal(r.counts.legs,1);assert.equal(r.unknown,1);
 assert.match(chart(r),/>5<\/text>/);assert.match(distributionHtml(r),/Без категории: 1/);
 assert.equal(summary(null,()=>null,()=>false).total,0);
});
test('studio runtime is shared between stable and isolated beta output',()=>{
 const html=fs.readFileSync('dist/beta/index.html','utf8');
 const stable=fs.readFileSync('dist/index.html','utf8');
 const studioAsset=stable.match(/studio-ui\.js\?v=\d+/)?.[0];
 assert.ok(studioAsset,'stable Studio script must be versioned');
 assert.ok(html.includes(studioAsset),'beta and stable must load the same Studio version');
 assert.ok(fs.existsSync('dist/beta/studio-ui.js'));
 assert.match(fs.readFileSync('dist/beta/beta-basecoat.css','utf8'),/\.ub-ring-layout/);
});

test('home Studio removes duplicate shortcuts and uses a padded dumbbell SVG',()=>{
 const source=fs.readFileSync('studio-ui.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');
 assert.ok(!source.includes('data-bt-go="free"'));
 assert.ok(source.includes("home.querySelector('[data-bt-quick]')?.remove()"));
 assert.ok(source.includes('viewBox="0 0 220 160"'));
 assert.ok(source.includes('rotate(-25 110 80)'));
 assert.match(css,/\.ub-hero-art\{right:12px!important;top:50%!important/);
});

test('calendar keeps circular action and decorative dumbbell is mounted once in activity',()=>{const source=fs.readFileSync('studio-ui.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');assert.ok(source.includes("home.querySelector('.sd2-activity-card .sd2-activity-head')"));assert.ok(source.includes("!activityHead.querySelector('[data-ub-activity-art]')"));assert.ok(source.includes('art.innerHTML=dumbbell;activityHead.appendChild(art)'));assert.ok(!source.includes('plus.before(art)'));assert.match(css,/button\.plus\{[^}]*flex:0 0 44px!important;width:44px!important;height:44px!important/);assert.match(css,/button\.plus::before\{width:19px!important;height:2px!important/);assert.match(css,/button\.plus::after\{width:2px!important;height:19px!important/);assert.match(css,/\.sd2-activity-head\{display:grid!important;grid-template-columns:minmax\(0,1fr\) 48px/)});

test('activity header contains only its title before decorative artwork',()=>{const source=fs.readFileSync('home-stats.js','utf8');assert.ok(source.includes('<div class="sd2-activity-head"><h2>Активность</h2></div>'));assert.ok(!source.includes('<h2>Активность</h2><span>Тренировки</span>'))});
