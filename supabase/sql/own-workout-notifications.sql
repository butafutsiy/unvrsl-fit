-- Own-workout Telegram congratulations, independent opt-in; no backfill.
alter table public.unvrsl_telegram_links add column if not exists notify_own_workouts boolean not null default false;
alter table public.unvrsl_telegram_outbox drop constraint if exists unvrsl_telegram_outbox_kind_check;
alter table public.unvrsl_telegram_outbox add constraint unvrsl_telegram_outbox_kind_check check (kind in ('assigned','updated','workout','reminder','inactivity','workout_self'));
create or replace function unvrsl_tg_private.enqueue_own_workout()
returns trigger language plpgsql security definer set search_path='' as $$
declare ended_ms numeric;
begin
 if auth.uid() is not null and auth.uid()<>new.user_id then return new; end if;
 if coalesce(new.completed_sets,0)<=0 or jsonb_typeof(new.payload->'ended') is distinct from 'number' then return new; end if;
 if tg_op='UPDATE' then
   if coalesce(old.completed_sets,0)>0 and jsonb_typeof(old.payload->'ended')='number' and (old.payload->>'ended')::numeric>0 then return new; end if;
 end if;
 ended_ms:=(new.payload->>'ended')::numeric;
 if ended_ms < extract(epoch from now()-interval '24 hours')*1000 or ended_ms > extract(epoch from now()+interval '5 minutes')*1000 then return new; end if;
 insert into public.unvrsl_telegram_outbox(recipient,event_key,kind)
 select new.user_id,'workout-self:'||new.id::text,'workout_self'
 from public.unvrsl_telegram_links l where l.user_id=new.user_id and l.notification_enabled and l.notify_own_workouts
 on conflict(recipient,event_key) do nothing;
 return new;
exception when others then raise warning 'UNVRSL own workout enqueue failed'; return new;
end $$;
revoke all on function unvrsl_tg_private.enqueue_own_workout() from public,anon,authenticated;
drop trigger if exists unvrsl_tg_own_workout on public.workouts;
create trigger unvrsl_tg_own_workout after insert or update of payload,completed_sets on public.workouts for each row execute function unvrsl_tg_private.enqueue_own_workout();
