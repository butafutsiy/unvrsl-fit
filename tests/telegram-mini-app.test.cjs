'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),install=require('../telegram-mini-app');
function fixture(search='',initData=''){
 const scripts=[],calls=[],properties={},root={dataset:{theme:'light'},style:{setProperty:(k,v)=>properties[k]=v}};
 const app={initData,contentSafeAreaInset:{top:8,bottom:3},safeAreaInset:{top:40},isFullscreen:false,onEvent:(...a)=>calls.push(a)};
 for(const name of ['expand','ready','setHeaderColor','setBackgroundColor','setBottomBarColor'])app[name]=(...a)=>calls.push([name,...a]);
 const W={location:{search,hash:''},Telegram:{WebApp:app}},D={documentElement:root,readyState:'complete',createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}};
 return {W,D,root,app,scripts,calls,properties};
}
test('regular browser does not request Telegram SDK',()=>{const f=fixture();assert.equal(install(f.W,f.D),null);assert.equal(f.scripts.length,0);});
test('URL flag is not an authenticated Telegram context',()=>{const f=fixture('?telegram=1');install(f.W,f.D);assert.equal(f.root.dataset.telegramMiniApp,undefined);assert.equal(f.scripts.length,1);assert.equal(f.calls.length,0);});
test('Telegram session expands and uses existing theme without changing identity',()=>{const f=fixture('?telegram=1','example');install(f.W,f.D);assert.equal(f.root.dataset.telegramMiniApp,'true');assert.ok(f.calls.some(x=>x[0]==='ready'));assert.ok(f.calls.some(x=>x[0]==='expand'));assert.equal(f.properties['--unvrsl-tg-top'],'8px');assert.equal(f.scripts.length,0);});
