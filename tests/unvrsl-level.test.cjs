'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),L=require('../unvrsl-level.js');
test('unique completed days; future records excluded',()=>{const m=L.derive({today:'2026-12-10',completed:['2026-12-07','2026-12-07','2026-12-11']});assert.equal(m.xp,100);assert.equal(m.name,'ATHLETE')});
test('unfinished current week retains earlier completed week',()=>{const m=L.derive({today:'2026-12-10',completed:['2026-12-02','2026-12-04','2026-12-07','2026-12-09'],planned:['2026-12-02','2026-12-04','2026-12-07','2026-12-09','2026-12-11']});assert.equal(m.streak,1);assert.equal(m.done,2);assert.equal(m.target,3);assert.equal(m.days[1].status,'rest');assert.equal(m.days[4].status,'planned')});
test('missed previous planned week stops streak',()=>{assert.equal(L.derive({today:'2026-12-10',completed:['2026-11-25'],planned:['2026-11-25','2026-12-02','2026-12-09']}).streak,0)});
test('unverified plan history is not fabricated',()=>{assert.equal(L.derive({historyKnown:false}).historyKnown,false)});
