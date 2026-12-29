"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
const domain = require("../workout-domain");
const policies = require("../exercise-load-policies");

const context = {window: {}};
for (const name of ["exercise-catalog", "exercise-3d-models"]) {
  vm.runInNewContext(fs.readFileSync(require.resolve("../" + name + ".js"), "utf8"), context);
}
const rows = context.window.UNVRSL_EXERCISES;
const {clips} = context.window.UNVRSL_3D_MODELS;
const registry = domain.registry(rows);

test("all 3D clips are associated with distinct exercises in the catalog", () => {
  const entries = Object.entries(clips);
  assert.equal(entries.length, 683);
  assert.equal(new Set(entries.map(([, [clip]]) => clip)).size, entries.length);
  for (const [id, [clip, weights]] of entries) {
    assert.equal(registry.resolve(id)?.id, id);
    assert.match(clip, /^[a-z\d][a-z\d-]+$/);
    assert.ok(weights.length && weights.every(value => value >= 0 && value <= 1));
  }
});

test("imported demonstrations resolve by Russian name and use conservative load defaults", () => {
  const additions = rows.filter(row => row.demonstrationOnly);
  assert.equal(additions.length, 501);
  for (const row of additions) {
    assert.equal(registry.resolve(row.n)?.id, row.id, row.n);
    assert.equal(registry.resolve(row.sourceName)?.id, row.id, row.sourceName);
    assert.equal(registry.identity({sourceId: row.rawId, n: row.n}), row.id);
    assert.equal(clips[row.id][0], row.model3d);
    assert.equal(row.resultRule.e1rm, false);
    assert.ok(policies.resolve(row, row)?.blocked);
  }
  assert.equal(registry.resolve("ttf:wall-sit").mode, "time");
  assert.equal(registry.resolve("ttf:dumbbell-farmer-carry").mode, "distance");
  assert.equal(registry.resolve("ttf:suspension-squat").eq, "suspension");
  assert.equal(registry.resolve("ttf:dumbbell-thruster").implementCount, 2);
});

test("every connected clip exposes labeled technique variants", () => {
  vm.runInNewContext(fs.readFileSync(require.resolve("../exercise-3d-mistakes.js"), "utf8"), context);
  const variants = context.window.UNVRSL_3D_MISTAKES;
  for (const [clip] of Object.values(clips)) {
    const mistakes = variants[clip];
    assert.ok(mistakes.length >= 2, clip);
    assert.equal(new Set(mistakes.map(m => m.id)).size, mistakes.length, clip);
    assert.ok(mistakes.every(m => m.region && m.label && m.id !== "good"), clip);
  }
  assert.equal(variants["barbell-bench-press"].find(m => m.id === "flare").label, "Локти расходятся в стороны");
});

test("every exercise gets a static preview and each 3D preview points to a real sheet", () => {
  context.esc = String;
  context.mediaUrl = String;
  for (const script of ["exercise-preview-index.js", "exercise-previews.js"]) {
    vm.runInNewContext(fs.readFileSync(require.resolve("../" + script), "utf8"), context);
  }
  const {exercisePreview, UNVRSL_PREVIEW_CLIPS: previews} = context.window;
  assert.equal(previews.length, 682);
  assert.equal(new Set(previews).size, previews.length);
  const known = new Set(previews);
  for (const row of rows) {
    const html = exercisePreview(row);
    const src = html.match(/src="([^"]+)"/)?.[1];
    assert.match(src ?? "", /\.(webp|jpe?g|png|svg)(?:\?|$)/i, row.id);
    if (clips[row.id] && !clips[row.id][0].startsWith("unvrsl-")) {
      assert.ok(known.has(clips[row.id][0]), row.id);
      assert.match(src, /^assets\/exercise-previews\/sheet-\d+\.webp\?/);
    }
    if (src.startsWith("assets/exercise-previews/")) {
      const file = fs.readFileSync(require.resolve("../" + src.split("?")[0]));
      assert.equal(file.subarray(8, 12).toString(), "WEBP");
    }
  }
});

test("the new seated rotation has local clips, equipment and the original GIF as a fallback", () => {
  const id = "og:0216";
  const [clip] = clips[id];
  assert.equal(clip, "unvrsl-seated-cable-shoulder-internal-rotation");
  assert.match(registry.resolve(id).gif, /0216-.*\.gif$/);
  for (const sex of ["male", "female"]) {
    const dir = "../assets/exercise-3d/custom/";
    const bytes = fs.readFileSync(require.resolve(dir + "clips/" + clip + "-" + sex + ".bin"));
    assert.equal(bytes.subarray(0, 4).toString(), "TTF1");
    const header = JSON.parse(bytes.subarray(8, bytes.readUInt32LE(4)));
    assert.equal(header.rig, "body-grip-" + sex);
    assert.deepEqual(Object.keys(header.paths), ["good", "away", "turn", "tempo"]);
    for (const extension of [".json", ".bin"]) {
      assert.ok(fs.existsSync(require.resolve(dir + "equipment/" + header.stationary + extension)));
    }
  }
});
