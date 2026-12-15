'use strict';
const t=require('node:test'),a=require('node:assert/strict'),N=require('../notification-preferences-ui.js');
t('legacy styles remain recognizable, but custom subsets stay exact',()=>{
 a.deepEqual(N.select(null,'mix'),['friendly','irony','savage']);
 a.deepEqual(N.select(null,'neutral'),['neutral']);
 const styles=N.select(['savage','irony','savage','not-a-style'],'friendly');
 a.deepEqual(styles,['irony','savage']);
 a.equal(N.legacyTone(styles),'mix');
 const preview=Array.from({length:4},(_,i)=>N.example(styles,i));
 a.equal(new Set(preview).size,4);
 a.ok(preview.every(p=>!['friendly','neutral'].some(s=>p===N.example([s],0)||p===N.example([s],1))));
});
t('local time is explicit, validated and retained while a switch is off',()=>{
 for(const value of ['07:00','08:45','21:59'])a.equal(N.validClock(value),true);
 for(const value of ['','00:59','06:59','22:00','29:99','08:45:00'])a.equal(N.validClock(value),false);
 a.equal(N.clock('08:45:00'),'08:45');
 a.match(N.timeInput('test_time','test_morning','08:45',{enabled:false}),/value="08:45" disabled/);
 a.match(N.choices('test',['irony','savage']),/data-ntf-style="irony" checked/);
 a.doesNotMatch(N.choices('test',['irony','savage']),/data-ntf-style="friendly" checked/);
});
