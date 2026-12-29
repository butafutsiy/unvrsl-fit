"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.UNVRSL_PLAYWRIGHT || "playwright");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "assets/exercise-previews");
const tile = 144;
const columns = 8;
const jobsPerSheet = columns * columns;

async function main() {
  const checkout = process.argv[2];
  if (!checkout) throw new Error("Usage: node scripts/render-exercise-previews.cjs /path/to/talktofit [--local|--variants]");
  const source = path.resolve(checkout, "data");
  const localOnly = process.argv[3] === "--local";
  const variantAtlas = process.argv[3] === "--variants";
  const localFolder = variantAtlas ? "variants" : "custom";
  const manifest = {window: {}};
  const vm = require("node:vm");
  for (const script of ["exercise-catalog.js", "exercise-3d-models.js"]) {
    vm.runInNewContext(await fs.readFile(path.join(root, script), "utf8"), manifest);
  }
  const {UNVRSL_EXERCISES: exercises, UNVRSL_3D_MODELS: {revision, clips}} = manifest.window;
  const actualRevision = require("node:child_process").execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], {encoding:"utf8"}).trim();
  assert.equal(actualRevision, revision);
  const jobs = variantAtlas ? Object.values(clips).filter(([, , variantPath]) => variantPath)
    : exercises.filter(e => {
      const [clip, , variantPath] = clips[e.id] || [];
      return clip && !variantPath && clip.startsWith("unvrsl-") === localOnly;
    }).sort((a, b) => a.n.localeCompare(b.n, "ru")).map(e => clips[e.id]);
  assert.equal(jobs.length, new Set(jobs.map(([clip]) => clip)).size);
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/") {
        res.setHeader("Content-Type", "text/html");
        return res.end(`<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{width:${tile}px;height:${tile}px}</style><canvas></canvas>`);
      }
      if (url.pathname === "/player.mjs") {
        res.setHeader("Content-Type", "text/javascript");
        return res.end(await fs.readFile(path.join(root, "assets/exercise-3d/player.mjs")));
      }
      if (/^\/local\/(?:clips|equipment)\/unvrsl-[\w-]+\.(?:bin|json)$/.test(url.pathname)) {
        return res.end(await fs.readFile(path.join(root, "assets/exercise-3d", localFolder, url.pathname.slice("/local/".length))));
      }
      if (!/^\/data\/(?:clips|rigs|equipment|skins)\/[\w.-]+\.(?:bin|json|jpg)$/.test(url.pathname)) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.end(await fs.readFile(path.join(source, url.pathname.slice("/data/".length))));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const pending = [];
  if (localOnly) {
    for (const [clip, weights] of jobs) pending.push({name: clip.slice("unvrsl-".length) + ".webp", entries: [[clip, weights]]});
  } else {
    for (let i = 0; i < jobs.length; i += jobsPerSheet) {
      pending.push({name: `${variantAtlas ? "variants" : "sheet"}-${i / jobsPerSheet + 1}.webp`, entries: jobs.slice(i, i + jobsPerSheet)});
    }
  }
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    await fs.mkdir(output, {recursive:true});
    await Promise.all(Array.from({length: 2}, async () => {
      const page = await browser.newPage({deviceScaleFactor: 1, reducedMotion:"reduce"});
      try {
        await page.goto(`http://127.0.0.1:${server.address().port}/`);
        await page.evaluate(async () => {
          const {ExercisePlayer} = await import("/player.mjs");
          const canvas = document.querySelector("canvas");
          const player = new ExercisePlayer(canvas, {data:"/data", localData:"/local"});
          player.pause();
          // Offscreen rendering uses the same camera and body meshes as the live viewer.
          window.makeSheet = async ({entries, tile, columns}) => {
            const sheet = document.createElement("canvas");
            sheet.width = sheet.height = tile * columns;
            const context = sheet.getContext("2d");
            for (const [i, [clip, weights]] of entries.entries()) {
              await player.load(clip, "male", weights);
              const skin = player.loaded.skin;
              skin.pose(0);
              const first = skin.points.slice();
              let best = 0, distance = 0;
              for (let sample = 1; sample < 8; sample++) {
                const frame = Math.floor(sample * player.frames / 8);
                skin.pose(frame);
                let displacement = 0;
                for (let p = 0; p < first.length; p += 69) {
                  displacement += (skin.points[p] - first[p]) ** 2 +
                    (skin.points[p + 1] - first[p + 1]) ** 2 + (skin.points[p + 2] - first[p + 2]) ** 2;
                }
                if (displacement > distance) { best = frame; distance = displacement; }
              }
              player.seek(best);
              player.renderer.render(player.scene, player.camera);
              const tileX = i % columns * tile;
              const tileY = Math.floor(i / columns) * tile;
              context.drawImage(canvas, tileX, tileY, tile, tile);
              const sample = context.getImageData(tileX, tileY, tile, tile).data;
              if (!sample.some((value, index) => index % 4 === 3 && value > 128)) {
                throw new Error("Empty exercise preview: " + clip);
              }
            }
            return sheet.toDataURL("image/webp", 0.86).split(",")[1];
          };
        });
        while (pending.length) {
          const {name, entries} = pending.shift();
          const contents = await page.evaluate(args => window.makeSheet(args), {entries, tile, columns: localOnly ? 1 : columns});
          await fs.writeFile(path.join(output, name), Buffer.from(contents, "base64"));
          console.log(name, entries.length);
        }
      } finally {
        await page.close();
      }
    }));
    if (localOnly || variantAtlas) return;
    const ids = jobs.map(([clip]) => "  " + JSON.stringify(clip) + ",").join("\n");
    await fs.writeFile(path.join(root, "exercise-preview-index.js"),
      '"use strict";\n// Generated by scripts/render-exercise-previews.cjs; order matches the preview sheets.\n' +
      'window.UNVRSL_PREVIEW_COLUMNS = ' + columns + ';\n' +
      'window.UNVRSL_PREVIEW_CLIPS = [\n' + ids + '\n];\n');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
