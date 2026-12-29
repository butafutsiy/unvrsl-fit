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
      <div class="exercise-3d-angles" role="group" aria-label="Ракурс 3D-модели" hidden>
        <button type="button" aria-pressed="true" data-view="default" aria-label="Стандартный ракурс">Стандарт</button>
        <button type="button" aria-pressed="false" data-view="left">Слева</button>
        <button type="button" aria-pressed="false" data-view="top">Сверху</button>
        <button type="button" aria-pressed="false" data-view="bottom">Снизу</button>
        <button type="button" aria-pressed="false" data-view="right">Справа</button>
      </div>
      <div class="exercise-3d-controls" hidden>
        <button class="btn" type="button" data-playback>Пауза</button>
        <span class="exercise-3d-select"><select aria-label="Модель">
          <option value="male">Мужская</option>
          <option value="female">Женская</option>
        </select></span>
        <span class="exercise-3d-select"><select aria-label="Скорость движения">
          <option value="0.5">0,5×</option>
          <option value="1" selected>1×</option>
          <option value="1.5">1,5×</option>
        </select></span>
      </div>
      <div class="exercise-3d-comparison" hidden>
        <div class="exercise-3d-modes" role="group" aria-label="Сравнение техники">
          <button type="button" aria-pressed="true">Правильно</button>
          <button type="button" aria-pressed="false">С ошибкой</button>
        </div>
        <span class="exercise-3d-select" hidden><select aria-label="Типичная ошибка"></select></span>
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
    const angles = viewer.querySelector(".exercise-3d-angles");
    const angleButtons = [...angles.querySelectorAll("button")];
    let angle = "default";
    function selectAngle(next, apply = true) {
      angle = next;
      for (const control of angleButtons) {
        control.setAttribute("aria-pressed", String(control.dataset.view === angle));
      }
      if (apply && angle) player?.setView(angle);
    }
    for (const control of angleButtons) {
      control.onclick = () => selectAngle(control.dataset.view);
    }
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
      choice.parentElement.hidden = !wrong;
    }
    correctButton.onclick = () => { wrong = false; compare(); };
    mistakeButton.onclick = () => { wrong = true; compare(); };
    choice.onchange = () => { wrong = true; compare(); };
    const credits = viewer.querySelector("details");
    const button = controls.querySelector("[data-playback]");
    const [sex, speed] = controls.querySelectorAll("select");
    const [clip, muscleWeights, localData = "./assets/exercise-3d/custom"] = model;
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
      canvas.hidden = angles.hidden = controls.hidden = comparison.hidden = credits.hidden = true;
      status.hidden = false;
      status.textContent = exercise.instructions?.ru
        ? "3D-модель недоступна. Техника упражнения описана ниже."
        : "3D-модель недоступна.";
      fallback.hidden = !fallback.querySelector("img");
    }
    function syncPlayback() {
      if (paused) player.pause();
      else player.play();
      button.textContent = paused ? "Пуск" : "Пауза";
      button.setAttribute("aria-label", paused ? "Воспроизвести" : "Пауза");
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
      angles.hidden = controls.hidden = credits.hidden = false;
      selectAngle(angle || "default");
      comparison.hidden = !mistakes.length;
      if (compared) compare();
      syncPlayback();
    }
    observer.observe(modal || root.parentNode, {childList: true, subtree: true, attributes: true, attributeFilter: ["class"]});
    canvas.addEventListener("webglcontextlost", showFallback, {once: true});
    try {
      const {ExercisePlayer} = await import("./assets/exercise-3d/player.mjs?v=892");
      if (!viewer.isConnected || (modal && !modal.classList.contains("show"))) return;
      player = new ExercisePlayer(canvas, {data, localData, onCameraGesture: () => selectAngle(undefined, false)});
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
