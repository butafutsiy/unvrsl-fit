# UNVRSL Adaptive Engine 2.0 — release v750

This branch is a compatibility-first trial, not a complete rewrite. It preserves the existing workout domain, stored records, exercise IDs, program prescriptions, and manual/accepted weights.

## Invariants

- Recovery sessions are excluded from working-load/strength recommendations. Planned light days, explicit light phases, per-exercise intensity ceilings at 70%, and temporarily reduced readiness are auxiliary strength evidence: they can bootstrap a provisional estimate but cannot replace established full-strength evidence. They remain visible in the journal and charts. The normal next-session load and special-method anchor ignore these light sessions.
- A completed single at RPE 10 is the actual lifted load, not 103.33% of it. RPE-aware multirep Epley remains the default. Historical records are not modified; calculated display values can change.
- The weekly midpoint remains authoritative for compatible prescriptions and normal rounding tolerance (half an equipment step). A materially out-of-corridor midpoint is clamped to the compatible repetition/effort corridor. Existing light-day ceiling and conflict handling remain.
- The immediate next pending STANDARD working set in AUTO mode can be updated after completed compatible evidence. This does not overwrite completed, skipped, manual, or explicitly accepted/dismissed sets. Later pending sets keep their initial prescription until their turn. Peak/test stages and special methods retain their existing handling.
- Pain or dangerous technique blocks the generic live recommendation. Existing individual-policy review restrictions remain.

## Regression tests

`node --test tests/adaptive-engine-v2-beta.test.cjs` covers light/recovery/readiness, graph summaries, equipment, maximal singles, weekly corridor, pain and immediate pending set correction. Two existing tests were updated to reflect the corrected maximal-single formula. The repository PR workflow runs the full JavaScript checks and integration tests.

## Phase 2 — release v750

- Starting AUTO weights rebase when compatible evidence or prescription changes before the first work set; the immediate next set uses actual completed work. Accepted/manual/completed/skipped/dismissed loads are protected.
- Return-to-training policy uses the most recent comparable exposure (including light days). A check is suggested from 22 days; conservative temporary load factors are 0.95/0.90/0.85 from 36/60/90 days. The strongest of readiness and return reductions is applied once, not compounded. Long-gap automatic peak attempts require recalibration.
- Readiness is capped at a 10% reduction; assisted and per-side loads are converted into the correct effective units. The readiness wrapper does not reapply the factor to canonical AUTO weights.
- Fatigue score uses existing observable warning signals, excludes planned light work from ordinary strength comparisons, reports unknown if no observations, and never independently modifies 1RM. It is advisory rather than a medical assessment.
- Personal rep-load curve requires at least six comparable days with paired early working sets, including three later independent validation days. It uses a robust median slope, compares held-out pair-ratio errors with Epley, and only applies a bounded ±2.5% load correction when validated improvement is sufficient. No change to e1RM, explicit percentage phases or special-method formulas. Existing forecast calibration takes precedence; factors are not stacked.
- Pain or dangerous technique on an earlier comparable completed set blocks later automatic stages. Release cache keys are v750, and the deployment workflow runs the new regression suite alongside existing training integrity checks.

## Limitations

The model is an engineering heuristic, not a prospectively validated physiological prediction. Actual athlete-history backtesting, clinical/rehabilitation constraints, and expanded special-method models remain separate work. Existing special-method rules remain in use. The full repository CI has pre-existing unrelated client/nutrition/iOS failures also present on the previous main revision; release-critical training tests must pass before Pages deployment.


## Predictive engine pilot — v753

The predictive pilot is observational. It never changes the prescription, official strength estimate, or completed/manual weights. Ordinary external-load, per-dumbbell and stack exercises only, outside light/recovery days and supersets. The current model predicts repetitions at a fixed target RPE and the required RPE at a fixed repetition target; these are conditional views of the same estimated capacity, not independent outcome predictions.

A position-specific capacity-retention estimate requires six distinct comparable days, using three recent held-out days, improvement over the no-fatigue baseline, bounded retention and robust dispersion. Historical same-load pairs and matching prescribed rest/tempo are used; actual rest durations are not measured. Current first-set evidence, where available, anchors the subsequent prediction.

A compact versioned snapshot is written only on auto-application or explicit acceptance at the exact predicted weight. It is not created retroactively, modified after completion, or counted after manual load changes, dismissal, invalid technique, inconsistent effort, or context mismatch. The ordinary workout payload persists the snapshot; no schema migration or external telemetry. The recommendation detail shows recent matched predictions (up to 100), conditional absolute errors, target attainment, and directional miss counts. These metrics are per context, not a population-wide accuracy claim.

The pilot is not yet a prospectively validated physiological model. Actual rest measurement, special-method prediction, personal progression/volume changes, and automatic predictive weight adjustments remain outside this release.
