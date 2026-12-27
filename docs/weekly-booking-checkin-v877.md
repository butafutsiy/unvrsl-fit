# Weekly self-booking + check-in notifications (preview v877)

Status: feature branch only. No production migration or bot send has been performed.

## Coach
In the offline journal's weekly grid select the relevant week and **Свободные окна**. Add individual 60-minute times between 06:00 and 23:00 Irkutsk time, save, then share the Telegram mini-app link. Empty cells are never assumed free. The coach must synchronize pending local edits before publishing. The server validates current journal revision, actual occupied times, reservations and time overlap.

## Client
Opening the shared mini-app link shows only future available times, not client names, attendance or booked appointments of other people. Telegram initData is verified by the existing offline-progress Edge Function. Only a client with exactly one active, non-revoked offline profile linked to that Telegram identity and the coach's journal can book automatically. Unlinked visitors can view availability but must ask their coach to link their profile (no invented contacts or membership records). Paused clients cannot book a paused date. Cancellation/move is managed by the coach in the journal. Booking inserts a single non-recurring planned session and never debits block balance or creates payment. The original slot is removed from the advertised list; a cancelled/moved booking may be explicitly republished.

## Notifications
The same DB transaction writes the booking and both outbox events. The scheduled notifier resolves current Telegram links and master notification preferences at dispatch time. Existing check-in insert/update triggers enqueue a trainer notice when a full online weekly check-in is saved, or an offline weekly feedback row is inserted. One event per trainer/client/week; repeated edits do not create duplicates. No health ratings/notes/photos are included. Explicit Telegram 429 responses may retry up to two times; ambiguous transport failures are marked failed rather than risking duplicate pushes. If a link is revoked or the appointment changed before dispatch, it is skipped.

## Release order
1. Review and test branch, rebase on current main if necessary (v877 is the development branch version).
2. Apply `supabase/sql/booking-checkin-v877.sql` once reviewed; migration has no backfill and does not change existing journal/client records. Confirm RLS/execution grants and advisors.
3. Deploy updated `unvrsl-offline-progress-view` and `unvrsl-telegram-notify` from the exact approved revision, retaining their current authentication and cron configuration.
4. Deploy static shell through the existing Pages workflow. Confirm signed Telegram launch on an opted-in synthetic profile and bot delivery with explicit permission. Do not send a test to an actual customer.
5. Rollback: restore the previous static shell and Edge Functions; disable the two check-in triggers and booking-close trigger only if required. Do not delete booking history or client sessions. The coach may close existing published links with an empty slot list. Table/function objects are additive.

Tests are run with mock Telegram, synthetic DB and local DOM only; no service-role key and no production credentials.
