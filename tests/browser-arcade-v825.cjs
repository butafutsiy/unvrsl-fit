'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8798/';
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
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Тестовая программа',weeks:[1,2].map(n=>({n,days:[{id:'arcade-day-'+n+'-a',name:'Верх',ex:[exercise('fixed-'+n,'Жим штанги лёжа','manual',95),exercise('auto-'+n,'Румынская тяга со штангой','auto',0)]},{id:'arcade-day-'+n+'-b',name:'Низ',ex:[exercise('legs-'+n,'Присед со штангой','manual',80)]}]}))});
   st.programs=[program];st.primaryProgramId=program.id;st.sessions=[];st.current=null;st.startProgramWeeks={};st.primaryProgramWeeks={};st.calendarPlans={};
   nav('start');window.UNVRSLArcade.install();startPage();
  });
  assert.equal(await page.locator('#start .arcade-tabs').count(),1);
  assert.match(await page.locator('#start').innerText(),/Выбрать тренировку/);
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 1 из 2/);
  assert.equal(await page.locator('#start .arcade-stop').count(),3);
  assert.equal(await page.evaluate(()=>st.sessions.length),0);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:844});
   for(const theme of ['light','dark']){
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme);
    await page.waitForTimeout(100);
    const overflow=await page.locator('#start').evaluate(x=>x.scrollWidth>x.clientWidth+2);
    assert.equal(overflow,false,theme+' '+width);assert.equal(await page.locator('#start .arcade-hero h2').evaluate(x=>getComputedStyle(x).color),'rgb(255, 255, 255)');
    if(process.env.ARCADE_SCREENSHOT)await page.screenshot({path:process.env.ARCADE_SCREENSHOT+'-'+theme+'-'+width+'.png'});
   }
  }
  await page.locator('[data-arcade-action="map"]').click();
  assert.match(await page.locator('#start').innerText(),/Карта кампании/);
  await page.locator('[data-arcade-action="back"]').click();
  await page.locator('[data-arcade-action="next"]').click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').click({timeout:10000});
  await page.waitForFunction(()=>st.current?.programDayId==='arcade-day-1-a',null,{timeout:12000});
  await page.waitForFunction(()=>st.current.trainingReadinessDone===true,null,{timeout:12000});
  assert.equal(await page.evaluate(()=>st.current.ex[0].set[0].w),95);
  assert.equal(await page.locator('#start .arcade-tabs').count(),0,'active workout remains canonical');
  assert.equal(await page.evaluate(()=>st.current.programId),'qa-arcade-plan');
  // Complete through the canonical workflow. The only cloud methods are
  // synthetic in-page stubs and every external URL is blocked by routing.
  await page.evaluate(async()=>{window.cloudSyncSession=async()=>true;const s=st.current.ex[0].set[0];Object.assign(s,{ok:true,r:8,actualReps:8,rpe:8,actualRpe:8});await window.completeWorkout();});
  await page.waitForFunction(()=>!st.current&&st.sessions.some(s=>s.programDayId==='arcade-day-1-a'),null,{timeout:15000});
  if(await page.locator('#modal.show').count())await page.evaluate(()=>closeModal());
  assert.match(await page.locator('#start .arcade-hero').innerText(),/1 из 2/);
  await page.locator('[data-arcade-action="classic"]').click();assert.match(await page.locator('#start').innerText(),/Выбрать тренировку/);assert.equal(await page.evaluate(()=>st.sessions.length),1);
  await page.locator('[data-arcade-action="arcade"]').click();assert.match(await page.locator('#start .arcade-hero').innerText(),/1 из 2/);
  console.log('PASS Arcade classic toggle, 320/390 light/dark, route and map, actual preview/readiness, manual weight unchanged, canonical active workout, persisted-history projection');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
