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
    return `<article class="card exlib catalog392-row" data-id="${esc(e.id)}"><button class="catalog392-open" onclick="openExerciseDetail('${encodeURIComponent(e.id)}')"><span class="catalog392-thumb">${src ? `<img data-exercise-media ${animated ? 'data-animated="1"' : ''} data-src="${esc(url(src))}" alt="" width="72" height="72" loading="lazy" decoding="async">` : W.UNVRSL_3D_MODELS?.clips[e.id] ? '<span aria-label="Есть 3D-демонстрация">3D</span>' : '<span aria-label="Изображение пока отсутствует">◇</span>'}</span><span><b>${esc(e.n)}</b><small>${e.bp === "cardio" ? "Кардио" : `${esc(BP_RU[e.bp] || e.bp)} · ${esc(EQ_RU[e.eq] || e.eq)}`}</small></span></button><button class="star-btn ${favorite(e) ? "on" : ""}" aria-pressed="${favorite(e)}" aria-label="Избранное: ${esc(e.n)}" onclick="toggleFavorite('${esc(e.id)}')"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="${favorite(e)?"currentColor":"none"}" aria-hidden="true"><path d="M12 3 15 9 22 10 17 15 18 22 12 18.5 6 22 7 15 2 10 9 9Z"/></svg></button></article>`;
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
  function maximumCard(e, strength, profile, estimateExercise=e, records=[]) {
    const type = A.loadType(e, workoutRegistry);
    if (e.resultRule?.e1rm === false || ["time", "distance", "repetitions_only", "bodyweight_only"].includes(type))
      return `<div class="ex763-records">${records.map(detailRecord763).join("")||`<p class="muted small">Пока нет результатов</p>`}</div><p class="muted small">Для этого упражнения 1ПМ не рассчитывается.</p>`;
    const body = type === "bodyweight_added" || type === "bodyweight_assisted";
    const suffix=type==="bodyweight_added"?" на поясе":type==="per_dumbbell"?" на гантель":type==="per_side"?" суммарно":type==="machine_stack"?" на этом тренажёре":"";
    const units = type === "per_dumbbell" ? "на одну гантель" : type === "per_side" ? "на одну сторону" : body ? "дополнительный вес" : "рабочий вес";
    const kg = v=>Number(v).toLocaleString("ru-RU",{maximumFractionDigits:1});
    const baseline = ["external_total","machine_stack","per_dumbbell"].includes(type) && type===A.loadType(estimateExercise,workoutRegistry) && strength.estimate>0 ? strength.estimate : "";
    const confidence = { "низкая":"Низкая", "средняя":"Средняя", "высокая":"Высокая" }[strength.confidence] || strength.confidence;
    const icon = (path)=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const sessions=Number(strength.currentSessionCount)||0;
    const countLabel=sessions%10===1&&sessions%100!==11?"тренировка":sessions%10>=2&&sessions%10<=4&&!(sessions%100>=12&&sessions%100<=14)?"тренировки":"тренировок";
    const confidenceLevel={"низкая":1,"средняя":2,"высокая":3}[String(strength.confidence).toLowerCase()]||0;
    return `<div class="ex763-kpis"><section class="ex763-kpi"><small>Расчётный 1ПМ</small><b>${strength.estimate!=null?`${kg(strength.estimate)} <span>кг</span>`:"–"}</b><small>${sessions?esc(sessions+" "+countLabel):"Пока нет данных"}${suffix?esc(suffix):""}</small></section>${records.length?detailRecord763(records[0]):'<section class="ex763-kpi"><small>Лучший результат</small><b>–</b><small>Пока нет данных</small></section>'}</div>${records.length>1?`<div class="ex763-records">${records.slice(1).map(detailRecord763).join("")}</div>`:""}${strength.estimate!=null?`<div class="ex763-confidence"><div><small>Уверенность оценки 1ПМ</small><small>${esc(confidence||"Не определена")}</small></div><div class="ex763-meter" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=confidenceLevel?"filled":""}"></i>`).join("")}</div>${strength.confirmed?`<small>Выполнено на один повтор: ${kg(strength.confirmed)} кг${suffix}</small>`:""}</div>`:""}<section class="catalog394-estimate ex763-calculator"><details class="manual745" open><summary>${icon('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1m3 0h1m3 0h1M8 16h1m3 0h1m3 0h1"/>')}<span>Калькулятор 1ПМ</span></summary><div class="catalog394-fields"><label>Вес, кг ${units==="рабочий вес"?"":`<small>${esc(units)}</small>`}<input id="manualMaxWeight" inputmode="decimal" type="text" placeholder="60" value="${body ? "0" : ""}" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label><label>Повторения ${A.legReps(e)?`<small>На ногу</small>`:""}<input id="manualMaxReps" inputmode="numeric" type="text" placeholder="8" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label></div>${body ? `<label class="catalog394-body">Масса тела, кг <small>необязательно · для оценки общей нагрузки</small><input id="manualMaxBody" inputmode="decimal" type="text" placeholder="Укажи фактическую массу" oninput="calculateExerciseMaximum('${encodeURIComponent(e.id)}')"></label>` : ""}<div class="catalog394-fields catalog761-effort"><label><span>RPE <span class="catalog762-field-hint">· усилие</span></span><select id="manualRpe" onchange="syncManualMaximumEffort('${encodeURIComponent(e.id)}','rpe')"><option value="10">10 · отказ</option><option value="9">9</option><option value="8">8</option><option value="7">7</option></select></label><label><span>RIR <span class="catalog762-field-hint">· запас</span></span><select id="manualReserve" onchange="syncManualMaximumEffort('${encodeURIComponent(e.id)}','rir')"><option value="0">0 · отказ</option><option value="1">1 повтор</option><option value="2">2 повтора</option><option value="3">3 повтора</option></select></label></div><div class="catalog394-result catalog762-result" aria-live="polite"><small class="muted">Расчётный максимум</small><div class="catalog762-result-row"><b id="manualMaxResult" data-empty data-history="${esc(String(baseline))}">Введи вес и повторения</b><span id="manualMaxDelta" class="muted" hidden></span></div><small id="manualMaxMeta" class="muted" hidden></small></div><details class="catalog762-info"><summary><span>Формула Эпли · ${profile.available?.length?"доступные веса":`шаг ${esc(kg(profile.step))} кг`}</span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>')}</summary><p class="muted small">${profile.available?.length?`Доступные веса: ${esc(profile.available.join(" / "))} кг. `:""}Расчёт учитывает запас повторений. Повторы + RIR – до 12; свыше 10 точность снижается. Ручной расчёт не влияет на историю и автовес.</p></details></details></section>`;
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
  function groupDetailHistory763(hist) {
    const groups=new Map();
    for(const row of hist){
      const session=row.session;
      // Use session identity, never the displayed calendar date.
      const key=session.id!=null&&session.id!==""?"id:"+session.id:session;
      if(!groups.has(key))groups.set(key,{session,rows:[]});
      groups.get(key).rows.push(row);
    }
    return [...groups.values()];
  }
  function detailParts763(label) {
    const [main,effort]=String(label).split(/ · (?=RPE|RIR)/);
    const split=main.split(" × ");
    return {load:split.length===2?split[0]:main,reps:split.length===2?split[1]:"",effort:effort||"–"};
  }
  function detailRecord763(record) {
    const parts=detailParts763(record.result);
    return '<section class="ex763-kpi"><small>'+esc(record.label)+'</small><b>'+esc((parts.load+(parts.reps?" × "+parts.reps:"")).replace(/(\d)\.(?=\d)/g,"$1,"))+'</b><small>'+esc(parts.effort==="–"?"":parts.effort)+'</small></section>';
  }
  function detailDate763(session) {
    const raw=String(session.date||"");
    const m=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m)return raw||"Дата не указана";
    return new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).replace(/ г\.$/,"");
  }
  function detailHistoryCard763(group) {
    const sets=group.rows.map(x=>detailParts763(A.setLabel(x.exercise,x.set,workoutRegistry)));
    const columns=sets.some(x=>x.reps!=="");
    return '<section class="ex763-session"><div class="ex763-session-head"><b>'+esc(detailDate763(group.session))+'</b><small>'+sets.length+' подх.</small></div><table><thead><tr><th scope="col">№</th><th scope="col">'+(columns?"Вес":"Результат")+'</th>'+(columns?'<th scope="col">Повторы</th>':'')+'<th scope="col">Усилие</th></tr></thead><tbody>'+sets.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.load.replace(/(\d)\.(?=\d)/g,"$1,"))+'</td>'+(columns?'<td>'+esc(x.reps||"–")+'</td>':'')+'<td>'+esc(x.effort)+'</td></tr>').join("")+'</tbody></table></section>';
  }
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
      records = A.bestResults(e,hist,workoutRegistry),
      groups = groupDetailHistory763(hist),
      maxCard = maximumCard(e, strength, p, estimateExercise, records);
    const target=ruTarget(e.tg),eq=EQ_RU[e.eq]||e.eq||"",kind=e.type==="isolation"?"Изолирующее":e.type==="compound"?"Многосуставное":e.type||"";
    const typeLabel={external_total:"Общий внешний вес",per_dumbbell:"Вес одной гантели",per_side:"Вес на сторону",bodyweight_only:"Собственный вес",bodyweight_added:"Собственный вес и дополнительное отягощение",bodyweight_assisted:"Величина помощи",machine_stack:"Вес тренажёра",time:"Время",distance:"Дистанция",repetitions_only:"Повторения"}[A.loadType(e,workoutRegistry)]||e.loadType||"";
    const techSection=(title,body,open=false)=>'<details class="ex763-tech"'+(open?' open':'')+'><summary>'+esc(title)+'</summary><div>'+body+'</div></details>';
    const mediaBlock=e.mediaUnavailable&&!gif&&!W.UNVRSL_3D_MODELS?.clips[e.id]?"":'<div class="exercise-media catalog392-media">'+(gif?'<img data-exercise-media data-animated="'+(/\.gif(?:\?|$)/i.test(gif)?1:0)+'" data-still="'+esc(still)+'" data-src="'+esc(gif)+'" alt="'+esc(e.n)+'" width="400" height="400" decoding="async">':W.UNVRSL_3D_MODELS?.clips[e.id]?'':'<span>Для этого упражнения ещё нет проверенного изображения</span>')+'</div>';
    const mediaCredit=e.mediaUnavailable||e.mediaProvenance?.kind?.startsWith('generated')?'':e.id==='canon:machine_shoulder_press'?'<p class="muted small">Анимация © FitnessProgramer. Использование требует разрешения правообладателя.</p>':'<p class="muted small">© Gym visual &mdash; https://gymvisual.com/</p>';
    const clip = W.UNVRSL_3D_MODELS?.clips[e.id]?.[0];
    const visualMistakes = W.UNVRSL_3D_MISTAKES?.[clip] || [];
    const breath = c.breathing || (e.bp === "cardio" || typeLabel === "Время"
      ? "Дыши ритмично и подстрой темп под дыхание." : "При умеренной нагрузке выдыхай на усилии, вдыхай при возврате.");
    const paragraph = text => '<p>'+esc(text)+'</p>';
    const coaching = '<h3>Техника выполнения</h3>'+
      techSection("Исходное положение",paragraph(c.start || "Поставь модель на паузу в начале цикла. Проверь положение корпуса, опоры и хват."),true)+
      techSection("Движение",c.sequence?.length?list(c.sequence):paragraph("Посмотри один цикл в режиме «Правильно». На скорости 0,5× легче разобрать последовательность движения."),true)+
      techSection("Дыхание",paragraph(breath))+
      techSection("Технические акценты",c.cues?.length?list(c.cues):paragraph("Сверь траекторию и амплитуду с демонстрацией с двух ракурсов."))+
      techSection("Частые ошибки",
        (c.mistakes?.length ? list(c.mistakes) : "")+
        (visualMistakes.length ? paragraph("Сравни движение в режимах «Правильно» и «С ошибкой».")+list(visualMistakes.map(m=>m.label)) :
          c.mistakes?.length ? "" : paragraph("Подсказки по ошибкам пока отсутствуют.")))+
      techSection("Безопасность",c.safety?.length?list(c.safety):paragraph("Начни с комфортной амплитуды. Если появляется резкая боль или теряется контроль, остановись."));
    const tabs=[["stats","Расчёт"],["tech","Техника"],["history","История"]];
    modal(
      '<div class="row between"><h2>'+esc(e.n)+'</h2><button class="btn" onclick="closeModal()" aria-label="Закрыть">✕</button></div>'+
      '<div class="ex763-root"><div class="ex763-tags">'+[target,eq,kind].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+
      (mediaBlock?'<div class="ex764-media">'+mediaBlock+(canToggle?'<button id="motion745" type="button" class="btn full">'+(paused?"Показать движение":"Показать стоп-кадр")+'</button>':'')+'</div>':'')+
      '<div class="ex763-tabs" role="tablist" aria-label="Карточка упражнения">'+tabs.map(([id,label],i)=>'<button type="button" id="ex763-tab-'+id+'" role="tab" data-detail-tab="'+id+'" aria-controls="ex763-panel-'+id+'" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'">'+label+'</button>').join('')+'</div>'+
      '<section class="ex763-pane" role="tabpanel" id="ex763-panel-stats" aria-labelledby="ex763-tab-stats">'+maxCard+
      '<div class="ex763-heading"><h3>Последняя тренировка</h3>'+(groups.length?'<button type="button" data-detail-history>Вся история ›</button>':'')+'</div>'+
      (groups.length?detailHistoryCard763(groups[0]):'<p class="muted small">Завершённых подходов пока нет.</p>')+'</section>'+
      '<section class="ex763-pane" role="tabpanel" id="ex763-panel-tech" aria-labelledby="ex763-tab-tech" hidden>'+
      '<div class="ex763-muscles"><div><small>Основные мышцы</small><b>'+esc(target)+'</b></div><div><small>Дополнительные мышцы</small><span>'+esc((e.secondary||[]).map(ruTarget).join(", ")||"Не указаны")+'</span></div><div><small>Тип нагрузки</small><span>'+esc(typeLabel)+'</span></div></div>'+
      (e.effortGuide?'<p class="muted small">'+esc(e.effortGuide)+'</p>':'')+
      coaching+mediaCredit+'</section>'+
      '<section class="ex763-pane" role="tabpanel" id="ex763-panel-history" aria-labelledby="ex763-tab-history" hidden><div class="ex763-heading"><h3>История подходов</h3><small>'+esc(String(groups.length))+' трен.</small></div><div id="ex763-history-list">'+(groups.length?groups.slice(0,10).map(detailHistoryCard763).join(""):'<p class="muted small">Завершённых подходов пока нет.</p>')+'</div><button type="button" class="btn full" id="ex763-more"'+(groups.length<=10?' hidden':'')+'>Показать ещё</button></section>'+
      '<button class="btn primary full ex763-add" onclick="addToPlanSheet(\''+encodeURIComponent(e.id)+'\')">Добавить в план</button></div>'
    );
    const root=D.querySelector("#modal .ex763-root");
    if(!root)return;
    W.mountExercise3D?.(root, e);
    const tabButtons=[...root.querySelectorAll("[data-detail-tab]")];
    const selectTab=(id,focus=false)=>{
      for(const button of tabButtons){
        const selected=button.dataset.detailTab===id;
        button.setAttribute("aria-selected",String(selected));button.tabIndex=selected?0:-1;
        const panel=D.getElementById("ex763-panel-"+button.dataset.detailTab);
        if(panel)panel.hidden=!selected;
        if(selected&&focus)button.focus();
      }
    };
    tabButtons.forEach((button,i)=>{
      button.onclick=()=>selectTab(button.dataset.detailTab);
      button.onkeydown=event=>{
        const next=event.key==="ArrowRight"?(i+1)%tabs.length:event.key==="ArrowLeft"?(i+tabs.length-1)%tabs.length:event.key==="Home"?0:event.key==="End"?tabs.length-1:null;
        if(next!=null){event.preventDefault();selectTab(tabs[next][0],true);}
      };
    });
    const allHistory=root.querySelector("[data-detail-history]");
    if(allHistory)allHistory.onclick=()=>selectTab("history",true);
    let shown=10;
    const more=D.getElementById("ex763-more");
    if(more)more.onclick=()=>{D.getElementById("ex763-history-list")?.insertAdjacentHTML("beforeend",groups.slice(shown,shown+10).map(detailHistoryCard763).join(""));shown+=10;more.hidden=shown>=groups.length;};
    const toggle=D.getElementById("motion745");
    if(toggle)toggle.onclick=()=>{
      const img=root.querySelector(".catalog392-media img");
      if(!img)return;
      const play=img.dataset.src===still;
      img.dataset.animated=play?"1":"0";
      img.src=img.dataset.src=play?animation:still;
      toggle.textContent=play?"Показать стоп-кадр":"Показать движение";
      observer.observe(img);
    };
    observe(root);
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
    #modal .ex763-root{display:grid;gap:12px;min-width:0}
    #modal .ex763-root [hidden]{display:none!important}
    #modal .ex763-tags{display:flex;flex-wrap:wrap;gap:5px}
    #modal .ex763-tags span{font-size:12px;font-weight:600;background:var(--panel2);color:var(--text);border-radius:8px;padding:5px 8px}
    #modal .ex763-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:var(--panel2);border:1px solid var(--border)}
    #modal .ex763-tabs button{font:600 13px/1.2 inherit;font-family:inherit;font-weight:600;font-size:13px;border:0;background:transparent;color:var(--muted);padding:9px 3px;min-height:44px;border-radius:9px;min-width:0}
    #modal .ex763-tabs button[aria-selected=true]{background:var(--panel);color:var(--text);box-shadow:0 1px 3px #0002}
    #modal .ex763-pane{display:grid;gap:12px;min-width:0}
    #modal .ex763-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #modal .ex763-kpi{background:var(--panel2);border:1px solid var(--border);border-radius:14px;padding:12px;display:grid;gap:5px;align-content:start;min-width:0}
    #modal .ex763-kpi small,#modal .ex763-confidence small,#modal .ex763-session small,#modal .ex763-heading small{font-size:12px;color:var(--muted);line-height:1.3}
    #modal .ex763-kpi b{font-size:clamp(17px,5.1vw,25px);line-height:1.15;letter-spacing:-.02em;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    #modal .ex763-kpi b span{font-size:12px;color:var(--muted);letter-spacing:0}
    #modal .ex763-records{display:grid;gap:8px}
    #modal .ex763-confidence{display:grid;gap:6px}
    #modal .ex763-confidence>div:first-child{display:flex;justify-content:space-between;gap:6px}
    #modal .ex763-meter{display:flex;gap:4px}
    #modal .ex763-meter i{height:4px;border-radius:4px;flex:1;background:var(--panel2)}
    #modal .ex763-meter i.filled{background:var(--muted)}
    #modal .ex763-calculator{margin:0;background:var(--panel)!important}
    #modal .ex763-calculator .manual745{border-top:0}
    #modal .ex763-calculator .manual745>summary{padding-top:0}
    #modal .ex763-calculator .catalog762-result{background:var(--panel2)}
    #modal .ex763-heading{display:flex;justify-content:space-between;align-items:center;gap:8px}
    #modal .ex763-heading h3,#modal .ex763-pane>h3{margin:0;font-size:16px;line-height:1.3}
    #modal .ex763-heading button{border:0;background:none;color:var(--muted);font:inherit;font-size:12px;padding:8px 0;min-height:36px}
    #modal .ex763-session{border:1px solid var(--border);border-radius:14px;padding:11px 12px;background:var(--panel);min-width:0}
    #modal .ex763-session-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px}
    #modal .ex763-session-head b{font-size:14px}
    #modal .ex763-session table{width:100%;border-collapse:collapse;font-size:13px;table-layout:auto;font-variant-numeric:tabular-nums}
    #modal .ex763-session th,#modal .ex763-session td{padding:7px 3px;border-bottom:1px solid var(--border);text-align:left;overflow-wrap:anywhere}
    #modal .ex763-session th{color:var(--muted);font-weight:500;font-size:11px}
    #modal .ex763-session td:nth-child(2){font-weight:600}
    #modal .ex763-session th:last-child,#modal .ex763-session td:last-child{text-align:right}
    #modal .ex763-session tbody tr:last-child td{border-bottom:0}
    #modal #ex763-history-list{display:grid;gap:8px}
    #modal .ex764-media{display:grid;gap:8px;min-width:0}
    #modal .ex764-media .catalog392-media{width:100%!important;height:clamp(150px,25vh,220px)!important;aspect-ratio:auto;margin:0!important;border:1px solid var(--border);border-radius:14px;box-sizing:border-box}
    #modal .ex764-media .catalog392-media img{width:100%;height:100%;min-height:0;max-height:100%;object-fit:contain!important}
    #modal .ex764-media #motion745{margin:0;min-height:42px;padding:8px 12px;font-size:14px}
    #modal .ex763-muscles{border:1px solid var(--border);border-radius:14px;padding:0 12px}
    #modal .ex763-muscles>div{display:grid;gap:4px;padding:9px 0;border-bottom:1px solid var(--border);font-size:14px}
    #modal .ex763-muscles>div:last-child{border-bottom:0}
    #modal .ex763-muscles small{font-size:12px;color:var(--muted)}
    #modal .ex763-tech{border:1px solid var(--border);border-radius:12px;padding:0 12px}
    #modal .ex763-tech summary{min-height:44px;display:flex;align-items:center;gap:6px;list-style:none;font-weight:650;font-size:14px;cursor:pointer}
    #modal .ex763-tech summary::-webkit-details-marker{display:none}
    #modal .ex763-tech summary::after{content:"";margin-left:auto;width:7px;height:7px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg)}
    #modal .ex763-tech[open] summary::after{transform:rotate(225deg)}
    #modal .ex763-tech p,#modal .ex763-tech ul{margin:0 0 11px;font-size:14px;line-height:1.45}
    #modal .ex763-tech ul{padding-left:19px}
    #modal .ex763-add{margin:0}
    @media(max-width:350px){#modal .ex763-tabs button{font-size:12px}#modal .ex763-session{padding:8px}#modal .ex763-kpi{padding:9px}}
    @media(prefers-reduced-motion:no-preference){
      .nav button .ico,#exercises .filterchip,#exercises .star-btn svg,.btn{transition:transform .14s ease-out,color .14s ease-out,background-color .14s ease-out}
      .nav button:active .ico,#exercises .filterchip:active,.btn:active{transform:scale(.97)}
      #exercises .star-btn:active svg{transform:scale(.84)}
    }
  `;
  D.head.append(style);
})();
