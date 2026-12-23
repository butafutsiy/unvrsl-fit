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
  await page.locator('[data-arcade-action="hero"]').click();
  const poses={kettlebell:'encourage',plate:'cheer',shaker:'checklist',sneaker:'laces'};
  assert.equal(await page.locator('.arcade-pose-grid .arcade-pose-choice').count(),9);
  assert.equal(await page.locator('.arcade-pose-choice:disabled').count(),8);
  const expected={head:18,eyes:9,neck:12,wrist:9,back:6,badge:21};
  const geometry=async(count)=>{
    const data=await page.locator('.arcade-pose-grid').evaluate(grid=>{
      const cards=[...grid.children],rect=cards.map(x=>x.getBoundingClientRect()),rows={};
      for(const r of rect){(rows[Math.round(r.top)]||=[]).push(Math.round(r.width))}
      return {count:cards.length,rows:Object.values(rows),overflow:grid.scrollWidth>grid.clientWidth+2};
    });
    assert.equal(data.count,count);assert.equal(data.overflow,false);
    assert.ok(data.rows.every(row=>row.length===3&&Math.max(...row)-Math.min(...row)<=1),JSON.stringify(data));
  };
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    await page.locator('[data-wardrobe-tab="poses"]').click();await geometry(9);
    await page.locator('[data-wardrobe-tab="skins"]').click();await geometry(15);
    await page.locator('[data-wardrobe-tab="gear"]').click();
    const tabs=await page.locator('.arcade-gear-tabs').evaluate(grid=>{
      const cards=[...grid.children],rect=cards.map(x=>x.getBoundingClientRect()),rows={};
      for(const r of rect)(rows[Math.round(r.top)]||=[]).push(Math.round(r.width));
      return {count:cards.length,rows:Object.values(rows),heights:rect.map(r=>Math.round(r.height)),overflow:grid.scrollWidth>grid.clientWidth+1};
    });
    assert.equal(tabs.count,6);assert.deepEqual(tabs.rows.map(r=>r.length),[3,3]);assert.equal(tabs.overflow,false);
    assert.ok(tabs.rows.flat().every(w=>Math.abs(w-tabs.rows[0][0])<=1));assert.ok(tabs.heights.every(h=>h===44));
    for(const [slot,count] of Object.entries(expected)){
      await page.locator('[data-gear-slot="'+slot+'"]').click();await geometry(count);
    }
  }
  // 60 local credits: new collectible pose unlocks; no final means trophy stays locked.
  await page.evaluate(()=>{const uid=cloud.user.id,records=Array.from({length:60},(_,i)=>({weekNumber:i+1,dayId:'qa-'+i,sessionId:'qa-session-'+i,completedAt:1,date:'2026-12-23',work:1}));localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-archive':{records}},receipt:null}));startPage()});
  await page.locator('[data-wardrobe-tab="poses"]').click();
  for(const [hero,pose] of Object.entries(poses)){
    await page.locator('[data-hero="'+hero+'"]').click();
    await geometry(9);assert.equal(await page.locator('.arcade-pose-choice:disabled').count(),1);
    assert.equal(await page.locator('[data-pose="trophy"]').isDisabled(),true);
    await page.locator('[data-pose="'+pose+'"]').click();
    assert.equal(await page.locator('[data-pose="'+pose+'"]').getAttribute('aria-pressed'),'true');
  }
  await page.evaluate(()=>document.documentElement.dataset.theme='light');
  await page.locator('[data-hero="kettlebell"]').click();
  await page.locator('[data-pose="trophy"]').scrollIntoViewIfNeeded();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(100);
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-poses.png'});
  await page.locator('[data-wardrobe-tab="gear"]').click();
  await page.locator('[data-gear-slot="badge"]').click();await geometry(21);
  await page.locator('.arcade-gear-tabs').scrollIntoViewIfNeeded();
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-tabs.png'});
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(100);
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-items.png'});
  console.log('PASS 9 poses per hero, 15 skins, six exact complete gear grids at 320/390 light/dark, 60-credit new poses unlocked independently of final');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
