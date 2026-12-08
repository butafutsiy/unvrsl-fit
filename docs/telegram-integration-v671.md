# Telegram integration v671

- Existing email/password account required before initial linking; no account creation based on Telegram ID.
- Mini App initData is checked server-side using the bot token and timestamp (5 minutes). A proof is consumed once. MFA-enabled accounts use regular login.
- One-to-one mapping in service-role-only, RLS-enabled tables. Unlink disables subsequent Telegram login and notification delivery. Existing sessions are not revoked.
- Notifications default off. Program assignment/version change, client workout insert, weekly manually chosen days/time reminders are enqueued by database triggers and cron. No name or training details in bot messages. The minute worker claims each event once, rate-limits and avoids retrying ambiguous sends.
- Supabase migrations applied: unvrsl_telegram_identity_and_outbox, unvrsl_telegram_delivery_scheduler. Functions unvrsl-telegram-auth and unvrsl-telegram-notify deployed separately from existing bot webhook; existing bot token remains an Edge Function secret.
- Browser button opens Telegram Mini App; no browser session handoff. New users use ordinary registration with legal checkboxes. No Telegram-only registration.
- Before enabling for clients, run real first linking, sign out/reopen Mini App, Telegram sign-in, opt-in and test notification, assignment/update and unlink tests. The current legal documents remain drafts; cross-border and localization questions remain unresolved.
