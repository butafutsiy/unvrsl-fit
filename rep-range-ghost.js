'use strict';
(()=>{
  const W=window,D=document,REV=288;
  if(W.__unvrslRepRangeGhostV288)return;
  W.__unvrslRepRangeGhostV288=true;

  const SPECIAL=/UNVRSL|SLDR|\bDS\b|FST-7/i;
  const R={"1":{"Присед HB":[8,10],"Жим ногами":[10,12],"Разгибание ног":[12,15],"Сведение ног":[15,20],"Икры":[15,20],"Жим лёжа":[8,10],"Жим гантелей на наклонной":[10,12],"Разводка / бабочка":[12,15],"Жим гантелей сидя":[8,10],"Махи в стороны":[15,18],"Кроссовер":[12,15],"EZ / скамья Скотта":[10,12],"Молотковые сгибания с канатом":[12,15],"Отжимания с дополнительным весом":[8,12],"Тяга штанги в наклоне":[10,12],"Подтягивания с весом":[8,10],"Подтягивания":[8,10],"Тяга Т-грифа":[10,12],"Верхний блок":[12,15],"Нижний блок":[10,12],"Жим плеч в тренажёре":[10,12],"Задняя дельта":[15,20],"Французский жим EZ":[12,15],"Канат на трицепс":[12,15],"Гиперэкстензия с диском":[15,20],"Румынская тяга":[10,12],"Ягодичный мост":[10,12],"Сгибание ног лёжа":[12,15],"Выпады назад":[20,24],"Зашагивания":[24,30],"Разведение ног":[15,20],"Подъём штанги на бицепс":[8,10],"Армейский жим":[8,10],"Разгибание гантели из-за головы":[12,15],"Сгибание гантелей с супинацией":[12,15],"Молотковые сгибания":[12,15],"Сгибание рук в блоке":[15,20],"Французский жим с гантелями":[12,15]},"2":{"Присед HB":[6,8],"Жим ногами":[8,10],"Разгибание ног":[10,12],"Сведение ног":[12,15],"Икры":[12,15],"Жим лёжа":[6,8],"Жим гантелей на наклонной":[8,10],"Разводка / бабочка":[10,12],"Жим гантелей сидя":[6,8],"Махи в стороны":[12,15],"Кроссовер":[10,12],"EZ / скамья Скотта":[8,10],"Молотковые сгибания с канатом":[10,12],"Отжимания с дополнительным весом":[8,10],"Тяга штанги в наклоне":[8,10],"Подтягивания с весом":[6,8],"Подтягивания":[6,8],"Тяга Т-грифа":[8,10],"Верхний блок":[10,12],"Нижний блок":[8,10],"Жим плеч в тренажёре":[8,10],"Задняя дельта":[12,15],"Французский жим EZ":[10,12],"Канат на трицепс":[10,12],"Гиперэкстензия с диском":[12,15],"Румынская тяга":[8,10],"Ягодичный мост":[8,10],"Сгибание ног лёжа":[10,12],"Выпады назад":[16,20],"Зашагивания":[20,24],"Разведение ног":[12,15],"Подъём штанги на бицепс":[6,8],"Армейский жим":[6,8],"Разгибание гантели из-за головы":[10,12],"Сгибание гантелей с супинацией":[10,12],"Молотковые сгибания":[10,12],"Сгибание рук в блоке":[12,15],"Французский жим с гантелями":[10,12]},"3":{"Жим ногами":[6,8],"Сведение ног":[15,18],"Икры":[15,18],"Жим гантелей на наклонной":[6,8],"Разводка / бабочка":[10,12],"Жим гантелей сидя":[6,8],"Махи в стороны":[10,12],"EZ / скамья Скотта":[8,10],"Молотковые сгибания с канатом":[10,12],"Отжимания с дополнительным весом":[6,8],"Тяга штанги в наклоне":[6,8],"Тяга Т-грифа":[6,8],"Нижний блок":[6,8],"Жим плеч в тренажёре":[6,8],"Задняя дельта":[10,12],"Французский жим EZ":[8,10],"Канат на трицепс":[10,12],"Гиперэкстензия с диском":[15,20],"Румынская тяга":[6,8],"Выпады назад":[12,16],"Зашагивания":[16,20],"Разведение ног":[12,15],"Армейский жим":[5,7],"Разгибание гантели из-за головы":[8,10],"Сгибание гантелей с супинацией":[8,10],"Молотковые сгибания":[8,10],"Сгибание рук в блоке":[8,10],"Французский жим с гантелями":[8,10]},"4":{"Жим ногами":[15,20],"Разгибание ног":[15,20],"Икры":[20,25],"Жим гантелей на наклонной":[15,20],"Разводка / бабочка":[15,20],"Жим гантелей сидя":[15,20],"Кроссовер":[15,20],"EZ / скамья Скотта":[15,20],"Молотковые сгибания с канатом":[15,20],"Отжимания с дополнительным весом":[12,15],"Тяга штанги в наклоне":[12,15],"Тяга Т-грифа":[15,20],"Верхний блок":[15,20],"Нижний блок":[12,15],"Жим плеч в тренажёре":[12,15],"Французский жим EZ":[15,20],"Канат на трицепс":[15,20],"Гиперэкстензия с диском":[20,25],"Румынская тяга":[12,15],"Ягодичный мост":[15,20],"Выпады назад":[30,40],"Зашагивания":[30,40],"Армейский жим":[12,15],"Разгибание гантели из-за головы":[15,20],"Сгибание гантелей с супинацией":[15,20],"Молотковые сгибания":[15,20],"Французский жим с гантелями":[15,20]},"5":{"Жим ногами":[5,7],"Сведение ног":[10,12],"Икры":[10,12],"Жим гантелей на наклонной":[5,7],"Разводка / бабочка":[8,10],"Жим гантелей сидя":[6,8],"Махи в стороны":[8,10],"Кроссовер":[8,10],"EZ / скамья Скотта":[8,10],"Отжимания с дополнительным весом":[5,7],"Тяга штанги в наклоне":[4,6],"Тяга Т-грифа":[5,7],"Нижний блок":[5,7],"Жим плеч в тренажёре":[5,7],"Задняя дельта":[10,12],"Французский жим EZ":[6,8],"Канат на трицепс":[8,10],"Гиперэкстензия с диском":[12,15],"Румынская тяга":[4,6],"Сгибание ног лёжа":[8,10],"Выпады назад":[12,16],"Зашагивания":[12,16],"Подъём штанги на бицепс":[4,6],"Разгибание гантели из-за головы":[8,10],"Сгибание гантелей с супинацией":[6,8],"Молотковые сгибания":[8,10],"Сгибание рук в блоке":[8,10],"Французский жим с гантелями":[8,10]},"6":{"Присед HB":[8,10],"Жим ногами":[10,12],"Разгибание ног":[12,15],"Сведение ног":[15,20],"Жим лёжа":[8,10],"Жим гантелей на наклонной":[10,12],"Разводка / бабочка":[12,15],"Жим гантелей сидя":[8,10],"Махи в стороны":[15,20],"EZ / скамья Скотта":[10,12],"Молотковые сгибания с канатом":[10,12],"Отжимания с дополнительным весом":[8,10],"Тяга штанги в наклоне":[8,10],"Подтягивания с весом":[8,12],"Подтягивания":[8,12],"Тяга Т-грифа":[10,12],"Нижний блок":[10,12],"Жим плеч в тренажёре":[10,12],"Задняя дельта":[15,20],"Французский жим EZ":[10,12],"Канат на трицепс":[10,12],"Гиперэкстензия с диском":[15,20],"Румынская тяга":[8,10],"Ягодичный мост":[10,12],"Выпады назад":[24,30],"Зашагивания":[20,24],"Подъём штанги на бицепс":[8,10],"Армейский жим":[8,10],"Разгибание гантели из-за головы":[10,12],"Сгибание гантелей с супинацией":[12,15],"Молотковые сгибания":[12,15],"Французский жим с гантелями":[10,12]},"7":{"Присед HB":[3,5],"Жим ногами":[4,6],"Разгибание ног":[8,10],"Сведение ног":[8,10],"Икры":[8,10],"Жим лёжа":[3,5],"Жим гантелей на наклонной":[5,7],"Разводка / бабочка":[8,10],"Жим гантелей сидя":[4,6],"Махи в стороны":[8,10],"Кроссовер":[8,10],"EZ / скамья Скотта":[6,8],"Молотковые сгибания с канатом":[8,10],"Отжимания с дополнительным весом":[4,6],"Тяга штанги в наклоне":[3,5],"Подтягивания с весом":[3,5],"Подтягивания":[3,5],"Тяга Т-грифа":[4,6],"Верхний блок":[8,10],"Нижний блок":[4,6],"Жим плеч в тренажёре":[4,6],"Задняя дельта":[8,10],"Французский жим EZ":[5,7],"Канат на трицепс":[6,8],"Гиперэкстензия с диском":[10,12],"Румынская тяга":[4,6],"Ягодичный мост":[5,7],"Сгибание ног лёжа":[6,8],"Выпады назад":[12,16],"Зашагивания":[10,14],"Разведение ног":[10,12],"Подъём штанги на бицепс":[3,5],"Армейский жим":[3,5],"Разгибание гантели из-за головы":[6,8],"Сгибание гантелей с супинацией":[8,10],"Молотковые сгибания":[6,8],"Сгибание рук в блоке":[6,8],"Французский жим с гантелями":[6,8]},"8":{"Присед HB#test":[1,3],"Присед HB#backoff":[5,7],"Жим ногами":[10,12],"Разгибание ног":[8,12],"Сведение ног":[8,12],"Икры":[8,12],"Жим лёжа#test":[1,3],"Жим лёжа#backoff":[5,7],"Жим гантелей на наклонной":[10,12],"Разводка / бабочка":[8,12],"Жим гантелей сидя":[10,12],"Махи в стороны":[8,12],"Кроссовер":[8,12],"EZ / скамья Скотта":[8,12],"Молотковые сгибания с канатом":[8,12],"Тяга штанги в наклоне":[3,5],"Тяга Т-грифа":[10,12],"Верхний блок":[12,15],"Нижний блок":[12,15],"Жим плеч в тренажёре":[10,12],"Задняя дельта":[8,12],"Французский жим EZ":[8,12],"Канат на трицепс":[8,12],"Гиперэкстензия с диском":[15,20],"Ягодичный мост#heavy":[3,5],"Ягодичный мост#backoff":[10,12],"Сгибание ног лёжа":[8,12],"Выпады назад":[20,24],"Зашагивания":[20,24],"Разведение ног":[8,12],"Армейский жим#test":[1,3],"Армейский жим#backoff":[5,7],"Разгибание гантели из-за головы":[8,12],"Сгибание гантелей с супинацией":[8,12],"Молотковые сгибания":[8,12],"Сгибание рук в блоке":[8,12],"Французский жим с гантелями":[8,12],"Подъём штанги на бицепс":[8,12],"Румынская тяга#test":[1,3],"Румынская тяга#backoff":[8,10]}};
  const baseName=n=>String(n||'').split(' — ')[0].split('#')[0].trim().replace(/^Румынская тяга со штангой$/,'Румынская тяга');
  const variant=n=>/back-off|backoff/i.test(n)?'backoff':/тест/i.test(n)?'test':/тяжёл/i.test(n)?'heavy':/лёгк/i.test(n)?'light':'normal';
  const state=()=>{try{return typeof st!=='undefined'?st:W.st}catch(_){return W.st}};
  const routines=()=>W.UNVRSL_ROUTINES||[];
  const same=(a,b)=>Number.isFinite(Number(a))&&Number.isFinite(Number(b))&&Math.abs(Number(a)-Number(b))<0.0001;
  let saveQueued=false;

  function queueSave(){
    if(saveQueued)return;
    saveQueued=true;
    queueMicrotask(()=>{
      saveQueued=false;
      try{if(typeof save==='function')save();else W.save?.()}catch(_){
      }
    });
  }

  function sourceRoutine(s){
    return routines().find(r=>Number(r?.w)===Number(s?.w)&&String(r?.c)===String(s?.c))||null;
  }

  function sourceEntry(s,group,local,e){
    const r=sourceRoutine(s),idx=group?.indices?.[local],src=r?.e?.[Number(idx)];
    if(src&&baseName(src.n)===baseName(e?.n))return src;
    return (r?.e||[]).find(x=>baseName(x?.n)===baseName(e?.n))||e||src||null;
  }

  function rangeFor(week,src){
    if(!src||src.m||SPECIAL.test(String(src.n||'')))return null;
    const map=R[Number(week)]||{},b=baseName(src.n),v=variant(src.n);
    const rdlTest=Number(week)===8&&b==='Румынская тяга'&&v==='test';
    const raw=rdlTest?(/2[–-]3ПМ/i.test(src.n)?[2,3]:[1,1]):map[`${b}#${v}`]||map[b];
    if(!raw)return null;
    let [rawLo,rawHi]=raw,lo=rawLo,hi=rawHi;
    if(src.sd){lo/=2;hi/=2}
    return {rawLo,rawHi,lo,hi,label:lo===hi?String(lo):`${lo}–${hi}`};
  }

  function isManual(set){
    return !!(set?.ok||set?.manualFields?.r||set?.actualReps!=null||set?.__repManualV272||set?.__repManualV283||set?.__repManualV287||set?.__repManualV288);
  }

  function isPlanValue(set,src,t){
    const cur=set?.r;
    if(cur===''||cur==null||Number(cur)===0)return true;
    const vals=[t.rawLo,t.lo,src?.r];
    if(src?.sd)vals.push(Number(src?.r)/2);
    // Clear the former 5–7 plan values in unfinished W5 drafts, leaving
    // manual and completed repetitions untouched.
    if(baseName(src?.n)==='Румынская тяга'&&t.rawLo===4&&t.rawHi===6)vals.push(5,7);
    return vals.some(v=>same(cur,v));
  }

  W.unvrslRepManualV288=function(ei,si){
    const set=state()?.current?.ex?.[Number(ei)]?.set?.[Number(si)];
    if(!set)return;
    set.manualFields={...(set.manualFields||{}),r:true};
    set.__repManualV288=true;
  };

  function installCard(){
    let cur=null;
    try{cur=typeof exerciseGroupCard==='function'?exerciseGroupCard:W.exerciseGroupCard}catch(_){cur=W.exerciseGroupCard}
    if(typeof cur!=='function')return false;
    if(cur.__unvrslRepRangeGhostV288)return true;

    const wrapped=function(s,group){
      const html=cur.apply(this,arguments);
      // Only the original built-in routine may fall back to this static
      // table. Generated, assigned and custom workouts have their own targets.
      if(!html||!s||!group||s.programId||s.planId||s.programName||!sourceRoutine(s)||group.entries?.every(e=>e.mode==='cardio'))return html;

      let method='';
      try{method=typeof methodType==='function'?methodType(group.entries):''}catch(_){
      }
      if(method||(group.entries||[]).some(e=>SPECIAL.test(String(e?.n||''))))return html;

      const meta=[];
      (group.entries||[]).forEach((e,local)=>{
        const src=sourceEntry(s,group,local,e),t=rangeFor(s.w,src),ei=group.indices?.[local];
        (e.set||[]).forEach((set,si)=>meta.push({set,src,t,ei,si}));
      });
      if(!meta.some(x=>x.t))return html;

      const tpl=D.createElement('template');
      tpl.innerHTML=html;
      const domRows=[...tpl.content.querySelectorAll('.setrow:not(.cardiorow)')];
      let changed=false;

      domRows.forEach((row,i)=>{
        const m=meta[i];
        if(!m?.t)return;
        const inputs=row.querySelectorAll('input'),inp=inputs?.[1],set=m.set;
        // Never paint a second target over the canonical set prescription.
        // Leave the actual-reps value and manual-input handlers alone as well.
        if(!inp||!set||inp.classList.contains('rep-target-placeholder')||set.targetRepLabel||
          [set.targetRepMin,set.targetRepMax,set.rMin,set.rMax,set.plannedReps].some(v=>Number(v)>0))return;

        inp.setAttribute('placeholder',W.WorkoutDomain.legReps(m.src)?`${m.t.label} / ${m.t.label}`:m.t.label);
        inp.setAttribute('aria-label',`Повторы, цель ${m.t.label}`);
        inp.setAttribute('data-unvrsl-rep-range-ghost','288');
        inp.setAttribute('oninput',`unvrslRepManualV288(${Number(m.ei)},${Number(m.si)})`);

        if(!isManual(m.set)&&isPlanValue(m.set,m.src,m.t)){
          if(m.set.r!==''){m.set.r='';changed=true}
          inp.setAttribute('value','');
        }
      });

      if(changed){
        s.repRangeRevision=REV;
        queueSave();
      }
      return tpl.innerHTML;
    };

    wrapped.__unvrslRepRangeGhostV288=true;
    wrapped.__unvrslRepRangeGhostBase=cur;
    W.exerciseGroupCard=wrapped;
    try{exerciseGroupCard=wrapped}catch(_){
    }

    try{
      if(D.getElementById('start')?.classList.contains('active')&&typeof startPage==='function')startPage();
    }catch(_){
    }
    return true;
  }

  if(!D.getElementById('unvrsl-rep-range-ghost-v288-style')){
    const style=D.createElement('style');
    style.id='unvrsl-rep-range-ghost-v288-style';
    style.textContent='#start input[data-unvrsl-rep-range-ghost="288"]::placeholder{color:#8e8e93!important;opacity:.72!important}';
    D.head.appendChild(style);
  }

  function install(){installCard()}
  install();
  [20,50,100,180,300,500,800,1200,1800,2600,4000,6000].forEach(ms=>setTimeout(install,ms));
  W.addEventListener('load',install,{once:true});
})();
