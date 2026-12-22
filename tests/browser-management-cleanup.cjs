'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8770/unvrsl-fit/',output=process.env.UNVRSL_AUDIT_OUTPUT||'/workspace/unvrsl-management-audit';fs.mkdirSync(output,{recursive:true});
// Isolated trainer journal: no live data or server writes.
async function assertRepeatLayout(browser){
 const path=require('node:path');
 for(const width of [320,390])for(const theme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
  try{
   await page.setContent('<!doctype html><html data-theme="'+theme+'"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:16px;box-sizing:border-box} #clients,#offlineClientsPane{display:block!important;position:static!important;width:auto!important;max-width:none!important} :root{--surface:#fff;--surface-raised:#f5f5f5;--panel:#fff;--panel2:#f5f5f5;--text:#171719;--muted:#65656a;--line:#d8d8dc;--action:#171719;--action-text:#fff;--success:#187441} html[data-theme=dark]{--surface:#202024;--surface-raised:#303034;--text:#fff;--muted:#aaa;--line:#45454a;--action:#fff;--action-text:#222}</style></head><body><main id="clients"><div id="offlineClientsPane"><div id="journalRoot"></div></div></main></body></html>');
   for(const name of ['theme-light.css','interface.css','interface-system.css','layout-system.css','beta-basecoat.css','offline-journal-v786.css'])await page.addStyleTag({path:path.resolve(__dirname,'..',name)});
   await page.addScriptTag({path:path.resolve(__dirname,'..','offline-journal-v786.js')});
   await page.evaluate(()=>{
    if(!crypto.randomUUID)Object.defineProperty(crypto,'randomUUID',{value:()=> 'fixture-operation-id'});
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
    const monday=new Date(today+'T12:00:00Z');monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
    const start=monday.toISOString().slice(0,10);
    const payload={weekStart:start,clients:[{id:'one',name:'Тест',balance:4,price:8000,block:8}],sessions:[{id:'one-slot',date:today,time:'09:00',clientId:'one',status:'planned'}],history:[],payments:[],repeatWeek:{enabled:true,finalizedFor:start}};
    window.repeatDoc={trainer_id:'owner',revision:1,payload};window.repeatEvents=[];
    window.confirm=()=>true;
    window.cloud={user:{id:'owner'},client:{rpc:async(_,args)=>{window.repeatEvents.push(args.p_event);window.repeatDoc={...window.repeatDoc,revision:window.repeatDoc.revision+1,payload:{...window.repeatDoc.payload,repeatRolloverTime:args.p_event.time}};return {data:window.repeatDoc};}}};
    window.UnvrslOfflineJournalV786.render({root:document.querySelector('#journalRoot'),cloud:window.cloud,doc:window.repeatDoc});
   });
   const card=page.locator('.journal-repeat-bar'),input=card.locator('input[type=time]'),save=card.locator('.journal-repeat-save'),toggle=card.locator('.journal-repeat-toggle');
   assert.match(await card.innerText(),/23:59/);assert.ok(await card.locator('.journal-repeat-settings').isHidden());
   const collapsed=await card.boundingBox();assert.ok(collapsed&&collapsed.height<=80,JSON.stringify(collapsed));
   await toggle.click();assert.ok(await card.locator('.journal-repeat-settings').isVisible());
   const a=await input.boundingBox(),b=await save.boundingBox(),c=await card.boundingBox();
   assert.ok(a&&b&&c&&b.x>=a.x+a.width-0.5&&b.x+b.width<=c.x+c.width+0.5&&Math.abs(a.y-b.y)<2&&Math.abs(a.height-b.height)<2,JSON.stringify({width,theme,a,b,c}));
   assert.ok(await save.isDisabled());await input.fill('22:15');assert.ok(await save.isEnabled());await save.click();
   await page.waitForFunction(()=>window.repeatEvents.length===1&&document.querySelector('.journal-repeat-caption').textContent.includes('22:15'));
   assert.equal(await page.evaluate(()=>window.repeatEvents[0].type),'repeat_time');assert.ok(await save.isDisabled());
   await card.screenshot({path:output+'/journal-repeat-'+theme+'-'+width+'.png'});
   await toggle.click();assert.ok(await card.locator('.journal-repeat-settings').isHidden());
  }finally{await page.close()}
 }
 console.log('PASS compact journal rollover: collapsed, no time/save overlap, mock save, light/dark at 320/390 px');
}

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']}),results=[];
 try{
  await assertRepeatLayout(browser);
  for(const width of [320,390])for(const theme of ['dark','light']){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.route('**/*',r=>r.request().url().startsWith(new URL(base).origin)?r.continue():r.abort());await page.goto(base);await page.waitForFunction(()=>window.__unvrslStartupComplete,{timeout:25000});await page.evaluate(async()=>{await unvrslWarmDeferredModulesV320()});await page.waitForFunction(()=>window.__unvrslCloudModulesSettledV260,{timeout:25000});
   // Let the existing 0/250/900/1800 ms program migration passes finish
   // before interacting with an expanded menu in the isolated fixture.
   await page.waitForTimeout(2000);
   await page.evaluate(theme=>{
    window.cloud={user:{id:'management-fixture',email:'fixture@example.test'},profile:{role:'trainer'},ready:false,initSettled:true};window.trainerIsTrainer=()=>true;st.accountOwnerId='management-fixture';st.theme=theme;applyTheme();
    st.sessions=[{id:'history-kept',date:iso(),ended:1,ex:[]}];st.programs=[ensureProgramShape({id:'managed',name:'Мой 8-недельный цикл · проверка',weeks:[{days:[{id:'day',name:'Грудь',ex:[{id:'long',n:'Французский жим с гантелями лёжа',method:'STANDARD',weightMode:'auto',sets:[{w:'',r:10},{w:'',r:10},{w:'',r:10}],rest:75}]}]}]})];
    nav('programs');trainerProgramsPage();
   },theme);
   await page.locator('.program-unified-card').last().locator('summary').click();
   const actions=await page.locator('.program-unified-card').last().locator('.program-card-actions').evaluate(el=>({width:el.clientWidth,last:el.lastElementChild.getBoundingClientRect().width,cardInner:el.closest('.program-unified-card').clientWidth-parseFloat(getComputedStyle(el.closest('.program-unified-card')).paddingLeft)-parseFloat(getComputedStyle(el.closest('.program-unified-card')).paddingRight),primaryHeight:el.closest('.program-card-footer').querySelector(':scope>.btn')?.getBoundingClientRect().height||0}));assert.ok(Math.abs(actions.width-actions.last)<=1&&actions.width>=actions.cardInner-1&&actions.primaryHeight<=60,JSON.stringify(actions));
   await page.evaluate(()=>document.querySelectorAll('.program-unified-card .program-card-actions')[document.querySelectorAll('.program-unified-card .program-card-actions').length-1].scrollIntoView({block:'center'}));await page.screenshot({path:`${output}/management-programs-${theme}-${width}.png`});
   await page.evaluate(()=>settingsSheet());const text=await page.locator('#sheet').innerText();assert.match(text,/UNVRSL Cloud/);assert.doesNotMatch(text,/Синхронизировать|Облачная копия|Синхронизация/);
   const alignment=await page.locator('#sheet').evaluate(el=>{
    const segments=[...el.querySelectorAll('.seg')].map(seg=>[...seg.children].map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height,align:getComputedStyle(b).justifyContent})));
    const colors=[...el.querySelectorAll('.color')].map(c=>{const r=c.getBoundingClientRect();return{x:r.x,y:r.y}});return{segments,colors,overflow:el.scrollWidth>el.clientWidth+1};
   });assert.equal(alignment.overflow,false);for(const segment of alignment.segments){assert.ok(Math.max(...segment.map(b=>b.width))-Math.min(...segment.map(b=>b.width))<=1);assert.ok(segment.every(b=>b.align==='center'))}assert.equal(alignment.colors.length,9);for(let i=0;i<9;i++){assert.equal(alignment.colors[i].y,alignment.colors[Math.floor(i/3)*3].y);assert.equal(alignment.colors[i].x,alignment.colors[i%3].x)}assert.ok(alignment.colors[3].y>alignment.colors[0].y&&alignment.colors[6].y>alignment.colors[3].y);
   await page.screenshot({path:`${output}/management-settings-${theme}-${width}.png`});
   await page.evaluate(()=>openProgramEditor('managed'));
   const editor=await page.locator('.program-ex>.row').first().evaluate(el=>({row:el.getBoundingClientRect().width,title:el.querySelector('.grow').getBoundingClientRect().width,overflow:el.scrollWidth>el.clientWidth+1,buttons:[...el.querySelectorAll('.program-ex-edit-actions>.btn')].map(b=>b.getBoundingClientRect().width)}));assert.ok(editor.title>=editor.row-1&&!editor.overflow,JSON.stringify(editor));assert.ok(Math.max(...editor.buttons)-Math.min(...editor.buttons)<=1,JSON.stringify(editor));
   await page.locator('.program-ex').first().scrollIntoViewIfNeeded();await page.screenshot({path:`${output}/management-editor-${theme}-${width}.png`});
   // Simulate the real reported quota failure, including synchronization metadata.
   await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('The quota has been exceeded.','QuotaExceededError')};st.programs.find(p=>p.id==='managed').name='Успешно сохранено'});
   await page.locator('#saveProgramButton').click();await page.waitForFunction(()=>!document.getElementById('modal').classList.contains('show'));assert.match(await page.locator('#toast').innerText(),/Программа сохранена/);assert.equal(await page.evaluate(()=>window.__unvrslStorageModeV393),'indexeddb');
   await page.evaluate(async()=>{const t=await saveProgramAsTemplate('managed');window.cleanupTemplateId=t.id;await hideTemplateOption(encodeURIComponent('saved:'+t.id));hiddenTemplateOptionsSheet()});
   await page.screenshot({path:`${output}/management-hidden-${theme}-${width}.png`});await page.locator('.program-template-card').getByRole('button',{name:'Удалить',exact:true}).click();await page.waitForFunction(()=>document.getElementById('sheet').textContent.includes('Скрытых шаблонов нет'));assert.match(await page.locator('#sheet').innerText(),/Скрытых шаблонов нет/);
   await page.evaluate(async()=>{for(const id of ['trash-one','trash-two']){st.programs.push(ensureProgramShape({id,name:'Программа в корзине',weeks:[{days:[]}]}));await trainerDeleteOwnProgram(id)}st.programTrash[0].deletedAt=1;openProgramTrash()});
   assert.doesNotMatch(await page.locator('#sheet').innerText(),/01\.01\.1970/);await page.screenshot({path:`${output}/management-trash-${theme}-${width}.png`});
   await page.locator('.program-trash-card').first().getByRole('button',{name:'Удалить',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.program-trash-card').length===1);
   await page.getByRole('button',{name:'Очистить корзину',exact:true}).click();await page.waitForFunction(()=>document.getElementById('sheet').textContent.includes('Корзина пуста'));assert.match(await page.locator('#sheet').innerText(),/Корзина пуста/);assert.equal(await page.evaluate(()=>st.sessions[0].id),'history-kept');
   await page.reload();await page.waitForFunction(()=>window.__unvrslStartupComplete,{timeout:25000});
   const persisted=await page.evaluate(()=>({name:st.programs.find(p=>p.id==='managed')?.name,trash:st.programTrash.length,templates:st.programTemplates.length,history:st.sessions[0]?.id}));assert.equal(persisted.name,'Успешно сохранено');assert.equal(persisted.trash,0);assert.equal(persisted.templates,0);assert.equal(persisted.history,'history-kept');assert.deepEqual(errors,[]);
   results.push({width,theme,actions,alignment,editor,persisted,errors});await page.close();
  }
  fs.writeFileSync(output+'/management-results.json',JSON.stringify(results,null,2));console.log('PASS Chromium management: alignment, hidden template delete, trash purge, full localStorage quota, editor close and actual IndexedDB reload, both themes at 320/390 px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
