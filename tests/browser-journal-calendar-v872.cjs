'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Synthetic origin, no requests sent to production.
  await page.route('https://journal.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main id="clients"><div id="offlineClientsPane"><div id="journalRoot"></div></div></main>'}));
  await page.goto('https://journal.test/');
  for(const name of ['theme-light.css','interface.css','interface-system.css','layout-system.css','beta-basecoat.css','offline-journal-v786.css'])await page.addStyleTag({path:path.resolve(__dirname,'..',name)});
  for(const name of ['journal-local.js','offline-journal-v786.js'])await page.addScriptTag({path:path.resolve(__dirname,'..',name)});
  await page.evaluate(theme=>{
   document.documentElement.dataset.theme=theme;window.confirm=()=>true;
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date()),d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const week=d.toISOString().slice(0,10);
   window.doc={trainer_id:'owner',revision:1,payload:{weekStart:week,clients:[{id:'one',name:'Тест А',balance:4,price:8000,block:8,debt:0},{id:'two',name:'Тест Б',balance:7,price:8000,block:8,debt:0}],sessions:[{id:'done-old',date:today,time:'08:00',clientId:'one',status:'done',recordedAt:new Date().toISOString(),accruedCents:100000},{id:'skip-old',date:today,time:'09:00',clientId:'one',status:'skip'},{id:'one-slot',date:today,time:'10:00',clientId:'one',status:'planned'},{id:'two-slot',date:today,time:'10:00',clientId:'two',status:'planned'}],history:[],payments:[],repeatWeek:{enabled:true,source:week,first:week,through:week,slots:[]}}};
   window.onlineFixture=false;window.cloud={user:{id:'owner'},client:{from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>window.onlineFixture?{data:window.doc}:{error:{code:'PGRST000'}}})})}),rpc:async(_,args)=>{if(!window.onlineFixture)throw Error('offline');const J=window.UnvrslJournalLocal;if(!J.applied(window.doc.payload,args.p_event)){window.doc={...window.doc,revision:window.doc.revision+1,payload:J.reduce(window.doc.payload,args.p_event,new Date().toISOString())};for(const r of window.doc.payload.sessions)delete r.pending}return {data:window.doc}}}};
   const saved=window.UnvrslJournalLocal.accept('owner',window.doc);window.UnvrslOfflineJournalV786.render({root:document.querySelector('#journalRoot'),cloud:window.cloud,doc:saved});
  },theme);
  await page.evaluate(()=>{window.onlineFixture=true});
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'История клиента: Тест А'}).click();
  const panel=page.locator('.journal-client-history'), day=panel.locator('.journal-calendar-day[aria-current=date]');
  assert.ok(await panel.locator('.journal-month-calendar').count());
  assert.equal(await panel.locator('.journal-history-modes button').first().innerText(),'Месяц');
  const legend=await panel.locator('.journal-calendar-legend').evaluate(n=>({fit:n.scrollWidth<=n.clientWidth+1,rows:[...n.querySelectorAll('.journal-legend-item')].map(x=>{const b=x.getBoundingClientRect();return {center:b.top+b.height/2,width:b.width}})}));assert.ok(legend.fit,JSON.stringify(legend));assert.equal(legend.rows.length,7);assert.ok(legend.rows.slice(0,3).every(x=>Math.abs(x.center-legend.rows[0].center)<2));assert.ok(legend.rows.slice(3).every(x=>Math.abs(x.center-legend.rows[3].center)<2));assert.ok(legend.rows[3].center>legend.rows[0].center);
  await day.click();
  const actions=panel.locator('.journal-calendar-day-panel');
  assert.ok(await actions.isVisible());
  assert.equal(await actions.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  const mark=actions.getByRole('button',{name:'Списать занятие'}),skip=actions.getByRole('button',{name:'Пропуск',exact:true});
  const pair=await actions.locator('.journal-history-mark-actions').evaluate(n=>[...n.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {top:r.top,height:r.height,left:r.left,right:r.right}}));assert.ok(pair.every(b=>b.height>=44),JSON.stringify(pair));assert.ok(Math.abs(pair[0].top-pair[1].top)<=1,JSON.stringify(pair));assert.ok(pair[0].right<=pair[1].left,JSON.stringify(pair));
  const visitBg=await actions.locator('[data-action=visit]').evaluate(n=>getComputedStyle(n).backgroundColor);assert.equal(await mark.evaluate(n=>getComputedStyle(n).backgroundColor),visitBg);assert.notEqual(await mark.evaluate(n=>getComputedStyle(n).backgroundColor),await skip.evaluate(n=>getComputedStyle(n).backgroundColor));
  await actions.getByRole('button',{name:'Списать занятие'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  assert.equal(await page.evaluate(()=>window.doc.payload.clients[0].balance),3);
  assert.ok(await actions.isVisible());
  await actions.getByRole('button',{name:'Внести оплату'}).click();
  assert.equal(await actions.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  const paymentBg=await actions.locator('[data-action=payment]').evaluate(n=>getComputedStyle(n).backgroundColor);assert.equal(paymentBg,visitBg);assert.equal(await actions.getByRole('button',{name:'Записать оплату'}).evaluate(n=>getComputedStyle(n).backgroundColor),visitBg);
  if(process.env.UNVRSL_AUDIT_OUTPUT){const fs=require('node:fs');fs.mkdirSync(process.env.UNVRSL_AUDIT_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.UNVRSL_AUDIT_OUTPUT,'journal-payment-'+width+'-'+theme+'.png'),fullPage:true})}
  await actions.getByRole('button',{name:'Аванс',exact:true}).click();
  await actions.getByLabel('Получено, ₽').fill('500');
  const selectedDate=await day.getAttribute('data-calendar-date');
  await actions.getByRole('button',{name:'Записать аванс'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  assert.equal(await page.evaluate(()=>window.doc.payload.payments.length),1);
  assert.equal(await page.evaluate(()=>window.doc.payload.payments[0].date),selectedDate);
  assert.equal(await page.evaluate(()=>window.doc.payload.clients[0].balance),3);
  assert.ok(await day.locator('.journal-calendar-payment').isVisible());
  assert.ok(await day.locator('.journal-calendar-dots i.done').isVisible());
  assert.ok(await actions.isVisible());
  await actions.getByRole('button',{name:'Отменить списание'}).last().click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  assert.equal(await page.evaluate(()=>window.doc.payload.clients[0].balance),4);
  assert.equal(await page.evaluate(()=>window.doc.payload.payments.length),1);
  if(process.env.UNVRSL_AUDIT_OUTPUT){const fs=require('node:fs');fs.mkdirSync(process.env.UNVRSL_AUDIT_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.UNVRSL_AUDIT_OUTPUT,'journal-day-'+width+'-'+theme+'.png'),fullPage:true})}
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',width,theme,'calendar attendance, payment and undo');
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
