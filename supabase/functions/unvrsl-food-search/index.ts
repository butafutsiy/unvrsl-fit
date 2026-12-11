// Read-only proxy for public product data. Caller credentials never leave UNVRSL.
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const origin="https://butafutsiy.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:cors});
const enc=new TextEncoder();
const fields="code,product_name,product_name_ru,brands,nutriments,nutrition_data_per,serving_size,quantity,categories_tags,countries_tags";
const cache=new Map<string,{at:number,data:unknown}>();
const pending=new Map<string,Promise<unknown>>();
const quotas=new Map<string,number[]>();
function take(key:string,limit:number){const now=Date.now();const list=(quotas.get(key)||[]).filter(t=>now-t<60000);if(list.length>=limit)return false;list.push(now);quotas.set(key,list);if(quotas.size>1000){for(const [k,v] of quotas)if(v.every(t=>now-t>=60000))quotas.delete(k);while(quotas.size>1000)quotas.delete(quotas.keys().next().value!);}return true}
async function hmac(key:string|ArrayBuffer,body:string){const k=await crypto.subtle.importKey("raw",typeof key==="string"?enc.encode(key):key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return crypto.subtle.sign("HMAC",k,enc.encode(body))}
async function telegram(raw:unknown){const token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!token||typeof raw!=="string"||raw.length<20||raw.length>16384)return null;const p=new URLSearchParams(raw),keys=[...p.keys()],hash=p.get("hash"),stamp=Number(p.get("auth_date")),now=Math.floor(Date.now()/1000);if(new Set(keys).size!==keys.length||!hash||!/^[a-f0-9]{64}$/.test(hash)||!Number.isSafeInteger(stamp)||stamp>now+30||now-stamp>3600)return null;const check=[...p.entries()].filter(([k])=>k!=="hash").sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");const computed=Array.from(new Uint8Array(await hmac(await hmac("WebAppData",token),check)),v=>v.toString(16).padStart(2,"0")).join("");let diff=0;for(let i=0;i<64;i++)diff|=computed.charCodeAt(i)^hash.charCodeAt(i);if(diff)return null;try{const u=JSON.parse(p.get("user")||"null");return Number.isSafeInteger(u?.id)&&u.id>0&&!u.is_bot?"tg:"+u.id:null}catch{return null}}
async function identity(req:Request,b:Record<string,unknown>){const auth=req.headers.get("authorization")||"",jwt=auth.match(/^Bearer ([A-Za-z0-9._-]+)$/i)?.[1];if(jwt){const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");if(url&&key){const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data,error}=await client.auth.getUser(jwt);if(!error&&data.user?.id)return "user:"+data.user.id;}}return telegram(b.initData)}
class SearchError extends Error{constructor(public status:number,message:string){super(message)}}
async function upstream(url:string,kind:string){if(!take("up:"+kind,kind==="search"?8:30))throw new SearchError(429,"База ограничила запросы. Повтори через минуту.");let response;try{response=await fetch(url,{headers:{"User-Agent":"UNVRSLFIT/730 (https://github.com/butafutsiy/unvrsl-fit)","Accept":"application/json"},signal:AbortSignal.timeout(7000),redirect:"error"})}catch{throw new SearchError(503,"База продуктов временно недоступна.")}if(!response.ok)throw new SearchError(response.status===429?429:503,response.status===429?"База ограничила запросы. Повтори через минуту.":"База продуктов временно недоступна.");try{return await response.json()}catch{throw new SearchError(503,"База вернула неожиданный ответ.")}}
async function lookup(q:string,page:number){if(/^\d{8,14}$/.test(q)){const d=await upstream("https://world.openfoodfacts.org/api/v2/product/"+q+"?"+new URLSearchParams({fields}),"product");return {products:d.status===0||!d.product?[]:[d.product],count:d.status===0||!d.product?0:1};}const modern=new URLSearchParams({q:q.replace(/[+!(){}\[\]^"~*?:\\/]/g," "),page_size:"20",page:String(page),fields,langs:"ru,en"});try{const d=await upstream("https://search.openfoodfacts.org/search?"+modern,"search");const rows=Array.isArray(d.hits)?d.hits.map((x:Record<string,unknown>)=>x._source||x):[];if(rows.length&&rows.some((x:Record<string,unknown>)=>x.code&&x.nutriments))return {products:rows,count:Number(d.count)||rows.length};}catch(e){if(e instanceof SearchError&&e.status===429)throw e}const p=new URLSearchParams({search_terms:q,action:"process",json:"1",page_size:"20",page:String(page),fields,lc:"ru",app_name:"UNVRSLFIT",app_version:"730"});const d=await upstream("https://world.openfoodfacts.org/cgi/search.pl?"+p,"search");if(!Array.isArray(d.products))throw new SearchError(503,"База вернула неожиданный ответ.");return {products:d.products,count:Number(d.count)||d.products.length}}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return json({error:"origin_not_allowed"},403);
 try{
  if(Number(req.headers.get("content-length")||0)>20000)return json({error:"request_too_large"},413);
  const raw=await req.text();if(raw.length>20000)return json({error:"request_too_large"},413);const b=JSON.parse(raw);
  if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"invalid_request"},400);
  const who=await identity(req,b);if(!who)return json({error:"authorization_required"},401);
  const q=typeof b.query==="string"?b.query.trim().replace(/\s+/g," "):"",page=Number(b.page??1);
  if(q.length<2||q.length>100||!Number.isInteger(page)||page<1||page>20)return json({error:"invalid_query"},400);
  if(!take(who,12))return json({error:"Слишком много запросов. Повтори через минуту."},429);
  const key=q.toLowerCase()+"|"+page,saved=cache.get(key);if(saved&&Date.now()-saved.at<3600000)return json(saved.data);
  let work=pending.get(key);if(!work){work=lookup(q,page);pending.set(key,work)}
  try{const data=await work;cache.set(key,{at:Date.now(),data});while(cache.size>200)cache.delete(cache.keys().next().value!);return json(data)}finally{pending.delete(key)}
 }catch(e){if(e instanceof SearchError)return json({error:e.message},e.status);return json({error:"Поиск временно недоступен."},503)}
});
