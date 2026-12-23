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
   nav('start');window.UNVRSLArcade.install();startPage();
  });
  assert.match(await page.locator('#start .classic-week.on').innerText(),/W8/);
  assert.match(await page.locator('#start .classic-day.completed').innerText(),/Выполнено/);
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 1 из 8/);
  assert.match(await page.locator('#start .arcade-hero').innerText(),/0 из 2/);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:844});
   for(const theme of ['light','dark']){
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme);
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#start').evaluate(x=>x.scrollWidth>x.clientWidth+2),false);
    if(process.env.ARCADE_SCREENSHOT)await page.screenshot({path:process.env.ARCADE_SCREENSHOT+'-'+theme+'-'+width+'.png'});
   }
  }
  await page.locator('[data-arcade-action="map"]').click();
  assert.equal(await page.locator('[data-week-index="1"]').isDisabled(),true);
  await page.locator('[data-arcade-action="back"]').click();
  // Merely opening/closing an Arcade preview must not tag the next Classic launch.
  await page.locator('[data-arcade-action="next"]').click();
  await page.evaluate(()=>closeModal());
  await page.locator('[data-arcade-action="classic"]').click();
  await page.locator('#start [data-week="1"]').click();
  await page.locator('#start [data-classic-action="day"]').first().click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').click({timeout:10000});
  await page.waitForFunction(()=>st.current?.programDayId==='arcade-day-1-a'&&st.current.trainingReadinessDone===true,null,{timeout:15000});
  async function complete(){
    await page.evaluate(async()=>{window.cloudSyncSession=async result=>{window.qaSynced=result;return true};const s=st.current.ex[0].set[0];Object.assign(s,{ok:true,r:8,actualReps:8,rpe:8,actualRpe:8});await window.completeWorkout()});
    await page.waitForFunction(()=>!st.current,null,{timeout:15000});
    if(await page.locator('#modal.show').count())await page.evaluate(()=>closeModal());
  }
  await complete();
  assert.match(await page.locator('#start .classic-day.completed').innerText(),/Выполнено/);
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/0 из 2/);
  // Only an actual Arcade launch plus durable completion is credited.
  await page.locator('[data-arcade-action="next"]').click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').click({timeout:10000});
  await page.waitForFunction(()=>st.current?.programDayId==='arcade-day-1-a'&&st.current.trainingReadinessDone===true,null,{timeout:15000});
  assert.equal(await page.evaluate(()=>st.current.ex[0].set[0].w),95);
  const started=await page.evaluate(()=>{const v=JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(window.cloud.user.id)));return {receipt:v?.receipt?.sessionId,current:st.current.id,noArcade:!Object.keys(st.current).some(k=>/arcade/i.test(k))}});
  assert.equal(started.receipt,started.current);assert.equal(started.noArcade,true);
  await complete();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/1 из 2/);
  const ledger=await page.evaluate(()=>{const v=JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(window.cloud.user.id)));return {records:Object.values(v.tracks).flatMap(x=>x.records).map(r=>r.sessionId),receipt:v.receipt,noArcade:!Object.keys(window.qaSynced||{}).some(k=>/arcade/i.test(k)),id:window.qaSynced.id}});
  assert.deepEqual(ledger.records,[ledger.id]);assert.equal(ledger.receipt,null);assert.equal(ledger.noArcade,true);
  await page.evaluate(()=>{st.sessions=[];startPage()});
  assert.match(await page.locator('#start .arcade-hero').innerText(),/1 из 2/,'Arcade ledger remains even if synced history is refreshed');
  console.log('PASS W1 independent of Classic W8, cancel/Classic cannot credit Arcade, true Arcade launch and durable completion count once, local ledger survives cloud history refresh, canonical 95kg intact, completion visibly marked in Classic');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
