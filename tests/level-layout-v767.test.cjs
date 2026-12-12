'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),L=require('../unvrsl-level.js');
test('full-width recap precedes achievements, athlete and weekly missions; every panel has stable identity',()=>{
 const h=L.html(L.derive({today:'2026-12-12'}));
 const order=['Итоги недели','Достижения','Профиль атлета','Миссии недели'].map(x=>h.indexOf(x));
 a.ok(order.every(x=>x>=0));a.deepEqual(order,[...order].sort((a,b)=>a-b));
 for(const k of ['levels','missions','profile','achievements'])a.equal((h.match(new RegExp('data-panel="'+k+'"','g'))||[]).length,1);
 a.equal((h.match(/class="uwr-home-button"/g)||[]).length,1);
});
test('all sections use existing data and remain expandable',()=>{
 const m=L.derive({today:'2026-12-12',completed:['2026-12-12']});
 const h=L.html(m);a.match(h,/LVL 2/);a.match(h,/1 \/ 15/);a.match(h,/ul767-profile/);a.match(h,/ul767-achievements/);a.match(h,/ul766-quests ul767-tile/);a.equal(m.profile.missions.items.length,3);
});