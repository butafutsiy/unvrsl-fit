create table if not exists public.unvrsl_telegram_phrase_history (
 recipient bigint not null,
 event_key text not null check(length(event_key) between 1 and 200),
 phrase_group text not null check(length(phrase_group) between 1 and 100),
 phrase text not null check(length(phrase) between 1 and 500),
 selected_at timestamptz not null default clock_timestamp(),
 primary key(recipient,event_key,phrase_group)
);
alter table public.unvrsl_telegram_phrase_history enable row level security;
revoke all on public.unvrsl_telegram_phrase_history from public,anon,authenticated;
grant select,insert,delete on public.unvrsl_telegram_phrase_history to service_role;
create index if not exists unvrsl_telegram_phrase_history_lookup on public.unvrsl_telegram_phrase_history(recipient,phrase,selected_at desc);
create or replace function public.unvrsl_pick_telegram_phrase_v709(p_recipient bigint,p_event text,p_group text,p_pool text[])
returns text language plpgsql volatile security invoker set search_path='' as $$
declare chosen text;
begin
 if p_recipient is null or p_event is null or p_group is null or coalesce(cardinality(p_pool),0) not between 1 and 500 then raise exception 'invalid phrase request'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unvrsl-copy:'||p_recipient::text,0));
 select h.phrase into chosen from public.unvrsl_telegram_phrase_history h where h.recipient=p_recipient and h.event_key=p_event and h.phrase_group=p_group;
 if found then return chosen;end if;
 select p.phrase into chosen from (select distinct x as phrase from unnest(p_pool) x where length(x) between 1 and 500) p
 left join lateral (select max(h.selected_at) last_used from public.unvrsl_telegram_phrase_history h where h.recipient=p_recipient and h.phrase=p.phrase) h on true
 order by h.last_used nulls first,random() limit 1;
 if chosen is null then raise exception 'empty phrase pool';end if;
 insert into public.unvrsl_telegram_phrase_history(recipient,event_key,phrase_group,phrase) values(p_recipient,p_event,p_group,chosen);
 return chosen;
end $$;
revoke all on function public.unvrsl_pick_telegram_phrase_v709(bigint,text,text,text[]) from public,anon,authenticated;
grant execute on function public.unvrsl_pick_telegram_phrase_v709(bigint,text,text,text[]) to service_role;
