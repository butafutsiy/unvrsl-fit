"use strict";
const fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  context = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(root, "exercise-catalog.js"), "utf8"),
  context,
);
vm.runInNewContext(fs.readFileSync(path.join(root, "exercise-3d-models.js"), "utf8"), context);
const rows = context.window.UNVRSL_EXERCISES;
const models = context.window.UNVRSL_3D_MODELS.clips;
const hasModel = e => Object.hasOwn(models, e.id);
const hasMedia = (value) => Boolean(value) && (value.startsWith("assets/")
  ? fs.existsSync(path.join(root, value.split(/[?#]/)[0]))
  : true);
// These two movements ship with written coaching until their demonstrations are ready.
// Keep reporting missing assets and reject broken paths even for this entry.
const textOnly = e => ["canon:pendulum_squat", "canon:horizontal_leg_press"].includes(e.id) &&
  e.mediaUnavailable === true && !e.image && !e.gif && !!e.instructions?.ru;
const scriptedDemo = e => e.demonstrationOnly === true && e.id === "ttf:" + e.model3d &&
  hasModel(e) && models[e.id][0] === e.model3d;
const fields = {
  id: (e) => e.id,
  media: (e) => hasModel(e) || textOnly(e) || [e.gif, e.image].some(hasMedia),
  description: (e) => e.description,
  muscles: (e) => e.bp && e.tg && (scriptedDemo(e) ? Array.isArray(e.secondary) : e.secondary?.length),
  equipment: (e) => e.eq,
  loadType: (e) => e.loadType,
  cues: (e) => e.coaching?.cues?.length >= 3,
  mistakes: (e) => e.coaching?.mistakes?.length >= 3,
  step: (e) => ["bodyweight_only","time","distance","repetitions_only"].includes(e.loadType) ? e.weightProfile?.step === 0 : e.weightProfile?.step > 0,
  resultRule: (e) => e.resultRule?.metric,
  start: (e) => e.coaching?.start,
  movement: (e) => e.coaching?.sequence?.length,
  breathing: (e) => e.coaching?.breathing,
  safety: (e) => e.coaching?.safety?.length,
};
const writtenCoaching = new Set(["description", "cues", "mistakes", "start", "movement", "breathing", "safety"]);
const incomplete = rows
  .map((e) => ({
    id: e.id,
    name: e.n,
    missing: Object.entries(fields)
      .filter(([name, fn]) => {
        if (scriptedDemo(e) && writtenCoaching.has(name)) return false;
        return !fn(e);
      })
      .map(([key]) => key),
  }))
  .filter((x) => x.missing.length);
const report = {
  total: rows.length,
  complete: rows.length - incomplete.length,
  incomplete,
  textOnly: rows.filter(e => textOnly(e) && !hasModel(e)).map(e => e.id),
  demonstrationsWithoutWrittenCoaching: rows.filter(scriptedDemo).length,
  missingGIF: rows.filter((e) => !e.gif).map((e) => ({ id: e.id, name: e.n })),
  missingImage: rows
    .filter((e) => !hasModel(e) && ![e.gif, e.image].some(hasMedia))
    .map((e) => ({ id: e.id, name: e.n })),
  missingStep: rows
    .filter((e) => !fields.step(e))
    .map((e) => ({ id: e.id, name: e.n })),
  duplicateIds: rows.map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i),
  note: "Completeness checks fields and local media files, not external URL availability or coaching accuracy. Approved text-only entries are listed separately.",
};
fs.mkdirSync(path.join(root, "docs"), { recursive: true });
fs.writeFileSync(
  path.join(root, "docs/exercise-audit-v392.json"),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify(report, null, 2));
if (
  report.duplicateIds.length ||
  incomplete.some((x) => x.missing.some((f) => f !== "media")) ||
  (process.argv.includes("--strict") && incomplete.length)
)
  process.exitCode = 1;
