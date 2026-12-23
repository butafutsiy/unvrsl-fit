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

  assert.equal(await page.locator('#start .classic-day.completed').count(),2);
  assert.deepEqual(await page.locator('#start [data-classic-action="day"]').allTextContents(),['Старт','Старт']);
  const before=await page.evaluate(()=>JSON.stringify({sessions:st.sessions,programs:st.programs}));
  await page.screenshot({path:process.env.CYCLE_SCREENSHOT||'/tmp/v829-cycle.png'});
  page.once('dialog',d=>d.dismiss());
  await page.locator('[data-classic-action="restart-cycle"]').click();
  assert.match(await page.locator('#start .classic-week.on').innerText(),/W8/);
  page.once('dialog',d=>d.accept());
  await page.locator('[data-classic-action="restart-cycle"]').click();
  assert.match(await page.locator('#start .classic-week.on').innerText(),/W1/);
  assert.match(await page.locator('#start .classic-program').innerText(),/Цикл 2/);
  assert.equal(await page.locator('#start .classic-day.completed').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify({sessions:st.sessions,programs:st.programs})),before);
  // Start the original W1 via the existing preview, preserve manual 95 kg.
  await page.locator('#start [data-classic-action="day"]').first().click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').click({timeout:10000});
  await page.waitForFunction(()=>st.current?.programDayId==='arcade-day-1-a'&&st.current.trainingReadinessDone===true,null,{timeout:15000});
  await page.waitForFunction(()=>st.current.ex[1].set[0].recommendation?.sessionIds?.includes('test-final'),null,{timeout:15000});
  const weights=await page.evaluate(()=>({manual:st.current.ex[0].set[0].w,auto:st.current.ex[1].set[0].w,history:st.current.ex[1].set[0].recommendation.sessionIds}));
  console.log('W1 weights',weights);
  assert.equal(weights.manual,95);assert.ok(weights.auto>0);
  // Close the durable synthetic draft using the real cancellation flow.
  page.once('dialog',d=>d.accept());
  await page.locator('#start button[onclick="cancelWorkout()"]').click();
  await page.waitForFunction(()=>!st.current&&!window.__workoutFinishing);
  await page.evaluate(()=>{window.UNVRSLArcade.install();startPage()});
  // For the separate Arcade cycle, seed a complete local synthetic campaign.
  await page.evaluate(()=>{st.current=null;const uid=window.cloud.user.id,records=[];for(let i=1;i<=8;i++)for(const id of ['a','b'])records.push({weekNumber:i,dayId:'arcade-day-'+i+'-'+id,sessionId:'arcade-'+i+'-'+id,completedAt:Date.now()-1000,date:iso(),work:2,repKnown:0,repMet:0});localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records,closedWeeks:[1,2,3,4,5,6,7]}},receipt:null}));startPage()});
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 8 из 8/);
  await page.locator('[data-arcade-action="summary"]').first().click();
  page.once('dialog',d=>d.accept());
  await page.locator('[data-arcade-action="restart-cycle"]').click();
  assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 1 из 8/);
  assert.match(await page.locator('#start .arcade-hero').innerText(),/0 из 2/);
  const track=await page.evaluate(()=>JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(window.cloud.user.id))).tracks['qa-arcade-plan']);
  assert.equal(track.cycle,2);assert.equal(track.archive[0].records.length,16);assert.equal(track.records.length,0);
  await page.locator('[data-arcade-action="classic"]').click();
  assert.match(await page.locator('#start .classic-week.on').innerText(),/W1/);
  assert.match(await page.locator('#start .classic-program').innerText(),/Цикл 2/);
  console.log('PASS Classic and Arcade restart independently, old history retained, canonical W1 AUTO uses final test, prescribed 95kg unchanged, cancel safe');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
