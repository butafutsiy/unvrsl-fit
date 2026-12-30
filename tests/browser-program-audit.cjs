'use strict';
// Optional real Chromium audit. Requires a local static server and Playwright.
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8770/unvrsl-fit/';
const output=process.env.UNVRSL_AUDIT_OUTPUT||'/workspace/unvrsl-floating-audit';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
 const results=[];
 try{
  for(const width of [320,390])for(const theme of ['dark','light']){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(new URL(base).origin)?r.continue():r.abort());
   await page.goto(base);await page.waitForFunction(()=>window.__unvrslStartupComplete,{timeout:25000});
   await page.evaluate(async()=>{await window.unvrslWarmDeferredModulesV320?.();});
   await page.evaluate(({theme})=>{
    window.cloud={user:{id:'visual-fixture',email:'fixture@example.test'},profile:{role:'trainer'},ready:false,initSettled:true};
    window.trainerIsTrainer=()=>true;window.unvrslTrainerShellSyncV260?.(false);
    setTheme(theme);
    st.programs=[ensureProgramShape({id:'visual-plan',name:'Мой 8-недельный цикл · проверка длинного названия',weeks:Array.from({length:8},(_,i)=>({n:i+1,intensityMin:70,intensityMax:75,rpeMin:7,rpeMax:8,days:[{id:'day-'+i,name:'Грудь',ex:[{id:'bench',n:'Жим штанги лёжа',method:'STANDARD',weightMode:'manual',reps:{mode:'manual',min:8,max:12},sets:[{w:80,r:10},{w:'',r:10},{w:90,r:8}],rest:90}]}]}))})];
    st.primaryProgramId='visual-plan';nav('programs');trainerProgramsPage();
   },{theme});
   await page.waitForTimeout(100);
   const programLayout=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,primary:document.querySelectorAll('.program-unified-card .program-primary-badge').length,cards:document.querySelectorAll('.program-unified-card').length}));
   assert.ok(programLayout.scroll<=programLayout.width+1,JSON.stringify(programLayout));assert.equal(programLayout.primary,1);assert.equal(programLayout.cards,2);
   await page.screenshot({path:`${output}/programs-${theme}-${width}.png`,fullPage:true});
   await page.evaluate(()=>templatesSheet());await page.waitForTimeout(100);
   assert.ok(await page.getByRole('button',{name:'Оставить только популярные',exact:true}).count());
   const overflow=await page.evaluate(()=>{const sheet=document.getElementById('sheet');return{client:sheet.clientWidth,scroll:sheet.scrollWidth}});
   assert.ok(overflow.scroll<=overflow.client+1,JSON.stringify(overflow));
   await page.screenshot({path:`${output}/templates-${theme}-${width}.png`,fullPage:true});
   await page.evaluate(()=>settingsSheet());await page.waitForTimeout(80);
   const settings=await page.locator('#sheet').innerText();assert.ok(!/Версия приложения|Проверить обновление/.test(settings));assert.match(settings,/UNVRSL Cloud/);assert.doesNotMatch(settings,/Синхронизировать|Облачная копия|Синхронизация/);
   await page.screenshot({path:`${output}/settings-${theme}-${width}.png`,fullPage:true});
   await page.evaluate(async()=>{
    closeModal();programBeginDayCoreV382('visual-plan',0,0);await trainingEngine200Tick();
    const e=st.current.ex[0];st.sessions=[{id:'previous',date:'2026-10-01',ended:1,ex:[{...e,set:[{w:100,r:8,rpe:8,ok:true},{w:100,r:8,rpe:8,ok:true}]}]}];
    await trainingLoadModel292.schedule();nav('start');await trainingEngine200Tick();await trainingLoadModel292.whenIdle();
   });await page.waitForTimeout(100);
   await page.locator('.te200-rec-main').first().evaluate(n=>n.scrollIntoView({block:'center'}));
   await page.screenshot({path:`${output}/workout-${theme}-${width}.png`});
   const dock=await page.evaluate(async()=>{
    const checks=[];
    for(const fraction of [0,.25,.5,.75,1]){
     window.scrollTo(0,(document.scrollingElement.scrollHeight-innerHeight)*fraction);await new Promise(requestAnimationFrame);
     const nav=document.querySelector('.nav'),rect=nav.getBoundingClientRect();
     checks.push({fraction,top:rect.top,bottom:rect.bottom,height:innerHeight,scrollTop:window.scrollY,position:getComputedStyle(nav).position});
    }
    return checks;
   });
   for(const point of dock){assert.equal(point.position,'fixed');assert.ok(point.top>0&&point.bottom<=point.height,JSON.stringify(point));assert.ok(Math.abs(point.top-dock[0].top)<=1,JSON.stringify(point));}
   assert.ok(dock.at(-1).scrollTop>0);
   // Check actual hit targets while the recommendation passes the old overlap position.
   // The current engine only renders a comparison when the weights differ.
   const targets=['.te200-rec-main b','.te200-rec-metrics summary','.te200-rec-apply'];
   if(await page.locator('.te406-plan-comparison').count()){
     await page.locator('.te200-rec-metrics summary').first().click();
     targets.push('.te406-plan-comparison');
   }else assert.match(await page.locator('.te200-rec-main b').first().innerText(),/80 кг/);
   for(const selector of targets){
    // The target may be refreshed during asynchronous recommendations; resolve it live each frame.
    // Measure the live DOM in one evaluation, never a detached locator handle.
    const target=await page.evaluate(async sel=>{
     const inspect=()=>{const el=document.querySelector(sel),nav=document.querySelector('.nav .start .ico');if(!el?.isConnected||!nav)return {hit:false,missing:true};
      const r=el.getBoundingClientRect(),dock=nav.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,controlTop:dock.top,hit:!!hit&&(hit===el||el.contains(hit)),active:document.querySelector('.page.active')?.id};};
     const deadline=performance.now()+2500;let previous=null,result;
     do{
      const el=document.querySelector(sel);if(el?.isConnected){const r=el.getBoundingClientRect(),dock=document.querySelector('.nav .start .ico').getBoundingClientRect();if(r.height>0&&(r.top<Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom||0)||r.bottom>dock.top))el.scrollIntoView({block:'center',behavior:'instant'});}
      await new Promise(requestAnimationFrame);result=inspect();
      if(result.hit&&result.height>0&&result.top>=0&&result.bottom<=result.controlTop&&previous?.hit&&Math.abs(previous.top-result.top)<=1)return {...result,stable:true};
      previous=result;
     }while(performance.now()<deadline);return {...result,stable:false};
    },selector);assert.ok(target.stable&&target.hit&&target.height>0&&target.bottom<=target.controlTop,JSON.stringify({selector,...target}));
   }
   await page.locator('.te200-rec').evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(80);
   await page.screenshot({path:`${output}/recommendation-${theme}-${width}.png`});
   const positions=await page.evaluate(()=>{const banner=document.querySelector('.te200-rec').getBoundingClientRect(),set=document.querySelector('.setrow').getBoundingClientRect();return{bannerBottom:banner.bottom,setTop:set.top,banners:document.querySelectorAll('.te200-rec').length,hints:document.querySelectorAll('.te405-next').length,selectors:document.querySelectorAll('.te-rec-target,.te-rec-range').length,buttons:[...document.querySelectorAll('.te200-rec-actions button')].map(b=>b.textContent)}});
   assert.equal(positions.banners,1);assert.equal(positions.hints,0);assert.equal(positions.selectors,0);assert.deepEqual(positions.buttons,['Применить','Отменить']);assert.ok(positions.bannerBottom<=positions.setTop);
   await page.locator('.setrow input').first().focus();
   const navVisible=await page.locator('.nav').isVisible();assert.equal(navVisible,false);
   await page.locator('.setrow input').nth(0).fill('82,5');await page.locator('.setrow input').nth(1).fill('10');await page.locator('.setrow .rpe-input').first().fill('8');await page.locator('.setrow .check').first().click();
   const actual=await page.evaluate(()=>({done:st.current.ex[0].set[0].ok,weight:st.current.ex[0].set[0].actualWeight,assigned:st.current.ex[0].set[0].assignedW}));assert.equal(actual.done,true);assert.equal(actual.weight,82.5);assert.equal(actual.assigned,80);
   await page.evaluate(()=>{document.activeElement?.blur();unvrslScrollTo(0,document.scrollingElement.scrollHeight)});await page.waitForTimeout(100);
   const footer=await page.evaluate(()=>({bottom:document.querySelector('.workout-finish-card').getBoundingClientRect().bottom,timerTop:document.querySelector('#timer').getBoundingClientRect().top,navTop:document.querySelector('.nav').getBoundingClientRect().top}));assert.ok(footer.bottom<footer.timerTop&&footer.timerTop<footer.navTop,JSON.stringify(footer));
   await page.evaluate(()=>stopTimer());await page.waitForTimeout(100);
   const restoration=await page.evaluate(async()=>{
    window.scrollTo(0,500);save({draftOnly:true});const saved=st.current.scrollY;nav('home');window.scrollTo(0,0);resumeWorkoutDraft();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return{saved,restored:window.scrollY};
   });assert.ok(restoration.saved>0);assert.ok(Math.abs(restoration.saved-restoration.restored)<=1,JSON.stringify(restoration));
   // Late client-specific scroll CSS must not restore the old document overlay.
   await page.evaluate(()=>{window.cloud.profile.role='client';window.unvrslTrainerMode=()=>false;window.dispatchEvent(new CustomEvent('unvrsl:cloud-modules-settled'))});await page.waitForTimeout(100);
   const clientDock=await page.evaluate(()=>({appHeight:document.querySelector('body>.app').getBoundingClientRect().height,viewport:innerHeight,nav:document.querySelector('.nav').getBoundingClientRect().bottom,position:getComputedStyle(document.querySelector('.nav')).position,client:document.body.classList.contains('unvrsl-client-workout-scroll-v268')}));assert.equal(clientDock.client,true);assert.equal(clientDock.position,'fixed');assert.ok(clientDock.appHeight>clientDock.viewport&&clientDock.nav<=clientDock.viewport,JSON.stringify(clientDock));
   await page.screenshot({path:`${output}/client-workout-${theme}-${width}.png`});
   results.push({width,theme,programLayout,templateLayout:overflow,recommendation:positions,dock,keyboardNavHidden:true,actual,footer,restoration,clientDock,errors});
   assert.deepEqual(errors,[]);await page.close();
  }
  fs.writeFileSync(output+'/browser-results.json',JSON.stringify(results,null,2));console.log('PASS Chromium: 320/390 px, dark/light, programs/templates/settings/workout, recommendation placement, keyboard, fixed floating navigation, native document scrolling, timer, hit targets, client CSS and draft scroll restoration');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
