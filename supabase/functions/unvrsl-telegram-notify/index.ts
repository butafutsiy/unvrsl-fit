import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const app="https://butafutsiy.github.io/unvrsl-fit/?telegram=1";
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const equal=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const messages={assigned:"Тренер назначил тебе новую тренировочную программу.",updated:"Тренер обновил твою тренировочную программу.",workout:"Клиент завершил тренировку. Результаты доступны в приложении.",reminder:"Сегодня у тебя запланирована тренировка.",test:"Тестовое уведомление. Telegram успешно подключён."};
async function dispatch(req,admin,token,request=fetch){
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!token)return json({error:"configuration_required"},503);
 const supplied=req.headers.get("x-unvrsl-dispatch-secret");
 if(!supplied||!/^[a-f0-9]{64}$/.test(supplied))return json({error:"unauthorized"},401);
 const config=await admin.from("unvrsl_telegram_worker_config").select("dispatch_secret").eq("singleton",true).single();
 if(config.error||!equal(supplied,config.data?.dispatch_secret))return json({error:"unauthorized"},401);
 const out=()=>admin.from("unvrsl_telegram_outbox");
 const now=()=>new Date().toISOString();
 const pending=await out().select("id,recipient,event_key,kind").eq("status","pending").order("created_at",{ascending:true}).limit(20);
 if(pending.error)return json({error:"queue_failed"},500);
 let sent=0,skipped=0,failed=0;
 for(const row of pending.data||[]){
  const claim=await out().update({status:"claimed",finished_at:now()}).eq("id",row.id).eq("status","pending").select("id").maybeSingle();
  if(claim.error||!claim.data)continue;
  const finish=async status=>{await out().update({status,finished_at:now()}).eq("id",row.id).eq("status","claimed")};
  try{
   const link=await admin.from("unvrsl_telegram_links").select("telegram_id,notification_enabled,notify_programs,notify_workouts,reminder_days").eq("user_id",row.recipient).maybeSingle();
   if(link.error)throw Error("link_query_failed");
   const l=link.data,test=row.event_key.startsWith("test:");
   if(!l?.notification_enabled||((row.kind==="assigned"||row.kind==="updated")&&!l.notify_programs)||(row.kind==="workout"&&!l.notify_workouts)||(row.kind==="reminder"&&!test&&!l.reminder_days?.length)){await finish("skipped");skipped++;continue}
   const recent=await out().select("id",{count:"exact",head:true}).eq("recipient",row.recipient).eq("status","sent").gte("finished_at",new Date(Date.now()-300000).toISOString());
   if(recent.error)throw Error("rate_limit_query_failed");
   if((recent.count||0)>=5){await finish("skipped");skipped++;continue}
   const message=test?messages.test:messages[row.kind];if(!message){await finish("skipped");skipped++;continue}
   const response=await request("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:l.telegram_id,text:"UNVRSL FIT\n\n"+message,reply_markup:{inline_keyboard:[[{text:"Открыть UNVRSL FIT",web_app:{url:app}}]]}}),signal:AbortSignal.timeout(4500)});
   const result=await response.json();
   if(!response.ok||result.ok!==true){await finish("failed");failed++;continue}
   await finish("sent");sent++;
  }catch{await finish("failed");failed++}
 }
 return json({ok:true,sent,skipped,failed});
}
Deno.serve(async req=>{const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!key)return json({error:"configuration_required"},503);return dispatch(req,createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}),token)});
