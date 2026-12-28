'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('offline home is ordered and has no XP block',()=>{const p=read('public-progress.js');assert.match(p,/homeSummary\(\).*homeActivity\(\).*weeklyCard\(\).*weightPanel\(\).*homeSection\("measure".*homeSection\("nutrition".*homeSection\("strength".*trainerTelegramFooter\(\)/);assert.doesNotMatch(p,/UNVRSLLevel\.html/);assert.match(p,/let weightPeriod='all'/)});
test('next appointment respects moves skips completed and date horizon',()=>{const s=read('supabase/functions/unvrsl-offline-progress-view/index.ts'),start=s.indexOf('function scheduleNext('),end=s.indexOf('\nasync function cabinetHome',start);const next=vm.runInNewContext('('+s.slice(start,end)+')');const x={today:'2026-12-10',time:'10:00',slots:[{id:'a',is_active:true,weekday:4,start_time:'18:00:00'}]};assert.equal(next(x).date,'2026-12-10');assert.equal(next({...x,exceptions:[{schedule_slot_id:'a',original_date:'2026-12-10',exception_type:'skip'}]}).date,'2026-12-17');assert.equal(next({...x,exceptions:[{schedule_slot_id:'a',original_date:'2026-12-10',exception_type:'move',new_date:'2026-12-11',new_time:'13:00'}]}).date,'2026-12-11');assert.equal(next({...x,completed:[{schedule_slot_id:'a',session_date:'2026-12-10',scheduled_time:'18:00'}]}).date,'2026-12-17');assert.equal(next({...x,slots:[]}),null)});

test('cabinet calendar includes the linked journal history and dates outside the reminder horizon',async()=>{
 const source=read('supabase/functions/unvrsl-offline-progress-view/index.ts');
 const start=source.indexOf('async function cabinetHome(');
 const end=source.indexOf('\n// Existing access RPC',start);
 const DateFixture=class extends Date{
  constructor(...args){super(...(args.length?args:['2026-12-28T07:00:00Z']))}
 };
 const home=vm.runInNewContext('('+source.slice(start,end)+')',{Date:DateFixture,Intl});
 const slot=(date,status,clientId='local')=>({date,time:'19:00',status,clientId});
 const payments=[
  {clientId:'local',date:'2026-12-18',amount:7000},
  {clientId:'local',date:'2026-12-18',amount:1500,kind:'advance'},
  {clientId:'local',date:'2026-12-19',amount:0,advanceUsed:1000},
  {clientId:'other',date:'2026-12-19',amount:3000}
 ];
 const data={
  offline_clients:{sessions_remaining:5},
  offline_membership_blocks:[{total_sessions:8,sessions_remaining:5}],
  offline_session_events:[{session_date:'2026-12-21',scheduled_time:'19:00:00'}],
  offline_journal_state_v786:{payload:{clients:[{id:'local',profileId:'client',pauseFrom:'2027-07-01'},{id:'other',profileId:'other'}],
   payments,sessions:[slot('2026-12-21','done'),slot('2026-12-23','skip'),slot('2026-12-30','planned'),
    slot('2027-06-02','planned'),slot('2027-08-03','planned'),slot('2026-12-29','planned','other')]}},
 };
 const admin={
  from(table){
   const filters={};
   const result=async()=>{
    assert.equal(filters.trainer_id,'trainer');
    if(table==='offline_clients')assert.equal(filters.id,'client');
    if(['offline_membership_blocks','offline_session_events'].includes(table))assert.equal(filters.offline_client_id,'client');
    return {data:data[table]};
   };
   const q={select(){return q},eq(key,value){filters[key]=value;return q},is(){return q},order(){return q},lte(){return q},limit:result,range:result,maybeSingle:result};
   return q;
  },
  async rpc(_name,params){
   assert.equal(params.p_offline_client_id,'client');
   return {data:[{session_date:'2026-12-30',scheduled_time:'19:00:00',session_status:'planned'}]};
  },
 };
 const actual=await home(admin,'trainer','client');
 assert.equal(actual.today,'2026-12-28');
 assert.equal(actual.next.date,'2026-12-30');
 assert.equal(actual.remaining,5);
 assert.equal(actual.total,8);
 assert.equal(JSON.stringify(actual.payments),JSON.stringify([
  {date:'2026-12-18',amount:7000,kind:'payment'},{date:'2026-12-18',amount:1500,kind:'advance'}
 ]));
 assert.equal(JSON.stringify(actual.schedule.map(s=>[s.date,s.status])),
  JSON.stringify([['2026-12-21','done'],['2026-12-23','skip'],['2026-12-30','planned'],['2027-06-02','planned']]));
});

test('trainer preview can display marked journal sessions when the contact endpoint fails',()=>{
 const source=read('offline-progress.js');
 const start=source.indexOf('  function previewJournalHome(');
 const end=source.indexOf('  async function previewContact(',start);
 const preview=vm.runInNewContext('('+source.slice(start,end)+')',{A:x=>Array.isArray(x)?x:[],N:x=>x==null?null:Number(x),Intl,Date});
 const client={id:'profile',sessions_remaining:8};
 const payload={clients:[{id:'owner-row',profileId:'profile',balance:8},{id:'other-row',profileId:'another',balance:5}],
  payments:[{clientId:'owner-row',date:'2026-12-10',amount:1200},{clientId:'other-row',date:'2026-12-10',amount:4000}],
  sessions:[
   {clientId:'owner-row',date:'2026-12-10',time:'19:00',status:'done'},
   {clientId:'owner-row',date:'2026-12-12',time:'11:00',status:'skip'},
   {clientId:'owner-row',date:'2026-12-28',time:'19:00',status:'planned'},
   {clientId:'owner-row',date:'2026-12-31',time:'20:00',status:'cancelled'},
   {clientId:'other-row',date:'2026-12-13',time:'11:00',status:'done'}
  ]};
 const home=preview(payload,client,new Date('2026-12-28T07:43:00Z'));
 assert.equal(home.remaining,8);
 assert.equal(home.historyKnown,true);
 assert.equal(home.payments.length,1);
 assert.equal(home.payments[0].amount,1200);
 assert.equal(home.next.date,'2026-12-28');
 assert.equal(JSON.stringify(home.schedule.map(s=>[s.date,s.status])),JSON.stringify([
  ['2026-12-10','done'],['2026-12-12','skip'],['2026-12-28','planned']
 ]));
 assert.equal(preview(null,client).remaining,8);
 assert.equal(preview(null,client).scheduleKnown,false);
});
