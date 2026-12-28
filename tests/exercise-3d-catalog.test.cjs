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

test("all upstream clips are associated with distinct exercises in the catalog", () => {
  const entries = Object.entries(clips);
  assert.equal(entries.length, 682);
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
