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
  assert.equal(await page.locator('.arcade-route .arcade-mascot').count(),0);
  await page.locator('[data-arcade-action="hero"]').click();
  await page.locator('[data-wardrobe-tab="skins"]').click();
  assert.equal(await page.locator('.arcade-skin-grid [data-item-slot="skin"]').count(),15);
  assert.equal(await page.locator('.arcade-skin-grid [data-item-slot="skin"]:disabled').count(),14);
  await page.waitForFunction(()=>document.querySelectorAll('.arcade-skin-grid .arcade-vector-ready img').length>=11,null,{timeout:15000});
  if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-fresh-skins.png'});
  await page.locator('[data-wardrobe-tab="gear"]').click();
  if(process.env.RPG_SCREENSHOT){await page.locator('.arcade-gear-grid').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.RPG_SCREENSHOT+'-hats.png'});}
  await page.locator('[data-item="band"]').click();
  await page.waitForFunction(()=>document.querySelector('.arcade-profile-art img')?.naturalWidth>0,null,{timeout:15000});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(cloud.user.id))).looks.kettlebell.head),'band');
  // Synthetic ledger with a finished campaign and 60 unique legitimate-shaped local records.
  await page.evaluate(()=>{const uid=cloud.user.id,records=Array.from({length:60},(_,i)=>({weekNumber:i+1,dayId:'qa-'+i,sessionId:'qa-session-'+i,completedAt:1,date:'2026-12-23',work:1}));localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-archive':{records:[],archive:[{records,closedWeeks:[]}]}},receipt:null}));startPage()});
  await page.locator('[data-wardrobe-tab="skins"]').click();
  assert.equal(await page.locator('.arcade-skin-grid [data-item-slot="skin"]:disabled').count(),3);
  for(const hero of ['kettlebell','plate','shaker','sneaker']){
   await page.locator('[data-hero="'+hero+'"]').click();
   await page.waitForFunction(()=>document.querySelectorAll('.arcade-skin-grid .arcade-vector-ready img').length>=11,null,{timeout:15000});
   assert.equal(await page.locator('.arcade-skin-grid [data-item-slot="skin"]').count(),15);
   await page.locator('[data-item="s11"]').click();
   await page.waitForFunction(()=>document.querySelector('.arcade-profile-art img')?.naturalWidth>0,null,{timeout:15000});
   await page.locator('[data-wardrobe-tab="gear"]').click();
   for(const [slot,item] of [['head','fedora'],['eyes','sport'],['neck','scarf'],['wrist','watch'],['back','pack'],['badge','medal']]){
     await page.locator('[data-gear-slot="'+slot+'"]').click();await page.locator('[data-item-slot="'+slot+'"][data-item="'+item+'"]').click();
   }
   await page.waitForFunction(()=>document.querySelector('.arcade-profile-art img')?.naturalWidth>0,null,{timeout:15000});
   const look=await page.locator('.arcade-profile-art .arcade-mascot').getAttribute('data-arcade-look');
   assert.deepEqual(JSON.parse(look),{skin:'s11',head:'fedora',eyes:'sport',neck:'scarf',wrist:'watch',back:'pack',badge:'medal'});
   if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-full-'+hero+'.png'});
   await page.locator('[data-wardrobe-tab="skins"]').click();
  }
  await page.locator('[data-hero="kettlebell"]').click();
  assert.equal(await page.locator('[data-item="s11"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-item="s3"]').click();await page.waitForFunction(()=>document.querySelector('.arcade-profile-art img')?.naturalWidth>0);
  for(const width of [320,390])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
   if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-wardrobe-'+theme+'-'+width+'.png'});
  }
  await page.locator('[data-arcade-action="back"]').click();
  assert.equal(await page.locator('.arcade-route .arcade-mascot').count(),0);
  await page.waitForFunction(()=>document.querySelector('.arcade-picture img')?.naturalWidth>0);
  assert.equal(JSON.parse(await page.locator('.arcade-picture .arcade-mascot').getAttribute('data-arcade-look')).skin,'s3');
  assert.equal(await page.evaluate(()=>UNVRSLWardrobe.resolve({...UNVRSLWardrobe.defaultLook(),skin:'s3'},'kettlebell').head),'bucket');
  console.log('PASS 48 skins, six combinable equipment slots, locks, persistent per-character looks, no secondary route mascot, mobile widths & themes');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
