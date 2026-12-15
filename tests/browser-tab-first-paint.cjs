'use strict';

const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8787/';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function open(browser,role,slowClients){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await page.addInitScript(role=>{
    const user=role==='guest'?null:{id:'10000000-0000-4000-8000-000000000001',email:role+'@example.invalid',user_metadata:{}};
    const session=user?{user,access_token:'synthetic'}:null;
    window.Telegram={WebApp:{initData:'synthetic',contentSafeAreaInset:{top:4},ready(){}}};
    window.supabase={createClient:()=>({
      auth:{getSession:async()=>({data:{session}}),getUser:async()=>({data:{user}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}},
      functions:{invoke:async()=>({data:null,error:null})},rpc:async()=>({data:[],error:null}),
      channel(){return{on(){return this},subscribe(){return this}}},removeChannel(){},
      from(table){
        let single=false;
        const query=new Proxy({}, {get(_,key){
          if(key==='then')return resolve=>setTimeout(()=>resolve({
            data:table==='profiles'&&user?{id:user.id,role,display_name:'QA'}:single?null:[],error:null
          }),table==='profiles'?70:250);
          return ()=>{if(key==='maybeSingle'||key==='single')single=true;return query};
        }});
        return query;
      }
    })};
    let label='',frames=[];
    const capture=()=>{
      const root=document.querySelector('.page.active');if(root?.id!==label)return;
      const frame={
        legacyWeight:!!root.querySelector(':scope > .dash-weight-card'),
        homeStats:!!root.querySelector(':scope > .home-stats-v254'),
        combined:!!root.querySelector('.ul776-combined .ul777-hud'),
        profile:!!root.querySelector(':scope > .trainer-self-profile-v111'),
        clientProfile:!!root.querySelector(':scope > #clientPlanProfileV255'),
        clientPlanLoading:!!root.querySelector('.client-plan-loading-v255'),
        nutrition:root.querySelectorAll('#np311PlanMount').length,
        meals:root.querySelectorAll('#mealPlannerEntry').length,
        adjacent:root.querySelector('#np311PlanMount')?.nextElementSibling?.id==='mealPlannerEntry',
        filters:[...root.querySelectorAll('#bodyFilters button')].map(b=>b.dataset.filter||b.textContent.trim()),
        clientsLoading:!!root.querySelector('[data-clients-loading]'),
        clientsCanonical:!!root.querySelector('#clientsOnlineTab'),
      };
      if(JSON.stringify(frame)!==JSON.stringify(frames.at(-1)))frames.push(frame);
    };
    function frame(){capture();requestAnimationFrame(frame)}
    requestAnimationFrame(frame);
    window.qaSet=tab=>{label=tab;frames=[]};window.qaRead=()=>frames;
  },role);
  await page.route('**/*',async request=>{
    const url=new URL(request.request().url());if(url.origin!==new URL(base).origin)return request.abort();
    if(/\/(?:trainer-self-plan|cardio-exercise-library)\.js$/.test(url.pathname))await pause(550);
    if(slowClients&&url.pathname.endsWith('/trainer-clients-canonical.js'))await pause(2300);
    return request.continue();
  });
  await page.goto(new URL('?telegram=1',base).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__unvrslStartupComplete,null,{timeout:20000});
  if(role!=='guest')await page.waitForFunction(role=>window.cloud?.profile?.role===role,role,{timeout:5000});
  assert.equal(await page.locator('html').getAttribute('data-telegram-mini-app'),'true');
  return page;
}

async function observe(page,tab,ms=1000){
  await page.evaluate(tab=>{
    window.qaSet(tab);
    const button=document.querySelector('.nav button[data-p='+tab+']');
    if(!button)throw new Error('Missing tab: '+tab);
    button.dispatchEvent(new Event('pointerdown',{bubbles:true}));button.click();
  },tab);
  await page.waitForTimeout(ms);
  const frames=await page.evaluate(()=>window.qaRead());
  assert.ok(frames.length,'No visible '+tab+' frame');
  return frames;
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const trainer=await open(browser,'trainer',true);
    const clients=await observe(trainer,'clients',2750);
    assert.ok(clients.every(x=>x.clientsLoading||x.clientsCanonical),JSON.stringify(clients));
    assert.ok(clients.some(x=>x.clientsLoading),'The delayed module should exercise the loading panel');
    assert.ok(clients.at(-1).clientsCanonical,'Clients should finish mounting');
    await trainer.close();

    const firstPlan=await open(browser,'trainer',false);
    for(let i=0;i<2;i++){
      const plan=await observe(firstPlan,'plan',i?350:950);
      assert.ok(plan.every(x=>x.profile&&x.nutrition===1&&x.meals===1&&x.adjacent),JSON.stringify(plan));
      const home=await observe(firstPlan,'home',350);
      assert.ok(home.every(x=>x.homeStats&&x.combined&&!x.legacyWeight),JSON.stringify(home));
    }
    await firstPlan.close();

    const librarian=await open(browser,'guest',false);
    const cold=await observe(librarian,'exercises',1350);
    assert.ok(cold[0].filters.includes('new'));
    assert.ok(cold.every(x=>JSON.stringify(x.filters)===JSON.stringify(cold[0].filters)),JSON.stringify(cold));
    await librarian.locator('#bodyFilters [data-filter="new"]').click();
    assert.equal(await librarian.locator('#bodyFilters [data-filter="new"]').getAttribute('aria-pressed'),'true');
    assert.ok(await librarian.locator('#exList article').count()>0,'New exercises are still selectable');
    await librarian.close();

    const client=await open(browser,'client',false);
    const plan=await observe(client,'plan',1400);
    assert.ok(plan.at(-1).clientProfile,'Client profile should mount');
    assert.ok(plan.every(x=>x.nutrition===1&&x.meals===1&&x.adjacent),JSON.stringify(plan));
    assert.ok(plan.every(x=>!x.profile),'A client must not see the trainer profile');
    await client.close();
    console.log('PASS first-frame Clients, trainer/client Plan, return to Home, and canonical exercise filters');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
