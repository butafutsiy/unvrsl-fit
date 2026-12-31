'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const future=new Date(Date.now()+86400000*10).toISOString().slice(0,10);
const id='booking',cid='offline',tid='trainer';
const fixture={
 offline_clients:{id:cid,display_name:'Test client'},
 offline_progress_view_links:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',telegram_id:123,notify_enabled:true,revoked_at:null,expires_at:'infinity'},
 unvrsl_bookings_v877:{id,session_date:future,session_time:'10:00:00',offline_client_id:cid},
 offline_journal_state_v786:{payload:{clients:[{id:'local',profileId:cid}],sessions:[{id,clientId:'local',date:future,time:'10:00',status:'planned'}]}},
 unvrsl_telegram_links:{telegram_id:456,notification_enabled:true},
 trainer_clients:{client_id:'online'},profiles:{display_name:'Online user'}
};
function admin(overrides={}){return{from(table){const q={select(){return q},eq(){return q},is(){return q},maybeSingle:async()=>({data:Object.hasOwn(overrides,table)?overrides[table]:fixture[table]})};return q}}}
const row={trainer_id:tid,offline_client_id:cid,booking_id:id,link_id:'link'};
test('booking confirmations use current verified link and trainer chat',async()=>{const {resolveBookingNotice}=await import('../supabase/functions/unvrsl-telegram-notify/booking-notice-runtime.mjs');const client=await resolveBookingNotice(admin(),{...row,kind:'booking_client'});assert.equal(client.chat,123);assert.match(client.text,/подтверждена/);assert.match(client.url,/ufpv_/);
 const coach=await resolveBookingNotice(admin(),{...row,kind:'booking_trainer'});assert.equal(coach.chat,456);
 assert.equal(await resolveBookingNotice(admin({offline_progress_view_links:{...fixture.offline_progress_view_links,revoked_at:'now'}}),{...row,kind:'booking_client'}),null);
 assert.equal(await resolveBookingNotice(admin({offline_journal_state_v786:{payload:{sessions:[]}}}),{...row,kind:'booking_trainer'}),null);
});
test('weekly notices require active relationship and master switch, no sensitive payload',async()=>{const {resolveBookingNotice}=await import('../supabase/functions/unvrsl-telegram-notify/booking-notice-runtime.mjs');
 const o=await resolveBookingNotice(admin(),{trainer_id:tid,client_user_id:'online',kind:'checkin_online',note:'SECRET'});assert.match(o.text,/еженедельный чек-ин/);assert.doesNotMatch(o.text,/SECRET/);assert.equal(o.chat,456);
 assert.equal(await resolveBookingNotice(admin({trainer_clients:null}),{trainer_id:tid,client_user_id:'online',kind:'checkin_online'}),null);
 assert.equal(await resolveBookingNotice(admin({unvrsl_telegram_links:{telegram_id:456,notification_enabled:false}}),{...row,kind:'checkin_offline'}),null);
});

test('coach bookings send one current schedule to the connected client',async()=>{
 const {resolveBookingNotice}=await import('../supabase/functions/unvrsl-telegram-notify/booking-notice-runtime.mjs');
 const first={id,date:future,time:'10:00'};
 const second={...first,id:'second',time:'12:00'};
 const removed={...first,id:'removed',time:'14:00'};
 const booking={...row,kind:'journal_client',journal_sessions:[first,second,removed]};
 const payload={clients:[{id:'local',profileId:cid}],sessions:[first,second].map(slot=>({...slot,clientId:'local',status:'planned'}))};
 const source={offline_journal_state_v786:{payload}};
 const notice=await resolveBookingNotice(admin(source),booking);
 assert.equal(notice.chat,123);
 assert.match(notice.text,/10:00[\s\S]*12:00/);
 assert.doesNotMatch(notice.text,/14:00/);
 assert.equal(await resolveBookingNotice(admin(source),{...booking,journal_sessions:[removed]}),null);
 assert.equal(await resolveBookingNotice(admin({...source,offline_progress_view_links:{...fixture.offline_progress_view_links,notify_enabled:false}}),booking),null);
});
