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
  await page.goto(new URL('?telegram=1',base).href,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.__unvrslStartupComplete&&window.UNVRSLArcade&&window.cloud?.profile?.role==='trainer',null,{timeout:60000});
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
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqReady==='true',null,{timeout:20000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1550,height:1000});
  let total=0;
  for(const who of ['kettlebell','plate','shaker','sneaker']){
   const result=await page.evaluate(async who=>{
    const G=UNVRSLGymLife,ns='http://www.w3.org/2000/svg',look=UNVRSLWardrobe.defaultLook();
    const url=await UNVRSLWardrobe.image(who,'normal',look),src=new DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',')+1)),'image/svg+xml');
    const old=document.querySelector('#qa-action-sheet');old?.remove();
    const sheet=document.createElement('div');sheet.id='qa-action-sheet';sheet.style.cssText='position:absolute;top:0;left:0;z-index:99999;background:#fff;display:grid;grid-template-columns:repeat(6,230px);gap:8px;padding:8px;width:max-content;color:#222';document.body.append(sheet);
    const unique=new Map();for(const station of G.available(8))for(const action of station.actions)if(!unique.has(action))unique.set(action,station);
    const errors=[];let count=0;
    for(const [action,station] of unique){
      const cell=document.createElement('div');cell.style.cssText='background:#ececed;border-radius:8px;padding:4px;text-align:center';sheet.append(cell);
      const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 310 184');svg.setAttribute('width','222');svg.setAttribute('height','132');cell.append(svg);
      const floor=document.createElementNS(ns,'path');floor.setAttribute('d','M12 135L156 97L298 135L156 175Z');floor.setAttribute('fill','#b8b8ba');svg.append(floor);
      const label=document.createElement('div');label.style.cssText='font:12px sans-serif';label.textContent=action;cell.append(label);
      const rig=G.createRig(svg,src,who,look);if(!rig){errors.push({action,error:'no rig'});continue}
      const box=svg.getBoundingClientRect();
      for(let i=0;i<9;i++){
       rig.draw(station.x,station.y,G.pose(action,i/8,who));
       const items=[...rig.model.querySelectorAll('path,rect,ellipse,circle,text')].filter(e=>getComputedStyle(e).visibility==='visible');
       for(const item of items){const r=item.getBoundingClientRect();if(r.left<box.left-2||r.top<box.top-2||r.right>box.right+2||r.bottom>box.bottom+2){errors.push({action,i,tag:item.localName,bounds:[Math.round(r.left-box.left),Math.round(r.top-box.top),Math.round(r.right-box.left),Math.round(r.bottom-box.top)]});break}}
       count++;
      }
      rig.draw(station.x,station.y,G.pose(action,.37,who));
    }
    return {actions:unique.size,count,errors}
   },who);
   console.log(who,JSON.stringify(result));assert.equal(result.actions,43);assert.deepEqual(result.errors,[]);total+=result.count;
   if(process.env.RPG_SCREENSHOT)await page.locator('#qa-action-sheet').screenshot({path:process.env.RPG_SCREENSHOT+'-'+who+'.png'});
  }
  assert.equal(total,4*43*9);
  console.log('PASS 1548 actual SVG rig samples, 43 distinct actions on all 4 characters, no scene clipping');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
