'use strict';
(()=>{
  const W=window,D=document,REV=292;
  if(W.__unvrslTrainingPrescriptionBridgeV288)return;
  W.__unvrslTrainingPrescriptionBridgeV288=true;

  const SPECIAL=/UNVRSL|SLDR|\bDS\b|FST-?7/i;
  const timed=ex=>ex?.kind==='cardio'||ex?.mode==='cardio'||ex?.mode==='timer'||ex?.loadType==='time';
  const N=v=>{if(v===''||v==null)return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const base=n=>String(n||'').split(' — ')[0].trim();
  const state=()=>{try{if(typeof st!=='undefined'){W.st=st;return st}}catch(_){ }return W.st||null};
  const saveState=()=>{try{if(typeof save==='function')save();else W.save?.()}catch(_){ }};
  const cache=new Map();

  function programFor(cur){
    const list=state()?.programs||[];
    if(cur?.programId){const p=list.find(x=>String(x?.id||'')===String(cur.programId));if(p)return p}
    if(cur?.planId){const p=list.find(x=>String(x?.cloudPlanId||'')===String(cur.planId));if(p)return p}
    if(cur?.programName){const p=list.find(x=>String(x?.name||'')===String(cur.programName));if(p)return p}
    return null;
  }
  function isProgramWorkout(cur){return !!programFor(cur)||!!(cur?.programId||cur?.planId||cur?.programName)}
  function isBuiltIn(cur){if(!cur||isProgramWorkout(cur))return false;const week=N(cur.w);return week>=1&&week<=8&&!!cur.c}

  function captureBuiltInRanges(cur){
    if(!isBuiltIn(cur))return null;const key=`${cur.w}:${cur.c}`;if(cache.has(key))return cache.get(key);
    // Read the same plan source as the active set placeholders. Preview can
    // have several decorators, so it is not a reliable source of targets.
    const routine=(W.UNVRSL_ROUTINES||[]).find(r=>N(r?.w)===N(cur.w)&&String(r?.c)===String(cur.c));
    const direct=new Map();
    for(const entry of routine?.e||[]){
      if(SPECIAL.test(String(entry?.n||''))||entry?.m)continue;
      const target=/тест/i.test(entry.n||'')&&N(entry.r)>0?{min:N(entry.r),max:N(entry.r)}:W.unvrslActiveRepRangeV316?.(cur.w,entry);
      const lo=N(target?.min),hi=N(target?.max),name=String(entry.n||'').trim();
      if(name&&lo>0&&hi>=lo&&!direct.has(name))direct.set(name,[lo,hi]);
    }
    if(direct.size){cache.set(key,direct);return direct}
    let fn=W.preview;
    // The mobile preview decorator wraps the canonical preview. Read the
    // original prescription, otherwise an active workout keeps stale targets.
    while(typeof fn==='function'&&!fn.__unvrslPreviewAuthorityV281&&(fn.__unvrslNativePreviewBaseV280||fn.__methodPreviewCollapseBase))fn=fn.__unvrslNativePreviewBaseV280||fn.__methodPreviewCollapseBase;
    if(typeof fn!=='function'||!fn.__unvrslPreviewAuthorityV281)return null;
    let html='';const capture=x=>{html=String(x||'');return html},oldWindowModal=W.modal;let oldBinding=null,hasBinding=false;
    try{oldBinding=modal;hasBinding=true;modal=capture}catch(_){ }
    try{W.modal=capture;fn(cur.w,cur.c)}catch(_){html=''}finally{W.modal=oldWindowModal;if(hasBinding)try{modal=oldBinding}catch(_){ }}
    if(!html)return null;const t=D.createElement('template');t.innerHTML=html;const out=new Map();
    t.content.querySelectorAll('.rp281-item').forEach(item=>{const name=base(item.querySelector('.rp281-name')?.textContent||''),text=String(item.querySelector('.rp281-prescription')?.textContent||'').trim(),m=text.match(/^\s*\d+\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/);if(!name||!m||out.has(name))return;const lo=N(m[1]),hi=N(m[2]);if(lo>0&&hi>=lo)out.set(name,[lo,hi])});
    if(out.size)cache.set(key,out);return out.size?out:null
  }
  function explicitTargetRpe(ex,set,cur){return [N(set?.targetRpe),N(ex?.targetRpe),N(ex?.rpeTarget),N(ex?.target),N(ex?.rpe),N(cur?.target),8].find(x=>x!=null&&x>0)||8}
  function programWeek(cur){const p=programFor(cur);if(!p)return null;const dayWeek=cur.programDayId?p.weeks?.findIndex(w=>w.days?.some(d=>String(d.id)===String(cur.programDayId))):-1,wi=dayWeek>=0?dayWeek:Math.max(0,(N(cur?.programWeekNumber)||N(cur?.w)||1)-1);return{p,wi,w:p?.weeks?.[wi]||null}}
  function programWeekTarget(cur){const ctx=programWeek(cur),w=ctx?.w,a=N(cur?.programWeekRpeMin??w?.rpeMin??w?.weekRpeMin),b=N(cur?.programWeekRpeMax??w?.rpeMax??w?.weekRpeMax);if(!(a>0)||!(b>0))return null;return Math.round(((Math.min(a,b)+Math.max(a,b))/2)*2)/2}
  function sourceBlock(cur,ex){
    const live=cur?.freeWorkoutLiveBlocks?.find(b=>ex.programExerciseId&&String(b.id)===String(ex.programExerciseId));if(live)return live;
    const ctx=programWeek(cur),w=ctx?.w;if(!w)return null;let days=w.days||[],day=days.find(d=>String(d?.name||'')===String(cur?.c||''));if(day)days=[day,...days.filter(d=>d!==day)];const id=String(ex?.sourceId||''),bn=base(ex?.n).toLowerCase();
    for(const d of days){const list=W.WorkoutFocusFlow?.programEntries(d?.ex)||d?.ex||[],hit=list.find(x=>ex.programExerciseId&&String(x.id)===String(ex.programExerciseId))||list.find(x=>(id&&String(x?.sourceId||'')===id)||base(x?.n).toLowerCase()===bn);if(hit)return hit}return null
  }
  function repsAreManual(set){return !!(set?.ok||set?.manualFields?.r||set?.actualReps!=null||set?.repEntered||set?.__repManualV272||set?.__repManualV283||set?.__repManualV287)}

  function annotateProgramRanges(cur){
    let changed=false;const ctx=programWeek(cur),p=ctx?.p,w=ctx?.w;if(p&&cur.programId==null&&p.id!=null){cur.programId=p.id;changed=true}
    if(w){
      const lo=N(w.intensityMin??w.weekIntensityMin??w.intensity?.min),hi=N(w.intensityMax??w.weekIntensityMax??w.intensity?.max);if(lo>0&&hi>0){const a=lo<=1?lo*100:lo,b=hi<=1?hi*100:hi;if(N(cur.programWeekIntensityMin)!==Math.min(a,b)){cur.programWeekIntensityMin=Math.min(a,b);changed=true}if(N(cur.programWeekIntensityMax)!==Math.max(a,b)){cur.programWeekIntensityMax=Math.max(a,b);changed=true}const use=w.useIntensity!==false;if(cur.programWeekUseIntensity!==use){cur.programWeekUseIntensity=use;changed=true}}
      const r1=N(w.rpeMin??w.weekRpeMin),r2=N(w.rpeMax??w.weekRpeMax);if(r1>0&&r2>0){if(N(cur.programWeekRpeMin)!==Math.min(r1,r2)){cur.programWeekRpeMin=Math.min(r1,r2);changed=true}if(N(cur.programWeekRpeMax)!==Math.max(r1,r2)){cur.programWeekRpeMax=Math.max(r1,r2);changed=true}cur.programWeekRirMin=Math.max(0,10-Math.max(r1,r2));cur.programWeekRirMax=Math.max(0,10-Math.min(r1,r2))}
    }
    const weekTarget=programWeekTarget(cur);if(weekTarget!=null&&Math.abs((N(cur.target)||0)-weekTarget)>.001){cur.target=weekTarget;changed=true}
    (cur.ex||[]).forEach(ex=>{if(timed(ex)||SPECIAL.test(String(ex?.n||'')))return;const src=sourceBlock(cur,ex),first=src?.sets?.[0]||{},resolved=src&&ctx&&W.programResolveExerciseParametersV381?.(ctx.p.id,ctx.wi,src),manualReps=resolved?.reps?.mode==='manual';(ex.set||[]).forEach((set,i)=>{if((set.ok||set.skipped)&&cur.freeWorkoutLiveBlocks?.includes(src))return;const ss=src?.sets?.[i]||first,arcade=String(ex.programExerciseId||'').startsWith('arcade-preset-')&&N(set.programR)>0,lo=arcade?N(set.programR):manualReps?N(resolved.reps.min):N(ss?.targetRepMin??ss?.rMin??src?.repMin??set?.targetRepMin??set?.rMin),hi=arcade?N(set.programR):manualReps?N(resolved.reps.max):N(ss?.targetRepMax??ss?.rMax??src?.repMax??set?.targetRepMax??set?.rMax);if(lo>0){if(N(set.targetRepMin)!==lo){set.targetRepMin=lo;changed=true}const top=hi>=lo?hi:lo;if(N(set.targetRepMax)!==top){set.targetRepMax=top;changed=true}if(arcade&&set.targetRepLabel!==String(lo)){set.targetRepLabel=String(lo);changed=true}if(!repsAreManual(set)&&set.r!==''){set.r='';changed=true}}})});return changed
  }
  function annotateBuiltInRanges(cur){
    const ranges=captureBuiltInRanges(cur);if(!ranges)return false;let changed=false;(cur.ex||[]).forEach(ex=>{if(timed(ex)||SPECIAL.test(String(ex?.n||'')))return;const range=ranges.get(String(ex.n||'').trim())||(!/тест|back-off/i.test(ex.n||'')?ranges.get(base(ex.n)):null);if(!range)return;const[lo,hi]=range;(ex.set||[]).forEach(set=>{if(N(set.targetRepMin)!==lo){set.targetRepMin=lo;changed=true}if(N(set.targetRepMax)!==hi){set.targetRepMax=hi;changed=true}const label=lo===hi?String(lo):`${lo}–${hi}`;if(set.targetRepLabel!==label){set.targetRepLabel=label;changed=true}set.repPrescriptionSource='built_in_exact_stage_v439';if(/тест/i.test(ex.n||'')){set.role='test_attempt';set.plannedReps=lo}else if(/back-off/i.test(ex.n||'')){set.role='backoff';if(set.targetRpeMin!==7||set.targetRpeMax!==8)changed=true;set.targetRpeMin=7;set.targetRpeMax=8;}if(!repsAreManual(set)&&set.r!==''){set.r='';changed=true}})});return changed
  }
  function annotateEffort(cur){let changed=false;(cur?.ex||[]).forEach(ex=>{if(timed(ex))return;(ex.set||[]).forEach(set=>{const lo=N(set?.targetRpeMin),hi=N(set?.targetRpeMax),specified=lo!=null&&hi!=null?(lo+hi)/2:null,rpe=clamp(specified??explicitTargetRpe(ex,set,cur),1,10),rir=clamp(10-rpe,0,9);if(N(set.targetRpeResolved)!==rpe){set.targetRpeResolved=rpe;changed=true}if(N(set.targetRir)!==rir){set.targetRir=rir;changed=true}})});return changed}
  function annotateCanonical(cur){
    const ctx=programWeek(cur),pr=cur.weeklyLoadProfile||ctx?.w?.weeklyLoadProfile;if(!pr)return false;
    cur.weeklyLoadProfile=pr;cur.deload=!!pr.deload;cur.testWeek=!!pr.test;
    let changed=false;
    for(const ex of cur.ex||[]){
      const spec=pr[W.WorkoutDomain.exerciseKind(ex,typeof workoutRegistry==='undefined'?null:workoutRegistry)];
      if(!spec||!ex.cycleManaged)continue;
      for(const set of ex.set||[]){if(set.ok)continue;
        // Preparation and 80% volume sets have their own prescriptions;
        // do not replace their reps/RPE with the generic W8 test profile.
        if(['test_preparation','backoff'].includes(set.setRole||set.role)){const lo=N(set.targetRepMin),hi=N(set.targetRepMax);if(lo>0&&hi>=lo){const label=lo===hi?String(lo):`${lo}–${hi}`;if(set.targetRepLabel!==label){set.targetRepLabel=label;changed=true}}continue;}
        const src=sourceBlock(cur,ex),manualReps=src?.reps?.mode==='manual',manualEffort=src?.parameterOverrides?.effort?.mode==='manual';
        const test=set.role==='test_attempt',ordinal=Number(set.attemptNumber)||1,authored=src?.sets?.find(s=>s.role==='test_attempt'&&Number(s.attemptNumber)===ordinal),values={targetIntensityMin:test?95:spec.pct[0],targetIntensityMax:test?100:spec.pct[1],targetRepMin:test?1:spec.reps[0],targetRepMax:test?1:spec.reps[1],targetRpeMin:test?(N(authored?.targetRpeMin)??(ordinal===1?9:9.5)):spec.rpe[0],targetRpeMax:test?(N(authored?.targetRpeMax)??(ordinal===1?9.5:10)):spec.rpe[1]};
        if(!test&&manualReps){values.targetRepMin=set.targetRepMin;values.targetRepMax=set.targetRepMax;}
        if(!test&&manualEffort){values.targetRpeMin=set.targetRpeMin;values.targetRpeMax=set.targetRpeMax;}
        for(const [k,v] of Object.entries(values))if(set[k]!==v){set[k]=v;changed=true;}
        set.targetRepLabel=values.targetRepMin===values.targetRepMax?String(values.targetRepMin):`${values.targetRepMin}–${values.targetRepMax}`;
      }
    }
    return changed;
  }
  function prepare(cur=state()?.current){if(!cur||cur.ended)return false;let changed=false;if(isProgramWorkout(cur))changed=annotateProgramRanges(cur)||changed;else if(isBuiltIn(cur))changed=annotateBuiltInRanges(cur)||changed;changed=annotateCanonical(cur)||changed;changed=W.WorkoutDomain?.prepareTestBlocks(cur,typeof workoutRegistry!=='undefined'?workoutRegistry:W.workoutRegistry)||changed;changed=annotateEffort(cur)||changed;if(changed){cur.trainingPrescriptionRevision=REV;saveState()}return changed}

  function wrapLoadModel(){
    const model=W.trainingLoadModel292||W.trainingLoadModel258;if(!model||typeof model.run!=='function'||model.run.__prescriptionBridgeV292)return false;const old=model.run;
    const wrapped=async function(){prepare();return old.apply(this,arguments)};wrapped.__prescriptionBridgeV292=true;wrapped.__prescriptionBridgeV288=true;wrapped.__prescriptionBridgeBase=old;model.run=wrapped;W.trainingLoadModel292=model;W.trainingLoadModel258=model;return true
  }
  let recalculating=false;
  async function sync(force=false){
    wrapLoadModel();const changed=prepare(),model=W.trainingLoadModel292||W.trainingLoadModel258;
    if((changed||force)&&model?.run&&!recalculating){recalculating=true;try{await (model.schedule?.()??model.run(true))}catch(e){console.warn('UNVRSL prescription bridge v292',e)}finally{recalculating=false}}
    if(changed||force)try{W.trainingEngine200Tick?.()}catch(_){ }
  }

  W.unvrslTrainingPrescriptionSyncV292=sync;W.unvrslTrainingPrescriptionSyncV288=sync;W.unvrslTrainingPrescriptionPrepareV292=prepare;W.unvrslTrainingPrescriptionPrepareV288=prepare;
  ['unvrsl:training-engine-ready','unvrsl:modules-ready','unvrsl:app-ready','unvrsl:cloud-modules-settled','unvrsl:readiness-ready'].forEach(ev=>W.addEventListener?.(ev,()=>sync(true),{passive:true}));
  D.addEventListener?.('visibilitychange',()=>{if(!D.hidden)sync(false)},{passive:true});
  [0,120,350,800,1600,3200].forEach(ms=>setTimeout(()=>sync(ms===800),ms));
})();
