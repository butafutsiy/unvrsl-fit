'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8799/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await page.addInitScript(()=>{
   const user={id:'20000000-0000-4000-8000-000000000001',email:'qa-client@example.invalid',user_metadata:{}},session={user,access_token:'synthetic'};
   window.Telegram={WebApp:{initData:'synthetic',ready(){}}};
   const assigned={plan_id:'qa-cloud-assigned',trainer_id:'qa-trainer',status:'active',version:1,snapshot:{kind:'coach-program',program:{name:'Назначенный план',weeks:[{n:1,days:[{id:'qa-assigned-day',name:'День 1',ex:[{id:'qa-ex',n:'Жим штанги лёжа',kind:'compound',method:'STANDARD',loadType:'external_total',weightMode:'manual',reps:{mode:'manual',min:8,max:10},rest:90,sets:[{w:60,r:8}]}]}]}]}}};
   window.supabase={createClient:()=>({
     auth:{getSession:async()=>({data:{session}}),getUser:async()=>({data:{user}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
     functions:{invoke:async()=>({data:null,error:null})},rpc:async()=>({data:[],error:null}),
     channel(){return{on(){return this},subscribe(){return this}}},removeChannel(){},
     from(table){let single=false;const query=new Proxy({}, {get(_,key){if(key==='then')return resolve=>resolve({data:table==='profiles'?{id:user.id,role:'client',display_name:'QA'}:table==='plan_assignments'?(window.qaRevoked?(single?null:[]):(single?assigned:[assigned])):single?null:[],error:null});return ()=>{if(key==='maybeSingle'||key==='single')single=true;return query}}});return query}
   })};
  });
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.goto(new URL('?telegram=1',base).href);
  await page.waitForFunction(()=>window.__unvrslStartupComplete&&window.UNVRSLArcade&&window.__unvrslClientRuntimeUserIdV519===window.cloud?.user?.id,null,{timeout:35000});
  await page.evaluate(()=>{
   const exercise={id:'qa-ex',n:'Жим штанги лёжа',kind:'compound',method:'STANDARD',loadType:'external_total',weightMode:'manual',reps:{mode:'manual',min:8,max:10},rest:90,sets:[{w:60,r:8}]};
   const plan=(id,cloudPlanId,name)=>ensureProgramShape({id,cloudPlanId,trainerId:'qa-trainer',name,weeks:[{n:1,days:[{id:id+'-day',name:'День 1',ex:[exercise]}]}]});
   st.accountOwnerId=window.cloud.user.id;st.programs=[plan('qa-assigned','qa-cloud-assigned','Назначенный план'),plan('qa-revoked','qa-cloud-revoked','ОТОЗВАННЫЙ ПЛАН')];
   st.clientAssignedUserId=window.cloud.user.id;st.clientAssignedPlanIds=['qa-cloud-assigned'];st.clientAssignmentsLoaded=true;st.clientPrimaryProgramKey='coach:qa-assigned';st.sessions=[];st.current=null;
  });
  await page.locator('.nav button[data-p="start"]').click();
  await page.waitForFunction(()=>document.querySelector('#start.page.active .arcade-tabs'));
  assert.equal(await page.locator('#start [data-classic-action="program"]').count(),1);
  await page.locator('#start [data-arcade-action="arcade"]').click();
  if(!await page.locator('#start .arcade-hero').count())console.log('client QA diagnostic',await page.evaluate(()=>({uid:window.cloud?.user?.id,ready:window.__unvrslClientRuntimeUserIdV519,owner:st.accountOwnerId,programs:st.programs.map(p=>[p.id,p.cloudPlanId,p.trainerId]),ids:st.clientAssignedPlanIds,access:window.clientAssignmentAccess?.(),allowed:window.unvrslArcadeClientPrograms?.().map(p=>p.key),text:document.getElementById('start').innerText})));
  assert.match(await page.locator('#start .arcade-hero').innerText({timeout:3000}),/Назначенный план/);
  assert.doesNotMatch(await page.locator('#start').innerText(),/ОТОЗВАННЫЙ ПЛАН/);
  await page.locator('#start [data-arcade-action="programs"]').click();
  const arcadeOptions=page.locator('#modal.show [data-arcade-action="choose-program"]');
  assert.equal(await arcadeOptions.count(),1);
  assert.match(await arcadeOptions.first().innerText(),/Назначенный план/);
  await arcadeOptions.first().click();
  await page.locator('#start [data-arcade-action="classic"]').click();
  await page.waitForTimeout(300);if(!await page.locator('#start [data-classic-action="program"]').count())console.log("classic switch diagnostic",await page.evaluate(()=>({mode:UNVRSLArcade.mode(),stateOwner:st.accountOwnerId,uid:cloud.user.id,ready:window.__unvrslClientRuntimeUserIdV519,programs:st.programs.map(p=>[p.id,p.cloudPlanId,p.trainerId]),ids:st.clientAssignedPlanIds,available:UNVRSLClassicStart.available().map(p=>p.key),text:document.getElementById("start").innerText,wrapped:!!window.startPage.__arcadeWrapper,active:document.querySelector(".page.active")?.id})));
  await page.locator('#start [data-classic-action="program"]').click();
  await page.waitForFunction(()=>document.getElementById('modal').classList.contains('show'));
  assert.match(await page.locator('#sheet').innerText(),/Назначенный план/);
  assert.doesNotMatch(await page.locator('#sheet').innerText(),/ОТОЗВАННЫЙ ПЛАН/);
  await page.evaluate(()=>closeModal());
  await page.locator('#start [data-arcade-action="arcade"]').click();
  await page.locator('#start [data-arcade-action="next"]').click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').waitFor();
  await page.evaluate(()=>{window.qaRevoked=true;st.clientAssignedPlanIds=[]});
  await page.locator('#sheet .rq227-plan').click();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>!!st.current),false,'revoked Arcade readiness must not create workout');
  await page.evaluate(async()=>{
    await cloudLoadAssignments(true);
    if(clientAssignmentAccess().planIds.length)await cloudLoadAssignments(true);
    startPage();
  });
  await page.waitForFunction(()=>document.getElementById('start').innerText.includes('Пока нет программы'));
  assert.match(await page.locator('#start').innerText(),/Пока нет программы/);
  assert.doesNotMatch(await page.locator('#start').innerText(),/Назначенный план|ОТОЗВАННЫЙ ПЛАН/);
  console.log('PASS client Start route, classic picker, current assignment only, revoked assignment not displayed');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
