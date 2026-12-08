# Strength Monitor v686

Canonical files: workout-domain.js, exercise-load-policies.js, exercise-catalog.js, strength-monitor.js.
The trainer UI uses those directly. The Telegram worker uses a generated ESM bundle of the same source; rebuild with `node scripts/build-strength-runtime.cjs` after changes to these files and deploy both index.ts and strength-runtime.mjs. Check with `node scripts/build-strength-runtime.cjs --check`.

The monitor compares at most 180 recorded workouts per client; first observations establish a baseline, not a record. Standard completed working sets only; explicit maximal tests (one rep, recorded RPE 10, test role/week) are distinct from best singles. Known equipment identity, load units and technique must match. Unknown machine identity and deloads, warmups, painful or partial reps, failed attempts, supersets and other methods are excluded. Additional bodyweight load can set a recorded external-load PR; a bodyweight-based e1RM is not inferred. Period comparisons reuse currentStrengthEstimate, require two credible baseline days and a new observation, and disclose actual source dates. Cycle comparison requires one active assignment and at least three eligible dates.

Telegram: enrich existing opted-in workout_self/workout events with up to 3 confirmed record/growth lines; no additional queue or retroactive notifications. Trainer recipient checked against the workout and an active relation. Monthly growth alerts cross 5% bands rather than repeat on every workout. Failure to compute falls back to existing message. No settings or DB schema change.
