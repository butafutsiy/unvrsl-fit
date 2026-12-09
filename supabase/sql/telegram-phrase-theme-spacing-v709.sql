CREATE OR REPLACE FUNCTION public.unvrsl_pick_telegram_phrase_v709(p_recipient bigint, p_event text, p_group text, p_pool text[])
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare chosen text;
begin
 if p_recipient is null or p_event is null or p_group is null or coalesce(cardinality(p_pool),0) not between 1 and 500 then raise exception 'invalid phrase request'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unvrsl-copy:'||p_recipient::text,0));
 select h.phrase into chosen from public.unvrsl_telegram_phrase_history h where h.recipient=p_recipient and h.event_key=p_event and h.phrase_group=p_group;
 if found then return chosen;end if;
 with pool as (
  select distinct x as phrase, case
 when lower(x) ~ 'жд[ие] меня|найтись|потерял[аио]сь' then 'search'
 when lower(x) ~ 'сериал|нетфликс|netflix|сезон|эпизод|титр|кин[оа]|режисс[её]р|сценар|серия|премьер|спин-офф' then 'cinema'
 when lower(x) ~ 'диван|кресло' then 'sofa'
 when lower(x) ~ 'архив|музей|археолог|истори[як]|древн|мемуар|летопис' then 'archive'
 when lower(x) ~ 'собеседован|ваканси|рабочий день|смен[ау]|удал[её]нн|заявлени|бухгалтер|отдел|служб[ау]|начальств|отч[её]т' then 'office'
 when lower(x) ~ 'гравитац|сил[аеу] тяжести' then 'gravity'
 when lower(x) ~ 'гантел' then 'dumbbell'
 when lower(x) ~ 'штанг|желез[оау]|блин[ыаов]' then 'iron'
 when lower(x) ~ 'весы|весов|весами' then 'scale'
 when lower(x) ~ 'сантиметр|лента|лент[ыу]' then 'tape'
 when lower(x) ~ 'бот|алгоритм|404|синхронизац|уведомлен|обновил страницу' then 'bot'
 when lower(x) ~ 'журнал|график|статистик|цифр' then 'journal'
 when lower(x) ~ 'тренер' then 'trainer'
 else '' end as theme from unnest(p_pool) x where length(x) between 1 and 500
 ), recent as (
  select h.phrase x from public.unvrsl_telegram_phrase_history h where h.recipient=p_recipient order by h.selected_at desc limit 3
 ), recent_themes as (
  select distinct case
 when lower(x) ~ 'жд[ие] меня|найтись|потерял[аио]сь' then 'search'
 when lower(x) ~ 'сериал|нетфликс|netflix|сезон|эпизод|титр|кин[оа]|режисс[её]р|сценар|серия|премьер|спин-офф' then 'cinema'
 when lower(x) ~ 'диван|кресло' then 'sofa'
 when lower(x) ~ 'архив|музей|археолог|истори[як]|древн|мемуар|летопис' then 'archive'
 when lower(x) ~ 'собеседован|ваканси|рабочий день|смен[ау]|удал[её]нн|заявлени|бухгалтер|отдел|служб[ау]|начальств|отч[её]т' then 'office'
 when lower(x) ~ 'гравитац|сил[аеу] тяжести' then 'gravity'
 when lower(x) ~ 'гантел' then 'dumbbell'
 when lower(x) ~ 'штанг|желез[оау]|блин[ыаов]' then 'iron'
 when lower(x) ~ 'весы|весов|весами' then 'scale'
 when lower(x) ~ 'сантиметр|лента|лент[ыу]' then 'tape'
 when lower(x) ~ 'бот|алгоритм|404|синхронизац|уведомлен|обновил страницу' then 'bot'
 when lower(x) ~ 'журнал|график|статистик|цифр' then 'journal'
 when lower(x) ~ 'тренер' then 'trainer'
 else '' end as theme from recent
 )
 select p.phrase into chosen from pool p
 left join lateral (select max(h.selected_at) last_used from public.unvrsl_telegram_phrase_history h where h.recipient=p_recipient and h.phrase=p.phrase) h on true
 order by (h.last_used is not null),case when p.theme<>'' and exists(select 1 from recent_themes r where r.theme=p.theme) then 1 else 0 end,h.last_used nulls first,random() limit 1;
 if chosen is null then raise exception 'empty phrase pool';end if;
 insert into public.unvrsl_telegram_phrase_history(recipient,event_key,phrase_group,phrase) values(p_recipient,p_event,p_group,chosen);
 return chosen;
end $function$
