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


  const snapshot=await page.evaluate(()=>{const uid=cloud.user.id;st.clientFreeWorkoutDraftV334={...(st.clientFreeWorkoutDraftV334||{}),[uid]:[{id:'keep-draft',name:'Жим штанги лёжа',exerciseId:'qa-free-synthetic',kind:'strength',weight:20,weightMode:'manual',sets:1,repMin:8,repMax:8,rpe:6,rir:4,rest:90}]};return JSON.stringify(st.clientFreeWorkoutDraftV334[uid])});
  await page.locator('[data-arcade-action="arcade"]').click();
  await page.locator('#start [data-arcade-action="challenges"]').click();
  assert.equal(await page.locator('.arcade-preset-task').count(),15);assert.match(await page.locator('.arcade-challenges-overview').innerText(),/0 из 15/);
  const start=async id=>{
    await page.locator('[data-preset-id="'+id+'"]').click();
    await page.waitForFunction(()=>document.querySelector('#sheet .rq227-plan')||document.querySelector('#sheet [onclick="trainingConfirmReadiness200(false)"]'),null,{timeout:15000});
    if(await page.locator('#sheet .rq227-plan').count())await page.locator('#sheet .rq227-plan').click();else await page.locator('#sheet [onclick="trainingConfirmReadiness200(false)"]').click();
    await page.waitForFunction(()=>st.current?.id&&String(st.current.programId||'')==='free-workout-v335-'+cloud.user.id,null,{timeout:20000});
    const receipt=await page.evaluate(()=>JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)))?.challengeReceipt);
    assert.equal(receipt.challengeId,'preset:'+id);assert.equal(receipt.hero,'kettlebell');
    assert.equal(await page.evaluate(()=>JSON.stringify(st.clientFreeWorkoutDraftV334[cloud.user.id])),snapshot);
    assert.equal(await page.evaluate(()=>Object.keys(st.current).some(k=>k==='hero'||/challenge|arcade/i.test(k))),false);
  };
  const complete=async all=>{
    await page.evaluate(async all=>{window.cloudSyncSession=async result=>{window.qaSynced=result;return true};const rows=st.current.ex.flatMap(ex=>ex.set.map(s=>({ex,s})));for(const [i,row] of rows.entries()){if(!all&&i>0)break;const {ex,s}=row;const r=Number(s.targetRepMin||s.plannedReps||s.rMin||s.r)||10;Object.assign(s,{w:20,ok:true,r,actualReps:r,rpe:6,actualRpe:6})}await window.completeWorkout()},all);
    await page.waitForFunction(()=>!st.current,null,{timeout:20000});if(await page.locator('#modal.show').count())await page.evaluate(()=>closeModal());
  };
  await start('straight');
  assert.equal(await page.evaluate(()=>st.current.ex.length),6);
  assert.equal(await page.evaluate(()=>st.current.ex.flatMap(x=>x.set).length),17);
  await complete(false);
  assert.match(await page.locator('.arcade-challenges-overview').innerText(),/0 из 15/);
  await start('straight');await complete(true);
  assert.match(await page.locator('.arcade-challenges-overview').innerText(),/1 из 15/);
  await page.locator('[data-challenge-filter="Связки"]').click();
  assert.equal(await page.locator('.arcade-preset-task').count(),3);
  await start('superset');
  const g=await page.evaluate(()=>st.current.ex.map(e=>({group:e.superGroup,id:e.exerciseId,sets:e.set.length})));
  assert.equal(g.length,6);assert.equal(new Set(g.map(e=>e.group)).size,3);assert.ok(g.every(e=>e.group&&e.sets===3),JSON.stringify(g));
  await complete(true);
  assert.match(await page.locator('.arcade-challenges-overview').innerText(),/2 из 15/);
  await page.locator('[data-challenge-filter="На время"]').click();
  assert.equal(await page.locator('.arcade-preset-task').count(),6);
  await start('emom');
  assert.equal(await page.evaluate(()=>st.current.conditioning[0].config.type),'EMOM');
  assert.equal(await page.evaluate(()=>st.current.conditioning[0].config.total),720);
  await page.evaluate(()=>{window.cloudSyncSession=async result=>{window.qaSynced=result;return true};window.conditioningStart(0);const b=st.current.conditioning[0];b.elapsedMs=b.config.total*1000;b.startedAt=Date.now();window.conditioningFinish(0)});
  await page.locator('#cond-result-intervals').fill('12');
  await page.evaluate(()=>window.conditioningResultSave(0));
  await page.evaluate(async()=>{for(const e of st.current.ex)for(const s of e.set){const r=Number(s.targetRepMin||s.plannedReps||s.rMin||s.r)||10;Object.assign(s,{w:20,ok:true,r,actualReps:r,rpe:6,actualRpe:6})}await window.completeWorkout()});
  await page.waitForFunction(()=>!st.current,null,{timeout:20000});if(await page.locator('#modal.show').count())await page.evaluate(()=>closeModal());
  const final=await page.evaluate(()=>{const l=JSON.parse(localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)));return {awards:UNVRSLArcadeDomain.characterProgress(l,'kettlebell').presetAwards,other:UNVRSLArcadeDomain.characterProgress(l,'plate').presetAwards,team:UNVRSLArcadeDomain.heroProgress(l).credits,records:l.challengeRecords.length,receipt:l.challengeReceipt,noTag:!Object.keys(window.qaSynced||{}).some(k=>k==='hero'||/challenge|arcade/i.test(k))}});
  assert.deepEqual(final.awards.sort(),['emom','straight','superset']);assert.deepEqual(final.other,[]);assert.equal(final.team,0);assert.equal(final.records,3);assert.equal(final.receipt,null);assert.ok(final.noTag);
  assert.match(await page.locator('.arcade-challenges-overview').innerText(),/3 из 15/);
  assert.equal(await page.evaluate(()=>JSON.stringify(st.clientFreeWorkoutDraftV334[cloud.user.id])),snapshot);
  await page.locator('[data-challenge-filter="Все"]').click();
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>{document.documentElement.dataset.theme=t;window.scrollTo(0,0)},theme);
    assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
  }
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-board.png'});
  await page.locator('#start [data-arcade-action="back"]').click();await page.locator('[data-arcade-action="hero"]').click();
  await page.waitForFunction(()=>document.querySelector('.arcade-hq-hero')?.dataset.arcadeSkinMotion==='kettlebell-s0',null,{timeout:15000});
  assert.equal(await page.locator('.arcade-hq-hero').evaluate(e=>getComputedStyle(e).animationName),'arcade-skin-kettlebell-s0');
  await page.waitForFunction(()=>document.querySelector("[data-hq-pet]"));await page.locator("[data-hq-pet]").click();
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.arcade-hq-hero').evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.locator('[data-wardrobe-tab="gear"]').click();await page.locator('[data-gear-slot="badge"]').click();
  assert.equal(await page.locator('[data-item="preset_emom"]').isDisabled(),false);
  await page.locator('[data-item="preset_emom"]').click();assert.equal(await page.locator('[data-item="preset_emom"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-hero="plate"]').click();assert.equal(await page.locator('[data-item="preset_emom"]').isDisabled(),true);
  console.log('PASS 15 ready workouts, real canonical straight/superset/EMOM launches, partial not rewarded, preserved free draft, individual badges and real HQ costume motion');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
