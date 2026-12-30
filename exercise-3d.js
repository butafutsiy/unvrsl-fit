"use strict";
(() => {
  const {revision, clips} = window.UNVRSL_3D_MODELS;
  const data = `https://raw.githubusercontent.com/cihataykas/talktofit-3d-exercises/${revision}/data`;

  let release;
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
        <button type="button" data-playback>Пауза</button>
        <span class="exercise-3d-select"><select aria-label="Ракурс" data-camera>
          <option value="default">Общий вид</option>
          <option value="front">Спереди</option>
          <option value="back">Сзади</option>
          <option value="left">Слева</option>
          <option value="right">Справа</option>
          <option value="top">Сверху</option>
          <option value="bottom">Снизу</option>
          <option value="custom" disabled>Свободный</option>
        </select></span>
        <span class="exercise-3d-select"><select aria-label="Скорость движения" data-speed>
          <option value="0.25">0,25×</option>
          <option value="0.5">0,5×</option>
          <option value="1" selected>1×</option>
          <option value="1.5">1,5×</option>
          <option value="2">2×</option>
        </select></span>
        <details class="exercise-3d-settings">
          <summary aria-label="Настройки 3D" title="Настройки 3D">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4"/></svg>
          </summary>
          <div class="exercise-3d-options">
            <label>Модель <span class="exercise-3d-select"><select data-model>
              <option value="auto" selected>По профилю</option>
              <option value="male">Мужская</option>
              <option value="female">Женская</option>
            </select></span></label>
            <details class="exercise-3d-credits small muted">
              <summary>Лицензии 3D-модели</summary>
              <a href="assets/exercise-3d/TalktoFit-LICENSE.txt">TalktoFit</a>
              <a href="assets/exercise-3d/gym3d-LICENSE.txt">gym3d</a>
              <a href="assets/exercise-3d/Three-LICENSE.txt">Three.js</a>
            </details>
          </div>
        </details>
      </div>
      <div class="exercise-3d-comparison" hidden>
        <div class="exercise-3d-modes" role="group" aria-label="Сравнение техники">
          <button type="button" aria-pressed="true">Правильно</button>
          <button type="button" aria-pressed="false">С ошибкой</button>
        </div>
        <span class="exercise-3d-select" hidden><select aria-label="Типичная ошибка"></select></span>
      </div>`;
    fallback.before(viewer);
    fallback.hidden = true;
    const canvas = viewer.querySelector("canvas");
    const status = viewer.querySelector("[role=status]");
    const controls = viewer.querySelector(".exercise-3d-controls");
    const camera = controls.querySelector("[data-camera]");
    function selectAngle() {
      if (camera.value === "front" || camera.value === "back") {
        player.setView("default");
        const target = player.controls.target;
        const radius = player.camera.position.distanceTo(target);
        player.camera.position.copy(target);
        player.camera.position.z += camera.value === "front" ? radius : -radius;
        player.controls.update();
      } else {
        player.setView(camera.value === "custom" ? "default" : camera.value);
      }
    }
    camera.onchange = selectAngle;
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
    const button = controls.querySelector("[data-playback]");
    const sex = controls.querySelector("[data-model]");
    const speed = controls.querySelector("[data-speed]");
    function selectedSex() {
      if (sex.value !== "auto") return sex.value;
      const profileSex = window.st?.profileBio?.sex || window.cloud?.profile?.sex;
      return profileSex === "female" ? "female" : "male";
    }
    const [clip, muscleWeights, localData = "./assets/exercise-3d/custom"] = model;
    release?.();
    release=dispose;
    let player,disposed=false,visible=true;
    const visibility=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      syncPlayback();
    });
    visibility.observe(viewer);
    document.addEventListener('visibilitychange',syncPlayback);
    let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const modal = root.closest("#modal");
    const observer = new MutationObserver(() => {
      if (!viewer.isConnected || (modal && !modal.classList.contains("show"))) dispose();
    });
    function dispose() {
      disposed=true;
      if(release===dispose)release=undefined;
      visibility.disconnect();
      document.removeEventListener('visibilitychange',syncPlayback);
      observer.disconnect();
      player?.dispose();
      player = undefined;
    }
    function showFallback() {
      dispose();
      canvas.hidden = controls.hidden = comparison.hidden = true;
      status.hidden = false;
      status.textContent = exercise.instructions?.ru
        ? "3D-модель недоступна. Техника упражнения описана ниже."
        : "3D-модель недоступна.";
      fallback.hidden = !fallback.querySelector("img");
    }
    function syncPlayback() {
      if (!player||disposed)return;
      if (paused||document.hidden||!visible) player.pause();
      else player.play();
      button.textContent = paused ? "Пуск" : "Пауза";
      button.setAttribute("aria-label", paused ? "Воспроизвести" : "Пауза");
    }
    async function load() {
      status.hidden = false;
      status.textContent = "Загружаем 3D-модель…";
      sex.disabled = true;
      comparison.hidden = true;
      const loaded = await player.load(clip, selectedSex(), muscleWeights);
      if (!loaded || !player || !viewer.isConnected) return;
      sex.disabled = false;
      fallback.hidden = true;
      status.hidden = true;
      controls.hidden = false;
      if (camera.value === "custom") camera.value = "default";
      selectAngle();
      comparison.hidden = !mistakes.length;
      if (compared) compare();
      syncPlayback();
    }
    observer.observe(modal || root.parentNode, {childList: true, subtree: true, attributes: true, attributeFilter: ["class"]});
    canvas.addEventListener("webglcontextlost", showFallback, {once: true});
    try {
      const {ExercisePlayer} = await import("./assets/exercise-3d/player.mjs?v=892");
      if (disposed||!viewer.isConnected || (modal && !modal.classList.contains("show"))) return dispose();
      player = new ExercisePlayer(canvas, {data, localData, onCameraGesture: () => { camera.value = "custom"; }});
      const lowPower=navigator.connection?.saveData||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4;
      player.renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1.25:2));
      // Three.js TOUCH.ROTATE is 0. Keep native scrolling on the surrounding sheet.
      player.controls.touches.ONE = 0;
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
