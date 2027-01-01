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
   const program=ensureProgramShape({id:'qa-arcade-plan',name:'Без SLDR и UNVRSL',weeks:Array.from({length:8},(_,i)=>i+1).map(n=>({n,days:[{id:'arcade-day-'+n+'-a',name:'A1 · Квадрицепс + приводящие + икры',ex:[exercise('fixed-'+n,'Жим штанги лёжа','manual',95),exercise('auto-'+n,'Румынская тяга со штангой','auto',0)]},{id:'arcade-day-'+n+'-b',name:'B · Грудь + плечи + бицепс',ex:[exercise('legs-'+n,'Присед со штангой','manual',80)]}]}))});
   st.programs=[program];st.primaryProgramId=program.id;st.startProgramId=program.id;st.sessions=[{id:'classic-old-w8',programId:program.id,programDayId:'arcade-day-8-a',w:8,date:iso(),started:1,ended:2,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,ok:true}]}]}];st.current=null;st.startProgramWeeks={[program.id]:8};st.primaryProgramWeeks={[program.id]:8};st.calendarPlans={};localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id),JSON.stringify({mode:'classic',programs:{[program.id]:{selectedIndex:7,anchorDate:'2026-01-01',anchorIndex:7}}}));
   const now=Date.now()-10000;
   st.sessions=[...st.sessions,{id:'old-w1',programId:program.id,programDayId:'arcade-day-1-a',w:1,date:iso(),started:now-6000,ended:now-5000,userId:window.cloud.user.id,ex:[{n:'Жим штанги лёжа',method:'STANDARD',loadType:'external_total',set:[{w:95,r:8,rpe:8,ok:true}]}]}, {id:'test-final',programId:program.id,programDayId:'arcade-day-8-b',w:8,date:iso(),started:now-1000,ended:now,userId:window.cloud.user.id,testWeek:true,ex:[{n:'Румынская тяга со штангой',method:'STANDARD',loadType:'external_total',set:[{w:120,r:1,rpe:10,actualReps:1,actualRpe:10,role:'test_attempt',ok:true}]}]}];
   nav('start');window.UNVRSLArcade.install();startPage();
  });




  await page.locator('[data-arcade-action="arcade"]').click();
  await page.locator('.arcade-week-hub').first().waitFor();
  assert.equal(await page.locator('.arcade-week-hub > .arcade-card').count(),3);
  assert.equal(await page.locator('.arcade-hero-action [data-arcade-action="next"]').count(),1);
  assert.match(await page.locator('.arcade-next-workout').innerText(),/A1 · Квадрицепс/);
  assert.match(await page.locator('.arcade-hero').innerText(),/Неделя 1 из 8.*0 из 2/s);
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>{document.documentElement.dataset.theme=t;window.scrollTo(0,0)},theme);
    await page.waitForTimeout(100);
    const layout=await page.evaluate(()=>{
      const q=s=>document.querySelector(s),box=e=>e.getBoundingClientRect(),hero=box(q('.arcade-hero')),cta=box(q('.arcade-hero-action button')),hub=box(q('.arcade-week-hub')),route=box(q('.arcade-week-dashboard>.arcade-week-header')),nav=q('.nav');
      const buttons=[...q('.arcade-week-hub').querySelectorAll('button')],tiles=buttons.map(b=>box(b.firstElementChild));
      return{heroH:hero.height,ctaH:cta.height,ctaIn:cta.top>=hero.top&&cta.bottom<=hero.bottom,hubH:hub.height,hubTop:hub.top,routeTop:route.top,routeBottom:route.bottom,navTop:nav?box(nav).top:innerHeight,aligned:tiles.every(t=>Math.abs(t.left-tiles[0].left)<1&&Math.abs(t.width-tiles[0].width)<1&&Math.abs(t.height-tiles[0].height)<1),overflow:q('.arcade-week-dashboard').scrollWidth>q('.arcade-week-dashboard').clientWidth+1}
    });
    console.log(theme,width,JSON.stringify(layout));if(layout.overflow){console.log(await page.locator('.arcade-week-dashboard').evaluate(e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('*')].map(n=>({tag:n.tagName,cls:typeof n.className==='string'?n.className:n.className.baseVal,position:n.getBoundingClientRect().right-r.right,sw:n.scrollWidth,cw:n.clientWidth})).filter(x=>x.position>1||x.sw>x.cw+2).slice(0,30)}));if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-overflow.png'})}assert.ok(layout.aligned&&!layout.overflow&&layout.ctaIn);assert.ok(layout.ctaH>=44&&layout.heroH<=225&&layout.hubH<=175);assert.ok(layout.routeBottom<layout.navTop&&layout.routeBottom<layout.hubTop,JSON.stringify(layout));
    if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-'+theme+'-'+width+'.png'});
  }
  await page.locator('.arcade-hero-action [data-arcade-action="next"]').click();
  await page.waitForFunction(()=>document.querySelector('#sheet.show')||document.querySelector('#modal.show'),null,{timeout:15000});
  assert.equal(await page.evaluate(()=>!!st.current),false);
  await page.evaluate(()=>{window.closeModal?.();window.closeSheet?.()});
  await page.locator('.arcade-week-hub [data-arcade-action="summary"]').click();
  assert.match(await page.locator('.arcade-boss-copy').innerText(),/2\/2 HP/);
  await page.locator('.arcade-summary-header [data-arcade-action="back"]').click();
  await page.locator('.arcade-week-hub [data-arcade-action="hero"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqReady==='true',null,{timeout:20000});
  assert.equal(await page.evaluate(()=>UNVRSLGymLife.walkSpeed),32);
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='squat',null,{timeout:10000});
  assert.equal(await page.locator('[data-hq-life]').getAttribute('data-hq-duration'),'24');
  // The world editor replaced the old pet energy meter. Check the actual exercise/rest cycle.
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqPhase==='rest',null,{timeout:65000});
  assert.equal(await page.locator('[data-hq-life]').getAttribute('data-hq-action'),'idle');

  await page.getByRole('button',{name:'Все залы'}).click();
  assert.equal(await page.locator('[data-map-room]').count(),12);
  await page.locator('#start [data-arcade-action="hero"]').click();
  await page.locator('.arcade-inventory-head [data-arcade-action="back"]').click();
  await page.locator('.arcade-week-hub [data-arcade-action="challenges"]').click();
  assert.match(await page.locator('[data-preset-card="fortime"]').innerText(),/Три круга/);
  await page.locator('#start [data-arcade-action="back"]').click();
  await page.locator('[data-arcade-action="map"]').click();
  assert.equal(await page.locator('.arcade-map-row').count(),8);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    const key='unvrsl-arcade-ledger-v2:'+encodeURIComponent(window.cloud.user.id);
    localStorage.setItem(key,JSON.stringify({version:2,tracks:{saved:{records:[1,2,3].map(n=>({sessionId:'saved-'+n}))}}}));
  });
  await page.locator('#start [data-arcade-action="back"]').click();
  await page.locator('.arcade-week-hub [data-arcade-action="hero"]').click();
  const bench=page.locator('[data-hq-station="bench"]');
  await bench.dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelector('[data-hq-life]')?.dataset.hqAction==='dip');
  assert.ok(await page.locator('[data-hq-life]').evaluate(scene=>{
    const bench=scene.querySelector('[data-hq-equipment="bench"]');
    const hero=scene.querySelector('[data-hq-rig]');
    return !!(bench.compareDocumentPosition(hero)&Node.DOCUMENT_POSITION_FOLLOWING);
  }));
  // Children that declare visibility:visible must stay suppressed when
  // switching between the frontal face and the two profile expressions.
  const faceScenarios=await page.evaluate(async()=>{
    const G=UNVRSLGymLife,wardrobe=UNVRSLWardrobe,look=wardrobe.defaultLook();
    const svg=document.querySelector('[data-hq-life] svg').cloneNode(false);
    document.body.append(svg);
    const results=[];
    try{
      for(const who of wardrobe.HEROES){
        const url=await wardrobe.image(who,'normal',look);
        const source=new DOMParser().parseFromString(decodeURIComponent(url.split(',')[1]),'image/svg+xml');
        const rig=G.createRig(svg,source,who,look);
        const layers=['[data-hq-front]','[data-hq-profile-face="downward"]','[data-hq-profile-face="forward"]'];
        const probes=layers.map(selector=>{
          const probe=document.createElementNS('http://www.w3.org/2000/svg','circle');
          probe.setAttribute('r','5');
          probe.setAttribute('visibility','visible');
          rig.outer.querySelector(selector).append(probe);
          return probe;
        });
        for(const action of ['squat','pushup','dip','walk']){
          rig.draw(180,150,G.pose(action,.5,who));
          results.push([who,action,probes.map(probe=>probe.getBoundingClientRect().width>0)]);
        }
        rig.outer.remove();
        rig.pet.remove();
      }
    }finally{svg.remove()}
    return results;
  });
  assert.equal(faceScenarios.length,16);
  for(const [hero,action,shown] of faceScenarios){
    assert.deepEqual(shown,[action==='squat'||action==='walk',action==='pushup',action==='dip'],hero+' '+action);
  }
  const liveScene=await page.locator('[data-hq-life]').elementHandle();
  const picker=page.locator('[data-arcade-pose-picker]');
  const preview=picker.locator('[data-pose-preview]');
  const readyPose=picker.locator('[data-pose="ready"]');
  const normalPose=picker.locator('[data-pose="normal"]');
  await page.setViewportSize({width:320,height:844});
  await normalPose.click();
  assert.equal(await preview.getByRole('status').innerText(),'Стартовая');
  await readyPose.click();
  assert.equal(await preview.getByRole('status').innerText(),'Готов к делу');
  assert.equal(await preview.locator('[data-arcade-pose="ready"]').count(),1);
  assert.equal(await readyPose.getAttribute('aria-pressed'),'true');
  assert.equal(await normalPose.getAttribute('aria-pressed'),'false');
  assert.equal(await picker.locator('[data-pose="trophy"]').isDisabled(),true);
  assert.ok(await liveScene.evaluate(scene=>scene.isConnected));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(window.cloud.user.id))).heroPoses.kettlebell),'ready');
  await page.locator('.arcade-inventory-head [data-arcade-action="back"]').click();
  await page.locator('.arcade-week-hub [data-arcade-action="hero"]').click();
  assert.equal(await preview.getByRole('status').innerText(),'Готов к делу');
  if(process.env.RPG_SCREENSHOT){
    await preview.scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.RPG_SCREENSHOT+'-pose.png'});
  }
  console.log('PASS compact dashboard, route before 3 aligned hub rows, 320/390 light/dark, next and all navigation, natural walking, three-round badge, bench depth and persistent pose preview');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
