# UNVRSL LEVEL v718

The main and authorized offline cabinet share the same activity card. XP is computed from unique confirmed training dates (+100 per date); manual balance adjustments and duplicate entries do not count. Historical streaks stop at missing/unknown plan weeks. Offline data is attached only after the existing verified cabinet access RPC succeeds. The existing Control Center feed gains measurements.

New client copy: 192 manually drafted Russian phrases in 16 scenarios, Friendly / Irony / Savage / Mix (legacy humor maps to Mix), plus existing calm mode. Trainer workout messages are factual. Offline schedule: 07:00, two hours, thirty minutes, after scheduled time, recovery after a confirmed workout and no session that day, Monday check-in/weight and Thursday follow-up if still missing. Existing opt-in settings, active links, moved/skipped sessions and queue deduplication are preserved. No production deployment is performed by this branch.

Deployment: review CI, test SQL in staging, then apply notification-styles-and-offline-schedule-v718.sql before deploying updated telegram-auth, telegram-notify (including the new mjs module), offline-progress-view and website. Existing settings UI should be tested on a device.

Not yet included: scheduled trainer daily Telegram digests; event-based delivery of coach check-in and measurement notices outside Control Center; online calendar-driven server schedule; level-up push; persistent XP ledger and check-in XP; complete mobile end-to-end testing. No invented schedule entries or claims of live delivery.
