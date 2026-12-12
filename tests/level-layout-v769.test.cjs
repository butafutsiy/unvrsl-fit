'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),L=require('../unvrsl-level.js');
test('remaining XP and levels toggle share a single summary row',()=>{
 const m=L.derive({today:'2026-12-12'}),h=L.html(m),summary=h.match(/data-panel="levels"><summary>(.*?)<\/summary>/)?.[1];
 a.ok(summary);a.match(summary,/class="ul769-next">До ATHLETE: 100 XP/);a.match(summary,/class="ul769-level-link">Уровни /);a.doesNotMatch(h,/Опыт и уровни/);a.match(h,/Всего заработано/);a.match(h,/LVL 30 · UNVRSL/);
});
test('max rank retains levels toggle',()=>{const m=L.derive({today:'2026-12-12'});m.next=null;const h=L.html(m);a.match(h,/class="ul769-next">Максимальный уровень/);a.match(h,/class="ul769-level-link">Уровни /)});
