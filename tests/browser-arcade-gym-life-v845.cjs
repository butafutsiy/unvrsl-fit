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
   const now=Date.now()-10000;
   st.sessions=[...st.sessions,{id:'old-w1',programId:program.id,programDayId:'arcade-day-1-a',w:1,date:iso(),started:now-6000,ended:now-5000,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,rpe:8,ok:true}]}]}, {id:'test-final',programId:program.id,programDayId:'arcade-day-8-b',w:8,date:iso(),started:now-1000,ended:now,userId:window.cloud.user.id,testWeek:true,ex:[{n:'Румынская тяга со штангой',method:'STANDARD',loadType:'external_total',set:[{w:120,r:1,rpe:10,actualReps:1,actualRpe:10,role:'test_attempt',ok:true}]}]}];
   nav('start');window.UNVRSLArcade.install();startPage();
  });



  await page.locator('[data-arcade-action="arcade"]').click();
  await page.locator('[data-arcade-action="hero"]').click();
  const scene=page.locator('[data-hq-life]'),rig=page.locator('[data-hq-rig]');
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqReady==='true',null,{timeout:20000});
  assert.equal(await page.locator('svg [data-hq-station]').count(),1);
  assert.equal(await page.locator('[data-hq-station="rack"]').count(),0);
  assert.equal(await page.locator('.arcade-hq-motion-button,.arcade-hq-station-bar,.arcade-hq-live-status').count(),0);assert.equal(await page.locator('[data-gym-mat] path').first().getAttribute('fill'),'#77797b');
  const original=await rig.getAttribute('transform');
  await page.waitForFunction(original=>document.querySelector('[data-hq-rig]')?.getAttribute('transform')!==original,original,{timeout:8000});
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='squat',null,{timeout:8000});
  assert.equal(await scene.getAttribute('data-hq-duration'),'24');await page.waitForTimeout(6500);assert.equal(await scene.getAttribute('data-hq-action'),'squat');
  const torso=page.locator('[data-hq-torso]'),first=await torso.getAttribute('transform');
  await page.waitForFunction(first=>document.querySelector('[data-hq-torso]')?.getAttribute('transform')!==first,first,{timeout:5000});
  await page.locator('svg [data-hq-station="mat"]').click({position:{x:10,y:15}});
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='pushup',null,{timeout:8000});
  if(process.env.RPG_SCREENSHOT)await scene.screenshot({path:process.env.RPG_SCREENSHOT+'-pushup.png'});
  await page.waitForFunction(()=>document.querySelector('[data-hq-side]')?.getAttribute('visibility')==='visible',null,{timeout:5000});assert.equal(await page.locator('[data-hq-side]').getAttribute('visibility'),'visible');
  assert.equal(await page.locator('[data-hq-front]').getAttribute('visibility'),'hidden');
  assert.equal(await page.locator('[data-hq-palm="0"]').getAttribute('visibility'),'visible');
  await page.locator('[data-hq-pet]').click();
  assert.equal(await scene.getAttribute('data-hq-action'),'skin');await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='pushup',null,{timeout:8000});
  // Synthetic previously earned credits unlock every equipment stage.
  await page.evaluate(()=>{const k='unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id),records=Array.from({length:60},(_,i)=>({sessionId:'prior'+i,weekNumber:i+1,dayId:'prior'+i,hero:'kettlebell',work:1}));localStorage.setItem(k,JSON.stringify({version:2,tracks:{prior:{records:[],archive:[{records}]}}}));startPage()});
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqReady==='true',null,{timeout:20000});
  assert.equal(await page.locator('svg [data-hq-station]').count(),8);
  const before=await page.evaluate(()=>JSON.stringify({ledger:localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)),sessions:st.sessions,current:st.current}));
  // Tap the actual SVG rack, not the label, and observe fixed hand contact.
  await page.locator('svg [data-hq-station="rack"]').click({position:{x:12,y:15}});
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='pullup',null,{timeout:12000});
  await page.waitForFunction(()=>document.querySelector('[data-hq-glove="0"]')?.getAttribute('transform')==='translate(148 7)',null,{timeout:5000});const hand=page.locator('[data-hq-glove="0"]'),fixed=await hand.getAttribute('transform'),up=await torso.getAttribute('transform');
  await page.waitForFunction(up=>document.querySelector('[data-hq-torso]')?.getAttribute('transform')!==up,up,{timeout:5000});assert.equal(await hand.getAttribute('transform'),fixed);
  if(process.env.RPG_SCREENSHOT)await scene.screenshot({path:process.env.RPG_SCREENSHOT+'-pullup.png'});
  await page.locator('svg [data-hq-station="weights"]').click({position:{x:10,y:10}});
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='curl',null,{timeout:12000});
  await page.waitForFunction(()=>document.querySelector('[data-hq-weight="0"]')?.getAttribute('visibility')==='visible',null,{timeout:5000});assert.equal(await page.locator('[data-hq-weight="0"]').getAttribute('visibility'),'visible');
  if(process.env.RPG_SCREENSHOT)await scene.screenshot({path:process.env.RPG_SCREENSHOT+'-curl.png'});
  assert.equal(await page.evaluate(()=>JSON.stringify({ledger:localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)),sessions:st.sessions,current:st.current})),before);
  // Motion stays disabled when requested; every hero keeps their original body art.
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const who of ['plate','shaker','sneaker','kettlebell']){
   await page.locator('[data-hero="'+who+'"]').click();
   await page.waitForFunction(who=>document.querySelector('[data-hq-rig]')?.getAttribute('data-hq-rig')===who,who,{timeout:20000});
   assert.equal(await page.locator('[data-hq-toggle]').count(),0);
   // Direct keyboard activation of the visible mat cycles squat to push-up.
   const mat=page.locator('svg [data-hq-station="mat"]');await mat.press('Enter');
   assert.equal(await scene.getAttribute('data-hq-action'),'pushup');
   assert.equal(await page.locator('[data-hq-side]').getAttribute('visibility'),'visible');
   assert.equal(await page.locator('[data-hq-front]').getAttribute('visibility'),'hidden');
   if(process.env.RPG_SCREENSHOT)await scene.screenshot({path:process.env.RPG_SCREENSHOT+'-'+who+'-profile.png'});
   const a=await torso.getAttribute('transform');await page.waitForTimeout(200);assert.equal(await torso.getAttribute('transform'),a);
  }
  for(const width of [320,390])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:844});await page.evaluate(t=>{document.documentElement.dataset.theme=t},theme);
   assert.equal(await page.locator('.arcade-hq-profile').evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
   if(process.env.RPG_SCREENSHOT)await scene.screenshot({path:process.env.RPG_SCREENSHOT+'-'+theme+'-'+width+'.png'});
  }
  await page.locator('[data-arcade-action="classic"]').click();assert.equal(await rig.count(),0);
  console.log('PASS autonomous walking, squat/pushup and clicked rack/weights, fixed contacts, pet touch, side-view push-ups, all four heroes, reduced motion and unchanged training data');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
