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

test('home Studio removes duplicate shortcuts and uses a horizontal dumbbell SVG',()=>{
 const source=fs.readFileSync('studio-ui.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');
 assert.ok(!source.includes('data-bt-go="free"'));
 assert.ok(source.includes("home.querySelector('[data-bt-quick]')?.remove()"));
 assert.ok(source.includes('viewBox="0 0 24 24"'));
 assert.ok(!source.includes('rotate(-25 110 80)'));
 assert.match(css,/\.ub-hero-art\{right:12px!important;top:50%!important/);
});

test('calendar keeps circular action and decorative biceps is mounted once in activity',()=>{const source=fs.readFileSync('studio-ui.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');assert.ok(source.includes("home.querySelector('.sd2-activity-card .sd2-activity-head')"));assert.ok(source.includes("!activityHead.querySelector('[data-ub-activity-art]')"));assert.ok(source.includes('art.innerHTML=biceps;activityHead.appendChild(art)'));assert.ok(!source.includes('plus.before(art)'));assert.match(css,/button\.plus\{[^}]*flex:0 0 44px!important;width:44px!important;height:44px!important/);assert.match(css,/button\.plus::before\{width:19px!important;height:2px!important/);assert.match(css,/button\.plus::after\{width:2px!important;height:19px!important/);assert.match(css,/\.sd2-activity-head\{display:grid!important;grid-template-columns:minmax\(0,1fr\) 48px/)});

test('activity header contains only its title before decorative artwork',()=>{const source=fs.readFileSync('home-stats.js','utf8');assert.ok(source.includes('<div class="sd2-activity-head"><h2>Активность</h2></div>'));assert.ok(!source.includes('<h2>Активность</h2><span>Тренировки</span>'))});

test('completed distribution counts only performed working sets, not planned sets or cardio',()=>{const s={ex:[{bp:'chest',set:[{ok:true},{ok:false},{ok:true,warmup:true},{ok:true,skipped:true}]},{bp:'lower legs',set:[{ok:true},{ok:true},{ok:false}]},{bp:'cardio',set:[{ok:true}]}]};const m=summary(s,()=>null,x=>x.warmup,true);assert.equal(m.total,3);assert.equal(m.done,3);assert.equal(m.counts.chest,1);assert.equal(m.counts.legs,2);assert.match(chart(m),/>3<\/text>/);});
test('completion owns distribution, picker renders weeks and days and timer follows theme',()=>{const ui=fs.readFileSync('studio-ui.js','utf8'),wc=fs.readFileSync('workout-completion.js','utf8'),pick=fs.readFileSync('start-program-picker.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');assert.ok(ui.includes("start.querySelector('[data-ub-volume]')?.remove()"));assert.ok(wc.includes('api.summary(s,e=>workoutRegistry.resolve(e),x=>A.warmup(x),true,completed)'));assert.ok(wc.includes('${compare}${distribution}'));assert.ok(pick.includes('class="start-picker-body"'));assert.ok(pick.includes('id="startPickerDays"'));assert.ok(pick.includes('modal(html);'));assert.match(css,/#timer\.timer\.show #tt\{display:block!important;color:var\(--text\)!important/);assert.match(css,/#startPickerDays\{display:block!important;visibility:visible!important/)});

test('home workout card replaces duplicate draft without hiding pending completion',()=>{const ui=fs.readFileSync('studio-ui.js','utf8'),wc=fs.readFileSync('workout-completion.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');assert.ok(ui.includes("if(active)home.querySelectorAll('[data-workout-draft]').forEach(x=>x.remove())"));assert.ok(wc.includes('root?.id==="home"&&W.UNVRSLStudio&&!st.current.ended&&!st.current.pendingCompletion'));assert.ok(ui.includes('active&&typeof W.resumeWorkoutDraft'));assert.ok(ui.includes('W.inspectWorkoutDraft?.()'));assert.ok(ui.includes('W.cancelWorkout?.()'));assert.match(css,/\.ub-hero-art\{position:static!important/);assert.match(css,/\.ub-hero h2\{max-width:100%!important/);assert.ok(ui.includes('const biceps='))});

test('hero and activity use matching 36px outlined icons without overlap',()=>{const ui=fs.readFileSync('studio-ui.js','utf8'),css=fs.readFileSync('beta-basecoat.css','utf8');assert.ok(ui.includes('M12.409 13.017'));assert.ok(ui.includes('Lucide biceps-flexed, ISC license'));assert.ok(ui.includes('M8 10h8M8 14h8'));assert.match(css,/\.ub-hero-art\{position:static!important[^}]*width:36px!important;height:36px!important;opacity:\.50!important/);assert.match(css,/\.ub-activity-art\{width:36px!important;height:36px!important;opacity:\.50!important/)});
