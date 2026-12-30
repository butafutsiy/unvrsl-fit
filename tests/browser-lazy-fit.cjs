'use strict';
// Run against scripts/build-static.cjs output, with pinned upstream data mounted locally.
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8762/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin===new URL(base).origin)return r.continue();
    const prefix='/cihataykas/talktofit-3d-exercises/61230a8e997d0199d31db7978fc77ba22f13c1dd/data/';
    if(process.env.TTF_DATA&&u.hostname==='raw.githubusercontent.com'&&u.pathname.startsWith(prefix)){
      return r.fulfill({path:path.join(process.env.TTF_DATA,u.pathname.slice(prefix.length)),headers:{'Access-Control-Allow-Origin':'*'}});
    }
    return r.abort();
  });
  await page.goto(base,{timeout:60000});
  await page.waitForFunction(()=>window.__unvrslStartupComplete);
  await page.evaluate(()=>window.unvrslWarmDeferredModulesV320());
  assert.equal(requests.filter(x=>/player\.mjs|arcade-world|arcade-gym-life|anatome-exercises|meal-reference|exercise-3d-mistakes/.test(x)).length,0);
  await page.evaluate(()=>{
    nav('exercises');
    const e=UNVRSL_EXERCISES.find(e=>UNVRSL_3D_MODELS.clips[e.id]?.[0]==='barbell-squat');
    renderExerciseDetail(e);
  });
  await page.locator('.exercise-3d').waitFor();
  if(process.env.TTF_DATA){
    await page.locator('.exercise-3d-controls').waitFor();
    await page.locator('[data-playback]').click();
    await page.locator('.exercise-3d [data-camera]').selectOption('front');
    await page.evaluate(()=>document.querySelector('.exercise-3d canvas').dispatchEvent(new Event('webglcontextlost')));
    assert.ok(await page.locator('.exercise-3d-status').isVisible());
  }else await page.locator('.exercise-3d-status').getByText(/недоступна/).waitFor();
  await page.evaluate(async()=>{
    closeModal();
    st.current=session(UNVRSL_ROUTINES.find(r=>r.w===1&&r.c==='B'));
    st.current.trainingReadinessDone=true;
    const e=st.current.ex[5];
    Object.assign(e.set[0],{w:13.5,r:12,rpe:8,rir:2,ok:true,actualReps:12,actualWeight:13.5});
    save();nav('start');
    await Promise.all([completeWorkout(),completeWorkout()]);
  });
  await page.waitForFunction(()=>!st.current&&st.sessions.length===1);
  await page.reload();
  await page.waitForFunction(()=>window.__unvrslStartupComplete);
  assert.deepEqual(await page.evaluate(()=>[!!st.current,st.sessions.length]),[false,1]);
  assert.deepEqual(errors,[]);
  console.log('PASS lazy shell, exercise viewer, single completion on double action and reload');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
