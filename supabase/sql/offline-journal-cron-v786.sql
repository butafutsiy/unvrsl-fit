-- Once the owner-private journal and notice function are installed, check
-- both local windows regularly. The function itself enforces time and dedup.
select cron.schedule(
  'unvrsl-offline-journal-notices-v786',
  '*/5 * * * *',
  $job$select public.offline_journal_notices_v786(now())$job$
);
