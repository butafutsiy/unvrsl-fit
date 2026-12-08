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
const codes={AUTH_REQUIRED:401,TRAINER_ACCESS_REQUIRED:403,OWNER_REQUIRED:403,INVITE_INVALID:409,OWN_INVITE:409,CONSENT_REQUIRED:400,INVALID_TELEGRAM_PROOF:401,ALREADY_LINKED:409,LINK_CONFLICT:409,PROOF_USED:409,ALREADY_ACCEPTED:409,TRAINER_ALREADY_ACTIVE:409,INVITE_NOT_REVOCABLE:409,INVITE_RATE_LIMIT:429,INVALID_KIND:400,PROFILE_REQUIRED:409};
async function handler(req,admin,token){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!token)return json({error:"configuration_required"},503);
 try{
 const jwt=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(!jwt)return json({error:"auth_required"},401);
 const u=await admin.auth.getUser(jwt);
 if(u.error||!u.data?.user?.id||!u.data.user.email_confirmed_at||u.data.user.is_anonymous)return json({error:"auth_required"},401);
 let b;try{b=await req.json()}catch{return json({error:"invalid_json"},400)}
 if(!b||!["capabilities","issue","list","revoke","preview","accept"].includes(b.action))return json({error:"invalid_action"},400);
 const args={p_actor:u.data.user.id,p_action:b.action};
 if(b.action==="issue"){if(!["client","trainer"].includes(b.kind))return json({error:"invalid_kind"},400);args.p_kind=b.kind}
 if(b.action==="revoke"){if(typeof b.id!=="string"||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.id)))return json({error:"invalid_invite_id"},400);args.p_invite_id=b.id}
 if(b.action==="preview"||b.action==="accept"){if(typeof b.token!=="string"||!/^uf[ct]_[a-f0-9]{48}$/.test(b.token))return json({error:"invite_invalid"},400);args.p_token=b.token}
 if(b.action==="accept"){
  if(b.consent!==true)return json({error:"consent_required"},400);
  const proof=await validate(b.initData,token);
  if(!proof||proof.start_param!==b.token)return json({error:"invalid_telegram_proof"},401);
  Object.assign(args,{p_tg_id:proof.telegram_id,p_proof_hash:proof.hash,p_proof_expires:proof.expires_at,p_consent:true});
 }
 const r=await admin.rpc("unvrsl_manage_telegram_invite",args);
 if(r.error){const code=String(r.error.message||"");return json({error:codes[code]?code.toLowerCase():"invite_service_error"},codes[code]||500)}
 return json(r.data);
 }catch{return json({error:"invite_service_error"},500)}
}
Deno.serve(req=>{if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!service||!token)return json({error:"configuration_required"},503);return handler(req,createClient(url,service,opts),token)});
