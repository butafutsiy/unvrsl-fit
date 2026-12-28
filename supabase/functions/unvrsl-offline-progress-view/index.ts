import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const cors={"Access-Control-Allow-Origin":"https://butafutsiy.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
const json=(body,status=200)=>Response.json(body,{status,headers:cors});
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("");
const eq=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
async function hmac(key,body){const k=await crypto.subtle.importKey("raw",typeof key==="string"?enc.encode(key):key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return crypto.subtle.sign("HMAC",k,enc.encode(body))}
async function validate(raw,token,now=Math.floor(Date.now()/1000)){
 if(typeof raw!=="string"||raw.length<20||raw.length>16384)return null;
 const p=new URLSearchParams(raw);const keys=[...p.keys()];if(new Set(keys).size!==keys.length)return null;
 const hash=p.get("hash"),stamp=Number(p.get("auth_date"));if(!hash||!/^[a-f0-9]{64}$/.test(hash)||!Number.isSafeInteger(stamp)||stamp>now+30||now-stamp>300)return null;
 const check=[...p.entries()].filter(([k])=>k!=="hash").sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
 if(!eq(hex(await hmac(await hmac("WebAppData",token),check)),hash))return null;
 let user;try{user=JSON.parse(p.get("user")||"null")}catch{return null}
 if(!Number.isSafeInteger(user?.id)||user.id<=0||user.is_bot===true)return null;
 return {telegram_id:user.id,hash,start_param:p.get('start_param'),expires_at:new Date((stamp+330)*1000).toISOString()};
}
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};

// Resolve only the public username of the linked trainer. Never expose the Telegram ID.
async function trainerUsername(admin,trainerId,bot){
 try{
  const link=await admin.from("unvrsl_telegram_links").select("telegram_id").eq("user_id",trainerId).maybeSingle();
  if(link.error||!link.data?.telegram_id)return null;
  const r=await fetch("https://api.telegram.org/bot"+bot+"/getChat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:link.data.telegram_id}),signal:AbortSignal.timeout(3500)});
  const b=await r.json(),username=b?.result?.username;
  return r.ok&&b.ok===true&&b.result.type==="private"&&String(b.result.id)===String(link.data.telegram_id)&&typeof username==="string"&&/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(username)?username:null;
 }catch{return null}
}
function scheduleNext({today,time,slots=[],exceptions=[],completed=[],days=28}){
 const day=(date,offset)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)};
 const end=day(today,days),active=new Map(slots.filter(s=>s.is_active).map(s=>[s.id,s])),overrides=new Map(exceptions.map(e=>[e.schedule_slot_id+'|'+e.original_date,e]));
 const taken=new Set(completed.map(e=>e.schedule_slot_id+'|'+e.session_date+'|'+String(e.scheduled_time||'').slice(0,5)));
 const candidates=[];
 function add(s,date,t){t=String(t||'').slice(0,5);if(date<today||date>end||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)||date===today&&t<=time||taken.has(s.id+'|'+date+'|'+t))return;candidates.push({date,time:t})}
 for(let i=0;i<=days;i++){const date=day(today,i),weekday=(new Date(date+'T12:00:00Z').getUTCDay()+6)%7+1;for(const s of active.values())if(s.weekday===weekday&&!overrides.has(s.id+'|'+date))add(s,date,s.start_time)}
 for(const e of exceptions)if(e.exception_type==='move'&&active.has(e.schedule_slot_id)&&e.new_date)add(active.get(e.schedule_slot_id),e.new_date,e.new_time);
 return candidates.sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time))[0]||null
}
async function cabinetHome(admin,trainerId,clientId){
 const client=await admin.from('offline_clients').select('sessions_remaining').eq('id',clientId).eq('trainer_id',trainerId).is('archived_at',null).maybeSingle();
 if(client.error||!client.data)return null;
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const val=t=>parts.find(p=>p.type===t)?.value;
 const today=val('year')+'-'+val('month')+'-'+val('day'),time=val('hour')+':'+val('minute');
 const date=new Date(today+'T12:00:00Z');
 const horizon=new Date(Math.min(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+2,0,12),date.getTime()+60*86400000)).toISOString().slice(0,10);
 const monthStart=today.slice(0,7)+'-01';
 const [block,journal,calendar]=await Promise.all([
  admin.from('offline_membership_blocks').select('total_sessions,sessions_remaining').eq('trainer_id',trainerId).eq('offline_client_id',clientId).eq('status','active').order('started_on',{ascending:false}).limit(2),
  admin.from('offline_journal_state_v786').select('payload').eq('trainer_id',trainerId).maybeSingle(),
  admin.rpc('offline_effective_schedule_v787',{p_trainer_id:trainerId,p_offline_client_id:clientId,p_from:today,p_to:horizon})
 ]);
 const payload=journal.data?.payload;
 const owner=payload?.clients?.find(c=>c.profileId===clientId);
 const pausedAt=day=>owner?.pauseFrom?owner.pauseFrom<=day:owner?.paused===true;
 const sessions=new Map();
 const knownSchedule=!calendar.error&&Array.isArray(calendar.data)&&calendar.data.length<1000;
 const knownJournal=!journal.error;
 const priority={planned:0,unmarked:1,skip:2,done:3};
 function add(date,time,status,authoritative=false){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
  time=String(time||'').slice(0,5);
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)){
   if(status!=='done')return;
   time=null;
  }
  if(status==='planned'&&pausedAt(date))return;
  if(status==='planned'&&date<today)status='unmarked';
  const key=date+' '+(time||'');
  const current=sessions.get(key);
  if(authoritative||!current||priority[status]>=priority[current.status])sessions.set(key,{date,time,status});
 }
 if(knownSchedule)for(const slot of calendar.data){
  if(slot.session_status==='planned'||slot.session_status==='done')add(slot.session_date,slot.scheduled_time,slot.session_status);
 }
 let historyKnown=true;
 for(let offset=0;;offset+=500){
  const events=await admin.from('offline_session_events').select('id,session_date,scheduled_time').eq('trainer_id',trainerId)
   .eq('offline_client_id',clientId).eq('event_type','completed').lte('session_date',today).order('id').range(offset,offset+499);
  if(events.error||!Array.isArray(events.data)){historyKnown=false;break}
  for(const entry of events.data)add(entry.session_date,entry.scheduled_time,'done');
  if(events.data.length<500)break;
 }
 if(owner)for(const slot of payload.sessions||[]){
  if(slot.clientId!==owner.id||!Object.hasOwn(priority,slot.status))continue;
  if(slot.status!=='planned'&&slot.date>today)continue;
  add(slot.date,slot.time,slot.status,true);
 }
 const schedule=[...sessions.values()].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
 const payments=(Array.isArray(payload?.payments)?payload.payments:[])
  .filter(row=>owner&&row.clientId===owner.id&&/^\d{4}-\d{2}-\d{2}$/.test(row.date)&&row.date<=today
    &&Number.isFinite(Number(row.amount))&&Number(row.amount)>0)
  .map(row=>({date:row.date,amount:Number(row.amount),kind:row.kind==='advance'?'advance':'payment'}))
  .sort((a,b)=>a.date.localeCompare(b.date));
 const next=schedule.find(s=>s.status==='planned'&&(s.date>today||s.time>time))||null;
 const remaining=client.data.sessions_remaining;
 const active=block.error||block.data?.length!==1?null:block.data[0];
 const total=active&&active.sessions_remaining===remaining&&active.total_sessions>=remaining?active.total_sessions:null;
 const monday=new Date(date);monday.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
 const done=schedule.filter(s=>s.status==='done');
 const counts=since=>done.filter(s=>s.date>=since).length;
 return {
  today,remaining:Number.isInteger(remaining)&&remaining>=0?remaining:null,total,paused:pausedAt(today),
  scheduleKnown:knownJournal&&(Boolean(owner)||knownSchedule),historyKnown:knownJournal&&historyKnown,
  scheduleThrough:owner?null:(knownSchedule?horizon:today),next,schedule,payments,
  activity:{week:counts(monday.toISOString().slice(0,10)),month:counts(monthStart),year:counts(today.slice(0,4)+'-01')}
 };
}

// Existing access RPC must have authorized this exact cabinet before enriching its response.
async function withTrainerContact(admin,envelope,access,bot){
 if(!envelope?.data)return envelope;
 try{
  let q=admin.from(access.website?"offline_progress_website_links":"offline_progress_view_links").select(access.website?"trainer_id,offline_client_id":"trainer_id,offline_client_id,notification_preferences").is("revoked_at",null).gt("expires_at",new Date().toISOString());
  if(access.hash)q=q.eq("token_hash",access.hash);else q=q.eq("id",access.id);
  if(!access.website)q=q.eq("telegram_id",access.tg);
  const link=await q.maybeSingle();
  if(link.error||!link.data)return envelope;
  const {trainer_id,offline_client_id}=link.data;
  const client=await admin.from("offline_clients").select("id").eq("trainer_id",trainer_id).eq("id",offline_client_id).is("archived_at",null).maybeSingle();
  if(client.error||!client.data)return envelope;
  const [username,home]=await Promise.all([trainerUsername(admin,trainer_id,bot),cabinetHome(admin,trainer_id,offline_client_id).catch(()=>null)]);envelope.data.trainerTelegram=username;envelope.data.home=home;if(!access.website){
   envelope.data.notificationPreferences=link.data.notification_preferences||{};
   const defaults=await admin.from("offline_notification_rules").select("workout_morning_time,tone_styles,tone").eq("trainer_id",trainer_id).eq("offline_client_id",offline_client_id).maybeSingle();
   if(!defaults.error&&defaults.data)envelope.data.notificationDefaults=defaults.data;
  }
 }catch{}
 return envelope;
}

async function handler(req,admin,bot){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 try{
 const b=await req.json();
 if(b?.action==='trainer_contact'){
  const header=req.headers.get('Authorization')||'';if(!header.startsWith('Bearer '))return json({error:'unauthorized'},401);
  const auth=await admin.auth.getUser(header.slice(7));if(auth.error||!auth.data?.user?.id)return json({error:'unauthorized'},401);
  const id=auth.data.user.id,profile=await admin.from('profiles').select('role').eq('id',id).maybeSingle();
  if(profile.error||profile.data?.role!=='trainer')return json({error:'forbidden'},403);
  const validClient=typeof b.clientId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(b.clientId);
  const [username,home]=await Promise.all([
   trainerUsername(admin,id,bot),
   validClient?cabinetHome(admin,id,b.clientId).catch(()=>null):null
  ]);
  return json({username,home});
 }
 if(b?.action==="web_read"){
  if(typeof b.token!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(b.token))return json({error:"link_invalid"},404);
  const hash=hex(await crypto.subtle.digest("SHA-256",enc.encode(b.token)));
  const r=await admin.rpc("unvrsl_offline_website_read",{p_hash:hash});
  if(r.error)return json({error:"service_unavailable"},503);
  return r.data?json(await withTrainerContact(admin,r.data,{website:true,hash},bot)):json({error:"link_invalid"},404);
 }
 if(b?.action==="booking_read"||b?.action==="booking_book"){
  const proof=await validate(b.initData,bot);
  if(!proof||proof.start_param!==b.launch||!/^ufb_[a-f0-9]{32}$/.test(b.launch||""))return json({error:"invalid_telegram_proof"},401);
  const x=b.launch.slice(4),id=x.slice(0,8)+"-"+x.slice(8,12)+"-"+x.slice(12,16)+"-"+x.slice(16,20)+"-"+x.slice(20);
  const book=b.action==="booking_book";
  if(book&&(typeof b.date!=="string"||!/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date||typeof b.time!=="string"||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(b.time)))return json({error:"invalid_slot"},400);
  const r=await admin.rpc("unvrsl_booking_access_v877",{p_week_id:id,p_tg:proof.telegram_id,p_action:book?"book":"read",p_date:book?b.date:null,p_time:book?b.time:null});
  if(r.error)return json({error:"service_unavailable"},503);
  return r.data?json(r.data):json({error:"link_invalid"},404);
 }
 if(!["read","activate","settings","submit","feedback_read","feedback_submit","notification_preferences"].includes(b?.action))return json({error:"invalid_action"},400);
 const proof=await validate(b.initData,bot);
 if(!proof||proof.start_param!==b.launch)return json({error:"invalid_telegram_proof"},401);
 if(b.action==="activate"&&b.consent!==true)return json({error:"consent_required"},400);
 let hash=null,id=null;
 if(/^ufp_[A-Za-z0-9_-]{43}$/.test(b.launch))hash=hex(await crypto.subtle.digest("SHA-256",enc.encode(b.launch.slice(4))));
 else if(/^ufpv_[a-f0-9]{32}$/.test(b.launch)){const x=b.launch.slice(5);id=x.slice(0,8)+"-"+x.slice(8,12)+"-"+x.slice(12,16)+"-"+x.slice(16,20)+"-"+x.slice(20)}
 else return json({error:"link_invalid"},404);
 if(b.action==="notification_preferences"){
  const prefs=b.preferences;if(!prefs||typeof prefs!=="object"||Array.isArray(prefs))return json({error:"invalid_settings"},400);
  const clean={};for(const k of ["morning","before","after","recovery","checkin","weight","records","inactivity"]){if(typeof prefs[k]!=="boolean")return json({error:"invalid_settings"},400);clean[k]=prefs[k];}
  if(!["friendly","irony","savage","mix","neutral","trainer"].includes(prefs.tone))return json({error:"invalid_settings"},400);
  clean.tone=prefs.tone==="trainer"?null:prefs.tone;
  if(prefs.pause!==null&&(typeof prefs.pause!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(prefs.pause)||!Number.isFinite(Date.parse(prefs.pause))||new Date(prefs.pause).toISOString().slice(0,10)!==prefs.pause))return json({error:"invalid_settings"},400);
  clean.pause=prefs.pause;
  const styles=prefs.tone_styles,time=prefs.workout_morning_time;
  if(styles!=null&&(!Array.isArray(styles)||styles.length<1||styles.length>4||!styles.every(s=>["friendly","irony","savage","neutral"].includes(s))))return json({error:"invalid_settings"},400);
  if(time!=null&&(typeof time!=="string"||!/^(0[7-9]|1[0-9]|2[01]):[0-5][0-9]$/.test(time)))return json({error:"invalid_settings"},400);
  if(styles!==undefined)clean.tone_styles=styles==null?null:[...new Set(styles)];
  if(time!==undefined)clean.workout_morning_time=time;
  const access=await admin.rpc("unvrsl_offline_view_access",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_action:"read",p_notify:false});
  if(access.error||!access.data?.data)return json({error:"link_invalid"},404);
  if(styles===undefined||time===undefined){
   let previous=admin.from("offline_progress_view_links").select("notification_preferences").eq("telegram_id",proof.telegram_id).is("revoked_at",null).gt("expires_at",new Date().toISOString());
   previous=hash?previous.eq("token_hash",hash):previous.eq("id",id);
   const savedPrefs=await previous.maybeSingle();
   if(savedPrefs.error||!savedPrefs.data)return json({error:"settings_failed"},400);
   const old=savedPrefs.data.notification_preferences||{};
   if(styles===undefined&&Object.hasOwn(old,"tone_styles"))clean.tone_styles=old.tone_styles;
   if(time===undefined&&Object.hasOwn(old,"workout_morning_time"))clean.workout_morning_time=old.workout_morning_time;
  }
  let q=admin.from("offline_progress_view_links").update({notification_preferences:clean}).eq("telegram_id",proof.telegram_id).is("revoked_at",null).gt("expires_at",new Date().toISOString());
  q=hash?q.eq("token_hash",hash):q.eq("id",id);
  const saved=await q.select("id").maybeSingle();if(saved.error||!saved.data)return json({error:"settings_failed"},400);
  return json({preferences:clean});
 }
 if(b.action==="feedback_read"||b.action==="feedback_submit"){
  if(b.action==="feedback_submit"&&(!b.payload||typeof b.payload!=="object"||JSON.stringify(b.payload).length>4096))return json({error:"invalid_feedback"},400);
  const r=await admin.rpc("unvrsl_offline_feedback_v710",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_action:b.action==="feedback_read"?"read":"submit",p_payload:b.payload||{}});
  if(r.error){const code=String(r.error.code||"");return json({error:code.startsWith("22")||code.startsWith("23")?"invalid_feedback":"service_unavailable"},code.startsWith("22")||code.startsWith("23")?400:503)}
  return r.data?json(r.data):json({error:"link_invalid"},404);
 }
 if(b.action==="submit"){
  if(!["measurement","strength"].includes(b.kind)||typeof b.requestId!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.requestId)||!b.payload||typeof b.payload!=="object"||JSON.stringify(b.payload).length>4096)return json({error:"invalid_entry"},400);
  const r=await admin.rpc("unvrsl_offline_view_submit",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_kind:b.kind,p_payload:b.payload,p_request:b.requestId});
  if(r.error){const code=String(r.error.code||"");return json({error:code.startsWith("22")?(r.error.message==="rate_limited"?"rate_limited":"invalid_entry"):"service_unavailable"},code.startsWith("22")?400:503)}
  return r.data?json(await withTrainerContact(admin,r.data,{hash,id,tg:proof.telegram_id},bot)):json({error:"link_invalid"},404);
 }
 const result=await admin.rpc("unvrsl_offline_view_access",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_action:b.action,p_notify:b.notify===true});
 if(result.error)return json({error:"service_unavailable"},503);
 if(!result.data)return json({error:"link_invalid"},404);
 return json(await withTrainerContact(admin,result.data,{hash,id,tg:proof.telegram_id},bot));
 }catch{return json({error:"service_unavailable"},503)}
}
Deno.serve(req=>{const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!key||!token)return json({error:"configuration_required"},503);return handler(req,createClient(url,key,opts),token)});
