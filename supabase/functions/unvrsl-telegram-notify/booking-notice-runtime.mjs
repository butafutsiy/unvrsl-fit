// Booking/check-ins have their own bounded, service-role-only queue. Never send
// user-supplied chat IDs or check-in notes; resolve current links at delivery.
const table="unvrsl_booking_outbox_v877";
const now=()=>new Date().toISOString();
const validExpiry=v=>v==="infinity"||Date.parse(v)>Date.now();
const safeName=v=>String(v||"Клиент").replace(/[\r\n\t\u0000-\u001f]/g," ").slice(0,100);
const dateLabel=d=>String(d||"").split("-").reverse().join(".");
async function one(q){const r=await q.maybeSingle();if(r.error)throw Error("booking_notice_lookup_failed");return r.data}
export async function resolveBookingNotice(admin,row){
 let client=null;
 if(row.offline_client_id){
  client=await one(admin.from("offline_clients").select("id,display_name").eq("id",row.offline_client_id).eq("trainer_id",row.trainer_id).is("archived_at",null));
  if(!client)return null;
 }
 if(row.kind==="checkin_online"){
  const relation=await one(admin.from("trainer_clients").select("client_id").eq("trainer_id",row.trainer_id).eq("client_id",row.client_user_id).eq("status","active").is("archived_at",null));
  if(!relation)return null;
  client=await one(admin.from("profiles").select("display_name").eq("id",row.client_user_id));if(!client)return null;
 }
 let booking=null,slot="";
 if(row.kind.startsWith("booking_")){
  booking=await one(admin.from("unvrsl_bookings_v877").select("id,session_date,session_time,offline_client_id").eq("id",row.booking_id).eq("trainer_id",row.trainer_id).eq("offline_client_id",row.offline_client_id));
  if(!booking)return null;
  const journal=await one(admin.from("offline_journal_state_v786").select("payload").eq("trainer_id",row.trainer_id));
  const body=journal?.payload||{},r=(body.sessions||[]).find(x=>x.id===booking.id&&x.status==="planned"),c=(body.clients||[]).find(x=>x.id===r?.clientId);
  if(!r||!c||c.profileId!==booking.offline_client_id||r.date!==booking.session_date||r.time!==String(booking.session_time).slice(0,5)||(c.pauseFrom?c.pauseFrom<=r.date:c.paused))return null;
  slot=dateLabel(booking.session_date)+" в "+String(booking.session_time).slice(0,5)+" (Иркутск)";
  if(Date.parse(booking.session_date+"T"+String(booking.session_time).slice(0,5)+":00+08:00")<=Date.now())return null;
 }
 if(row.kind==="booking_client"||row.kind==="journal_client"){
  const l=await one(admin.from("offline_progress_view_links").select("id,telegram_id,notify_enabled,revoked_at,expires_at").eq("id",row.link_id).eq("trainer_id",row.trainer_id).eq("offline_client_id",row.offline_client_id));
  if(!l?.telegram_id||!l.notify_enabled||l.revoked_at||!validExpiry(l.expires_at))return null;
  if(row.kind==="journal_client"){
   const journal=await one(admin.from("offline_journal_state_v786").select("payload").eq("trainer_id",row.trainer_id));
   const payload=journal?.payload||{};
   const clients=new Map((payload.clients||[]).map(c=>[c.id,c]));
   const sessions=new Map((payload.sessions||[]).map(s=>[s.id,s]));
   const slots=(row.journal_sessions||[]).filter(slot=>{
    const current=sessions.get(slot.id),owner=clients.get(current?.clientId);
    return current?.status==="planned"&&owner?.profileId===row.offline_client_id
     &&current.date===slot.date&&current.time===slot.time
     &&!(owner.pauseFrom?owner.pauseFrom<=slot.date:owner.paused)
     &&Date.parse(slot.date+"T"+slot.time+":00+08:00")>Date.now();
   });
   if(!slots.length)return null;
   const limit=20;
   const label=s=>dateLabel(s.date)+" в "+s.time;
   const text=slots.length===1?"Тренер записал тебя на тренировку: "+label(slots[0])+" (Иркутск)."
    :"Тренер добавил тренировки (время Иркутска):\n"+slots.slice(0,limit).map(s=>"• "+label(s)).join("\n")
    +(slots.length>limit?"\nОстальные даты – в расписании.":"");
   return {chat:l.telegram_id,text,url:"https://t.me/unvrsl_fit_bot?startapp=ufpv_"+l.id.replace(/-/g,"")};
  }
  return {chat:l.telegram_id,text:"Запись подтверждена: "+slot+". Занятие появилось в расписании. Списание абонемента — после проведения.",url:"https://t.me/unvrsl_fit_bot?startapp=ufpv_"+l.id.replace(/-/g,"")};
 }
 const l=await one(admin.from("unvrsl_telegram_links").select("telegram_id,notification_enabled").eq("user_id",row.trainer_id));
 if(!l?.telegram_id||!l.notification_enabled||!client)return null;
 const text=row.kind==="booking_trainer"?safeName(client.display_name)+" записался(ась) на занятие "+slot+". Запись уже в журнале.":safeName(client.display_name)+" заполнил(а) еженедельный чек-ин. Открой профиль клиента в UNVRSL FIT.";
 return {chat:l.telegram_id,text,url:"https://t.me/unvrsl_fit_bot?startapp"};
}
export async function bookingCheckinDispatch(admin,token,request){
 const out=()=>admin.from(table),stamp=now();
 const pending=await out().select("id,event_key,kind,trainer_id,offline_client_id,client_user_id,booking_id,link_id,attempts,expires_at").eq("status","pending").lte("next_attempt_at",stamp).order("created_at").limit(15);
 if(pending.error)return {sent:0,skipped:0,failed:1};
 let sent=0,skipped=0,failed=0;
 for(const row of pending.data||[]){
  const claim=await out().update({status:"claimed",attempts:(row.attempts||0)+1,finished_at:now()}).eq("id",row.id).eq("status","pending").select("id").maybeSingle();
  if(claim.error||!claim.data)continue;
  const finish=status=>out().update({status,finished_at:now()}).eq("id",row.id).eq("status","claimed");
  try{
   if(!validExpiry(row.expires_at)){await finish("skipped");skipped++;continue}
   if(row.kind==="journal_client"){
    const details=await one(out().select("journal_sessions").eq("id",row.id));
    row.journal_sessions=details?.journal_sessions;
   }
   const recipient=await resolveBookingNotice(admin,row);
   if(!recipient){await finish("skipped");skipped++;continue}
   const r=await request("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:recipient.chat,text:recipient.text,reply_markup:{inline_keyboard:[[{text:"Открыть UNVRSL FIT",url:recipient.url}]]}}),signal:AbortSignal.timeout(4500)});
   const result=await r.json();
   if(r.status===429&&result.ok===false&&row.attempts<2){const wait=Math.min(900,Math.max(30,Number(result.parameters?.retry_after)||60));
    await out().update({status:"pending",next_attempt_at:new Date(Date.now()+wait*1000).toISOString(),finished_at:null}).eq("id",row.id).eq("status","claimed");continue}
   if(!r.ok||result.ok!==true){await finish("failed");failed++;continue}
   await finish("sent");sent++;
  }catch{ // Ambiguous network outcome: do not auto-resend a possibly delivered message.
   await finish("failed");failed++;
  }
 }
 return {sent,skipped,failed};
}