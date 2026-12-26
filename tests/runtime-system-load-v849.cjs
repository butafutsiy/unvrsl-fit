'use strict';
const assert=require('node:assert/strict');
const {make,wait,errors}=require('./runtime-v392.cjs');
(async()=>{
 const dom=make();await wait(2700);const w=dom.window;
 try{
  const result=await w.eval(`(async()=>{
    const name='Отжимания на брусьях с дополнительным весом';
    const target=()=>({w:50,weightMode:'auto',weightSource:'auto',autoInitialApplied:true,autoInitialWeight:50,weightPolicyRevision:528,targetRepMin:10,targetRepMax:12,targetRepLabel:'10–12',targetRpeMin:7,targetRpeMax:8,ok:false});
    const e={n:name,method:'STANDARD',loadType:'bodyweight_added',programWeightMode:'adaptive',rest:150,set:[1,2,3,4].map(target)};
    st.bw=[{d:'2026-12-16',w:95}];
    st.sessions=[{id:'prev',date:'2026-12-17',ended:1,ex:[{...e,set:[{w:20,r:12,rpe:8,ok:true},{w:40,r:6,rpe:8,ok:true},{w:60,r:2,rpe:8,ok:true}]}]}];
    const cur=st.current=session(UNVRSL_ROUTINES.find(r=>r.w===1&&r.c==='B'));
    Object.assign(cur,{id:'now',date:'2026-12-26',started:Date.parse('2026-12-26T09:00:00Z'),dayRole:'Light',programWeekIntensityMin:70,programWeekIntensityMax:75,trainingReadinessDone:true,trainingEngineRevision:297,ex:[e]});
    nav('start');await trainingLoadModel292.schedule();startPage();await trainingEngine200Tick();
    if(!document.querySelector('#start .exercise'))document.getElementById('start').innerHTML=exerciseGroupCard(cur,{base:e.n,entries:[e],indices:[0]});
    delete document.getElementById('start').dataset.te200Sig;await trainingEngine200Tick();
    const card=document.querySelector('#start .te200-rec');
    return {version:window.__unvrslRelease,weight:st.current.ex[0].set[0].w,recommendation:st.current.ex[0].set[0].recommendedW,text:card?.textContent,domText:card?null:document.getElementById('start').textContent.slice(0,200)};
  })()`);
  console.log(JSON.stringify(result));
  assert.ok(Number(result.version.slice(1))>=849);assert.equal(result.weight,25);assert.equal(result.recommendation,25);
  assert.match(result.text,/свой вес \+ 25 кг/);assert.match(result.text,/1ПМ полной нагрузки/);
  assert.deepEqual(errors,[]);
 }finally{dom.window.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
