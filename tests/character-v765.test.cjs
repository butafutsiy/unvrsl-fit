'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),L=require('../unvrsl-level.js');
const row=(id,date,sets=0,reps=0,conditioning=0)=>({id,date,workload:{sets,reps,conditioning}});
test('profile uses distinct recorded sessions, ignores future and retains existing XP',()=>{
 const r=row('a','2026-12-10',10,80,2),completed=[r,r,row('b','2026-12-10',2,10),row('future','2026-12-13',100,100,10)];
 const m=L.derive({completed,today:'2026-12-12'});
 a.equal(m.profile.recentDays,1);a.equal(m.profile.sets,12);a.equal(m.profile.reps,90);a.equal(m.profile.conditioning,2);a.equal(m.profile.type,'HYBRID');a.equal(m.xp,L.rankScore(completed,'2026-12-12').xp);
});
test('lifetime achievements persist after rank decay; recent stats use 28 days',()=>{
 const completed=[row('a','2026-09-01',100,200),row('b','2026-10-01',4,20)];
 const m=L.derive({completed,today:'2026-12-12'});
 a.equal(m.profile.sets,0);a.equal(m.profile.recentDays,0);a.equal(m.profile.awards.find(x=>x.id==='sets100').earned,true);a.equal(m.profile.awards.find(x=>x.id==='return').earned,true);a.equal(m.xp,0);
});
test('no fabricated readiness or quest without evidence',()=>{
 const m=L.derive({completed:['2026-12-10'],today:'2026-12-12'});a.equal(m.profile.readiness,null);a.equal(m.profile.quest,null);a.equal(m.profile.detailDays,0);a.match(L.html(m),/Профиль атлета/);
});
test('readiness and plan completion remain independent',()=>{
 const r={...row('a','2026-12-10',5,30),session:{trainingReadinessDone:true,readiness:{score:80}}};
 const m=L.derive({completed:[r],planned:['2026-12-10','2026-12-12'],today:'2026-12-12'});
 a.equal(m.profile.readiness,80);a.deepEqual(m.profile.quest,{done:1,target:2});a.equal(m.profile.earned,1);
});
test('consecutive activity weeks are historical, not plan compliance',()=>{
 const m=L.derive({completed:['2026-11-16','2026-11-23','2026-11-30','2026-12-07'],today:'2026-12-12'});
 a.equal(m.profile.best,4);a.equal(m.profile.awards.find(x=>x.id==='weeks4').earned,true);
});