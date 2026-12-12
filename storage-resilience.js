"use strict";
(() => {
  const W = window;
  const initialRevision = Number(st.storageRevision || 0);
  let hydrating = true;
  const bootDraft = st.current;
  W.__unvrslStorageResilienceV386 = true;
  let dbPromise;
  function db() {
    if (dbPromise) return dbPromise;
    const opening = new Promise((resolve, reject) => {
      const q = indexedDB.open("unvrsl-fit-fallback", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("state");
      q.onsuccess = () => {
        const connection=q.result;
        const reset=()=>{ if (dbPromise===opening) dbPromise=undefined; };
        connection.onclose=reset;
        connection.onversionchange=()=>{ reset(); connection.close(); };
        resolve(connection);
      };
      q.onerror = () => reject(q.error);
    });
    dbPromise=opening;
    opening.catch(()=>{ if(dbPromise===opening) dbPromise=undefined; });
    return opening;
  }
  async function mirror(snapshot, key = "latest", drafts = null) {
    const d = await db();
    await new Promise((resolve, reject) => {
      const tx = d.transaction("state", "readwrite");
      if (snapshot)
        tx.objectStore("state").put(
          { savedAt: Date.now(), state: snapshot },
          key,
        );
      if (drafts)
        tx.objectStore("state").put(
          { savedAt: Date.now(), state: drafts },
          "drafts",
        );
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  async function readMirror(key) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const q = d.transaction("state").objectStore("state").get(key);
      q.onsuccess = () => resolve(q.result || null);
      q.onerror = () => reject(q.error);
    });
  }
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function draftSnapshot() {
    let journal;
    try {
      journal = clone(workoutStore.journal());
    } catch (_) {
      journal = { schemaVersion: 4, owners: {}, closed: {} };
    }
    journal.schemaVersion = 4;
    journal.owners = journal.owners || {};
    journal.closed = journal.closed || {};
    if (st.current) {
      const key = String(st.current.userId || "local"),
        old = journal.owners[key];
      if (old && old.id !== st.current.id && !journal.closed[old.id]) {
        // Never replace an existing active workout implicitly.
        return journal;
      }
      journal.owners[key] = clone(st.current);
    }
    return journal;
  }
  async function recover() {
    try {
      const [record, draftRecord] = await Promise.all([
        readMirror("latest"),
        readMirror("drafts"),
      ]);
      const localRevision = initialRevision,
        mirrorRevision = Number(record?.state?.storageRevision || 0),
        shouldRestore =
          !!record?.state &&
          (!W.__unvrslHadPrimaryStorageV386 || mirrorRevision > localRevision);
      // A draft-only checkpoint does not advance the primary mirror.
      // Compare both drafts independently, including when their base revision ties.
      const owner=String(st.current?.userId || st.accountOwnerId || "local");
      const mirrorDraft=draftRecord?.state?.owners?.[owner];
      let local;
      try { local=workoutStore.journal(); } catch { local=null; }
      const localDraft=local?.owners?.[owner];
      const sameAccount=String(record?.state?.accountOwnerId||"local")===String(st.accountOwnerId||"local");
      const validDraft=mirrorDraft?.id && Array.isArray(mirrorDraft.ex) &&
        (!mirrorDraft.userId||String(mirrorDraft.userId)===owner) &&
        !draftRecord.state.closed?.[mirrorDraft.id] && !local?.closed?.[mirrorDraft.id];
      if (!shouldRestore && sameAccount && validDraft &&
          (!localDraft || localDraft.id===mirrorDraft.id) &&
          (!st.current || st.current.id===mirrorDraft.id) &&
          Number(mirrorDraft.updatedAt)>Math.max(Number(localDraft?.updatedAt)||0,Number(st.current?.updatedAt)||0)) {
        workoutStore.hydrateJournal({...local,owners:{...local?.owners,[owner]:mirrorDraft}});
        workoutStore.restore(st,owner);
      }
      if (shouldRestore && (sameAccount || !W.__unvrslHadPrimaryStorageV386)) {
        if (draftRecord?.state) workoutStore.hydrateJournal?.(draftRecord.state);
        if (draftRecord?.state)
          try {
            localStorage.setItem(
              WorkoutStore.DRAFT,
              JSON.stringify(draftRecord.state),
            );
          } catch (_) {}
        st = WorkoutStore.mergeProgramLifecycle(record.state,st);
        WorkoutDomain.migrate(st, workoutRegistry);
        workoutStore.restore(st);
        restoreAppearance(st.accountOwnerId);
        try {
          workoutStore.save(st);
        } catch (_) {
          // The IndexedDB copy remains authoritative when Safari storage is full.
        }
      }
    } catch (e) {
      console.warn("Recovery unavailable", e);
    }
  }
  const base = save;
  let pending = Promise.resolve();
  let durable = Promise.resolve(true),
    fallbackErrorShown = false;
  W.save = save = function (options = {}) {
    if (hydrating) {
      // Boot migrations must not overwrite a newer durable fallback before
      // its read transaction has finished.
      durable = recovery.then(() => {
        save(options);
        return durable;
      });
      return true;
    }
    st.storageRevision = Math.max(
      Date.now(),
      Number(st.storageRevision || 0) + 1,
    );
    let localError = null;
    try {
      base(options);
    } catch (e) {
      localError = e;
    }
    // Mobile Safari may report unavailable localStorage as InvalidStateError
    // or UnknownError instead of QuotaExceededError. Those storage failures
    // can use our IndexedDB mirror. Logic conflicts (e.g. a real unsaved
    // older draft) must still fail rather than silently overwriting data.
    const storageFailure = localError && (
      /QuotaExceeded|SecurityError|NS_ERROR_DOM_QUOTA_REACHED|InvalidStateError|UnknownError|NotAllowedError/i.test(localError.name || "") ||
      /quota exceeded|localstorage.*(?:disabled|unavailable|denied)|storage.*(?:full|unavailable|denied)/i.test(localError.message || "")
    );
    if (localError && !storageFailure) {
      console.error("UNVRSL save conflict", localError);
      toast(String(localError.message || "Не удалось сохранить изменения"));
      durable = Promise.resolve(false);
      return false;
    }
    const snapshot = !options.draftOnly || localError ? clone(st) : null;
    const drafts = draftSnapshot();
    pending = pending
      .catch(() => {})
      .then(() => mirror(snapshot, "latest", drafts));
    pending.catch(() => {});
    if (localError) {
      durable = pending.then(
        () => {
          W.__unvrslStorageModeV393 = "indexeddb";
          return true;
        },
        (error) => {
          W.__unvrslStorageModeV393 = "memory-only";
          if (!fallbackErrorShown) {
            fallbackErrorShown = true;
            toast("Не удалось сохранить данные. Оставьте приложение открытым");
          }
          console.error("UNVRSL durable storage unavailable", error, localError);
          return false;
        },
      );
      // Do not interrupt navigation or opening a workout/exercise. Callers
      // that finalize a workout await persistWorkoutState below.
      return true;
    }
    W.__unvrslStorageModeV393 = "localstorage";
    durable = Promise.resolve(true);
    return true;
  };
  W.persistWorkoutState = async () => {
    await recovery;
    save();
    return durable;
  };
  W.closeWorkoutDraft = async (state, session, reason) => {
    await recovery;
    if (!session || state.current?.id !== session.id) return false;
    const journal = clone(workoutStore.journal());
    journal.schemaVersion = 4;
    journal.owners ||= {};
    journal.closed ||= {};
    journal.closed[session.id] = { at: Date.now(), reason };
    const owner = String(session.userId || "local");
    if (journal.owners[owner]?.id === session.id) delete journal.owners[owner];
    const closed = {
      ...state,
      current: null,
      storageRevision: Math.max(Date.now(), Number(state.storageRevision || 0) + 1),
    };
    // Both records must commit in one IndexedDB transaction. A write failure
    // leaves the in-memory draft untouched so the user can try again.
    try {
      pending = pending.catch(() => {}).then(() => mirror(clone(closed), "latest", journal));
      await pending;
    } catch (error) {
      console.warn("Could not close workout draft", error);
      // Private browsing can disable IndexedDB while localStorage still works.
      const previousRevision = state.storageRevision;
      try {
        state.storageRevision = closed.storageRevision;
        workoutStore.close(state, session, reason);
        return true;
      } catch (_) {
        state.storageRevision = previousRevision;
      }
      return false;
    }
    if (state.current?.id !== session.id) return false;
    workoutStore.hydrateJournal(journal);
    Object.assign(state, { current: null, storageRevision: closed.storageRevision });
    try {
      localStorage.setItem(WorkoutStore.PRIMARY, JSON.stringify(closed));
      localStorage.setItem(WorkoutStore.DRAFT, JSON.stringify(journal));
      workoutStore.releaseJournal?.();
    } catch (_) {
      W.__unvrslStorageModeV393 = "indexeddb";
    }
    return true;
  };
  const recovery = recover().finally(() => {
    hydrating = false;
    W.__unvrslStorageHydrationSettledV386 = true;
    if (bootDraft && st.current) save({draftOnly:true});
    W.dispatchEvent(new CustomEvent("unvrsl:storage-hydrated"));
  });
  function checkpoint() {
    if (!st.current) return;
    try {
      if (document.querySelector("#start.active")) st.current.scrollY = W.unvrslScrollTop?.() ?? W.scrollY ?? 0;
      const snapshot = W.workoutTimerSnapshot?.();
      if (snapshot && snapshot.workoutId === String(st.current.id)) {
        st.current.timer = snapshot;
        st.current.timerEnd = snapshot.end;
      }
      save({ draftOnly: true });
    } catch (e) {
      console.warn("Workout checkpoint failed", e);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) checkpoint();
  });
  W.addEventListener("pagehide", checkpoint);
  W.addEventListener("pageshow", () => {
    workoutStore.restore(st);
    if (W.restoreWorkoutTimer) W.restoreWorkoutTimer();
    else if (st.current?.timerEnd > Date.now())
      timer((st.current.timerEnd - Date.now()) / 1000);
  });
  // input, not change: iOS may terminate before blur or unload fires.
  document.addEventListener("input", (event) => {
    const el = event.target,
      handler = el?.getAttribute?.("onchange") || "";
    if (event.isComposing || !st.current || st.current.pendingCompletion || !handler) return;
    const weight = handler.match(/editWorkoutWeight\(\s*(\d+)\s*,\s*(\d+)/);
    if (weight) {
      const raw=el.value.trim();
      // Leave partial decimal and paired values untouched until valid or blurred.
      if (typeof editWorkoutWeight==="function" && /^\d+(?:[.,]\d+)?$/.test(raw) && Number.isFinite(Number(raw.replace(",","."))))
        editWorkoutWeight(+weight[1],+weight[2],el);
      return;
    }
    const match = handler.match(/editSet\((\d+),(\d+),'([^']+)'/);
    if (!match) return;
    const ei=+match[1],si=+match[2],field=match[3];
    if (field==="r" && el.dataset?.repSide==="leg") {
      // Formatting "1" as "1 / 1" while typing prevents entering "12".
      if (WorkoutDomain.parseReps(st.current.ex[ei],el.value)) editSet(ei,si,field,el.value);
      return;
    }
    editSet(ei,si,field,el.value,el);
  });
  // A document scroll fires dozens of times per second on iOS. Writing the
  // full workout journal + IndexedDB mirror on EVERY animation frame made
  // scrolling, buttons and fixed controls stutter. Only keep the position in
  // memory while moving; persist it once the gesture has settled.
  let scrollFrame = 0, scrollIdleTimer = 0, lastScrollSession = null;
  const persistIdleScroll = () => {
    scrollIdleTimer = 0;
    if (st.current?.id && String(st.current.id) === lastScrollSession &&
        document.querySelector("#start.active"))
      checkpoint();
  };
  W.addEventListener(
    "scroll",
    () => {
      if (!st.current || !document.querySelector("#start.active")) return;
      if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
      lastScrollSession = String(st.current.id);
      scrollIdleTimer = setTimeout(persistIdleScroll, 650);
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (st.current?.id === lastScrollSession)
          st.current.scrollY = W.unvrslScrollTop?.() ?? W.scrollY ?? 0;
      });
    },
    { passive: true },
  );
  W.addEventListener("pagehide", () => {
    if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = 0;
  });
  W.addEventListener("storage", (event) => {
    if (event.key !== WorkoutStore.DRAFT) return;
    if (event.newValue && event.newValue === event.oldValue) return;
    const beforeId=st.current?.id;
    const before = st.current?.updatedAt || 0;
    workoutStore.restore(st);
    if (beforeId!==st.current?.id || (st.current?.updatedAt || 0)>before) W.startPage?.();
  });
  W.addEventListener("unvrsl:app-ready", () => {
    if (W.restoreWorkoutTimer) W.restoreWorkoutTimer();
    else if (st.current?.timerEnd > Date.now())
      timer((st.current.timerEnd - Date.now()) / 1000);
    W.showWorkoutDraft?.();
  });
})();
