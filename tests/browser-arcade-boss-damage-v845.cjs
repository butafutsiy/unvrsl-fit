'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8810/';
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
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Тестовая программа',weeks:Array.from({length:8},(_,i)=>i+1).map(n=>({n,days:['a','b','c','d','e'].map((id,j)=>({id:'arcade-day-'+n+'-'+id,name:'День '+(j+1),ex:[exercise('fixed-'+n+'-'+id,'Жим штанги лёжа','manual',95)]}))}))});
   st.programs=[program];st.primaryProgramId=program.id;st.startProgramId=program.id;st.sessions=[{id:'classic-old-w8',programId:program.id,programDayId:'arcade-day-8-a',w:8,date:iso(),started:1,ended:2,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,ok:true}]}]}];st.current=null;st.startProgramWeeks={[program.id]:8};st.primaryProgramWeeks={[program.id]:8};st.calendarPlans={};localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id),JSON.stringify({mode:'classic',programs:{[program.id]:{selectedIndex:7,anchorDate:'2026-01-01',anchorIndex:7}}}));
   const now=Date.now()-10000;
   st.sessions=[...st.sessions,{id:'old-w1',programId:program.id,programDayId:'arcade-day-1-a',w:1,date:iso(),started:now-6000,ended:now-5000,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,rpe:8,ok:true}]}]}, {id:'test-final',programId:program.id,programDayId:'arcade-day-8-b',w:8,date:iso(),started:now-1000,ended:now,userId:window.cloud.user.id,testWeek:true,ex:[{n:'Румынская тяга со штангой',method:'STANDARD',loadType:'external_total',set:[{w:120,r:1,rpe:10,actualReps:1,actualRpe:10,role:'test_attempt',ok:true}]}]}];
   nav('start');window.UNVRSLArcade.install();startPage();
  });




  await page.locator('[data-arcade-action="arcade"]').click();
  const tiers=['intact','scuffed','worn','battered','critical','defeated'];
  const ids=new Set();
  async function seed(i,credit){
    await page.evaluate(({i,credit})=>{
      const uid=cloud.user.id,closedWeeks=Array.from({length:i},(_,j)=>j+1),dayIds=['a','b','c','d','e'];
      const rec=(n,id)=>({weekNumber:n,dayId:'arcade-day-'+n+'-'+id,sessionId:'s'+n+id,completedAt:n,date:iso(),work:2,hero:'kettlebell'});
      const records=closedWeeks.flatMap(n=>dayIds.map(id=>rec(n,id)));
      records.push(...dayIds.slice(0,credit).map(id=>rec(i+1,id)));
      localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{'qa-arcade-plan':{records,closedWeeks}},receipt:null}));
      startPage();
    },{i,credit});
  }
  for(let i=0;i<8;i++){
    for(let credit=0;credit<=4;credit++){
      await seed(i,credit);
      const emblem=page.locator('.arcade-boss-emblem svg');
      ids.add(await emblem.getAttribute('data-rival'));
      assert.equal(await emblem.getAttribute('data-damage-stage'),tiers[credit]);
      assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),String(5-credit));
      await page.locator('.arcade-week-boss button').click();
      const duelRival=page.locator('.arcade-duel .arcade-rival-art');
      assert.equal(await duelRival.getAttribute('data-damage-stage'),tiers[credit]);
      assert.equal(await page.locator('.arcade-duel.victory').count(),0);
      assert.equal(await duelRival.locator('.rival-dizzy').count(),0);
      if(credit===4){
        for(const width of [320,390])for(const theme of ['light','dark']){
          await page.setViewportSize({width,height:844});await page.evaluate(t=>{document.documentElement.dataset.theme=t},theme);
          assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
          assert.equal(await duelRival.evaluate(e=>{const b=e.getBBox(),v=e.viewBox.baseVal;return b.x>=v.x&&b.y>=v.y&&b.x+b.width<=v.x+v.width&&b.y+b.height<=v.y+v.height}),true);
        }
        if(process.env.RPG_SCREENSHOT)await page.locator('.arcade-duel').screenshot({path:process.env.RPG_SCREENSHOT+'-critical-'+i+'.png'});
      }
      await page.locator('.arcade-summary-header [data-arcade-action="back"]').first().click();
    }
  }
  assert.equal(ids.size,8);
  await seed(7,5);
  assert.equal(await page.locator('.arcade-boss-hp').getAttribute('aria-valuenow'),'0');
  await page.locator('.arcade-week-boss button').click();
  const final=page.locator('.arcade-duel .arcade-rival-art');
  assert.equal(await final.getAttribute('data-damage-stage'),'defeated');
  assert.equal(await page.locator('.arcade-duel.victory').count(),1);
  assert.equal(await final.locator('.rival-dizzy').count(),1);
  assert.match(await final.evaluate(e=>getComputedStyle(e).animationName),/defeat/);
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await final.evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.locator('[data-arcade-action="classic"]').click();
  assert.equal(await page.locator('.arcade-duel').count(),0);
  console.log('PASS 8 bosses × 5 health stages via real Arcade route; 0HP victory, reduced motion, theme and mobile dimensions');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
