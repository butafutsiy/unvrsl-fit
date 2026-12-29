'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','client-feedback.js'),'utf8');
test('trainer sees the right author in feedback and reply without disclosing unrelated identities',async()=>{
 let html='',marker=null;
 const calls=[];
 const fixture={
  unvrsl_client_feedback:[{id:'one',offline_client_id:'offline',user_id:'not-needed',kind:'weekly',entry_date:'2026-12-14'},{id:'two',user_id:'online',kind:'question',entry_date:'2026-12-14'},{id:'three',offline_client_id:'unresolved',kind:'weekly',entry_date:'2026-12-14'},{id:'four',offline_client_id:'offline',kind:'weekly',entry_date:'2026-12-07'}],
  offline_clients:[{id:'offline',display_name:'<Имя>'}],
  profiles:[{id:'online',display_name:'Онлайн'}],
 };
 const document={createElement:()=>({}),head:{append(){}},getElementById:id=>id==='ufbTrainerLoad'?marker:null};
 const client={from(table){
  const c={table};calls.push(c);
  const q={select(){return q},eq(k,v){c[k]=v;return q},in(k,v){c[k]=v;return q},order(){return q},limit(){return q},then(fn){return Promise.resolve(fn({data:fixture[table]}))}};
  return q;
 }};
 const window={cloud:{client,user:{id:'coach'}},modal(txt){html=txt;if(marker)marker.isConnected=false;marker=txt.includes('id="ufbTrainerLoad"')?{isConnected:true}:null}};
 vm.runInNewContext(source,{window,document});
 await window.UNVRSLFeedback.openTrainer('all',null);
 assert.match(html,/<h3>&lt;Имя&gt;<\/h3>/);
 assert.match(html,/<h3>Онлайн<\/h3>/);
 assert.equal((html.match(/openTrainer\('offline','offline',true\)/g)||[]).length,1);
 assert.match(html,/Автор не указан/);
 assert.equal(calls.find(c=>c.table==='offline_clients').trainer_id,'coach');
 assert.equal(calls.find(c=>c.table==='profiles').id.join(','),'online');
 window.UNVRSLFeedback.reply('one');
 assert.match(html,/От: &lt;Имя&gt;/);
});
