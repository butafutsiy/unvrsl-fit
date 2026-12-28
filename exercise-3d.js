"use strict";
(() => {
  const {revision, clips} = window.UNVRSL_3D_MODELS;
  const data = `https://raw.githubusercontent.com/cihataykas/talktofit-3d-exercises/${revision}/data`;

  window.mountExercise3D = async function (root, exercise) {
    const model = clips[exercise.id];
    const fallback = root.querySelector(".ex764-media");
    if (!model || !fallback) return;

    const mistakes = window.UNVRSL_3D_MISTAKES?.[model[0]] || [];
    const viewer = document.createElement("section");
    viewer.className = "exercise-3d";
    viewer.setAttribute("aria-label", "Трёхмерная демонстрация упражнения");
    viewer.innerHTML = `
      <canvas aria-label="3D-модель упражнения"></canvas>
      <p class="exercise-3d-status muted small" role="status">Загружаем 3D-модель…</p>
      <div class="exercise-3d-controls" hidden>
        <button class="btn" type="button" aria-label="Повернуть влево" data-rotate="left">↶</button>
        <button class="btn" type="button" aria-label="Повернуть вправо" data-rotate="right">↷</button>
        <button class="btn" type="button" aria-pressed="false" data-playback>Пауза</button>
        <select aria-label="Модель">
          <option value="male">Мужская</option>
          <option value="female">Женская</option>
        </select>
        <select aria-label="Скорость движения">
          <option value="0.5">0,5×</option>
          <option value="1" selected>1×</option>
          <option value="1.5">1,5×</option>
        </select>
      </div>
      <div class="exercise-3d-comparison" hidden>
        <div class="exercise-3d-controls" role="group" aria-label="Сравнение техники">
          <button class="btn" type="button" aria-pressed="true">Правильно</button>
          <button class="btn" type="button" aria-pressed="false">С ошибкой</button>
        </div>
        <select aria-label="Типичная ошибка"></select>
      </div>
      <details class="exercise-3d-credits small muted" hidden>
        <summary>Лицензии 3D-модели</summary>
        <a href="assets/exercise-3d/TalktoFit-LICENSE.txt">TalktoFit</a>
        <a href="assets/exercise-3d/gym3d-LICENSE.txt">gym3d</a>
        <a href="assets/exercise-3d/Three-LICENSE.txt">Three.js</a>
      </details>`;
    fallback.before(viewer);
    fallback.hidden = true;
    const canvas = viewer.querySelector("canvas");
    const status = viewer.querySelector("[role=status]");
    const controls = viewer.querySelector(".exercise-3d-controls");
    const comparison = viewer.querySelector(".exercise-3d-comparison");
    const [correctButton, mistakeButton] = comparison.querySelectorAll("button");
    const choice = comparison.querySelector("select");
    choice.append(...mistakes.map((mistake, i) => new Option(mistake.label, String(i))));
    let wrong = false;
    let compared = false;
    function compare() {
      compared = true;
      player?.compare(mistakes[Number(choice.value)] || null, wrong);
      correctButton.setAttribute("aria-pressed", String(!wrong));
      mistakeButton.setAttribute("aria-pressed", String(wrong));
    }
    correctButton.onclick = () => { wrong = false; compare(); };
    mistakeButton.onclick = () => { wrong = true; compare(); };
    choice.onchange = () => { wrong = true; compare(); };
    const credits = viewer.querySelector("details");
    const button = controls.querySelector("[data-playback]");
    controls.querySelector('[data-rotate="left"]').onclick = () => player?.rotate(Math.PI / 6);
    controls.querySelector('[data-rotate="right"]').onclick = () => player?.rotate(-Math.PI / 6);
    const [sex, speed] = controls.querySelectorAll("select");
    const [clip, muscleWeights] = model;
    let player;
    let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const modal = root.closest("#modal");
    const observer = new MutationObserver(() => {
      if (!viewer.isConnected || (modal && !modal.classList.contains("show"))) dispose();
    });
    function dispose() {
      observer.disconnect();
      player?.dispose();
      player = undefined;
    }
    function showFallback() {
      dispose();
      canvas.hidden = controls.hidden = comparison.hidden = credits.hidden = true;
      status.hidden = false;
      status.textContent = exercise.instructions?.ru
        ? "3D-модель недоступна. Техника упражнения описана ниже."
        : "3D-модель недоступна.";
      fallback.hidden = !fallback.querySelector("img");
    }
    function syncPlayback() {
      if (paused) player.pause();
      else player.play();
      button.textContent = paused ? "Воспроизвести" : "Пауза";
      button.setAttribute("aria-pressed", String(paused));
    }
    async function load() {
      status.hidden = false;
      status.textContent = "Загружаем 3D-модель…";
      sex.disabled = true;
      comparison.hidden = true;
      const loaded = await player.load(clip, sex.value, muscleWeights);
      if (!loaded || !player || !viewer.isConnected) return;
      sex.disabled = false;
      fallback.hidden = true;
      status.hidden = true;
      controls.hidden = credits.hidden = false;
      comparison.hidden = !mistakes.length;
      if (compared) compare();
      syncPlayback();
    }
    observer.observe(modal || root.parentNode, {childList: true, subtree: true, attributes: true, attributeFilter: ["class"]});
    canvas.addEventListener("webglcontextlost", showFallback, {once: true});
    try {
      const {ExercisePlayer} = await import("./assets/exercise-3d/player.mjs?v=887");
      if (!viewer.isConnected || (modal && !modal.classList.contains("show"))) return;
      player = new ExercisePlayer(canvas, {data});
      syncPlayback();
      button.onclick = () => {
        paused = !paused;
        syncPlayback();
      };
      speed.onchange = () => { player.speed = Number(speed.value); };
      sex.onchange = () => { load().catch(showFallback); };
      await load();
    } catch {
      if (viewer.isConnected) showFallback();
    }
  };
})();
