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
// Existing access RPC must have authorized this exact cabinet before enriching its response.
async function withTrainerContact(admin,envelope,access,bot){
 if(!envelope?.data)return envelope;
 try{
  let q=admin.from(access.website?"offline_progress_website_links":"offline_progress_view_links").select("trainer_id,offline_client_id").is("revoked_at",null).gt("expires_at",new Date().toISOString());
  if(access.hash)q=q.eq("token_hash",access.hash);else q=q.eq("id",access.id);
  if(!access.website)q=q.eq("telegram_id",access.tg);
  const link=await q.maybeSingle();
  if(link.error||!link.data)return envelope;
  const {trainer_id,offline_client_id}=link.data;
  const client=await admin.from("offline_clients").select("id").eq("trainer_id",trainer_id).eq("id",offline_client_id).is("archived_at",null).maybeSingle();
  if(client.error||!client.data)return envelope;
  envelope.data.trainerTelegram=await trainerUsername(admin,trainer_id,bot);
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
  return json({username:await trainerUsername(admin,id,bot)});
 }
 if(b?.action==="web_read"){
  if(typeof b.token!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(b.token))return json({error:"link_invalid"},404);
  const hash=hex(await crypto.subtle.digest("SHA-256",enc.encode(b.token)));
  const r=await admin.rpc("unvrsl_offline_website_read",{p_hash:hash});
  if(r.error)return json({error:"service_unavailable"},503);
  return r.data?json(await withTrainerContact(admin,r.data,{website:true,hash},bot)):json({error:"link_invalid"},404);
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
  return r.data?json(await withTrainerContact(admin,r.data,{hash,id,tg:proof.telegram_id},bot)):json({error:"link_invalid"},404);
 }
 const result=await admin.rpc("unvrsl_offline_view_access",{p_hash:hash,p_id:id,p_tg:proof.telegram_id,p_action:b.action,p_notify:b.notify===true});
 if(result.error)return json({error:"service_unavailable"},503);
 if(!result.data)return json({error:"link_invalid"},404);
 return json(await withTrainerContact(admin,result.data,{hash,id,tg:proof.telegram_id},bot));
 }catch{return json({error:"service_unavailable"},503)}
}
Deno.serve(req=>{const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!key||!token)return json({error:"configuration_required"},503);return handler(req,createClient(url,key,opts),token)});
