alter table public.offline_clients add column if not exists avatar_key text check(avatar_key in ('athlete','ponytail','beard','bun','cap','hood','torso','biceps','dumbbell','kettlebell','bolt','summit'));
alter table public.trainer_clients add column if not exists avatar_key text check(avatar_key in ('athlete','ponytail','beard','bun','cap','hood','torso','biceps','dumbbell','kettlebell','bolt','summit'));
do $$
declare f regprocedure; def text; changed text;
begin
 foreach f in array array['public.unvrsl_offline_view_access(text,uuid,bigint,text,boolean)'::regprocedure,'public.unvrsl_offline_website_read(text)'::regprocedure] loop
  def:=pg_get_functiondef(f);
  changed:=replace(def,'''name'',c.display_name,''height''','''name'',c.display_name,''avatarKey'',c.avatar_key,''height''');
  if changed=def then raise exception 'Missing avatar projection anchor';end if;
  execute changed;
 end loop;
end $$;
