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
 return {telegram_id:user.id,hash,expires_at:new Date((stamp+330)*1000).toISOString()};
}
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
async function handler(req,admin,anon,token){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!token)return json({error:"configuration_required"},503);
 let body;try{body=await req.json()}catch{return json({error:"invalid_json"},400)}
 if(!body||typeof body!=="object")return json({error:"invalid_body"},400);
 const action=body.action;
 if(!["login","link","status","settings","unlink","test"].includes(action))return json({error:"invalid_action"},400);
 try{
 const jwt=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 let user=null;
 if(action!=="login"){
  if(!jwt)return json({error:"auth_required"},401);
  const u=await admin.auth.getUser(jwt);if(u.error||!u.data?.user?.id)return json({error:"auth_required"},401);user=u.data.user;
 }
 const links=()=>admin.from("unvrsl_telegram_links");
 const columns="user_id,telegram_id,linked_at,notification_enabled,notify_programs,notify_workouts,reminder_days,reminder_time,reminder_tz,smart_inactivity_enabled,smart_inactivity_since,smart_inactivity_tone,tone_styles,smart_inactivity_paused_until,notify_own_workouts,notify_recovery,notify_morning,notify_weekly_checkin,notify_weight,notify_achievements,notify_coach_morning,notify_coach_evening,notify_weekly_recap";
 const current=async id=>{const r=await links().select(columns).eq("user_id",id).maybeSingle();if(r.error)throw Error("lookup_failed");return r.data};
 let trainer=false,accountType="standalone";if(user){const profile=await admin.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile.error)throw Error("profile_lookup_failed");trainer=profile.data?.role==="trainer";if(trainer)accountType="trainer";else{const rel=await admin.from("trainer_clients").select("client_id").eq("client_id",user.id).eq("status","active").is("archived_at",null).limit(1);if(rel.error)throw Error("relationship_lookup_failed");if(rel.data?.length)accountType="online"}}
 const safe=l=>l?{linked:true,is_trainer:trainer,account_type:accountType,timezones:Intl.supportedValuesOf('timeZone'),linked_at:l.linked_at,notification_enabled:l.notification_enabled,notify_programs:l.notify_programs,notify_workouts:l.notify_workouts,reminder_days:l.reminder_days,reminder_time:l.reminder_time,reminder_tz:l.reminder_tz,smart_inactivity_enabled:l.smart_inactivity_enabled,smart_inactivity_tone:l.smart_inactivity_tone,tone_styles:l.tone_styles,smart_inactivity_paused_until:l.smart_inactivity_paused_until,notify_own_workouts:l.notify_own_workouts,notify_recovery:l.notify_recovery,notify_morning:l.notify_morning,notify_weekly_checkin:l.notify_weekly_checkin,notify_weight:l.notify_weight,notify_achievements:l.notify_achievements,notify_coach_morning:l.notify_coach_morning,notify_coach_evening:l.notify_coach_evening,notify_weekly_recap:l.notify_weekly_recap??l.notify_own_workouts}:{linked:false};
 if(action==="status")return json(safe(await current(user.id)));
 if(action==="unlink"){
  const r=await links().delete().eq("user_id",user.id);if(r.error)throw Error("unlink_failed");
  await admin.from("unvrsl_telegram_outbox").update({status:"skipped",finished_at:new Date().toISOString()}).eq("recipient",user.id).eq("status","pending");
  return json({linked:false});
 }
 if(action==="settings"){
  const l=await current(user.id);if(!l)return json({error:"not_linked"},409);
  const days=body.reminder_days,time=body.reminder_time,tz=body.reminder_tz;
  if(typeof body.notification_enabled!=="boolean"||typeof body.notify_programs!=="boolean"||typeof body.notify_workouts!=="boolean"||!Array.isArray(days)||days.length>7||days.some(d=>!Number.isInteger(d)||d<1||d>7)||typeof time!=="string"||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)||typeof tz!=="string"||tz.length>80||!(/^[A-Za-z0-9_+/-]+$/.test(tz)))return json({error:"invalid_settings"},400);
  try{new Intl.DateTimeFormat("en",{timeZone:tz}).format()}catch{return json({error:"invalid_timezone"},400)}
  const own=body.notify_own_workouts===undefined?l.notify_own_workouts:body.notify_own_workouts;
  const recovery=body.notify_recovery===undefined?l.notify_recovery:body.notify_recovery;
  if(typeof own!=="boolean"||typeof recovery!=="boolean")return json({error:"invalid_settings"},400);
  const smart=body.smart_inactivity_enabled===undefined?l.smart_inactivity_enabled:body.smart_inactivity_enabled;
  const styles=body.tone_styles===undefined?l.tone_styles:body.tone_styles;
  if(styles!=null&&(!Array.isArray(styles)||styles.length<1||styles.length>4||!styles.every(s=>["friendly","irony","savage","neutral"].includes(s))))return json({error:"invalid_settings"},400);
  const tone=body.smart_inactivity_tone===undefined?l.smart_inactivity_tone:body.smart_inactivity_tone;
  const pause=body.smart_inactivity_paused_until===undefined?l.smart_inactivity_paused_until:body.smart_inactivity_paused_until;
  if(typeof smart!=="boolean"||!["humor","neutral","friendly","irony","savage","mix"].includes(tone)||(pause!==null&&(typeof pause!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(pause)||!Number.isFinite(Date.parse(pause))||new Date(pause).toISOString().slice(0,10)!==pause)))return json({error:"invalid_settings"},400);
  const prefs={};for(const k of ["notify_morning","notify_weekly_checkin","notify_weight","notify_achievements","notify_coach_morning","notify_coach_evening"]){if(body[k]!==undefined&&typeof body[k]!=="boolean")return json({error:"invalid_settings"},400);prefs[k]=body[k]??l[k]??true;}
  if(body.notify_weekly_recap!==undefined&&typeof body.notify_weekly_recap!=="boolean")return json({error:"invalid_settings"},400);
  prefs.notify_weekly_recap=body.notify_weekly_recap??l.notify_weekly_recap??l.notify_own_workouts;
  const since=smart&&body.notification_enabled?(l.smart_inactivity_enabled&&l.notification_enabled&&l.smart_inactivity_since?l.smart_inactivity_since:new Date().toISOString()):null;
  const r=await links().update({notification_enabled:body.notification_enabled,notify_programs:body.notify_programs,notify_workouts:body.notify_workouts,reminder_days:[...new Set(days)],reminder_time:time,reminder_tz:tz,smart_inactivity_enabled:smart,smart_inactivity_since:since,smart_inactivity_tone:tone,tone_styles:styles==null?null:[...new Set(styles)],smart_inactivity_paused_until:pause,notify_own_workouts:own,notify_recovery:recovery,...prefs}).eq("user_id",user.id).select(columns).single();
  if(r.error)throw Error("settings_failed");return json(safe(r.data));
 }
 if(action==="test"){
  const l=await current(user.id);if(!l?.notification_enabled)return json({error:"notifications_disabled"},409);
  const minute=Math.floor(Date.now()/60000);
  const r=await admin.from("unvrsl_telegram_outbox").insert({recipient:user.id,event_key:(body.completion===true?"test:completion:":body.smart===true?"test:smart:":"test:")+minute,kind:"reminder"});
  if(r.error&&r.error.code!=="23505")throw Error("test_failed");return json({ok:true,queued:true});
 }
 const proof=await validate(body.initData,token);if(!proof)return json({error:"invalid_telegram_proof"},401);
 const redeem=async()=>{const r=await admin.from("unvrsl_telegram_replays").insert({proof_hash:proof.hash,expires_at:proof.expires_at});if(r.error&&r.error.code==="23505")return false;if(r.error)throw Error("proof_store_failed");return true};
 if(action==="link"){
  if(body.consent!==true)return json({error:"consent_required"},400);
  if(!user.email||!user.email_confirmed_at||user.is_anonymous)return json({error:"email_verification_required"},403);
  const existing=await current(user.id);
  if(existing)return existing.telegram_id==proof.telegram_id?json(safe(existing)):json({error:"already_linked"},409);
  if(!await redeem())return json({error:"proof_used"},409);
  const r=await links().insert({user_id:user.id,telegram_id:proof.telegram_id}).select(columns).single();
  if(r.error?.code==="23505")return json({error:"link_conflict"},409);
  if(r.error)throw Error("link_failed");return json(safe(r.data));
 }
 const l=await links().select("user_id").eq("telegram_id",proof.telegram_id).maybeSingle();
 if(l.error)throw Error("lookup_failed");if(!l.data)return json({error:"not_linked"},409);
 const uid=l.data.user_id;
 const u=await admin.auth.admin.getUserById(uid);
 if(u.error||!u.data?.user?.email||!u.data.user.email_confirmed_at||u.data.user.is_anonymous||u.data.user.banned_until&&Date.parse(u.data.user.banned_until)>Date.now())return json({error:"account_unavailable"},403);
 const factors=await admin.auth.admin.mfa.listFactors({userId:uid});
 if(factors.error||!Array.isArray(factors.data?.factors)||factors.data.factors.some(f=>f.status==="verified"))return json({error:"use_normal_login"},403);
 if(!await redeem())return json({error:"proof_used"},409);
 const link=await admin.auth.admin.generateLink({type:"magiclink",email:u.data.user.email});
 if(link.error||link.data?.user?.id!==uid||!link.data?.properties?.hashed_token)return json({error:"session_failed"},502);
 const session=await anon.auth.verifyOtp({token_hash:link.data.properties.hashed_token,type:"email"});
 if(session.error||session.data?.user?.id!==uid||!session.data?.session?.refresh_token)return json({error:"session_failed"},502);
 // Recheck identity after issuing the session; never return a token for a replaced link.
 const check=await current(uid);
 if(!check||check.telegram_id!=proof.telegram_id)return json({error:"not_linked"},409);
 return json({ok:true,access_token:session.data.session.access_token,refresh_token:session.data.session.refresh_token});
 }catch{return json({error:"telegram_service_error"},500)}
}
Deno.serve(req=>{if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!service||!anon||!token)return json({error:"configuration_required"},503);return handler(req,createClient(url,service,opts),createClient(url,anon,opts),token)});
