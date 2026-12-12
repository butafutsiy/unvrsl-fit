'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function sandbox(document,extra={}){
  const ctx={document,console,setTimeout,clearTimeout,st:{sessions:[]},...extra};
  ctx.window=ctx;
  vm.createContext(ctx);
  return ctx;
}
test('production defers the meal data, retries failed loads and shares concurrent opens',()=>{
  const shell=read('dist/index.html');
  assert.doesNotMatch(shell,/src="(?:meal-recipes-data|nutrition-foods-data|meal-catalog)\.js/);
  const href=shell.match(/rel="unvrsl-catalog" href="([^"]+)"/)[1];
  assert.equal(shell.match(/href="(app\.js[^"]+)"/)[1],shell.match(/src="(app\.js[^"]+)"/)[1]);
  const scripts=[],box={isConnected:true},modal={classList:{contains:()=>true}};
  const doc={readyState:'loading',addEventListener(){},createElement:()=>({remove(){}}),
    head:{appendChild:s=>scripts.push(s)},querySelector:()=>({href}),
    getElementById:id=>id==='modal'?modal:box};
  const ctx=sandbox(doc,{modal(){}});
  for(const name of ['meal-engine','recipe-builder','meal-planner-ui'])vm.runInContext(read('dist/'+name+'.js'),ctx);
  const engine=ctx.UNVRSLMealEngine;
  assert.ok(!engine.catalog);
  const first=ctx.openMealPlanner();
  scripts[0].onerror();
  return first.then(async()=>{
    assert.match(box.innerHTML,/Повторить/);
    const calls=[ctx.openMealPlanner(),ctx.openMealPlanner()];
    assert.equal(scripts.length,2);
    box.isConnected=false;
    vm.runInContext(read('dist/'+scripts[1].src),ctx);
    scripts[1].onload();
    await Promise.all(calls);
    const expected=require('../meal-catalog.js');
    assert.equal(engine.catalog.recipes.length,expected.recipes.length);
    assert.equal(Object.keys(engine.catalog.foods).length,Object.keys(expected.foods).length);
  });
});
test('stats read past 1000 workouts and reject stale measurements after account switch',async()=>{
  let active=true,release,auth;
  const root={classList:{contains:()=>active,add(){},remove(){}},dataset:{},replaceChildren(){this.innerHTML=''},querySelector:()=>null};
  const rows=Array.from({length:1001},(_,i)=>({external_id:String(i),workout_date:'2026-01-02',payload:{ended:1,ex:[{set:[{ok:true}]}]}}));
  const client={from:()=>({select(){return this},eq(){return this},order(){return this},
    range:(i,j)=>Promise.resolve({data:rows.slice(i,j+1)}),limit:()=>new Promise(r=>{release=r})})};
  const ctx=sandbox({head:{appendChild(){}},createElement:()=>({}),getElementById:()=>root},
    {cloud:{user:{id:'A'},client},addEventListener:(name,fn)=>{if(name==='unvrsl:auth-changed')auth=fn}});
  vm.runInContext(read('stats-dashboard.js'),ctx);
  const pending=ctx.statsProgressRefresh();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ctx.unvrslStatsSessions254().length,1001);
  active=false;
  ctx.cloud.user.id='B';auth();
  release({data:[{checkin_date:'2026-01-01',measurements:{waist:123}}]});
  await pending;
  assert.equal(root.innerHTML,'');
  assert.equal(ctx.unvrslStatsSessions254().length,0);
  ctx.statsDashboardRender();
  assert.doesNotMatch(root.innerHTML,/Талия/);
});
test('tab navigation ignores unknown destinations, respects reduced motion and permits explicit refresh',()=>{
  let renders=0,animations=0;
  function page(id,active){
    const flags=new Set(['page',...(active?['active']:[])]);
    return {id,dataset:{p:id},animate(){animations++},addEventListener(_,fn){this.click=fn},
      classList:{contains:k=>flags.has(k),toggle:(k,on)=>on?flags.add(k):flags.delete(k)}};
  }
  const pages=[page('home',true),page('stats',false)],buttons=pages.map(x=>page(x.id,x.id==='home'));
  const ctx=sandbox({getElementById:id=>pages.find(x=>x.id===id)},{
    $$:selector=>selector==='.page'?pages:buttons,render:()=>renders++,matchMedia:()=>({matches:false})
  });
  const app=read('app.js');
  vm.runInContext(app.slice(app.indexOf('function nav(p)'),app.indexOf("$('#gear').addEventListener")),ctx);
  buttons[1].click({isTrusted:true});
  buttons[1].click({isTrusted:true});
  ctx.nav('unknown');
  assert.equal(renders,1);assert.equal(animations,1);assert.ok(pages[1].classList.contains('active'));
  ctx.nav('stats');
  ctx.matchMedia=()=>({matches:true});ctx.nav('home');
  assert.equal(renders,3);assert.equal(animations,1);
});
