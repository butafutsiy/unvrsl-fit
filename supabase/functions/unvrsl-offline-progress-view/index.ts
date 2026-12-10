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

// Only attach schedule data after the existing access RPC has authorized this exact link.
// No trainer identifiers, financial events, notes or other clients are exposed.
async function withActivityLevel(admin,envelope,access){
 if(!envelope?.data)return envelope;
 try{
  const iso=new Date().toISOString();
  let q=admin.from(access.website?"offline_progress_website_links":"offline_progress_view_links").select("trainer_id,offline_client_id").is("revoked_at",null).gt("expires_at",iso);
  if(access.hash)q=q.eq("token_hash",access.hash);else q=q.eq("id",access.id);
  if(!access.website)q=q.eq("telegram_id",access.tg);
  const link=await q.maybeSingle();
  if(link.error||!link.data)return envelope;
  const {trainer_id,offline_client_id}=link.data;
  const client=await admin.from("offline_clients").select("id").eq("trainer_id",trainer_id).eq("id",offline_client_id).is("archived_at",null).maybeSingle();
  if(client.error||!client.data)return envelope;
  const localDay=value=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Irkutsk",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
  const today=localDay(iso),date=new Date(today+"T12:00:00Z");
  const shift=(d,n)=>{const a=new Date(d);a.setUTCDate(a.getUTCDate()+n);return a};
  const key=d=>d.toISOString().slice(0,10),monday=shift(date,-((date.getUTCDay()+6)%7)),from=key(shift(monday,-7*104));
  const completed=new Set();
  for(let offset=0;;offset+=500){
   if(offset>=10000)return envelope;
   const r=await admin.from("offline_session_events").select("id,session_date").eq("trainer_id",trainer_id).eq("offline_client_id",offline_client_id).eq("event_type","completed").lte("session_date",today).order("id").range(offset,offset+499);
   if(r.error)return envelope;
   for(const event of r.data||[])completed.add(event.session_date);
   if((r.data||[]).length<500)break;
  }
  const slots=await admin.from("offline_weekly_slots").select("id,weekday,created_at,updated_at,is_active").eq("trainer_id",trainer_id).eq("offline_client_id",offline_client_id);
  if(slots.error)return envelope;
  const all=slots.data||[],active=all.filter(x=>x.is_active),ids=all.map(x=>x.id);
  const knownFrom=all.map(x=>localDay(x.updated_at||x.created_at)).sort().at(-1)||today;
  let exceptions=[];
  if(ids.length){
   const r=await admin.from("offline_schedule_exceptions").select("schedule_slot_id,original_date,exception_type,new_date").eq("trainer_id",trainer_id).in("schedule_slot_id",ids).or("original_date.gte."+from+",new_date.gte."+from).limit(1000);
   if(r.error||r.data?.length>=1000)return envelope;exceptions=r.data||[];
  }
  const blocked=new Set(exceptions.map(x=>x.schedule_slot_id+"|"+x.original_date)),planned=new Set();
  for(let d=new Date(from+"T12:00:00Z");d<=shift(monday,6);d=shift(d,1)){
   const k=key(d),weekday=(d.getUTCDay()+6)%7+1;
   // A recurring slot cannot prove a historical plan before its latest change.
   if(k<knownFrom)continue;
   if(active.some(s=>s.weekday===weekday&&!blocked.has(s.id+"|"+k)))planned.add(k);
  }
  for(const x of exceptions)if(x.exception_type==="move"&&x.new_date>=knownFrom&&x.new_date<=key(shift(monday,6))&&active.some(s=>s.id===x.schedule_slot_id))planned.add(x.new_date);
  envelope.data.activityLevel={completed:[...completed],planned:[...planned],today,historyKnown:knownFrom<=key(monday)};
 }catch(error){console.warn("offline_level_unavailable");}
 return envelope;
}

async function handler(req,admin,bot){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 try{
 const b=await req.json();
 if(b?.action==="web_read"){
  if(typeof b.token!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(b.token))return json({error:"link_invalid"},404);
  const hash=hex(await crypto.subtle.digest("SHA-256",enc.encode(b.token)));
  const r=await admin.rpc("unvrsl_offline_website_read",{p_hash:hash});
  if(r.error)return json({error:"service_unavailable"},503);
  return r.data?json(await withActivityLevel(admin,r.data,{website:true,hash})):json({error:"link_invalid"},404);
 }
 if(!["read","activate","settings","submit","feedback_read","feedback_submit"].includes(b?.action))return json({error:"invalid_action"},400);
 const proof=await validate(b.initData,bot);
 if(!proof||proof.start_param!==b.launch)return json({error:"invalid_telegram_proof"},401);
 if(b.action==="activate"&&b.consent!==true)return json({error:"consent_required"},400);
 let hash=null,id=null;
 if(/^ufp_[A-Za-z0-9_-]{43}$/.test(b.launch))hash=hex(await crypto.subtle.digest("SHA-256",enc.encode(b.launch.slice(4))));
 else if(/^ufpv_[a-f0-9]{32}$/.test(b.launch)){const x=b.launch.slice(5);id=x.slice(0,8)+"-"+x.slice(8,12)+"-"+x.slice(12,16)+"-"+x.slice(16,20)+"-"+x.slice(20)}
 else return json({error:"link_invalid"},404);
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
  return r.data?json(await withActivityLevel(admin,r.data,{hash,id,tg:proof.telegram_id})):json({error:"link_invalid"},404);
 }
 const result=await admin.rpc("unvrsl_offline_view_access",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_action:b.action,p_notify:b.notify===true});
 if(result.error)return json({error:"service_unavailable"},503);
 if(!result.data)return json({error:"link_invalid"},404);
 return json(await withActivityLevel(admin,result.data,{hash,id,tg:proof.telegram_id}));
 }catch{return json({error:"service_unavailable"},503)}
}
Deno.serve(req=>{const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!key||!token)return json({error:"configuration_required"},503);return handler(req,createClient(url,key,opts),token)});
