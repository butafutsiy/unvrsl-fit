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
  await page.locator('[data-arcade-action="map"]').click();
  const map=page.locator('.arcade-map'),cards=page.locator('.arcade-map-btn');
  assert.equal(await cards.count(),8);assert.equal(await page.locator('.arcade-map-btn:disabled').count(),7);
  assert.equal(await page.locator('[aria-current="step"]').count(),1);
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    const geo=await map.evaluate(el=>{
      const list=[...el.querySelectorAll('button')],r=list.map(x=>x.getBoundingClientRect()),rows={};
      for(const x of r)(rows[Math.round(x.top)]||=[]).push(Math.round(x.width));
      return {height:el.getBoundingClientRect().height,overflow:el.scrollWidth>el.clientWidth+1,rows:Object.values(rows),opacity:list.slice(1).map(x=>[getComputedStyle(x).opacity,getComputedStyle(x.parentNode).opacity]),line:getComputedStyle(el,'::before').display};
    });
    assert.ok(geo.height<430,JSON.stringify(geo));assert.equal(geo.overflow,false);
    assert.ok(geo.rows.every(r=>r.length===2&&Math.abs(r[0]-r[1])<=1),JSON.stringify(geo));
    assert.ok(geo.opacity.every(r=>r.every(x=>x==='1')),JSON.stringify(geo));assert.equal(geo.line,'none');
    const active=await page.locator('.arcade-map-row.active .arcade-map-btn').evaluate(b=>({bg:getComputedStyle(b).backgroundColor,fg:getComputedStyle(b.querySelector('b')).color,inner:['.arcade-map-card-head','.arcade-map-card-state'].map(sel=>getComputedStyle(b.querySelector(sel)).backgroundColor)}));
    assert.equal(active.bg,'rgb(36, 37, 39)');assert.equal(active.fg,'rgb(255, 255, 255)');assert.ok(active.inner.every(x=>x==='rgba(0, 0, 0, 0)'),JSON.stringify(active));

    if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-'+width+'-'+theme+'.png'});
  }
  await page.locator('[data-week-index="0"]').click();
  assert.match(await page.locator('.arcade-hero').innerText(),/Неделя 1/);
  const local=(records,closedWeeks)=>page.evaluate(({records,closedWeeks})=>{
    const uid=cloud.user.id;localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records,closedWeeks}},receipt:null}));startPage()
  },{records,closedWeeks});
  const rec=(n,id)=>({weekNumber:n,dayId:'arcade-day-'+n+'-'+id,sessionId:'s-'+n+'-'+id,completedAt:1,date:'2026-12-01',work:2});
  await local([rec(1,'a'),rec(1,'b')],[]);
  await page.locator('[data-arcade-action="map"]').click();
  assert.equal(await page.locator('[data-week-index="1"]').isDisabled(),false);
  assert.match(await page.locator('[data-week-index="0"]').innerText(),/Пройдена/);
  await page.locator('[data-week-index="1"]').click();
  await page.locator('[data-arcade-action="advance"]').click();
  assert.match(await page.locator('.arcade-hero').innerText(),/Неделя 2/);
  await local([rec(1,'a'),rec(1,'b'),rec(2,'a')],[1,2]);
  await page.locator('[data-arcade-action="map"]').click();
  assert.match(await page.locator('[data-week-index="1"]').innerText(),/С пропусками/);
  assert.equal(await page.locator('[data-week-index="2"]').getAttribute('aria-current'),'step');
  assert.equal(await page.locator('[data-week-index="7"]').isDisabled(),true);
  assert.match(await page.locator('[data-week-index="7"]').innerText(),/Финал/);
  await page.locator('[data-week-index="1"]').click();
  assert.match(await page.locator('.arcade-hero').innerText(),/Неделя 2/);
  assert.equal(await page.locator('[data-day-index="1"]').isDisabled(),true);
  console.log('PASS compact two-column map, 8 stages, readable lock states, active/available/completed/skipped/final and real navigation; 320/390 light/dark');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
