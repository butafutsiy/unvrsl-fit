# UNVRSL Notify — smart inactivity notifications (draft)
 
- Opt-in only, separate from calendar notifications; existing accounts stay off.
- Source: synchronized workout history in `public.workouts`, including free workouts; local/offline/outside-app workouts are only recognized after synchronization or manual logging.
- First threshold 3 days by default; with at least four distinct recorded workout dates, adapt using median gap of up to eight dates (3–8 days). Stages 3/5/7/10/14/21/30 shift by the difference in the first threshold.
- Never-trained users receive first-session copy. A new workout changes the episode key. No backlog: latest due stage only, unique recipient + episode + stage.
- User settings: humor or neutral, pause date, opt-out. Recheck history, opt-in and cooldown immediately before dispatch.
- The existing minute worker queues candidates every five minutes and uses the existing Telegram outbox. No calendar days required. Quiet window: 09:00–21:00 in the configured time zone; selected reminder time determines the one-hour delivery window.
- At most one smart message per stage; at least 36h between delivered smart messages; suppress smart messages close to a normal calendar reminder. Stop after final stage until next activity. No automatic messages to trainers in this release.
 
## Rollout
This branch is NOT deployed. Review and test in a staging project. Generate a proper migration filename via Supabase CLI and use the contents of `supabase/sql/smart-inactivity-notifications.sql`. Apply migration first, deploy updated Telegram auth and notify functions together, then publish the frontend. Never enable the existing production worker against a staging project's copied endpoint.
 
Test: no link/consent, no history, normal workout cadence, new workout between enqueue and dispatch, duplicate worker call, pause and opt-out, invalid timezone/date, long inactivity, failed send, legacy client settings. Check RLS and function privileges; no direct anonymous access. Test with a consenting test account only.
 
The message-selection smoke checks were run independently; SQL and end-to-end Telegram delivery are not verified yet.
