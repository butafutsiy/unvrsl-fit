\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $f$;
grant usage on schema auth to authenticated,service_role,anon;
create table public.profiles(id uuid primary key, role text, display_name text);
create table public.offline_clients(id uuid primary key,trainer_id uuid,display_name text,archived_at timestamptz);
create table public.offline_progress_view_links(id uuid primary key,trainer_id uuid,offline_client_id uuid,telegram_id bigint,revoked_at timestamptz,expires_at timestamptz,updated_at timestamptz,notify_enabled bool);
create table public.offline_journal_state_v786(trainer_id uuid primary key,payload jsonb not null,revision int not null,updated_at timestamptz default now());
create table public.trainer_clients(trainer_id uuid,client_id uuid,status text,archived_at timestamptz);
create table public.checkins(id uuid primary key default gen_random_uuid(),user_id uuid,checkin_date date,energy int,recovery int,mood int,motivation int,training_satisfaction int);
create table public.unvrsl_client_feedback(id uuid primary key default gen_random_uuid(),trainer_id uuid,offline_client_id uuid,kind text,entry_date date);
grant select,insert,update on all tables in schema public to service_role;
create function public.offline_journal_paused_at_v861(c jsonb,d date) returns bool language sql immutable set search_path='' as $f$
 select case when coalesce(c->>'pauseFrom','') ~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then (c->>'pauseFrom')<=d::text else coalesce(c->'paused'='true'::jsonb,false) end
$f$;
\ir ../supabase/sql/booking-checkin-v877.sql
-- Synthetic data only. No Supabase credentials; no external send.
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002'),('10000000-0000-0000-0000-000000000003');
insert into profiles values ('10000000-0000-0000-0000-000000000001','trainer','Coach'),('10000000-0000-0000-0000-000000000002','trainer','Other'),('10000000-0000-0000-0000-000000000003','client','Online');
insert into offline_clients values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','A',null),('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','B',null),('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','C',null);
insert into offline_progress_view_links values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',111,null,'infinity',now(),true),
 ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002',222,null,'infinity',now(),true),
 ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003',333,null,'infinity',now(),true);
create function test_week() returns date language sql stable as $f$ select date_trunc('week',now() at time zone 'Asia/Irkutsk')::date+7 $f$;
insert into offline_journal_state_v786(trainer_id,revision,payload) values(
 '10000000-0000-0000-0000-000000000001',1,
 jsonb_build_object('clients',jsonb_build_array(
  jsonb_build_object('id','a','name','A','profileId','20000000-0000-0000-0000-000000000001','balance',5),
  jsonb_build_object('id','b','name','B','profileId','20000000-0000-0000-0000-000000000002','balance',4),
  jsonb_build_object('id','c','name','C','profileId','20000000-0000-0000-0000-000000000003','balance',7,'pauseFrom',test_week())
 ),'sessions',jsonb_build_array(
  jsonb_build_object('id','moved','clientId','b','date',test_week(),'time','09:00','status','planned','scopeMode','once','scopeOrigin',jsonb_build_object('date',test_week(),'time','08:00')),
  jsonb_build_object('id','paused','clientId','c','date',test_week(),'time','11:00','status','planned'),
  jsonb_build_object('id','cancelled','clientId','b','date',test_week(),'time','13:00','status','cancelled')
 ),'history','[]'::jsonb,'payments','[]'::jsonb,'repeatWeek',jsonb_build_object('enabled',true)));
-- Authenticated trainers cannot read raw links/bookings or call the service RPC.
do $$begin
 if has_table_privilege('authenticated','public.unvrsl_booking_weeks_v877','SELECT') or has_table_privilege('anon','public.unvrsl_bookings_v877','SELECT')
 or has_function_privilege('authenticated','public.unvrsl_booking_access_v877(uuid,bigint,text,date,time)','EXECUTE') or has_function_privilege('anon','public.unvrsl_booking_coach_v877(date,jsonb,integer)','EXECUTE') then raise exception 'permission leak';end if;
end$$;
set role authenticated;
set request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$declare a jsonb;begin
 begin perform public.unvrsl_booking_coach_v877(test_week(),jsonb_build_array(jsonb_build_object('date',test_week(),'time','09:30')),1);raise exception 'busy window accepted';exception when sqlstate '22023' then null;end;
 begin perform public.unvrsl_booking_coach_v877(test_week(),jsonb_build_array(jsonb_build_object('date',test_week(),'time','08:00'),jsonb_build_object('date',test_week(),'time','08:30')),1);raise exception 'overlap accepted';exception when sqlstate '22023' then null;end;
 a:=public.unvrsl_booking_coach_v877(test_week(),jsonb_build_array(jsonb_build_object('date',test_week(),'time','08:00'),jsonb_build_object('date',test_week(),'time','11:00'),jsonb_build_object('date',test_week(),'time','13:00')),1);
 if jsonb_array_length(a->'slots')<>3 then raise exception 'publish failed';end if;
end$$;
set request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$begin begin perform public.unvrsl_booking_coach_v877(test_week(),null,null);raise exception 'other owner saw journal';exception when sqlstate '42501' then null;end;end$$;
reset role;
set role service_role;
do $$declare w uuid; a jsonb;begin
 select id into w from public.unvrsl_booking_weeks_v877;
 a:=public.unvrsl_booking_access_v877(w,999,'read');if a->>'canBook'<>'false' or a ? 'trainer_id' or a ? 'clients' or jsonb_array_length(a->'slots')<>3 then raise exception 'public read leak';end if;
 a:=public.unvrsl_booking_access_v877(w,999,'book',test_week(),time '08:00');if a->>'status'<>'profile_required' then raise exception 'unknown client booked';end if;
 a:=public.unvrsl_booking_access_v877(w,333,'book',test_week(),time '08:00');if a->>'status'<>'unavailable' then raise exception 'paused client booked';end if;
 a:=public.unvrsl_booking_access_v877(w,111,'book',test_week(),time '08:00');if a->>'status'<>'booked' then raise exception 'booking failed';end if;
 a:=public.unvrsl_booking_access_v877(w,111,'book',test_week(),time '08:00');if a->>'status'<>'booked' then raise exception 'retry failed';end if;
 a:=public.unvrsl_booking_access_v877(w,222,'book',test_week(),time '08:00');if a->>'status'<>'unavailable' then raise exception 'double booking';end if;
 if (select count(*) from public.unvrsl_bookings_v877)<>1 or (select count(*) from public.unvrsl_booking_outbox_v877)<>2 then raise exception 'duplicate side effects';end if;
 if not exists(select 1 from offline_journal_state_v786 j cross join lateral jsonb_array_elements(j.payload->'sessions') s where s->>'clientId'='a' and s->>'status'='planned' and s->>'scopeMode'='once' and s->'scopeOrigin'='null'::jsonb)
 or (select payload->'clients'->0->>'balance' from offline_journal_state_v786) <> '5' or (select revision from offline_journal_state_v786)<>2 then raise exception 'journal semantics';end if;
 -- Coach edits while a public page is open: recheck against current journal.
 update offline_journal_state_v786 set payload=jsonb_set(payload,'{sessions}',(payload->'sessions')||jsonb_build_array(jsonb_build_object('id','new','clientId','b','date',test_week(),'time','11:00','status','planned'))),revision=revision+1;
 a:=public.unvrsl_booking_access_v877(w,111,'book',test_week(),time '11:00');if a->>'status'<>'unavailable' then raise exception 'stale slot accepted';end if;
 -- Revocation remains effective after page load.
 update offline_progress_view_links set revoked_at=now() where telegram_id=222;
 a:=public.unvrsl_booking_access_v877(w,222,'book',test_week(),time '13:00');if a->>'status'<>'profile_required' then raise exception 'revoked profile booked';end if;
 -- Coach cancels the existing booking. Slot stays closed until republished.
 update offline_journal_state_v786 set payload=jsonb_set(payload,'{sessions,3,status}','"cancelled"'::jsonb),revision=revision+1;
 if (select state from public.unvrsl_bookings_v877)<>'closed' then raise exception 'booking cancellation not reflected';end if;
 a:=public.unvrsl_booking_access_v877(w,111,'read');if (a->'slots') @> jsonb_build_array(jsonb_build_object('date',test_week(),'time','08:00')) then raise exception 'cancelled booking reopened automatically';end if;
end$$;
reset role;
insert into trainer_clients values ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','active',null);
insert into checkins(user_id,checkin_date,energy,recovery,mood,motivation,training_satisfaction) values('10000000-0000-0000-0000-000000000003',(now() at time zone 'Asia/Irkutsk')::date,4,4,4,4,4);
update checkins set energy=5;
insert into checkins(user_id,checkin_date,energy,recovery,mood,motivation,training_satisfaction) values('10000000-0000-0000-0000-000000000003',(now() at time zone 'Asia/Irkutsk')::date,3,3,3,3,3);
insert into unvrsl_client_feedback(trainer_id,offline_client_id,kind,entry_date) values
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','weekly',test_week()-7),
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','weekly',test_week()-7);
do $$begin if (select count(*) from unvrsl_booking_outbox_v877 where kind='checkin_online')<>1 or (select count(*) from unvrsl_booking_outbox_v877 where kind='checkin_offline')<>1 then raise exception 'check-in dedup failed';end if;end$$;
select 'booking, permissions, stale slots, revocation, balances and weekly check-in assertions passed';
