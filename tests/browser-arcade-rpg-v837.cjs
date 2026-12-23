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


  await page.locator('[data-arcade-action="arcade"]').click();
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'2');
  assert.match(await page.locator('.arcade-gym-copy').innerText(),/Пустой зал/);
  const local=async(n)=>page.evaluate(n=>{
    const uid=cloud.user.id,records=Array.from({length:n},(_,i)=>({weekNumber:1,dayId:i===0?'arcade-day-1-a':'arcade-day-1-b',sessionId:'qa-session-'+i,completedAt:i+1,date:iso(),work:2}));
    localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records}},receipt:null}));startPage()
  },n);
  await local(1);
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'1');
  assert.match(await page.locator('.arcade-gym-copy').innerText(),/Первый шаг/);
  await page.locator('[data-arcade-action="hero"]').click();
  await page.locator('.arcade-hq-upgrades summary').click();
  assert.equal(await page.locator('.arcade-gym-stage').count(),8);
  assert.equal(await page.locator('.arcade-gym-stage.unlocked').count(),2);
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    const geo=await page.locator('.arcade-gym-full').evaluate(el=>({width:el.getBoundingClientRect().width,overflow:el.scrollWidth>el.clientWidth+1}));
    assert.ok(geo.width<=width&&!geo.overflow,JSON.stringify(geo));
    assert.equal(await page.locator('.arcade-gym-upgrades').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  }
  await page.evaluate(()=>document.documentElement.dataset.theme='light');
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-gym.png'});
  await page.locator('[data-arcade-action="back"]').click();
  await local(2);
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'0');
  assert.match(await page.locator('.arcade-week-boss').innerText(),/Побеждён/);
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-boss.png'});
  await page.locator('[data-arcade-action="summary"]').first().click();
  assert.equal(await page.locator('.arcade-week-boss.defeated').count(),1);
  await page.locator('[data-arcade-action="advance"]').click();
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'2');
  assert.match(await page.locator('.arcade-hero').innerText(),/Неделя 2/);
  await page.evaluate(()=>{const key='unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id),state=JSON.parse(localStorage.getItem(key));state.tracks.prior={records:[],archive:[{records:Array.from({length:60},(_,i)=>({sessionId:'prior'+i,weekNumber:i+1,dayId:'prior'+i,work:1}))}]};localStorage.setItem(key,JSON.stringify(state));startPage()});
  await page.locator('[data-arcade-action="hero"]').click();
  assert.equal(await page.locator('.arcade-gym-stage.unlocked').count(),8);
  assert.match(await page.locator('.arcade-gym-full').innerText(),/IRON CREW/);
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-full-gym.png'});
  await page.locator('[data-arcade-action="classic"]').click();
  assert.equal(await page.locator('.arcade-week-boss').count(),0);
  assert.equal(await page.locator('.arcade-gym-preview').count(),0);
  console.log('PASS gym 8 stages, boss 2→1→0, next week, no Classic projection, mobile both themes');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
