'use strict';
// Exercises the same group-card renderer and recommendation panel as Start.
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8791/';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'synthetic',ready(){}}}});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.goto(new URL('?telegram=1',base).href);
  await page.waitForFunction(()=>window.__unvrslStartupComplete&&window.__unvrslRepRangeGhostV288,null,{timeout:25000});
  await page.evaluate(async()=>{await window.unvrslWarmDeferredModulesV320?.();});
  const result=await page.evaluate(()=>{
    const build=(w,c,e,extra)=>({w,c,...extra,ex:[e]});
    const make=(lo,hi)=>({n:'Молотковые сгибания',method:'STANDARD',loadType:'per_dumbbell',rest:60,set:[
      {n:1,w:18,r:8,rpe:8,rir:2,ok:true,actualReps:8},
      {n:2,w:18,r:8,rpe:8,rir:2,ok:true,actualReps:8},
      {n:3,w:16,r:'',targetRepMin:lo,targetRepMax:hi,targetRepLabel:lo+'–'+hi,targetRpeMin:7,targetRpeMax:8,ok:false},
      {n:4,w:16,r:11,targetRepMin:lo,targetRepMax:hi,targetRepLabel:lo+'–'+hi,targetRpeMin:7,targetRpeMax:8,manualFields:{r:true},ok:false},
    ]});
    function readRows(cur,e){
      const t=document.createElement('template');t.innerHTML=exerciseGroupCard(cur,{base:e.n,entries:[e],indices:[0]});
      return [...t.content.querySelectorAll('.setrow input[data-rep-side]')].map(x=>[x.getAttribute('placeholder'),x.value]);
    }
    const w3=make(15,20),saved=JSON.stringify(w3.set);
    // The title intentionally matching the old "D" exposes the original bug.
    const panels=['programId','planId','programName'].map(id=>readRows(build(3,'D',w3,{[id]:'fixture'}),w3));
    const legacy={...make(8,10),set:[{n:1,w:18,r:10,ok:false}]};
    const legacyRow=readRows(build(3,'D',legacy,{}),legacy)[0];
    const raw=make(8,10);
    const rawCanonical=readRows(build(3,'D',raw,{}),raw);
    const manual=make(10,12),manualRows=readRows(build(3,'D',manual,{programId:'custom',programName:'Руки'}),manual);
    // Compare canonical set input with the actual domain for the eight-week
    // generated cycle and a mix of ordinary/per-leg exercises.
    const cycle=buildBuiltinEngineCycle(iso(),null,true,8),issues=[];let checked=0;
    for(const [wi,week] of cycle.weeks.entries())for(const day of week.days)for(const e of day.ex){
      if(e.kind==='cardio'||e.method!=='STANDARD')continue;
      const ex={...e,set:e.sets.map((s,si)=>({...s,n:si+1,ok:false,r:''}))};
      const targets=readRows(build(wi+1,day.name.split(' · ')[0],ex,{programId:cycle.id}),ex);
      for(const [i,set] of ex.set.entries()){
        if(!set.targetRepMin||!set.targetRepMax)continue;
        const expected=WorkoutDomain.repRangeText(ex,WorkoutDomain.repRange(ex,set));
        checked++;
        if(targets[i]?.[0]!==expected)issues.push([wi+1,e.n,i,expected,targets[i]?.[0]]);
      }
    }
    return {panels,saved:saved===JSON.stringify(w3.set),legacyRow,rawCanonical,manualRows,checked,issues};
  });
  const expected=[['15–20',''],['15–20','11']];
  for(const rows of result.panels)assert.deepEqual(rows.slice(2),expected);
  assert.ok(result.saved,'Set data must not change when rendering');
  assert.deepEqual(result.legacyRow,['8–10','']);
  assert.deepEqual(result.rawCanonical.slice(2),[['8–10',''],['8–10','11']]);
  assert.deepEqual(result.manualRows.slice(2),[['10–12',''],['10–12','11']]);
  assert.ok(result.checked>100);assert.deepEqual(result.issues,[]);
  await page.evaluate(async()=>{
    window.cloud={user:{id:'qa'},profile:{role:'trainer'},ready:false,initSettled:true};
    const profile=WorkoutDomain.weekProfiles[3],e={n:'Молотковые сгибания',method:'STANDARD',loadType:'per_dumbbell',implementCount:2,
      rest:60,programWeightMode:'prescribed',set:[1,2,3,4].map(n=>({n,w:n<3?18:16,r:n<3?8:'',rpe:n<3?8:'',rir:n<3?2:'',ok:n<3,
        targetRepMin:15,targetRepMax:20,targetRepLabel:'15–20',targetRpeMin:7,targetRpeMax:8,weightMode:'prescribed'}))};
    const source={id:'arm-exercise',n:e.n,kind:'isolation',method:'STANDARD',loadType:'per_dumbbell',weightMode:'manual',
      reps:{mode:'manual',min:15,max:20},sets:e.set.map(x=>({w:x.w,r:15,targetRepMin:15,targetRepMax:20}))};
    st.programs=[ensureProgramShape({id:'synthetic',name:'Руки',weeks:[0,1,2].map(n=>({n:n+1,days:[{id:'arms-'+n,name:'D',ex:[source]}]}))})];
    e.programExerciseId='arm-exercise';
    const cur=st.current={id:'w3-active-fixture',date:iso(),started:Date.now(),w:3,c:'D',name:'Руки',programId:'synthetic',programDayId:'arms-2',weeklyLoadProfile:profile,trainingReadinessDone:true,ex:[e]};
    st.sessions=[{id:'arm-past-fixture',date:'2026-10-10',ended:1,ex:[{...e,set:[{w:20,r:12,rpe:8,ok:true},{w:24,r:10,rpe:8,ok:true}]}]}];
    nav('start');await trainingEngine200Tick();await trainingLoadModel292.schedule();await trainingEngine200Tick();
    window.qaOriginal=[st.current===cur,e.set.slice(0,2).map(s=>[s.w,s.r,s.rpe,s.rir,s.ok])];
  });
  const card=page.locator('#start .exercise').first();
  const input=card.locator('.setrow input[data-rep-side]').nth(2);
  assert.equal(await input.getAttribute('placeholder'),'15–20');
  assert.match(await card.locator('.te200-rec-main > b').innerText({timeout:5000}),/15–20 повт./);
  assert.deepEqual(await page.evaluate(()=>window.qaOriginal),[true,[[18,8,8,2,true],[18,8,8,2,true]]]);
  console.log('PASS W3 live recommendation, unchanged completed/manual sets, generated/assigned/manual targets and '+result.checked+' cycle set rows');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
