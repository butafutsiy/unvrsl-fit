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
  assert.equal(await page.locator('.arcade-hq-preview').count(),1);
  assert.equal(await page.locator('.arcade-gym-preview').count(),1);
  await page.locator('[data-arcade-action="hero"]').click();
  assert.equal(await page.locator('.arcade-hq-scene .arcade-gym-scene').count(),1);
  assert.equal(await page.locator('.arcade-hq-scene [data-arcade-who="kettlebell"]').count(),1);
  await page.waitForFunction(()=>document.querySelector('.arcade-hq-scene img')?.naturalWidth>0,null,{timeout:15000});
  await page.locator('[data-hero="shaker"]').click();
  assert.equal(await page.locator('.arcade-hq-scene [data-arcade-who="shaker"]').count(),1);
  await page.locator('.arcade-hq-upgrades summary').click();
  assert.equal(await page.locator('.arcade-gym-stage:visible').count(),8);
  await page.locator('.arcade-hq-upgrades summary').click();
  assert.equal(await page.locator('.arcade-pose-grid .arcade-pose-choice').count(),9);
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
    const geo=await page.locator('.arcade-hq-scene').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('.arcade-hq-hero').getBoundingClientRect();return b.left>=a.left&&b.right<=a.right&&b.top>=a.top&&b.bottom<=a.bottom});
    assert.equal(geo,true);
    const stage=await page.locator('.arcade-hq-profile').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('.arcade-hq-scene').getBoundingClientRect(),h=e.querySelector('.arcade-hq-title h2').getBoundingClientRect();return {ratio:b.width/a.width,title:h.width,titleHeight:h.height}});
    assert.ok(stage.ratio>.85&&stage.title>100&&stage.titleHeight<40,JSON.stringify(stage));

    if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-hq-'+width+'-'+theme+'.png'});
  }
  await page.locator('[data-arcade-action="back"]').click();
  const ids=new Set();
  for(let i=0;i<8;i++){
    await page.evaluate(i=>{
      const uid=cloud.user.id,closedWeeks=Array.from({length:i},(_,j)=>j+1);
      const records=closedWeeks.flatMap(n=>['a','b'].map(id=>({weekNumber:n,dayId:'arcade-day-'+n+'-'+id,sessionId:'s'+n+id,completedAt:n,date:iso(),work:2})));
      localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records,closedWeeks}},receipt:null}));startPage()
    },i);
    const rival=await page.locator('.arcade-boss-emblem svg').getAttribute('data-rival');ids.add(rival);
    assert.equal(await page.locator('.arcade-boss-emblem .rival-arm').count(),2);
    assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'2');
    await page.locator('.arcade-week-boss button').click();
    assert.equal(await page.locator('.arcade-duel').count(),1);
    assert.equal(await page.locator('.arcade-duel-hero').getAttribute('data-arcade-who'),'shaker');
    assert.equal(await page.locator('.arcade-duel .arcade-rival-art').getAttribute('data-rival'),rival);
    assert.equal(await page.locator('.arcade-duel.victory').count(),0);
    const motion=await page.locator('.arcade-duel').evaluate(e=>({hero:getComputedStyle(e.querySelector('.arcade-duel-hero')).animationName,rival:getComputedStyle(e.querySelector('.arcade-rival-art')).animationName,arm:getComputedStyle(e.querySelector('.rival-arm')).animationName}));
    assert.match(motion.hero,/faceoff/);assert.match(motion.rival,/faceoff/);assert.match(motion.arm,/gesture/);
    await page.waitForFunction(()=>document.querySelector('.arcade-duel-hero img')?.naturalWidth>0,null,{timeout:15000});
    if(process.env.RPG_SCREENSHOT)await page.locator('.arcade-duel').screenshot({path:process.env.RPG_SCREENSHOT+'-rival-'+i+'.png'});
    await page.locator('[data-arcade-action="back"]').click();
  }
  assert.equal(ids.size,8);
  await page.evaluate(()=>{
    const key='unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id),s=JSON.parse(localStorage.getItem(key));
    s.tracks['qa-arcade-plan'].records.push(...['a','b'].map(id=>({weekNumber:8,dayId:'arcade-day-8-'+id,sessionId:'final'+id,date:iso(),completedAt:8,work:2})));localStorage.setItem(key,JSON.stringify(s));startPage()
  });
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'0');
  await page.locator('.arcade-week-boss button').click();
  assert.equal(await page.locator('.arcade-duel.victory').count(),1);
  assert.match(await page.locator('.arcade-duel-hero').evaluate(e=>getComputedStyle(e).animationName),/victory/);
  assert.match(await page.locator('.arcade-duel .arcade-rival-art').evaluate(e=>getComputedStyle(e).animationName),/defeat/);
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.arcade-duel-hero').evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await page.locator('.arcade-duel .arcade-rival-art').evaluate(e=>getComputedStyle(e).animationName),'none');
  if(process.env.RPG_SCREENSHOT)await page.locator('.arcade-duel').screenshot({path:process.env.RPG_SCREENSHOT+'-victory.png'});
  await page.locator('[data-arcade-action="classic"]').click();
  assert.equal(await page.locator('.arcade-duel').count(),0);
  assert.equal(await page.locator('.arcade-hq-preview').count(),0);
  console.log('PASS 8 unique SVG rivals, simultaneous motion and true victory, reduced motion, equipped vector hero in shared gym, both themes, Classic unchanged');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
