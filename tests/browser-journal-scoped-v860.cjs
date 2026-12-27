'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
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
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'На паузу: Тест А'}).click();
  await page.waitForFunction(()=>document.querySelector('.journal-sync-bar').textContent.includes('1 в очереди'));
  await page.locator('[data-journal-tab=grid]').click();
  assert.equal(await page.locator('.journal786-slot.paused').count(),1);
  assert.equal(await page.locator('.journal786-slot.done').count(),1);
  assert.equal(await page.locator('.journal786-slot.skip').count(),1);
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'История клиента: Тест А'}).click();
  const panel=page.locator('.journal-client-history');
  const content=await panel.innerText();assert.match(content,/Списание/);assert.match(content,/Пропуск/);assert.match(content,/На паузе/);assert.doesNotMatch(content,/Тест Б/);
  assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  assert.equal(await panel.locator('.journal-calendar-day').count(),7);
  const todayButton=panel.locator('.journal-calendar-day[aria-current=date]');await todayButton.click();
  assert.ok(await panel.getByRole('button',{name:'Показать всю неделю'}).isVisible());
  const empty=panel.locator('.journal-calendar-day').filter({has:page.locator('.journal-calendar-dots i.empty')}).first();await empty.click();
  assert.match(await panel.innerText(),/В этот день занятий нет/);await panel.getByRole('button',{name:'Показать всю неделю'}).click();assert.ok(await panel.locator('.journal-ledger-content').first().evaluate(n=>n.clientWidth>180));
  await page.screenshot({path:'/tmp/journal-calendar-'+theme+'-'+width+'.png'});
  await page.getByRole('button',{name:'‹ Все клиенты'}).click();
  // Restore from the same durable snapshot after a new journal root is mounted.
  await page.evaluate(async()=>{document.querySelector('#journalRoot').remove();const r=document.createElement('div');r.id='journalRoot';document.querySelector('#offlineClientsPane').append(r);const d=await window.UnvrslOfflineJournalV786.load(window.cloud);window.UnvrslOfflineJournalV786.render({root:r,cloud:window.cloud,doc:d})});
  assert.equal(await page.locator('.journal786-slot.paused').count(),1);
  await page.evaluate(()=>{window.onlineFixture=true});
  await page.getByRole('button',{name:'Синхр.'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'Возобновить: Тест А'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  await page.locator('[data-journal-tab=grid]').click();
  assert.equal(await page.locator('.journal786-slot.paused').count(),0);
  assert.equal(await page.evaluate(()=>window.doc.payload.clients[0].balance),4);
  // Real grid entry point exposes scope for add, remove and move with once default.
  const slot=page.locator('.journal787-cell').filter({hasText:'Тест А'}).last();
  await slot.click();
  const select=page.locator('select').filter({has:page.locator('option[value=future]')}).last();
  assert.equal(await select.inputValue(),'once');
  await page.getByRole('button',{name:'Перенести',exact:true}).first().click();
  assert.equal(await page.locator('select').filter({has:page.locator('option[value=future]')}).last().inputValue(),'once');
  await page.locator('.journal786-body input[type=time]').fill('11:00');
  await page.getByRole('button',{name:'Подтвердить перенос'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  assert.equal(await page.locator('.journal786-slot.journal-moved-ghost').count(),1);
  assert.match(await page.locator('.journal786-slot.journal-moved-ghost').innerText(),/11:00/);
  assert.match(await page.locator('.journal-moved-origin').first().innerText(),/10:00/);
  await page.locator('.journal786-slot:not(.journal-moved-ghost)').filter({hasText:'Тест А'}).last().click();
  await page.getByRole('button',{name:'Убрать',exact:true}).first().click();
  assert.equal(await page.locator('select').filter({has:page.locator('option[value=future]')}).last().inputValue(),'once');
  await page.locator('select').filter({has:page.locator('option[value=future]')}).last().selectOption('future');
  assert.match(await page.locator('.journal786-body').innerText(),/будущие повторяющиеся записи/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',width,theme,'pause/history/local restore/sync/resume');
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
