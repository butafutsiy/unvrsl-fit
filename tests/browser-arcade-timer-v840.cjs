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





  const snapshot=await page.evaluate(()=>{
    const uid=cloud.user.id,base=UNVRSLWardrobe.defaultLook();
    const records=Array.from({length:60},(_,i)=>({sessionId:'prior'+i,weekNumber:i+1,dayId:'prior'+i,work:1}));
    localStorage.setItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid),JSON.stringify({version:2,tracks:{prior:{records:[],archive:[{records}]}},receipt:null}));
    const look={...base,skin:'s3',head:'fedora',eyes:'sport',neck:'scarf',wrist:'watch',back:'pack',badge:'medal'};
    // Existing users selecting the former shoe keep exact stored ID and equipment.
    localStorage.setItem('unvrsl-arcade-ui-v1:'+encodeURIComponent(uid),JSON.stringify({mode:'classic',programs:{},hero:'sneaker',heroPoses:{sneaker:'laces'},looks:{sneaker:look}}));
    return {look,ledger:localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(uid))};
  });
  await page.locator('[data-arcade-action="arcade"]').click();
  assert.match(await page.locator('.arcade-hq-preview').innerText(),/Секундомер/);
  assert.equal(await page.locator('.arcade-hq-preview [data-arcade-who="sneaker"]').count(),1);
  await page.locator('[data-arcade-action="hero"]').click();
  assert.match(await page.locator('.arcade-hq-title').innerText(),/Секундомер/);
  assert.equal(await page.locator('.arcade-hq-hero').getAttribute('data-arcade-pose'),'laces');
  assert.deepEqual(JSON.parse(await page.locator('.arcade-hq-hero').getAttribute('data-arcade-look')),snapshot.look);
  await page.waitForFunction(()=>document.querySelector('.arcade-hq-hero img')?.naturalWidth>0,null,{timeout:15000});
  assert.match(decodeURIComponent(await page.locator('.arcade-hq-hero img').getAttribute('src')),/data-timer-base/);
  await page.locator('[data-pose="normal"]').click();
  await page.locator('[data-wardrobe-tab="skins"]').click();
  assert.equal(await page.locator('.arcade-skin-grid [data-item-slot="skin"]').count(),15);
  await page.locator('[data-item="s0"]').click();
  await page.waitForFunction(()=>document.querySelector('.arcade-hq-hero img')?.naturalWidth>0,null,{timeout:15000});
  for(const width of [320,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:844});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert.equal(await page.locator('#start').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
    if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-hq-'+width+'-'+theme+'.png'});
  }
  const audit=await page.evaluate(async()=>{
    const W=UNVRSLWardrobe,pack=await(await fetch('assets/arcade/vector.json?v=840')).json(),results=[],clipped=[];
    for(const pose of Object.keys(pack.sneaker))for(const skin of W.skins('sneaker')){
      const url=await W.image('sneaker',pose,{...W.defaultLook(),skin:skin.id});
      if(!url)throw Error('Missing '+pose+' '+skin.id);
      if(!decodeURIComponent(url).includes('data-timer-base'))throw Error('Wrong art '+pose+' '+skin.id);
      const img=new Image();img.src=url;await img.decode();
      const c=document.createElement('canvas');c.width=c.height=250;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,250,250);
      const data=ctx.getImageData(0,0,250,250).data;let edge=0;
      for(let i=0;i<250;i++)for(const [x,y] of [[i,0],[i,249],[0,i],[249,i]])if(data[(y*250+x)*4+3]>16)edge++;
      if(edge>0)clipped.push([pose,skin.id,edge]);results.push(url);
    }
    return {total:results.length,unique:new Set(results).size,clipped};
  });
  assert.equal(audit.total,210);assert.equal(audit.unique,210);assert.deepEqual(audit.clipped,[]);
  await page.evaluate(()=>document.documentElement.dataset.theme='light');
  await page.locator('.arcade-skin-grid').scrollIntoViewIfNeeded();
  if(process.env.RPG_SCREENSHOT)await page.locator('.arcade-skin-grid').screenshot({path:process.env.RPG_SCREENSHOT+'-skins.png'});
  await page.locator('[data-arcade-action="back"]').click();
  await page.locator('.arcade-week-boss button').click();
  assert.match(await page.locator('.arcade-duel').innerText(),/Секундомер/);
  await page.waitForFunction(()=>document.querySelector('.arcade-duel-hero img')?.naturalWidth>0,null,{timeout:15000});
  assert.match(decodeURIComponent(await page.locator('.arcade-duel-hero img').getAttribute('src')),/data-timer-base/);
  const ledger=await page.evaluate(()=>localStorage.getItem('unvrsl-arcade-ledger-v2:'+encodeURIComponent(cloud.user.id)));
  assert.equal(ledger,snapshot.ledger);
  console.log('PASS 210 unique timer poses/outfits without clipped edges, original ID and saved equipment preserved, unified HQ and boss duel');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
