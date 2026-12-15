'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');

(async()=>{
 const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8779/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const telegram of [true,false]){
   const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await page.addInitScript(telegram=>{
    if(telegram)window.Telegram={WebApp:{initData:'synthetic',contentSafeAreaInset:{top:4},ready(){}}};
    window.homeFrames={bad:[],seen:0};
    function inspect(label){
     const root=document.querySelector('#home.active'),calendar=root?.querySelector(':scope > .calendar-card'),splash=document.querySelector('#unvrsl-startup-v258');
     if(!root||!document.documentElement.classList.contains('unvrsl-shell-ready-v316')||(splash&&!splash.classList.contains('out')))return;
     window.homeFrames.seen++;
     if(!calendar?.classList.contains('ul776-combined')||calendar.querySelectorAll('.ul777-hud .uwr-home-button').length!==1||root.querySelector(':scope > .streak')){
      window.homeFrames.bad.push({label,release:window.__unvrslRelease});
     }
    }
    function sample(){inspect('frame');requestAnimationFrame(sample)}
    requestAnimationFrame(sample);window.inspectHomeFrame=inspect;
   },telegram);
   await page.goto(telegram?new URL('?telegram=1',base).href:base);
   await page.waitForFunction(()=>window.__unvrslStartupComplete,null,{timeout:20000});
   await page.waitForFunction(()=>window.homeFrames.seen>0);
   if(telegram)assert.equal(await page.locator('html').getAttribute('data-telegram-mini-app'),'true');
   // Repeat the home rebuild the same way a late cloud refresh, foreground
   // render or a week arrow does. Check after DOM microtasks, before next paint.
   for(const action of ['render','previous week','next week','back to home']){
    await page.evaluate(action=>new Promise(resolve=>requestAnimationFrame(()=>{
     if(action==='previous week')window.moveWeek(-1);
     else if(action==='next week')window.moveWeek(1);
     else if(action==='back to home'){window.nav('plan');window.nav('home')}
     else window.render();
     queueMicrotask(()=>queueMicrotask(()=>{window.inspectHomeFrame(action);resolve()}));
    })),action);
   }
   await page.waitForTimeout(450);
   const frames=await page.evaluate(()=>window.homeFrames);
   assert.ok(frames.seen>=5,JSON.stringify(frames));
   assert.deepEqual(frames.bad,[],JSON.stringify({telegram,...frames}));
   await page.close();
   console.log('PASS '+(telegram?'Telegram mini-app fixture':'mobile web')+': '+frames.seen+' stable frames/checkpoints');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
