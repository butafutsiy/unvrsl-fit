import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const app="https://butafutsiy.github.io/unvrsl-fit/?telegram=1";
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const equal=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const messages={assigned:"Тренер назначил тебе новую тренировочную программу.",updated:"Тренер обновил твою тренировочную программу.",workout:"Клиент завершил тренировку. Результаты доступны в приложении.",reminder:"Сегодня у тебя запланирована тренировка.",test:"Тестовое уведомление. Telegram успешно подключён."};
const jokes={"3":["В журнале тишина. Восстановление идёт по плану или план уже восстанавливается от тебя?","Гантели на месте. Гравитация тоже. Проверил лично.","Твоя программа передаёт привет. Без претензий. Пока.","Тренировочный журнал выглядит подозрительно отдохнувшим.","Отдыхать умеешь. Теперь проверим вторую половину плана?","Бот обнаружил свободное место между тренировками. Очень свободное."],"5":["Гантели интересуются, с кем ты теперь проводишь время.","Я проверил: железо не исчезло. Можем продолжать эксперимент.","Журнал настолько тихий, что я слышу, как остывают блины.","Твоя программа всё ещё в сети. Не оставляй её на прочитанном.","План тренировок попросил уточнить, план ли он вообще.","Судя по журналу, режим экономии энергии работает великолепно."],"7":["Железо уже собирается выставить статус «в активном поиске».","У нас тут новая неделя. Старая тренировку так и не дождалась.","Гантели подали заявление на удалённую работу.","Я начинаю подозревать, что ты тренируешь навык исчезновения из журнала.","В журнале тишина. Даже сверчки взяли выходной.","Тренировочная программа попросила не удалять её номер."],"10":["Я начал составлять тренировочную программу для дивана. График у него стабильный.","Последняя запись в журнале становится историческим документом.","Мой алгоритм уже предлагает искать тебя в разделе «архив».","Тренировочный план открыл вакансию: нужен человек. Опыт не обязателен.","Судя по журналу, упражнение «отложить на завтра» освоено идеально.","План тренировок ещё надеется на камбэк. Очень оптимистичный файл."],"14":["Это уже не разгрузочная неделя, это второй сезон сериала.","Тренировочный журнал готовится к открытию музея.","Гантели попросили фото, чтобы вспомнить, как выглядит человек.","Я хотел прислать статистику прогресса. Получилось современное искусство: пустое пространство.","Твоя программа заказала табличку «Скоро открытие».","Последняя запись пережила смену календарной страницы. Не дадим ей стать памятником?"],"21":["Не хочу драматизировать, но мы с твоей программой начинаем жить раздельно.","У программы есть вопрос: мы на паузе или это спин-офф?","Бот уже выучил слово «неопределённость». Может, пора обновить журнал?","Гантели перестали задавать вопросы. Вот это уже драматургия.","План тренировки стал очень терпеливым. Практически философом.","Я всё ещё верю в камбэк. У каждой хорошей истории он есть."],"30":["Я всё ещё здесь. Немного постарел. Ухожу в режим тишины, пока ты не вернёшься.","Финал сезона. Следующий эпизод начнётся, когда в журнале появится тренировка.","Программа ушла в отпуск. Вернётся вместе с тобой.","Последнее сообщение от бота на эту паузу. Камбэк всегда открыт.","Гантели согласились ждать без ежедневных писем. До встречи в зале.","Я выключаю драматическую музыку. Когда будешь готов, журнал на месте."]};
const starters=["Программа загружена. Железо готово. Осталось появление главного героя.","В журнале пока ни одной тренировки. Дебютный эпизод ждёт своего часа.","Первая запись ещё не появилась. Давай познакомим журнал с реальностью.","Твоя тренировочная история пока состоит из титульного листа.","У этого сериала ещё нет первой серии. Начнём, когда будешь готов?"];
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function smartMessage(key,tone,recipient){
 const parts=key.split(":");const stage=Number(parts[4]);if(parts.length!==5||parts[0]!=="inactivity"||!jokes[stage])return null;
 if(tone==="neutral")return stage===30?"В журнале давно нет тренировок. Напоминания будут на паузе до следующей записи.":"В журнале пока нет новых тренировок. Если готов, продолжи программу или внеси выполненное занятие.";
 if(stage===30)return jokes[30][hash(key+recipient)%jokes[30].length];
 const pool=parts[3]==="start"?starters:jokes[stage];return pool[hash(key+recipient)%pool.length];
}
async function dispatch(req,admin,token,request=fetch){
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!token)return json({error:"configuration_required"},503);
 const supplied=req.headers.get("x-unvrsl-dispatch-secret");
 if(!supplied||!/^[a-f0-9]{64}$/.test(supplied))return json({error:"unauthorized"},401);
 const config=await admin.from("unvrsl_telegram_worker_config").select("dispatch_secret").eq("singleton",true).single();
 if(config.error||!equal(supplied,config.data?.dispatch_secret))return json({error:"unauthorized"},401);
 if(new Date().getUTCMinutes()%5===0){
  const enqueue=await admin.rpc("unvrsl_enqueue_inactivity_notifications");
  if(enqueue.error)console.warn("inactivity_enqueue_failed",enqueue.error.code);
 }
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
   const link=await admin.from("unvrsl_telegram_links").select("telegram_id,notification_enabled,notify_programs,notify_workouts,reminder_days,smart_inactivity_enabled,smart_inactivity_tone").eq("user_id",row.recipient).maybeSingle();
   if(link.error)throw Error("link_query_failed");
   const l=link.data,test=row.event_key.startsWith("test:");
   if(!l?.notification_enabled||((row.kind==="assigned"||row.kind==="updated")&&!l.notify_programs)||(row.kind==="workout"&&!l.notify_workouts)||(row.kind==="reminder"&&!test&&!l.reminder_days?.length)){await finish("skipped");skipped++;continue}
   const recent=await out().select("id",{count:"exact",head:true}).eq("recipient",row.recipient).eq("status","sent").gte("finished_at",new Date(Date.now()-300000).toISOString());
   if(recent.error)throw Error("rate_limit_query_failed");
   if((recent.count||0)>=5){await finish("skipped");skipped++;continue}
   if(row.kind==="inactivity"){
    if(!l.smart_inactivity_enabled){await finish("skipped");skipped++;continue}
    const valid=await admin.rpc("unvrsl_inactivity_event_valid",{p_recipient:row.recipient,p_event_key:row.event_key});
    if(valid.error)throw Error("inactivity_validation_failed");
    if(valid.data!==true){await finish("skipped");skipped++;continue}
   }
   const message=test?messages.test:row.kind==="inactivity"?smartMessage(row.event_key,l.smart_inactivity_tone,row.recipient):messages[row.kind];if(!message){await finish("skipped");skipped++;continue}
   const response=await request("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:l.telegram_id,text:"UNVRSL FIT\n\n"+message,reply_markup:{inline_keyboard:[[{text:row.kind==="inactivity"?"Открыть тренировочный журнал":"Открыть UNVRSL FIT",web_app:{url:app}}]]}}),signal:AbortSignal.timeout(4500)});
   const result=await response.json();
   if(!response.ok||result.ok!==true){await finish("failed");failed++;continue}
   await finish("sent");sent++;
  }catch{await finish("failed");failed++}
 }
 return json({ok:true,sent,skipped,failed});
}
Deno.serve(async req=>{const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),token=Deno.env.get("TELEGRAM_BOT_TOKEN");if(!url||!key)return json({error:"configuration_required"},503);return dispatch(req,createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}),token)});
