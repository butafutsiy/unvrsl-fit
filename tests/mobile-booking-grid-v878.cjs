'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const file=f=>path.join(__dirname,'..',f);
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
const next=new Date(day+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+7-((next.getUTCDay()+6)%7));const week=next.toISOString().slice(0,10);
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [320,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.setContent('<!doctype html><html data-theme="'+theme+'"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{--panel:#fff;--panel2:#f3f3f5;--line:#ddd;--text:#171719;--muted:#666;--action:#242428;--action-text:#fff;--surface:#fff;--surface-raised:#f3f3f5}html[data-theme=dark]{--panel:#1d1d1f;--panel2:#2b2b2e;--line:#444;--text:#eee;--muted:#aaa;--action:#eee;--action-text:#171719;--surface:#1d1d1f;--surface-raised:#2b2b2e}body{margin:0;padding:16px;background:var(--panel);font:14px Arial,sans-serif;color:var(--text);box-sizing:border-box}*{box-sizing:border-box}button{font:inherit}</style></head><body><main id="clients" class="active"><section id="offlineClientsPane"><div id="journal"></div></section></main></body></html>');
  await page.addStyleTag({path:file('offline-journal-v786.css')});await page.addStyleTag({path:file('booking-v877.css')});
  await page.evaluate(week=>{
   const client=(id,extra={})=>({id,name:'Synthetic '+id,price:6000,balance:4,lessons:8,...extra});
   const session=(id,clientId,time,extra={})=>({id,clientId,date:week,time,status:'planned',...extra});
   const payload={clients:[client('a'),client('p',{paused:true,pauseFrom:week})],sessions:[
    session('s1','a','09:00'),session('s2','a','10:30'),session('s3','p','13:00'),
    session('s4','a','16:00',{status:'cancelled'}),session('s5','a','19:00',{scopeMode:'once',scopeOrigin:{date:week,time:'18:00'}})
   ],payments:[],history:[],repeatWeek:null};
   window.calls=[];window.sent=[];window.cloud={user:{id:'synthetic-trainer'},client:{rpc:async(name,p)=>{
    window.calls.push({name,...p});return {data:{week,id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',revision:4,slots:p.p_slots===null?[{date:week,time:'08:00'}]:p.p_slots}}}}};
   window.Telegram={WebApp:{initData:'synthetic',openTelegramLink:u=>window.sent.push(u)}};
   window.fixture={root:document.getElementById('journal'),cloud,doc:{revision:4,localVersion:0,cloudSyncVersion:0,pendingCount:0,payload}};
  },week);
  await page.addScriptTag({path:file('booking-coach-v877.js')});await page.addScriptTag({path:file('offline-journal-v786.js')});
  await page.evaluate(()=>UnvrslOfflineJournalV786.render(fixture));
  await page.getByRole('button',{name:'Следующая неделя'}).click();
  await page.getByRole('button',{name:'Свободные окна',exact:true}).click();
  const cell=t=>page.locator('.ufb-week-cell[data-date="'+week+'"][data-time="'+t+'"]');
  await cell('08:00').waitFor();
  await page.waitForFunction(()=>document.querySelector('.ufb-week-cell[data-time="08:00"].selected')?.disabled===false);
  assert.ok(await page.locator('.journal-grid.ufb-week-table').count());assert.equal(await cell('09:00').getAttribute('data-state'),'busy');assert.equal(await cell('09:00').isDisabled(),true);
  assert.equal(await cell('10:00').getAttribute('data-state'),'busy');
  assert.equal(await cell('11:00').getAttribute('data-state'),'busy');
  assert.equal(await cell('13:00').getAttribute('data-state'),'open');assert.equal(await cell('16:00').getAttribute('data-state'),'open');
  assert.equal(await cell('18:00').getAttribute('data-state'),'open');assert.equal(await cell('19:00').getAttribute('data-state'),'busy');
  assert.equal(await cell('08:00').getAttribute('aria-pressed'),'true');
  assert.equal(await cell('06:00').count(),0);await page.getByRole('button',{name:'Все часы',exact:true}).tap();assert.equal(await cell('06:00').count(),1);await page.getByRole('button',{name:'Обычные часы',exact:true}).tap();assert.equal(await cell('06:00').count(),0);
  await cell('08:00').tap();await cell('13:00').tap();await cell('18:00').tap();
  const dimensions=await page.evaluate(()=>{const w=document.querySelector('.ufb-week-table-wrap'),cell=document.querySelector('.ufb-week-cell.busy'),c=cell.getBoundingClientRect(),cta=document.querySelector('.ufb-week-actions>.ufb-booking-primary');return {window:innerWidth,document:document.documentElement.scrollWidth,grid:w.clientWidth,gridScroll:w.scrollWidth,cellWidth:c.width,cellHeight:c.height,color:getComputedStyle(cell).color,bg:getComputedStyle(cell).backgroundColor,cta:cta.getBoundingClientRect().width}});
  assert.ok(dimensions.document<=width+1,JSON.stringify(dimensions));assert.ok(dimensions.gridScroll<=dimensions.grid+1,JSON.stringify(dimensions));assert.ok(dimensions.cellHeight>=36);assert.ok(dimensions.cta>=220);assert.notEqual(dimensions.color,dimensions.bg);assert.equal(await page.locator('.ufb-week-title').count(),0);assert.equal(await page.locator('.ufb-week-legend').count(),0);
  await page.getByRole('button',{name:'Поделиться в Telegram',exact:true}).tap();
  await page.waitForFunction(()=>sent.length===1);
  const sent=await page.evaluate(()=>({calls,sent}));
  assert.deepEqual(sent.calls.at(-1),{name:'unvrsl_booking_coach_v877',p_week:week,p_slots:[{date:week,time:'13:00'},{date:week,time:'18:00'}],p_revision:4});
  assert.match(sent.sent[0],/^https:\/\/t\.me\/share\/url\?/);
  assert.match(decodeURIComponent(sent.sent[0]),/13:00.*18:00/s);assert.doesNotMatch(decodeURIComponent(sent.sent[0]),/09:00|Synthetic/);
  await page.getByRole('button',{name:'Расписание',exact:true}).tap();await page.locator('.journal-grid').waitFor();assert.equal(await page.locator('.ufb-week-panel').count(),0);
  console.log('mobile grid',width,theme,JSON.stringify(dimensions));
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
