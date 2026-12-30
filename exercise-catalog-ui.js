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
  function card(e) {
    return `<article class="card exlib catalog392-row" data-id="${esc(e.id)}"><button class="catalog392-open" onclick="openExerciseDetail('${encodeURIComponent(e.id)}')">${W.exercisePreview(e)}<span><b>${esc(e.n)}</b><small>${e.bp === "cardio" ? "Кардио" : `${esc(BP_RU[e.bp] || e.bp)} · ${esc(EQ_RU[e.eq] || e.eq)}`}</small></span></button><button class="star-btn ${favorite(e) ? "on" : ""}" aria-pressed="${favorite(e)}" aria-label="Избранное: ${esc(e.n)}" onclick="toggleFavorite('${esc(e.id)}')"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="${favorite(e)?"currentColor":"none"}" aria-hidden="true"><path d="M12 3 15 9 22 10 17 15 18 22 12 18.5 6 22 7 15 2 10 9 9Z"/></svg></button></article>`;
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
      el.innerHTML=f.slice(0,count).map(card).join("")+more+(!f.length?'<p class="muted">Ничего не найдено. Попробуй убрать один из фильтров.</p>':"");
    }
    renderedList=el;renderedFilterSignature=filterSig;renderedCount=count;
    D.getElementById("catalogCount").textContent =
      `${f.length} из ${rows.length}`;
    const reset=D.getElementById("reset745");
    if(reset)reset.hidden=!(query||body!=="all"||equipment!=="all");
    D.querySelectorAll("#exercises .filterchip").forEach(b=>b.setAttribute("aria-pressed",String(b.classList.contains("on"))));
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
  function maximumCard(e, strength, profile, estimateExercise=e, records=[], latest=null) {
    const type = A.loadType(e, workoutRegistry);
    const metric = {time:"время",distance:"дистанция",repetitions_only:"повторения",bodyweight_only:"повторения со своим весом"}[type];
    if (metric) {
      return `<section class="ex763-kpi"><small>1ПМ</small><b>Не применяется</b><small>Показатель упражнения · ${metric}</small></section>
        <div class="ex763-records">${records.map(detailRecord763).join("")||'<p class="muted small">Пока нет результатов</p>'}</div>`;
    }
    const assisted = type === "bodyweight_assisted";
    const body = assisted || A.wholeBodyAdded(e, workoutRegistry);
    const suffix=type==="bodyweight_added"?" дополнительного веса":type==="per_dumbbell"?" на гантель":type==="per_side"?" суммарно":type==="machine_stack"?" на этом тренажёре":assisted?" эффективной нагрузки":"";
    const units = type === "per_dumbbell" ? "на одну гантель" : type === "per_side" ? "на одну сторону" : assisted ? "помощь тренажёра" : type === "bodyweight_added" ? "дополнительный вес" : type==="machine_stack" ? "по шкале тренажёра" : "рабочий вес";
    const equipment= W.equipmentProfileResolve405?.(estimateExercise)||estimateExercise.equipmentProfile||{};
    const sideFields = type==="per_side" ? `<div class="catalog394-fields"><label>Сторон с весом<select id="manualMaxSides"><option value="1"${Number(equipment.loadedSides??estimateExercise.loadedSides)===1?" selected":""}>Одна</option><option value="2"${Number(equipment.loadedSides??estimateExercise.loadedSides)!==1?" selected":""}>Две</option></select></label><label>Вес без дисков, кг<input id="manualMaxBase" inputmode="decimal" value="${esc(equipment.implementWeight??estimateExercise.implementWeight??"")}" placeholder="Укажи вес"></label></div>` : "";
    const kg = v=>Number(v).toLocaleString("ru-RU",{maximumFractionDigits:1});
    const baseline = ["external_total","machine_stack","per_dumbbell"].includes(type) && type===A.loadType(estimateExercise,workoutRegistry) && strength.estimate>0 ? strength.estimate : "";
    const confidence = { "низкая":"Низкая", "средняя":"Средняя", "высокая":"Высокая" }[strength.confidence] || strength.confidence;
    const icon = (path)=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const sessions=Number(strength.currentSessionCount)||0;
    const countLabel=sessions%10===1&&sessions%100!==11?"тренировка":sessions%10>=2&&sessions%10<=4&&!(sessions%100>=12&&sessions%100<=14)?"тренировки":"тренировок";
    const token = encodeURIComponent(e.id);
    const totalBody = A.wholeBodyAdded(e, workoutRegistry);
    const bodyMass = body ? A.number(W.latestW?.() ?? (typeof latestW === "function" ? latestW() : null)) : null;
    const latestSet = latest && detailParts763(A.setLabel(latest.exercise, latest.set, workoutRegistry));
    const lastLoad = type === "bodyweight_added" && latestSet && A.number(latest.set.w) > 0
      ? "+" + kg(latest.set.w) + " кг"
      : latestSet?.load;
    const historyNote = type === "bodyweight_added" ? "Оценка по дополнительному весу" : suffix.trim();
    const recordedWeight = latest && A.number(latest.set.w);
    const recordedReps = latest && A.performedReps(latest.exercise, latest.set);
    const comparableLast = latest && A.loadComparable(estimateExercise, latest.exercise, workoutRegistry, {}, latest.set);
    const showLast = comparableLast && recordedWeight != null && Number.isInteger(recordedReps);
    const inconsistent = type === "bodyweight_added" && strength.estimate != null && recordedWeight > strength.estimate &&
      comparableLast;
    return `
      <section class="ex763-kpi ex763-overview">
        <div class="ex763-summary-line"><small>Последний подход</small>${latestSet && latestSet.effort !== "–" ? `<span class="ex763-pill">${esc(latestSet.effort)}</span>` : ""}</div>
        <b>${lastLoad ? esc(lastLoad + (latestSet.reps ? " × " + latestSet.reps : "")) : "—"}</b>
        <div class="ex763-estimate-history">
          <div class="ex763-summary-line"><small>Историческая оценка 1ПМ</small>${strength.estimate != null && confidence ? `<span class="ex763-pill${confidence === "Низкая" ? " ex763-pill-warn" : ""}">${esc(confidence)} уверенность</span>` : ""}</div>
          <b>${strength.estimate != null ? `${kg(strength.estimate)} кг` : "—"}</b>
          <small>${esc([sessions ? sessions+" "+countLabel : "Нет данных для оценки", historyNote, inconsistent ? "Ниже веса последнего подхода" : ""].filter(Boolean).join(" · "))}</small>
          ${strength.confirmed ? `<small>Выполнено на один повтор: ${kg(strength.confirmed)} кг</small>` : ""}
        </div>
      </section>
      <section class="ex763-calculator manual745">
        <div class="ex763-heading"><h3>Калькулятор 1ПМ</h3>${showLast ? '<button type="button" data-manual-last>Подставить подход</button>' : ""}</div>
        <div class="catalog394-fields">
          <label>${type === "bodyweight_added" ? "Отягощение, кг" : "Вес, кг"} ${["рабочий вес","дополнительный вес"].includes(units) ? "" : `<small>${esc(units)}</small>`}<input id="manualMaxWeight" inputmode="decimal" type="text" placeholder="60" value="${body ? "0" : ""}" oninput="calculateExerciseMaximum('${token}')"></label>
          <label>Повторения ${A.legReps(e) ? "<small>На ногу</small>" : ""}<input id="manualMaxReps" inputmode="numeric" type="text" placeholder="8" oninput="calculateExerciseMaximum('${token}')"></label>
        </div>
        ${body ? `<label class="catalog394-body"><span>Масса тела, кг<small>${assisted ? "Для расчёта нагрузки с помощью" : "Для расчёта полной нагрузки"}</small></span><input id="manualMaxBody" inputmode="decimal" type="text" value="${bodyMass > 0 ? esc(kg(bodyMass).replace(/\s/g,"")) : ""}" placeholder="Вес" oninput="calculateExerciseMaximum('${token}')"></label>` : ""}
        ${sideFields}
        <div class="ex763-effort">
          <div class="ex763-summary-line"><b>Интенсивность</b><div class="ex763-effort-mode" role="group" aria-label="Шкала интенсивности">
            <button type="button" data-effort-mode="rpe" aria-pressed="false">RPE</button>
            <button type="button" data-effort-mode="rir" aria-pressed="true">RIR</button>
          </div></div>
          <input type="hidden" id="manualRpe" value="10"><input type="hidden" id="manualReserve" value="0">
          <div class="ex763-effort-values" role="group" aria-label="Значение интенсивности">${[4,3,2,1,0].map(v=>`<button type="button" data-effort-value="${v}" aria-pressed="${v===0}">${v}</button>`).join("")}</div>
          <small data-effort-hint>До отказа</small>
        </div>
        <div class="ex763-result" aria-live="polite">
          <small id="manualMaxLabel">Расчётный максимум</small>
          <div class="ex763-result-row"><b id="manualMaxResult" data-empty data-history="${esc(String(baseline))}">Введи вес и повторения</b><span id="manualMaxDelta" hidden></span></div>
          <div id="manualMaxTotal" class="ex763-summary-line" hidden><span>Полная нагрузка</span><strong></strong></div>
          <small id="manualMaxMeta" hidden></small>
          <small class="ex763-formula">Формула Эпли · оценка с учётом RIR</small>
        </div>
        ${totalBody ? `<details class="catalog762-info ex763-training-weights" id="manualMaxWeights" data-profile="${esc(JSON.stringify({step:profile.step,min:profile.min,available:profile.available}))}" hidden><summary>Тренировочные веса</summary><dl></dl><p>Процент от полной нагрузки с учётом массы тела.</p></details>` : ""}
        <details class="catalog762-info"><summary><span>Как считается 1ПМ</span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>')}</summary><p class="muted small">Расчёт учитывает запас повторений. Повторы и RIR в сумме — до 12. При сумме свыше 10 точность снижается. Ручной расчёт не меняет историю и автовес.</p></details>
      </section>
      ${records.length ? `<details class="catalog762-info"><summary>Лучшие результаты</summary><div class="ex763-records">${records.map(detailRecord763).join("")}</div></details>` : ""}`;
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
    const total = D.getElementById("manualMaxTotal"), label = D.getElementById("manualMaxLabel");
    const weights = D.getElementById("manualMaxWeights");
    if (total) total.hidden = true;
    if (weights) weights.hidden = true;
    if (label) label.textContent = "Расчётный максимум";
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
    const selectedReserve = D.getElementById("manualReserve")?.value;
    if (selectedReserve === "") { output.textContent = "Выбери интенсивность"; return; }
    const reserve = Number(selectedReserve ?? 0);
    if(!/^\d+(?:\.\d+)?$/.test(weight)||!/^\d+$/.test(reps)||Number(reps)+reserve>12){
      output.textContent="Проверь вес и повторы. Вместе с запасом – до 12.";return;
    }
    const loadedSides=D.getElementById("manualMaxSides")?.value;
    const implementWeight=D.getElementById("manualMaxBase")?.value.trim().replace(",", ".");
    if (type==="per_side" && !/^\d+(?:\.\d+)?$/.test(implementWeight || "")) {
      output.textContent="Укажи вес грифа или платформы без дисков";return;
    }
    if (type==="bodyweight_assisted" && !(Number(body)>Number(weight))) {
      output.textContent="Укажи массу тела больше веса помощи";return;
    }
    const result=A.manualExerciseMaximum(e,{weight,reps,reserve,bodyWeight:body,loadedSides,implementWeight},workoutRegistry);
    if(result==null) { output.textContent="Проверь вес и повторения";return; }
    if(type==="bodyweight_assisted") {
      const difference=result-Number(body);
      output.textContent=`${kg(result)} кг эффективной нагрузки · ${difference<0?`помощь ≈ ${kg(-difference)} кг`:difference>0?`эквивалент +${kg(difference)} кг к массе тела`:"на уровне массы тела"}`;
    } else if (A.wholeBodyAdded(e,workoutRegistry)&&Number(body)>0) {
      const mass = Number(body);
      output.textContent = `+${kg(result-mass)} кг`;
      if (label) label.textContent = "Расчётный 1ПМ · отягощение";
      if (total) {
        total.querySelector("strong").textContent = `${kg(result)} кг`;
        total.hidden = false;
      }
      if (weights) {
        const profile = JSON.parse(weights.dataset.profile);
        weights.querySelector("dl").innerHTML = [90,85,80,75,70].map(percent=>{
          const external = result * percent / 100 - mass;
          const weight = external < 0 ? "Нужен противовес" : `+${kg(A.roundWeight(external, profile))} кг`;
          return `<dt>${percent}%</dt><dd>${weight}</dd>`;
        }).join("");
        weights.hidden = false;
      }
    } else {
      output.textContent=`${kg(result)} кг${({per_dumbbell:" на гантель",per_side:" общей нагрузки",bodyweight_added:" дополнительного веса"})[type]||""}`;
    }
    show(result,["external_total","machine_stack","per_dumbbell"].includes(type));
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
  async function mountViewer(root,e,clip){
    const live=()=>root.isConnected&&root.closest('#modal.show');
    try{
      const style=/** @type {HTMLLinkElement|null} */ (D.querySelector('link[data-exercise-player]'));
      const css=style?.sheet?Promise.resolve():new Promise((resolve,reject)=>{
        const link=style||D.createElement('link');
        link.addEventListener('load',resolve,{once:true});
        link.addEventListener('error',()=>{link.remove();reject(Error('3D CSS'))},{once:true});
        if(!style){link.dataset.exercisePlayer='';link.rel='stylesheet';link.href='exercise-3d.css?v=895';D.head.appendChild(link)}
      });
      await Promise.all([css,import('./exercise-3d.js?v=895'),import('./exercise-3d-mistakes.js?v=895').catch(()=>null)]);
      if(!live())return;
      const hints=root.querySelector('[data-mistake-hints]'),items=W.UNVRSL_3D_MISTAKES?.[clip];
      if(hints&&items?.length)hints.innerHTML='<p>Сравни движение в режимах «Правильно» и «С ошибкой».</p>'+list(items.map(m=>m.label));
      await W.mountExercise3D(root,e);
    }catch(error){if(live())console.warn('Exercise preview only',error)}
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
      records = A.bestResults(e,hist,workoutRegistry),
      groups = groupDetailHistory763(hist),
      latest = groups[0]?.rows.at(-1),
      maxCard = maximumCard(e, strength, p, estimateExercise, records, latest);
    const target=ruTarget(e.tg),eq=EQ_RU[e.eq]||e.eq||"",kind=e.type==="isolation"?"Изолирующее":e.type==="compound"?"Многосуставное":e.type||"";
    const typeLabel={external_total:"Общий внешний вес",per_dumbbell:"Вес одной гантели",per_side:"Вес на сторону",bodyweight_only:"Собственный вес",bodyweight_added:"Собственный вес и дополнительное отягощение",bodyweight_assisted:"Величина помощи",machine_stack:"Вес тренажёра",time:"Время",distance:"Дистанция",repetitions_only:"Повторения"}[A.loadType(e,workoutRegistry)]||e.loadType||"";
    const techSection=(title,body,open=false)=>'<details class="ex763-tech"'+(open?' open':'')+'><summary>'+esc(title)+'</summary><div>'+body+'</div></details>';
    const clip = W.UNVRSL_3D_MODELS?.clips[e.id]?.[0];
    const preview = W.exercisePreview(e, false);
    const mediaBlock = preview || clip
      ? '<div class="exercise-media catalog392-media">'+(preview || '<span>Демонстрация недоступна</span>')+'</div>'
      : "";
    const mediaCredit = clip || !mediaBlock || e.mediaProvenance?.kind?.startsWith("generated") ? "" :
      e.id === "canon:machine_shoulder_press" ? '<p class="muted small">© FitnessProgramer</p>' :
      '<p class="muted small">© Gym visual &mdash; https://gymvisual.com/</p>';

    const breath = c.breathing || (e.bp === "cardio" || typeLabel === "Время"
      ? "Дыши ритмично и подстрой темп под дыхание." : "При умеренной нагрузке выдыхай на усилии, вдыхай при возврате.");
    const paragraph = text => '<p>'+esc(text)+'</p>';
    const coaching = '<h3>Техника выполнения</h3>'+
      techSection("Исходное положение",paragraph(c.start || "На паузе в начале цикла проверь положение корпуса, опоры и хват."),true)+
      techSection("Движение",c.sequence?.length?list(c.sequence):paragraph("Посмотри один цикл на скорости 0,5×, чтобы разобрать последовательность движения."),true)+
      techSection("Дыхание",paragraph(breath))+
      techSection("Технические акценты",c.cues?.length?list(c.cues):paragraph("Сверь траекторию и амплитуду с демонстрацией с двух ракурсов."))+
      techSection("Частые ошибки",
        (c.mistakes?.length ? list(c.mistakes) : "")+
        '<div data-mistake-hints>'+(c.mistakes?.length ? "" : paragraph("Подсказки по ошибкам пока отсутствуют."))+'</div>')+
      techSection("Безопасность",c.safety?.length?list(c.safety):paragraph("Начни с комфортной амплитуды. Если появляется резкая боль или теряется контроль, остановись."));
    const tabs=[["stats","Расчёт"],["tech","Техника"],["history","История"]];
    modal(
      '<h2 class="ex763-title">'+esc(e.n)+'</h2>'+
      '<div class="ex763-root"><div class="ex763-tags">'+[target,eq,kind].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+
      (mediaBlock?'<div class="ex764-media">'+mediaBlock+'</div>':'')+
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
    if (clip) mountViewer(root,e,clip);
    const maxToken = encodeURIComponent(e.id);
    const reserveField = root.querySelector("#manualReserve");
    const effortModes = [...root.querySelectorAll("[data-effort-mode]")];
    const effortValues = [...root.querySelectorAll("[data-effort-value]")];
    const effortHint = root.querySelector("[data-effort-hint]");
    let mode = "rir";
    function paintEffort() {
      const current = reserveField.value === "" ? null : Number(reserveField.value);
      for (const button of effortModes) {
        button.setAttribute("aria-pressed", String(button.dataset.effortMode === mode));
      }
      for (const button of effortValues) {
        const reserve = Number(button.dataset.effortValue);
        button.textContent = mode === "rir" ? reserve : 10 - reserve;
        button.setAttribute("aria-pressed", String(current === reserve));
      }
      effortHint.textContent = current == null ? "Уточни интенсивность вручную"
        : current ? `Запас повторений: ${current}` : "До отказа";
    }
    function applyReserve(value) {
      reserveField.value = String(value);
      W.syncManualMaximumEffort(maxToken, "rir");
      paintEffort();
    }
    for (const button of effortModes) button.onclick = () => { mode = button.dataset.effortMode; paintEffort(); };
    for (const button of effortValues) button.onclick = () => applyReserve(button.dataset.effortValue);
    const useLast = root.querySelector("[data-manual-last]");
    if (useLast) useLast.onclick = () => {
      root.querySelector("#manualMaxWeight").value = A.number(latest.set.w);
      root.querySelector("#manualMaxReps").value = A.performedReps(latest.exercise, latest.set);
      const rpe = A.effortRpe(latest.set);
      const reserve = rpe == null ? null : 10-rpe;
      if (Number.isInteger(reserve) && reserve >= 0 && reserve <= 4) applyReserve(reserve);
      else {
        reserveField.value = "";
        root.querySelector("#manualRpe").value = "";
        W.calculateExerciseMaximum(maxToken);
        paintEffort();
      }
    };

    for (const id of ["manualMaxSides","manualMaxBase"]) {
      root.querySelector("#"+id)?.addEventListener("input", () => W.calculateExerciseMaximum(encodeURIComponent(e.id)));
    }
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
    "#exercises{padding-bottom:calc(140px + env(safe-area-inset-bottom))}.catalog392-row{display:flex;align-items:center;gap:8px;content-visibility:auto;contain-intrinsic-size:auto 108px}.catalog392-open{display:flex;align-items:center;gap:14px;flex:1;text-align:left;min-width:0}.catalog392-open b{font-size:18px;line-height:1.3}.catalog392-open small{display:block;color:#999;margin-top:6px}.catalog392-media{aspect-ratio:1;background:#fafafa!important;border-radius:22px;display:grid;place-items:center;overflow:hidden;color:#666}.catalog392-media img{width:100%;height:100%;object-fit:contain!important}.catalog392-media span{padding:32px;text-align:center}";
  style.textContent += ".catalog394-estimate{background:#252229;border:1px solid #403846;border-radius:19px;padding:17px;margin:20px 0}.catalog394-estimate h3{margin:0 0 14px}.catalog394-estimate h4{margin:20px 0 12px}.catalog394-max{display:flex;justify-content:space-between;align-items:center;gap:10px}.catalog394-max b{font-size:22px;color:var(--accent)}.catalog394-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.catalog394-fields label,.catalog394-body{display:block;font-size:14px;font-weight:600}.catalog394-fields small,.catalog394-body small{display:block;color:#999;font-weight:400;margin:3px 0}.catalog394-fields input,.catalog394-body input{width:100%;margin-top:8px;min-height:48px;border-radius:11px;text-align:center}.catalog394-body{margin-top:14px}.catalog394-result{background:var(--accent-soft);border-radius:12px;padding:15px;margin:14px 0;color:var(--accent-ink);font-weight:700}";
  style.textContent+=`
    #exercises .library745{display:flex;gap:10px;align-items:center;margin:8px 0 14px;flex-wrap:wrap}
    #exercises .library745 h2{margin:0}
    #catalogCount{font-size:13px;font-variant-numeric:tabular-nums}
    #reset745{margin-left:auto;color:var(--text);font-size:13px;font-weight:600;min-height:36px}
    #reset745[hidden]{display:none!important}
    html body #exercises #exList .catalog392-row{padding:9px 10px!important;gap:4px;contain-intrinsic-size:auto 86px}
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
    #modal .ex763-title{font-size:clamp(20px,5vw,25px);line-height:1.16;letter-spacing:-.025em;margin:0}
    #modal .ex763-root .ex763-tags span{background:none;color:var(--muted);padding:0}
    #modal .ex763-root .ex763-tags span+span::before{content:"·";margin-right:5px}
    #modal .ex763-overview{padding:15px;gap:6px;border:0;border-radius:17px}
    #modal .ex763-overview>b{font-size:clamp(22px,6vw,32px)}
    #modal .ex763-summary-line{display:flex;align-items:center;justify-content:space-between;gap:5px 10px;flex-wrap:wrap}
    #modal .ex763-pill{background:var(--panel);border-radius:100px;padding:4px 8px;font-size:12px;line-height:1.25}
    #modal .ex763-pill-warn{background:#ffdfcd;color:#78340e}
    #modal .ex763-estimate-history{display:grid;gap:6px;margin-top:5px;padding-top:10px;border-top:1px solid var(--border)}
    #modal .ex763-estimate-history b{color:var(--muted);font-size:22px}
    #modal .ex763-calculator.manual745{display:grid;gap:11px;padding:0;border:0}
    #modal .ex763-calculator .ex763-heading{flex-wrap:wrap;gap:0 10px}
    #modal .ex763-calculator .ex763-heading h3{font-size:19px}
    #modal .ex763-calculator .ex763-heading button{font-weight:650;color:var(--text);min-height:44px}
    #modal .ex763-calculator .catalog394-fields{margin:0}
    #modal .ex763-calculator input:not([type=hidden]),#modal .ex763-calculator select{border-radius:22px;padding-inline:13px}
    #modal .ex763-calculator .catalog394-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(72px,27%);align-items:center;gap:8px;margin:0}
    #modal .ex763-calculator .catalog394-body small{display:block;margin-top:4px}
    #modal .ex763-effort{display:grid;gap:6px;border-top:1px solid var(--border);padding-top:6px}
    #modal .ex763-effort small{color:var(--muted);font-size:12px}
    #modal .ex763-effort-mode{display:flex;gap:3px}
    #modal .ex763-effort-values{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
    #modal .ex763-effort button{min-height:44px;border:0;border-radius:12px;color:var(--text);font:inherit;font-weight:650;padding:4px 6px}
    #modal .ex763-effort-mode button{background:none;color:var(--muted);font-size:13px}
    #modal .ex763-effort-mode button[aria-pressed=true],#modal .ex763-effort-values button{background:var(--panel2);color:var(--text)}
    #modal .ex763-effort-values button[aria-pressed=true]{background:#202124;color:#fff;box-shadow:inset 0 0 0 1px #fff3}
    #modal .ex763-result{display:grid;gap:8px;margin:0;padding:16px;border-radius:17px;background:#202124;color:#f8f8fa}
    #modal .ex763-result small,#modal .ex763-result #manualMaxDelta,#modal .ex763-result #manualMaxTotal span{color:#c6c8ce;font-weight:450}
    #modal .ex763-result small{font-size:12px;line-height:1.4}
    #modal .ex763-result #manualMaxLabel{font-weight:550;font-size:13px}
    #modal .ex763-result-row{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap}
    #modal .ex763-result #manualMaxResult{color:inherit;font-family:inherit;font-size:clamp(25px,6.6vw,36px);font-weight:700;line-height:1.16;letter-spacing:-.025em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    #modal .ex763-result #manualMaxResult[data-empty]{font-size:15px;font-weight:550;line-height:1.4;letter-spacing:normal}
    #modal .ex763-result #manualMaxTotal{font-size:14px;font-variant-numeric:tabular-nums}
    #modal .ex763-formula{border-top:1px solid #fff3;padding-top:8px;margin-top:3px}
    #modal .ex763-calculator input:not([type=hidden]){font-family:inherit;font-size:16px;font-weight:550;text-align:start;font-variant-numeric:tabular-nums}
    #modal .ex763-calculator input::placeholder{font-weight:400}
    #modal .ex763-training-weights dl{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-block:4px 8px;font-size:13px}
    #modal .ex763-training-weights dd{margin:0;text-align:right;font-weight:650}
    #modal .ex763-root :is(button,input,select,summary):focus-visible{outline:2px solid var(--text);outline-offset:2px}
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
