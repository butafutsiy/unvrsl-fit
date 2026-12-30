'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../trainer-clients-canonical.js'),'utf8');
const read=vm.runInNewContext('('+src.slice(src.indexOf('function assignmentReader('),src.indexOf('async function loadControl(')).trim()+')');
const rows=Array.from({length:81},(_,i)=>({client_id:'client-'+i}));
function fixture(fail){
 const calls=[];
 return {calls,from(table){
   assert.equal(table,'plan_assignments');
   const filters={};
   return {select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},
     in(k,v){filters[k]=v;return this},
     async limit(n){calls.push(filters);assert.equal(n,2);return {data:[{client_id:filters.client_id}]}},
     async range(a,b){
       calls.push(filters);
       if(fail)return {error:Error('batch unavailable')};
       return {data:filters.client_id.flatMap(client_id=>[{client_id},...(client_id==='client-3'?[{client_id}]:[])]).slice(a,b+1)};
     }};
 }};
}
test('81 clients share three owner-scoped reads without collapsing ambiguous assignments',async()=>{
 const client=fixture(false),fetch=read(client,'trainer',rows,()=>true);
 const all=await Promise.all(rows.map(({client_id},i)=>fetch(i,client_id)));
 assert.equal(client.calls.length,3);
 for(const call of client.calls){assert.equal(call.trainer_id,'trainer');assert.equal(call.status,'active')}
 all.forEach(({data},i)=>{assert.equal(data.length,i===3?2:1);assert.equal(data[0].client_id,rows[i].client_id)});
});
test('failed batch uses scoped fallback, stale request issues no fallback',async()=>{
 let active=true;
 const client=fixture(true),fetch=read(client,'trainer',rows,()=>active);
 await fetch(0,rows[0].client_id);
 assert.equal(client.calls[1].client_id,'client-0');
 active=false;
 await fetch(1,rows[1].client_id);
 assert.equal(client.calls.length,2);
});
