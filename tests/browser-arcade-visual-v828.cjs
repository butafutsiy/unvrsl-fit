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
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Тестовая программа',weeks:Array.from({length:8},(_,i)=>i+1).map(n=>({n,days:[{id:'arcade-day-'+n+'-a',name:'A1 · Квадрицепс + приводящие + икры',ex:[exercise('fixed-'+n,'Жим штанги лёжа','manual',95),exercise('auto-'+n,'Румынская тяга со штангой','auto',0)]},{id:'arcade-day-'+n+'-b',name:'B · Грудь + плечи + бицепс',ex:[exercise('legs-'+n,'Присед со штангой','manual',80)]}]}))});
   const names=['C · Спина + задняя дельта + трицепс','A2 · Бицепс бедра + ягодицы','D · Руки + армейский жим'];
   for(const week of program.weeks)names.forEach((name,i)=>week.days.push({id:'extra-'+week.n+'-'+i,name,ex:[exercise('e-'+i,'Жим штанги лёжа','manual',40)]}));
   st.programs=[program];st.primaryProgramId=program.id;st.startProgramId=program.id;st.sessions=[{id:'classic-old-w8',programId:program.id,programDayId:'arcade-day-8-a',w:8,date:iso(),started:1,ended:2,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,ok:true}]}]}];st.current=null;st.startProgramWeeks={[program.id]:8};st.primaryProgramWeeks={[program.id]:8};st.calendarPlans={};localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id),JSON.stringify({mode:'classic',programs:{[program.id]:{selectedIndex:7,anchorDate:'2026-01-01',anchorIndex:7}}}));

  });

  await page.locator('.nav button[data-p="start"]').click();
  assert.equal(await page.locator('#start .classic-day.completed .classic-history').count(),1);
  assert.equal(await page.locator('#start .classic-day.completed [data-classic-action="day"]').innerText(),'Старт');
  assert.equal(await page.locator('#start .classic-week-count').count(),1);
  for(const width of [320,390]){
   await page.setViewportSize({width,height:844});
   for(const theme of ['light','dark']){
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme);
    await page.waitForTimeout(100);
    const classic=await page.locator('#start').evaluate(root=>{
     const tiles=[...root.querySelectorAll('.classic-week')].map(e=>e.getBoundingClientRect().height);
     const done=root.querySelector('.classic-day.completed'),normal=root.querySelector('.classic-day:not(.completed)');
     return {overflow:root.scrollWidth>root.clientWidth+2,tileSpread:Math.max(...tiles)-Math.min(...tiles),doneBg:getComputedStyle(done).backgroundColor,normalBg:getComputedStyle(normal).backgroundColor};
    });
    assert.equal(classic.overflow,false);assert.equal(classic.tileSpread,0);assert.equal(classic.doneBg,classic.normalBg);
    if(process.env.VISUAL_SCREENSHOT)await page.screenshot({path:process.env.VISUAL_SCREENSHOT+'-classic-'+theme+'-'+width+'.png'});
    await page.locator('[data-arcade-action="arcade"]').click();
    assert.match(await page.locator('#start .arcade-hero').innerText(),/Неделя 1 из 8/);
    const metrics=await page.locator('#start').evaluate(root=>{
     const rows=[...root.querySelectorAll('.arcade-stop')];
     const rect=e=>e.getBoundingClientRect();const errors=[];
     for(let i=0;i<rows.length;i++){
      const row=rows[i],rail=rect(row.querySelector('.arcade-rail')),node=rect(row.querySelector('.arcade-node')),label=rect(row.querySelector('.arcade-stop-label'));
      const cx=node.left+node.width/2,expected=rail.left+rail.width*(i%2?52:24)/76;
      if(Math.abs(cx-expected)>1)errors.push('node not centered '+i);
      if(rail.right>label.left+0.1)errors.push('rail overlaps label '+i);
      if(i+1<rows.length&&Math.abs(rail.bottom-rect(rows[i+1].querySelector('.arcade-rail')).top)>0.5)errors.push('gap in rail '+i);
     }
     return {count:rows.length,errors,overflow:root.scrollWidth>root.clientWidth+2};
    });
    assert.equal(metrics.count,6);assert.deepEqual(metrics.errors,[]);assert.equal(metrics.overflow,false);
    if(process.env.VISUAL_SCREENSHOT)await page.screenshot({path:process.env.VISUAL_SCREENSHOT+'-arcade-'+theme+'-'+width+'.png'});
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    await page.waitForTimeout(100);
    const trophy=await page.locator('#start [data-arcade-action="summary"]').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,dock:document.querySelector('.nav').getBoundingClientRect().top}));
    assert.ok(trophy.bottom<=trophy.dock,'trophy is reachable above the fixed dock');
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.locator('[data-arcade-action="classic"]').click();
   }
  }
  console.log('PASS actual start nav, 5 long workout labels and trophy; rail matches node centers, no gaps/overlaps; Classic uniform tiles and old plain rows with visible completion; 320/390 light/dark');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
