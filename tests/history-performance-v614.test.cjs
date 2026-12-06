'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../workout-domain.js');
test('prepared workout history yields identical recommendations and never mutates saved sessions',()=>{
 const reg=A.registry([{id:'row',n:'Тяга',aliases:['Старая тяга'],loadType:'external_total'}]);
 const exercise={n:'Тяга',exerciseId:'row',loadType:'external_total',set:[{w:'',r:10,ok:false,targetRpeMin:7,targetRpeMax:8},{w:'',r:8,ok:false,targetRpeMin:8,targetRpeMax:9}]};
 const current={id:'current',userId:'owner',started:Date.parse('2026-12-01'),ex:[exercise]};
 const prior=(id,date,w,extra={})=>({id,userId:'owner',date,started:Date.parse(date),ended:Date.parse(date)+1,ex:[{n:'Старая тяга',set:[{w,r:10,rpe:8,ok:true}]}],...extra});
 const sessions=[prior('old','2026-10-01',70),prior('latest','2026-11-01',80),prior('foreign','2026-11-02',999,{userId:'other'}),prior('future','2026-12-02',999),prior('pending','2026-11-03',999,{pendingCompletion:true}),prior('machine','2026-11-04',30,{ex:[{n:'Тяга',exerciseId:'row',equipmentProfileId:'machine',set:[{w:30,r:10,rpe:8,ok:true}]}]})];
 const before=JSON.stringify(sessions),prepared=A.prepareRecommendationHistory(sessions,current,reg)(exercise);
 for(const set of exercise.set){const legacy=A.recommend(exercise,set,current,sessions,reg);assert.deepEqual(A.recommend(exercise,set,current,sessions,reg,{},prepared),legacy);assert.equal(legacy.sessionIds[0],'latest')}
 assert.equal(JSON.stringify(sessions),before);
});
