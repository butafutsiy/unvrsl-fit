'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const M=require('../measurement-contours-v881.js');
const rows=[
 {date:'2026-10-01',measurements:{chest:98,waist:84,abdomen:90,hips:99,thigh:59,arm:34,calf:39}},
 {date:'2026-11-01',measurements:{chest:101,waist:81,hips:100,thigh:61,arm:36}},
 {date:'2026-12-01',measurements:{chest:103,waist:78,abdomen:85,hips:101,thigh:62,arm:37,calf:38}},
 {date:'2026-12-02',measurements:{weight:'80',chest:null,waist:'',calf:0}}
];
const norm=M.normalize(rows);assert.equal(norm.length,3);assert.equal(norm[1].measurements.calf,undefined);
assert.equal(M.factors(norm[2],norm[0]).chest>1,true);assert.equal(M.factors(norm[2],norm[0]).waist<1,true);
const comp=M.choose(norm,norm.map(r=>r.date),'female');
assert.equal(comp.layers[1].paths.calf,undefined);assert.equal(comp.layers[2].paths.calf!==undefined,true);
assert.notEqual(comp.layers[0].paths.chest,comp.layers[2].paths.chest);assert.notEqual(comp.layers[0].paths.waist,comp.layers[2].paths.waist);
const independent=M.choose(M.normalize([rows[0],{date:'2026-12-01',measurements:{...rows[0].measurements,chest:115}}]),['2026-10-01','2026-12-01'],'male');
assert.equal(independent.layers[0].paths.waist,independent.layers[1].paths.waist);
assert.notEqual(M.body('male'),M.body('female'));assert.doesNotMatch(M.body('male'),/NaN|Infinity/);
assert.equal(M.choose(norm,['2026-11-01'],'male').layers[0].paths.calf,undefined);
assert.doesNotMatch(M.html([{date:'2026-12-01',measurements:{chest:null}}],{}),/data-mb-path/);
const f=p=>path.join(__dirname,'..',p);
const styles=fs.readFileSync(f('progress.html'),'utf8').match(/<style[^>]*>[\s\S]*?<\/style>/g).join('');
const base='<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:12px;box-sizing:border-box;font:14px Arial,sans-serif;--panel:#fff;--panel2:#f2f2f4;--line:#ddd;--text:#202126;--muted:#666;background:var(--panel);color:var(--text)}html[data-theme=dark] body{--panel:#1d1d1f;--panel2:#2b2b2e;--line:#444;--text:#eee;--muted:#aaa}*{box-sizing:border-box}</style>';
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const width of [320,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.route('https://fixture.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><head>'+base+styles+'</head><body><main class="pp-shell"><div id="progressRoot"></div></main></body></html>'}));
  // Existing real website read entry point; all data is synthetic and HTTPS intercepted.
  await page.goto('https://fixture.test/progress.html?view=website#w='+('a'.repeat(43)));
  await page.evaluate(rows=>{window.fetch=async (url,opt)=>{const p=JSON.parse(opt.body);if(p.action!=='web_read')throw Error('unexpected network request');return {ok:true,json:async()=>({data:{client:{id:'fixture',name:'Тестовый профиль',sex:'female'},measurements:rows,strength:[],home:{}},updated_at:'2026-12-01'})}}},rows);
  await page.addStyleTag({path:f('measurement-contours-v881.css')});await page.addScriptTag({path:f('measurement-contours-v881.js')});await page.addScriptTag({path:f('public-progress.js')});
  await page.locator('[data-home-section="measure"]>summary').click();await page.locator('.mb-body-svg').waitFor();
  const widget=page.locator('.mb-widget');assert.equal(await widget.locator('svg.mb-body-svg').count(),1);assert.equal(await widget.locator('.mb-zone-mark').count(),await widget.locator('.mb-zone-number').count());
  assert.equal(await widget.locator('[data-mb-date][aria-pressed=true]').count(),2);
  await widget.locator('[data-mb-date="2026-10-01"]').tap();assert.equal(await widget.locator('[data-mb-date][aria-pressed=true]').count(),3);
  assert.equal(await widget.locator('[data-mb-path="1-calf"]').count(),0);
  assert.match(await widget.locator('.mb-value').first().textContent(),/98.*101.*103/);
  const geom=await widget.evaluate(w=>{const fig=w.querySelector('.mb-body-svg').getBoundingClientRect(),box=w.getBoundingClientRect(),r=w.querySelector('.mb-comparison').getBoundingClientRect();return {window:innerWidth,document:document.documentElement.scrollWidth,figure:fig.width,box:box.width,grid:r.width,boxRight:box.right}});
  assert.ok(geom.document<=width+1,JSON.stringify(geom));assert.ok(geom.boxRight<=width+1);assert.ok(geom.figure>=85);
  if(process.env.MB_SCREEN_DIR){await widget.screenshot({path:path.join(process.env.MB_SCREEN_DIR,'contours-female-'+width+'-'+theme+'.png'),animations:'disabled'})}
  await widget.locator('[data-mb-sex]').selectOption('male');assert.equal(await widget.locator('[data-mb-sex]').inputValue(),'male');
  await widget.locator('[data-mb-tab="graphs"]').tap();await widget.locator('.pp-tabs').waitFor();await widget.locator('.pp-tabs button').last().tap();
  assert.equal(await widget.locator('[data-mb-tab="graphs"]').getAttribute('aria-pressed'),'true');
  await widget.locator('[data-mb-tab="history"]').tap();assert.ok(await widget.getByText('Все записи', {exact:false}).count());
  await widget.locator('[data-mb-tab="contours"]').tap();assert.equal(await widget.locator('[data-mb-date][aria-pressed=true]').count(),3);
  if(process.env.MB_SCREEN_DIR){await widget.screenshot({path:path.join(process.env.MB_SCREEN_DIR,'contours-'+width+'-'+theme+'.png'),animations:'disabled'})}
  console.log('public measurement entry',width,theme,JSON.stringify(geom));
  await page.close();
 }
 // Actual online trainer render module and online client's own check-ins stats.
 const p=await browser.newPage({viewport:{width:390,height:844}});
 await p.setContent('<!doctype html><html data-theme="light"><head>'+base+'</head><body><div id="coach"></div><div id="stats" class="active"></div></body></html>');
 await p.addStyleTag({path:f('measurement-contours-v881.css')});await p.addScriptTag({path:f('measurement-contours-v881.js')});await p.addScriptTag({path:f('trainer-client-progress.js')});
 await p.evaluate(rows=>{const m=TrainerClientProgress521.build({measurements:rows.map(x=>({measure_date:x.date,measurements:x.measurements})),weights:[],workouts:[],client:{sex:'male'}},{},{},null,'synthetic-online');document.getElementById('coach').innerHTML=TrainerClientProgress521.render(m,'measures',{period:'all'})},rows);
 await p.locator('#coach .mb-body-svg').waitFor();assert.equal(await p.locator('#coach [data-mb-sex]').inputValue(),'male');
 await p.evaluate(rows=>{window.st={accountOwnerId:'fixture-online',sessions:[]};window.cloud={user:{id:'fixture-online'},profile:{sex:'female'},client:{from(table){const x={select:()=>x,eq:()=>x,order:()=>x,limit:()=>Promise.resolve({data:table==='checkins'?rows.map(r=>({checkin_date:r.date,measurements:r.measurements})):[]})};return x}}}},rows);
 await p.addScriptTag({path:f('stats-dashboard.js')});await p.evaluate(()=>statsProgressRefresh());
 await p.locator('#stats .mb-body-svg').waitFor();assert.equal(await p.locator('#stats [data-mb-sex]').inputValue(),'female');await p.locator('#stats [data-mb-tab="graphs"]').click();assert.ok(await p.locator('#stats .mb-stat-chart').count());await p.close();
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
