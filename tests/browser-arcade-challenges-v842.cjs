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
  await page.goto(new URL('?telegram=1',base).href,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.__unvrslStartupComplete&&window.UNVRSLArcade&&window.cloud?.profile?.role==='trainer',null,{timeout:60000});
  await page.evaluate(async()=>{await window.unvrslWarmDeferredModulesV320?.();});
  await page.evaluate(()=>{
   st.accountOwnerId=window.cloud.user.id;
   const exercise=(id,n,mode,w)=>({id,n,kind:'compound',method:'STANDARD',loadType:'external_total',weightMode:mode,reps:{mode:'manual',min:8,max:10},rest:90,sets:[{w,r:8},{w,r:8}]});
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Тестовая программа',weeks:Array.from({length:8},(_,i)=>i+1).map(n=>({n,days:[{id:'arcade-day-'+n+'-a',name:'Верх',ex:[exercise('fixed-'+n,'Жим штанги лёжа','manual',95),exercise('auto-'+n,'Румынская тяга со штангой','auto',0)]},{id:'arcade-day-'+n+'-b',name:'Низ',ex:[exercise('legs-'+n,'Присед со штангой','manual',80)]}]}))});
   st.programs=[program];st.primaryProgramId=program.id;st.startProgramId=program.id;st.sessions=[{id:'classic-old-w8',programId:program.id,programDayId:'arcade-day-8-a',w:8,date:iso(),started:1,ended:2,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,ok:true}]}]}];st.current=null;st.startProgramWeeks={[program.id]:8};st.primaryProgramWeeks={[program.id]:8};st.calendarPlans={};localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id),JSON.stringify({mode:'classic',programs:{[program.id]:{selectedIndex:7,anchorDate:'2026-01-01',anchorIndex:7}}}));
   nav('start');window.UNVRSLArcade.install();startPage();
  });

  const uid=await page.evaluate(()=>cloud.user.id);
  await page.evaluate(()=>{
    const uid=cloud.user.id;
    st.clientFreeWorkoutDraftV334={...(st.clientFreeWorkoutDraftV334||{}),[uid]:[{id:'bonus-synthetic',name:'Жим штанги лёжа',exerciseId:'qa-free-synthetic',kind:'strength',weight:20,weightMode:'manual',sets:1,repMin:8,repMax:8,rpe:6,rir:4,rest:90}]};
  });
  const clickChallenges=async()=>{await page.locator('#start [data-arcade-action="challenges"]').click();assert.equal(await page.locator('.arcade-preset-task').count(),15);await page.locator('.arcade-plan-challenges summary').click();assert.equal(await page.locator('.arcade-plan-challenges .arcade-challenge-task').count(),9);assert.match(await page.locator('.arcade-plan-challenges .arcade-challenge-task').first().innerText(),/Свободный вызов/)};
  await page.locator('[data-arcade-action="arcade"]').click();await clickChallenges();
  assert.match(await page.locator('.arcade-plan-challenges summary').innerText(),/0\/9/);
  await page.locator('[data-arcade-action="challenge-free"]').click();
  assert.match(await page.locator('#sheet h2').innerText(),/Свободный вызов/);
  await page.evaluate(()=>closeModal());
  await page.locator('[data-arcade-action="classic"]').click();
  await page.locator('[data-classic-action="free"]').click();
  assert.match(await page.locator('#sheet h2').innerText(),/Собрать тренировку/);
  async function begin(){
    await page.locator('#cfwStartWorkout').click();
    // In normal free mode the canonical entry may start directly, or open readiness.
    if(await page.locator('#sheet .rq227-plan').count())await page.locator('#sheet .rq227-plan').click();
    else if(await page.locator('#sheet [onclick="trainingConfirmReadiness200(false)"]').count())await page.locator('#sheet [onclick="trainingConfirmReadiness200(false)"]').click();
    try{await page.waitForFunction(()=>st.current?.id&&String(st.current.programId||'')==='free-workout-v335-'+cloud.user.id,null,{timeout:20000})}catch(e){console.error(await page.evaluate(()=>({cur:st.current?{id:st.current.id,programId:st.current.programId,day:st.current.programDayId,ready:st.current.trainingReadinessDone}:null,modal:document.getElementById('sheet')?.innerText.slice(0,600),start:document.getElementById('start')?.innerText.slice(0,300)})));throw e}

  }
  async function complete(){
    await page.evaluate(async()=>{window.cloudSyncSession=async result=>{window.qaSynced=result;return true};const s=st.current.ex[0].set[0];Object.assign(s,{ok:true,r:8,actualReps:8,rpe:6,actualRpe:6});await window.completeWorkout()});
    await page.waitForFunction(()=>!st.current,null,{timeout:15000});
    if(await page.locator('#modal.show').count())await page.evaluate(()=>closeModal());
  }
  await begin();await complete();
  await page.locator('[data-arcade-action="arcade"]').click();await clickChallenges();
  assert.match(await page.locator('.arcade-plan-challenges summary').innerText(),/0\/9/);
  await page.locator('[data-arcade-action="challenge-free"]').click();
  await begin();
  const receipt=await page.evaluate(()=>{const l=JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)));return {receipt:l?.challengeReceipt,main:l?.receipt,id:st.current.id,noTag:!Object.keys(st.current).some(k=>k==='hero'||/challenge|arcade/i.test(k))}});
  assert.equal(receipt.receipt.sessionId,receipt.id);assert.equal(receipt.receipt.hero,'kettlebell');assert.ok(!receipt.main);assert.ok(receipt.noTag);
  await complete();
  const stored=await page.evaluate(()=>{const l=JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)));return {challenge:l.challengeRecords,receipt:l.challengeReceipt,main:Object.values(l.tracks||{}).flatMap(t=>t.records||[]),p:UNVRSLArcadeDomain.characterProgress(l,'kettlebell'),other:UNVRSLArcadeDomain.characterProgress(l,'plate'),noTag:!Object.keys(window.qaSynced||{}).some(k=>k==='hero'||/challenge|arcade/i.test(k))}});
  assert.equal(stored.challenge.length,1);assert.equal(stored.challenge[0].challengeId,'free');assert.equal(stored.receipt,null);assert.equal(stored.main.length,0);assert.equal(stored.p.personal,0);assert.equal(stored.p.challenges.find(c=>c.id==='free').unlocked,true);assert.equal(stored.other.challenges.find(c=>c.id==='free').unlocked,false);assert.equal(stored.noTag,true);
  assert.match(await page.locator('.arcade-plan-challenges summary').innerText(),/1\/9/);
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
  }
  await page.evaluate(()=>window.scrollTo(0,0));if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-board.png'});
  await page.locator('#start [data-arcade-action="back"]').click();
  assert.match(await page.locator('.arcade-hero').innerText(),/0 из 2/);
  await page.locator('[data-arcade-action="hero"]').click();
  await page.locator('[data-wardrobe-tab="gear"]').click();await page.locator('[data-gear-slot="badge"]').click();
  assert.equal(await page.locator('[data-item="challenge_free"]').isDisabled(),false);
  await page.locator('[data-item="challenge_free"]').click();
  assert.equal(await page.locator('[data-item="challenge_free"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-hero="plate"]').click();
  assert.equal(await page.locator('[data-item="challenge_free"]').isDisabled(),true);
  console.log('PASS actual free challenge via readiness, ordinary/cancelled free not credited, one personal badge, no campaign or cloud metadata and mobile themes');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
