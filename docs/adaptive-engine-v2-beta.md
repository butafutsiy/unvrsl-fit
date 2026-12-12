# UNVRSL Adaptive Engine 2.0 — beta, phase 1

This branch is a compatibility-first trial, not a complete rewrite. It preserves the existing workout domain, stored records, exercise IDs, program prescriptions, and manual/accepted weights.

## Invariants

- Recovery sessions are excluded from working-load/strength recommendations. Planned light days, explicit light phases, per-exercise intensity ceilings at 70%, and temporarily reduced readiness are auxiliary strength evidence: they can bootstrap a provisional estimate but cannot replace established full-strength evidence. They remain visible in the journal and charts. The normal next-session load and special-method anchor ignore these light sessions.
- A completed single at RPE 10 is the actual lifted load, not 103.33% of it. RPE-aware multirep Epley remains the default. Historical records are not modified; calculated display values can change.
- The weekly midpoint remains authoritative for compatible prescriptions and normal rounding tolerance (half an equipment step). A materially out-of-corridor midpoint is clamped to the compatible repetition/effort corridor. Existing light-day ceiling and conflict handling remain.
- The immediate next pending STANDARD working set in AUTO mode can be updated after completed compatible evidence. This does not overwrite completed, skipped, manual, or explicitly accepted/dismissed sets. Later pending sets keep their initial prescription until their turn. Peak/test stages and special methods retain their existing handling.
- Pain or dangerous technique blocks the generic live recommendation. Existing individual-policy review restrictions remain.

## Regression tests

`node --test tests/adaptive-engine-v2-beta.test.cjs` covers light/recovery/readiness, graph summaries, equipment, maximal singles, weekly corridor, pain and immediate pending set correction. Two existing tests were updated to reflect the corrected maximal-single formula. The repository PR workflow runs the full JavaScript checks and integration tests.

## Not yet implemented

A new fitted rep-load curve, prospectively validated fatigue/readiness scoring, expanded method-specific adaptive policies, rehabilitation constraints, and backtesting on actual athlete data require separate work. The existing rolling strength EMA, evidence tiers, training max, exercise policies and forward forecast correction are retained. The beta is not a validated physiological model. Deployment requires passing CI and reviewing real workout examples.
