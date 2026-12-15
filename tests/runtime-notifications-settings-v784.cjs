'use strict';
// Run with UNVRSL_JSDOM pointing to installed jsdom or with it on NODE_PATH.
const {JSDOM}=require(process.env.UNVRSL_JSDOM||'jsdom');
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');

(async()=>{
 const dom=new JSDOM('<!doctype html><body><main id="sheet"></main></body>',{url:'https://app.test/',runScripts:'outside-only'});
 const W=dom.window,D=W.document;
 const id='fixture-client',owner='fixture-trainer';
 let saved=null,savedOnline=null;
 const defaults={enabled:true,morning_enabled:true,workout_morning_time:'08:15:00',tone:'mix',duration_minutes:60,
   before_minutes:180,after_minutes:15,inactivity_days:7,records_days:7,inactivity_time:'18:00',weight_reminder_time:'09:00',weekly_checkin_enabled:true};
 const rows={offline_clients:{id,display_name:'QA'},offline_notification_rules:defaults,offline_weekly_slots:[],offline_progress_view_links:null};
 const account={linked:true,is_trainer:true,account_type:'trainer',notification_enabled:true,smart_inactivity_enabled:true,
   smart_inactivity_tone:'mix',notify_own_workouts:true,notify_recovery:true,notify_morning:true,reminder_time:'09:00',reminder_tz:'Asia/Irkutsk',reminder_days:[1]};
 W.cloud={user:{id:owner},client:{
  from(table){const q=new Proxy({}, {get(_,key){if(key==='then')return resolve=>resolve({data:rows[table],error:null});return()=>q}});return q;},
  async rpc(name,payload){a.equal(name,'save_offline_notification_rules_v705');saved=payload;return {error:null}},
  functions:{async invoke(name,req){a.equal(name,'unvrsl-telegram-auth');if(req.body.action==='settings')savedOnline=req.body;return {data:account}}}
 }};
 W.UNVRSL_CLOUD={url:'https://fibvmnkxvhthqopwknfv.supabase.co'};
 W.modal=html=>{D.getElementById('sheet').innerHTML=html};
 const messages=[];W.toast=x=>messages.push(x);W.alert=x=>{throw Error(x)};
 for(const f of ['notification-preferences-ui.js','offline-progress.js','telegram-auth.js'])W.eval(src(f));
 const change=(x,next)=>{x.checked=next;x.dispatchEvent(new W.Event('change',{bubbles:true}))};
 const toggle=(prefix,key,on)=>change(D.querySelector('#'+prefix+'-styles [data-ntf-style="'+key+'"]'),on);
 await W.offlineNotifySettingsV705(id);
 a.equal(D.getElementById('ofnMorningTime').value,'08:15');
 change(D.getElementById('ofnMorning'),false);a.equal(D.getElementById('ofnMorningTime').disabled,true);
 change(D.getElementById('ofnMorning'),true);a.equal(D.getElementById('ofnMorningTime').disabled,false);
 D.getElementById('ofnMorningTime').value='07:45';
 toggle('ofn','friendly',false);
 W.offlineNotifyPreviewV705(true);
 a.equal(D.getElementById('ofnPreview').textContent,W.UNVRSLNotificationSettings.example(['irony','savage'],0));
 await W.offlineNotifySaveV705(id);
 a.deepEqual(Array.from(saved.p_settings.tone_styles),['irony','savage']);
 a.equal(saved.p_settings.workout_morning_time,'07:45');
 a.equal(saved.p_schedule,null,'Saving notification preferences must not replace an unchanged schedule');
 toggle('ofn','irony',false);toggle('ofn','savage',false);await W.offlineNotifySaveV705(id);
 a.match(messages.at(-1),/хотя бы один стиль/);a.equal(saved.p_settings.workout_morning_time,'07:45');

 await W.unvrslTelegramSettings();
 a.equal(D.querySelectorAll('#tgReminderTime').length,1);
 D.getElementById('tgReminderTime').value='08:30';
 toggle('tgPersonal','friendly',false);
 await W.unvrslTelegramSave();
 a.deepEqual(Array.from(savedOnline.tone_styles),['irony','savage']);
 a.equal(savedOnline.reminder_time,'08:30');
 a.deepEqual(Array.from(savedOnline.reminder_days),[1]);
 dom.window.close();
 console.log('PASS offline trainer and online personal settings: time toggle, exact subset, preview and save');
})().catch(err=>{console.error(err);process.exit(1)});
