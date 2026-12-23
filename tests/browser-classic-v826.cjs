'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8801/';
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
   const exercise=(id,n,w)=>({id,n,kind:'compound',method:'STANDARD',loadType:'external_total',weightMode:'manual',reps:{mode:'manual',min:8,max:10},rest:90,sets:[{w,r:8},{w,r:8}]});
   const fixture=(id,name,w)=>ensureProgramShape({id,name,weeks:Array.from({length:8},(_,i)=>({n:i+1,intensityMin:i===1?75:70,intensityMax:i===1?80:75,rpeMin:7,rpeMax:8,days:[{id:id+'-'+(i+1)+'-a',name:'A1 · Квадрицепс + приводящие + икры',ex:[exercise(id+'-'+i,'Присед со штангой',w)]},{id:id+'-'+(i+1)+'-b',name:'B · Грудь + плечи + бицепс',ex:[exercise(id+'-b-'+i,'Жим штанги лёжа',w)]}]}))});
   st.programs=[fixture('qa-default','Основной цикл',80),fixture('qa-selected','Без SLDR и UNVRSL',95)];
   st.primaryProgramId='qa-default';st.startProgramId='qa-selected';st.startProgramWeeks={'qa-selected':2};st.sessions=[];st.current=null;st.primaryProgramWeeks={};st.calendarPlans={};
   nav('start');window.UNVRSLArcade.install();startPage();
  });
  assert.equal(await page.locator('#start .arcade-tabs').count(),1);
  assert.match(await page.locator('#start .classic-program').innerText(),/Без SLDR и UNVRSL/);
  assert.equal(await page.locator('#start .classic-week.on').innerText().then(x=>x.startsWith('W2')),true);
  assert.equal(await page.locator('#start .classic-week').count(),8);
  assert.equal(await page.locator('#start .classic-weeks').count(),1);
  assert.equal(await page.locator('#start .classic-day').count(),2);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:844});
   for(const theme of ['light','dark']){
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme);
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#start').evaluate(x=>x.scrollWidth>x.clientWidth+2),false);
    if(process.env.CLASSIC_SCREENSHOT)await page.screenshot({path:process.env.CLASSIC_SCREENSHOT+'-'+theme+'-'+width+'.png'});
   }
  }
  await page.locator('#start [data-classic-action="program"]').click();
  assert.match(await page.locator('#sheet .classic-program-option').first().innerText(),/Без SLDR и UNVRSL/);
  await page.locator('#sheet [data-program-key="qa-default"]').click();
  assert.match(await page.locator('#start .classic-program').innerText(),/Основной цикл/);
  await page.locator('#start [data-week="3"]').click();
  await page.locator('#start [data-classic-action="program"]').click();
  await page.locator('#sheet [data-program-key="qa-selected"]').click();
  assert.equal(await page.locator('#start .classic-week.on').innerText().then(x=>x.startsWith('W2')),true);
  await page.locator('#start [data-week="8"]').click();
  assert.equal(await page.locator('#start .classic-week.on').innerText().then(x=>x.startsWith('W8')),true);
  assert.equal(await page.evaluate(()=>st.primaryProgramId),'qa-default');
  await page.locator('#start [data-classic-action="free"]').click();
  assert.match(await page.locator('#sheet').innerText(),/Добавить упражнение|Твоя тренировка/);
  await page.evaluate(()=>closeModal());
  await page.locator('#start [data-classic-action="day"]').first().click();
  await page.locator('#sheet [data-program-editor-start]').click();
  await page.locator('#sheet .rq227-plan').click({timeout:10000});
  await page.waitForFunction(()=>st.current?.programDayId==='qa-selected-8-a',null,{timeout:15000});
  await page.waitForFunction(()=>st.current.trainingReadinessDone===true,null,{timeout:15000});
  assert.equal(await page.evaluate(()=>st.current.ex[0].set[0].w),95);
  assert.equal(await page.locator('#start .arcade-tabs').count(),0);
  assert.equal(await page.evaluate(()=>st.current.w),8);
  console.log('PASS Classic previous program/W2, compact 8-week controls, switch/remember, free builder, W8 unrestricted, canonical readiness and 95kg prescription unchanged');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
