'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),L=require('../unvrsl-level.js');
test('mission catalog remains 100 but user-facing text only describes current weekly tasks',()=>{a.equal(L.missionCatalog().length,100);const m=L.weeklyMissions([],[],'2026-12-12','athlete'),h=L.missionsHtml(m);a.equal(m.items.length,3);a.doesNotMatch(h,/из\s+100|100\s+вариантов/);a.match(h,/Новые задания каждый понедельник/)});
