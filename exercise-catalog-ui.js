"use strict";
(() => {
  const W = window,
    D = document,
    A = WorkoutDomain,
    rows = W.UNVRSL_EXERCISES,
    esc = W.esc;
  let query = "",
    body = "all",
    equipment = "all",
    limit = 24,
    searchTimer,
    usageCache = null,
    usageSignature = "",
    listSignature = "", renderedFilterSignature = "", renderedCount = 0, renderedList = null;
  const normalized = rows.map((e) => ({
    e,
    search: A.norm(
      [
        e.n,
        e.sourceName,
        ...(e.aliases || []),
        BP_RU[e.bp],
        EQ_RU[e.eq],
        ruTarget(e.tg), ...(e.secondary||[]).map(ruTarget),
      ].join(" "),
    ),
  }));
  const alphabetical=normalized.slice().sort((a,b)=>a.e.n.localeCompare(b.e.n,"ru"));
  function usage() {
    const signature = st.sessions
      .map((s) => `${s.id}:${s.updatedAt || s.ended}`)
      .join("|");
    if (signature === usageSignature && usageCache) return usageCache;
    usageSignature = signature;
    const map = new Map();
    for (const s of (st.sessions || []).filter(
      (x) => x.ended && !x.pendingCompletion,
    ))
      for (const e of s.ex || []) {
        const count = (e.set || []).filter((x) =>
          A.complete(e, x, workoutRegistry),
        ).length;
        if (count) {
          const key = workoutRegistry.identity(e),
            old = map.get(key) || { count: 0, date: 0 };
          old.count += count;
          old.date = Math.max(old.date, s.ended || s.started || 0);
          map.set(key, old);
        }
      }
    return (usageCache = map);
  }
  function favorite(e) {
    return (st.favorites || []).some((id) => id === e.id || id === e.rawId);
  }
  const LOCAL_GIF_BY_ID = Object.freeze({
    "canon:weighted_hyperextension": "assets/exercises/weighted-hyperextension-v424.gif",
    "canon:box_jump": "assets/exercises/box-jump-v424.gif",
    "canon:weighted_pushup": "assets/exercises/weighted-pushup-v424.gif",
    "canon:weighted_dip": "assets/exercises/weighted-dip-v424.gif",
    "unvrsl:hip-thrust-smith": "assets/exercises/hip-thrust-smith-v424.gif",
    "unvrsl:hip-thrust-machine": "assets/exercises/hip-thrust-machine-v424.gif",
    "canon:barbell_hip_thrust": "assets/exercises/hip-thrust-barbell-v424.gif",
  });
  const exerciseGif = (e) => LOCAL_GIF_BY_ID[e.id] || e.gif || e.gif_url || "";
  const media = (e) =>
    e.image || LOCAL_GIF_BY_ID[e.id] || (e.gif && !/\.gif(?:\?|$)/i.test(e.gif) ? e.gif : "");
  const url = (path) =>
    !path
      ? ""
      : /^(https?:|data:)/.test(path)
        ? path
        : path.startsWith("assets/")
          ? path
          : mediaUrl(path);
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (!target.isConnected || target.dataset.failed) {observer.unobserve(target);return}
        if (isIntersecting) {
          if (target.dataset.src && !target.getAttribute("src"))
            target.src = target.dataset.src;
          if(target.dataset.animated!=="1")observer.unobserve(target);
        } else if (target.dataset.animated === "1")
          target.removeAttribute("src");
      }),
    { rootMargin: "100px" },
  );
  function observe(root=D) {
    for (const image of root.querySelectorAll("img[data-exercise-media]")) {
      if (image.dataset.observed) continue;
      image.dataset.observed = "1";
      image.addEventListener(
        "error",
        () => {
          if(image.dataset.still && image.src!==image.dataset.still && image.getAttribute("src")!==image.dataset.still){
            image.dataset.animated="0";
            image.src=image.dataset.src=image.dataset.still;
            const toggle=D.getElementById("motion745");
            if(toggle)toggle.hidden=true;
            observer.unobserve(image);
            return;
          }
          image.dataset.failed = "1";
          image.removeAttribute("src");
          image.style.display = "none";
          const placeholder=D.createElement("span");
          placeholder.textContent=image.closest(".catalog392-media")?"Демонстрация недоступна":"◇";
          image.after(placeholder);
          observer.unobserve(image);
        },
        { once: true },
      );
      observer.observe(image);
    }
  }
  function card(e) {
    const src = media(e), gif = exerciseGif(e), animated = src && src === gif && /\.gif(?:\?|$)/i.test(src);
    return `<article class="card exlib catalog392-row" data-id="${esc(e.id)}"><button class="catalog392-open" onclick="openExerciseDetail('${encodeURIComponent(e.id)}')"><span class="catalog392-thumb">${src ? `<img data-exercise-media ${animated ? 'data-animated="1"' : ''} data-src="${esc(url(src))}" alt="" width="72" height="72" loading="lazy" decoding="async">` : '<span aria-label="Изображение пока отсутствует">◇</span>'}</span><span><b>${esc(e.n)}</b><small>${e.bp === "cardio" ? "Кардио" : `${esc(BP_RU[e.bp] || e.bp)} · ${esc(EQ_RU[e.eq] || e.eq)}`}</small></span></button><button class="star-btn ${favorite(e) ? "on" : ""}" aria-pressed="${favorite(e)}" aria-label="Избранное: ${esc(e.n)}" onclick="toggleFavorite('${esc(e.id)}')"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="${favorite(e)?"currentColor":"none"}" aria-hidden="true"><path d="M12 3 15 9 22 10 17 15 18 22 12 18.5 6 22 7 15 2 10 9 9Z"/></svg></button></article>`;
  }
  function filtered(u, byUsage) {
    const q = A.norm(query).split(/\s+/).filter(Boolean);
    const result=(byUsage?normalized:alphabetical)
      .filter(
        ({ e, search }) =>
          q.every(word=>search.includes(word)) &&
          (equipment === "all" || e.eq === equipment) &&
          (body === "all" ||
            (body === "new" && e.addedIn>=745) ||
            (body === "favorites" && favorite(e)) ||
            (body === "frequent" && u.has(e.id)) ||
            (body === "recent" &&
              ((st.recentExercises || []).includes(e.id) || u.has(e.id))) ||
            e.bp === body),
      )
      .map((x) => x.e);
    return byUsage?result.sort((a,b)=>body==="frequent"
      ?(u.get(b.id)?.count||0)-(u.get(a.id)?.count||0)
      :(u.get(b.id)?.date||0)-(u.get(a.id)?.date||0)):result;
  }
  function renderList() {
    const el = D.getElementById("exList");
    if (!el) return;
    const byUsage=body==="frequent"||body==="recent",
      u=byUsage?usage():null,
      filterSig=JSON.stringify([query,body,equipment,st.favorites,byUsage?usageSignature:null,body==="recent"?st.recentExercises:null]),
      sig=JSON.stringify([filterSig,limit]);
    if(listSignature===sig&&renderedList===el&&el.childElementCount)return;
    const f=filtered(u,byUsage), count=Math.min(limit,f.length);
    listSignature=sig;
    const more=f.length>limit?'<button class="btn full" data-catalog-more onclick="showMoreExercises()">Показать ещё</button>':"";
    // Pagination preserves existing cards, image downloads and scroll anchors.
    if(renderedList===el&&renderedFilterSignature===filterSig&&renderedCount>0&&count>renderedCount&&el.querySelector('[data-catalog-more]')){
      el.querySelector('[data-catalog-more]').remove();
      el.insertAdjacentHTML('beforeend',f.slice(renderedCount,count).map(card).join('')+more);
    }else{
      el.querySelectorAll("img[data-exercise-media]").forEach(x=>observer.unobserve(x));
      el.innerHTML=f.slice(0,count).map(card).join("")+more+(!f.length?'<p class="muted">Ничего не найдено. Попробуй убрать один из фильтров.</p>':"");
    }
    renderedList=el;renderedFilterSignature=filterSig;renderedCount=count;
    D.getElementById("catalogCount").textContent =
      `${f.length} из ${rows.length}`;
    const reset=D.getElementById("reset745");
    if(reset)reset.hidden=!(query||body!=="all"||equipment!=="all");
    D.querySelectorAll("#exercises .filterchip").forEach(b=>b.setAttribute("aria-pressed",String(b.classList.contains("on"))));
    observe(el);
  }
  W.catalogRecords = catalogRecords = () => rows;
  W.UNVRSL_FINAL_EXERCISES = () => rows;
  W.renderExerciseResults = renderExerciseResults = renderList;
  W.exercisesPage = exercisesPage = function () {
    const root = D.getElementById("exercises");
    if (!root) return;
    if (root.dataset.canonicalCatalog !== "392") {
      root.dataset.canonicalCatalog = "392";
      root.innerHTML = `<div class="library745"><h2>Упражнения</h2><span class="muted" aria-live="polite" id="catalogCount"></span><button type="button" id="reset745" hidden>Сбросить</button></div><input type="search" id="exSearch" class="search" aria-label="Поиск упражнений" placeholder="Название, мышца или оборудование" value="${esc(query)}"><div class="filterbar" id="bodyFilters">${["all", "new", "favorites", "frequent", "recent", ...new Set(rows.map((x) => x.bp))].map((v) => `<button class="filterchip ${body === v ? "on" : ""}" data-filter="${esc(v)}">${esc({ all: "Все", new: "Новые", favorites: "★ Избранные", frequent: "Частые", recent: "Недавние" }[v] || BP_RU[v] || v)}</button>`).join("")}</div><div class="section">ОБОРУДОВАНИЕ</div><div class="filterbar" id="catalogEquipment" aria-label="Оборудование">${["all", ...new Set(rows.map((x) => x.eq))].map((v) => `<button class="filterchip ${equipment === v ? "on" : ""}" data-equipment="${esc(v)}">${v === "all" ? "Все" : esc(EQ_RU[v] || v)}</button>`).join("")}</div><div id="exList"></div>`;
      root.querySelector("#reset745").onclick=()=>{
        clearTimeout(searchTimer);
        root.querySelector("#exSearch").value=query="";
        body=equipment="all";limit=24;
        root.querySelectorAll("[data-filter],[data-equipment]").forEach(b=>b.classList.toggle("on",(b.dataset.filter||b.dataset.equipment)==="all"));
        root.querySelectorAll(".filterbar").forEach(bar=>bar.scrollLeft=0);
        renderList();
      };
      root.querySelector("#exSearch").addEventListener("input", (e) => {
        query = e.target.value;
        limit = 24;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(renderList, 90);
      });
      root.querySelector("#bodyFilters").addEventListener("click", (e) => {
        const b = e.target.closest("[data-filter]");
        if (b) {
          body = b.dataset.filter;
          limit = 24;
          root
            .querySelectorAll("[data-filter]")
            .forEach((x) => x.classList.toggle("on", x === b));
          renderList();
        }
      });
      root.querySelector("#catalogEquipment").addEventListener("click", (e) => {
        const b = e.target.closest("[data-equipment]");
        if (!b) return;
        equipment = b.dataset.equipment;
        limit = 24;
        root
          .querySelectorAll("[data-equipment]")
          .forEach((x) => x.classList.toggle("on", x === b));
        renderList();
      });
    }
    renderList();
  };
  W.showMoreExercises = () => {
    limit += 24;
    renderList();
  };
  W.toggleFavorite = toggleFavorite = (id) => {
    const row = workoutRegistry.resolve(id);
    if (!row) return;
    const was = favorite(row);
    st.favorites = (st.favorites || []).filter(
      (x) => x !== row.id && x !== row.rawId,
    );
    if (!was) st.favorites.push(row.id);
    save();
    renderList();
  };
  W.findExercise = findExercise = (token) =>
    workoutRegistry.resolve(decodeURIComponent(token || ""));
  W.openExerciseDetail = openExerciseDetail = (token) => {
    const e = findExercise(token);
    if (!e) return;
    st.recentExercises = [
      e.id,
      ...(st.recentExercises || []).filter((x) => x !== e.id),
    ].slice(0, 30);
    save();
    renderExerciseDetail(e);
  };
  W.openExerciseDetailByName = openExerciseDetailByName = (token) => {
    const e = workoutRegistry.resolve(decodeURIComponent(token || ""));
    if (e) renderExerciseDetail(e);
    else toast("Карточка упражнения не найдена");
  };
  const list = (items) =>
    `<ul>${(items || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  function maximumCard(e, strength, profile, estimateExercise=e) {
    const type = A.loadType(e, workoutRegistry);
    if (e.resultRule?.e1rm === false || ["time", "distance", "repetitions_only", "bodyweight_only"].includes(type))
      return `<section class="catalog394-estimate"><h3>Результаты</h3><p class="muted small">Для этого упражнения 1ПМ не рассчитывается. Лучший результат смотри в истории ниже.</p></section>`;
    const body = type === "bodyweight_added" || type === "bodyweight_assisted";
    const suffix=type==="bodyweight_added"?" на поясе":type==="per_dumbbell"?" на гантель":type==="per_side"?" суммарно":type==="machine_stack"?" на этом тренажёре":"";
    const units = type === "per_dumbbell" ? "на одну гантель" : type === "per_side" ? "на одну сторону" : body ? "дополнительный вес" : "рабочий вес";
    const kg = v=>Number(v).toLocaleString("ru-RU",{maximumFractionDigits:1});
    const baseline = ["external_total","machine_stack","per_dumbbell"].includes(type) && type===A.loadType(estimateExercise,workoutRegistry) && strength.estimate>0 ? strength.estimate : "";
    const confidence = { "низкая":"Низкая", "средняя":"Средняя", "высокая":"Высокая" }[strength.confidence] || strength.confidence;
    const icon = (path)=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return `<section class="catalog394-estimate"><div class="catalog394-max catalog761-head"><div><h3>Разовый максимум</h3><small class="muted">Расчёт по истории</small></div><b>${strength.estimate!=null ? `${kg(strength.estimate)} <span class="catalog762-unit">кг${suffix}</span>` : "Пока нет данных"}</b></div><p class="muted small catalog761-confidence">${strength.estimate!=null?`${esc(confidence)} уверенность · ${strength.currentSessionCount} ${strength.currentSessionCount%10===1&&strength.currentSessionCount%100!==11?"тренировка":strength.currentSessionCount%10>=2&&strength.currentSessionCount%10<=4&&!(strength.currentSessionCount%100>=12&&strength.currentSessionCount%100<=14)?"тренировки":"тренировок"}`:"Запиши рабочий подход и укажи усилие (RPE) или запас повторений (RIR)."}${strength.confirmed?` Выполнено на один повтор – ${strength.confirmed.toFixed(1)} кг${suffix}.`:""}</p><details class="manual745" open><summary>${icon('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1m3 0h1m3 0h1M8 16h1m3 0h1m3 0h1"/>')}<span>Калькулятор 1ПМ</span></summary><div class="catalog394-fields"><label>Вес, кг ${units==="рабочий вес"?"":`<small>${esc(units)}</small>`}<input id="manualMaxWeight" inputmode="decimal" type="text" placeholder="60" value="${body ? "0" : ""}" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label><label>Повторения ${A.legReps(e)?`<small>На ногу</small>`:""}<input id="manualMaxReps" inputmode="numeric" type="text" placeholder="8" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label></div>${body ? `<label class="catalog394-body">Масса тела, кг <small>необязательно · для оценки общей нагрузки</small><input id="manualMaxBody" inputmode="decimal" type="text" placeholder="Укажи фактическую массу" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label>` : ""}<div class="catalog394-fields catalog761-effort"><label><span>RPE <span class="catalog762-field-hint">· усилие</span></span><select id="manualRpe" onchange="syncManualMaximumEffort('${encodeURIComponent(e.id)}','rpe')"><option value="10">10 · отказ</option><option value="9">9</option><option value="8">8</option><option value="7">7</option></select></label><label><span>RIR <span class="catalog762-field-hint">· запас</span></span><select id="manualReserve" onchange="syncManualMaximumEffort('${encodeURIComponent(e.id)}','rir')"><option value="0">0 · отказ</option><option value="1">1 повтор</option><option value="2">2 повтора</option><option value="3">3 повтора</option></select></label></div><div class="catalog394-result catalog762-result" aria-live="polite"><small class="muted">Расчётный максимум</small><div class="catalog762-result-row"><b id="manualMaxResult" data-empty data-history="${esc(String(baseline))}">Введи вес и повторения</b><span id="manualMaxDelta" class="muted" hidden></span></div><small id="manualMaxMeta" class="muted" hidden></small></div><details class="catalog762-info"><summary><span>Формула Эпли · ${profile.available?.length?"доступные веса":`шаг ${esc(kg(profile.step))} кг`}</span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>')}</summary><p class="muted small">${profile.available?.length?`Доступные веса: ${esc(profile.available.join(" / "))} кг. `:""}Расчёт учитывает запас повторений. Повторы + RIR – до 12; свыше 10 точность снижается. Ручной расчёт не влияет на историю и автовес.</p></details></details></section>`;
  }
  W.syncManualMaximumEffort = (token, source) => {
    const rpe = D.getElementById("manualRpe"), rir = D.getElementById("manualReserve");
    if (!rpe || !rir) return;
    if (source === "rpe") rir.value = String(10 - Number(rpe.value));
    else rpe.value = String(10 - Number(rir.value));
    W.calculateExerciseMaximum(token);
  };
  W.calculateExerciseMaximum = (token) => {
    const e = workoutRegistry.resolve(decodeURIComponent(token));
    const output = D.getElementById("manualMaxResult");
    if (!e || !output) return;
    output.setAttribute?.("data-empty","");
    const delta = D.getElementById("manualMaxDelta"), meta = D.getElementById("manualMaxMeta");
    if(delta){delta.hidden=true;delta.textContent="";}
    if(meta){meta.hidden=true;meta.textContent="";}
    const kg = v=>Number(v).toLocaleString("ru-RU",{maximumFractionDigits:1});
    const show = (value, comparable=true)=>{
      output.removeAttribute?.("data-empty");
      if(meta){meta.hidden=false;meta.textContent=`${kg(weight)} кг × ${reps} · RPE ${10-reserve}`;}
      const baseline=Number(output.dataset?.history);
      if(delta&&comparable&&baseline>0&&value>0){
        const diff=Math.round((value-baseline)*10)/10;
        delta.textContent=`${diff>0?"+":""}${kg(diff)} кг к истории`;
        delta.hidden=false;
      }
    };
    const weight = D.getElementById("manualMaxWeight")?.value.trim().replace(",", ".");
    const reps = D.getElementById("manualMaxReps")?.value.trim();
    const body = D.getElementById("manualMaxBody")?.value.trim().replace(",", ".");
    if (weight === "" || reps === "") { output.textContent = "Введи вес и повторения"; return; }
    const type = A.loadType(e, workoutRegistry);
    if (body && (!/^\d+(?:\.\d+)?$/.test(body)||!(Number(body)>0))) {
      output.textContent = "Проверь массу тела";
      return;
    }
    const reserve=Number(D.getElementById("manualReserve")?.value||0);
    if(!/^\d+(?:\.\d+)?$/.test(weight)||!/^\d+$/.test(reps)||Number(reps)+reserve>12){
      output.textContent="Проверь вес и повторы. Вместе с запасом – до 12.";return;
    }
    const result = A.manualOneRepMax(e, weight, reps, workoutRegistry, body || null,reserve);
    if(type==="bodyweight_added"){
      const total=A.manualTotalMax(e,weight,reps,workoutRegistry,body,reserve);
      const kg=v=>v.toLocaleString("ru-RU",{maximumFractionDigits:1});
      output.textContent=[
        result>0?`Для программы · +${kg(result)} кг по весу на поясе.`:"",
        total>0?`С учётом тела · ${kg(total)} кг всего, из них +${kg(total-Number(body))} кг на поясе.`:""
      ].filter(Boolean).join(" ")||"Укажи массу тела или дополнительный вес и повторы.";
      if(result>0||total>0)show(result,false);
      return;
    }
    output.textContent = result == null ? "Проверь вес и повторения (от 1 до 12)" : `${kg(result)} кг${type === "per_dumbbell" ? " на гантель" : type === "per_side" ? " общей нагрузки" : ""}`;
    if(result!=null)show(result);
  };
  W.renderExerciseDetail = renderExerciseDetail = function (input) {
    const e = workoutRegistry.resolve(input) || input,
      c = e.coaching || {},
      hist = A.history(e, [...(W.trainingLoadModel292?.history?.()||st.sessions).filter(s=>s.id!==st.current?.id),...(st.current?[st.current]:[])], workoutRegistry, {
        userId: W.cloud?.user?.id,
      }),
      active=(st.current?.ex||[]).find(x=>workoutRegistry.identity(x)===workoutRegistry.identity(e)),
      estimateExercise=active||hist[0]?.exercise||e,
      selectedEquipment=W.equipmentProfileResolve405?.(estimateExercise),
      p=A.profile(selectedEquipment?{...estimateExercise,equipmentProfile:selectedEquipment}:estimateExercise,workoutRegistry,st.exerciseWeightProfiles||{}),
      strength=A.strengthEstimate(estimateExercise,hist,workoutRegistry,st.bw||[]),
      animation = url(exerciseGif(e) || e.image), still=url(e.image),
      canToggle=still && still!==animation && /\.gif(?:\?|$)/i.test(animation),
      paused=canToggle && W.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
      gif=paused?still:animation,
      maxCard = maximumCard(e, strength, p, estimateExercise);
    modal(
      `<div class="row between"><h2>${esc(e.n)}</h2><button class="btn" onclick="closeModal()" aria-label="Закрыть">✕</button></div>${e.mediaUnavailable && !gif ? "" : `<div class="exercise-media catalog392-media">${gif ? `<img data-exercise-media data-animated="${/\.gif(?:\?|$)/i.test(gif) ? 1 : 0}" data-still="${esc(still)}" data-src="${esc(gif)}" alt="${esc(e.n)}" width="400" height="400" decoding="async">` : "<span>Для этого упражнения ещё нет проверенного изображения</span>"}</div>`}${canToggle?`<button id="motion745" type="button" class="btn full">${paused?"Показать движение":"Показать стоп-кадр"}</button>`:""}<p class="target745">${esc(ruTarget(e.tg))} · ${esc(EQ_RU[e.eq] || e.eq)}</p><p class="muted small">Дополнительные мышцы: ${esc((e.secondary || []).map(ruTarget).join(", "))}</p><p class="muted small">${e.type === "isolation" ? "Изолирующее" : "Многосуставное"} · ${esc({ external_total: "Общий внешний вес", per_dumbbell: "Вес одной гантели", per_side: "Вес на сторону", bodyweight_only: "Собственный вес", bodyweight_added: "Собственный вес и дополнительное отягощение", bodyweight_assisted: "Величина помощи", machine_stack: "Вес тренажёра", time: "Время", distance: "Дистанция", repetitions_only: "Повторения" }[e.loadType] || e.loadType)}</p>${e.effortGuide ? `<p class="muted small">${esc(e.effortGuide)}</p>` : ""}<h3>Исходное положение</h3><p>${esc(c.start || "Не заполнено")}</p><h3>Движение</h3>${list(c.sequence)}<details class="tech745"><summary>Дыхание, акценты и ошибки</summary><h3>Дыхание</h3><p>${esc(c.breathing || "Не заполнено")}</p><h3>Технические акценты</h3>${list(c.cues)}<h3>Частые ошибки</h3>${list(c.mistakes)}<h3>Безопасность</h3>${list(c.safety)}</details>${maxCard}${
        hist.length
          ? '<h3 class="catalog762-record-title"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M8 21h8m-4-4v4M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/></svg>Лучшие результаты</h3>' +
            A.bestResults(e, hist, workoutRegistry)
              .map((x) => {
                const [value,effort]=x.result.split(/ · (?=RP[EI]|RIR)/);
                return `<div class="catalog762-record">${x.label==="Лучший результат"?"":`<small class="muted">${esc(x.label)}</small>`}<div><b>${esc(value)}</b>${effort?`<span class="muted">${esc(effort)}</span>`:""}</div></div>`;
              }).join("")
          : ""
      }<h3>История рабочих подходов</h3>${
        hist.length
          ? hist
              .slice(0, 30)
              .map(
                (x) =>
                  `<div class="listline"><span class="muted">${esc(x.session.date)}</span><p>${esc(A.setLabel(x.exercise, x.set, workoutRegistry))}</p></div>`,
              )
              .join("")
          : '<p class="muted">Завершённых рабочих подходов пока нет.</p>'
      }<button class="btn primary full" onclick="addToPlanSheet('${encodeURIComponent(e.id)}')">Добавить в план</button>${e.mediaUnavailable || e.mediaProvenance?.kind?.startsWith('generated') ? '' : e.id === 'canon:machine_shoulder_press' ? '<p class="muted small">Анимация © FitnessProgramer. Использование требует разрешения правообладателя.</p>' : '<p class="muted small">© Gym visual &mdash; https://gymvisual.com/</p>'}`,
    );
    const toggle=D.getElementById("motion745");
    if(toggle)toggle.onclick=()=>{
      const img=D.querySelector(".catalog392-media img");
      if(!img)return;
      const play=img.dataset.src===still;
      img.dataset.animated=play?"1":"0";
      img.src=img.dataset.src=play?animation:still;
      toggle.textContent=play?"Показать стоп-кадр":"Показать движение";
      observer.observe(img);
    };
    observe();
  };
  W.historySetsFor = historySetsFor = (n, sourceId) =>
    A.history({ n, sourceId }, st.sessions, workoutRegistry).map((x) => ({
      date: x.session.date,
      w: A.number(x.set.w) ?? 0,
      r: A.number(x.set.r),
      rpe: x.set.rpe ?? "",
      exercise: x.exercise,
      set: x.set,
      session: x.session,
    }));
  W.bestEstimateFor = bestEstimateFor = (n, sourceId) => {
    const a = historySetsFor(n, sourceId)
      .map((x) => ({
        ...x,
        est: A.e1rm(x.exercise, x.set, x.session, workoutRegistry, st.bw),
      }))
      .filter((x) => x.est != null)
      .sort((a, b) => b.est - a.est);
    return a[0] || null;
  };
  W.recordsFor = recordsFor = (n) => {
    const a = historySetsFor(n);
    return {
      count: a.length,
      best: a.length ? Math.max(...a.map((x) => x.w)) : 0,
    };
  };

  const style = D.createElement("style");
  style.textContent =
    "#exercises{padding-bottom:calc(140px + env(safe-area-inset-bottom))}.catalog392-row{display:flex;align-items:center;gap:8px;content-visibility:auto;contain-intrinsic-size:auto 108px}.catalog392-open{display:flex;align-items:center;gap:14px;flex:1;text-align:left;min-width:0}.catalog392-open b{font-size:18px;line-height:1.3}.catalog392-open small{display:block;color:#999;margin-top:6px}.catalog392-thumb{display:grid;place-items:center;width:72px;height:72px;flex:none;background:#fafafa;border-radius:14px;overflow:hidden;color:#b9b9bf}.catalog392-thumb img{width:72px;height:72px;object-fit:contain}.catalog392-media{aspect-ratio:1;background:#fafafa!important;border-radius:22px;display:grid;place-items:center;overflow:hidden;color:#666}.catalog392-media img{width:100%;height:100%;object-fit:contain!important}.catalog392-media span{padding:32px;text-align:center}";
  style.textContent += ".catalog394-estimate{background:#252229;border:1px solid #403846;border-radius:19px;padding:17px;margin:20px 0}.catalog394-estimate h3{margin:0 0 14px}.catalog394-estimate h4{margin:20px 0 12px}.catalog394-max{display:flex;justify-content:space-between;align-items:center;gap:10px}.catalog394-max b{font-size:22px;color:var(--accent)}.catalog394-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.catalog394-fields label,.catalog394-body{display:block;font-size:14px;font-weight:600}.catalog394-fields small,.catalog394-body small{display:block;color:#999;font-weight:400;margin:3px 0}.catalog394-fields input,.catalog394-body input{width:100%;margin-top:8px;min-height:48px;border-radius:11px;text-align:center}.catalog394-body{margin-top:14px}.catalog394-result{background:var(--accent-soft);border-radius:12px;padding:15px;margin:14px 0;color:var(--accent-ink);font-weight:700}";
  style.textContent+=`
    #exercises .library745{display:flex;gap:10px;align-items:center;margin:8px 0 14px;flex-wrap:wrap}
    #exercises .library745 h2{margin:0}
    #catalogCount{font-size:13px;font-variant-numeric:tabular-nums}
    #reset745{margin-left:auto;color:var(--text);font-size:13px;font-weight:600;min-height:36px}
    #reset745[hidden],#motion745[hidden]{display:none!important}
    html body #exercises #exList .catalog392-row{padding:9px 10px!important;gap:4px;contain-intrinsic-size:auto 86px}
    html body #exercises #exList .catalog392-thumb{border-radius:15px!important;background:white!important}
    html body #exercises #exList .catalog392-open{gap:11px;padding:0;align-items:center}
    html body #exercises #exList .catalog392-open b{font-size:15px!important;line-height:1.28;overflow-wrap:anywhere}
    html body #exercises #exList .catalog392-open small{font-size:12px;color:var(--muted);margin-top:4px}
    html body #exercises #exList .star-btn{display:grid;place-items:center;min-width:42px;min-height:44px;padding:0!important;color:var(--muted)!important}
    html body #exercises #exList .star-btn.on{color:var(--accent)!important}
    #modal .catalog392-media{width:min(100%,32vh,310px)!important;margin:12px auto;height:auto!important;background:white!important}
    #modal .target745{font-weight:700}
    #modal .catalog394-estimate{background:var(--panel2)!important;color:var(--text);border:1px solid var(--border);padding:14px;margin:14px 0}
    #modal .catalog394-max{flex-wrap:wrap}
    #modal .catalog394-max b{font-size:19px;color:var(--text)}
    #modal .catalog394-result{color:var(--text);background:var(--panel)}
    #modal .catalog394-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
    #modal .catalog394-fields input,#modal .catalog394-body input{font-size:16px;min-width:0}
    #modal .manual745 summary,#modal .tech745 summary{font-weight:650;cursor:pointer;padding:13px 0}
    #modal .reserve745{display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:14px;margin-top:12px}
    #modal .reserve745 select{max-width:53%;min-height:44px;font-size:16px;background:var(--panel);color:var(--text);border-radius:12px}
    #modal .catalog394-estimate{padding:12px;margin:10px 0;border-radius:16px}
    #modal .catalog761-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0}
    #modal .catalog761-head h3{margin:0 0 2px;font-size:17px;line-height:1.2}
    #modal .catalog761-head small{font-size:12px}
    #modal .catalog761-head b{font-size:21px;line-height:1.15;text-align:right;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;max-width:100%}
    #modal .catalog761-confidence{margin:6px 0 8px;font-size:12px;line-height:1.35}
    #modal .manual745{border-top:1px solid var(--border);margin:0}
    #modal .manual745 summary{padding:10px 0;min-height:44px;box-sizing:border-box;font-size:14px;line-height:24px}
    #modal .manual745 .catalog394-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 8px}
    #modal .manual745 label{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:13px;font-weight:600;line-height:1.25}
    #modal .manual745 label small{font-size:11px;line-height:1.25;font-weight:400;color:var(--muted);margin:0}
    #modal .manual745 input,#modal .manual745 select{box-sizing:border-box;width:100%;min-width:0;min-height:44px;height:44px;margin:0;padding:8px 10px;border:1px solid var(--border);border-radius:11px;background:var(--panel);color:var(--text);font-size:16px;line-height:1.2}
    #modal .manual745 .catalog394-body{margin:0 0 8px}
    #modal .catalog761-note{margin:7px 0 0;font-size:11px;line-height:1.35}
    #modal .manual745 .catalog394-result{margin:8px 0 0;padding:10px 11px;border-radius:12px;font-size:15px;line-height:1.35;min-height:0}
    #modal .catalog761-head b{font-size:26px;letter-spacing:-.025em}
    #modal .catalog762-unit{font-size:13px;font-weight:600;letter-spacing:0;color:var(--muted)}
    #modal .manual745>summary{display:flex;align-items:center;gap:7px;list-style:none;padding:9px 0}
    #modal .manual745>summary::-webkit-details-marker,#modal .catalog762-info>summary::-webkit-details-marker{display:none}
    #modal .manual745>summary::after{content:"";margin-left:auto;width:8px;height:8px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);margin-right:4px}
    #modal .manual745[open]>summary::after{transform:rotate(225deg)}
    #modal .catalog762-field-hint{font-weight:400;color:var(--muted)}
    #modal .manual745 .catalog394-fields label{align-self:stretch}
    #modal .manual745 .catalog394-fields input,#modal .manual745 .catalog394-fields select{margin-top:auto}
    #modal .manual745 .catalog762-result{display:flex;flex-direction:column;gap:4px;padding:12px;background:var(--panel);font-weight:400}
    #modal .catalog762-result small{font-size:12px;line-height:1.35}
    #modal .catalog762-result-row{display:flex;align-items:baseline;justify-content:space-between;gap:5px 10px;flex-wrap:wrap}
    #modal #manualMaxResult{font-size:23px;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    #modal #manualMaxResult[data-empty]{font-size:15px}
    #modal #manualMaxDelta{font-size:11px;font-variant-numeric:tabular-nums}
    #modal .catalog762-info{margin-top:5px}
    #modal .catalog762-info>summary{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:36px;font-size:12px;font-weight:400;color:var(--muted);list-style:none;padding:3px 0}
    #modal .catalog762-info p{margin:0 0 4px;font-size:12px;line-height:1.4}
    #modal .catalog762-record-title{display:flex;align-items:center;gap:7px;margin:12px 0 8px;font-size:16px}
    #modal .catalog762-record{border:1px solid var(--border);background:var(--panel);border-radius:13px;padding:11px 12px;margin:0 0 8px}
    #modal .catalog762-record>div{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap}
    #modal .catalog762-record b{font-size:18px;font-variant-numeric:tabular-nums}
    #modal .catalog762-record span{font-size:13px}
    #modal .catalog762-result [hidden]{display:none!important}
    @media(max-width:350px){#modal .catalog761-head b{font-size:21px}#modal .manual745{overflow-wrap:anywhere}#modal #manualMaxResult{font-size:20px}}
    @media(prefers-reduced-motion:no-preference){
      .nav button .ico,#exercises .filterchip,#exercises .star-btn svg,.btn{transition:transform .14s ease-out,color .14s ease-out,background-color .14s ease-out}
      .nav button:active .ico,#exercises .filterchip:active,.btn:active{transform:scale(.97)}
      #exercises .star-btn:active svg{transform:scale(.84)}
    }
  `;
  D.head.append(style);
})();
