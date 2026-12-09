DO $migration$
DECLARE
  sig text;
  src text;
  patched text;
BEGIN
  FOREACH sig IN ARRAY ARRAY['public.unvrsl_offline_view_access(text,uuid,bigint,text,boolean)','public.unvrsl_offline_website_read(text)'] LOOP
    src:=pg_get_functiondef(sig::regprocedure);
    IF position('if not stale then n:=jsonb_build_object' in src)=0 OR position(' select greatest(c.updated_at,' in src)=0 THEN
      RAISE EXCEPTION 'Unexpected function body: %',sig;
    END IF;
    patched:=replace(src,'if not stale then n:=jsonb_build_object','if true then n:=jsonb_build_object');
    patched:=replace(patched,' select greatest(c.updated_at,', E' if n is not null then n:=n||jsonb_build_object(\'selectedGoal\',case when plan->>\'selectedGoal\' in (\'cut\',\'maintain\',\'gain\') then plan->>\'selectedGoal\' when c.nutrition_goal in (\'cut\',\'maintain\',\'gain\') then c.nutrition_goal else null end,\'stale\',stale);end if;\n select greatest(c.updated_at,');
    EXECUTE patched;
  END LOOP;
  sig:='public.get_offline_progress_share_v334(text)';
  src:=pg_get_functiondef(sig::regprocedure);
  IF position('''stale'',v_stale);' in src)=0 THEN RAISE EXCEPTION 'Unexpected function body: %',sig; END IF;
  patched:=replace(src,'''stale'',v_stale);', '''stale'',v_stale,''selectedGoal'',case when v_plan->>''selectedGoal'' in (''cut'',''maintain'',''gain'') then v_plan->>''selectedGoal'' when v_client.nutrition_goal in (''cut'',''maintain'',''gain'') then v_client.nutrition_goal else null end);');
  EXECUTE patched;
END
$migration$;
