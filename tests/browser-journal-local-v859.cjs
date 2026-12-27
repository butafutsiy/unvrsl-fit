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
   window.doc={trainer_id:'owner',revision:1,payload:{weekStart:week,clients:[{id:'one',name:'Тест А',balance:4,price:8000,block:8,debt:0},{id:'two',name:'Тест Б',balance:7,price:8000,block:8,debt:0}],sessions:[{id:'done-old',date:today,time:'08:00',clientId:'one',status:'done',recordedAt:new Date().toISOString(),accruedCents:100000},{id:'skip-old',date:today,time:'09:00',clientId:'one',status:'skip'},{id:'one-slot',date:today,time:'10:00',clientId:'one',status:'planned'},{id:'two-slot',date:today,time:'10:00',clientId:'two',status:'planned'}],history:[],payments:[{id:'p1',clientId:'one',date:today,amount:2000,kind:'payment',addedSessions:0},{id:'p2',clientId:'one',date:today,amount:500,kind:'advance'},{id:'p3',clientId:'two',date:today,amount:9000,kind:'payment'},{id:'p4',clientId:'one',date:today,amount:0,advanceUsed:100,kind:'payment'}]}};
   window.onlineFixture=false;window.cloud={user:{id:'owner'},client:{from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>window.onlineFixture?{data:window.doc}:{error:{code:'PGRST000'}}})})}),rpc:async(_,args)=>{if(!window.onlineFixture)throw Error('offline');const J=window.UnvrslJournalLocal;if(!J.applied(window.doc.payload,args.p_event)){window.doc={...window.doc,revision:window.doc.revision+1,payload:J.reduce(window.doc.payload,args.p_event,new Date().toISOString())};for(const r of window.doc.payload.sessions)delete r.pending}return {data:window.doc}}}};
   const saved=window.UnvrslJournalLocal.accept('owner',window.doc);window.UnvrslOfflineJournalV786.render({root:document.querySelector('#journalRoot'),cloud:window.cloud,doc:saved});
  },theme);
  assert.equal(await page.locator('.journal-cloud-status').innerText(),'Синхронизировано с Supabase');
  // The original journal layout starts with the complete weekly overview.
  const full=page.locator('.journal-overview-content'),toggle=page.locator('.journal-summary-toggle');
  assert.equal(await full.isVisible(),true);assert.equal(await page.locator('.journal-hero-card').count(),4);
  await toggle.click();assert.equal(await full.isVisible(),false);
  await toggle.click();assert.equal(await full.isVisible(),true);
  assert.equal(await page.locator('.journal787-tiles').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),3);
  // The repeat settings and all three actions share the same right edge.
  const repeat=page.locator('.journal-repeat-bar'),repeatToggle=repeat.locator('.journal-repeat-toggle');
  const collapsed=await repeat.evaluate(el=>{
   const style=getComputedStyle(el),b=el.querySelector('.journal-repeat-toggle').getBoundingClientRect();
   return {right:b.right,expected:el.getBoundingClientRect().right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth)};
  });
  assert.ok(Math.abs(collapsed.right-collapsed.expected)<2);
  await repeatToggle.click();
  const alignment=await repeat.evaluate(el=>{
   const buttons=[...el.querySelectorAll('.journal-repeat-toggle,.journal-repeat-save,.journal-repeat-enable,.journal-repeat-stop')].map(b=>b.getBoundingClientRect());
   return {buttons:buttons.length,rights:buttons.map(b=>b.right),widths:buttons.map(b=>b.width),overflow:el.scrollWidth-el.clientWidth};
  });
  assert.equal(alignment.buttons,3);
  assert.ok(alignment.rights.every(v=>Math.abs(v-collapsed.right)<2));
  assert.ok(alignment.widths.every(v=>Math.abs(v-alignment.widths[0])<2));
  assert.ok(alignment.overflow<=1);
  await repeatToggle.click();
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'На паузу: Тест А'}).click();await page.getByRole('button',{name:'Сохранить паузу'}).click();
  await page.waitForFunction(()=>document.querySelector('.journal-sync-bar').textContent.includes('1 в очереди'));
  await page.locator('[data-journal-tab=grid]').click();
  assert.equal(await page.locator('.journal786-slot.paused').count(),1);
  assert.equal(await page.locator('.journal786-slot.done').count(),1);
  assert.equal(await page.locator('.journal786-slot.skip').count(),1);
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'История клиента: Тест А'}).click();
  const panel=page.locator('.journal-client-history');
  assert.equal(await panel.locator('.journal-history-modes button[aria-pressed=true]').innerText(),'Месяц');
  const todayCell=panel.locator('.journal-calendar-day[aria-current=date]');
  assert.equal(await todayCell.locator('.journal-calendar-payment').count(),1);
  assert.match(await todayCell.getAttribute('aria-label'),/Оплата 2\s500 ₽/);
  assert.equal(await panel.locator('.journal-client-calendar-payment-row').count(),2);
  assert.equal(await todayCell.locator('i.done').count(),1);
  assert.equal(await todayCell.locator('i.skip').count(),1);
  await todayCell.click();assert.equal(await panel.locator('.journal-client-calendar-payment-row').count(),2);
  await panel.getByRole('button',{name:'Показать весь месяц'}).click();
  await panel.getByRole('button',{name:'Предыдущий месяц клиента'}).click();
  assert.equal(await panel.locator('.journal-calendar-day .journal-calendar-payment').count(),0);
  await panel.getByRole('button',{name:'Текущий месяц'}).click();
  assert.equal(await panel.locator('.journal-calendar-day .journal-calendar-payment').count(),1);
  const content=await panel.innerText();assert.match(content,/Списание/);assert.match(content,/Пропуск/);assert.match(content,/На паузе/);assert.doesNotMatch(content,/Тест Б/);
  assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);assert.ok(await panel.locator('.journal-ledger-content').first().evaluate(n=>n.clientWidth>180));
  await page.screenshot({path:'/tmp/journal-history-'+theme+'-'+width+'.png'});
  await page.getByRole('button',{name:'‹ Все клиенты'}).click();
  // Restore from the same durable snapshot after a new journal root is mounted.
  await page.evaluate(async()=>{document.querySelector('#journalRoot').remove();const r=document.createElement('div');r.id='journalRoot';document.querySelector('#offlineClientsPane').append(r);const d=await window.UnvrslOfflineJournalV786.load(window.cloud);window.UnvrslOfflineJournalV786.render({root:r,cloud:window.cloud,doc:d})});
  assert.equal(await page.locator('.journal786-slot.paused').count(),1);
  await page.evaluate(()=>{window.onlineFixture=true});
  await page.getByRole('button',{name:'Синхр.'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  await page.waitForFunction(()=>document.querySelector('.journal-cloud-status')?.textContent==='Синхронизировано с Supabase');
  await page.locator('[data-journal-tab=clients]').click();
  await page.getByRole('button',{name:'Возобновить: Тест А'}).click();
  await page.waitForFunction(()=>window.UnvrslJournalLocal.read('owner').queue.length===0);
  await page.locator('[data-journal-tab=grid]').click();
  assert.equal(await page.locator('.journal786-slot.paused').count(),0);
  assert.equal(await page.evaluate(()=>window.doc.payload.clients[0].balance),4);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',width,theme,'pause/history/local restore/sync/resume');
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});




