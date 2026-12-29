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
  assert.equal(entries.length, rows.length);
  for (const row of rows) assert.ok(clips[row.id], row.id);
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

test("clips with recorded technique variants expose labeled errors", () => {
  vm.runInNewContext(fs.readFileSync(require.resolve("../exercise-3d-mistakes.js"), "utf8"), context);
  const variants = context.window.UNVRSL_3D_MISTAKES;
  for (const [clip, , assetPath] of Object.values(clips)) {
    if (assetPath) continue;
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
    const [clip, , assetPath] = clips[row.id];
    if (assetPath) {
      assert.match(src, /^assets\/exercise-previews\/variants-\d+\.webp\?/, row.id);
    } else if (!clip.startsWith("unvrsl-")) {
      assert.ok(known.has(clip), row.id);
      assert.match(src, /^assets\/exercise-previews\/sheet-\d+\.webp\?/);
    }
    if (src.startsWith("assets/exercise-previews/")) {
      const file = fs.readFileSync(require.resolve("../" + src.split("?")[0]));
      assert.equal(file.subarray(8, 12).toString(), "WEBP");
    }
  }
});

test("seated cable shoulder rotation includes local clips and comparison modes", () => {
  const id = "og:0216";
  const [clip] = clips[id];
  assert.equal(clip, "unvrsl-seated-cable-shoulder-internal-rotation");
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

test("exercise details use a still image as a fallback for 3D", () => {
  const ui = fs.readFileSync(require.resolve("../exercise-catalog-ui.js"), "utf8");
  assert.doesNotMatch(ui, /data-detail-motion|legacyGif/);
  assert.match(ui, /exercisePreview\(e, false\)/);
});

test("locally generated clips have two figures, valid movement, and equipment", {
  skip: process.env.UNVRSL_VERIFY_3D_ASSETS !== "1",
}, () => {
  const locallyGenerated = Object.values(clips).filter(([, , assetPath]) => assetPath);
  assert.equal(locallyGenerated.length, 82);
  for (const [clip, weights, assetPath] of locallyGenerated) {
    for (const sex of ["male", "female"]) {
      const file = require.resolve("../" + assetPath + "/clips/" + clip + "-" + sex + ".bin");
      const bytes = fs.readFileSync(file);
      assert.equal(bytes.subarray(0, 4).toString(), "TTF1", file);
      const offset = bytes.readUInt32LE(4);
      const header = JSON.parse(bytes.subarray(8, offset));
      assert.ok(header.rig.endsWith("-" + sex), file);
      assert.deepEqual(header.paths, {good: "good"}, file);
      assert.equal(header.counts.length, weights.length + 1, file);
      for (const [name, [start, length]] of Object.entries(header.layout)) {
        const end = offset + start + length;
        assert.ok(length > 0 && end <= bytes.length, file + " " + name);
        if (!name.startsWith("good")) continue;
        for (let at = offset + start; at < end; at += 4) {
          assert.ok(Number.isFinite(bytes.readFloatLE(at)), file + " " + name);
        }
      }
      const [start, length] = header.layout.good;
      const frame = offset + start;
      const end = frame + length;
      const frames = Math.floor(header.layout.depth[1] / 8) + 1;
      const stride = length / frames;
      assert.ok(frames >= 8 && stride % 4 === 0, file);
      assert.ok(bytes.subarray(frame, frame + stride).equals(bytes.subarray(end - stride, end)), file);
      const first = bytes.subarray(frame, frame + stride);
      assert.ok(Array.from({length: frames - 2}, (_, i) => frame + (i + 1) * stride)
        .some(at => !first.equals(bytes.subarray(at, at + stride))), file);
      if (header.stationary) {
        for (const ext of ["bin", "json"]) {
          assert.ok(fs.existsSync(require.resolve("../" + assetPath + "/equipment/" + header.stationary + "." + ext)));
        }
      }
    }
  }
});
