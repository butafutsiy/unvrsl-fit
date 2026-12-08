# Telegram trainer/client invitations (v673)

- Owner is the confirmed, existing UNVRSL FIT owner account, anchored by its immutable Auth user ID in the server-only access registry. Only owner can issue trainer invitations; approved trainers issue client invitations only.
- Main Mini App deep links use startapp=ufc_<48 hex> for client links and uft_<48 hex> for trainer links. One-time, seven-day expiry, revocable before use. Tokens are hashed at rest; the full link is shown only when created.
- Normal sign-in/registration and legal checkboxes remain. Acceptance requires authenticated email-confirmed account, explicit confirmation, verified Telegram HMAC initData (max 5 min), and a matching signed start_param. Atomic database acceptance either links Telegram and trainer-client relation or activates trainer access; existing relationships are preserved. Notifications default off.
- Owner sees issued invitations and recipients, not the invited trainers' client records. No payment processing, subscription billing or trainer-seat expiry has been introduced.
- Old coach/plan web invitations continue to work for approved trainers. Server-side profile role trigger now derives role from the protected access registry. Legacy invitation tables and relation insert/updates have additional trainer access checks.
- Applied migration unvrsl_telegram_trainer_client_invites; Edge Function unvrsl-telegram-invite deployed. Test activation, deep link handling in Telegram, ordinary email handoff, client list visibility, duplicate/expired/revoked links on real test accounts before selling access.
