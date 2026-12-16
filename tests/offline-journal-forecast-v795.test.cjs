'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../offline-journal-v786.js'),'utf8');
const sandbox={window:{},document:{}};
vm.runInNewContext(source,sandbox);
const forecast=sandbox.window.UnvrslOfflineJournalV786.renewalForecast;
const now='2026-12-16',tomorrow='2026-12-17',next='2026-12-19';
function client(id,balance,extra={}){return {id,name:id,price:8000,block:12,balance,...extra}}
function slot(clientId,date,status='planned',extra={}){return {clientId,date,time:'17:00',status,...extra}}
function get(clients,sessions,id){return forecast(clients,sessions,now).find(x=>x.clientId===id)}
test('last scheduled session determines renewal date',()=>{
 const a=client('a',1),b=client('b',2);
 const sessions=[slot('a',now),slot('a',tomorrow),slot('b',tomorrow),slot('b',now)];
 assert.equal(get([a,b],sessions,'a').date,now);
 assert.equal(get([a,b],sessions,'b').date,tomorrow);
 assert.equal(get([a,b],sessions,'a').amount,8000);
});
test('confirmed visits have already been deducted; a completed final session is due today',()=>{
 const a=client('a',0);
 assert.equal(get([a],[slot('a',now,'done'),slot('a',tomorrow)],'a').date,now);
 assert.equal(get([client('a',1)],[slot('a',now,'done'),slot('a',tomorrow)],'a').date,tomorrow);
});
test('skips, cancellations, past unmarked entries and locked sessions are not projected as attendance',()=>{
 const sessions=[slot('a','2026-12-15'),slot('a',now,'skip'),slot('a',now,'cancelled'),
  slot('a',tomorrow,'planned',{locked:true}),slot('a',tomorrow,'unmarked'),slot('a',next)];
 assert.equal(get([client('a',1)],sessions,'a').date,next);
});
test('payment changes the current balance and removes today from the forecast without creating a payment',()=>{
 const sessions=[slot('a',now,'done'),slot('a',tomorrow)];
 assert.equal(get([client('a',0)],sessions,'a').date,now);
 assert.equal(get([client('a',12)],sessions,'a'),undefined);
});
test('expired blocks without a next appointment are undated; paused clients do not renew',()=>{
 const rows=forecast([client('a',0),client('b',-2,{paused:true}),client('c',1),client('d',3),client('e',null)],[],now);
 assert.equal(rows.length,2);
 assert.equal(rows.find(x=>x.clientId==='a').date,null);
 assert.equal(rows.find(x=>x.clientId==='c').reason,'insufficient');
});
test('negative and zero balances with appointments expect renewal at the next appointment',()=>{
 assert.equal(get([client('a',-1)],[slot('a',tomorrow)],'a').date,tomorrow);
 assert.equal(get([client('a',0)],[slot('a',now)],'a').date,now);
});
test('forecast respects chronological time order and distinct sessions; missing tariff is not guessed',()=>{
 const c=client('a',2,{price:null}),sessions=[slot('a',now,'planned',{time:'20:00'}),slot('a',now,'planned',{time:'09:00'})];
 const before=JSON.stringify({c,sessions});
 const row=get([c],sessions,'a');
 assert.equal(row.time,'20:00');assert.equal(row.amount,null);assert.equal(JSON.stringify({c,sessions}),before);
});
test('both payments and evening summary use the same forecast renderer',()=>{
 assert.equal((source.match(/renderBilling\(body\);/g)||[]).length,2);
 assert.match(source,/forecastRows=renewals\.filter/);
});
