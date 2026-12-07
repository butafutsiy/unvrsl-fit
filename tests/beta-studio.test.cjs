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
