#!/usr/bin/env bash
set -euo pipefail
pg=(psql -h localhost -U postgres -d booking_test -v ON_ERROR_STOP=1 -Atq)
"${pg[@]}" -c "update offline_progress_view_links set revoked_at=null where telegram_id=222;"
for tg in 111 222;do
 "${pg[@]}" -c "set role service_role;select public.unvrsl_booking_access_v877((select id from public.unvrsl_booking_weeks_v877 limit 1),$tg,'book',test_week(),time '13:00')->>'status';" > "$RUNNER_TEMP/booking-race-$tg.txt" &
done
wait
actual="$(cat "$RUNNER_TEMP/booking-race-111.txt" "$RUNNER_TEMP/booking-race-222.txt" | sort | tr '\n' ' ')"
[[ "$actual" == 'booked unavailable ' ]]
[[ "$("${pg[@]}" -c "select count(*) from public.unvrsl_bookings_v877 where session_time=time '13:00' and state='booked';")" == 1 ]]
[[ "$("${pg[@]}" -c "select count(*) from public.unvrsl_booking_outbox_v877 q join public.unvrsl_bookings_v877 b on b.id=q.booking_id where b.session_time=time '13:00';")" == 2 ]]
echo "Concurrent independent clients: exactly one reservation and exactly two notice events."
