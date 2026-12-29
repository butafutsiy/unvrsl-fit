"use strict";
(() => {
  const columns = window.UNVRSL_PREVIEW_COLUMNS;
  const byClip = new Map(window.UNVRSL_PREVIEW_CLIPS.map((clip, index) => [clip, index]));
  const variantIndex = new Map(Object.values(window.UNVRSL_3D_MODELS.clips)
    .filter(([, , variantPath]) => variantPath).map(([clip], index) => [clip, index]));
  const staticFiles = {
    "og:0216": "seated-cable-shoulder-internal-rotation.webp",
  };

  window.exercisePreview = function (exercise, placeholder = true) {
    const clip = window.UNVRSL_3D_MODELS.clips[exercise.id]?.[0];
    const variant = variantIndex.has(clip);
    const index = variant ? variantIndex.get(clip) : byClip.get(clip);
    const start = '<span class="exercise-preview" aria-hidden="true">';
    if (index !== undefined) {
      const sheetSize = columns * columns;
      const sheet = 1 + Math.floor(index / sheetSize);
      const left = index % columns * 100;
      const top = Math.floor(index % sheetSize / columns) * 100;
      const source = variant ? `variants-${sheet}.webp?v=891` : `sheet-${sheet}.webp?v=889`;
      return start + `<img class="exercise-preview-sheet" src="assets/exercise-previews/${source}" alt="" loading="lazy" decoding="async" style="--preview-scale:${columns * 100}%;--preview-left:-${left}%;--preview-top:-${top}%" onerror="this.hidden=true"></span>`;
    }
    const file = staticFiles[exercise.id];
    const image = file ? "assets/exercise-previews/" + file : exercise.image;
    if (image && /\.(?:png|jpe?g|webp|svg)(?:[?#].*)?$/i.test(image)) {
      return start + `<img src="${esc(mediaUrl(image))}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true"></span>`;
    }
    return placeholder ? start + "</span>" : "";
  };
})();
