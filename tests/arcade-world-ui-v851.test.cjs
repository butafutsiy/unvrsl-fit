'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const domain=require('../arcade-domain'),wardrobe=require('../arcade-wardrobe'),world=require('../arcade-world'),presets=require('../arcade-presets'),gym=require('../arcade-gym-life');
test('real Arcade UI renders city and curated rooms, unlocks story decor automatically and preserves existing saved data',()=>{
 const storage=new Map(),events={},root={innerHTML:'',classList:{contains:()=>true},querySelector:()=>null,contains:()=>true,insertAdjacentHTML(){}};
 storage.set('unvrsl-arcade-ui-v1:qa',JSON.stringify({mode:'arcade',hero:'sneaker',programs:{},worldDecor:{garage:{wall:'poster'}}}));
 const ledger=JSON.stringify({version:2,tracks:{p:{records:Array.from({length:42},(_,i)=>({sessionId:'old'+i,hero:'sneaker',weekNumber:100+i,dayId:'qa-'+i,work:1}))}}});storage.set('unvrsl-arcade-ledger-v2:qa',ledger);
 const document={getElementById:id=>id==='start'?root:null,addEventListener:(name,fn)=>events[name]=fn};
 const window={cloud:{user:{id:'qa'}},st:{accountOwnerId:'qa',programs:[{id:'p',name:'QA',weeks:[{n:1,days:[{id:'a',name:'A',ex:[{id:'e',n:'Bench',sets:[{w:20,r:8}]}]}]}]}],builtinProgramHidden:true},startPage:()=>{},unvrslTrainerMode:()=>true,addEventListener(){},UNVRSLArcadeDomain:domain,UNVRSLArcadePresets:presets,UNVRSLArcadeWorld:world,UNVRSLWardrobe:{...wardrobe,hydrate(){}},UNVRSLGymLife:{...gym,mount(){}}};
 const context={window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame:f=>f(),console};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../arcade-ui.js'),'utf8'),context);window.startPage();
 const click=(action,extra={})=>{const b={dataset:{arcadeAction:action,...extra},closest:()=>root};events.click({target:{closest:()=>b},preventDefault(){}})};
 assert.match(root.innerHTML,/Неделя 1 из 1/);
 assert.match(root.innerHTML,/Маршрут недели[^]*?Мой зал/);
 assert.doesNotMatch(root.innerHTML,/data-arcade-action="world"/);
 click('hero');
 assert.match(root.innerHTML,/arcade-hq-top-actions[^]*?data-arcade-action="world"[^]*?Все залы/);
 assert.match(root.innerHTML,/data-hq-life/);
 assert.doesNotMatch(root.innerHTML,/data-pet-number|data-pet-action|Настроение|Дружба|data-arcade-action="(?:place-decor|edit-decor)"/);
 assert.match(root.innerHTML,/data-hq-activity/);
 click('world');assert.match(root.innerHTML,/arcade-city-plan/);click('hero');
 const saved=storage.get('unvrsl-arcade-ui-v1:qa');events['unvrsl:hq-status']({target:{},detail:{energy:0,phase:'rest',who:'sneaker'}});assert.equal(storage.get('unvrsl-arcade-ui-v1:qa'),saved);
 assert.match(root.innerHTML,/data-world-decor="photo"/);assert.doesNotMatch(root.innerHTML,/data-world-decor="poster"/);assert.match(root.innerHTML,/История обстановки/);
 click('world');assert.equal((root.innerHTML.match(/data-world-room="/g)||[]).length,12);assert.equal((root.innerHTML.match(/data-map-room="/g)||[]).length,12);assert.equal((root.innerHTML.match(/class="arcade-world-district district-/g)||[]).length,4);assert.match(root.innerHTML,/data-world-room="arena"[^>]+disabled/);
 click('visit-room',{worldRoom:'arena'});assert.match(root.innerHTML,/Карта мира/);
 click('visit-map-room',{mapRoom:'iron'});assert.match(root.innerHTML,/Iron Gym/);assert.doesNotMatch(root.innerHTML,/data-world-decor="photo"/);
 click('world');click('visit-map-room',{mapRoom:'box'});
 assert.match(root.innerHTML,/Оснащение зала<\/b><span>5 из 6/);
 assert.match(root.innerHTML,/Следующая награда: Фирменная вывеска/);
 {
  const upgrades=root.innerHTML.split('Порядок открытия')[1].split('arcade-hq-rank')[0];
  assert.doesNotMatch(upgrades,/Турник|Скамья|Стеллаж/);
 }
 click('world');click('visit-map-room',{mapRoom:'iron'});
 click('wardrobe-tab',{wardrobeTab:'skins'});assert.match(root.innerHTML,/\/ 50/);click('skin-group',{skinGroup:'Спорт'});assert.equal((root.innerHTML.match(/data-item-slot="skin"/g)||[]).length,5);
 click('equip-item',{itemSlot:'skin',item:'s15'});const state=JSON.parse(storage.get('unvrsl-arcade-ui-v1:qa'));assert.equal(state.looks.sneaker.skin,'s15');assert.equal(state.worldRoom,'iron');assert.equal(state.worldDecor.garage.wall,'poster');assert.equal(storage.get('unvrsl-arcade-ledger-v2:qa'),ledger);
 click('classic');assert.equal(JSON.parse(storage.get('unvrsl-arcade-ui-v1:qa')).mode,'classic');assert.equal(storage.get('unvrsl-arcade-ledger-v2:qa'),ledger);
});
