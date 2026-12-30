"use strict";
(() => {
  const W = window,
    A = WorkoutDomain,
    D = document;
  const report = (s) =>
    A.summary(s, st.sessions || [], workoutRegistry, st.bw || []);
  const duration = (ms) => {
    const seconds=Math.max(0,Math.floor(Number(ms)/1000)||0),minutes=Math.floor(seconds/60),tail=String(seconds%60).padStart(2,"0");
    return minutes>=60?`${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,"0")}:${tail}`:`${minutes}:${tail}`;
  };
  // A next-load recommendation is optional: a malformed history entry must
  // never block the completed-workout report or its share action.
  const nextWeight=(s,entry)=>{
    try {
      if(!entry?.best?.exercise||!entry.best.set)return null;
      const ex=entry.best.exercise,set=entry.best.set;
      if(ex.mode==='cardio'||ex.kind==='cardio')return null;
      const future={...s,id:`next-${s.id}`,started:(Number(s.ended)||Date.now())+1,ended:null,ex:[]};
      const rec=A.recommend(ex,{...set,ok:false},future,st.sessions||[],workoutRegistry,st.exerciseWeightProfiles||{},undefined,st.bw||[]);
      return rec?.sessionIds?.length&&rec.action!=='reps'&&rec.canApply!==false&&rec.weight!=null&&Number.isFinite(Number(rec.weight))
        ?`В следующий раз: ${String(rec.weight).replace('.',',')} кг · ${rec.reason||''}`:null;
    } catch(error) {
      console.warn('Next workout recommendation unavailable in completion summary',error);
      return null;
    }
  };
  let currentReport = null,
    currentSession = null;
  const completed=(exercise,set)=>{
    try{return !!A.complete(exercise,set,workoutRegistry)}
    catch(_){return !!set?.ok}
  };
  const num=v=>{
    if(v===''||v==null)return null;
    const n=Number(String(v).replace(',','.'));
    return Number.isFinite(n)?n:null;
  };
  const avgEffort=s=>{
    const values=[];
    for(const e of s?.ex||[]){
      if(e.kind==='cardio'||e.mode==='cardio')continue;
      for(const x of e.set||[]){
        if(!completed(e,x))continue;
        let v=num(x.actualRpe??x.rpe);
        if(v==null){const rir=num(x.actualRir??x.rir);if(rir!=null)v=10-rir}
        if(v!=null&&v>=0&&v<=10)values.push(v);
      }
    }
    return values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
  };
  // Fallback is assembled exclusively from recorded sets. It is only used
  // when the detailed stats engine cannot process an older/partial session.
  function basicReport(s){
    const exercises=[];let sets=0,volume=0,unknown=0;
    for(const e of s?.ex||[]){
      const done=(e?.set||[]).filter(x=>completed(e,x));
      if(!done.length)continue;
      const lines=done.map(x=>{
        let label;
        try{label=A.setLabel(e,x,workoutRegistry)}catch(_){}
        if(!label){
          const w=num(x.actualWeight??x.w),r=num(x.actualReps??x.r);
          label=[w==null?'':w+' кг',r==null?'':r+' повт.'].filter(Boolean).join(' × ')||'Выполнен';
        }
        if(e.mode!=='cardio'&&e.kind!=='cardio'){
          let load=null;
          try{load=num(A.tonnageLoad(e,x,workoutRegistry))}catch(_){}
          const reps=num(x.actualReps??x.r);
          if(load!=null&&reps!=null)volume+=load*reps;
          else unknown++;
        }
        return {exercise:e,set:x,label};
      });
      sets+=lines.length;
      const best=lines.reduce((a,b)=>{
        if(!a)return b;
        const score=x=>(num(x.set.actualWeight??x.set.w)||0)*1000+(num(x.set.actualReps??x.set.r)||0);
        return score(b)>score(a)?b:a;
      },null);
      exercises.push({name:e.n||'Упражнение',sets:lines,best,records:[]});
    }
    const start=num(s?.started),end=num(s?.ended);
    return{
      id:s?.id,name:s?.name||s?.c||'Тренировка',date:s?.date||'',
      durationMs:Math.max(0,num(s?.finalDurationMs??s?.durationMs)??(start!=null&&end!=null?end-start:0)),
      exercises,exerciseCount:exercises.length,setCount:sets,
      volume:Math.round(volume),unknownVolumeSets:unknown,records:[],comparison:null
    };
  }
  function safeReport(s){
    try{
      const result=report(s);
      return result&&Array.isArray(result.exercises)?result:basicReport(s);
    }catch(error){
      console.warn('Detailed workout summary unavailable; showing recorded results',error);
      return basicReport(s);
    }
  }
  const shareButton='<button type="button" class="btn primary full wc392-share" onclick="previewWorkoutShare()">Поделиться результатом</button>';
  function showSummaryModal(html){
    try{modal(html);return true}
    catch(error){
      console.warn('Workout summary modal fallback',error);
      const shell=D.getElementById?.('modal'),sheet=D.getElementById?.('sheet');
      if(!shell||!sheet)throw error;
      sheet.innerHTML=html;
      sheet.scrollTop=0;
      shell.classList.add('show');
      return true;
    }
  }
  W.renderWorkoutSummary = function (s) {
    if(!s)return false;
    currentSession=s;W.__ufbCompletedSession710=s;
    const r=(currentReport=safeReport(s));
    const volume =
      r.unknownVolumeSets && r.volume === 0
        ? 'Не рассчитан'
        : r.unknownVolumeSets
          ? `${r.volume.toLocaleString('ru-RU')} кг · частичный`
          : `${r.volume.toLocaleString('ru-RU')} кг`;
    const effort=avgEffort(s),recordCount=r.records?.length||0;
    const metrics=[
      ['Время',duration(r.durationMs)],
      ['Упражнения',r.exerciseCount],
      ['Подходы',r.setCount],
      ['Тоннаж',volume],
      ['Ср. RPE',effort==null?'–':String(Math.round(effort*10)/10).replace('.',',')],
      ['Рекорды',recordCount]
    ];
    try{
      const cardio=W.UNVRSLCardio?.sessionCalories(s);
      if(cardio?.kcal!=null)metrics.push(['Кардио, ккал',`${cardio.estimated?'≈ ':''}${cardio.kcal}`]);
    }catch(error){console.warn('Cardio summary unavailable',error)}
    let conditioning='';
    try{conditioning=W.conditioningSummaryHtml?.(s)||''}
    catch(error){console.warn('Conditioning summary unavailable',error)}
    let distribution='';
    try{const api=W.UNVRSLStudio;if(api){const model=api.summary(s,e=>workoutRegistry.resolve(e),x=>A.warmup(x),true,completed);if(model.total)distribution=`<section class="wc392-volume ub-volume"><h3>Распределение объёма</h3>${api.distributionHtml(model)}</section>`}}catch(error){console.warn('Muscle distribution unavailable',error)}
    const exerciseHtml=r.exercises.map(e=>{
      const suggestion=nextWeight(s,e);
      const details=(e.sets||[]).map(x=>`<p class="small">${esc(x.label||'Подход выполнен')}</p>`).join('');
      const best=e.best?.label?`<p class="muted small">Лучший подход: ${esc(e.best.label)}</p>`:'';
      return `<details class="wc392-exercise listline"><summary><span><b>${esc(e.name||'Упражнение')}</b><small>${(e.sets||[]).length} подх.${e.best?.label?' · '+esc(e.best.label):''}</small></span><span class="wc392-chevron" aria-hidden="true">⌄</span></summary>${details}${best}${suggestion?`<p class="small green">${esc(suggestion)}</p>`:''}${e.records?.length?'<span class="chip">Новый рекорд</span>':''}</details>`;
    }).join('');
    const compare=r.comparison
      ?`<p class="muted small">По сравнению с ${esc(r.comparison.date)}: подходы ${r.comparison.setDelta>0?'+':''}${r.comparison.setDelta}${r.comparison.volumeDelta==null?'':`, тоннаж ${r.comparison.volumeDelta>0?'+':''}${r.comparison.volumeDelta} кг`}</p>`
      :'';
    const html=`<div class="wc392"><div class="row between"><h2>Тренировка завершена</h2><button class="btn" onclick="closeModal()" aria-label="Закрыть">✕</button></div><p class="muted">${esc(r.name)} · ${esc(r.date||'')}</p>${s?.syncStatus==='pending'?'<p class="muted small" role="status">Сохранено на устройстве · ожидает облачной синхронизации</p>':''}<div class="wc392-grid">${metrics.map(([label,v])=>`<div><small>${esc(label)}</small><b>${esc(v)}</b></div>`).join('')}</div>${r.unknownVolumeSets?'<p class="muted small">Тоннаж рассчитан только для подходов с известной нагрузкой.</p>':''}${compare}${distribution}<div class="wc392-exercises"><h3>Упражнения</h3>${exerciseHtml||'<p class="muted">Выполненные подходы не найдены.</p>'}</div>${conditioning}<div class="wc392-actions">${W.cloud?.user&&s?.ended?`<button type="button" class="btn full" onclick="UNVRSLFeedback.openOnline(window.__ufbCompletedSession710)">Как прошла тренировка?</button>`:''}${shareButton}<button type="button" class="btn full" onclick="closeModal();nav('stats')">К статистике</button></div></div>`;
    return showSummaryModal(html);
  };
  W.openWorkoutSummaryV596=id=>{
    const session=(st.sessions||[]).find(x=>String(x.id)===String(id));
    if(!session){toast('Тренировка не найдена в истории');return false}
    return W.renderWorkoutSummary(session);
  };
  // A successful cloud upload can outlive a failed local draft close on iOS.
  // Verify that the archived workout is the same as the current draft before
  // recovering it. Never silently replace locally edited sets with older data.
  const workoutSetSignature = (session) =>
    JSON.stringify((session?.ex || []).map((exercise) =>
      (exercise?.set || []).map((set) => [
        !!set.ok, String(set.w ?? ""), String(set.r ?? ""),
        String(set.rpe ?? ""), String(set.rir ?? ""),
      ]),
    ));
  const sameCloudSets = (local, remote) =>
    (local?.ex || []).length === (remote?.ex || []).length &&
    workoutSetSignature(local) === workoutSetSignature(remote);

  async function confirmedCloudWorkout(active) {
    const cloud = W.cloud, uid = cloud?.user?.id;
    if (!active?.pendingCompletion || !active.id || !uid || !cloud?.client) return null;
    if (active.userId && String(active.userId) !== String(uid)) return null;
    try {
      const lookup = cloud.client.from("workouts").select("payload").eq("user_id", uid)
        .eq("external_id", String(active.id)).maybeSingle();
      let timer;
      let reply;
      try {
        reply = typeof setTimeout === "function" ? await Promise.race([lookup, new Promise(resolve => {
          timer = setTimeout(() => resolve({error: true}), 4000);
        })]) : await lookup;
      } finally { if (timer != null) clearTimeout(timer); }
      const { data, error } = reply;
      const remote = !error ? data?.payload : null;
      if (!remote || String(remote.id) !== String(active.id) || !remote.ended ||
          remote.pendingCompletion || !sameCloudSets(active, remote)) return null;
      return remote;
    } catch (error) {
      console.warn("Could not verify finished workout in cloud", error);
      return null;
    }
  }

  let recoveringCloudWorkout = false;
  async function recoverSyncedWorkout(active, showSummary = true) {
    if (recoveringCloudWorkout || !active?.pendingCompletion) return false;
    recoveringCloudWorkout = true;
    try {
      const remote = await confirmedCloudWorkout(active);
      if (!remote || st.current?.id !== active.id) return false;
      const result = { ...remote, syncStatus: "synced" };
      const history = st.sessions || (st.sessions = []);
      const index = history.findIndex((entry) => String(entry.id) === String(result.id));
      if (index < 0) history.push(result);
      else history[index] = result;
      let closed = false;
      try {
        closed = (await W.closeWorkoutDraft?.(st, active, "completed")) === true;
      } catch (error) {
        console.warn("Cloud workout saved; IndexedDB draft close failed", error);
      }
      if (!closed) {
        try { workoutStore.close(st, active, "completed"); closed = true; }
        catch (error) { console.warn("Cloud workout saved; local draft close failed", error); }
      }
      if (!closed) {
        // Remote copy was verified, so do not trap the user behind a stale
        // pendingCompletion flag if Safari local storage is full.
        st.current = null;
      }
      try { save(); } catch (error) { console.warn("Cloud workout saved; local save unavailable", error); }
      try { stopTimer(); } catch (_) {}
      try { W.showWorkoutDraft(); } catch (_) {}
      if (showSummary) {
        try { W.renderWorkoutSummary(result); }
        catch (error) { console.warn("Saved workout summary unavailable", error); toast("Тренировка сохранена в облаке"); }
      } else {
        toast("Тренировка восстановлена из облака");
        if (D.getElementById("start")?.classList.contains("active")) {
          try { W.renderWorkoutSummary(result); } catch (_) {}
        }
      }
      W.dispatchEvent?.(new CustomEvent("unvrsl:workout-completed", { detail: { sessionId: result.id, recovered: true } }));
      return true;
    } finally {
      recoveringCloudWorkout = false;
    }
  }
  W.completeWorkout = async function () {
    const s = st.current;
    if (!s || W.__workoutFinishing) return;
    if (s.pendingCompletion && !W.cloud?.degraded && W.navigator?.onLine !== false) {
      W.__workoutFinishing = true;
      try { if (await recoverSyncedWorkout(s)) return; }
      finally { W.__workoutFinishing = false; }
    }
    if(W.conditioningIsBusy?.(s)){toast('Сначала останови блок и сохрани его результат');return}
    if (
      !W.conditioningHasWork?.(s)&&!(s.ex || []).some((e) =>
        (e.set || []).some((x) => A.complete(e, x, workoutRegistry)),
      )
    ) {
      modal(
        '<div class="wc392"><h2>Нет выполненных подходов</h2><p class="muted">Чтобы завершить тренировку, отметь хотя бы один выполненный рабочий подход. Если передумал тренироваться, отмени тренировку. Она не попадёт в статистику.</p><button type="button" class="btn primary full" onclick="closeModal()">Вернуться к тренировке</button><button type="button" class="btn danger full" onclick="closeModal();cancelWorkout()">Отменить тренировку</button></div>',
      );
      return;
    }
    W.__workoutFinishing = true;
    const button = D.querySelector("[data-workout-finish]");
    if (button) button.disabled = true;
    try {
      const userId = W.cloud?.user?.id || s.userId;
      const mustSync = !!userId;
      const result = await workoutStore.finish(st, {
        persist: () =>
          W.persistWorkoutState ? W.persistWorkoutState() : save(),
        closeDraft: W.closeWorkoutDraft,
        userId,
        syncTimeoutMs: 8000,
        deferSync: error => !!userId && (!s.userId || String(s.userId) === String(userId)) &&
          (!W.cloud?.user || String(W.cloud.user.id) === String(userId)) &&
          (error?.code === "WORKOUT_SYNC_TIMEOUT" || W.navigator?.onLine === false ||
             W.cloud?.degraded === true || W.cloud?.ready === false ||
             (!W.cloud?.user && String(st.accountOwnerId || "") === String(userId))),
        sync: mustSync
          ? async (result) => {
              if (!W.cloud?.user || W.cloud.user.id !== userId || W.cloud.degraded === true || W.navigator?.onLine === false) return false;
              return await W.cloudSyncSession?.(result);
            }
          : null,
      });
      if (result) {
        try{stopTimer()}catch(error){console.warn('Finished timer cleanup',error)}
        try{W.showWorkoutDraft()}catch(error){console.warn('Finished draft badge cleanup',error)}
        // The durable save has already succeeded. UI rendering must never
        // turn it into a misleading "history saved" toast-only result.
        try{W.renderWorkoutSummary(result)}
        catch(error){console.error('Workout results modal failed',error);toast(result.syncStatus==="pending"?'Тренировка сохранена на устройстве. Облако ожидает синхронизации':'Тренировка сохранена. Итоги доступны в статистике')}
        if(result.syncStatus==="pending")toast("Тренировка сохранена на устройстве. Синхронизация после восстановления облака.");
        W.dispatchEvent(
          new CustomEvent("unvrsl:workout-completed", {
            detail: { sessionId: result.id },
          }),
        );
        try{save()}catch(error){console.warn('Post-completion local save unavailable',error)}
      }
    } catch (error) {
      if (st.current?.id === s.id && !W.cloud?.degraded && W.navigator?.onLine !== false && await recoverSyncedWorkout(s)) return;
      toast(
        error?.code === "WORKOUT_DRAFT_NOT_DURABLE"
          ? "Не удалось подтвердить сохранение черновика. Не закрывай приложение, повтори попытку."
          : st.current
          ? "Черновик сохранён. Если облако недоступно, повтори завершение позже."
          : "Тренировка сохранена. Открой результат из истории.",
      );
      console.warn("Workout completion retained draft", error);
    } finally {
      W.__workoutFinishing = false;
      if (button) button.disabled = false;
    }
  };
  W.completeWorkoutV385 = W.completeWorkout;
  W.completeWorkoutV384 = W.completeWorkout;
  W.showWorkoutDraft = function () {
    if (!st.current) {
      D.querySelectorAll("[data-workout-draft]").forEach((x) => x.remove());
      return;
    }
    const root = D.querySelector(".page.active");
    // Studio owns the single active-workout card on home. Keep the legacy
    // draft banner for pending completion and all other pages.
    if(root?.id==="home"&&W.UNVRSLStudio&&!st.current.ended&&!st.current.pendingCompletion){root.querySelectorAll("[data-workout-draft]").forEach(x=>x.remove());return;}
    if (
      !root ||
      root.id === "start" ||
      root.querySelector("[data-workout-draft]")
    )
      return;
    const block = D.createElement("div");
    block.className = "card";
    block.dataset.workoutDraft = "1";
    block.innerHTML = `<b>У вас есть незавершённая тренировка</b><p class="muted">${esc(st.current.name || st.current.c || "Тренировка")}${st.current.pendingCompletion ? " · ожидает сохранения" : ""}</p><div class="chips"><button class="btn primary" onclick="resumeWorkoutDraft()">Продолжить</button><button class="btn" onclick="inspectWorkoutDraft()">Посмотреть</button><button class="btn danger" onclick="cancelWorkout()">Удалить черновик</button></div>`;
    root.prepend(block);
  };
  W.resumeWorkoutDraft = () => {
    if (st.current?.pendingCompletion && !W.__workoutFinishing) {
      delete st.current.pendingCompletion;
      delete st.current.ended;
      delete st.current.syncError;
      save();
    }
    const y = st.current?.scrollY || 0, id = st.current?.id;
    closeModal();
    nav("start");
    // A recommendation can resize the first card during the next frame.
    // Restore only while this workout still owns the screen and input is idle.
    const gestures = new AbortController();
    const cancel = () => gestures.abort();
    for (const event of ["pointerdown", "touchstart", "wheel", "keydown"])
      W.addEventListener(event, cancel, {signal: gestures.signal, passive: true});
    const restore = () => {
      if (gestures.signal.aborted || st.current?.id !== id || !D.querySelector("#start.active")) return;
      if (D.activeElement?.matches("input,textarea,select,[contenteditable=true]")) return;
      (W.unvrslScrollTo || W.scrollTo)(0, y);
    };
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(() => { restore(); cancel(); });
    });
  };
  W.inspectWorkoutDraft = () => {
    const s = st.current;
    if (!s) return;
    modal(
      `<h2>Незавершённая тренировка</h2><p>${esc(s.name || s.c)}</p>${(s.ex || []).map((e) => `<div class="listline"><b>${esc(e.n)}</b>${(e.set || []).map((x) => `<p>${x.ok ? "✓" : "○"} ${esc(A.setLabel(e, x, workoutRegistry))}</p>`).join("")}</div>`).join("")}<button class="btn primary full" onclick="resumeWorkoutDraft()">Продолжить</button>`,
    );
  };
  W.previewWorkoutShare = () => {
    const session=currentSession;
    if(!session)return toast('Нет данных для публикации');
    if(typeof W.openShareProgressV264==='function'){
      try{return W.openShareProgressV264?.(currentSession)}
      catch(error){console.error('Workout share templates unavailable',error)}
    }
    toast('Шаблоны не загрузились. Перезапусти приложение и попробуй снова');
  };
  W.sendWorkoutShare = () => W.shareProgressNativeV264?.();
  // Reuse the canonical summary for the old share entry points, without the old canvas renderer.
  W.advShareWorkout = (s) => {
    const id = typeof s === "string" ? decodeURIComponent(s) : null;
    currentSession = id ? (st.sessions || []).find(x => String(x.id) === id) : s || st.sessions.at(-1);
    if (currentSession) {
      currentReport = report(currentSession);
      W.previewWorkoutShare();
    }
  };
  const css = D.createElement("style");
  css.textContent =
    ".weight392{min-width:0}.weight392>div{display:flex;justify-content:space-between;gap:4px}.weight392 button{min-height:24px;flex:1;background:#302734;border-radius:6px;font-size:16px} .wc392-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.wc392-grid>div{background:#242127;border:1px solid #39303f;border-radius:18px;padding:18px;min-width:0}.wc392-grid small{display:block;color:#aaa}.wc392-grid b{display:block;font-size:26px;margin-top:10px}.wc392 .primary{background:#bf5af2;color:#120918}.wc392-preview{display:block;width:100%;height:auto;border-radius:18px;margin-bottom:16px}.wc392 .listline p{margin:8px 0}.wc392-share{min-height:50px;margin:14px 0 4px}.wc392-exercises{margin-top:10px}.wc392 .wc392-grid{margin:12px 0 14px}";
  D.head.append(css);
  W.addEventListener("unvrsl:app-ready", W.showWorkoutDraft);
  // Recover a cloud-committed session on next launch without asking the user
  // to upload the exact same workout again.
  const autoRecover = async () => {
    if (W.__workoutFinishing || !st.current?.pendingCompletion || !W.cloud?.user) return;
    W.__workoutFinishing = true;
    try { await recoverSyncedWorkout(st.current); }
    finally { W.__workoutFinishing = false; }
  };
  for (const event of ["unvrsl:app-ready", "unvrsl:cloud-modules-settled", "unvrsl:storage-hydrated"])
    W.addEventListener(event, () => { if (typeof setTimeout === "function") setTimeout(autoRecover, 150); });
  if (typeof setTimeout === "function") setTimeout(autoRecover, 1800);
  W.addEventListener("unvrsl:workout-rendered", () => {
    if (st.current?.pendingCompletion) {
      const b = D.querySelector("[data-workout-finish]");
      if (b) b.textContent = "Повторить сохранение";
    }
  });
})();
