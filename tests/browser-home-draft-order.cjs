'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8779/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{for(const [width,theme,telegram] of [[320,'light',true],[390,'dark',true],[390,'light',false]]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  if(telegram)await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'synthetic',contentSafeAreaInset:{top:4},ready(){}}}});
  await page.goto(base);await page.waitForFunction(()=>window.__unvrslStartupComplete,null,{timeout:25000});
  await page.evaluate(async theme=>{
   await window.unvrslWarmDeferredModulesV320?.();await window.__unvrslCloudModulesSettledV260;
   st.theme=theme;applyTheme();st.current=session(UNVRSL_ROUTINES.find(r=>r.w===1&&r.c==='B'));st.current.trainingReadinessDone=true;
   window.qaDraftId=st.current.id;window.qaFailures=[];window.qaFrames=0;
   nav('home');
   window.qaSample=()=>{
    const root=document.querySelector('#home.active');if(!root||!st.current||st.current.pendingCompletion)return;
    const hero=root.querySelector('[data-ub-hero]'),check=root.querySelector(':scope > .weekly-checkin-card');
    window.qaFrames++;
    const calendar=root.querySelectorAll(':scope > .calendar-card'),stats=root.querySelectorAll(':scope > .home-stats-v254');
    const legacy=[...root.children].some(el=>el.matches('.streak,.dash-weight-card')||el.classList.contains('card')&&/^\s*Вес тела/i.test(el.textContent.trim()));
    if(calendar.length!==1||stats.length!==1||legacy||root.querySelectorAll(':scope > .weekly-checkin-card').length>1||root.querySelectorAll('.sd2-activity-card').length!==1||root.querySelectorAll('.sd2-weight-head').length!==1){
      window.qaFailures.push({dashboard:[...root.children].map(n=>n.className),calendar:calendar.length,stats:stats.length,legacy});
    }
    if(!hero||root.querySelectorAll('[data-ub-hero],[data-workout-draft]').length!==1||(check?root.firstElementChild!==check||check.nextElementSibling!==hero:root.firstElementChild!==hero)){
      window.qaFailures.push([...root.children].map(n=>n.className));
    }
   };
   // Sample after all mutation checkpoints, immediately before the next visual frame.
   function frame(){qaSample();requestAnimationFrame(frame)}requestAnimationFrame(frame);
  },theme);
  await page.waitForTimeout(400);
  // Reproduce a delayed check-in insertion, then every dashboard refresh path.
  await page.evaluate(()=>{
   const root=document.querySelector('#home');const check=document.createElement('div');
   check.className='card weekly-checkin-card';check.textContent='МОЙ ЕЖЕНЕДЕЛЬНЫЙ ЧЕК-ИН';
   root.prepend(check);
   window.qaCheck=()=>{if(!document.querySelector('#home .weekly-checkin-card'))document.querySelector('#home').prepend(check)};
  });
  for(const action of ['stats','level','render','previous','next','nav','duplicate','progress']){
   await page.evaluate(async action=>{
    if(action==='stats')await window.homeProgressRefresh();
    if(action==='level')window.unvrslPrepareHomeLevel();
    if(action==='render')render();
    if(action==='previous')moveWeek(-1);
    if(action==='next')moveWeek(1);
    if(action==='nav'){nav('plan');nav('home')}
    if(action==='duplicate'){const home=document.querySelector('#home');const dup=home.querySelector('[data-ub-hero]').cloneNode(true);home.append(dup);const legacy=document.createElement('div');legacy.dataset.workoutDraft='1';home.append(legacy)}
    if(action==='progress'){st.current.ex[0].set[0].ok=true;window.dispatchEvent(new Event('unvrsl:workout-set-changed'))}
    qaCheck();
   },action);
   await page.waitForTimeout(120);
  }
  const result=await page.evaluate(()=>({fail:qaFailures,frames:qaFrames,same:st.current.id===qaDraftId,order:[...document.querySelector('#home').children].map(n=>n.className),hero:document.querySelector('[data-ub-hero]').getBoundingClientRect().top,check:document.querySelector('.weekly-checkin-card').getBoundingClientRect().bottom}));
  assert.deepEqual(result.fail,[],JSON.stringify({width,theme,...result}));assert.ok(result.frames>10);assert.ok(result.same);assert.ok(result.hero>=result.check-1);
  if(process.env.UNVRSL_AUDIT_OUTPUT){fs.mkdirSync(process.env.UNVRSL_AUDIT_OUTPUT,{recursive:true});await page.screenshot({path:process.env.UNVRSL_AUDIT_OUTPUT+'/draft-'+width+'-'+theme+'.png'})}
  // Existing resume button must still open the exact current workout.
  await page.locator('[data-ub-resume]').click();await page.waitForSelector('#start.active');assert.equal(await page.evaluate(()=>st.current.id===qaDraftId),true);
  // Cancel via the real lifecycle (assigning st.current=null directly is
  // deliberately restored by the persisted workout store).
  await page.evaluate(()=>{nav('home');qaCheck()});await page.waitForSelector('#home [data-ub-cancel]');
  page.once('dialog',d=>d.accept());await page.locator('#home [data-ub-cancel]').click();
  await page.waitForFunction(()=>!st.current&&!document.querySelector('#home .ub-hero-active,#home [data-workout-draft]'),null,{timeout:10000});
  await page.evaluate(()=>{render();qaCheck()});await page.waitForTimeout(120);
  assert.equal(await page.evaluate(()=>!!st.current),false);assert.equal(await page.locator('#home .ub-hero-active,#home [data-workout-draft]').count(),0);
  console.log('PASS',width,theme,telegram,result.frames,'frames',result.order);await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
