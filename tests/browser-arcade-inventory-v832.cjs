'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8805/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await page.addInitScript(()=>{
   const user={id:'10000000-0000-4000-8000-000000000001',email:'qa@example.invalid',user_metadata:{}},session={user,access_token:'synthetic'};
   window.Telegram={WebApp:{initData:'synthetic',ready(){}}};
   window.supabase={createClient:()=>({
     auth:{getSession:async()=>({data:{session}}),getUser:async()=>({data:{user}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
     functions:{invoke:async()=>({data:null,error:null})},rpc:async()=>({data:[],error:null}),
     channel(){return{on(){return this},subscribe(){return this}}},removeChannel(){},
     from(table){let single=false;const query=new Proxy({}, {get(_,key){if(key==='then')return resolve=>resolve({data:table==='profiles'?{id:user.id,role:'trainer',display_name:'QA'}:single?null:[],error:null});return ()=>{if(key==='maybeSingle'||key==='single')single=true;return query}}});return query}
   })};
  });
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.goto(new URL('?telegram=1',base).href);
  await page.waitForFunction(()=>window.__unvrslStartupComplete&&window.UNVRSLArcade&&window.cloud?.profile?.role==='trainer',null,{timeout:30000});
  await page.evaluate(async()=>{await window.unvrslWarmDeferredModulesV320?.();});
  await page.evaluate(()=>{
   st.accountOwnerId=window.cloud.user.id;
   const exercise=(id,n,mode,w)=>({id,n,kind:'compound',method:'STANDARD',loadType:'external_total',weightMode:mode,reps:{mode:'manual',min:8,max:10},rest:90,sets:[{w,r:8},{w,r:8}]});
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Тестовая программа',weeks:Array.from({length:8},(_,i)=>i+1).map(n=>({n,days:[{id:'arcade-day-'+n+'-a',name:'Верх',ex:[exercise('fixed-'+n,'Жим штанги лёжа','manual',95),exercise('auto-'+n,'Румынская тяга со штангой','auto',0)]},{id:'arcade-day-'+n+'-b',name:'Низ',ex:[exercise('legs-'+n,'Присед со штангой','manual',80)]}]}))});
   st.programs=[program];st.primaryProgramId=program.id;st.startProgramId=program.id;st.sessions=[{id:'classic-old-w8',programId:program.id,programDayId:'arcade-day-8-a',w:8,date:iso(),started:1,ended:2,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,ok:true}]}]}];st.current=null;st.startProgramWeeks={[program.id]:8};st.primaryProgramWeeks={[program.id]:8};st.calendarPlans={};localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id),JSON.stringify({mode:'classic',programs:{[program.id]:{selectedIndex:7,anchorDate:'2026-01-01',anchorIndex:7}}}));
   const now=Date.now()-10000;
   st.sessions=[...st.sessions,{id:'old-w1',programId:program.id,programDayId:'arcade-day-1-a',w:1,date:iso(),started:now-6000,ended:now-5000,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,rpe:8,ok:true}]}]}, {id:'test-final',programId:program.id,programDayId:'arcade-day-8-b',w:8,date:iso(),started:now-1000,ended:now,userId:window.cloud.user.id,testWeek:true,ex:[{n:'Румынская тяга со штангой',method:'STANDARD',loadType:'external_total',set:[{w:120,r:1,rpe:10,actualReps:1,actualRpe:10,role:'test_attempt',ok:true}]}]}];
   nav('start');window.UNVRSLArcade.install();startPage();
  });

  // Ordinary saved Classic history must not unlock cosmetic rewards.
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('.arcade-hero-status').innerText(),/LVL 1/);
  const initial=await page.evaluate(()=>JSON.stringify({sessions:st.sessions,programs:st.programs}));
  await page.locator('[data-arcade-action="hero"]').click();
  assert.equal(await page.locator('.arcade-hero-choice').count(),4);
  assert.equal(await page.locator('.arcade-pose-choice:disabled').count(),7);
  await page.locator('[data-hero="shaker"]').click();
  assert.match(await page.locator('.arcade-profile').innerText(),/Шейкер/);
  await page.locator('[data-pose="normal"]').click();
  for(const width of [320,390])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:844});
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
   const layout=await page.locator('#start').evaluate(root=>{
     const tiles=[...root.querySelectorAll('.arcade-pose-choice')],r=tiles.map(t=>t.getBoundingClientRect());
     return {count:tiles.length,cols:r.filter(a=>Math.abs(a.top-r[0].top)<1).length,height:Math.round(Math.max(...r.map(x=>x.bottom))-r[0].top),opacity:getComputedStyle(root.querySelector('.arcade-pose-choice.locked .arcade-mascot')).opacity,locks:root.querySelectorAll('.arcade-pose-mark').length};
   });
   assert.equal(await page.locator('.arcade-inventory-profile').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(34, 35, 38)');
   assert.equal(layout.count,8);assert.equal(layout.cols,3);assert.ok(layout.height<410,JSON.stringify(layout));assert.ok(Number(layout.opacity)>.7);assert.equal(layout.locks,8);
   assert.match(await page.locator('.arcade-next-reward').innerText(),/0 \/ 1/);
   if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-hero-'+theme+'-'+width+'.png'});
  }
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>document.documentElement.dataset.theme='light');
  await page.locator('.arcade-pose-choice.trophy-tile').scrollIntoViewIfNeeded();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(100);
  const reach=await page.locator('.arcade-pose-choice.trophy-tile').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,dock:document.querySelector('.nav').getBoundingClientRect().top}));
  assert.ok(reach.bottom<=reach.dock,'final trophy is reachable above the dock');
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-collection.png'});
  await page.locator('[data-arcade-action="back"]').click();
  assert.match(await page.locator('.arcade-hero-status').innerText(),/Шейкер/);
  assert.equal(await page.evaluate(()=>JSON.stringify({sessions:st.sessions,programs:st.programs})),initial);
  // For the separate Arcade cycle, seed a complete local synthetic campaign.
  await page.evaluate(()=>{st.current=null;const uid=window.cloud.user.id,records=[];for(let i=1;i<=8;i++)for(const id of ['a','b'])records.push({weekNumber:i,dayId:'arcade-day-'+i+'-'+id,sessionId:i===8&&id==='b'?'test-final':'arcade-'+i+'-'+id,completedAt:Date.now()-1000,date:iso(),work:2,repKnown:0,repMet:0});localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records,closedWeeks:[1,2,3,4,5,6,7]}},receipt:null}));startPage()});
  await page.evaluate(()=>startPage());
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 8 из 8/);
  assert.match(await page.locator('#start .arcade-hero').innerText(),/ФИНАЛЬНЫЙ БОСС/);
  assert.match(await page.locator('.arcade-hero-status').innerText(),/LVL 5/);
  await page.locator('[data-arcade-action="summary"]').first().click();
  assert.match(await page.locator('.arcade-boss-report').innerText(),/Кубок кампании открыт/);
  assert.match(await page.locator('.arcade-boss-report').innerText(),/120 кг × 1/);
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-boss.png'});
  page.once('dialog',d=>d.accept());
  await page.locator('[data-arcade-action="restart-cycle"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 1 из 8/);
  assert.match(await page.locator('#start .arcade-hero').innerText(),/0 из 2/);
  const track=await page.evaluate(()=>JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(window.cloud.user.id))).tracks['qa-arcade-plan']);
  assert.equal(track.cycle,2);assert.equal(track.archive[0].records.length,16);assert.equal(track.records.length,0);
  assert.match(await page.locator('.arcade-hero-status').innerText(),/LVL 5/);
  await page.locator('[data-arcade-action="hero"]').click();
  assert.equal(await page.locator('[data-pose="trophy"]').isEnabled(),true);
  await page.locator('[data-pose="trophy"]').click();
  assert.equal(await page.locator('[data-pose="trophy"]').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('.arcade-pose-choice.chosen').innerText(),/Экипировано/);
  await page.locator('[data-arcade-action="classic"]').click();
  assert.equal(await page.locator('.arcade-profile').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify({sessions:st.sessions,programs:st.programs})),initial);
  console.log('PASS local RPG unlocks, mascot selector, locked poses, actual final attempt, trophy persists after reset, Classic/history untouched');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
