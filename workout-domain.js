"use strict";
(function (root, factory) {
  const api = factory(typeof module === "object" && module.exports ? require("./exercise-load-policies") : root?.ExerciseLoadPolicies);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WorkoutDomain = api;
})(typeof window === "undefined" ? null : window, (LoadPolicies) => {
  const SCHEMA_VERSION = 4;
  const weekProfiles={
    1:{pct:[70,75],rpe:[7,8],tempo:'3-1-2',baseRest:[120,180],isoRest:[60,90],focus:'Техника, базовый объём'},
    2:{pct:[75,80],rpe:[7,8],tempo:'3-1-2',baseRest:[120,180],isoRest:[60,90],focus:'Рабочий объём'},
    3:{pct:[80,85],rpe:[8,9],tempo:'2-0-2',baseRest:[90,150],isoRest:[45,75],focus:'Интенсификация'},
    4:{pct:[60,65],rpe:[6,8],tempo:'2-0-2',baseRest:[60,90],isoRest:[30,60],focus:'Разгрузка'},
    5:{pct:[85,88],rpe:[8,9],tempo:'2-0-2',baseRest:[120,180],isoRest:[60,90],focus:'Тяжёлый стимул'},
    6:{pct:[65,70],rpe:[6,8],tempo:'3-1-2',baseRest:[60,90],isoRest:[30,60],focus:'Восстановление'},
    7:{pct:[88,90],rpe:[8.5,9.5],tempo:'2-0-1 / 2-0-X',baseRest:[180,240],isoRest:[90,120],focus:'Силовая неделя'},
    8:{pct:[90,100],rpe:[9,10],tempo:'2-0-X',baseRest:[240,360],isoRest:[90,120],focus:'Контроль результатов',test:true}
  };
  // Weekly prescriptions live here. UI adapters must not maintain their own tables.
  // Working sets are the weekly total for each exercise; repeated days split it.
  // Base and isolation have independent percentages, repetitions and set volumes.
  const loadBands = [
    [60,65,4,10,12,6,8,80,85,3,6,8,8,9],
    [65,70,4,10,12,6,8,75,80,3,8,10,8,9],
    [70,75,4,10,12,7,8,70,75,3,10,12,8,9],
    [75,80,4,8,10,7,8,65,70,3,12,15,8,9],
    [80,85,3,6,8,8,9,60,65,4,15,20,7,8],
    [85,88,3,4,6,8,9,60,65,4,15,20,7,8],
    [88,90,3,3,5,8.5,9.5,60,65,4,15,20,7,8],
    [90,95,2,2,3,9,9.5,60,65,5,15,20,6,7],
    [95,100,2,1,2,9.5,10,60,65,5,15,20,5,6],
    [100,105,1,1,1,10,10,0,0,0,0,0,0,0],
    [105,110,1,1,1,10,10,0,0,0,0,0,0,0]
  ];
  function bandPrescription(pct, isolation=false) {
    const midpoint=(pct[0]+pct[1])/2;
    const row=loadBands.find(x=>midpoint<=(x[0]+x[1])/2)||loadBands.at(-1);
    const a=isolation?row.slice(7):row.slice(0,7);
    return {pct:a.slice(0,2),sets:a[2],reps:a.slice(3,5),rpe:a.slice(5,7),rir:[10-a[6],10-a[5]]};
  }
  const phaseNames=['volume','work','intensification','deload','heavy','recovery','strength','test'];
  for(const [i,p] of Object.entries(weekProfiles)) {
    // Phase names describe the schedule; only the percentage table prescribes load.
    p.phase=phaseNames[Number(i)-1];p.deload=false;
    p.base=bandPrescription(p.pct);p.isolation=bandPrescription(p.pct,true);
    if(p.test){p.base={pct:[90,100],sets:7,reps:[1,6],rpe:[6,10],rir:[0,4]};p.isolation={pct:[0,0],sets:0,reps:[0,0],rpe:[0,0],rir:[0,0]};}
  }
  const cloneProfile=p=>JSON.parse(JSON.stringify(p));
  function cycleProfiles(total,{testWeek=true,periodizationMode='auto',phaseSchedule,weekProfiles:manualProfiles}={}) {
    if(!Number.isInteger(total)||total<1||total>52)throw new Error('Укажи от 1 до 52 недель');
    const templates={3:[1,3,8],4:[1,2,4,8],6:[1,2,3,4,7,8],8:[1,2,3,4,5,6,7,8],10:[1,2,3,4,2,3,5,6,7,8],11:[1,2,3,4,1,2,3,5,6,7,8],12:[1,2,3,4,1,2,3,4,5,6,7,8]};
    const short={1:[8],2:[1,8],5:[1,2,4,7,8],7:[1,2,3,4,5,7,8]};
    const sequence=templates[total]||short[total]||Array.from({length:total-8},(_,i)=>[1,2,3,4][i%4]).concat(templates[8]);
    if(periodizationMode==='none')return Array.from({length:total},()=>null);
    if(!['auto','manual'].includes(periodizationMode))throw new Error('Выбери автоматическую или ручную периодизацию');
    if(periodizationMode==='manual'&&phaseSchedule&&(!Array.isArray(phaseSchedule)||phaseSchedule.length!==total))throw new Error('Задай фазу для каждой недели');
    if(periodizationMode==='manual'&&manualProfiles&&(!Array.isArray(manualProfiles)||manualProfiles.length!==total))throw new Error('Задай профиль для каждой недели');
    if(periodizationMode==='manual'&&!phaseSchedule&&!manualProfiles)throw new Error('Задай фазу для каждой недели');
    return sequence.map((n,i)=>{
      if(periodizationMode==='manual'&&manualProfiles?.[i]){
        const p=cloneProfile(manualProfiles[i]);
        const pair=(v,min,max)=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=min&&n<=max)&&v[0]<=v[1];
        if(!pair(p.pct,0,110)||!pair(p.rpe,1,10)||!['base','isolation'].every(k=>p[k]&&Number.isInteger(p[k].sets)&&p[k].sets>=0&&p[k].sets<=20&&pair(p[k].pct,0,110)&&pair(p[k].reps,0,100)&&pair(p[k].rpe,p[k].sets?1:0,10)))throw new Error('Некорректный профиль недели');
        for(const k of ['base','isolation'])p[k].rir=[10-p[k].rpe[1],10-p[k].rpe[0]];
        p.week=i+1;delete p.priority;return p;
      }
      if(periodizationMode==='manual'&&phaseSchedule){
        const chosen=Object.entries(weekProfiles).find(([,p])=>p.phase===phaseSchedule[i]);
        if(!chosen)throw new Error('Неизвестная фаза недели');
        n=Number(chosen[0]);
      }else if(!testWeek&&n===8)n=7;
      const p=cloneProfile(weekProfiles[n]);p.week=i+1;p.sourceWeek=n;
      return p;
    });
  }
  function dayRoles(days) {
    const roles={1:['Middle'],2:['Heavy','Light'],3:['Heavy','Middle','Light'],4:['Heavy','Middle','Light','Middle'],5:['Heavy','Middle','Light','Middle','Light']};
    if(!Number.isInteger(days)||days<1||days>7)throw new Error('Укажи от 1 до 7 тренировочных дней');
    return (roles[days]||['Heavy','Middle','Light','Middle','Light','Middle','Light'].slice(0,days)).slice();
  }
  function validatePrescription(p) {
    if(!p||!p.sets)return {valid:true,warnings:[],corridor:null};
    const warnings=[];
    if(!p.reps||p.reps[0]<1||p.reps[1]<p.reps[0]||!p.rpe||p.rpe[0]<1||p.rpe[1]>10||p.rpe[1]<p.rpe[0])return {valid:false,warnings:['Некорректные повторы или RPE'],corridor:null};
    if(p.rir&&(Math.abs(p.rir[0]-(10-p.rpe[1]))>.01||Math.abs(p.rir[1]-(10-p.rpe[0]))>.01))warnings.push('RIR должен равняться 10 − RPE');
    const effort=[100/(1+(p.reps[1]+10-p.rpe[0])/30),100/(1+(p.reps[0]+10-p.rpe[1])/30)];
    const intersection=[Math.max(p.pct[0],effort[0]),Math.min(p.pct[1],effort[1])];
    const conflict=intersection[0]>intersection[1]+.01;
    if(conflict)warnings.push('Проценты конфликтуют с повторами и RPE: расчёт по повторам и RIR');
    return {valid:!warnings.length,warnings,corridor:conflict?effort:intersection,effortCorridor:effort};
  }
  function exerciseKind(e,reg) {
    const kind=e.kind||e.type;
    if(/^(isolation|compound|base)$/i.test(kind||''))return /isol/i.test(kind)?'isolation':'base';
    // Legacy "reps" describes the result, not whether a movement is compound.
    if(/разгибан|сгибан|разведен|сведен|бицеп|трицеп|кроссов|икр|дельт|мах[и ]|французск|скотта|на носки/i.test(e.n||''))return 'isolation';
    return /isol/i.test(reg?.resolve(e)?.type||'')?'isolation':'base';
  }
  function applyWeekProfile(week,p) {
    Object.assign(week,{weeklyLoadProfile:cloneProfile(p),phase:p.phase,deload:p.deload,testWeek:!!p.test,intensityMin:p.pct[0],intensityMax:p.pct[1],rpeMin:p.rpe[0],rpeMax:p.rpe[1],rirMin:10-p.rpe[1],rirMax:10-p.rpe[0],baseRepMin:p.base.reps[0],baseRepMax:p.base.reps[1],isolationRepMin:p.isolation.reps[0],isolationRepMax:p.isolation.reps[1],focus:p.focus,useIntensity:true,loadProfileRevision:548});
    return week;
  }
  function generateCycle(options) {
    const {weeks,daysPerWeek=3,startDate,targetDate,testWeek=true,periodizationMode='auto',phaseSchedule,weekProfiles:manualProfiles,goal='',exercises=[],weekExercises}=options;
    if(weekExercises&&(!Array.isArray(weekExercises)||weekExercises.length!==weeks||weekExercises.some(x=>!Array.isArray(x))))throw new Error('Рецепты упражнений должны быть заданы для каждой недели');
    const roles=dayRoles(daysPerWeek),profiles=cycleProfiles(weeks,{testWeek,periodizationMode,phaseSchedule,weekProfiles:manualProfiles});
    if(periodizationMode==='none')roles.fill('Middle');
    const parse=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))throw new Error('Укажи дату в формате ГГГГ-ММ-ДД');const x=Date.parse(d+'T12:00:00Z');if(!Number.isFinite(x)||new Date(x).toISOString().slice(0,10)!==d)throw new Error('Некорректная дата');return x;};
    const flexible=options.flexibleSchedule===true||!startDate, weekdays=Array.isArray(options.trainingWeekdays)?[...new Set(options.trainingWeekdays)].sort((a,b)=>a-b):[];
    if(weekdays.some(d=>!Number.isInteger(d)||d<0||d>6)||weekdays.length&&weekdays.length!==daysPerWeek)throw Error('Выбери '+daysPerWeek+' тренировочных дней или оставь все дни свободными');
    const start=startDate?parse(startDate):null,end=targetDate?parse(targetDate):(!flexible&&start!==null?start+(weeks*7-1)*86400000:null);
    if(start!==null&&end!==null&&end<start)throw Error('Дата окончания не может быть раньше начала');
    if(!flexible&&(end<start+((weeks-1)*7+daysPerWeek-1)*86400000||end>start+(weeks*7-1)*86400000))throw Error('Целевая дата должна попадать в последнюю неделю цикла');
    const dayMs=86400000, dateText=x=>new Date(x).toISOString().slice(0,10);
    // Weekday choices are ordered from the chosen start date, without assigning dates when none were requested.
    const offsets=weekdays.map(d=>start===null?d:(d-(new Date(start).getUTCDay()+6)%7+7)%7).sort((a,b)=>a-b);
    const chosenWeekday=(di)=>start===null?weekdays[di]:(new Date(start+offsets[di]*dayMs).getUTCDay()+6)%7;
    if(flexible&&start!==null&&end!==null&&offsets.length&&start+((weeks-1)*7+offsets.at(-1))*dayMs>end)throw Error('Дата окончания раньше последней выбранной тренировки');
    const makeDay=(role,di,i)=>{
      const day={id:`cycle-${i}-${di}`,name:`День ${di+1}`,role,ex:[]};
      if(flexible){if(offsets.length){day.weekday=chosenWeekday(di);if(start!==null)day.date=dateText(start+(i*7+offsets[di])*dayMs);}}
      else day.date=dateText(start+i*7*dayMs+(daysPerWeek===1?(i===weeks-1?(end-start-i*7*dayMs)/dayMs:0):Math.floor(di*(i===weeks-1?(end-start-i*7*dayMs)/dayMs:6)/(daysPerWeek-1)))*dayMs);
      return day;
    };
    const result={cycleSources:cloneProfile(exercises),cycleOptions:{weeks,daysPerWeek,startDate:start===null?null:dateText(start),targetDate:end===null?null:dateText(end),...(flexible?{flexibleSchedule:true,trainingWeekdays:weekdays}:{}),testWeek:profiles.some(p=>p?.test),periodizationMode,goal,...(periodizationMode==='manual'?{weekProfiles:cloneProfile(profiles),phaseSchedule:profiles.map(p=>p.phase)}:{})},weeks:profiles.map((p,i)=>{const week={n:i+1,days:roles.map((role,di)=>makeDay(role,di,i))};return p?applyWeekProfile(week,p):{...week,useIntensity:false,loadProfileManual:true,repGuidanceManual:true,testWeek:false,deload:false};})};
    if(weekExercises)result.cycleWeekSources=cloneProfile(weekExercises);
    for(const [i,week] of result.weeks.entries()){
      const sources=weekExercises?.[i]||exercises;
      if(periodizationMode==='none'){sources.forEach((source,index)=>{const indices=(source.dayIndices||[index%daysPerWeek]).filter((x,j,a)=>Number.isInteger(x)&&x>=0&&x<daysPerWeek&&a.indexOf(x)===j);for(const di of indices.length?indices:[index%daysPerWeek])week.days[di].ex.push({...cloneProfile(source),cycleManaged:false});});}
      else week.days=allocateWeek(week.weeklyLoadProfile,week.days,sources);
    }
    return result;
  }
  function allocateWeek(p,days,exercises) {
    const week={days:days.map(d=>({...d,ex:[]}))},daysPerWeek=days.length;
      exercises.forEach((source,index)=>{
        let selected=(source.dayIndices||[index%daysPerWeek]).filter((x,i,a)=>Number.isInteger(x)&&x>=0&&x<daysPerWeek&&a.indexOf(x)===i);
        if(!selected.length)selected=[index%daysPerWeek];
        if(source.kind==='cardio'||source.workMode==='timer'||source.loadType==='time'){
          selected.forEach(di=>week.days[di].ex.push({...cloneProfile(source),cycleManaged:false}));return;
        }
        // A superset is a user-authored sequence, not a single exercise prescription.
        // Leave its members, rounds and both rest intervals intact on rebuilding a cycle.
        if(source.method==='SUPERSET'){selected.forEach(di=>week.days[di].ex.push({...cloneProfile(source),cycleManaged:false}));return;}
        const kind=exerciseKind(source),spec=p[kind];if(!spec.sets)return;
        if(p.test)selected=[selected.at(-1)];
        else if(method(source)!=='STANDARD')selected=[selected[0]];
        // Explicit weeklySetsOverride remains a WEEKLY total for backwards compatibility.
        // The canonical table and explicit overrides both set a WEEKLY budget.
        const explicitWeeklyBudget=number(source.weeklySetsOverride);
        const budget=p.test?4+Math.max(1,Math.min(5,number(source.testAttempts)??3)):Math.max(0,Math.round(explicitWeeklyBudget??spec.sets));
        selected.forEach((di,j)=>{
          const count=Math.floor(budget/selected.length)+(j<budget%selected.length?1:0);
          if(!count)return;
          const e=cloneProfile(source);e.kind=kind;e.cycleOriginalMethod=source.cycleOriginalMethod||source.method||'STANDARD';e.cycleOriginalSets=cloneProfile(source.cycleOriginalSets||source.sets||[]);e.method=e.cycleOriginalMethod;e.weeklySets=budget;e.cycleManaged=true;
          e.reps=source.reps?.mode==='manual'?cloneProfile(source.reps):{mode:'auto',min:null,max:null};e.parameterOverrides={...e.parameterOverrides,reps:source.parameterOverrides?.reps?.mode==='manual'?cloneProfile(source.parameterOverrides.reps):{mode:'auto'},effort:source.parameterOverrides?.effort?.mode==='manual'?cloneProfile(source.parameterOverrides.effort):{mode:'auto'}};
          e.targetIntensityMin=spec.pct[0];e.targetIntensityMax=spec.pct[1];
          e.rpe=(spec.rpe[0]+spec.rpe[1])/2;
          delete e.repLabel;delete e.rpeLabel;delete e.displayPrescription;
          e.sets=Array.from({length:count},(_,k)=>({...source.sets?.[k],w:number(source.sets?.[k]?.w??source.sets?.[0]?.w)??0,r:spec.reps[0],targetRepMin:spec.reps[0],targetRepMax:spec.reps[1],targetRpeMin:spec.rpe[0],targetRpeMax:spec.rpe[1],allowFailure:false}));
           if(!p.test&&e.method!=='STANDARD'){e.sets=cloneProfile(e.cycleOriginalSets);e.cycleManaged=false;e.reps={mode:'method',min:null,max:null};}
          if(p.test){
            e.method='STANDARD';
            const testCount=count-4;
            e.sets.forEach((s,k)=>Object.assign(s,k>=2+testCount
              ?{role:'backoff',setRole:'backoff',backoffPercent:80,testGenerated:true,
                w:0,programW:0,plannedW:0,weightMode:'auto',r:'',plannedReps:6,
                targetRepMin:5,targetRepMax:6,targetRpeMin:7,targetRpeMax:8,allowFailure:false}
              :k>=2
                ?{role:'test_attempt',setRole:'test_attempt',attemptNumber:k-1,testGenerated:true,
                  targetRepMin:1,targetRepMax:1,r:'',plannedReps:1,targetRpeMin:k===2?9:9.5,
                  targetRpeMax:k===2?9.5:10,allowFailure:true}
                :{role:'test_preparation',setRole:'test_preparation',preparationNumber:k+1,
                  testGenerated:true,warmup:true,targetRepMin:k===0?2:1,targetRepMax:k===0?3:2,
                  r:'',plannedReps:k===0?2:1,targetRpeMin:k===0?6:7,targetRpeMax:k===0?7:8,allowFailure:false}));
          }
          week.days[di].ex.push(e);
        });
      });
    return week.days;
  }
  // Repairs auto-generated PROGRAM TEMPLATES only; never completed or active sessions.
  // Explicit weekly budgets, manually edited weeks, manual set counts and methods stay intact.
  function upgradeSessionVolume(program) {
    if(!program?.cycleOptions||!Array.isArray(program.weeks)||['manual','none'].includes(program.cycleOptions.periodizationMode))return false;
    let changed=false;
    for(const week of program.weeks){
      const p=week?.weeklyLoadProfile;
      if(!p||p.test||week.testWeek||week.loadProfileManual||week.repGuidanceManual||week.sessionVolumeRevision>=548)continue;
      const oldBase=cloneProfile(p.base),oldIso=cloneProfile(p.isolation);
      const nextBase=bandPrescription(p.pct),nextIso=bandPrescription(p.pct,true);
      const groups=new Map();
      for(const day of week.days||[])for(const e of day.ex||[]){
        if(e.cycleManaged!==true||method(e)!=='STANDARD'||number(e.weeklySetsOverride)!=null||
           e.kind==='cardio'||e.workMode==='timer'||['time','distance'].includes(e.loadType))continue;
        const key=[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||''].join('|');
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(e);
      }
      for(const group of groups.values()){
        const kind=exerciseKind(group[0]),oldSpec=kind==='isolation'?oldIso:oldBase,spec=kind==='isolation'?nextIso:nextBase;
        const priorBudget=number(group[0].weeklySets)??oldSpec?.sets;
        if(!(priorBudget>0))continue;
        const oldCounts=group.map((e,i)=>Math.floor(priorBudget/group.length)+(i<priorBudget%group.length?1:0));
        if(group.some((e,i)=>!Array.isArray(e.sets)||!e.sets.length||e.sets.length!==oldCounts[i]))continue;
        for(const [index,e] of group.entries()){
          const count=Math.floor(spec.sets/group.length)+(index<spec.sets%group.length?1:0);
          if(!count){
            // No work sets remain for this occurrence in the weekly budget.
            for(const day of week.days||[]){
              const at=day.ex?.indexOf(e)??-1;
              if(at>=0)day.ex.splice(at,1);
            }
            changed=true;continue;
          }
          const old=e.sets,manualReps=e.reps?.mode==='manual'||e.parameterOverrides?.reps?.mode==='manual';
          const manualEffort=e.parameterOverrides?.effort?.mode==='manual'||e.effortSourceMode==='manual';
          e.sets=Array.from({length:count},(_,i)=>{
            const set=cloneProfile(old[i]||old.at(-1));
            if(!manualReps){set.r=spec.reps[0];set.targetRepMin=spec.reps[0];set.targetRepMax=spec.reps[1];}
            if(!manualEffort){set.targetRpeMin=spec.rpe[0];set.targetRpeMax=spec.rpe[1];}
            return set;
          });
          e.weeklySets=spec.sets;
          e.targetIntensityMin=spec.pct[0];e.targetIntensityMax=spec.pct[1];
          changed=true;
        }
      }
      // Auto weeks inherit the canonical table. Do not rewrite manual profiles.
      if(JSON.stringify(p.base)!==JSON.stringify(nextBase)||JSON.stringify(p.isolation)!==JSON.stringify(nextIso)){
        p.base=nextBase;p.isolation=nextIso;
        week.baseRepMin=nextBase.reps[0];week.baseRepMax=nextBase.reps[1];
        week.isolationRepMin=nextIso.reps[0];week.isolationRepMax=nextIso.reps[1];
        changed=true;
      }
      week.sessionVolumeRevision=548;
      changed=true;
    }
    if(changed)program.updated=program.updatedAt=Date.now();
    return changed;
  }
  // Upgrade saved automatic low-percentage weeks without touching workout snapshots.
  // Manual week profiles and explicit per-exercise rep/effort overrides remain authored.
  function upgradePercentageWeeks(program) {
    if(!program?.weeks||['manual','none'].includes(program.cycleOptions?.periodizationMode))return false;
    let changed=false;
    for(const [wi,w] of program.weeks.entries()) {
      const old=w.weeklyLoadProfile;
      if(!old||old.test||w.testWeek||w.loadProfileManual||w.repGuidanceManual||
        !['deload','recovery'].includes(old.phase)||w.percentageTableRevision>=543)continue;
      const p=cloneProfile(old);p.deload=false;
      p.base=bandPrescription(p.pct);p.isolation=bandPrescription(p.pct,true);p.rpe=p.base.rpe.slice();
      applyWeekProfile(w,p);w.percentageTableRevision=543;
      const update=(e,spec)=>{
        e.targetIntensityMin=spec.pct[0];e.targetIntensityMax=spec.pct[1];
        const autoEffort=e.parameterOverrides?.effort?.mode!=='manual'&&e.effortSourceMode!=='manual';
        const autoReps=e.parameterOverrides?.reps?.mode!=='manual'&&e.reps?.mode!=='manual';
        if(autoEffort){e.rpe=(spec.rpe[0]+spec.rpe[1])/2;delete e.rpeLabel;}
        for(const set of e.sets||[]) {
          if(autoEffort){set.targetRpeMin=spec.rpe[0];set.targetRpeMax=spec.rpe[1];set.targetRirMin=spec.rir[0];set.targetRirMax=spec.rir[1];}
          if(autoReps&&method(e)==='STANDARD'){set.r=spec.reps[0];set.targetRepMin=spec.reps[0];set.targetRepMax=spec.reps[1];delete set.targetRepLabel;}
        }
        delete e.displayPrescription;delete e.repLabel;
      };
      const groups=new Map();
      for(const day of w.days||[])for(const e of day.ex||[]) {
        if(e.kind==='cardio'||e.workMode==='timer'||['time','distance'].includes(e.loadType))continue;
        const spec=p[exerciseKind(e)];
        // Restore a method recipe suppressed by the old phase exception.
        if(e.cycleOriginalMethod&&e.cycleOriginalMethod!=='STANDARD'&&method(e)==='STANDARD'&&e.cycleOriginalSets?.length&&program.specialSetsMode!=='none'){
          const weights=(e.sets||[]).map(s=>s.w);
          e.method=e.cycleOriginalMethod;e.sets=cloneProfile(e.cycleOriginalSets);
          e.sets.forEach((s,i)=>{s.w=weights[e.method==='SLDR'?Math.floor(i/3):0]??weights[0]??s.w;});
          e.reps={mode:'method',min:null,max:null};e.cycleManaged=false;
        }
        const key=[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',method(e)].join('|');
        if(method(e)==='STANDARD'&&e.cycleManaged!==false){if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
        update(e,spec);
      }
      for(const group of groups.values()) {
        const spec=p[exerciseKind(group[0])],budget=number(group[0].weeklySetsOverride)??spec.sets;
        group.forEach((e,i)=>{
          const count=Math.floor(budget/group.length)+(i<budget%group.length?1:0),prior=e.sets||[];
          e.sets=Array.from({length:count},(_,j)=>cloneProfile(prior[j]||prior.at(-1)||{w:0,r:spec.reps[0]}));
          e.weeklySets=budget;update(e,spec);
        });
      }
      for(const e of program.cycleWeekSources?.[wi]||[])if(e.kind!=='cardio'&&e.workMode!=='timer')update(e,p[exerciseKind(e)]);
      changed=true;
    }
    if(changed){program.updated=program.updatedAt=Date.now();}
    return changed;
  }
  // Deload/recovery weeks retain their recorded sets for history and tonnage,
  // but cannot affect baseline strength, progression, fatigue or calibration.
  // A light workout is not automatically a deload without a programme label.
  function isRecoveryForAutoweight(session={}) {
    if(session.deload===true||session.isDeload===true||
       session.weeklyLoadProfile?.deload===true||session.loadProfile?.deload===true)return true;
    const phase=String(session.weeklyLoadProfile?.phase||session.loadProfile?.phase||
      session.phase||session.programWeekPhase||'').trim().toLowerCase();
    if(phase==='deload'||phase==='recovery')return true;
    const builtIn=!session.programId&&!session.planId&&!session.programName&&!!session.c;
    return builtIn&&[4,6].includes(number(session.w??session.programWeekNumber));
  }
  // Light work stays in the journal and can bootstrap an estimate, but must
  // never replace an established strength or normal working-load baseline.
  function isLightEvidence(session={},e={},s={}) {
    if(isRecoveryForAutoweight(session))return true;
    const role=String(session.dayRole??session.role??'').trim().toLowerCase();
    const phase=String(session.weeklyLoadProfile?.phase??session.loadProfile?.phase??session.phase??session.programWeekPhase??'').trim().toLowerCase();
    const band=intensityBand(session,e,s);
    return role==='light'||phase==='light'||
      !!(band&&band.hi<=.70)||
      !!(session.trainingReadinessDone&&session.readinessAdjusted&&number(session.readiness?.factor)<1&&number(session.readiness?.factor)>0)||
      !!(number(session.wellbeing?.factor)>0&&number(session.wellbeing?.factor)<1);
  }
  function fatigueSignals(rows) {
    const recent=rows.filter(x=>!isRecoveryForAutoweight(x.session||x.workout||{})).slice(-2),signals=new Set();
    const affectedDays=new Set();
    const repeatedSkips=recent.length===2&&recent.every(x=>x.skippedSets>0);
    for(const [index,x] of recent.entries()){
      const findings=[];
      if(x.actualRpe>x.targetRpe+.5)findings.push('effort');
      if(x.actualReps!=null&&x.actualReps<x.minReps)findings.push('reps');
      if(x.e1rm>0&&x.previousE1rm>0&&x.e1rm<x.previousE1rm*.95)findings.push('strength');
      if(x.techniqueFailed)findings.push('technique');
      if(x.fatigueHigh)findings.push('fatigue');
      if(x.wellbeing==='poor')findings.push('wellbeing');
      if(repeatedSkips)findings.push('skipped');
      if(findings.length)affectedDays.add(x.date||index);
      findings.forEach(key=>signals.add(key));
    }
    const weights={effort:20,reps:20,strength:25,technique:15,fatigue:10,wellbeing:5,skipped:5};
    const score=[...signals].reduce((sum,key)=>sum+(weights[key]||0),0);
    return {suggestDeload:affectedDays.size>=2&&signals.size>=2,signals:[...signals],
      affectedDays:affectedDays.size,score:recent.length?score:null,
      evidenceCount:recent.length,level:!recent.length?'unknown':score>=70?'high':score>=40?'elevated':score>=20?'watch':'normal'};
  }
  Object.values(weekProfiles).forEach(p=>{Object.values(p).filter(Array.isArray).forEach(Object.freeze);Object.freeze(p)});Object.freeze(weekProfiles);
  const types = new Set([
    "external_total",
    "per_dumbbell",
    "per_side",
    "bodyweight_only",
    "bodyweight_added",
    "bodyweight_assisted",
    "machine_stack",
    "time",
    "distance",
    "repetitions_only",
  ]);
  const number = (v) => {
    if (v == null || String(v).trim() === "") return null;
    const n = Number(String(v).replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const norm = (v) =>
    String(v || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(
        /\s+[–—]\s+(?:UNVRSL|SLDR|DS|FST|тест|back-off|тяж|легк|субмакс|W\d).*$/i,
        "",
      )
      .replace(/[–—_-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  function registry(rows = []) {
    const ids = new Map(),
      aliases = new Map();
    for (const row of rows) {
      ids.set(String(row.id), row);
      for (const id of [row.rawId, ...(row.legacyIds || [])].filter(Boolean)) {
        const key = String(id);
        if (!ids.has(key)) ids.set(key, row);
      }
      for (const name of [row.n, row.sourceName, ...(row.aliases || [])].filter(
        Boolean,
      )) {
        const key = norm(name);
        if (!aliases.has(key)) aliases.set(key, row);
      }
    }
    return {
      rows,
      resolve(e) {
        if (typeof e === "string")
          return ids.get(e) || aliases.get(norm(e)) || null;
        for (const id of [e?.exerciseId, e?.id].filter(Boolean)) {
          if (ids.has(String(id))) return ids.get(String(id));
        }
        const byName = aliases.get(norm(e?.n || e?.name));
        if (byName) return byName;
        for (const id of [e?.sourceId, e?.rawId].filter(Boolean)) {
          if (ids.has(String(id))) return ids.get(String(id));
        }
        return null;
      },
      identity(e) {
        return (
          this.resolve(e)?.id ||
          String(
            e?.exerciseId ||
              e?.sourceId ||
              e?.id ||
              `legacy:${norm(e?.n || e?.name || e)}`,
          )
        );
      },
    };
  }
  function loadType(e, reg) {
    if (["timer", "time", "cardio"].includes(e?.mode) ||
        ["timer", "time", "cardio"].includes(e?.kind)) return "time";
    if (e?.mode === "distance" || e?.kind === "distance") return "distance";
    const unit=e?.equipmentProfile?.loadUnit;
    const profileType={TOTAL:"external_total",PER_HAND:"per_dumbbell",PER_SIDE:"per_side",ADDED_LOAD:"bodyweight_added",ASSISTANCE:"bodyweight_assisted",NONE:"bodyweight_only"}[unit];
    if(profileType)return profileType;
    if (types.has(e?.loadType)) return e.loadType;
    const row = reg?.resolve(e);
    if (types.has(row?.loadType)) return row.loadType;
    const n = norm(e?.n),
      eq = e?.eq || e?.equipment;
    if (/гравитрон/.test(n) || eq === "assisted") return "bodyweight_assisted";
    if (/подтяг|отжиман|брусь/.test(n)) return "bodyweight_added";
    if (eq === "body weight") return "bodyweight_only";
    if (eq === "dumbbell" || /гантел|dumbbell/.test(n)) return "per_dumbbell";
    if (eq === "cable" || /кроссовер|crossover/.test(n)) return "machine_stack";
    return "external_total";
  }
  function profile(e, reg, overrides = {}) {
    const row = reg?.resolve(e),
      type = loadType(e, reg),
      eq = e?.eq || row?.eq;
    const noWeight=["bodyweight_only","time","distance","repetitions_only"].includes(type);
    const inferredStep=noWeight?0:type==="per_dumbbell"?2:type==="bodyweight_added"?2.5:
      type==="bodyweight_assisted"?5:eq==="kettlebell"?4:
      ["cable","leverage machine","sled machine"].includes(eq)?5:2.5;
    const defaults = {
      step: inferredStep,
      min: 0,
      maxChangeSteps: 1,
      rounding: "nearest",
      units: type,
    };
    const equipment=e?.equipmentProfile||{},available=(equipment.availableLoads||[]).map(number).filter(x=>x!=null&&x>=0).sort((a,b)=>a-b);
    return {
      ...defaults,
      ...row?.weightProfile,
      ...e?.weightProfile,
      ...overrides[reg?.identity(e)],
      ...(number(equipment.weightStep)>0?{step:number(equipment.weightStep),available:[]}:{}),
      ...(available.length?{available}:{}),
      ...(equipment.loadUnit==="TOTAL"&&number(equipment.implementWeight)>0?{min:number(equipment.implementWeight)}:{}),
      ...(noWeight?{step:0,available:[],min:0}:{}),
      loadType: type,
      correctionPolicy: LoadPolicies?.resolve(e,row,overrides[reg?.identity(e)]||{})??null,
    };
  }
  function roundWeight(value, p, direction) {
    const n = number(value);
    if (n == null) return null;
    const min = number(p.min) ?? 0;
    const available = (p.available || [])
      .map(number)
      .filter((x) => x != null && x >= min)
      .sort((a, b) => a - b);
    if (available.length) {
      const mode = direction || p.rounding;
      return mode === "down"
        ? ([...available].reverse().find((x) => x <= n) ?? available[0])
        : mode === "up"
          ? (available.find((x) => x >= n) ?? available.at(-1))
          : available.reduce((a, b) =>
              Math.abs(b - n) < Math.abs(a - n) ? b : a,
            );
    }
    const step = number(p.step);
    if (!(step > 0)) return Math.max(min, n);
    const fn =
      (direction || p.rounding) === "up"
        ? Math.ceil
        : (direction || p.rounding) === "down"
          ? Math.floor
          : Math.round;
    return Math.max(
      min,
      Number((min + fn((n - min) / step) * step).toFixed(6)),
    );
  }
  function recommendationWeight(result) {
    return result.nextSetSuggestion?.policyVersion===541 ? number(result.nextSetSuggestion.weight) : result.peakRebase ? number(result.weight) : result.weeklyCalculated ? number(result.calculatedWeight) : number(result.nextSetSuggestion?.weight??result.weight);
  }
  // Repair only pending generated loads. Recorded history and manual inputs are
  // authoritative, including deliberately entered fractional weights.
  function normalizePendingWeights(session, reg, overrides = {}) {
    if (!session || session.ended || session.pendingCompletion) return false;
    let changed = false;
    for (const e of session.ex || []) for (const s of e.set || []) {
      if (s.ok || s.skipped || s.manualOverride || s.weightSource === 'manual') continue;
      // A validated/accepted HOLD can preserve an off-grid actual weight.
      // Do not round it again; still repair legacy floating-point drafts.
      const currentWeight=number(s.w);
      const accepted=s.weightSource==='recommendation'&&s.recommendationDecision?.status==='applied'
        ?number(s.recommendationDecision.weight):s.weightSource==='auto'?number(s.autoInitialWeight):null;
      if(accepted!=null&&currentWeight===accepted&&Math.abs(accepted-Number(accepted.toFixed(6)))<1e-9){
        for(const field of ['selectedW','plannedW'])if(s[field]!==accepted){s[field]=accepted;changed=true;}
        continue;
      }
      const recorded = recordedEquipment(e,s);
      const p = profile(recorded, reg, overrides);
      if (!(p.step > 0) && !p.available?.length) continue;
      const generated = ['auto','recommendation'].includes(s.weightSource);
      const repair = (obj, keys) => {
        if (!obj) return;
        for (const key of keys) {
          const n = number(obj[key]);
          if (n == null || (!generated && Math.abs(n - Number(n.toFixed(6))) < 1e-9)) continue;
          const rounded = roundWeight(n, p);
          if (Math.abs(n - rounded) > 1e-9) { obj[key] = rounded; changed = true; }
        }
      };
      repair(s, ['w','selectedW','plannedW','baselineW','launchW']);
      // The proposal belongs to the calculator, not the legacy draft repair.
      if(s.recommendation&&applicationWeight(s.recommendation)!=null){
        const proposed=applicationWeight(s.recommendation);
        if(s.recommendedW!==proposed){s.recommendedW=proposed;changed=true;}
      }else repair(s,['recommendedW']);
      repair(s.recommendationDecision, ['weight']);
      // Restore is also used by “dismiss recommendation”; do not restore an
      // old floating-point calculation on the next render.
      if (!s.recommendationRestore?.manualOverride && s.recommendationRestore?.weightSource !== 'manual')
        repair(s.recommendationRestore, ['w','plannedW']);
    }
    return changed;
  }
  function moveWeight(value, delta, p) {
    if (p.available?.length) {
      const current = roundWeight(value, p),
        a = [...p.available].sort((a, b) => a - b);
      return a[
        Math.max(
          0,
          Math.min(a.length - 1, a.indexOf(current) + Math.sign(delta)),
        )
      ];
    }
    return roundWeight(
      (number(value) ?? p.min ?? 0) + Math.sign(delta) * p.step,
      p,
    );
  }
  function method(e, s = {}) {
    const v = String(
      s.method || e.method || e.trainingEstimate200?.method || e.n || "",
    ).toUpperCase();
    if (/AMRAP|EMOM|AFAP|HIIT/.test(v)) return v.match(/AMRAP|EMOM|AFAP|HIIT/)[0];
    return /UNVRSL/.test(v)
      ? "UNVRSL"
      : /SLDR/.test(v)
        ? "SLDR"
        : /FST-?7/.test(v)
          ? "FST-7"
          : /\bDS\b|DROP/.test(v)
            ? "DS"
            : "STANDARD";
  }
  const warmup = (s) =>
    s.warmup === true ||
    s.isWarmup === true ||
    /warmup|warm-up|размин/i.test(String(s.type || s.kind || s.setRole || s.role || ""));
  function validSet(e, s, reg) {
    const type = loadType(e, reg);
    if (type === "time")
      return (
        (number(
          s.seconds ??
            s.workSeconds ??
            (number(s.min) == null ? null : number(s.min) * 60),
        ) ?? 0) > 0
      );
    if (type === "distance") return (number(s.distance ?? s.km) ?? 0) > 0;
    const r = number(s.actualReps ?? s.r ?? s.reps);
    if (!(r > 0) || !Number.isInteger(r)) return false;
    if (["bodyweight_only", "repetitions_only"].includes(type)) return true;
    const raw = s.w ?? s.weight;
    const w = number(raw);
    if (type === "bodyweight_added")
      return w == null ? raw == null || String(raw).trim() === "" : w >= 0;
    return w != null && w >= 0;
  }
  const complete = (e, s, reg) =>
    (s?.ok === true || s?.ok === 1 || s?.ok === 'true') &&
    !s.skipped && !warmup(s) && validSet(e, s, reg);
  function bodyWeightAt(session, weights = []) {
    const direct = number(session.bodyWeight);
    if (direct > 0) return direct;
    const date = String(session.date || "").slice(0, 10);
    const rows = weights
      .filter(
        (x) =>
          String(x.d || x.date || "").slice(0, 10) <= date &&
          number(x.w ?? x.weight) > 0,
      )
      .sort((a, b) =>
        String(a.d || a.date).localeCompare(String(b.d || b.date)),
      );
    return rows.length ? number(rows.at(-1).w ?? rows.at(-1).weight) : null;
  }
  function effectiveLoad(e, s, session, reg, weights = []) {
    const type = loadType(e, reg),
      w = number(s.w ?? s.weight) ?? 0;
    if (
      type === "bodyweight_only" ||
      type === "bodyweight_added" ||
      type === "bodyweight_assisted"
    ) {
      const bw = bodyWeightAt(session, weights);
      if (bw == null) return null;
      return Math.max(
        0,
        bw +
          (type === "bodyweight_assisted"
            ? -w
            : type === "bodyweight_added"
              ? w
              : 0),
      );
    }
    if (["time", "distance", "repetitions_only"].includes(type)) return null;
    if (type === "per_side") {
      const sides = number(e.loadedSides??e.equipmentProfile?.loadedSides),
        base = number(e.implementWeight??e.equipmentProfile?.implementWeight);
      return sides > 0 && base != null ? w * sides + base : null;
    }
    if (type === "per_dumbbell") {
      const count = number(e.implementCount ?? reg?.resolve(e)?.implementCount);
      return count > 0 ? w * count : null;
    }
    return w;
  }
  // Tonnage is external load. Body mass and assistance belong to strength
  // estimates, and must not change an otherwise identical workout's tonnage.
  function tonnageLoad(e, s, reg) {
    const snapshot = s?.equipmentSnapshot;
    const recorded = recordedEquipment(e,s);
    const type = loadType(recorded, reg), row = reg?.resolve(e);
    const w = number(s?.w ?? s?.weight) ?? 0;
    if (type === "bodyweight_added") return w;
    if (type === "bodyweight_only") return 0;
    if (["bodyweight_assisted", "time", "distance", "repetitions_only"].includes(type)) return null;
    if (type === "per_side") return effectiveLoad({ ...recorded,
      loadedSides: s?.loadedSides ?? snapshot?.loadedSides ?? recorded?.loadedSides,
      implementWeight: s?.implementWeight ?? snapshot?.implementWeight ?? recorded?.implementWeight }, s, {}, reg);
    if (type === "per_dumbbell") {
      const n = norm(row?.n || e?.n);
      const explicit = number(s?.implementCount ?? snapshot?.implementCount ?? recorded?.implementCount ?? row?.implementCount);
      const count = explicit ?? (/одной|одна |одноруч|one arm|single arm|гантелью/.test(n) ? 1 : /гантел|dumbbell/.test(n) ? 2 : null);
      return count > 0 ? w * count : null;
    }
    if (type === "machine_stack") {
      const n = norm(row?.n || e?.n);
      const explicit = number(s?.stackCount ?? s?.implementCount ?? snapshot?.stackCount ?? snapshot?.implementCount ?? recorded?.stackCount ?? recorded?.implementCount ?? row?.stackCount);
      const count = explicit ?? (/кроссовер|crossover|cable.*fly/.test(n) && !/одной|одна |одноруч|one arm|single arm/.test(n) ? 2 : 1);
      return count > 0 ? w * count : null;
    }
    return w;
  }
  function tonnage(session, reg) {
    if (!Array.isArray(session?.ex)) {
      return Math.round(number(session?.advancedMetrics?.tonnage ?? session?.tonnage) ?? 0);
    }
    let volume = 0;
    for (const e of session.ex) for (const s of e.set || []) {
      const snapshot = s?.equipmentSnapshot;
      if (!complete(recordedEquipment(e,s), s, reg)) continue;
      const load = tonnageLoad(e, s, reg);
      if (load != null) volume += load * number(s.actualReps ?? s.r ?? s.reps);
    }
    return Math.round(volume);
  }
  function pairedLoad(e, reg, s = {}) {
    const recorded = recordedEquipment(e,s);
    const type = loadType(recorded, reg);
    const cable = /кроссовер|crossover|cable/.test(norm(e?.n || reg?.resolve(e)?.n)) ||
      (e?.eq || reg?.resolve(e)?.eq) === "cable";
    if (!["per_dumbbell", "machine_stack"].includes(type) && !(type === "per_side" && cable)) return false;
    const zero = tonnageLoad(e, { ...s, w: 0 }, reg), one = tonnageLoad(e, { ...s, w: 1 }, reg);
    return zero != null && one != null && Math.abs(one - zero - 2) < .000001;
  }
  function weightText(e, value, reg, s = {}) {
    const w = number(value);
    if (w == null) return "";
    const text = String(w).replace(".", ",");
    return pairedLoad(e, reg, s) ? `${text} / ${text}` : text;
  }
  // Actual repetitions remain a total so existing journals and tonnage keep their units.
  function legReps(e = {}) {
    if (e.repSide === 'none') return false;
    return e.repSide === 'leg' || !!e.sd || /выпад|зашаг|болгар|(?:одн(?:ой|у|а)|кажд(?:ую|ой))\s+ног|single[- ]leg|lunge|step[- ]?up|split squat/i.test(e.n || '');
  }
  function planRepDivisor(e = {}) {
    if (!legReps(e)) return 1;
    if (e.repCounting === 'total' || e.totalReps || e.sd) return 2;
    return e.repCounting === 'per_leg' || /на (?:каждую )?ногу/i.test(e.note || e.d || e.repLabel || '') ? 1 : 2;
  }
  function repPair(e, value, perLeg = false, s = {}) {
    const r = number(value);
    if (r == null) return null;
    if (!legReps(e)) return [r];
    if (!perLeg && number(s.repsLeft) != null && number(s.repsRight) != null && s.repsLeft + s.repsRight === r)
      return [s.repsLeft, s.repsRight];
    return perLeg ? [r, r] : [Math.floor(r / 2), Math.ceil(r / 2)];
  }
  function repsText(e, value, perLeg = false, s = {}) {
    return repPair(e, value, perLeg, s)?.join(' / ') || '';
  }
  function parseReps(e, value) {
    const raw = String(value ?? '').trim();
    if (!raw) return { total: '', left: null, right: null };
    const parts = raw.split(/\s*\/\s*/);
    if (parts.some(x => !/^\d+$/.test(x))) return null;
    const nums = parts.map(Number);
    if (nums.some(n => !Number.isSafeInteger(n) || n < 0 || n > 1000)) return null;
    if (!legReps(e)) return nums.length === 1 ? { total: nums[0] } : null;
    if (nums.length > 2) return null;
    const [left, right = left] = nums;
    return { total: left + right, left, right };
  }
  function performedReps(e, s = {}) {
    const r = number(s.actualReps ?? s.r ?? s.reps);
    if (r == null || !legReps(e)) return r;
    const pair = repPair(e, r, s.repCounting === 'per_leg', s);
    return Math.min(...pair);
  }
  function repRangeText(e, range) {
    const text = range.lo === range.hi ? String(range.lo) : `${range.lo}–${range.hi}`;
    return legReps(e) ? `${text} / ${text}` : text;
  }
  function setLabel(e, s, reg) {
    const type = loadType(e, reg),
      w = number(s.w) ?? 0,
      r = repsText(e, s.actualReps ?? s.r, false, s),
      effort = number(s.actualRpe ?? s.rpe),
      rir = number(s.actualRir ?? s.rir);
    const weight =
      type === "bodyweight_only" || type === "bodyweight_added"
        ? `Собственный вес${w > 0 ? ` + ${w} кг` : ""}`
        : type === "bodyweight_assisted"
          ? `Помощь ${w} кг`
          : `${w} кг${type === "per_dumbbell" ? " / гантель" : type === "per_side" ? " / сторону" : ""}`;
    let text =
      type === "time"
        ? `${number(s.seconds ?? s.workSeconds) ?? (number(s.min) || 0) * 60} сек`
        : type === "distance"
          ? `${number(s.distance ?? s.km)} ${s.distanceUnit || "км"}`
          : type === "repetitions_only"
            ? `${r} повторений`
            : `${weight} × ${r}`;
    return (
      text +
      (effort != null ? ` · RPE ${effort}` : rir != null ? ` · RIR ${rir}` : "")
    );
  }
  function e1rm(e, s, session, reg, weights = []) {
    if (
      !complete(e, s, reg) ||
      !strengthEligible(e,s) || s.effortStopReason==='early' || s.effortUncertain === true || s.effortCensored === true || s.partial === true || s.fullROM === false || s.incomplete === true || s.techniqueFailed === true ||
      reg?.resolve(e)?.resultRule?.e1rm === false
    )
      return null;
    const type = loadType(e, reg);
    if (
      ["time", "distance", "repetitions_only", "bodyweight_only"].includes(type)
    )
      return null;
    const r = performedReps(e, s);
    if (!Number.isInteger(r) || r < 1 || r > 12 || s.failedAttempt || s.pain ||
        s.painReported || s.techniqueDangerous || e.resultRule?.e1rm === false) return null;
    const rpe=number(s.actualRpe??s.rpe),rir=number(s.actualRir??s.rir);
    if ((rpe!=null && (rpe<4 || rpe>10)) || (rir!=null && (rir<0 || rir>6)) ||
        (rpe!=null && rir!=null && Math.abs(rpe+rir-10)>.5)) return null;
    const w=loadForEstimate(e,s,session,reg,weights);
    if(!(w>0))return null;
    const estimated=estimateMaxFromSet({...s,w},e)??w*(r===1?1:1+r/30);
    return estimated>0&&Number.isFinite(estimated)?Math.round(estimated*10)/10:null;
  }
  // Programmes use external kilograms only. The optional whole-body
  // calculation is a separate display value and never feeds progression.
  function manualOneRepMax(e,weight,reps,reg,bodyWeight=null,reserve=0) {
    const r=number(reps),w=number(weight),bw=number(bodyWeight),rir=number(reserve);
    if(!Number.isInteger(r)||r<1||r>12||w==null||w<0||
       !Number.isInteger(rir)||rir<0||rir>3||r+rir>12)return null;
    return e1rm(e,{w,r,rir:rir||null,repCounting:'per_leg',ok:true,method:'STANDARD'},bw>0?{bodyWeight:bw}:{},reg);
  }
  function manualTotalMax(e,weight,reps,reg,bodyWeight,reserve=0){
    const bw=number(bodyWeight),w=number(weight);
    if(loadType(e,reg)!=='bodyweight_added'||!(bw>0)||w==null||w<0)return null;
    return manualOneRepMax(e,bw+w,reps,reg,bw,reserve);
  }
  function manualExerciseMaximum(e, input, reg) {
    const {weight, reps, reserve, bodyWeight, loadedSides, implementWeight} = input;
    const w=number(weight), r=number(reps), rir=number(reserve), bw=number(bodyWeight);
    const type=loadType(e,reg);
    if(w==null||w<0||!Number.isInteger(r)||r<1||!Number.isInteger(rir)||rir<0||rir>4||r+rir>12)return null;
    if(["time","distance","repetitions_only","bodyweight_only"].includes(type))return null;
    let load=w;
    if(type==="bodyweight_assisted") {
      if(!(bw>w))return null;
      load=bw-w;
    }
    if(type==="per_side") {
      const sides=number(loadedSides), base=number(implementWeight);
      if(![1,2].includes(sides)||base==null||base<0)return null;
      load=effectiveLoad({...e,loadedSides:sides,implementWeight:base},{w},{},reg);
    }
    if(wholeBodyAdded(e,reg)&&bw>0)load=bw+w;
    const estimated=estimateMaxFromSet({w:load,r,rir,rpe:10-rir,repCounting:"per_leg"},e);
    return estimated>0?Math.round(estimated*10)/10:null;
  }

  function phase(e, s) {
    if (method(e, s) === "STANDARD") return "";
    return String(
      s.phase ||
        s.role ||
        e.phase ||
        e.phaseLabel ||
        String(e.n || "").match(
          /(?:UNVRSL|SLDR)\s+(\d+\/\d+)|DS\s+(DS?\d+)/i,
        )?.[0] ||
        "",
    );
  }
  function sameExercise(a, b, reg) {
    if(a?.exerciseId && b?.exerciseId)return String(a.exerciseId)===String(b.exerciseId);
    if (reg.identity(a) === reg.identity(b)) return true;
    const nameA = norm(a?.n || a?.name), nameB = norm(b?.n || b?.name);
    if (nameA && nameA === nameB) return true;
    // An old session may carry a stale exerciseId while its saved name is a
    // known alias of the current exercise. Resolve the names independently.
    const canonicalA = nameA && reg.resolve(a?.n || a?.name)?.id;
    const canonicalB = nameB && reg.resolve(b?.n || b?.name)?.id;
    return !!(canonicalA && canonicalA === canonicalB);
  }
  function equipmentIdentity(e,s={}) {
    return String(s?.equipmentSnapshot?.id??s?.equipmentProfileId??e?.equipmentProfileId??e?.equipmentProfile?.id??e?.machineId??"");
  }
  function recordedEquipment(e,s={}) {
    const snapshot=s?.equipmentSnapshot,id=equipmentIdentity(e,s);
    if(!snapshot&&id===equipmentIdentity(e))return e;
    const same=id===equipmentIdentity(e);
    const context={...e,equipmentProfileId:id,equipmentProfile:snapshot||(same?e.equipmentProfile:null)};
    if(snapshot?.loadType)context.loadType=snapshot.loadType;
    for(const field of ['implementCount','stackCount','loadedSides','implementWeight'])context[field]=snapshot?.[field]??(same?e[field]:undefined);
    return context;
  }
  function loadComparable(a, b, reg, sa = {}, sb = {}) {
    const equipmentA=equipmentIdentity(a,sa),equipmentB=equipmentIdentity(b,sb);
    a=recordedEquipment(a,sa);b=recordedEquipment(b,sb);
    const typeA=loadType(a,reg),typeB=loadType(b,reg);
    const matchingExercise=sameExercise(a,b,reg);
    return (
      matchingExercise &&
      typeA === typeB &&
      equipmentA === equipmentB &&
      String(sa.techniqueId??a.techniqueId??a.techniqueVariant??"")===String(sb.techniqueId??b.techniqueId??b.techniqueVariant??"") &&
      (typeA!=="per_dumbbell"||String(a.implementCount??reg.resolve(a)?.implementCount??2)===String(b.implementCount??reg.resolve(b)?.implementCount??2)) &&
      (typeA!=="per_side"||(
        String(a.loadedSides??a.equipmentProfile?.loadedSides??2)===String(b.loadedSides??b.equipmentProfile?.loadedSides??2) &&
        String(a.implementWeight??a.equipmentProfile?.implementWeight??0)===String(b.implementWeight??b.equipmentProfile?.implementWeight??0)
      ))
    );
  }
  function comparable(a, b, reg, sa = {}, sb = {}) {
    return loadComparable(a,b,reg,sa,sb) && method(a,sa)===method(b,sb) && phase(a,sa)===phase(b,sb);
  }
  // Roles are data, with legacy labels used only during normalization.
  function setRole(e, s = {}) {
    if(s.setRole==='isolation_test'||s.role==='isolation_test')return 'isolation_test';
    if(s.setRole==='test_preparation'||s.role==='test_preparation')return 'test_preparation';
    const label=[s.setRole,s.role,s.phase,s.phaseLabel,s.label,e.phaseRole,e.phaseLabel,e.n].filter(Boolean).join(' ');
    if (/back.?off/i.test(label)) return 'backoff';
    if (/test_attempt|тест|попытка/i.test(label)) return 'test_attempt';
    if (method(e,s)==='UNVRSL') {
      if (/heavy|тяж/i.test(label)) return 'heavy';
      if (/light|л[её]г/i.test(label)) return 'light';
      if (/middle|medium|сред/i.test(label)) return 'middle';
    }
    return method(e,s)==='STANDARD'?'standard':label;
  }
  function effortConflict(s={}) {
    const rpe=number(s.actualRpe??s.rpe),rir=number(s.actualRir??s.rir??s.RIR);
    return rpe!=null&&rpe>=1&&rpe<=10&&rir!=null&&rir>=0&&rir<=9&&Math.abs(rpe+rir-10)>.5;
  }
  function unsafeLoadEvidence(s={}) {
    return !!(s.pain||s.painReported||s.techniqueDangerous||s.techniqueFailed||s.incomplete||s.partial||s.fullROM===false||s.failedAttempt);
  }
  function strengthEligible(e,s) {
    return ['STANDARD','UNVRSL','SLDR','DS','FST-7'].includes(method(e,s));
  }
  function loadForEstimate(e,s,session,reg,weights=[]) {
    // A dumbbell estimate uses one dumbbell; a plate-loaded implement uses total load.
    return ['per_dumbbell','bodyweight_added'].includes(loadType(e,reg))?number(s.w):effectiveLoad(e,s,session,reg,weights);
  }
  // External kilograms remain the stored programme/display unit.
  // Whole-body pull-ups and dips additionally have a system-mass estimate.
  // Floor-supported push-ups do not lift 100% of body mass, so exclude them.
  function wholeBodyAdded(e,reg){
    if(loadType(e,reg)!=='bodyweight_added')return false;
    const row=reg?.resolve(e)||{};
    return /weighted_pullup|weighted_dip|pull.?up|chin.?up|\bdip\b|подтяг|брусь/i.test([row.id,row.n,e.exerciseId,e.n,e.name].filter(Boolean).join(' '));
  }
  function bodyweightSystemStrength(e,s,session,rows,reg,weights=[]){
    const body=bodyWeightAt(session,weights);
    if(!wholeBodyAdded(e,reg)||!(body>0))return null;
    const working=[],stages=[],stageDays=new Map();
    for(const x of rows){
      if(unsafeLoadEvidence(x.set)||x.set.effortStopReason==='early'||!complete(x.exercise,x.set,reg)||
        isRecoveryForAutoweight(x.session)||!loadComparable(e,x.exercise,reg,s,x.set)||x.exercise.superGroup)continue;
      const m=method(x.exercise,x.set),role=setRole(x.exercise,x.set);
      const normal=m==='STANDARD'&&['standard','test_attempt'].includes(role);
      const anchor=m==='UNVRSL'&&role==='heavy'||['SLDR','DS','FST-7'].includes(m);
      if(!normal&&!anchor)continue;
      const mass=bodyWeightAt(x.session,weights),w=number(x.set.w)??0;
      if(!(mass>0)||w<0||x.set.effortUncertain||x.set.effortCensored)continue;
      const reps=performedReps(x.exercise,x.set),rpe=effortRpe(x.set);
      const proof=strengthEvidence(mass+w,reps,rpe,number(x.set.actualRir??x.set.rir));
      if(!(proof.confidenceWeight>0))continue;
      const light=isLightEvidence(x.session,x.exercise,x.set);
      const observation={date:sessionDate(x.session),sessionId:x.session.id,estimate:proof.estimate,
        confidenceWeight:light?Math.min(.2,proof.confidenceWeight):proof.confidenceWeight,
        tier:light?'auxiliary':proof.tier,confirmedSingle:normal&&!light&&reps===1?mass+w:null};
      if(normal)working.push(observation);
      else{
        let checked=stageDays.get(x.session);
        if(!checked)stageDays.set(x.session,checked=new Set());
        if(!checked.has(m)){checked.add(m);stages.push(observation);}
      }
    }
    const nowMs=sessionTime(session)>1e11?sessionTime(session):Date.now();
    const ordinary=currentStrengthEstimate(working,{nowMs});
    const useStages=!ordinary.estimate||ordinary.provisional||ordinary.stale;
    const stageEstimate=useStages?currentStrengthEstimate(stages,{nowMs}):null;
    const fromStage=!!stageEstimate?.estimate&&!stageEstimate.stale&&(!ordinary.estimate||ordinary.stale||!stageEstimate.provisional);
    const estimate=fromStage?stageEstimate:ordinary;
    return {...estimate,bodyWeight:body,stageEvidence:fromStage,
      additionalEquivalent:estimate.estimate!=null?Math.max(0,estimate.estimate-body):null};
  }
  function fromEstimateLoad(value,e,session,reg) {
    const type=loadType(e,reg);
    if(type==='bodyweight_added')return value;
    if (type==='bodyweight_assisted') {
      const bw=number(session.bodyWeight);if (!(bw>0)) return null;
      return Math.max(0,type==='bodyweight_assisted'?bw-value:value-bw);
    }
    if(type==='per_side') {
      const sides=number(e.loadedSides??e.equipmentProfile?.loadedSides),base=number(e.implementWeight??e.equipmentProfile?.implementWeight);
      return sides>0&&base!=null?Math.max(0,(value-base)/sides):null;
    }
    return value;
  }
  // Rolling strength baseline: exactly one observation per workout/day.
  // Deloads are filtered by callers. No past result can influence today's
  // estimate indefinitely: use the last 3–5 qualifying sessions.
  function currentStrengthEstimate(observations,options={}) {
    const n=number,day=v=>String(v||'').slice(0,10),ms=v=>Date.parse(day(v)+'T12:00:00Z');
    const grouped=new Map();
    for(const o of observations||[]){
      const value=n(o.estimate??o.value),weight=n(o.confidenceWeight??o.weight)??1;
      const date=day(o.date),stamp=ms(date);
      if(!(value>0)||!(weight>0)||!Number.isFinite(stamp))continue;
      // Multiple sessions on the same calendar day are one independent strength check.
      const key=date;
      if(!grouped.has(key))grouped.set(key,{date,stamp,points:[],confirmedSingles:[]});
      // Only full-strength evidence (>=75% estimated relative intensity)
      // may update an already established programme 1RM. Auxiliary evidence
      // from 70–74.9% is reserved for first-time provisional calibration.
      grouped.get(key).points.push({value,weight,tier:o.tier??'working'});
      // Only a verified single from a comparable, non-deload session
      // can establish a lower bound. It is not an inferred 1RM.
      const single=n(o.confirmedSingle);
      if(single>0&&o.tier!=='auxiliary')grouped.get(key).confirmedSingles.push(single);
    }
    const history=[...grouped.values()].sort((a,b)=>b.stamp-a.stamp);
    const hasFullStrengthEvidence=history.some(x=>x.points.some(p=>p.tier!=='auxiliary'));
    const provisional=!hasFullStrengthEvidence;
    const all=hasFullStrengthEvidence?history.filter(x=>x.points.some(p=>p.tier!=='auxiliary'))
      .map(x=>({...x,points:x.points.filter(p=>p.tier!=='auxiliary')})):history;
    const empty={estimate:null,trainingMax:null,confidence:'низкая',sessionCount:0,
      lastPerformed:null,sourceSessions:[],historicalSessionCount:all.length,stale:true};
    if(!all.length)return empty;
    const anchor=all[0].stamp,d=86400000;
    const maxSessions=Math.min(5,Math.max(3,n(options.maxSessions)??5));
    let selected=all.filter(x=>anchor-x.stamp<=56*d).slice(0,maxSessions);
    if(selected.length<3)selected=all.filter(x=>anchor-x.stamp<=90*d).slice(0,maxSessions);
    if(selected.length<2)selected=all.slice(0,Math.min(maxSessions,all.length));
    selected=selected.map(x=>{
      // Take the two strongest credible working observations from each workout.
      // The final fatigued sets must not replace a better opening top set.
      const selectedPoints=[...x.points].sort((a,b)=>b.value-a.value||b.weight-a.weight).slice(0,2);
      const primary=selectedPoints[0].value;
      const valid=selectedPoints.filter(y=>Math.abs(y.value-primary)<=primary*.15);
      const sum=valid.reduce((a,y)=>a+y.weight,0);
      return {date:x.date,stamp:x.stamp,estimate:valid.reduce((a,y)=>a+y.value*y.weight,0)/sum,
        count:x.points.length,credibleSets:valid.filter(y=>y.weight>=.3).length,
        confidenceWeight:valid[0].weight,
        confirmedSingle:x.confirmedSingles.length?Math.max(...x.confirmedSingles):null};
    });
    // Adaptive EMA: one exceptional day is capped at 5%, while two
    // independent, sufficiently credible improving days can unlock a faster
    // response. Never accelerate from one low-confidence/auxiliary set.
    // Keep the working 1RM responsive: only the latest three qualified
    // days participate in EMA. The older two are validation evidence for
    // the temporary stability floor, not extra downward drag on progression.
    const recent=selected.slice(0,3);
    let chronological=recent.slice().reverse();
    // Ignore a lone older e1RM spike/drop when two newer credible workouts
    // disagree by over 10%. Real repeated changes stay in the calculation.
    if(chronological.length===3){
      const [older,middle,newer]=chronological;
      const independent=middle.confidenceWeight>=.3&&newer.confidenceWeight>=.3;
      const isolatedHigh=older.estimate>Math.max(middle.estimate,newer.estimate)*1.1;
      const isolatedLow=older.estimate<Math.min(middle.estimate,newer.estimate)*.9;
      const singleStillProtects=older.confirmedSingle>0&&
        !(middle.estimate<older.confirmedSingle*.95&&newer.estimate<older.confirmedSingle*.95);
      if(independent&&!singleStillProtects&&(isolatedHigh||isolatedLow))
        chronological=chronological.slice(1);
    }
    let current=chronological[0].estimate;
    let trend='stable',smoothingAlpha=null,maxChangePct=null;
    if(chronological.length===2){
      // With only two sessions, keep the newest credible working day relevant.
      const recent=chronological[1];
      const delta=(recent.estimate-chronological[0].estimate)/chronological[0].estimate;
      smoothingAlpha=delta<-.01?.25:.75;
      // The original two-day rule favors the newest verified session; cap
      // one-day jumps to avoid treating an anomalous set as a new baseline.
      const limit=current*.05;
      const bounded=Math.max(current-limit,Math.min(current+limit,recent.estimate));
      current=current*(1-smoothingAlpha)+bounded*smoothingAlpha;
      maxChangePct=5;
      trend=delta<-.01?'single_decline':delta>.005?'unconfirmed_growth':'stable';
    }else{
      for(let i=1;i<chronological.length;i++){
        const x=chronological[i],previous=chronological[i-1],prior=chronological[i-2];
        const change=(x.estimate-previous.estimate)/previous.estimate;
        const priorChange=prior?(previous.estimate-prior.estimate)/prior.estimate:0;
        const quality=previous.confidenceWeight>=.3&&x.confidenceWeight>=.3;
        const confirmedGrowth=!!prior&&quality&&priorChange>=.005&&change>=.005;
        const confirmedDecline=!!prior&&quality&&priorChange<=-.01&&change<=-.01;
        smoothingAlpha=confirmedGrowth?.6:confirmedDecline?.45:change<-.01?.25:.35;
        maxChangePct=confirmedGrowth?8:5;
        trend=confirmedGrowth?'confirmed_growth':confirmedDecline?'confirmed_decline':
          change<-.01?'single_decline':change>.005?'unconfirmed_growth':'stable';
        const limit=current*maxChangePct/100;
        const bounded=Math.max(current-limit,Math.min(current+limit,x.estimate));
        current=current*(1-smoothingAlpha)+bounded*smoothingAlpha;
      }
    }
    current=Number(current.toFixed(4));
    // A recent successful heavy single is a demonstrated capability, not
    // merely a prediction. Do not report an implausibly lower current 1RM
    // unless two subsequent credible sessions indicate a sustained decline.
    // Once that single leaves the rolling window, its protection expires.
    const checkedAt=n(options.nowMs)??Date.now();
    const singles=selected.filter(x=>x.confirmedSingle>0&&anchor-x.stamp<=56*d&&checkedAt-x.stamp<=56*d)
      .sort((a,b)=>b.confirmedSingle-a.confirmedSingle);
    const witness=singles.find(x=>{
      const later=selected.filter(y=>y.stamp>x.stamp).sort((a,b)=>b.stamp-a.stamp);
      return !(later.length>=2&&later.slice(0,2).every(y=>y.estimate<x.confirmedSingle*.95));
    })??null;
    const confirmedFloor=witness?.confirmedSingle??null;
    const floorApplied=confirmedFloor!=null&&current<confirmedFloor;
    if(floorApplied)current=confirmedFloor;
    // Two separate credible strong days form a temporary floor for regular
    // loading. One exceptional e1RM never creates it. This does NOT modify
    // chart points, and it expires after three comparable poor sessions or
    // when those stronger sessions leave the rolling 56-day window.
    const credible=selected.filter(x=>x.confidenceWeight>=.3&&checkedAt-x.stamp<=56*d)
      .sort((a,b)=>b.estimate-a.estimate);
    let stabilityFloor=null,declineConfirmed=false,stabilitySourceDates=[];
    for(const top of credible){
      const witness=credible.find(x=>x!==top&&x.estimate>=top.estimate*.95&&x.estimate<=top.estimate*1.05);
      if(!witness)continue;
      const baseline=Math.min(top.estimate,witness.estimate);
      const lastStrong=Math.max(top.stamp,witness.stamp);
      const later=selected.filter(x=>x.stamp>lastStrong).sort((a,b)=>b.stamp-a.stamp);
      declineConfirmed=later.length>=3&&later.slice(0,3).every(x=>
        x.confidenceWeight>=.3&&x.estimate<baseline*.95);
      stabilityFloor=declineConfirmed?null:baseline*.985;
      stabilitySourceDates=[top.date,witness.date];
      break;
    }
    const stabilityFloorApplied=stabilityFloor!=null&&current<stabilityFloor;
    if(stabilityFloorApplied)current=Number(stabilityFloor.toFixed(4));
    // Confidence describes current strength, not the widest spread across
    // all five days. A low older workout may remain in the baseline window
    // but must not silently downgrade TM from 90% to 85% of the protected 1RM.
    const spread=Math.max(...recent.map(x=>Math.abs(x.estimate-current)/current));
    const aged=Math.max(0,checkedAt-anchor);
    const stale=aged>60*d;
    // Confidence must reflect independently repeated evidence, not merely
    // three closely matching workouts. More sets on one day do not create
    // extra training days, and recovery/auxiliary sets are excluded upstream.
    const credibleDays=selected.filter(x=>x.confidenceWeight>=.3&&anchor-x.stamp<=56*d);
    const qualitySessionCount=new Set(credibleDays.map(x=>x.date)).size;
    const qualitySetCount=credibleDays.reduce((sum,x)=>sum+x.credibleSets,0);
    const coverageDays=credibleDays.length?
      Math.round((Math.max(...credibleDays.map(x=>x.stamp))-Math.min(...credibleDays.map(x=>x.stamp)))/d):0;
    const highQuality=recent.every(x=>x.confidenceWeight>=.3);
    const highEvidence=qualitySessionCount>=4&&qualitySetCount>=6&&coverageDays>=10;
    const confirmedStable=!['single_decline','unconfirmed_growth'].includes(trend)&&!stabilityFloorApplied;
    const confidence=provisional||stale||qualitySessionCount<2||recent.length<2||spread>.16?'низкая':
      highEvidence&&highQuality&&spread<=.07&&confirmedStable&&aged<=28*d?'высокая':'средняя';
    const confidenceReason=provisional?'Предварительная оценка по лёгким подходам':
      stale?'Давно не было сопоставимых тренировок':
      qualitySessionCount===0?'Пока нет рабочих подходов с достаточной опорой для расчёта':
      qualitySessionCount===1?'Нужна сопоставимая рабочая тренировка в другой день':
      confidence==='высокая'?'Стабильная сила подтверждена в нескольких тренировках':
      spread>.07?'Оценки силы пока различаются':
      !confirmedStable?'Последнее изменение силы ещё проверяется':
      aged>28*d?'Нужна свежая сопоставимая тренировка':
      !highEvidence?'Для высокой уверенности нужны 4 тренировки в разные дни и 6 рабочих подходов за 56 дней. Между первой и последней тренировкой должно пройти от 10 дней.':
      'Часть подходов даёт менее надёжную оценку';
    const coefficient=confidence==='низкая'?.85:.9;
    return {estimate:current,trainingMax:current*coefficient,trainingMaxFactor:coefficient,
      provisional,minimumStrengthIntensity:70,fullStrengthIntensity:75,
      confirmedFloor,confirmedFloorDate:witness?.date??null,floorApplied,
      stabilityFloor,stabilityFloorApplied,stabilitySourceDates,declineConfirmed,
      trend,smoothingAlpha,maxChangePct,highQuality,
      confidence,confidenceReason,qualitySessionCount,qualitySetCount,coverageDays,ageDays:Math.floor(aged/d),
      sessionCount:recent.length,lastPerformed:recent[0].date,stale,
      historicalSessionCount:history.length,sourceSessions:recent.map(x=>({
        date:x.date,estimate:x.estimate,count:x.count
      }))};
  }
  function oneRirSensitivity(weight,reps,rpe) {
    if(!(weight>0)||!(reps>=1&&reps<=12)||!(rpe>=7&&rpe<=10))return null;
    const estimate=effort=>Number((reps===1&&effort===10?weight:weight*(1+(reps+10-effort)/30)).toFixed(1));
    return {low:estimate(Math.min(10,rpe+1)),high:estimate(rpe-1)};
  }
  function strengthEstimate(e,rows,reg,weights=[],set={},basisMethod=method(e,set),nowMs) {
    // Callers may explicitly use ordinary sets as the reference for a
    // different method on the SAME exercise, equipment and technique.
    // Never fold fatigued supersets into an ordinary strength baseline.
    const compatible=rows.filter(x=>
      !isRecoveryForAutoweight(x.session)&&
      (!x.exercise.superGroup||basisMethod!=='STANDARD'&&!!e.superGroup||
       method(e,set)==='STANDARD'&&!!e.superGroup)&&
      loadComparable(e,x.exercise,reg,set,x.set)&&
      basisMethod===method(x.exercise,x.set)&&
      (basisMethod!=='STANDARD'||method(e,set)==='STANDARD'||setRole(x.exercise,x.set)==='standard')
    );
    const points=[];
    const newest=Math.max(0,...compatible.map(x=>sessionTime(x.session)));
    for(const x of compatible) {
      // A failed-technique/pain/partial set can stay in the journal, but
      // must not redefine the strength baseline or the recommended load.
      if(unsafeLoadEvidence(x.set))continue;
      const value=e1rm(x.exercise,x.set,x.session,reg,weights);
      const evidence=strengthEvidence(loadForEstimate(x.exercise,x.set,x.session,reg,weights),
        performedReps(x.exercise,x.set),number(x.set.actualRpe??x.set.rpe),
        number(x.set.actualRir??x.set.rir));
      if(!(value>0)||!(evidence.confidenceWeight>0))continue;
      const m=method(x.exercise,x.set),role=setRole(x.exercise,x.set),rpe=effortRpe(x.set);
      const reps=performedReps(x.exercise,x.set);
      const position=Math.max(0,(x.exercise.set||[]).indexOf(x.set));
      const methodWeight=m==='STANDARD'?1:m==='UNVRSL'?({heavy:1,middle:.7,light:.3}[role]??.15):m==='DS'?(position===0?.55:.025):m==='FST-7'?(position===0?.3:.02):.12;
      const age=Math.max(0,(newest-sessionTime(x.session))/86400000);
      const confidenceWeight=methodWeight*evidence.confidenceWeight*Math.pow(.5,age/35)/(1+position*.05);
      const plannedLight=isLightEvidence(x.session,x.exercise,x.set);
      points.push({...x,value,confidenceWeight:plannedLight?Math.min(.2,confidenceWeight):confidenceWeight,strengthTier:plannedLight?'auxiliary':evidence.tier});
    }
    points.sort((a,b)=>sessionTime(b.session)-sessionTime(a.session));
    // One workout is one observation, regardless of its number of mini-sets.
    const groups=new Map();
    for(const x of points){const key=x.session.calibrationParentId??x.session.id??x.session;const group=groups.get(key)||[];group.push(x);groups.set(key,group)}
    const sessions=[...groups.values()].map(group=>{
      if(group.length>=3){
        const mid=median(group.map(x=>x.value));
        const spread=Math.max(mid*.06,3*median(group.map(x=>Math.abs(x.value-mid))));
        for(const x of group)if(Math.abs(x.value-mid)>spread)x.confidenceWeight=0;
      }
      const sum=group.reduce((n,x)=>n+x.confidenceWeight,0);
      return {value:group.reduce((n,x)=>n+x.value*x.confidenceWeight,0)/sum,weight:Math.max(...group.map(x=>x.confidenceWeight)),group};
    });
    const rolling=currentStrengthEstimate(points.map(x=>({
      sessionId:String(x.session.calibrationParentId??x.session.id??sessionDate(x.session)),
      date:sessionDate(x.session),estimate:x.value,confidenceWeight:x.confidenceWeight,tier:x.strengthTier,
      confirmedSingle:performedReps(x.exercise,x.set)===1&&
        !x.set.techniqueFailed&&!x.set.techniqueDangerous&&!x.set.pain&&
        !x.set.painReported&&effortRpe(x.set)>=7&&effortRpe(x.set)<=10
          ?loadForEstimate(x.exercise,x.set,x.session,reg,weights):null
    })),{nowMs});
    const weightedMedian=rows=>{const sorted=[...rows].sort((a,b)=>a.value-b.value);const half=sorted.reduce((n,x)=>n+x.weight,0)/2;let acc=0;for(const x of sorted){acc+=x.weight;if(acc>=half)return x.value}return null};
    const center=weightedMedian(sessions);
    const deviations=sessions.map(x=>({value:Math.abs(x.value-center),weight:x.weight}));
    const tolerance=Math.max((center||0)*.04,3*(weightedMedian(deviations)||0));
    // A lone exceptional session has bounded influence in both directions.
    const adjusted=sessions.map((x,i)=>({...x,weight:x.weight*(sessions.length>=3&&Math.abs(x.value-center)>tolerance?0:sessions.length===2&&i===0&&Math.abs(x.value-sessions[1].value)>sessions[1].value*.08?.2:1)}));
    const sum=adjusted.reduce((n,x)=>n+x.weight,0);
    const estimate=sum?adjusted.reduce((n,x)=>n+x.value*x.weight,0)/sum:null;
    const spread=estimate==null?null:Math.max(estimate*.02,Math.sqrt(adjusted.reduce((n,x)=>n+x.weight*(x.value-estimate)**2,0)/sum));
    const actualSingles=points.filter(x=>x.confidenceWeight>0&&performedReps(x.exercise,x.set)===1);
    const source=points.find(x=>x.confidenceWeight>=.2)??points[0]??null;
    const sensitivity=source?oneRirSensitivity(loadForEstimate(source.exercise,source.set,source.session,reg,weights),
      performedReps(source.exercise,source.set),effortRpe(source.set)):null;
    const latestGroup=(sessions[0]?.group||[]).filter(x=>x.confidenceWeight>0);
    // Partition final evidence weights; each set contributes exactly once.
    const protocols={};
    for(const observation of adjusted){
      const total=observation.group.reduce((n,x)=>n+x.confidenceWeight,0);
      for(const x of observation.group){
        const key=method(x.exercise,x.set)+':'+setRole(x.exercise,x.set);
        const bucket=protocols[key]||(protocols[key]={weight:0,total:0,sets:0});
        const weight=observation.weight*x.confidenceWeight/total;
        bucket.weight+=weight;bucket.total+=weight*x.value;bucket.sets++;
      }
    }
    for(const bucket of Object.values(protocols)){bucket.estimate=bucket.total/bucket.weight;delete bucket.total;}
    return {estimate:rolling.estimate??estimate,stableMean:rolling.estimate??estimate,
      historicalEstimate:estimate,trainingMax:rolling.trainingMax,
      provisional:rolling.provisional,
      currentSessionCount:rolling.sessionCount,
      trainingMaxFactor:rolling.trainingMaxFactor,
      currentSourceSessions:rolling.sourceSessions,stale:rolling.stale,ageDays:rolling.ageDays,
      confirmedFloor:rolling.confirmedFloor,confirmedFloorDate:rolling.confirmedFloorDate,
      confirmedFloorApplied:rolling.floorApplied,
      stabilityFloor:rolling.stabilityFloor,stabilityFloorApplied:rolling.stabilityFloorApplied,
      declineConfirmed:rolling.declineConfirmed,stabilitySourceDates:rolling.stabilitySourceDates,
      trend:rolling.trend,smoothingAlpha:rolling.smoothingAlpha,
      maxChangePct:rolling.maxChangePct,highQuality:rolling.highQuality,
      best:points.length?Math.max(...points.map(x=>x.value)):null,lastPerformed:points[0]?sessionDate(points[0].session):null,lastWorkingSets:latestGroup.map(x=>({weight:number(x.set.w),reps:performedReps(x.exercise,x.set),rpe:effortRpe(x.set),rir:effortRpe(x.set)==null?null:10-effortRpe(x.set)})),protocols,sessionCount:sessions.length,setCount:points.length,latest:latestGroup.length?Math.max(...latestGroup.map(x=>x.value)):null,points,source,
      confidenceLow:estimate==null?null:estimate-spread,confidenceHigh:estimate==null?null:estimate+spread,
      confirmed:actualSingles.length?Math.max(...actualSingles.map(x=>loadForEstimate(x.exercise,x.set,x.session,reg,weights)||0)):null,
      confidence:rolling.confidence,confidenceReason:rolling.confidenceReason,sensitivity,
      qualitySessionCount:rolling.qualitySessionCount,qualitySetCount:rolling.qualitySetCount,confirmedFloor:rolling.confirmedFloor};
  }
  function policyContext(e,s,session={}) {
    return !session.ended&&method(e,s)==='STANDARD'&&setRole(e,s)==='standard'&&!warmup(s)&&
      !session.deload&&!session.isDeload&&!session.testWeek&&!session.weeklyLoadProfile?.deload&&!session.weeklyLoadProfile?.test;
  }
  function individualSetDecision(e,s,session,p,targetSet) {
    const used=number(s.w),policy=p.correctionPolicy;
    if(!policy||!policyContext(e,targetSet,session))return null;
    const hold=(reasonCode,reason)=>({weight:used,action:'hold',state:'TARGET',reasonCode,reason,policyVersion:541,reactionLevel:'HOLD',stepsApplied:0});
    if(policy.blocked)return hold('POLICY_REVIEW','Проверь тип нагрузки и индивидуальные настройки этого упражнения');
    if(s.pain===true||s.painReported===true||s.techniqueDangerous===true)return hold('MANUAL_REVIEW','Останови подход: проверь боль или потерю контроля, автоматическое продолжение отключено');
    const felt=effortRpe(s),rawRpe=number(s.actualRpe??s.rpe),rawRir=number(s.actualRir??s.rir??s.RIR);
    if(felt==null)return hold('EFFORT_REQUIRED','Укажи RPE или RIR: без оценки усилия вес сохранён');
    const range=repRange(e,targetSet),target=effortTarget(e,targetSet,session),reps=performedReps(e,s);
    if(used==null||reps==null||s.skipped)return hold('FACT_REQUIRED','Не хватает фактического веса или повторов');
    const previousRange=repRange(e,s);
    if(explicitRepTarget(e,s)&&(previousRange.lo!==range.lo||previousRange.hi!==range.hi))return hold('TARGET_CHANGED','Задание следующего подхода изменилось: используй расчёт программы');
    const conflict=rawRpe!=null&&rawRir!=null&&rawRpe>=1&&rawRpe<=10&&rawRir>=0&&rawRir<=9&&Math.abs(rawRpe-(10-rawRir))>.5;
    let level=null;
    if(reps<range.lo&&felt<target.lo&&!s.techniqueFailed)return hold('REPS_EFFORT_CONFLICT','Повторов меньше цели, но запас большой: проверь причину остановки');
    if(s.techniqueFailed||reps<range.lo*.75||felt>=target.hi+2)level='H3';
    else if(felt>=target.hi+1.5)level='H2';
    else if(felt>target.hi+policy.tolerance||reps<range.lo&&felt>=target.lo)level='H1';
    else if(reps>=range.hi&&felt<=target.lo-2)level='L2';
    else if(reps>=range.hi&&felt<target.lo-policy.tolerance)level='L1';
    if(conflict&&level?.startsWith('L'))return hold('EFFORT_CONFLICT','RPE и RIR противоречат друг другу: уточни оценку перед повышением');
    return level?LoadPolicies.select(used,p,level,session):hold('ON_TARGET','Повторы и усилие в допустимых пределах: сохранить вес');
  }
  function repairLegacyEffortTargets(session) {
    if(!session||session.ended||session.pendingCompletion)return false;
    let changed=false;
    // Repair old generated W8 snapshots in-place, without rewriting a finished
    // workout, manually specified goals or any manually entered kilograms.
    for(const e of session.ex||[]){
      if(!session.weeklyLoadProfile?.test&&!session.testWeek&&Number(session.w)!==8)continue;
      if(e.parameterOverrides?.effort?.mode==='manual'||e.effortSourceMode==='manual')continue;
      const preps=(e.set||[]).filter(x=>setRole(e,x)==='test_preparation');
      preps.forEach((x,i)=>{
        if(x.ok||x.skipped||x.effortTargetSource==='manual')return;
        const lo=i===0?6:7,hi=i===0?7:8;
        if(x.targetRpeMin!==lo||x.targetRpeMax!==hi||x.targetRirMin!==10-hi||x.targetRirMax!==10-lo||x.warmup!==true){
          x.targetRpeMin=lo;x.targetRpeMax=hi;x.targetRirMin=10-hi;x.targetRirMax=10-lo;x.warmup=true;
          delete x.targetRpeLabel;delete x.targetRirLabel;changed=true;
        }
        if(e.reps?.mode!=='manual'&&e.parameterOverrides?.reps?.mode!=='manual'){
          const a=i===0?2:1,b=i===0?3:2;
          if(x.targetRepMin!==a||x.targetRepMax!==b){
            x.targetRepMin=a;x.targetRepMax=b;delete x.targetRepLabel;changed=true;
          }
        }
      });
    }
    for(const e of session.ex||[]){
      if(!policyContext(e,{},session)||e.parameterOverrides?.effort?.mode==='manual'||e.effortSourceMode==='manual')continue;
      const record=LoadPolicies?.record(e),legacy={AX:-.5,DB:-.25,MC:.25,MI:.5,CI:.5,SI:.5};
      const offset=number(e.equipmentProfile?.correctionPolicy?.effortOffset)??legacy[record?.family]??0;
      if(!offset)continue;
      for(const item of [e,...(e.set||[])]){
        if(item.ok||item.skipped||item.effortTargetSource!=='week_inherited')continue;
        const lo=number(item.effortBaseMin),hi=number(item.effortBaseMax);
        if(lo==null||hi==null||number(item.targetRpeMin)!==lo+offset||number(item.targetRpeMax)!==hi+offset)continue;
        item.targetRpeMin=lo;item.targetRpeMax=hi;item.targetRirMin=10-hi;item.targetRirMax=10-lo;
        delete item.targetRpeLabel;delete item.targetRirLabel;
        item.effortTargetSource='week_restored_v542';changed=true;
      }
    }
    return changed;
  }
  function setDecision(e,s,session,p,targetSet=s) {
    const usedCheck=number(s.w),rangeCheck=repRange(e,targetSet),effortCheck=effortTarget(e,targetSet,session);
    const actualCheck=performedReps(e,s),feltCheck=effortRpe(s);
    if(s.pain||s.painReported||s.techniqueDangerous)return {state:'STOP',weight:usedCheck,action:'stop',reason:'Боль или потеря контроля: прекрати упражнение, автоматическая коррекция отключена'};
    if(effortConflict(s))return {state:'UNKNOWN',weight:usedCheck,action:'hold',reasonCode:'EFFORT_CONFLICT',...(p.correctionPolicy?{policyVersion:541,reactionLevel:'HOLD',stepsApplied:0}:{}),reason:'RPE и RIR противоречат друг другу: уточни оценку усилия'};
    if(s.effortCensored&&!s.effortUncertain&&!unsafeLoadEvidence(s)&&usedCheck!=null){
      return {state:'UNKNOWN',weight:usedCheck,action:'hold',reasonCode:'EFFORT_LOWER_BOUND',
        reason:actualCheck>=rangeCheck.lo?'Отмечен большой запас (6+ RIR). Сохрани вес до точной оценки усилия':'Запас 6+ при недоборе повторов. Уточни, почему остановился'};
    }
    if(s.effortStopReason==='early'&&actualCheck<rangeCheck.lo&&!unsafeLoadEvidence(s)){
      return {state:'UNKNOWN',weight:usedCheck,action:'hold',reasonCode:'EARLY_STOP',
        reason:'Подход завершён заранее. Сохрани вес и проверь рабочие повторы в следующем подходе'};
    }
    if(actualCheck!=null&&actualCheck<rangeCheck.lo&&feltCheck!=null&&feltCheck<effortCheck.lo&&!unsafeLoadEvidence(s)&&!p.correctionPolicy)
      return {state:'UNKNOWN',weight:usedCheck,action:'hold',reasonCode:'REPS_EFFORT_CONFLICT',reason:'Повторов меньше цели, но запас большой: уточни причину остановки'};
    if(unsafeLoadEvidence(s)&&feltCheck==null)return {state:'STOP',weight:usedCheck,action:'stop',reasonCode:'TECHNIQUE_REVIEW',reason:'Неполный или неудачный подход без оценки усилия: проверь технику и нагрузку'};
    const individual=individualSetDecision(e,s,session,p,targetSet);
    if(individual&&!(individual.reactionLevel==='H3'&&individual.action==='hold'&&individual.reasonCode==='NO_AVAILABLE_POLICY_LOAD'))return individual;
    const safetyRange=repRange(e,targetSet),safetyEffort=effortTarget(e,targetSet,session);
    const actual=performedReps(e,s),feltSafety=effortRpe(s),usedSafety=number(s.w);
    const severe=s.techniqueFailed||s.incomplete||s.partial||s.fullROM===false||s.failedAttempt||
      (actual!=null&&actual<safetyRange.lo*.75&&feltSafety!=null&&feltSafety>=safetyEffort.lo)||
      (feltSafety===10&&safetyEffort.hi<=8.5);
    if(severe&&usedSafety!=null&&!s.pain&&!s.painReported&&!s.techniqueDangerous){
      const easier=moveWeight(usedSafety,p.loadType==='bodyweight_assisted'?1:-1,p);
      const safe=easier!=null&&(p.loadType==='bodyweight_assisted'?easier>usedSafety:easier<usedSafety);
      // Retain normal multi-step corrections when possible; override the cap
      // only if it would otherwise force repetition of a failed load.
      if(individual||boundedProgression(easier,usedSafety,p).weight===usedSafety||!safe)
        return {state:safe?'TOO_HARD':'STOP',weight:safe?easier:usedSafety,action:safe?'down':'stop',
          reasonCode:safe?'SAFETY_EASIER_STEP':'NO_SAFE_LOAD',safetyOverride:true,
          ...(individual?{policyVersion:541,reactionLevel:'H3',stepsApplied:safe?1:0}:{}),
          reason:safe?'Тяжёлый неудачный подход: ближайшая более лёгкая ступень вне обычного лимита':'Нет более лёгкой ступени: останови упражнение или измени оборудование'};
    }
    if(individual)return individual;
    const range=repRange(e,targetSet),target=effortTarget(e,targetSet,session);
    const reps=performedReps(e,s),felt=effortRpe(s),used=number(s.w);
    if(s.pain||s.painReported||s.techniqueDangerous)return {state:'STOP',weight:used,action:'stop',reason:'Боль или потеря контроля: прекрати упражнение, автоматическая коррекция отключена'};
    if(felt==null)return {state:'UNKNOWN',weight:used,action:'hold',reason:'Укажи RPE или RIR: без оценки усилия вес сохранён'};
    const hard=severe||reps<range.lo||s.techniqueFailed===true||felt>target.hi+.5;
    const easy=!hard&&reps>=range.hi&&felt!=null&&felt<target.lo-.5;
    const state=hard?'TOO_HARD':easy?'TOO_EASY':'TARGET';
    const severity=hard?Math.max((range.lo-reps)/Math.max(1,range.lo),(felt==null?0:felt-target.hi)/4):0;
    const count=hard&&severity>=.4?2:1;
    const direction=(hard?-1:easy?1:0)*(p.loadType==='bodyweight_assisted'?-1:1);
    let weight=used;for(let i=0;i<count&&direction;i++)weight=moveWeight(weight,direction,p);
    weight=boundedProgression(weight,used,p).weight;
    return {state,weight,action:weight===used?'hold':hard?'down':easy?'up':'hold',reason:hard?'Ниже диапазона или тяжелее целевого усилия':easy?'Повторы выполнены с запасом больше цели':'Повторы и усилие в целевом диапазоне'};
  }

  function effortTarget(e,s,session) {
    const builtinBackoff=setRole(e,s)==='backoff'&&Number(session.w)===8&&!session.programId&&!session.planId&&!session.programName;
    if(builtinBackoff)return {lo:7,hi:8};
    const explicitTargets=(source)=>{
      const rirLo=number(source.targetRirMin),rirHi=number(source.targetRirMax),rir=number(source.targetRIR);
      const point=number(source.targetRpe??source.rpeTarget)??(rir!=null?10-rir:null);
      return [number(source.targetRpeMin)??(rirHi!=null?10-rirHi:null)??point,
        number(source.targetRpeMax)??(rirLo!=null?10-rirLo:null)??point];
    };
    const [setLo,setHi]=explicitTargets(s),[exerciseLo,exerciseHi]=explicitTargets(e);
    const inherited=[exerciseLo??exerciseHi??number(session.programWeekRpeMin??session.target)??7,
      exerciseHi??exerciseLo??number(session.programWeekRpeMax??session.target)??8];
    const lo=setLo??setHi??inherited[0],hi=setHi??setLo??inherited[1];
    return {lo:Math.max(1,Math.min(lo,hi,10)),hi:Math.max(1,Math.min(10,Math.max(lo,hi)))};
  }
  function methodRows(e,session,reg) {
    const result=[];
    for(const ex of session.ex||[])for(const s of ex.set||[])
      if(loadComparable(e,ex,reg,{},s)&&method(e)===method(ex,s))result.push({exercise:ex,set:s});
    return result;
  }
  function plannedWeight(s) {return [s.programW,s.launchW,s.baselineW,s.plannedW,s.w].map(number).find(x=>x>0)??0}
  // One method prescription drives every stage; no separate legacy autoweight owner.
  function methodPrescription(e,set,session,allHistory,reg,p,strength,baselineFromStandard=false,system=null) {
    const m=method(e,set);if(m==='STANDARD'||['time','distance','bodyweight_only','repetitions_only'].includes(p.loadType))return null;
    const current=methodRows(e,session,reg),index=current.findIndex(x=>x.set===set);
    if(index<0)return null;
    const role=setRole(e,set),target=effortTarget(e,set,session),range=repRange(e,set);
    const same=allHistory.filter(x=>!unsafeLoadEvidence(x.set)&&!isRecoveryForAutoweight(x.session)&&(isLightEvidence(session,e,set)||!isLightEvidence(x.session,x.exercise,x.set))&&loadComparable(e,x.exercise,reg,set,x.set)&&method(x.exercise,x.set)===m);
    const lastId=same[0]?.session.id,lastSession=same[0]?.session;
    const last=same.filter(x=>lastId!=null?x.session.id===lastId:x.session===lastSession);
    const first=current[0],firstRange=repRange(first.exercise,first.set);
    const base=system?.estimate??strength.estimate;
    const band=intensityBand(session,e,set);
    const percentageBase=system&&session.percentageBasis==='trainingMax'&&!session.testWeek&&!session.weeklyLoadProfile?.test
      ?system.trainingMax??base:base;
    const units=system?system.toAdded:value=>fromEstimateLoad(value,e,session,reg);
    const load=system?system.totalFor:(ex,s,cur)=>loadForEstimate(ex,s,cur,reg);
    const formula=(r,rpe)=>base>0?units(base/(1+(r+10-rpe)/30)):null;
    const average=(a,b)=>(a+b)/2;
    const harder=p.loadType==='bodyweight_assisted'?-1:1;
    const reduce=value=>moveWeight(value,-harder,p);
    const easier=(a,b)=>harder===1?Math.min(a,b):Math.max(a,b);
    const anchorFor=(reference,reps)=>{
      let candidate=formula(reps,Math.max(6,target.lo));
      if(band&&base>0){const pct=units(percentageBase*average(band.lo,band.hi));if(pct!=null)candidate=candidate==null?pct:easier(candidate,pct)}
      if(reference==null)return candidate??plannedWeight(first.set);
      const oldBand=intensityBand(lastSession);
      if(!baselineFromStandard&&oldBand&&band&&base>0){
        const previousEffective=load(last[0].exercise,last[0].set,lastSession);
        const scaled=previousEffective==null?null:units(previousEffective*average(band.lo,band.hi)/average(oldBand.lo,oldBand.hi));
        if(scaled!=null)candidate=scaled;
      }
      if(candidate==null)return reference;
      // New week changes the start; method history bounds uncertain upward jumps.
      return harder===1?Math.max(reference*.85,Math.min(reference+2*p.step,candidate)):
        Math.max(reference-2*p.step,Math.min(reference+p.step*4,candidate));
    };
    let raw=null,reference=null,reason='',live=false;
    if(m==='UNVRSL') {
      if(!['heavy','light','middle'].includes(role))return null;
      const heavy=current.find(x=>setRole(x.exercise,x.set)==='heavy');if(!heavy)return null;
      const hr=repRange(heavy.exercise,heavy.set),ht=effortTarget(heavy.exercise,heavy.set,session);
      let heavyWeight=formula(average(hr.lo,hr.hi),average(ht.lo,ht.hi));
      if(heavyWeight!=null&&band) {
        const min=units(percentageBase*band.lo),max=units(percentageBase*band.hi);
        if(min!=null&&max!=null)heavyWeight=(harder===1?Math.min(heavyWeight,Math.max(min,max)):Math.max(heavyWeight,Math.min(min,max)));
      }
      const priorRole=last.filter(x=>setRole(x.exercise,x.set)===role);
      reference=priorRole.length?median(priorRole.map(x=>number(x.set.w))):null;
      if(heavyWeight==null)heavyWeight=last.find(x=>setRole(x.exercise,x.set)==='heavy')?.set.w??plannedWeight(heavy.set);
      const priorHeavy=number(last.find(x=>setRole(x.exercise,x.set)==='heavy')?.set.w);
      const previousBlock=lastSession?methodRows(e,lastSession,reg):[];
      const blockLimited=last.length>0&&(last.length<current.length||previousBlock.some(x=>!complete(x.exercise,x.set,reg))||
        last.some(x=>effortRpe(x.set)==null||effortRpe(x.set)>effortTarget(x.exercise,x.set,lastSession).hi||
          performedReps(x.exercise,x.set)<repRange(x.exercise,x.set).lo));
      if(priorHeavy!=null){
        heavyWeight=boundedProgression(heavyWeight,priorHeavy,p).weight;
        if(blockLimited)heavyWeight=easier(heavyWeight,priorHeavy);
      }
      const ratio=number(set.methodPercent)!=null&&set.percentBase==='anchor'?number(set.methodPercent)/100:
        plannedWeight(heavy.set)>0&&plannedWeight(set)>0?load(e,{w:plannedWeight(set)},session)/load(e,{w:plannedWeight(heavy.set)},session):null;
      const previousHeavy=current.slice(0,index).filter(x=>setRole(x.exercise,x.set)==='heavy'&&complete(x.exercise,x.set,reg)).at(-1);
      if(previousHeavy){heavyWeight=number(previousHeavy.set.w);live=true;
        if(effortRpe(previousHeavy.set)>ht.hi+.5||performedReps(previousHeavy.exercise,previousHeavy.set)<hr.lo)heavyWeight=reduce(heavyWeight);}
      raw=role==='heavy'?heavyWeight:formula(average(range.lo,range.hi),average(target.lo,target.hi));
      if(role!=='heavy'&&ratio!=null){
        const anchorEffective=load(e,{w:heavyWeight},session);
        const linked=['bodyweight_added','bodyweight_assisted','per_side'].includes(p.loadType)
          ? anchorEffective==null?null:units(anchorEffective*ratio):heavyWeight*ratio;
        if(linked!=null)raw=raw==null?linked:easier(raw,linked);
      }
      // A method with no strength estimate still has its own stage history.
      if(raw==null)raw=reference??plannedWeight(set);
      // A recent result from this exact stage is stronger evidence than a
      // rep-range projection based on the heavy stage of the method.
      const age=sessionTime(session)-sessionTime(lastSession);
      const sameStage=system&&role!=='heavy'&&reference!=null&&age>=0&&age<=28*86400000&&
        !isLightEvidence(session,e,set)&&
        number(set.targetPercentage??e.targetPercentage)==null&&
        (number(set.targetIntensityMin??set.targetIntensityMax)==null)&&
        priorRole.every(x=>sameTarget(e,set,x,session)&&
          performedReps(x.exercise,x.set)>=range.lo&&performedReps(x.exercise,x.set)<=range.hi&&
          effortRpe(x.set)!=null&&effortRpe(x.set)>=target.lo&&effortRpe(x.set)<=target.hi);
      if(sameStage)raw=reference;
      const previousRole=current.slice(0,index).filter(x=>setRole(x.exercise,x.set)===role&&complete(x.exercise,x.set,reg)).at(-1);
      if(previousRole){
        const decision=setDecision(e,previousRole.set,session,p,set);
        if(system&&decision.action==='up'){
          const effortLimit=formula(range.lo,target.hi);
          raw=effortLimit==null?raw:easier(decision.weight,effortLimit);
          if(isRecoveryForAutoweight(session))raw=easier(raw,number(previousRole.set.w));
        }else raw=system&&raw!=null?easier(raw,decision.weight):decision.weight;
        live=true;
      }
      reason=`UNVRSL: ${role==='heavy'?'тяжёлая часть':role==='light'?'лёгкая часть':'средняя часть'}; общая оценка силы, цель этапа и соотношение весов из плана`;
    } else if(m==='SLDR') {
      const roundStart=Math.floor(index/3)*3;
      const inRound=current.slice(roundStart,index).find(x=>complete(x.exercise,x.set,reg));
      if(inRound){raw=number(inRound.set.w);live=true;reason='SLDR: один вес внутри полного круга, 15 секунд между мини-подходами'}
      else {
        reference=number(last[0]?.set.w);
        raw=anchorFor(reference,firstRange.hi);
        const completed=current.slice(0,roundStart).filter(x=>complete(x.exercise,x.set,reg));
        const prev=completed.slice(-3);
        const evidence=prev.length===3?prev:last;
        if(prev.length===3){raw=number(prev[0].set.w);live=true}
        if(evidence.length){
          const hard=evidence.some((x,i)=>performedReps(x.exercise,x.set)<repRange(current[i%3]?.exercise||x.exercise,current[i%3]?.set||x.set).lo||effortRpe(x.set)>effortTarget(x.exercise,x.set,session).hi+.5);
          const easy=evidence.length>=3&&evidence.every((x,i)=>performedReps(x.exercise,x.set)>=repRange(current[i%3]?.exercise||x.exercise,current[i%3]?.set||x.set).hi&&effortRpe(x.set)!=null&&effortRpe(x.set)<effortTarget(x.exercise,x.set,session).lo-.5);
          if(hard)raw=reduce(raw);
          else if(easy&&(live||reference!=null&&(raw-reference)*harder<=0))raw=moveWeight(live?raw:reference,harder,p);
        }
        reason='SLDR: вес на полный круг; оцениваются все мини-подходы, изменение веса между кругами';
      }
    } else if(m==='DS'||m==='FST-7') {
      reference=number(last[index]?.set.w);
      let anchor=anchorFor(number(last[0]?.set.w),firstRange.hi);
      if(complete(first.exercise,first.set,reg)){anchor=number(first.set.w);live=true}
      const ratio=plannedWeight(first.set)>0&&plannedWeight(set)>0?load(e,{w:plannedWeight(set)},session)/load(e,{w:plannedWeight(first.set)},session):Math.pow(.8,index);
      const effective=load(e,{w:anchor},session);
      raw=m==='DS'&&effective!=null?units(effective*ratio):anchor;
      const prev=current.slice(0,index).filter(x=>complete(x.exercise,x.set,reg)).at(-1);
      if(prev){live=true;const hard=effortRpe(prev.set)>target.hi+.5||performedReps(prev.exercise,prev.set)<repRange(prev.exercise,prev.set).lo;
        if(m==='FST-7')raw=hard?reduce(number(prev.set.w)):number(prev.set.w);
        else {raw=easier(raw,number(prev.set.w));if(hard)raw=reduce(raw)}
      } else if(last.length) {
        const hard=last.some((x,i)=>effortRpe(x.set)>effortTarget(x.exercise,x.set,session).hi+.5||performedReps(x.exercise,x.set)<repRange(current[i]?.exercise||x.exercise,current[i]?.set||x.set).lo);
        const easy=last.length>=current.length&&last.every((x,i)=>effortRpe(x.set)!=null&&effortRpe(x.set)<effortTarget(x.exercise,x.set,session).lo-.5&&performedReps(x.exercise,x.set)>=repRange(current[i]?.exercise||x.exercise,current[i]?.set||x.set).hi);
        if(hard)raw=reduce(raw);else if(easy&&reference!=null&&(raw-reference)*harder<=0)raw=moveWeight(reference,harder,p);
      }
      reason=m==='DS'?'DS: стартовый вес и соотношение ступеней из плана; учтена предыдущая ступень':'FST-7: общий стартовый вес, повторы и утомление при коротком отдыхе';
    } else return null;
    // A partial/unevaluated previous method cannot authorise a heavier stage.
    const priorBlock=lastSession?methodRows(e,lastSession,reg):[];
    if(!live&&reference!=null&&priorBlock.length&&
      (last.length<priorBlock.length||last.length<current.length||last.some(x=>effortRpe(x.set)==null)))raw=easier(raw,reference);
    if(raw==null||!Number.isFinite(raw)||raw<0)return null;
    if(!system&&!strength.source&&!last.length&&!live)return null;
    if(system&&band)raw=Math.min(raw,units(percentageBase*band.hi));
    return {weight:roundWeight(raw,p,p.loadType==='bodyweight_assisted'?'up':live&&!system?undefined:'down'),raw,reference,reason,live,role,
      sessionIds:[...new Set([...last,...strength.points].map(x=>x.session.id).filter(x=>x!=null))]};
  }
  function sessionTime(s) {
    for (const value of [s?.started, s?.startedAt, s?.date, s?.ended, s?.endedAt]) {
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      const n = number(value);
      if (n != null && n > 1e11) return n;
      const parsed = typeof value === 'string' ? Date.parse(value) : NaN;
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }
  // Keep calibration in the parent workout payload, rather than adding fake
  // workouts to the journal. Consumers deduplicate these evidence sessions.
  function recommendationSessions(sessions, current = null) {
    const out = [], seen = new Set();
    const add = s => {
      if (!s || seen.has(s.id ? String(s.id) : s)) return;
      seen.add(s.id ? String(s.id) : s); out.push(s);
    };
    for (const parent of sessions || []) {
      add(parent);
      for (const child of parent.calibrationSessions || [])
        if (child.isLoadCalibration) add({...child, userId:parent.userId || child.userId});
    }
    for (const child of current?.calibrationSessions || [])
      if (child.isLoadCalibration) add({...child, userId:current.userId || child.userId});
    return out;
  }
  function calibrationSession(e, targetSet, attempts, current, reg, {id, now = Date.now()} = {}) {
    if (!id || !current?.id || !['external_total','per_dumbbell','machine_stack','per_side','bodyweight_added'].includes(loadType(e,reg)) || !strengthEligible(e,targetSet))
      return null;
    const sets = [];
    for (const attempt of (attempts || []).slice(0,5)) {
      const rir = number(attempt.rir), reps = parseReps(e,attempt.reps), w = number(attempt.weight);
      if (!reps || !(w > 0) || rir == null || rir < 0 || rir > 4 || attempt.pain || attempt.credited || attempt.technique !== true) continue;
      const set = {n:sets.length+1,w,r:reps.total,actualReps:reps.total,
        rpe:10-rir,rir,actualRpe:10-rir,actualRir:rir,ok:true,
        method:method(e,targetSet),setRole:setRole(e,targetSet),
        targetRepMin:number(attempt.targetRepMin??attempt.targetReps),targetRepMax:number(attempt.targetRepMax??attempt.targetReps),
        calibrationAttemptId:attempt.id,loadContext:'isolated_probe',
        equipmentProfileId:targetSet?.equipmentProfileId || e.equipmentProfileId,
        equipmentSnapshot:targetSet?.equipmentSnapshot || e.equipmentProfile,
        techniqueId:targetSet?.techniqueId || e.techniqueId,source:'load_calibration'};
      if (legReps(e)) Object.assign(set,{repsLeft:reps.left,repsRight:reps.right,repCounting:'total'});
      if (!(performedReps(e,set)>=1 && performedReps(e,set)<=20)) continue;
      sets.push(set);
    }
    if (!sets.length) return null;
    return {id,calibrationParentId:current.id,isLoadCalibration:true,
      userId:current.userId,date:current.date,started:now,ended:now+1,
      calibrationAttempts:JSON.parse(JSON.stringify(attempts)),
      ex:[{...JSON.parse(JSON.stringify(e)),set:sets}]};
  }
  function prepareHistorySessions(sessions, reg, { userId, excludeId, before } = {}) {
    const out=[],seen=new Set();
    // Cache timestamp conversion for sorting; do not mutate saved sessions.
    const sorted=recommendationSessions(sessions).map(session=>({session,time:sessionTime(session)})).sort((a,b)=>b.time-a.time);
    for (const {session,time} of sorted) {
      if (
        before != null &&
        time >= before &&
        !(session.isLoadCalibration && session.calibrationParentId === excludeId)
      )
        continue;
      if (
        // Imported and older history rows can omit `ended` even though their
        // completed working sets are saved in the sessions collection.
        (!session.ended && !(session.ex || []).some((ex) =>
          (ex.set || []).some((set) => complete(ex, set, reg)))) ||
        session.pendingCompletion ||
        (excludeId != null && String(session.id) === String(excludeId)) ||
        seen.has(session.id ? String(session.id) : session)
      )
        continue;
      if (userId && session.userId && session.userId !== userId) continue;
      seen.add(session.id ? String(session.id) : session);
      out.push(session);
    }
    return out;
  }
  function historyFromPrepared(e, prepared, reg) {
    const out=[];
    for(const session of prepared) {
      for (const ex of session.ex || []) {
        if (!sameExercise(ex,e,reg)) continue;
        for (const set of ex.set || [])
          {const recorded=recordedEquipment(ex,set);
          if (complete(recorded, set, reg)) out.push({ exercise: recorded, set, session });}
      }
    }
    return out;
  }
  function history(e, sessions, reg, options = {}) {
    return historyFromPrepared(e,prepareHistorySessions(sessions,reg,options),reg);
  }
  function prepareRecommendationHistory(sessions, session, reg) {
    const time=sessionTime(session);
    const prepared=prepareHistorySessions(sessions,reg,{userId:session.userId,excludeId:session.id,before:time>1e11?time:undefined});
    // A calculation owns this snapshot; never retain it across edits/syncs.
    return exercise=>historyFromPrepared(exercise,prepared,reg);
  }
  function rawRepRange(e, s = {}) {
    if(setRole(e,s)==='test_attempt') {
      const fixed=number(s.plannedReps??s.programReps??s.r??e.r);
      if(fixed>=1&&fixed<=5)return {lo:fixed,hi:fixed};
    }
    if(method(e,s)!=='STANDARD'&&number(s.plannedReps)>0)return {lo:number(s.plannedReps),hi:number(s.plannedReps)};
    const label=String(s.targetRepLabel||"").trim();
    const explicit=label.match(/^(\d+)\s*[–—-]\s*(\d+)(?:\s+на\s+ногу)?$/i);
    if(explicit)return{lo:Math.min(+explicit[1],+explicit[2]),hi:Math.max(+explicit[1],+explicit[2])};
    if(/^\d+(?:\s+на\s+ногу)?$/i.test(label))return{lo:parseInt(label,10),hi:parseInt(label,10)};
    const raw = String(e.reps || e.r || s.r || "").match(
      /^(\d+)\s*[–—-]\s*(\d+)$/,
    );
    const lo =
        number(s.targetRepMin ?? s.rMin ?? e.repMin) ??
        (raw ? +raw[1] : number(s.r)) ??
        8,
      hi = number(s.targetRepMax ?? s.rMax ?? e.repMax) ?? (raw ? +raw[2] : lo);
    return { lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
  }
  function repRange(e, s = {}) {
    const range = rawRepRange(e, s);
    if (legReps(e) && !s.targetRepLabel && s.targetRepMin == null && s.rMin == null && e.repMin == null && s.plannedReps == null)
      return { lo: Math.floor(range.lo / 2), hi: Math.ceil(range.hi / 2) };
    return range;
  }
  function effortRpe(s) {
    if(s?.effortUncertain||s?.effortCensored)return null;
    const rpe = number(s?.actualRpe ?? s?.rpe);
    if (rpe != null && rpe>=1 && rpe<=10) return rpe;
    const rir = number(s?.actualRir ?? s?.rir);
    return rir == null || rir<0 || rir>9 ? null : 10 - rir;
  }
  // Shared evidence criteria for live workouts and offline strength records.
  // Intensity is estimated from performed reps and effort, so a first-time
  // athlete does not need a known 1RM to establish an initial baseline.
  function strengthEvidence(weight,reps,rpe,rir=null,{deload=false}={}) {
    const w=number(weight),r=number(reps),effort=number(rpe)??(number(rir)!=null?10-number(rir):null);
    const output={estimate:null,intensity:null,tier:'excluded',confidenceWeight:0};
    if(deload||!(w>0)||!Number.isInteger(r)||r<1||r>12||effort==null||effort<7||effort>10)return output;
    if(number(rpe)!=null&&number(rir)!=null&&Math.abs(number(rpe)+number(rir)-10)>.5)return output;
    const value=r===1&&effort===10?w:w*(1+(r+10-effort)/30),intensity=100*w/value;
    output.intensity=Math.round(intensity*10)/10;
    if(intensity<70)return output;
    const factor=r<=5?1:r<=8?.8:r<=10?.65:.35;
    // 70–74.9% can bootstrap a low-confidence e1RM; only >=75%
    // should drive later changes to a calibrated strength baseline.
    const tier=intensity<75?'auxiliary':intensity<85?'working':intensity<95?'heavy':'test';
    const byTier={auxiliary:.2,working:.7,heavy:1,test:1.15};
    output.estimate=Math.round(value*10)/10;
    output.tier=tier;output.confidenceWeight=byTier[tier]*factor;
    return output;
  }
  function estimateMaxFromSet(s, e = {}) {
    const weight = number(s?.w ?? s?.weight), reps = performedReps(e, s), rpe = effortRpe(s);
    if (!(weight > 0) || !(reps >= 1 && reps <= 20) || !(rpe >= 4 && rpe <= 10)) return null;
    return reps===1&&rpe===10?weight:weight * (1 + (reps + 10 - rpe) / 30);
  }
  function intensityBand(session,e={},s={}) {
    const explicit=number(s.targetPercentage??e.targetPercentage);
    if (session?.programWeekUseIntensity === false && explicit==null) return null;
    let lo = explicit??number(s.targetIntensityMin??e.targetIntensityMin??session?.programWeekIntensityMin), hi = explicit??number(s.targetIntensityMax??e.targetIntensityMax??session?.programWeekIntensityMax);
    if (!(lo > 0) || !(hi > 0)) return null;
    if (lo > 1.1) lo /= 100;
    if (hi > 1.1) hi /= 100;
    lo = Math.max(.4, Math.min(1.1, lo)); hi = Math.max(.4, Math.min(1.1, hi));
    return { lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
  }
  const median = (a) => {
    if (!a.length) return null;
    const b = [...a].sort((a, b) => a - b),
      i = Math.floor(b.length / 2);
    return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2;
  };
  const sessionDate = (s) =>
    s?.date || (sessionTime(s) ? new Date(sessionTime(s)).toISOString().slice(0, 10) : "");

  // Programme goals and observed reps are different data. A failed set must
  // never look like a request to rebase the programme to a new rep range.
  function explicitRepTarget(e,s) {
    return !!s.targetRepLabel || [s.targetRepMin,s.targetRepMax,s.rMin,s.rMax,e.repMin,e.repMax,e.reps]
      .some(v=>v!=null&&String(v).trim()!=='');
  }
  function sameTarget(e,s,old,session) {
    if(!!e.superGroup!==!!old.exercise.superGroup||e.superGroup&&(e.superPos??0)!==(old.exercise.superPos??0))return false;
    if(session.dayRole&&old.session?.dayRole&&session.dayRole!==old.session.dayRole)return false;
    const range=repRange(e,s),previous=repRange(old.exercise,old.set);
    const reps=performedReps(old.exercise,old.set);
    const sameReps=explicitRepTarget(old.exercise,old.set)
      ? range.lo===previous.lo&&range.hi===previous.hi : reps>=range.lo&&reps<=range.hi;
    const a=effortTarget(e,s,session),b=effortTarget(old.exercise,old.set,old.session);
    const currentBand=intensityBand(session,e,s),previousBand=intensityBand(old.session,old.exercise,old.set);
    const sameBand=!currentBand||!previousBand||(Math.abs(currentBand.lo-previousBand.lo)<.001&&Math.abs(currentBand.hi-previousBand.hi)<.001);
    return sameReps&&sameBand&&a.lo===b.lo&&a.hi===b.hi;
  }
  function seriesEvidence(e,s,current,previous,reg) {
    if(!previous||previous.isLoadCalibration||method(e,s)!=='STANDARD')return null;
    const role=setRole(e,s),matches=(ex,x)=>!!e.superGroup===!!ex.superGroup&&(!e.superGroup||(e.superPos??0)===(ex.superPos??0))&&loadComparable(e,ex,reg,s,x)&&method(ex,x)==='STANDARD'&&setRole(ex,x)===role&&!warmup(x);
    const rows=(previous.ex||[]).flatMap(ex=>(ex.set||[]).filter(x=>matches(ex,x)).map(set=>({exercise:ex,set,session:previous})));
    if(!rows.length)return null;
    const expected=(current.ex||[]).flatMap(ex=>(ex.set||[]).filter(x=>matches(ex,x))).length||1;
    const done=rows.filter(x=>complete(x.exercise,x.set,reg));
    const effortKnown=done.every(x=>effortRpe(x.set)!=null);
    const range=repRange(e,s),effort=effortTarget(e,s,current);
    const same=done.length>0&&done.every(x=>sameTarget(e,s,x,current));
    const bad=done.filter(x=>performedReps(x.exercise,x.set)<range.lo||effortRpe(x.set)>effort.hi||unsafeLoadEvidence(x.set));
    const full=done.length===rows.length&&done.length>=expected;
    const uniform=done.length>0&&done.every(x=>number(x.set.w)===number(done[0].set.w));
    return {sessionId:previous.id,expected,planned:rows.length,completed:done.length,full,effortKnown,sameTarget:same,uniform,
      failed:bad.length,allInRange:full&&effortKnown&&bad.length===0&&done.every(x=>performedReps(x.exercise,x.set)<=range.hi),
      easier:full&&effortKnown&&bad.length===0&&done.every(x=>performedReps(x.exercise,x.set)>=range.lo&&effortRpe(x.set)<effort.lo),
      mastered:full&&effortKnown&&bad.length===0&&done.every(x=>performedReps(x.exercise,x.set)>=range.hi),
      reps:done.map(x=>performedReps(x.exercise,x.set)),efforts:done.map(x=>effortRpe(x.set))};
  }
  // Replay one-step forecasts using only earlier sessions. The bounded
  // correction is specific to this equipment, role and target, not a global
  // "strength coefficient". No target session leaks into its own forecast.
  function returnToTraining(e,s,current,rows,reg) {
    const now=sessionTime(current);
    if(!(now>1e11))return {days:null,factor:1,active:false};
    const compatible=rows.filter(x=>!x.session.isLoadCalibration&&loadComparable(e,x.exercise,reg,s,x.set)&&
      method(e,s)===method(x.exercise,x.set)&&!unsafeLoadEvidence(x.set));
    let lastExposure=0,lastWorking=0;
    for(const x of compatible){
      const at=sessionTime(x.session);
      if(at<=1e11||at>now)continue;
      lastExposure=Math.max(lastExposure,at);
      if(!isLightEvidence(x.session,x.exercise,x.set)&&!effortConflict(x.set)&&effortRpe(x.set)!=null)
        lastWorking=Math.max(lastWorking,at);
    }
    const latest=lastWorking||lastExposure;
    if(!latest)return {days:null,exposureDays:null,workingDays:null,factor:1,active:false};
    const wholeDays=at=>Math.floor((now-at)/86400000);
    const days=wholeDays(latest);
    const factor=days>=90?.85:days>=60?.90:days>=36?.95:1;
    return {days,exposureDays:wholeDays(lastExposure),workingDays:lastWorking?wholeDays(lastWorking):null,
      factor,active:factor<1,checkSuggested:days>=22};
  }
  function forecastCalibration(e,s,current,rows,reg) {
    const result={factor:1,samples:0,applied:false};
    if(method(e,s)!=='STANDARD'||!['external_total','per_dumbbell','machine_stack'].includes(loadType(e,reg)))return result;
    const groups=new Map();
    for(const x of rows){
      const r=performedReps(x.exercise,x.set),felt=effortRpe(x.set);
      if(isLightEvidence(x.session,x.exercise,x.set)||method(x.exercise,x.set)!=='STANDARD'||setRole(x.exercise,x.set)!==setRole(e,s)||!sameTarget(e,s,x,current)||
        !(r>=3&&r<=10&&felt>=7&&felt<=10)||isRecoveryForAutoweight(x.session)||x.session.readinessAdjusted)continue;
      const age=sessionTime(current)-sessionTime(x.session);
      if(sessionTime(current)>1e11&&(age<0||age>56*86400000))continue;
      if((e.tempo||'')!==(x.exercise.tempo||'')||(e.rest||'')!==(x.exercise.rest||''))continue;
      const key=x.session.id??x.session,group=groups.get(key)||[];group.push(x);groups.set(key,group);
    }
    const samples=[...groups.values()].filter(g=>{
      const series=seriesEvidence(e,s,current,g[0].session,reg);
      return series?.full&&series.effortKnown&&series.failed===0&&series.uniform;
    }).sort((a,b)=>sessionTime(a[0].session)-sessionTime(b[0].session)).slice(-7)
      .map(g=>median(g.map(x=>estimateMaxFromSet(x.set,x.exercise))));
    const errors=[];
    for(let i=2;i<samples.length;i++){
      const predicted=median(samples.slice(Math.max(0,i-3),i));
      if(predicted>0)errors.push(samples[i]/predicted-1);
    }
    result.samples=errors.length;
    if(errors.length<3)return result;
    const center=median(errors),spread=median(errors.map(x=>Math.abs(x-center)));
    if(spread>.02||Math.abs(center)>.08||errors.filter(x=>Math.sign(x)===Math.sign(center)).length/errors.length<.8)return result;
    result.factor=1+Math.max(-.025,Math.min(.025,center*.5));
    result.applied=Math.abs(result.factor-1)>=.005;
    if(!result.applied)result.factor=1;
    return result;
  }
  // Fit a rep/load slope only from comparable paired early working sets.
  // Validate on later independent days before allowing a bounded correction.
  // This predicts working load; the official e1RM and graph are unchanged.
  function personalRepCurve(e,s,current,rows,reg,reference) {
    const out={factor:1,k:30,days:0,validationDays:0,applied:false,standardError:null,personalError:null};
    if(method(e,s)!=='STANDARD'||setRole(e,s)!=='standard'||e.superGroup||
      intensityBand(current,e,s)||!['external_total','per_dumbbell','machine_stack'].includes(loadType(e,reg)))return out;
    const target=repRange(e,s),effort=effortTarget(e,s,current);
    const targetN=(target.lo+target.hi)/2+10-(effort.lo+effort.hi)/2;
    const refN=reference?performedReps(reference.exercise,reference.set)+10-effortRpe(reference.set):null;
    if(!(targetN>=3&&targetN<=12&&refN>=3&&refN<=12)||Math.abs(targetN-refN)<2)return out;
    const dates=new Map();
    const currentTime=sessionTime(current);
    for(const x of rows){
      if(x.exercise.superGroup||x.session.isLoadCalibration||isLightEvidence(x.session,x.exercise,x.set)||
        !loadComparable(e,x.exercise,reg,s,x.set)||method(x.exercise,x.set)!=='STANDARD'||setRole(x.exercise,x.set)!=='standard'||
        (e.tempo||'')!==(x.exercise.tempo||'')||(e.rest||'')!==(x.exercise.rest||''))continue;
      const age=currentTime-sessionTime(x.session);
      if(currentTime>1e11&&(age<0||age>90*86400000))continue;
      const pos=(x.exercise.set||[]).filter(y=>!warmup(y)).indexOf(x.set);
      if(pos<0||pos>1||!e1rm(x.exercise,x.set,x.session,reg))continue;
      const felt=effortRpe(x.set),n=performedReps(x.exercise,x.set)+10-felt,w=loadForEstimate(x.exercise,x.set,x.session,reg);
      if(!(felt>=7.5&&felt<=10&&n>=3&&n<=10&&w>0))continue;
      const date=sessionDate(x.session);
      if(!date)continue;
      const a=dates.get(date)||[];
      a.push({w,n,pos,sessionId:x.session.id,exercise:x.exercise});dates.set(date,a);
    }
    const pairs=[...dates.entries()].sort((a,b)=>a[0].localeCompare(b[0])).flatMap(([date,points])=>{
      const a=points.find(p=>p.pos===0),b=points.find(p=>p.pos===1&&p.exercise===a?.exercise);
      if(!a||!b||Math.abs(a.n-b.n)<3)return [];
      const [low,high]=a.n<b.n?[a,b]:[b,a];
      if(!(low.w>high.w*1.05))return [];
      const k=(high.w*high.n-low.w*low.n)/(low.w-high.w);
      if(!(k>=18&&k<=48))return [];
      return [{date,low,high,k}];
    }).slice(-12);
    out.days=pairs.length;
    if(pairs.length<6)return out;
    const train=pairs.slice(0,-3),validation=pairs.slice(-3),k=median(train.map(p=>p.k));
    if(k<20||k>45||median(train.map(p=>Math.abs(p.k-k)))>4)return out;
    const error=(p,slope)=>Math.abs(p.low.w*(slope+p.low.n)/(slope+p.high.n)/p.high.w-1);
    const standard=median(validation.map(p=>error(p,30))),personal=median(validation.map(p=>error(p,k)));
    out.k=Number(k.toFixed(2));out.validationDays=validation.length;
    out.standardError=Number(standard.toFixed(4));out.personalError=Number(personal.toFixed(4));
    if(!(personal<=.03&&personal<=standard*.8&&standard-personal>=.003))return out;
    const relative=(k+refN)/(k+targetN)/((30+refN)/(30+targetN));
    out.factor=Math.max(.975,Math.min(1.025,relative));
    out.applied=Math.abs(out.factor-1)>=.005;
    if(!out.applied)out.factor=1;
    return out;
  }
  // Predictive v1: only comparable ordinary sets, no change to 1RM or
  // prescription. Learn capacity retention at each position from independent
  // historical days, validating against a no-fatigue baseline on later days.
  function predictionContext(e,s,session,reg){
    return JSON.stringify([reg.identity(e),equipmentIdentity(e,s),loadType(recordedEquipment(e,s),reg),
      s.techniqueId??e.techniqueId??e.techniqueVariant??'',method(e,s),setRole(e,s),
      s.tempo??e.tempo??'',s.rest??e.rest??'',!!e.superGroup,e.superPos??0,
      e.implementCount??e.equipmentProfile?.implementCount??null,e.loadedSides??e.equipmentProfile?.loadedSides??null,e.implementWeight??e.equipmentProfile?.implementWeight??null]);
  }
  function predictiveCapacity(e,s,session,reg){
    if(!complete(e,s,reg)||unsafeLoadEvidence(s)||effortConflict(s))return null;
    const r=performedReps(e,s),felt=effortRpe(s),w=loadForEstimate(recordedEquipment(e,s),s,session,reg);
    if(!(w>0&&r>=1&&r<=12&&felt>=7&&felt<=10))return null;
    return r===1&&felt===10?w:w*(1+(r+10-felt)/30);
  }
  function setEnduranceModel(e,s,current,rows,reg){
    const out={retention:1,days:0,validationDays:0,applied:false,position:null,baselineError:null,personalError:null};
    if(method(e,s)!=='STANDARD'||setRole(e,s)!=='standard'||e.superGroup||!['external_total','per_dumbbell','machine_stack'].includes(loadType(e,reg)))return out;
    const work=(e.set||[]).filter(x=>!warmup(x)&&method(e,x)==='STANDARD'&&setRole(e,x)==='standard');
    const pos=work.indexOf(s);out.position=pos;
    if(pos<1||pos>5)return out;
    const context=predictionContext(e,s,current,reg),days=new Map(),now=sessionTime(current);
    const visited=new Set();
    for(const x of rows){
      const old=x.exercise,session=x.session;
      if(visited.has(old.set)||session.isLoadCalibration||isLightEvidence(session,old,x.set)||old.superGroup||!loadComparable(e,old,reg,s,x.set))continue;
      visited.add(old.set);
      const age=now-sessionTime(session);
      if(now>1e11&&(age<0||age>90*86400000))continue;
      const sets=(old.set||[]).filter(y=>!warmup(y)&&method(old,y)==='STANDARD'&&setRole(old,y)==='standard');
      const first=sets[0],later=sets[pos];
      if(!first||!later||sets.slice(0,pos+1).some(y=>!complete(old,y,reg)||unsafeLoadEvidence(y)||effortConflict(y))||
        sets.slice(0,pos+1).some(y=>predictionContext(old,y,session,reg)!==context))continue;
      const a=predictiveCapacity(old,first,session,reg),b=predictiveCapacity(old,later,session,reg);
      if(!(a>0&&b>0)||Math.abs(number(first.w)-number(later.w))>Math.max(.01,number(first.w)*.025))continue;
      const ratio=b/a,date=sessionDate(session);
      if(!date||ratio<.65||ratio>1.10)continue;
      const list=days.get(date)||[];list.push(ratio);days.set(date,list);
    }
    const samples=[...days.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([,v])=>median(v)).slice(-12);
    out.days=samples.length;if(samples.length<6)return out;
    const train=samples.slice(0,-3),holdout=samples.slice(-3),retention=median(train);
    const baseline=median(holdout.map(v=>Math.abs(v-1))),personal=median(holdout.map(v=>Math.abs(v-retention)));
    out.validationDays=holdout.length;out.baselineError=baseline;out.personalError=personal;
    if(retention<.8||retention>.99||median(train.map(v=>Math.abs(v-retention)))>.04||personal>.05||personal>baseline*.8||baseline-personal<.005)return out;
    out.retention=retention;out.applied=true;return out;
  }
  // Session-specific capacity is intentionally separate from programme e1RM.
  // Only an independently established baseline and two consistent, recent
  // comparable work sets can lower a start forecast. No upward correction.
  function sessionCapacity(e,s,session,rows,reg,strength){
    const baseline=number(strength.estimate),context=predictionContext(e,s,session,reg);
    if(!(baseline>0)||strength.provisional||strength.currentSessionCount<2)return null;
    const valid=rows.filter(x=>!isLightEvidence(x.session,x.exercise,x.set)&&
      loadComparable(e,x.exercise,reg,s,x.set)&&predictionContext(x.exercise,x.set,x.session,reg)===context&&
      predictiveCapacity(x.exercise,x.set,x.session,reg)>0)
      .sort((a,b)=>sessionTime(b.session)-sessionTime(a.session));
    // Do not skip a newer compatible exposure with absent or conflicting
    // effort in order to manufacture a more recent-looking forecast.
    const exposure=rows.filter(x=>!isLightEvidence(x.session,x.exercise,x.set)&&
      loadComparable(e,x.exercise,reg,s,x.set)&&predictionContext(x.exercise,x.set,x.session,reg)===context)
      .sort((a,b)=>sessionTime(b.session)-sessionTime(a.session))[0];
    const latest=valid[0];
    if(!latest||!exposure||latest.session!==exposure.session)return null;
    const age=(sessionTime(session)-sessionTime(latest.session))/86400000;
    if(!Number.isFinite(age)||age<0||age>28)return null;
    const seenSets=new Set();
    const points=valid.filter(x=>x.session===latest.session&&!seenSets.has(x.set)&&seenSets.add(x.set))
      .sort((a,b)=>(a.exercise.set||[]).indexOf(a.set)-(b.exercise.set||[]).indexOf(b.set))
      .slice(0,2).map(x=>predictiveCapacity(x.exercise,x.set,x.session,reg));
    if(points.length<2||Math.abs(points[0]-points[1])/Math.max(...points)>.07)return null;
    const recent=Math.max(...points); // avoid treating late-set fatigue as strength loss
    if(recent<baseline*.8||recent>baseline*1.2)return null;
    const capacity=Math.min(baseline,baseline*.35+recent*.65);
    return {baseline,recent,capacity,date:sessionDate(latest.session),sets:points.length,
      adjusted:capacity<baseline*.97};
  }
  // Score legal equipment loads rather than rounding an incompatible midpoint.
  // RPE at the minimum repetitions is the hard ceiling; the midpoint is a
  // ranking target. No legal load means review, never a fabricated increment.
  function optimizeStartLoad(capacity,range,effort,p,preferred,weekly){
    if(!(capacity>0)||!(preferred>0)||range.lo<3||range.hi>12||effort.lo<6||effort.hi>10)return null;
    const low=capacity/(1+(range.hi+10-effort.lo)/30);
    const high=capacity/(1+(range.lo+10-effort.hi)/30);
    const middle=capacity/(1+((range.lo+range.hi)/2+10-(effort.lo+effort.hi)/2)/30);
    const available=(p.available||[]).map(number).filter(v=>v!=null);
    const targets=[low,high,middle,Math.min(preferred,high),weekly?.min,weekly?.max].filter(v=>v!=null);
    const candidates=available.length?available:targets.flatMap(v=>['down','up'].map(d=>roundWeight(v,p,d)));
    const distinct=[...new Set(candidates)].filter(v=>v>0&&v<=high+1e-6&&v<=preferred+1e-6&&
      v>=(number(p.min)??0)&&v<=(number(p.max)??Infinity)&&(()=>{const check=validateFinalLoad(v,p,{ceiling:high});return check.valid&&Math.abs(check.weight-v)<1e-6;})());
    const score=v=>{
      const n=30*(capacity/v-1),midReps=(range.lo+range.hi)/2,midRpe=(effort.lo+effort.hi)/2;
      const rpe=10+midReps-n,repAtTarget=n-10+midRpe;
      const outside=Math.max(0,range.lo-repAtTarget,repAtTarget-range.hi);
      const weeklyDistance=weekly?Math.max(0,Math.min(weekly.min,weekly.max)-v,v-Math.max(weekly.min,weekly.max)):0;
      return {weight:v,score:outside*3+Math.abs(rpe-midRpe)+weeklyDistance/capacity*.5,
        estimatedRpe:rpe,estimatedReps:repAtTarget};
    };
    const selected=distinct.map(score).sort((a,b)=>a.score-b.score||a.weight-b.weight)[0]??null;
    return {selected,low,high,preferred,capacity,candidates:distinct.length,
      overload:10+range.lo-30*(capacity/preferred-1)>effort.hi+.25};
  }
  function performancePrediction(e,s,session,reg,weight,strength,model,currentRows,sessionForecast=null){
    const target=repRange(e,s),effort=effortTarget(e,s,session),w=number(weight);
    if(method(e,s)!=='STANDARD'||setRole(e,s)!=='standard'||e.superGroup||!['external_total','per_dumbbell','machine_stack'].includes(loadType(e,reg))||
       isLightEvidence(session,e,s)||!(w>0)||target.lo<3||target.hi>12||effort.lo<6||effort.hi>10||
       strength.currentSessionCount<2||strength.provisional)return null;
    const first=currentRows.find(x=>(e.set||[]).includes(x.set)&&setRole(x.exercise,x.set)==='standard'&&predictionContext(x.exercise,x.set,session,reg)===predictionContext(e,s,session,reg));
    const actual=first?predictiveCapacity(first.exercise,first.set,session,reg):null;
    const base=actual??sessionForecast?.capacity??strength.estimate,capacity=base*(model.applied?model.retention:1);
    const n=30*(capacity/w-1),targetRpe=(effort.lo+effort.hi)/2,targetReps=(target.lo+target.hi)/2;
    if(!Number.isFinite(n)||n<1||n>18)return null;
    const reps=n-10+targetRpe,rpe=10+targetReps-n;
    if(reps<0||reps>20||rpe<1||rpe>13)return null;
    return {version:753,weight:w,context:predictionContext(e,s,session,reg),capacity:Number(capacity.toFixed(3)),
      predictedReps:Number(reps.toFixed(2)),predictedRpe:Number(rpe.toFixed(2)),targetReps,targetRpe,
      repMin:target.lo,repMax:target.hi,rpeMin:effort.lo,rpeMax:effort.hi,
      personal:!!model.applied,retention:model.retention,source:actual!=null?'first_set':sessionForecast?'session_capacity':'historical_strength'};
  }
  function predictionAccuracy(e,s,current,rows,reg){
    const out={count:0,days:0,eligibleCount:0,firstSetCount:0,firstSetHit:null,completeSeriesCount:0,
      completeSeriesHit:null,shadowAlternatives:0,repMAE:null,rpeMAE:null,repBias:null,rpeBias:null,
      repsHit:null,effortHit:null,jointHit:null,tooHeavy:0,tooLight:0,modelVersion:753};
    const context=predictionContext(e,s,current,reg),seen=new Set(),results=[],series=new Map();
    for(const x of rows){
      if(out.eligibleCount>=100)break;
      const f=x.set.predictionSnapshot,session=x.session,old=x.exercise;
      if(predictionContext(old,x.set,session,reg)!==context||session.isLoadCalibration||
         isLightEvidence(session,old,x.set)||unsafeLoadEvidence(x.set)||effortConflict(x.set)||
         !complete(old,x.set,reg))continue;
      const felt=effortRpe(x.set),reps=performedReps(old,x.set);
      if(!(felt>=6&&felt<=10&&reps>=1&&reps<=20))continue;
      const ownerIndex=(session.ex||[]).findIndex(ex=>(ex.set||[]).includes(x.set));
      if(ownerIndex<0)continue;
      const groupKey=String(session.id??sessionDate(session))+':'+ownerIndex;
      const work=(old.set||[]).filter(y=>!warmup(y)&&method(old,y)==='STANDARD'&&setRole(old,y)==='standard');
      const position=work.indexOf(x.set),key=groupKey+':'+position;
      if(seen.has(key))continue;seen.add(key);
      out.eligibleCount++;
      if(!f||f.version!==753||!Number.isFinite(f.weight)||!Number.isFinite(f.recordedAt)||
         !['auto','recommendation'].includes(x.set.weightSource)||x.set.manualOverride||f.context!==context||
         Math.abs((number(x.set.w)??-1)-f.weight)>1e-6||
         ![f.predictedReps,f.predictedRpe,f.targetReps,f.targetRpe,f.repMin,f.repMax,f.rpeMin,f.rpeMax].every(Number.isFinite))continue;
      // Both errors are conditional on the other actual outcome; do not
      // conflate a target with an independently predicted RPE.
      const repError=reps+f.targetRpe-felt-f.predictedReps;
      const rpeError=felt+f.targetReps-reps-f.predictedRpe;
      const repHit=reps>=f.repMin&&reps<=f.repMax,effortHit=felt>=f.rpeMin&&felt<=f.rpeMax;
      const hit=repHit&&effortHit;
      results.push({date:sessionDate(session),position,hit,repError,rpeError,repHit,effortHit,heavy:reps<f.repMin&&felt>=f.rpeMin||felt>f.rpeMax&&reps<=f.repMax,light:reps>=f.repMax&&felt<f.rpeMin});
      const whole=series.get(groupKey)||{expected:work.length,checked:0,hit:true};
      whole.checked++;whole.hit&&=hit;series.set(groupKey,whole);
      if(f.shadowAlternative?.weight>0)out.shadowAlternatives++;
    }
    if(!results.length)return out;
    const first=results.filter(x=>x.position===0),full=[...series.values()].filter(x=>x.expected>1&&x.checked===x.expected);
    const percentage=group=>group.length?Math.round(100*group.filter(x=>x.hit).length/group.length):null;
    const mean=key=>results.reduce((a,x)=>a+x[key],0)/results.length,round=x=>Number(x.toFixed(2));
    return {...out,count:results.length,days:new Set(results.map(x=>x.date)).size,firstSetCount:first.length,
      firstSetHit:percentage(first),completeSeriesCount:full.length,completeSeriesHit:percentage(full),
      repMAE:round(results.reduce((a,x)=>a+Math.abs(x.repError),0)/results.length),
      rpeMAE:round(results.reduce((a,x)=>a+Math.abs(x.rpeError),0)/results.length),
      repBias:round(mean('repError')),rpeBias:round(mean('rpeError')),repsHit:round(mean('repHit')*100),effortHit:round(mean('effortHit')*100),
      jointHit:round(results.filter(x=>x.repHit&&x.effortHit).length/results.length*100),
      tooHeavy:results.filter(x=>x.heavy).length,tooLight:results.filter(x=>x.light).length};
  }
  function boundedProgression(weight,previous,p,rebase=false) {
    if(previous==null||weight==null)return {weight,limited:false};
    const inverse=p.loadType==='bodyweight_assisted',harder=inverse?weight<previous:weight>previous;
    const fraction=harder?Math.min(.075,number(p.maxIncreaseFraction)??.05):.10;
    const cap=previous*fraction;
    if(Math.abs(weight-previous)<=cap+1e-6)return {weight,limited:false};
    const limit=previous+Math.sign(weight-previous)*cap;
    const bounded=roundWeight(limit,p,weight>previous?'down':'up');
    return {weight:weight>previous?Math.max(previous,bounded):Math.min(previous,bounded),limited:true};
  }

  // Quarantine an isolated extreme load, never delete the recorded workout.
  // Compare per-day estimates, not the number of repeated sets on one day.
  function suspectLoadRows(e,s,rows,reg){
    const compatible=rows.filter(x=>loadComparable(e,x.exercise,reg,s,x.set)&&method(x.exercise,x.set)==='STANDARD'&&setRole(x.exercise,x.set)==='standard'&&!x.exercise.superGroup&&!unsafeLoadEvidence(x.set)&&!effortConflict(x.set)&&!isLightEvidence(x.session,x.exercise,x.set)&&!x.session.isLoadCalibration);
    const days=new Map();
    for(const x of compatible){
      const day=sessionDate(x.session),v=e1rm(x.exercise,x.set,x.session,reg);
      if(!day||!(v>0)||!(effortRpe(x.set)>=7))continue;
      const list=days.get(day)||[];list.push({x,v});days.set(day,list);
    }
    const ordered=[...days.entries()].sort((a,b)=>b[0].localeCompare(a[0]));
    if(ordered.length<3)return new Set();
    const [day,latest]=ordered[0];
    const older=ordered.slice(1,6).filter(([date])=>Date.parse(day)-Date.parse(date)<=90*86400000);
    if(older.length<2)return new Set();
    const base=median(older.map(([,points])=>median(points.map(p=>p.v))));
    if(!(base>0))return new Set();
    const witnesses=older.filter(([,points])=>Math.abs(median(points.map(p=>p.v))/base-1)<=.15);
    if(witnesses.length<2)return new Set();
    return new Set(latest.filter(p=>p.v>base*1.5).map(p=>p.x.set));
  }
  function validateFinalLoad(value,p,{inverse=false,ceiling=null}={}){
    const w=number(value),min=number(p.min)??0,max=number(p.max)??Infinity;
    if(w==null||w<0||max<min)return {valid:false,weight:w,code:'INVALID_LOAD'};
    const configured=(p.available||[]).map(number).filter(v=>v!=null);
    const available=[...new Set(configured.filter(v=>v>=min&&v<=max))].sort((a,b)=>a-b);
    if(configured.length&&!available.length)return {valid:false,weight:w,code:'NO_VALID_LOAD'};
    const onRack=!available.length||available.some(v=>Math.abs(v-w)<1e-6);
    if(w>=min-1e-6&&w<=max+1e-6&&onRack&&(ceiling==null||(inverse?w>=ceiling-1e-6:w<=ceiling+1e-6)))return {valid:true,weight:w};
    const lower=inverse?Math.max(min,ceiling??min):min,upper=inverse?max:Math.min(max,ceiling??max);
    if(lower>upper)return {valid:false,weight:w,code:'NO_VALID_LOAD'};
    const target=Math.max(lower,Math.min(upper,w));
    const candidate=roundWeight(target,{...p,available},inverse||w<lower?'up':'down');
    const valid=candidate!=null&&candidate>=min-1e-6&&candidate<=max+1e-6&&(!available.length||available.some(v=>Math.abs(v-candidate)<1e-6))&&(ceiling==null||(inverse?candidate>=ceiling-1e-6:candidate<=ceiling+1e-6));
    return {valid,weight:valid?candidate:w,code:valid?'FINAL_LOAD_LIMIT':'NO_VALID_LOAD'};
  }
  function recommendExternal(e, set, session, sessions, reg, overrides = {}, preparedHistory, system=null) {
    const toAdded=system?system.toAdded:value=>fromEstimateLoad(value,e,session,reg);
    const stageLoad=(x,s,cur)=>system?system.totalFor(x,s,cur):loadForEstimate(x,s,cur,reg);
    const stageEstimate=(x,s,cur)=>{
      if(!system)return e1rm(x,s,cur,reg);
      if(unsafeLoadEvidence(s)||s.effortStopReason==='early')return null;
      const weight=stageLoad(x,s,cur),reps=performedReps(x,s),effort=effortRpe(s);
      if(!(weight>0)||!(reps>0)||effortConflict(s))return null;
      return estimateMaxFromSet({...s,w:weight},x)??weight;
    };
    const p = profile(e, reg, overrides);
    if(system&&p.min===0&&p.available?.length&&!p.available.includes(0))p.available=[0,...p.available];
    const
      range = repRange(e, set),
      allHistory = preparedHistory ?? history(e, sessions, reg, {
        userId: session.userId,
        excludeId: session.id,
        before: sessionTime(session)>1e11?sessionTime(session):undefined,
      }),
      activeMethod=method(e,set),
      // Recovery data remain visible in the workout journal, but cannot be
      // the "last workout" used to set next week's working kilograms.
      suspectRows=suspectLoadRows(e,set,allHistory,reg),
      workingHistory=allHistory.filter(x=>!isRecoveryForAutoweight(x.session)&&!suspectRows.has(x.set)),
      strengthRows=activeMethod==='STANDARD'&&setRole(e,set)==='standard'?workingHistory:
        [...workingHistory,...(session.ex||[]).flatMap(ex=>(ex.set||[]).filter(s=>complete(ex,s,reg)).map(s=>({exercise:ex,set:s,session})))],
      // The ordinary movement provides the strength baseline for UNVRSL,
      // SLDR, drop sets and FST-7, regardless of their method label.
      // Exercise identity, equipment, loading mode and technique still match.
      standardRows=activeMethod!=='STANDARD'&&['UNVRSL','SLDR','DS','FST-7'].includes(activeMethod)
        ?workingHistory.filter(x=>loadComparable(e,x.exercise,reg,set,x.set)&&method(x.exercise,x.set)==='STANDARD'&&setRole(x.exercise,x.set)==='standard'&&!x.exercise.superGroup&&!warmup(x.set))
        :[],
      referenceTime=sessionTime(session)>1e11?sessionTime(session):Date.now(),
      standardStrength=standardRows.length?strengthEstimate(e,standardRows,reg,[],set,'STANDARD',referenceTime):null,
      baselineFromStandard=!!(standardStrength?.estimate>0),
      strength=baselineFromStandard?standardStrength:strengthEstimate(e,strengthRows,reg,[],set,activeMethod,referenceTime),
      candidateHistory=workingHistory.filter(x=>isLightEvidence(session,e,set)||!isLightEvidence(x.session,x.exercise,x.set)).filter((x) => method(e,set)==='STANDARD'
        ? loadComparable(e,x.exercise,reg,set,x.set)&&method(x.exercise,x.set)==='STANDARD'
        : comparable(e, x.exercise, reg, set, x.set)),
      candidates=candidateHistory.filter(x=>!unsafeLoadEvidence(x.set)&&!effortConflict(x.set)),
       matchingTask=activeMethod==='STANDARD'&&setRole(e,set)==='standard'
        ?new Set(candidates.filter(x=>setRole(x.exercise,x.set)==='standard'&&sameTarget(e,set,x,session)).map(x=>x.session.id??x.session)):new Set(),
      // Keep every recorded set from a selected session: a missed repetition
      // or unfinished series must not disappear just because one set matched.
      rows=matchingTask.size?candidates.filter(x=>matchingTask.has(x.session.id??x.session)):candidates;
    const ids = [...new Set(rows.map((x) => x.session.id))].slice(0, 5),
      recent = rows.filter((x) => ids.includes(x.session.id));
    const latest = recent.filter((x) => x.session.id === ids[0]);
    const safetyHistory=allHistory.filter(x=>loadComparable(e,x.exercise,reg,set,x.set));
    const latestCompatible=safetyHistory[0]?.session;
    const unsafeRecent=latestCompatible?safetyHistory.filter(x=>x.session===latestCompatible&&unsafeLoadEvidence(x.set)):[];
    const historicalSafetyReview=unsafeRecent.some(x=>x.set.pain||x.set.painReported||x.set.techniqueDangerous);
    const unsafeHistoryOnly=!candidates.length&&candidateHistory.length>0;
    const excludedHistory=workingHistory
      .find(x=>sessionTime(x.session)>sessionTime(latest[0]?.session)&&!loadComparable(e,x.exercise,reg,set,x.set));
    const skippedRecovery=[...new Set(allHistory.filter(x=>isRecoveryForAutoweight(x.session)).map(x=>String(x.session.id||sessionDate(x.session))))];
    const excluded=excludedHistory?(()=>{
      const x=excludedHistory,oldEquipment=equipmentIdentity(x.exercise,x.set),newEquipment=equipmentIdentity(e,set);
      const reason=String(oldEquipment)!==String(newEquipment)?'другое оборудование':loadType(e,reg)!==loadType(x.exercise,reg)?'другой тип нагрузки':method(e,set)!==method(x.exercise,x.set)?'другой метод':phase(e,set)!==phase(x.exercise,x.set)?'другая фаза метода':'другая настройка снаряда';
      return{id:String(x.session.id||''),date:sessionDate(x.session),reason};
    })():null;
    const latestWeights=latest.map((x) => number(x.set.w)).filter((x) => x != null);
    // A standard exercise has one top working load. Back-off sets must not
    // pull its next-session recommendation down to their median.
    const prior=latestWeights.length?(method(e,set)==="STANDARD"?(p.loadType==='bodyweight_assisted'?Math.min(...latestWeights):Math.max(...latestWeights)):median(latestWeights)):null;
    const seed=[set.programW,set.recommendationOriginalWeight,set.launchW,set.plannedW,set.w].map(number).find(x=>x>0)??0;
    const effortBand=effortTarget(e,set,session),targetMin=effortBand.lo,target=effortBand.hi;
    const groups = ids
      .slice(0, 2)
      .map((id) => recent.filter((x) => x.session.id === id));
    const series=seriesEvidence(e,set,session,latest[0]?.session,reg);
    const previousSeries=seriesEvidence(e,set,session,groups[1]?.[0]?.session,reg);
    const calibration=forecastCalibration(e,set,session,rows,reg);
    const effort = (x) => effortRpe(x.set);
    // Each completed workout updates the estimate. The latest one carries most
    // weight; earlier comparable workouts dampen a single unusually good set.
    const top=latest.find(x=>number(x.set.w)===prior),oldReps=top?performedReps(top.exercise,top.set):null,oldRpe=top?effort(top):null;
    const targetReps=(range.lo+range.hi)/2,kind=String(e.type||reg?.resolve(e)?.type||"").toLowerCase();
    const explicitRange=[set.targetRepMin,set.targetRepMax,set.rMin,set.rMax,e.repMin,e.repMax,e.reps].some(v=>v!=null&&String(v).trim()!=="");
    const compound=exerciseKind(e,reg)!=="isolation";
    const bodyLoad=p.loadType==="bodyweight_assisted";
    const currentBodyWeight=number(session.bodyWeight),latestBodyWeight=number(latest[0]?.session.bodyWeight);
    const eligible=method(e,set)==="STANDARD"&&
      ["external_total","machine_stack","per_dumbbell","per_side","bodyweight_added","bodyweight_assisted"].includes(p.loadType)&&
      (system?.estimate>0||strength.points.some(x=>effortRpe(x.set)>=6&&effortRpe(x.set)<=10))&&
      targetReps>=1&&targetReps<=20&&targetMin>=4&&target<=10&&targetMin<=target&&
      (system?.estimate>0||(bodyLoad?currentBodyWeight>0&&latestBodyWeight>0:prior>0));
    const sessionMaxes=strength.points.map(x=>x.value);
    const latestOneRepMax=system?.estimate??strength.latest;
    const stableOneRepMax=system?.estimate??strength.estimate;
    const estimatedOneRepMax=eligible?stableOneRepMax:null;
    const analogous=eligible&&!system?groups.find(g=>{
      const evidence=seriesEvidence(e,set,session,g[0]?.session,reg);
      return evidence?.full&&evidence.effortKnown&&evidence.sameTarget&&evidence.uniform&&evidence.failed===0&&
        !isRecoveryForAutoweight(g[0].session)&&!g[0].session.readinessAdjusted&&
        g.every(x=>(e.tempo||'')===(x.exercise.tempo||'')&&(e.rest||'')===(x.exercise.rest||''));
    }):null;
    const analogousMax=analogous?median(analogous.map(x=>e1rm(x.exercise,x.set,x.session,reg)).filter(x=>x>0)):null;
    const prescriptionMax=estimatedOneRepMax==null?null:analogousMax>0?analogousMax*.7+estimatedOneRepMax*.3:estimatedOneRepMax;
    const curve=eligible&&!system?personalRepCurve(e,set,session,workingHistory,reg,top):{factor:1,k:30,days:0,applied:false};
    const forecastFactor=system?1:calibration.applied?calibration.factor:curve.factor;
    const projectedEffective=prescriptionMax==null?null:prescriptionMax*forecastFactor/(1+(targetReps+10-(targetMin+target)/2)/30);
    const effectivePrior=top?stageLoad(top.exercise,top.set,top.session):prior;
    const projectedRaw=projectedEffective==null?null:toAdded(projectedEffective);
    let projected=projectedEffective!=null&&projectedEffective>=effectivePrior*.72&&projectedEffective<=effectivePrior*1.32?projectedRaw:null;
    // When reps and effort have not changed, increase at most two implement
    // increments. A genuine change from 12 reps to 6 can require a larger jump.
    if(projected!=null&&Math.abs(oldReps-targetReps)<2)
      projected=Math.max(prior-2*p.step,Math.min(prior+2*p.step,projected));
    // A set already inside both target bands is evidence that the current
    // implement load works. A hard top set cannot justify a heavier one.
    if(projected!=null&&oldReps>=range.lo&&oldReps<=range.hi&&oldRpe>=targetMin&&oldRpe<=target)
      projected=p.loadType==="bodyweight_assisted"?Math.min(prior,projected):Math.max(prior,projected);
    if(projected!=null&&oldRpe>target&&oldReps>=range.hi+2)projected=prior;
    if(projected!=null&&oldRpe>target)projected=p.loadType==="bodyweight_assisted"?Math.max(prior,projected):Math.min(prior,projected);
    const lastWorking=latest.filter(x=>number(x.set.w)===prior);
    const lastSet=lastWorking.at(-1);
    const fatigueLimited=projected!=null&&lastWorking.length>=2&&oldReps>=range.lo&&oldReps<=range.hi&&lastSet&&(
      performedReps(lastSet.exercise,lastSet.set)<range.lo||effort(lastSet)>target
    );
    // A single late miss limits progression; it does not lower the next
    // session's starting load. Repeated comparable misses are separate evidence.
    const repeatedFatigue=series?.sameTarget&&series.full&&series.effortKnown&&series.failed>0&&
      previousSeries?.sameTarget&&previousSeries.full&&previousSeries.effortKnown&&previousSeries.failed>0;
    if(fatigueLimited)projected=p.loadType==="bodyweight_assisted"?Math.max(prior,projected):Math.min(prior,projected);
    // The test percentage belongs to test attempts, not every compound or
    // accessory performed during week eight.
    const weekEight=Number(session.w)===8&&!session.programId&&!session.planId&&!session.programName;
    const testAttempt=compound&&setRole(e,set)==='test_attempt';
    const testPreparation=compound&&setRole(e,set)==='test_preparation';
    const isolationTest=setRole(e,set)==='isolation_test';
    const band=((weekEight||session.testWeek)&&!testAttempt)||isolationTest||testPreparation?null:intensityBand(session,e,set),weekMid=band?((band.lo+band.hi)/2):null;
    // Existing programme percentages remain based on e1RM. A separate
    // explicitly opted-in TM basis is allowed only on regular working weeks.
    // Peak/test attempts ALWAYS use actual current e1RM, never discounted TM.
    const percentageBasis=session.percentageBasis==='trainingMax'&&
      !weekEight&&!session.testWeek&&!session.weeklyLoadProfile?.test&&!(system&&band?.lo>=.9)?'trainingMax':'e1RM';
    const loadOneRepMax=percentageBasis==='trainingMax'?(system?.trainingMax??strength.trainingMax??stableOneRepMax):stableOneRepMax;
    const weeklyRaw=loadOneRepMax!=null&&weekMid!=null?toAdded(loadOneRepMax*weekMid):null;
    const weeklyCorridor=loadOneRepMax!=null&&band?{min:toAdded(loadOneRepMax*band.lo),max:toAdded(loadOneRepMax*band.hi)}:null;
    let weeklyApplied=false;
    if(compound&&weeklyRaw!=null&&projected==null&&band.hi<=.70&&targetMin<6){
      projected=weeklyRaw;weeklyApplied=true;
    }else if(compound&&weeklyRaw!=null&&projected==null&&seed===0&&prior>0&&!explicitRange){
      projected=weeklyRaw;weeklyApplied=true;
    }else if(projected!=null&&weeklyCorridor&&projected>=weeklyCorridor.min-p.step&&projected<=weeklyCorridor.max+p.step){
      projected=Math.max(weeklyCorridor.min,Math.min(weeklyCorridor.max,projected));weeklyApplied=true;
    }
    const prescription=validatePrescription({sets:1,pct:band?[band.lo*100,band.hi*100]:[0,100],reps:[range.lo,range.hi],rpe:[targetMin,target]});
    const corridor=loadOneRepMax>0&&prescription.corridor?prescription.corridor.map(x=>toAdded(loadOneRepMax*x/100)):null;
    // A new 90%+ prescription is a fresh intensity target, not a 5% step
    // from the last high-rep working load. Stage loads use the robust mean e1RM.
    const highIntensityWeek=!!band&&band.lo>=.9;
    const legacyTestWeek=Number(session.programWeekNumber??session.w)===8&&
      (weekEight||session.testWeek||session.weeklyLoadProfile?.test);
    const peakRebase=eligible&&method(e,set)==='STANDARD'&&setRole(e,set)==='standard'&&
      (highIntensityWeek||legacyTestWeek&&range.lo>=1&&range.hi<=3&&targetMin>=8.5)&&
      stableOneRepMax>0&&!!corridor&&corridor.every(x=>x!=null);
    if(eligible&&corridor&&corridor.every(x=>x!=null)){
      const role=session.dayRole||session.role||'Middle',position=role==='Heavy'?.85:role==='Light'?.15:.5;
      projected=Math.max(corridor[0],Math.min(corridor[1],(corridor[0]+(corridor[1]-corridor[0])*position)*forecastFactor));
      weeklyApplied=!!band&&prescription.valid;
    }
    // A low-intensity set cannot redefine the programme 1RM. When the
    // prescribed repetitions change, its completed reps/RPE may inform only
    // the task-specific weight forecast. The usual 5% progression guard is
    // enforced later, so this never becomes a rolling strength observation.
    const changedRepTask=!!top&&!sameTarget(e,set,top,session);
    const taskOnlyMax=top&&oldRpe>=7&&oldRpe<=10?e1rm(top.exercise,top.set,top.session,reg):null;
    const safeTaskRebase=projected==null&&strength.estimate==null&&taskOnlyMax>0&&
      prior>0&&changedRepTask&&oldReps>range.hi&&targetReps<oldReps&&targetReps<=10&&
      compound&&activeMethod==='STANDARD'&&!weekEight&&!session.testWeek&&
      !session.weeklyLoadProfile?.test;
    if(safeTaskRebase){
      const taskReps=(targetMin+target)/2,taskDenominator=1+(targetReps+10-taskReps)/30;
      const taskLoad=fromEstimateLoad(taskOnlyMax*calibration.factor/taskDenominator,e,session,reg);
      if(taskLoad!=null)projected=taskLoad;
    }
    const reference=projected??prior;
    const changedRepBand=top?!sameTarget(e,set,top,session):false;
    let anomalous=!set.weightMode&&e.programWeightMode!=='adaptive'&&seed>0&&reference>0&&Math.abs(seed-reference)>Math.max(2*p.step,seed*(projected!=null&&changedRepBand?.25:.1));
    if(seed===prior&&series?.full&&series.effortKnown)anomalous=false;
    // Week eight offers an updated weight for every base exercise with
    // comparable history. A stale prescribed seed is not a reason to hide it.
    if(weekEight&&compound&&projected!=null&&ids.length)anomalous=false;
    let raw=anomalous?seed:(projected??prior??seed??0),
      reason = "Недостаточно сопоставимой истории: текущий вес сохранён",
      action = projected!=null&&!anomalous&&Math.abs(projected-prior)>=p.step/2?"range_adjust":"hold";
    const effortKnown = recent.filter((x) => effort(x) != null).length;
    const strong=groups.length>=2&&groups.every(g=>g.length>0&&g.every(x=>effort(x)!=null&&effort(x)<=target)&&g.every(x=>performedReps(x.exercise,x.set)>=range.hi))&&
      (!series||(series.full&&previousSeries?.full));
    const weak =
      latest.length > 0 &&
      latest.every(x=>performedReps(x.exercise,x.set)<range.lo&&effort(x)!=null&&effort(x)>target);
    // One bad session may reflect fatigue, not lost strength. Ask for a
    // second comparable full, effort-recorded failure before decreasing the
    // NEXT session's ordinary starting load. Live set adjustments are separate.
    const repeatedWeak=weak&&groups.length>=2&&groups.slice(0,2).every((group,i)=>{
      const proof=i===0?series:previousSeries;
      return proof?.full&&proof.effortKnown&&proof.sameTarget&&group.length>0&&
        group.every(x=>performedReps(x.exercise,x.set)<range.lo&&effort(x)>target);
    });
    if(strong&&projected!=null&&projected<=prior+p.step/2&&!anomalous){projected=null;raw=prior;action="hold"}
    if(ids.length){
      reason=anomalous?`План ${seed} кг далеко от ${projected!=null?`оценки для нового диапазона ${Number(projected.toFixed(1))}`:`прошлой рабочей нагрузки ${prior}`} кг: нужна ручная проверка`:safeTaskRebase?`Предыдущий подход ${prior} кг × ${oldReps} при RPE ${oldRpe}. Диапазон повторений изменился: ориентир ${Number(projected.toFixed(1))} кг рассчитан только для нового задания, а прибавка ограничивается стандартным лимитом. Подход низкой интенсивности не изменяет актуальный 1ПМ`:projected!=null?`Последний лучший сет ${prior} кг × ${oldReps} при RPE ${oldRpe}; его 1ПМ ≈ ${Number(latestOneRepMax.toFixed(1))} кг. Оценка по ${strength.setCount} подходам из ${strength.sessionCount} тренировок ≈ ${Number(stableOneRepMax.toFixed(1))} кг; для ${range.lo}–${range.hi} повторений при RPE ${targetMin}–${target} ориентир ${Number(projected.toFixed(1))} кг${weeklyApplied?` с учётом недели ${Number((band.lo*100).toFixed(1))}–${Number((band.hi*100).toFixed(1))}%`:""}`:"Сохранить вес последнего тяжёлого рабочего сета";
      if(fatigueLimited&&!anomalous)reason+=`. Последний из ${lastWorking.length} подходов вышел за диапазон: повышение ограничено; коррекция сегодня считается отдельно`;
      if(action==="hold"&&projected!=null&&!anomalous)reason=`Повторы в целевом диапазоне: сохранить вес. ${reason}`;
      if (strong&&!anomalous&&projected==null) {
        action = "up";
        reason =
          "В двух последних тренировках достигнута верхняя граница повторений";
        raw = p.available?.length
          ? moveWeight(raw, p.loadType === "bodyweight_assisted" ? -1 : 1, p)
          : raw + (p.loadType === "bodyweight_assisted" ? -1 : 1) * p.step;
      } else if (repeatedWeak&&!anomalous&&projected==null) {
        action = "down";
        reason =
          "Последние рабочие подходы ниже диапазона или тяжелее целевого RPE";
        raw = p.available?.length
          ? moveWeight(raw, p.loadType === "bodyweight_assisted" ? 1 : -1, p)
          : raw + (p.loadType === "bodyweight_assisted" ? 1 : -1) * p.step;
      }
    }
    if(method(e,set)!=="STANDARD"&&strong&&!anomalous){raw=prior??raw;action="hold";reason="Метод оценивается целиком: отдельные стадии не повышаются"}
    if (p.loadType === "bodyweight_only" || p.loadType === "repetitions_only") {
      raw = 0;
      action = "reps";
      reason = strong
        ? "Верх диапазона достигнут: можно выбрать вариант с дополнительным весом"
        : "Сначала увеличивай повторы в заданном диапазоне";
    }
    const deload = isRecoveryForAutoweight(session);
    if (
      prior != null &&
      deload && !anomalous &&
      !["bodyweight_only", "repetitions_only"].includes(p.loadType)
    ) {
      raw = projected!=null ? projected : weeklyRaw!=null ? weeklyRaw :
        p.loadType === "bodyweight_assisted" ? prior + p.step : (projected??prior) * 0.925;
      if(weeklyRaw!=null)weeklyApplied=true;
      reason = "Разгрузочная неделя";
      action = "down";
    }
    if (ids.length >= 2 && prior != null && !deload && !anomalous && projected==null) {
      const cap = p.step * (p.maxChangeSteps || 1);
      raw = Math.min(prior + cap, Math.max(0, prior - cap, raw));
    }
    let trend =
      anomalous||ids.length < 2
        ? "insufficient"
        : strong
          ? "progress"
          : weak
            ? "regress"
            : "stable";
    if (ids.length >= 3 && action === "hold" && !anomalous) {
      const scores = ids.slice(0,3).map((id) => {
        const a = recent.filter((x) => x.session.id === id);
        return [
          median(a.map((x) => number(x.set.w) || 0)),
          median(a.map((x) => performedReps(x.exercise,x.set) || 0)),
          median(a.map(effort).filter(x=>x!=null)),
        ].join(":");
      });
      if (new Set(scores).size === 1) {
        trend = "plateau";
        reason =
          "Три сопоставимые тренировки без прироста: сохранить вес и проверить восстановление";
      }
    }
    const currentRows = [];
    let unsafeToday=false;
    if (!session.ended) {
      let stop = false;
      for (const ex of session.ex || []) {
        for (const s of ex.set || []) {
          if (s === set) {
            stop = true;
            break;
          }
          if(s.ok&&!s.skipped&&loadComparable(e,ex,reg,set,s)&&(s.pain||s.painReported||s.techniqueDangerous))unsafeToday=true;
          if ((complete(ex, s, reg)||(s.ok&&performedReps(ex,s)===0&&(setRole(ex,s)==="test_attempt"||s.failedAttempt===true))) && comparable(e, ex, reg, set, s))
            currentRows.push({ exercise: ex, set: s });
        }
        if (stop) break;
      }
    }
    const lastToday = currentRows.at(-1);
    let nextSetSuggestion=null;
    if (
      lastToday && method(e,set)==="STANDARD" && !testAttempt && !isolationTest && setRole(e,set)!=="backoff" &&
      !["time", "distance", "bodyweight_only", "repetitions_only"].includes(
        p.loadType,
      )
    ) {
      const used = number(lastToday.set.w);
      if (used != null) nextSetSuggestion=setDecision(e,lastToday.set,session,p,set);
    }

    let testWeekSuggestion=false,stagePercentageBase=null;
    const backoff=setRole(e,set)==="backoff";
    let backoffPreview=false;
    let backoffPending=false;
    if(backoff){
      const completedTest=currentRows.filter(x=>!unsafeLoadEvidence(x.set)&&!effortConflict(x.set)&&
        ['test_attempt','isolation_test'].includes(setRole(x.exercise,x.set))&&
        performedReps(x.exercise,x.set)>0&&!x.set.techniqueFailed);
      // The volume block is based on a RECORDED result, never a preview
      // or the prescribed weight of a still-incomplete maximal attempt.
      const achieved=completedTest.map(x=>{
        const reps=performedReps(x.exercise,x.set);
        return setRole(x.exercise,x.set)==='isolation_test'||reps===1
          ?stageLoad(x.exercise,x.set,session):
          stageEstimate(x.exercise,x.set,session);
      }).filter(v=>v>0);
      const best=achieved.length?Math.max(...achieved):null;
      if(best>0){
        const fraction=number(set.backoffPercent)!=null?Math.max(.1,Math.min(1,number(set.backoffPercent)/100)):/70%/.test(String(e.n||''))?.70:.80;
        if(system)stagePercentageBase={load:best,label:'результата проходки',ceiling:best*fraction};
        const proposed=toAdded(best*fraction);
        const repCap=stableOneRepMax>0?toAdded(stableOneRepMax/(1+(targetReps+10-(targetMin+target)/2)/30)):null;
        const inverse=p.loadType==='bodyweight_assisted';
        const effective=repCap==null?proposed:inverse?Math.max(proposed,repCap):Math.min(proposed,repCap);
        const suggested=roundWeight(effective,p,inverse?'up':'down');
        if(suggested!=null&&suggested>=0){
          raw=suggested;projected=suggested;anomalous=false;nextSetSuggestion=null;testWeekSuggestion=true;
          action="backoff";
          reason=`Объём после проходки: ${Math.round(fraction*100)}% от подтверждённого результата ${Number(best.toFixed(1))} кг${system?' полной нагрузки':''}. ${range.lo}–${range.hi} повторений, RPE ${targetMin}–${target}. Вес округлён по оборудованию`;
        }
      }else{
        raw=0;projected=null;anomalous=false;nextSetSuggestion=null;backoffPending=true;
        action='await_test';reason='Выполни и отметь контрольную попытку: после записи повторений рассчитаются два объёмных подхода';
      }
    }
    if(backoff){
      const previousBackoff=currentRows.filter(x=>setRole(x.exercise,x.set)==='backoff').at(-1);
      if(previousBackoff&&!backoffPending){
        nextSetSuggestion=setDecision(e,previousBackoff.set,session,p,set);
        if(system&&nextSetSuggestion.weight>raw)nextSetSuggestion={...nextSetSuggestion,weight:raw,action:'hold',
          reason:'Сохранён предел нагрузки, рассчитанный от результата проходки'};
        raw=nextSetSuggestion.weight;anomalous=false;
      }
    }
    if(testPreparation){
      // Preparatory sets deliberately use different submaximal loads. They
      // never count as maximal evidence or force an increase past a failed set.
      const stages=(e.set||[]).filter(s=>setRole(e,s)==='test_preparation');
      const index=Math.max(0,stages.indexOf(set));
      const band=system?intensityBand({}, {},set):null;
      const fraction=system&&band?(band.lo+band.hi)/2:stages.length<=1?.85:.825+(.90-.825)*index/(stages.length-1);
      const suggested=stableOneRepMax>0?roundWeight(toAdded(stableOneRepMax*fraction),p,'down'):null;
      if(system&&stableOneRepMax>0)stagePercentageBase={load:stableOneRepMax,label:'1ПМ'};
      if(suggested!=null){
        raw=suggested;projected=suggested;anomalous=false;nextSetSuggestion=null;testWeekSuggestion=true;
        action='test_preparation';
        reason=`Подготовка ${index+1}/${stages.length}: ${Math.round(fraction*1000)/10}% от среднего расчётного 1ПМ ${Number(stableOneRepMax.toFixed(1))} кг; подход не является максимальной попыткой`;
      }
    }
    if(testAttempt){
      const previousTest=currentRows.filter(x=>setRole(x.exercise,x.set)==="test_attempt").at(-1);
      const todayReps=previousTest?performedReps(previousTest.exercise,previousTest.set):null;
      const todayWeight=number(previousTest?.set?.w);
      const todayMax=previousTest?stageEstimate(previousTest.exercise,previousTest.set,session):null;
      const referenceMax=system?Math.max(todayMax??0,stableOneRepMax??0):todayMax??stableOneRepMax;
      if(system&&referenceMax>0)stagePercentageBase={load:referenceMax,label:'1ПМ'};
      if(referenceMax>0&&["external_total","machine_stack","per_dumbbell","per_side","bodyweight_added","bodyweight_assisted"].includes(p.loadType)){
        const name=String(e.n||"");
        const attempt=number(set.attempt??set.attemptNumber)??Number(name.match(/попытка\s*(\d+)/i)?.[1]||0);
        const stageFraction=[.5,.75,1][Math.min(2,Math.max(0,attempt-1))];
        const factor=system&&band?band.lo+(band.hi-band.lo)*stageFraction:
          range.lo>=5?.85:range.lo>=2?.925:attempt>0&&band?band.lo+(band.hi-band.lo)*stageFraction:attempt===1?.95:attempt===2?.975:attempt>=3?1:.975;
        let suggested=roundWeight(toAdded(referenceMax*factor),p,"down");
        if(previousTest){
          const used=number(previousTest.set.w),felt=effortRpe(previousTest.set);
          if(used>0||system&&used===0){
            if((felt!=null&&felt>=9.5)||todayReps===0)suggested=p.loadType==='bodyweight_assisted'?Math.max(suggested,used):Math.min(suggested,used);
            else {
              const futureStages=Math.max(0,attempt-(number(previousTest.set.attemptNumber)||1)-1);
              const increments=(felt==null?1:felt<=7?3:felt<=8?2:1)+futureStages;
              if(system){
                // For a percentage-based attempt keep the calculated ceiling.
                // If the last attempt was easy, allow at most one available step.
                const step=moveWeight(used,1,p);
                suggested=Math.min(suggested,felt==null?used:step);
              }else{
                suggested=used;for(let i=0;i<increments;i++)suggested=moveWeight(suggested,p.loadType==='bodyweight_assisted'?-1:1,p);
              }
            }
          }
        }
        if(suggested>0||system&&suggested===0){
          raw=suggested;projected=suggested;anomalous=false;nextSetSuggestion=null;testWeekSuggestion=true;
          action=previousTest&&(effortRpe(previousTest.set)>=9.5||todayReps===0)?"stop":"test_attempt";
          reason=`Тест: оценка 1ПМ ≈ ${Number(referenceMax.toFixed(1))} кг; ${Math.round(factor*1000)/10}% с округлением по шагу ${p.step} кг${previousTest?". Учтена выполненная попытка":""}. Следующую попытку выполняй только после оценки предыдущей`;
        }
      }
    }
    if(isolationTest){
      const previous=currentRows.filter(x=>setRole(x.exercise,x.set)==='isolation_test').at(-1);
      const workingMax=strength.estimate>0?fromEstimateLoad(strength.estimate/(1+(targetReps+10-target)/30),e,session,reg):seed;
      const fraction=[.9,.95,1][Math.min(2,Math.max(0,(number(set.attemptNumber)||1)-1))];
      raw=roundWeight(workingMax*fraction,p,'down');
      action='isolation_test';reason='Проверка рабочего веса в заданном диапазоне повторений; процент от рабочего веса, а не от 1ПМ';
      if(previous){const decision=setDecision(e,previous.set,session,p,set);raw=decision.weight;reason=decision.reason;if(effortRpe(previous.set)>=9.5||performedReps(previous.exercise,previous.set)===0)action='stop';}
      projected=raw;anomalous=false;nextSetSuggestion=null;testWeekSuggestion=true;
    }
    if(testAttempt&&currentRows.some(x=>setRole(x.exercise,x.set)==='test_attempt'&&performedReps(x.exercise,x.set)===0))action='stop';
    if(action==='stop')reason='Тест завершён: предыдущая попытка достигла RPE 9,5–10. Перейди к back-off';
    const methodRec=methodPrescription(e,set,session,allHistory.filter(x=>!suspectRows.has(x.set)&&!effortConflict(x.set)),reg,p,strength,baselineFromStandard||!!system&&!system.stageEvidence,system);
    if(methodRec) {
      raw=methodRec.weight;projected=methodRec.raw;anomalous=false;
      reason=methodRec.reason+(baselineFromStandard?'; исходная сила рассчитана по обычным подходам этого упражнения':'');action='method';
      for(const id of methodRec.sessionIds)if(!ids.includes(id))ids.push(id);
      if(methodRec.live)nextSetSuggestion={weight:methodRec.weight,action:'method',reason:methodRec.reason};
    }
    const ordinary=method(e,set)==='STANDARD'&&!testAttempt&&!testPreparation&&!isolationTest&&!backoff;
    const reasonCodes=[];
    let repetitionGoal=null;
    if(ordinary&&prior!=null&&!anomalous&&!deload){
      if(weak&&!changedRepBand&&!band){
        if(repeatedWeak){
          // Two genuine failures justify one equipment step, not an abrupt
          // 10% downgrade derived from a noisy low-day e1RM.
          raw=moveWeight(prior,p.loadType==='bodyweight_assisted'?1:-1,p);
          action='down';reasonCodes.push('REPEATED_WEAK_SERIES');
          reason='Две полные сопоставимые тренировки ниже цели: снизить стартовый вес на один доступный шаг';
        }else{
          raw=prior;action='hold';trend='insufficient';reasonCodes.push('UNCONFIRMED_DECLINE');
          reason='Один недобор повторений при повышенном RPE: вес следующей тренировки сохранён; проверь восстановление';
        }
      }else if(series&&!series.full){
        raw=prior;action='hold';trend='insufficient';reasonCodes.push('INCOMPLETE_SERIES');
        reason='Серия записана не полностью или содержит меньше подходов, чем новое задание: рабочий вес сохранён';
      }else if(series&&!changedRepBand&&!series.effortKnown){
        raw=prior;action='hold';reasonCodes.push('MISSING_SERIES_EFFORT');
        reason='Не для всех подходов указано усилие: повышение отложено, рабочий вес сохранён';
      }else if(fatigueLimited||(series?.sameTarget&&series.failed>0&&!weak)){
        raw=repeatedFatigue?moveWeight(prior,p.loadType==='bodyweight_assisted'?1:-1,p):prior;
        action=repeatedFatigue?'down':'hold';reasonCodes.push(repeatedFatigue?'REPEATED_SERIES_MISS':'SERIES_MISS');
        reason=repeatedFatigue?'Две сопоставимые полные серии с недобором: уменьшить стартовый вес на один шаг':
          'Поздние подходы вышли за цель: сохранить стартовый вес; сегодняшняя коррекция рассчитывается отдельно';
      }else if(series?.sameTarget&&series.uniform&&series.easier){
        raw=moveWeight(prior,p.loadType==='bodyweight_assisted'?-1:1,p);action='up';reasonCodes.push('EASY_SERIES');reason='Полная серия выполнена легче цели: увеличить на один доступный шаг';
      }else if(series?.sameTarget&&series.uniform&&series.allInRange&&!series.easier){
        raw=prior;action='hold';reasonCodes.push('SERIES_ON_TARGET');
        repetitionGoal=series.reps.some(r=>r<range.hi)?series.reps.reduce((n,r)=>n+r,0)+1:null;
        reason=repetitionGoal!=null?'Серия выполнена в целевом усилии: оставить вес, попробовать добавить одно повторение суммарно':
          'Серия соответствует заданию: сохранить вес и целевое усилие';
      }
      if(oldReps>=range.lo&&oldRpe>target&&!weak){raw=prior;action='hold';reason='Минимум повторений выполнен, но тяжело: сохранить вес';}
      if(oldRpe==null&&effortKnown>0&&!changedRepBand){raw=prior;action='hold';reason='Последнее усилие не указано: сохранить вес, оценка силы использует прошлую историю';}
      if(trend==='plateau')reason+='; три сопоставимые тренировки без прироста';
      if(changedRepBand)reasonCodes.push('TARGET_REBASE');
      if(calibration.applied)reason+=`; поправка по прошлым прогнозам ${Math.round((calibration.factor-1)*1000)/10}%`;
      else if(curve.applied)reason+=`; персональная кривая нагрузки, проверена на ${curve.validationDays} последующих тренировках`;
    }
    if(ordinary&&p.correctionPolicy&&!p.correctionPolicy.blocked&&policyContext(e,set,session)&&prior!=null&&!anomalous&&!changedRepBand&&series?.sameTarget){
      if(series.full&&series.uniform&&series.effortKnown&&series.completed>=2&&series.mastered){
        const allVeryEasy=latest.every(x=>effortRpe(x.set)<=targetMin-2);
        const decision=LoadPolicies.select(prior,p,allVeryEasy?'L2':'L1',session);
        raw=decision.weight;action=decision.action;reason=decision.reason;reasonCodes.push('INDIVIDUAL_SERIES_POLICY');
      }else if(repeatedFatigue){
        const decision=LoadPolicies.select(prior,p,'H1',session);raw=decision.weight;action=decision.action;reason=decision.reason;reasonCodes.push('INDIVIDUAL_SERIES_POLICY');
      }else {raw=prior;action='hold';reason='Сначала заверши всю сопоставимую серию на верхней границе повторов';}
    }
    // The completed series informs strength, but cannot replace this week's target.
    const weeklyCalculated=ordinary&&eligible&&weeklyApplied&&weeklyRaw!=null&&!peakRebase;
    // A changed task is a new prescription, not an ordinary increase/decrease.
    // Require independently established strength before bypassing progression guards.
    const ageOfStrength=sessionTime(session)-sessionTime(strength.source?.session);
    const freshStrength=!(sessionTime(session)>1e11&&ageOfStrength>60*86400000);
    const oldBand=top?intensityBand(top.session,top.exercise,top.set):null;
    const knownTaskChange=!!top&&(explicitRepTarget(top.exercise,top.set)||
      !!(session.dayRole&&top.session.dayRole&&session.dayRole!==top.session.dayRole)||
      !!(band&&oldBand&&(Math.abs(band.lo-oldBand.lo)>.001||Math.abs(band.hi-oldBand.hi)>.001)));
    const robustRebase=ordinary&&eligible&&!strength.provisional&&strength.currentSessionCount>=2&&freshStrength&&knownTaskChange&&
      changedRepBand&&projected!=null&&!weeklyCalculated&&!peakRebase&&!anomalous;
    const lightPrescription=ordinary&&!!band&&band.hi<=.70&&!peakRebase;
    const lightCap=lightPrescription&&loadOneRepMax>0?toAdded(loadOneRepMax*band.hi):null;
    const inverseLoad=p.loadType==='bodyweight_assisted';
    if(robustRebase){
      raw=projected;action='range_adjust';repetitionGoal=null;
      reasonCodes.push('TASK_REBASE');
      reason='Новое задание: вес рассчитан по устойчивой оценке силы и целевым повторам/RPE без лимита обычной прогрессии';
    }
    if(peakRebase){
      const stages=(e.set||[]).filter(s=>setRole(e,s)==='standard');
      const index=Math.max(0,stages.indexOf(set)),position=stages.length<=1?.5:.10+.80*index/(stages.length-1);
      const low=Math.min(...corridor),high=Math.max(...corridor);
      const estimate=p.loadType==='bodyweight_assisted'?high-(high-low)*position:low+(high-low)*position;
      raw=roundWeight(estimate,p,'nearest');
      const previous=currentRows.filter(x=>setRole(x.exercise,x.set)==='standard'&&loadComparable(e,x.exercise,reg,set,x.set)).at(-1);
      if(previous){
        const used=number(previous.set.w),felt=effortRpe(previous.set);
        if(used!=null&&(performedReps(previous.exercise,previous.set)<range.lo||felt!=null&&felt>=9.5)){
          const failure=performedReps(previous.exercise,previous.set)<range.lo;
          raw=p.loadType==='bodyweight_assisted'?Math.max(raw,failure?moveWeight(used,1,p):used):Math.min(raw,failure?moveWeight(used,-1,p):used);
        }
      }
      projected=raw;anomalous=false;nextSetSuggestion=null;
      action='range_adjust';reasonCodes.length=0;reasonCodes.push('PEAK_REBASE');
      reason=`Проходка ${index+1}/${stages.length}: расчёт от среднего 1ПМ ${Number(stableOneRepMax.toFixed(1))} кг в коридоре повторов и RPE/RIR, без ограничения прибавки от старых многоповторных подходов`;
      if(previous&&raw<=number(previous.set.w))reason+='; учтён предыдущий тяжёлый подход, автоматическое повышение остановлено';
    }
    if(weeklyCalculated){
      const lo=Math.min(...corridor),hi=Math.max(...corridor);
      const constrained=weeklyRaw<lo-p.step/2||weeklyRaw>hi+p.step/2;
      raw=constrained?Math.max(lo,Math.min(hi,weeklyRaw)):weeklyRaw;
      anomalous=false;reasonCodes.length=0;
      action='range_adjust';reason=constrained?'Недельный процент скорректирован по совместимому коридору повторов и RPE':'Среднее недельного диапазона округлено до ближайшего доступного веса';
      if(constrained)reasonCodes.push('WEEKLY_EFFORT_CLAMP');
    }
    if(lightPrescription&&weeklyRaw!=null&&eligible&&!anomalous){
      raw=weeklyRaw;action='range_adjust';repetitionGoal=null;reasonCodes.push('LIGHT_PRESCRIPTION');
      reason='Лёгкая нагрузка по заданному проценту: высокий запас повторений допустим';
    }
    const wellbeingFactor=number(session.wellbeing?.factor)!=null?Math.max(.9,Math.min(1,number(session.wellbeing.factor))):session.trainingReadinessDone&&session.readinessAdjusted
      ?Math.min(1,Math.max(.9,number(session.readiness?.factor)??1)):1;
    const hasActual=(session.ex||[]).some(ex=>(ex.set||[]).some(s=>complete(ex,s,reg)&&loadComparable(e,ex,reg,set,s)));
    const returnPlan=returnToTraining(e,set,session,allHistory.filter(x=>!suspectRows.has(x.set)),reg);
    const returnApplied=returnPlan.active&&!hasActual&&!anomalous&&!backoffPreview&&raw>0&&ordinary&&!deload&&!peakRebase;
    const wellbeingApplied=wellbeingFactor!==1&&!hasActual&&!anomalous&&!backoffPreview&&raw>0;
    const unadjustedWeight=raw;
    if(wellbeingApplied||returnApplied){
      const factor=Math.min(wellbeingApplied?wellbeingFactor:1,returnApplied?returnPlan.factor:1);
      const effective=stageLoad(e,{w:raw},session);
      const adjusted=effective!=null?toAdded(effective*factor):null;
      if(adjusted!=null){
        raw=roundWeight(adjusted,p,p.loadType==='bodyweight_assisted'?'up':'down');
        if(wellbeingApplied)reason+='; учтено самочувствие перед первым подходом';
        if(returnApplied){reasonCodes.push('RETURN_TO_TRAINING');reason+='; после длительного перерыва предложен консервативный старт, 1ПМ не изменён'}
      }
    }
    let conflict=weeklyCorridor && !weeklyApplied && !testWeekSuggestion && !methodRec &&
      (raw<Math.min(weeklyCorridor.min,weeklyCorridor.max)-p.step||raw>Math.max(weeklyCorridor.min,weeklyCorridor.max)+p.step)
      ? 'Процент недели расходится с повторами и целевым усилием; вес подобран по повторам и RPE/RIR' : null;
    if(conflict)reason+=`. ${conflict}`;
    let weight=(ids.length||testWeekSuggestion)&&!anomalous?roundWeight(raw,p,ids.length===1&&projected==null?"down":undefined):raw;
    if(ordinary&&!wellbeingApplied&&!returnApplied&&!weeklyCalculated&&!peakRebase&&!anomalous&&!deload&&!robustRebase&&!(lightPrescription&&weeklyRaw!=null&&eligible)&&prior!=null&&!reasonCodes.includes('INDIVIDUAL_SERIES_POLICY')){
      const bounded=boundedProgression(weight,prior,p,changedRepBand);
      if(bounded.limited){weight=bounded.weight;reasonCodes.push('STEP_LIMIT');reason+='; прибавка ограничена доступным шагом и размером изменения';}
      // A rounded sub-step estimate is not itself evidence of progression.
      if(!wellbeingApplied&&!strong&&!changedRepBand&&!series?.easier&&Math.abs(raw-prior)<p.step*.5){weight=prior;}
      if(weight===prior&&action!=='reps')action='hold';
    }
    if(ordinary&&nextSetSuggestion&&nextSetSuggestion.policyVersion!==541&&!nextSetSuggestion.safetyOverride){
      const bounded=boundedProgression(nextSetSuggestion.weight,number(lastToday?.set.w),p);
      if(bounded.limited){nextSetSuggestion={...nextSetSuggestion,weight:bounded.weight,action:bounded.weight===number(lastToday.set.w)?'hold':nextSetSuggestion.action,
        reason:nextSetSuggestion.reason+'; прибавка ограничена шагом оборудования'};reasonCodes.push('NEXT_SET_STEP_LIMIT');}
    }
    if(weeklyCalculated){
      // Equipment increments may not fit the narrow percentage/effort intersection.
      // Round the weekly midpoint instead of rejecting a usable adjacent load.
      weight=roundWeight(nextSetSuggestion?.policyVersion===541&&!nextSetSuggestion?.safetyOverride?raw:nextSetSuggestion?.weight??raw,p,'nearest');
      if(weight!==prior)repetitionGoal=null;
      if(nextSetSuggestion&&nextSetSuggestion.policyVersion!==541)nextSetSuggestion={...nextSetSuggestion,weight};
      const roundedOutsideBand=weeklyCorridor&&
        (weight<Math.min(weeklyCorridor.min,weeklyCorridor.max)-1e-6||weight>Math.max(weeklyCorridor.min,weeklyCorridor.max)+1e-6);
      conflict=roundedOutsideBand?'Доступный шаг оборудования выводит вес за недельный диапазон: проверь подход и фактическое усилие':null;
      if(conflict)reason+='; '+conflict;
      reasonCodes.push('WEEKLY_CALCULATED_WEIGHT');
      if(!nextSetSuggestion)action='range_adjust';
    }
    // Keep an explicit light percentage ceiling even for live individual
    // policies and equipment rounding. If no suitable load exists, require
    // manual review instead of silently exceeding the planned intensity.
    let lightEquipmentConflict=false;
    if(lightCap!=null&&eligible&&!anomalous){
      const easierLimit=roundWeight(lightCap,p,inverseLoad?'up':'down');
      const exceeds=v=>v!=null&&(inverseLoad?v<lightCap-1e-6:v>lightCap+1e-6);
      if(exceeds(easierLimit))lightEquipmentConflict=true;
      const clamp=v=>exceeds(v)?easierLimit:v;
      weight=clamp(weight);
      if(nextSetSuggestion&&nextSetSuggestion.weight!=null){
        const adjusted=clamp(nextSetSuggestion.weight);
        nextSetSuggestion={...nextSetSuggestion,weight:adjusted,
          ...(adjusted!==nextSetSuggestion.weight?{action:adjusted===number(lastToday?.set.w)?'hold':inverseLoad?(adjusted<number(lastToday?.set.w)?'up':'down'):(adjusted>number(lastToday?.set.w)?'up':'down'),reason:nextSetSuggestion.reason+'; сохранён предел лёгкой нагрузки'}:{})};
      }
      conflict=lightEquipmentConflict?'Нет доступного веса в пределах лёгкой нагрузки: выбери оборудование или вес вручную':null;
      if(lightEquipmentConflict)reason+='; '+conflict;
    }
    if(deload&&ordinary&&setRole(e,set)==='standard'&&nextSetSuggestion?.action==='up'){
      const used=number(lastToday?.set.w);
      if(used!=null){
        const planned=nextSetSuggestion.weight;
        const held=inverseLoad?Math.max(used,planned):Math.min(used,planned);
        nextSetSuggestion={...nextSetSuggestion,weight:held,action:'hold',reason:'Разгрузка: следующий подход с прежней или более лёгкой нагрузкой'};
        if(weeklyCalculated)weight=inverseLoad?Math.max(weight,held):Math.min(weight,held);
        reasonCodes.push('DELOAD_HOLD');
      }
    }
    if(ordinary&&!lightPrescription&&!weeklyCalculated&&!peakRebase&&corridor&&weight!=null&&(weight<Math.min(...corridor)-p.step/2||weight>Math.max(...corridor)+p.step/2)){conflict='Лимит коррекции или сохранённый рабочий вес выходит за расчётный коридор: проверь цель по повторам и усилию';if(!reason.includes(conflict))reason+='. '+conflict;}
    const requiresEffort=ordinary&&!peakRebase&&ids.length>0&&effortKnown===0&&(!lastToday||effortRpe(lastToday.set)==null)&&!nextSetSuggestion?.safetyOverride;
    if(requiresEffort){
      const boundedEffort=nextSetSuggestion?.reasonCode==='EFFORT_LOWER_BOUND';
      weight=boundedEffort?nextSetSuggestion.weight:seed;action='hold';
      reasonCodes.push(boundedEffort?'EFFORT_LOWER_BOUND':'EFFORT_REQUIRED');
      reason=boundedEffort?nextSetSuggestion.reason:'Укажи RPE или RIR: история сохранена, вес по усилию пока не рассчитывается';
    }
    if(ordinary&&ids.length>=3&&action==='hold'&&!strong&&!weak&&new Set(ids.slice(0,3).map(id=>JSON.stringify(recent.filter(x=>x.session.id===id).map(x=>[x.set.w,x.set.actualReps??x.set.r,effortRpe(x.set)])))).size===1){trend='plateau';reason+='; три сопоставимые тренировки без прироста';}
    const confidence = baselineFromStandard?strength.confidence:
        anomalous||effortKnown===0?"низкая":ids.length >= 3 && effortKnown === recent.length
          ? projected!=null?"средняя":"высокая"
          : ids.length >= 2 && effortKnown
            ? "средняя"
            : latestOneRepMax!=null?"средняя":"низкая";
    // Some isolation machines intentionally do not expose an e1RM. Their
    // completed working sets and effort still provide valid load evidence.
    const reliable=system?.estimate>0||nextSetSuggestion?.safetyOverride===true||nextSetSuggestion?.reasonCode==='EFFORT_LOWER_BOUND'||effortKnown>0&&recent.length>0||!!lastToday&&effortRpe(lastToday.set)!=null||
      testWeekSuggestion&&ids.length>0||
      (baselineFromStandard&&strength.points.some(x=>effortRpe(x.set)!=null));
    const systemStrength=system??(wholeBodyAdded(e,reg)?bodyweightSystemStrength(e,set,session,workingHistory,reg):null);
    let systemMassAdjusted=false;
    // Keep explicitly prescribed external-load percentages compatible with
    // saved cycles. Free/adaptive starting loads can account for body mass.
    if(!system&&systemStrength?.estimate>0&&!systemStrength.provisional&&ordinary&&!band&&!lastToday&&!anomalous&&!deload&&top&&prior!=null){
      const oldBody=bodyWeightAt(top.session),newBody=systemStrength.bodyWeight;
      if(oldBody>0&&Math.abs(oldBody-newBody)>=1&&oldRpe!=null&&!unsafeRecent.length&&(!returnPlan.active||newBody>=oldBody)){
        // Maintain the intended total load from the old working weight;
        // never mistake a change in body mass for an external-weight PR.
        const intended=Math.max(0,weight+oldBody-newBody);
        weight=roundWeight(intended,p,'down');raw=weight;
        systemMassAdjusted=true;reasonCodes.push('BODY_MASS_ADJUSTED');
        reason+='; дополнительный вес скорректирован с учётом изменения массы тела';
      }
    }
    if(ordinary&&unsafeRecent.length&&!lastToday&&prior!=null){
      weight=roundWeight(p.loadType==='bodyweight_assisted'?Math.max(prior,weight):Math.min(prior,weight),p);
      raw=weight;action='hold';reason='Проблемные подходы исключены: использована последняя корректная рабочая нагрузка';reasonCodes.push('UNSAFE_HISTORY_EXCLUDED');
    }
    if(unsafeToday||(!lastToday&&(historicalSafetyReview||unsafeHistoryOnly))){
      action='stop';reason=unsafeToday?'Зафиксирована боль или потеря контроля: прекрати упражнение, автоматические рекомендации заблокированы':
        'В последней сопоставимой тренировке отмечена боль, потеря контроля или нет корректного подхода: проверь нагрузку вручную перед продолжением';
      reasonCodes.push('SAFETY_STOP');
    }
    if(nextSetSuggestion?.action==='stop'){action='stop';reason=nextSetSuggestion.reason;reasonCodes.push(nextSetSuggestion.reasonCode||'SAFETY_STOP');}
    // Contradictory inputs and a failed SLDR mini-set require an explicit
    // decision instead of automatic continuation of the block.
    if(lastToday&&effortConflict(lastToday.set)){
      action='stop';reason='RPE и RIR противоречат друг другу: уточни оценку перед продолжением';reasonCodes.push('EFFORT_CONFLICT');
    }
    if(activeMethod==='SLDR'&&lastToday){
      const block=methodRows(e,session,reg),index=block.findIndex(x=>x.set===set),roundStart=Math.floor(Math.max(0,index)/3)*3;
      const currentRound=block.slice(roundStart,index).filter(x=>x.set.ok&&!x.set.skipped);
      if(currentRound.some(x=>unsafeLoadEvidence(x.set)||effortRpe(x.set)>=9.5&&performedReps(x.exercise,x.set)<repRange(x.exercise,x.set).lo*.5)){
        action='stop';reason='Круг SLDR прерван: выраженный недобор повторений или нарушение техники. Проверь нагрузку перед следующим кругом';reasonCodes.push('SLDR_STOP');
      }
    }
    if(!lastToday&&latestCompatible&&safetyHistory.some(x=>x.session===latestCompatible&&effortConflict(x.set))){action='stop';reason='В последней тренировке RPE и RIR противоречат друг другу: уточни запись';reasonCodes.push('EFFORT_CONFLICT');}
    if(suspectRows.size){reasonCodes.push('SUSPECT_HISTORY_EXCLUDED');reason+='; из расчёта исключена аномальная запись, проверь её в журнале';}
    // Check the actual value consumed by accept/auto, including live stages.
    // The candidate optimizer only intervenes on ordinary initial AUTO work
    // with an explicit, non-peak weekly band and robust comparable history.
    // Live individual policies, recovery, protected weights and special methods
    // retain their existing behavior. Readiness/return adjustments are never
    // undone; the optimizer may only reduce an overloaded start.
    const forecastEligible=ordinary&&!lastToday&&!anomalous&&!deload&&!peakRebase&&!lightPrescription&&
      !testWeekSuggestion&&!backoffPending&&action!=='stop'&&!requiresEffort&&!e.superGroup&&
      !!band&&band.lo>=.70&&band.hi<.90&&
      ['external_total','per_dumbbell','machine_stack'].includes(p.loadType)&&
      !p.correctionPolicy?.blocked&&!unsafeRecent.length&&!set.manualOverride&&
      !['manual','recommendation'].includes(set.weightSource)&&set.recommendationDecision?.status!=='applied'&&
      !set.dismissedRecommendation&&!set.ok&&!set.skipped;
    const todayCapacity=forecastEligible?sessionCapacity(e,set,session,workingHistory,reg,strength):null;
    const optimized=todayCapacity?optimizeStartLoad(todayCapacity.capacity,range,effortBand,p,weight,weeklyCorridor):null;
    const autoMode=session.adaptiveStartMode!=='shadow'&&(set.weightMode==='auto'||(!set.weightMode&&e.programWeightMode==='adaptive'));
    const adaptiveStart=optimized?{...optimized,...todayCapacity,applied:false,mode:autoMode?'auto':'shadow'}:null;
    if(autoMode&&set.weightMode!=='manual'&&optimized?.overload){
      if(!optimized.selected){
        action='stop';reason+='; нет доступного веса в пределах прогнозируемого усилия, проверь оборудование';
        reasonCodes.push('ADAPTIVE_START_REVIEW');
      }else if(optimized.selected.weight<weight-1e-6){
        raw=weight=optimized.selected.weight;adaptiveStart.applied=true;
        repetitionGoal=null;action='range_adjust';
        reason='Автовес скорректирован по свежим сопоставимым подходам и доступному шагу: целевые повторы и RIR важнее среднего процента недели';
        reasonCodes.push('ADAPTIVE_START_CAPACITY');
        if(weeklyCorridor&&weight<Math.min(weeklyCorridor.min,weeklyCorridor.max)-1e-6){
          conflict='Процент недели выше прогнозируемой рабочей нагрузки: выбран вес по повторам и RIR';
          reasonCodes.push('ADAPTIVE_PERCENT_CONFLICT');
        }
      }
    }
    // An uncertain 1RM can guide the first set, but should not raise the
    // starting load for an unchanged task before comparable work today.
    const confidenceLimited=(set.weightMode==='auto'||(!set.weightMode&&e.programWeightMode==='adaptive'))&&
      ordinary&&setRole(e,set)==='standard'&&!band&&!changedRepBand&&!hasActual&&!nextSetSuggestion&&
      !deload&&!peakRebase&&!testWeekSuggestion&&!anomalous&&action!=='stop'&&
      !wholeBodyAdded(e,reg)&&!reasonCodes.includes('INDIVIDUAL_SERIES_POLICY')&&
      strength.estimate>0&&strength.confidence==='низкая'&&prior>0&&weight!=null&&
      (inverseLoad?weight<prior-1e-6:weight>prior+1e-6);
    if(confidenceLimited){
      weight=raw=roundWeight(prior,p,inverseLoad?'up':'down');
      repetitionGoal=null;action='hold';
      reason='Стартовая прибавка отложена: низкая уверенность в 1ПМ. Запиши повторы и RPE или RIR первого подхода';
      reasonCodes.push('LOW_STRENGTH_CONFIDENCE');
    }
    // The broad ceiling detects gross mismatches, not ordinary progression.
    const finalValue=nextSetSuggestion?.policyVersion===541?nextSetSuggestion.weight:peakRebase||weeklyCalculated?weight:nextSetSuggestion?.weight??weight;
    const independentlyEstablished=system?system.sessionCount>=2&&!system.provisional:strength.currentSessionCount>=2&&!strength.provisional;
    const maxEffective=independentlyEstablished&&stableOneRepMax>0?stableOneRepMax*1.2:null;
    const maxLoad=maxEffective!=null?toAdded(maxEffective):null;
    const loadLimit=adaptiveStart?.applied?Math.min(maxLoad??Infinity,optimized.high):maxLoad;
    const finalBounds={inverse:inverseLoad,ceiling:confidenceLimited?
      (inverseLoad?Math.max(loadLimit??prior,prior):Math.min(loadLimit??prior,prior)):loadLimit};
    const finalCheck=validateFinalLoad(finalValue,p,finalBounds);
    if(!anomalous&&!backoffPending&&action!=='stop'&&!['bodyweight_only','time','distance','repetitions_only'].includes(p.loadType)){
      if(!finalCheck.valid){action='stop';reason+='; допустимый вес не найден, проверь оборудование';reasonCodes.push(finalCheck.code);}
      else if(finalCheck.code){
        weight=finalCheck.weight;raw=weight;
        if(nextSetSuggestion)nextSetSuggestion={...nextSetSuggestion,weight,reason:nextSetSuggestion.reason+'; ограничено финальной проверкой'};
        reasonCodes.push(finalCheck.code);reason+='; вес ограничен финальной проверкой';
      }
    }
    const forecastLoad=nextSetSuggestion?.weight??weight;
    const ordinarySeries=(set.weightMode==='auto'||!set.weightMode&&e.programWeightMode==='adaptive')&&
      ordinary&&setRole(e,set)==='standard'&&!e.superGroup&&!band&&!deload&&!peakRebase&&
      !testWeekSuggestion&&!anomalous&&!unsafeToday&&!requiresEffort&&!wellbeingApplied&&!returnApplied&&
      !wholeBodyAdded(e,reg)&&!set.manualOverride&&set.weightSource!=='manual'&&series?.sameTarget&&series.uniform&&
      series.full&&series.effortKnown&&series.failed===0&&prior>0&&Math.abs(forecastLoad-prior)<1e-6&&
      action==='hold'&&(!nextSetSuggestion||nextSetSuggestion.state==='TARGET');
    let setRepGoal=null;
    if(ordinarySeries){
      const candidates=(e.set||[]).filter(x=>method(e,x)==='STANDARD'&&setRole(e,x)==='standard'&&!warmup(x));
      const index=candidates.indexOf(set);
      const completed=candidates.some((x,i)=>x.ok&&(Math.abs((number(x.w)??0)-prior)>1e-6||
        performedReps(e,x)<range.lo||performedReps(e,x)>series.reps[i]||
        effortRpe(x)==null||effortRpe(x)>effortBand.hi));
      const targetIndex=completed?-1:candidates.findIndex((x,i)=>!x.ok&&!x.skipped&&
        series.reps[i]>=range.lo&&series.reps[i]<range.hi&&series.efforts[i]+1<=effortBand.hi+1e-6&&
        sameTarget(e,set,{exercise:e,set:x,session},session));
      if(index>=0&&index===targetIndex&&series.reps[index]>=range.lo)setRepGoal={reps:series.reps[index]+1,position:index+1,weight:prior,rirMin:10-effortBand.hi,rirMax:10-effortBand.lo};
    }
    let shortSetInterval=null;
    if(ordinary&&setRole(e,set)==='standard'&&!deload&&!peakRebase&&!e.superGroup&&currentRows.length>=2&&
      nextSetSuggestion?.state==='TOO_HARD'){
      const preceding=currentRows.at(-2),first=number(preceding.set.resultRecordedAt),last=number(lastToday.set.resultRecordedAt);
      const planned=number(preceding.set.restSeconds??preceding.set.rest??preceding.exercise.rest);
      const elapsed=first!=null&&last!=null?Math.floor((last-first)/1000):null;
      if(planned>0&&elapsed>0&&elapsed+10<planned)shortSetInterval={elapsed,planned};
    }
    const enduranceModel=setEnduranceModel(e,set,session,workingHistory,reg);
    const forecastWeight=nextSetSuggestion?.policyVersion===541?nextSetSuggestion.weight:peakRebase||weeklyCalculated?weight:nextSetSuggestion?.weight??weight;
    const prediction=action==='stop'||anomalous?null:performancePrediction(e,set,session,reg,forecastWeight,strength,enduranceModel,currentRows,adaptiveStart?.applied?todayCapacity:null);
    if(prediction&&adaptiveStart?.mode==='shadow'&&optimized?.overload&&optimized.selected&&
      Math.abs(optimized.selected.weight-prediction.weight)>1e-6)
      prediction.shadowAlternative={weight:optimized.selected.weight,predictedReps:optimized.selected.estimatedReps,
        predictedRpe:optimized.selected.estimatedRpe};
    const predictionStats=predictionAccuracy(e,set,session,workingHistory,reg);
    return {
      weight,prediction,enduranceModel,predictionStats,adaptiveStart,
      strengthBasis:baselineFromStandard?'standard':activeMethod==='STANDARD'?'standard':'method',
      currentOneRepMax:strength.estimate??null,
      trainingMax:strength.trainingMax??null,
      strengthProvisional:strength.provisional===true,
      trainingMaxFactor:strength.trainingMaxFactor??null,
      historicalOneRepMax:strength.historicalEstimate??null,
      confirmedOneRepFloor:strength.confirmedFloor??null,
      confirmedOneRepFloorDate:strength.confirmedFloorDate??null,
      confirmedOneRepFloorApplied:strength.confirmedFloorApplied===true,
      strengthStabilityFloor:strength.stabilityFloor??null,
      strengthStabilityFloorApplied:strength.stabilityFloorApplied===true,
      strengthDeclineConfirmed:strength.declineConfirmed===true,
      strengthTrend:strength.trend??'stable',strengthSmoothingAlpha:strength.smoothingAlpha??null,
      strengthMaxChangePct:strength.maxChangePct??null,
      strengthSourceSessions:strength.currentSourceSessions??[],
      percentageBasis,
      series,calibration,personalCurve:curve,systemStrength,systemMassAdjusted,reasonCodes,repetitionGoal,setRepGoal,shortSetInterval,finalValidation:finalCheck,finalLoadConstraints:{profile:{min:p.min,max:p.max,step:p.step,available:p.available,rounding:p.rounding},...finalBounds},suspectHistoryExcluded:suspectRows.size,
      unsafeHistoryExcluded:safetyHistory.filter(x=>unsafeLoadEvidence(x.set)).length,
      recoveryEvidenceExcluded:skippedRecovery.length,
      recoveryEvidenceLastDate:allHistory.find(x=>isRecoveryForAutoweight(x.session))?.session?sessionDate(allHistory.find(x=>isRecoveryForAutoweight(x.session)).session):null,
      analogousSessionId:analogous?.[0]?.session.id??null,
      calculationVersion:p.correctionPolicy?541:469,
      correctionPolicy:p.correctionPolicy,
      reliable,
      canApply:action!=='stop'&&!(returnPlan.active&&!hasActual&&(testAttempt||isolationTest||peakRebase))&&nextSetSuggestion?.action!=='stop'&&!lightEquipmentConflict&&!backoffPending&&!(ordinary&&p.correctionPolicy?.blocked)&&!(nextSetSuggestion?.policyVersion===541&&['MANUAL_REVIEW','POLICY_REVIEW'].includes(nextSetSuggestion.reasonCode))&&(!set.weightMode||reliable)&&(!weeklyCalculated||weight!=null)&&(!requiresEffort||nextSetSuggestion?.reasonCode==='EFFORT_LOWER_BOUND')&&!['AMRAP','EMOM','AFAP','HIIT'].includes(method(e,set)),
      allowedWeightRange:adaptiveStart?.applied?{min:optimized.low,max:optimized.high}:corridor?{min:Math.min(...corridor),max:Math.max(...corridor)}:null,
      calculatedWeight:weeklyCalculated?weight:projected,
      weeklyCalculated:!!weeklyCalculated,stagePercentageBase,
      peakRebase:!!peakRebase,
      profileWarnings:prescription.warnings,
      scope:nextSetSuggestion?'next_set':'next_session',
      proposalKey:proposalFingerprint([p.correctionPolicy?541:469,session.id,setRole(e,set),range,effortBand,band,set.programW,p,session.wellbeing,session.readiness,session.readinessAdjusted,returnPlan,series,calibration,curve,systemStrength?.bodyWeight,systemStrength?.estimate,finalCheck,action,nextSetSuggestion,setRepGoal,prediction,adaptiveStart,suspectRows.size,unsafeRecent.map(x=>[x.session.id,x.set.w,unsafeLoadEvidence(x.set)]),currentRows.map(x=>[x.set.w,x.set.actualReps??x.set.r,effortRpe(x.set),unsafeLoadEvidence(x.set)]),strength.points.map(x=>[x.session.id,x.value]),set.attemptNumber]),
      raw,
      previous: prior,
      basis:ids.length?{date:sessionDate(latest[0]?.session??strength.source?.session),weight:prior??number(strength.source?.set.w),planned:seed||null,estimatedOneRepMax:baselineFromStandard?Number(strength.estimate.toFixed(1)):latestOneRepMax!=null?Number(latestOneRepMax.toFixed(1)):safeTaskRebase?Number(taskOnlyMax.toFixed(1)):null,descriptiveOnly:safeTaskRebase,sets:latest.map(x=>({weight:number(x.set.w),reps:performedReps(x.exercise,x.set),rpe:effort(x)}))}:null,
      delta: prior == null ? 0 : Number((weight - prior).toFixed(6)),
      step: p.step,
      action,
      planPreserved: anomalous,
      testWeekSuggestion,
      backoffPreview,
      backoffPending,
      wellbeingApplied,readinessLoad:wellbeingApplied&&Math.abs(raw-unadjustedWeight)>1e-6?{before:unadjustedWeight}:null,
      returnPlan:{...returnPlan,applied:returnApplied},
      wellbeingResolved:true,
      nextSetSuggestion,
      trend,
      reason:returnPlan.active&&!hasActual&&(testAttempt||isolationTest||peakRebase)?reason+'; после длительного перерыва сначала нужна повторная калибровка, автоматическая проходка заблокирована':reason,
      confidence,
      sessionIds: ids,
      excludedHistory: excluded,
      evidence: [
        ...latest.map((x) => `${sessionDate(x.session)}: ${setLabel(x.exercise, x.set, reg)}`),
        ...(lastToday
          ? ["Сегодня: " + setLabel(lastToday.exercise, lastToday.set, reg)]
          : []),
      ],
      rounding:
        anomalous?"Плановый вес сохранён без округления: старая нагрузка не соответствует текущему плану":ids.length>0
          ? `Расчётное значение: ${Number(raw.toFixed(2))} кг. Рекомендация округлена до ${weight} кг с учётом шага ${p.step} кг`
          : "Исходный вес сохранён без округления: истории пока недостаточно",
      repRange: range,
      weeklyIntensity: band?{
        min:Number((band.lo*100).toFixed(1)),max:Number((band.hi*100).toFixed(1)),
        estimatedMin:weeklyCorridor?Number(weeklyCorridor.min.toFixed(1)):null,
        estimatedMax:weeklyCorridor?Number(weeklyCorridor.max.toFixed(1)):null,
        applied:weeklyApplied&&!reasonCodes.includes('ADAPTIVE_PERCENT_CONFLICT')
      }:null,
      strength: {stableMean:strength.stableMean,best:strength.best,lastPerformed:strength.lastPerformed,lastWorkingSets:strength.lastWorkingSets,protocols:strength.protocols,sessionCount:strength.sessionCount||ids.length,currentSessionCount:strength.currentSessionCount||0,trainingMax:strength.trainingMax,historicalEstimate:strength.historicalEstimate,
        confirmedFloor:strength.confirmedFloor,confirmedFloorDate:strength.confirmedFloorDate,
        confirmedFloorApplied:strength.confirmedFloorApplied,
        stabilityFloor:strength.stabilityFloor,stabilityFloorApplied:strength.stabilityFloorApplied,
        declineConfirmed:strength.declineConfirmed,trend:strength.trend,
        smoothingAlpha:strength.smoothingAlpha,maxChangePct:strength.maxChangePct,
        highQuality:strength.highQuality,setCount:strength.setCount||recent.length,estimate:strength.estimate==null?null:Number(strength.estimate.toFixed(1)),confirmed:strength.confirmed,
        confidenceLow:strength.confidenceLow,confidenceHigh:strength.confidenceHigh,confidence:strength.confidence,confidenceReason:strength.confidenceReason,
        qualitySessionCount:strength.qualitySessionCount,qualitySetCount:strength.qualitySetCount,ageDays:strength.ageDays,sensitivity:strength.sensitivity,sources:strength.points.slice(0,12).map(x=>({date:sessionDate(x.session),method:method(x.exercise,x.set),role:setRole(x.exercise,x.set),weight:number(x.set.w),reps:performedReps(x.exercise,x.set),rpe:effortRpe(x.set)}))},
      methodStage:methodRec?.role??setRole(e,set),
      targetEffort:effortBand,
      conflict,
      exerciseKind:compound?"base":"isolation",
      equipmentId:String(e?.equipmentProfileId||e?.equipmentProfile?.id||""),
      equipmentName:String(e?.equipmentProfile?.name||""),
    };
  }
  // Dips and pull-ups move the athlete plus the added plates. Percentages
  // and rep/RIR targets must use that total, never the added plates alone.
  // Keep the journal, manually prescribed loads, and old external-only
  // statistics unchanged. A missing dated weigh-in is not a zero kg athlete.
  function recommend(e,set,session,sessions,reg,overrides={},preparedHistory,bodyweights=[]){
    if(!wholeBodyAdded(e,reg))return recommendExternal(e,set,session,sessions,reg,overrides,preparedHistory);
    const p=profile(e,reg,overrides),rows=preparedHistory??history(e,sessions,reg,{
      userId:session.userId,excludeId:session.id,before:sessionTime(session)>1e11?sessionTime(session):undefined});
    const suspect=suspectLoadRows(e,set,rows,reg);
    const evidence=rows.filter(x=>!suspect.has(x.set));
    const role=setRole(e,set),activeMethod=method(e,set),band=intensityBand(session,e,set);
    const supportedMethod=['UNVRSL','SLDR','DS','FST-7'].includes(activeMethod);
    const testStage=activeMethod==='STANDARD'&&['test_preparation','test_attempt','backoff'].includes(role);
    const heavyWeek=activeMethod==='STANDARD'&&role==='standard'&&
      (band?.lo>=.9||Number(session.programWeekNumber??session.w)===8&&
        repRange(e,set).hi<=3&&effortTarget(e,set,session).lo>=8.5);
    const staged=supportedMethod||testStage||heavyWeek;
    let system=bodyweightSystemStrength(e,set,session,evidence,reg,bodyweights);
    // A confirmed attempt today can supply the reference for its back-off sets.
    if(role==='backoff'&&(!system?.estimate||system.stale)){
      const today=(session.ex||[]).flatMap(ex=>(ex.set||[]).filter(s=>setRole(ex,s)==='test_attempt')
        .map(s=>({exercise:ex,set:s,session})));
      system=bodyweightSystemStrength(e,set,session,[...today,...evidence],reg,bodyweights);
    }
    const body=system?.bodyWeight??bodyWeightAt(session,bodyweights);
    const fromTotal=v=>v==null?null:Math.max(0,v-body);
    const basis=staged&&system?.estimate>0&&!system.stale?{...system,toAdded:fromTotal,totalFor(ex,s,cur){
      const mass=cur===session?body:bodyWeightAt(cur,bodyweights),weight=number(s.w);
      return mass>0&&weight!=null&&weight>=0?mass+weight:null;
    }}:null;
    const rec=recommendExternal(e,set,session,sessions,reg,overrides,rows,basis);
    const range=rec.repRange,effort=rec.targetEffort;
    function blocked(message){
      return {...rec,systemStrength:system,systemMassAdjusted:false,systemLoadPrescription:{blocked:true,bodyWeight:body},
        reason:message,action:'stop',weight:null,raw:null,calculatedWeight:null,allowedWeightRange:null,
        nextSetSuggestion:null,weeklyCalculated:false,peakRebase:false,weeklyIntensity:null,canApply:false,prediction:null,
        proposalKey:proposalFingerprint([rec.proposalKey,'system-load-849-blocked',body,message])};
    }
    // Show the pending back-off stage until the attempt is actually recorded.
    if(role==='backoff'&&rec.backoffPending&&body>0)return rec;
    const stopped=rec.action==='stop'||rec.nextSetSuggestion?.action==='stop';
    if(basis){
      const denominator=rec.stagePercentageBase??{load:rec.percentageBasis==='trainingMax'?system.trainingMax:system.estimate,
        label:rec.percentageBasis==='trainingMax'?'ТМ':'1ПМ',ceiling:band?(rec.percentageBasis==='trainingMax'?system.trainingMax:system.estimate)*band.hi:null};
      const weight=applicationWeight(rec);
      const effectivePercent=denominator.load>0&&weight!=null&&!stopped?100*(body+weight)/denominator.load:null;
      if(p.correctionPolicy?.blocked&&!stopped)return blocked('Проверь настройки отягощения перед расчётом рабочих весов.');
      return {...rec,systemStrength:system,systemMassAdjusted:weight!=null,
        systemLoadPrescription:{stage:true,bodyWeight:body,totalOneRepMax:system.estimate,totalTrainingMax:system.trainingMax,
          additionalEquivalent:system.additionalEquivalent,effectivePercent,percentLabel:denominator.label,belowBodyWeight:denominator.ceiling!=null&&denominator.ceiling<body-1e-6},
        currentOneRepMax:system.estimate,trainingMax:system.trainingMax,confidence:system.confidence,
        reasonCodes:[...rec.reasonCodes,'BODYWEIGHT_SYSTEM_LOAD'],
        canApply:!stopped&&rec.canApply!==false,
        proposalKey:proposalFingerprint([rec.proposalKey,'system-load-stage',body,system.estimate,effectivePercent,weight])};
    }
    if(stopped)return rec;
    if(!system?.estimate||!(body>0)||system.stale){
      // A real, recorded set today can still inform a relative next-set
      // adjustment without pretending that body-mass history is known.
      if(!staged&&rec.nextSetSuggestion&&!rec.weeklyCalculated&&!rec.peakRebase)return rec;
      return blocked('Для расчёта отягощения нужна актуальная масса тела и сопоставимая история с массой тела. Внеси замер в профиль и проверь первый подход вручную.');
    }
    if(activeMethod!=='STANDARD'||role!=='standard')
      return blocked('Для этого этапа проверь отягощение по плану тренера.');
    const total=rec.percentageBasis==='trainingMax'?(system.trainingMax??system.estimate):system.estimate;
    const repLow=fromTotal(system.estimate/(1+(range.hi+10-effort.lo)/30)),
      repHigh=fromTotal(system.estimate/(1+(range.lo+10-effort.hi)/30)),
      repMid=fromTotal(system.estimate/(1+((range.lo+range.hi)/2+10-(effort.lo+effort.hi)/2)/30));
    const pctLow=band?fromTotal(total*band.lo):null,pctHigh=band?fromTotal(total*band.hi):null;
    const pctMid=band?fromTotal(total*(band.lo+band.hi)/2):null;
    // RIR and repetitions take priority when the percentage would overload
    // the athlete. For light weeks also respect the percentage ceiling.
    let raw=band?Math.min(repMid,pctMid):repMid;
    if(!band&&!rec.nextSetSuggestion&&rec.systemMassAdjusted)raw=Math.min(raw,rec.weight);
    if(rec.nextSetSuggestion){
      const live=number(rec.nextSetSuggestion.weight);
      if(live!=null)raw=Math.min(raw,live);
    }
    const unadjustedAdditional=raw;
    if(rec.wellbeingApplied||rec.returnPlan?.applied){
      const factor=Math.min(rec.wellbeingApplied?Math.max(.9,Math.min(1,number(session.wellbeing?.factor??session.readiness?.factor)??1)):1,
        rec.returnPlan?.applied?(number(rec.returnPlan.factor)??1):1);
      raw=fromTotal((body+raw)*factor);
    }
    raw=Math.max(0,raw);
    const weight=roundWeight(raw,p,'down');
    // If even the lightest available equipment is heavier than this target,
    // ask for review instead of silently exceeding it.
    if(weight==null||weight>raw+1e-6||p.correctionPolicy?.blocked)
      return blocked('Нет доступного безопасного отягощения для расчётной цели. Проверь снаряд и начни с собственного веса.');
    const finalBounds={inverse:false,ceiling:raw};
    const finalCheck=validateFinalLoad(weight,p,finalBounds);
    if(!finalCheck.valid)return blocked('Не удалось подобрать допустимое отягощение по доступному шагу.');
    const conflict=band&&raw<pctLow-1e-6?'Целевые повторения и RIR требуют меньшей нагрузки, чем процент недели. Приоритет — повторы и запас.':null;
    const next=rec.nextSetSuggestion?{...rec.nextSetSuggestion,weight,reason:rec.nextSetSuggestion.reason+'; ограничено расчётом полной нагрузки'}:null;
    return {...rec,weight,raw,calculatedWeight:weight,weeklyCalculated:!!band,peakRebase:false,
      readinessLoad:rec.wellbeingApplied&&Math.abs(raw-unadjustedAdditional)>1e-6?{before:unadjustedAdditional}:null,
      systemStrength:system,systemMassAdjusted:true,
      systemLoadPrescription:{bodyWeight:body,totalOneRepMax:system.estimate,totalTrainingMax:system.trainingMax,additionalEquivalent:system.additionalEquivalent,repLow,repHigh,pctLow,pctHigh},
      allowedWeightRange:{min:repLow,max:repHigh},weeklyIntensity:band?{min:band.lo*100,max:band.hi*100,estimatedMin:pctLow,estimatedMax:pctHigh,applied:!conflict}:null,
      reason:'Расчёт по полной нагрузке: масса тела + отягощение; после подбора по повторам/RIR масса тела вычтена.'+(conflict?' '+conflict:''),
      reasonCodes:[...rec.reasonCodes,'BODYWEIGHT_SYSTEM_LOAD'],action:next?.action??'range_adjust',planPreserved:false,
      confidence:system.confidence,canApply:rec.canApply!==false&&finalCheck.valid,
      nextSetSuggestion:next,conflict,delta:rec.previous==null?0:weight-rec.previous,prediction:null,
      rounding:'Расчётное дополнительное отягощение: '+Number(raw.toFixed(2))+' кг, округлено вниз до '+weight+' кг.',
      finalValidation:finalCheck,finalLoadConstraints:{profile:{min:p.min,max:p.max,step:p.step,available:p.available,rounding:p.rounding},...finalBounds},
      proposalKey:proposalFingerprint([rec.proposalKey,'system-load-849',body,system.estimate,weight,raw,band,effort,range])};
  }
  function proposalFingerprint(value) {
    const text=JSON.stringify(value);let a=2166136261,b=2246822519;
    for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822507)}
    return `v440:${(a>>>0).toString(16)}:${(b>>>0).toString(16)}`;
  }
  function applicationWeight(result){
    if(!result)return null;
    const weight=recommendationWeight(result),constraints=result.finalLoadConstraints;
    if(weight==null||weight<0)return null;
    if(!constraints)return weight;
    const checked=validateFinalLoad(weight,constraints.profile,constraints);
    return checked.valid?checked.weight:null;
  }
  // Reset derived load state on an explicit movement/equipment change.
  function clearLoadDecision(set){
    for(const key of ['recommendation','recommendedW','recommendationOriginalWeight','recommendationDecision','recommendationRestore','dismissedRecommendation','predictionSnapshot','trainingIntensity292','autoInitialApplied','autoInitialWeight','autoWeightSource','liveAutoKey','initialAutoKey','peakAutoRevision','rollingAutoRevision','recoveryAutoRevision','backoffAutoKey','machineRecommendedW','liveRecommendedW','liveRecommendationAppliedV318','liveRecommendationAppliedAt','baselineW','baselineSource','launchW','plannedW','selectedW','weightSource','manualOverride'])delete set[key];
  }
  function storePredictionSnapshot(set,result,weight){
    // Only store a forecast when its weight exactly matches the accepted or
    // generated load. No retroactive predictions for historical sets.
    const f=result.prediction;
    if(f&&f.version===753&&Number.isFinite(f.weight)&&Math.abs(weight-f.weight)<1e-6){
      if(set.predictionSnapshot?.proposalKey===result.proposalKey&&set.predictionSnapshot?.weight===weight)return;
      set.predictionSnapshot={...f,proposalKey:result.proposalKey,recordedAt:Date.now()};
    }else delete set.predictionSnapshot;
  }
  function acceptRecommendation(set,result) {
    const weight=applicationWeight(result);
    if(set.ok||set.skipped||!result||result.planPreserved||result.canApply===false||result.action==='stop'||weight==null)return false;
    if(!set.recommendationRestore)set.recommendationRestore={w:set.w,selectedW:set.selectedW,plannedW:set.plannedW,weightSource:set.weightSource,manualOverride:set.manualOverride};
    set.w=weight;set.selectedW=weight;set.plannedW=weight;set.weightSource='recommendation';set.manualOverride=false;
    set.recommendationDecision={status:'applied',proposalKey:result.proposalKey,weight,at:Date.now()};
    storePredictionSnapshot(set,result,weight);
    delete set.dismissedRecommendation;return true;
  }
  // A stale button cannot silently accept a newly calculated weight.
  function acceptDisplayedRecommendation(set,displayed,current=set.recommendation) {
    if(!displayed||!current||displayed.planPreserved||current.planPreserved||displayed.canApply===false||displayed.action==='stop'||
       displayed.proposalKey!==current.proposalKey||
       applicationWeight(displayed)!==applicationWeight(current))return false;
    return acceptRecommendation(set,current);
  }
  function dismissRecommendation(set,result) {
    if(set.ok||set.skipped)return false;
    if(set.recommendationRestore&&set.weightSource==='recommendation'&&set.w===set.recommendationDecision?.weight)Object.assign(set,set.recommendationRestore);
    delete set.recommendationRestore;
    delete set.predictionSnapshot;
    set.selectedW=set.w;
    set.dismissedRecommendation=result.proposalKey;
    set.recommendationDecision={status:'dismissed',proposalKey:result.proposalKey,at:Date.now()};return true;
  }
  function applyAuto(set, result) {
    if (!result || set.ok || set.skipped || set.manualOverride || set.weightSource === "manual" || set.recommendationDecision?.status==='applied' || result.canApply===false || result.planPreserved || result.action === "stop" || (result.proposalKey&&set.dismissedRecommendation===result.proposalKey))
      return false;
    const weight=applicationWeight(result);
    if(weight==null)return false;
    if(set.recommendationOriginalWeight===undefined)set.recommendationOriginalWeight=set.w;
    set.w = weight;
    set.selectedW=weight;
    set.plannedW=weight;
    set.autoInitialWeight=weight;
    set.weightSource = "auto";
    storePredictionSnapshot(set,result,weight);
    return true;
  }
  function prepareTestBlocks(session,reg) {
    if(!session||session.ended||!reg)return false;
    let changed=false;
    const groups=[];
    for(const ex of session.ex||[]){
      let group=groups.find(g=>loadComparable(g[0],ex,reg));
      if(!group){group=[];groups.push(group)}group.push(ex);
    }
    const fresh=(template,role,ordinal)=>({w:number(template.programW??template.plannedW??template.w)||0,r:'',ok:false,role,setRole:role,attemptNumber:ordinal,plannedReps:template.plannedReps??template.r??1,targetRepMin:template.targetRepMin,targetRepMax:template.targetRepMax,targetRepLabel:template.targetRepLabel,programW:template.programW,testGenerated:true});
    for(const group of groups){
      if(['time','distance','bodyweight_only','repetitions_only'].includes(loadType(group[0],reg)))continue;
      const entries=()=>group.flatMap(ex=>(ex.set||[]).map(s=>({ex,s})));
      let tests=entries().filter(x=>['test_attempt','isolation_test'].includes(setRole(x.ex,x.s)));
      const isolation=group.length===1&&String(group[0].type||reg?.resolve(group[0])?.type).toLowerCase()==='isolation';
      const builtin=Number(session.w)===8&&!session.programId&&!session.planId&&!session.programName;
      if(!tests.length&&isolation&&(builtin||group[0].testMode==='isolation')){
        const ex=group[0];
        if((ex.set||[]).some(s=>s.ok||s.manualOverride||s.weightSource==='manual'))continue;
        for(const s of ex.set||[]){s.role=s.setRole='isolation_test';s.targetRpeMin=8;s.targetRpeMax=9;}
        tests=entries();changed=true;
      }
      if(!tests.length)continue;
      // A completed workout block is immutable. Migrate only pending stages.
      const desired=Math.max(1,Math.min(5,number(group[0].testAttempts)||3));
      const role=setRole(tests[0].ex,tests[0].s);
      if(tests.length<desired&&!session.testWeek&&!session.weeklyLoadProfile?.test&&tests.some(x=>!x.s.ok)){
        const last=tests.at(-1),at=last.ex.set.indexOf(last.s)+1;
        last.ex.set.splice(at,0,...Array.from({length:desired-tests.length},(_,i)=>fresh(last.s,role,tests.length+i+1)));changed=true;
      }
      tests=entries().filter(x=>['test_attempt','isolation_test'].includes(setRole(x.ex,x.s)));
      tests.forEach(({s},i)=>{
        if(s.attemptNumber!==i+1){s.attemptNumber=i+1;changed=true}
        if(!s.ok&&role==='test_attempt'&&number(s.plannedReps??s.r)===1&&!session.testWeek&&!session.weeklyLoadProfile?.test){
          const lo=[7,8,9][Math.min(i,2)];
          if(s.targetRpeMin!==lo||s.targetRpeMax!==lo+1){s.targetRpeMin=lo;s.targetRpeMax=lo+1;changed=true}
        }
      });
      // Planned reps are placeholders, never performed results. Fix snapshots
      // generated by older versions only when no actual reps were recorded.
      for(const {s} of entries()){
        if(!['test_preparation','test_attempt','backoff'].includes(setRole(tests[0].ex,s)))continue;
        if(!s.ok&&!s.skipped&&!s.manualOverride&&number(s.actualReps)==null&&number(s.r)>0){
          s.r='';changed=true;
        }
      }
      let backoffs=entries().filter(x=>setRole(x.ex,x.s)==='backoff');
      if(role==='test_attempt'&&(session.testWeek||session.weeklyLoadProfile?.test||Number(session.w)===8)&&backoffs.length<2&&tests.some(x=>!x.s.skipped)){
        const last=backoffs.at(-1)||tests.at(-1);
        for(let i=backoffs.length;i<2;i++){
          const s=fresh({w:0,programW:0,r:''},'backoff',i+1);
          Object.assign(s,{w:'',programW:0,plannedW:0,weightMode:'auto',r:'',
            plannedReps:6,targetRepMin:5,targetRepMax:6,
            targetRpeMin:7,targetRpeMax:8,backoffPercent:80,testGenerated:true});
          last.ex.set.push(s);
        }
        changed=true;
      }else if(role==='test_attempt'&&!session.testWeek&&!session.weeklyLoadProfile?.test&&Number(session.w)!==8&&backoffs.length<desired&&tests.some(x=>!x.s.ok)){
        const last=backoffs.at(-1)||tests.at(-1);
        for(let i=backoffs.length;i<desired;i++){
          const added=fresh(last.s,'backoff',i+1);
          added.backoffPercent=number(last.s.backoffPercent)??70;
          added.targetRpeMin=7;added.targetRpeMax=8;
          last.ex.set.push(added);
        }
        changed=true;
      }else if(!backoffs.length&&role==='isolation_test'){
        const last=tests.at(-1);for(let i=0;i<desired;i++){const s=fresh(last.s,'backoff',i+1);s.backoffPercent=90;s.targetRpeMin=7;s.targetRpeMax=8;last.ex.set.push(s)}changed=true;
      }else if(backoffs.length&&backoffs.length<desired&&role==='isolation_test'&&tests.some(x=>!x.s.ok)){
        const last=backoffs.at(-1);for(let i=backoffs.length;i<desired;i++){const s=fresh(last.s,'backoff',i+1);s.backoffPercent=last.s.backoffPercent;s.targetRpeMin=7;s.targetRpeMax=8;last.ex.set.push(s)}changed=true;
      }
      backoffs=entries().filter(x=>setRole(x.ex,x.s)==='backoff');
      const completed=tests.filter(x=>x.s.ok);
      const stopped=completed.some(x=>performedReps(x.ex,x.s)<repRange(x.ex,x.s).lo||effortRpe(x.s)>=9.5||x.s.techniqueFailed||x.s.stopTest);
      const successful=completed.filter(x=>performedReps(x.ex,x.s)>=repRange(x.ex,x.s).lo&&!x.s.techniqueFailed).length;
      for(const [i,x] of backoffs.entries()){
        // A hard successful single stops further maximal attempts, not the
        // two lighter volume sets. Only a test with no valid result omits them.
        const omit=role==='test_attempt'&&(session.testWeek||session.weeklyLoadProfile?.test||Number(session.w)===8)?stopped&&successful===0:stopped&&i>=successful;
        if(!x.s.ok&&!x.s.manualOverride&&x.s.weightSource!=='manual'&&Boolean(x.s.testOmitted)!==omit){x.s.testOmitted=omit;x.s.skipped=omit;changed=true}
      }
      for(const x of tests){const omit=stopped&&!x.s.ok;if(!x.s.ok&&!x.s.manualOverride&&x.s.weightSource!=='manual'&&Boolean(x.s.testOmitted)!==omit){x.s.testOmitted=omit;x.s.skipped=omit;changed=true}}
    }
    return changed;
  }
  function recordScore(e, s, reg) {
    const type = loadType(e, reg),
      w = number(s.w) || 0,
      r = number(s.actualReps ?? s.r) || 0;
    if (type === "time")
      return [number(s.seconds ?? s.workSeconds) ?? (number(s.min) || 0) * 60];
    if (type === "distance") return [number(s.distance ?? s.km) || 0];
    if (
      type === "bodyweight_only" ||
      type === "repetitions_only" ||
      (type === "bodyweight_added" && w === 0)
    )
      return [r];
    return [type === "bodyweight_assisted" ? -w : w, r];
  }
  function greater(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    }
    return false;
  }
  function summary(session, sessions, reg, weights = [], options = {}) {
    const groups = new Map();
    let volume = 0,
      unknownVolumeSets = 0,
      setCount = 0;
    for (const e of session.ex || []) {
      const sets = (e.set || []).filter((s) => complete(e, s, reg));
      if (!sets.length) continue;
      const id = reg.identity(e),
        past =
          options.records === false
            ? []
            : history(e, sessions, reg, {
                userId: session.userId,
                excludeId: session.id,
                before: session.started || Date.parse(session.date),
              });
      if (!groups.has(id))
        groups.set(id, {
          id,
          name: reg.resolve(e)?.n || e.n,
          sets: [],
          records: [],
          best: null,
        });
      const group = groups.get(id);
      for (const s of sets) {
        setCount++;
        const load = tonnageLoad(e, s, reg);
        if (load == null) unknownVolumeSets++;
        else volume += load * number(s.actualReps ?? s.r ?? s.reps);
        const entry = {
          exercise: e,
          set: s,
          label: setLabel(e, s, reg),
          e1rm: e1rm(e, s, session, reg, weights),
        };
        group.sets.push(entry);
        if (
          !group.best ||
          greater(
            recordScore(e, s, reg),
            recordScore(group.best.exercise, group.best.set, reg),
          )
        )
          group.best = entry;
        if (method(e, s) !== "STANDARD") continue;
        const previous = past.filter(
          (x) =>
            comparable(e, x.exercise, reg, s, x.set) &&
            ((number(x.set.w) || 0) === 0) === ((number(s.w) || 0) === 0),
        );
        if (
          previous.length &&
          previous.every((x) =>
            greater(
              recordScore(e, s, reg),
              recordScore(x.exercise, x.set, reg),
            ),
          )
        )
          group.records.push(entry);
      }
    }
    const signature = (s) =>
      (s.ex || [])
        .filter((e) => (e.set || []).some((x) => complete(e, x, reg)))
        .map((e) => reg.identity(e) + ":" + loadType(e, reg) + ":" + method(e))
        .sort()
        .join("|");
    const previousSession =
      options.comparison === false
        ? null
        : [...sessions]
            .filter(
              (s) =>
                s.ended &&
                !s.pendingCompletion &&
                s.id !== session.id &&
                (!session.userId || !s.userId || session.userId === s.userId) &&
                (s.started || Date.parse(s.date)) <
                  (session.started || Date.parse(session.date)) &&
                signature(s) === signature(session),
            )
            .sort(
              (a, b) =>
                (b.started || Date.parse(b.date)) -
                (a.started || Date.parse(a.date)),
            )[0];
    const previousSummary = previousSession
      ? summary(previousSession, [], reg, weights, {
          records: false,
          comparison: false,
        })
      : null;
    for (const group of groups.values())
      if (group.records.length)
        group.records = [
          group.records.reduce((a, b) =>
            greater(
              recordScore(b.exercise, b.set, reg),
              recordScore(a.exercise, a.set, reg),
            )
              ? b
              : a,
          ),
        ];
    return {
      id: session.id,
      name: session.name || session.c || "Тренировка",
      date: session.date,
      durationMs: Math.max(
        0,
        (session.ended || Date.now()) - (session.started || Date.now()),
      ),
      comparison: previousSummary
        ? {
            id: previousSession.id,
            date: previousSession.date,
            setDelta: setCount - previousSummary.setCount,
            volumeDelta:
              unknownVolumeSets || previousSummary.unknownVolumeSets
                ? null
                : Math.round(volume) - previousSummary.volume,
          }
        : null,
      exercises: [...groups.values()],
      exerciseCount: groups.size,
      setCount,
      volume: Math.round(volume),
      unknownVolumeSets,
      records: [...groups.values()].flatMap((x) =>
        x.records.map((r) => ({ name: x.name, label: r.label })),
      ),
    };
  }
  function strengthSeries(sessions, reg, weights = []) {
    const map = new Map(),
      seen = new Set(), processed=[];
    for (const session of [...sessions].sort(
      (a, b) =>
        (a.started || Date.parse(a.date) || 0) -
        (b.started || Date.parse(b.date) || 0),
    )) {
      if (!session.ended || session.pendingCompletion || seen.has(session.id))
        continue;
      seen.add(session.id);
      processed.push(session);
      const per = new Map();
      for (const e of session.ex || [])
        for (const s of e.set || []) {
          const one = e1rm(e, s, session, reg, weights);
          if (one == null) continue;
          const key = reg.identity(e),
            point = per.get(key) || {
              date: session.date,
              started: session.started,
              e1: 0,
              maxWeight: 0,
              best5: 0,
              sets: 0,
              volume: 0,
              base: reg.resolve(e)?.n || e.n,
              sourceId: key,
            };
          point.e1 = Math.max(point.e1, one);
          point.maxWeight = Math.max(point.maxWeight, number(s.w) || 0);
          if (performedReps(e,s) === 5)
            point.best5 = Math.max(point.best5, number(s.w) || 0);
          point.sets++;
          point.volume +=
            (tonnageLoad(e, s, reg) || 0) *
            number(s.actualReps ?? s.r);
          per.set(key, point);
        }
      for (const [key, point] of per) {
        const ex=(session.ex||[]).find(e=>reg.identity(e)===key);
        const strength=strengthEstimate(ex,history(ex,processed,reg),reg,weights);
        if(strength.estimate!=null)point.e1=strength.estimate;
        else {
          // Historical charts keep a provisional standard-set estimate when
          // actual effort was never recorded. It is NOT strength evidence
          // used by autoweight; a fatigued method stage cannot inflate it.
          const legacy=(ex?.set||[]).filter(x=>complete(ex,x,reg)&&
            method(ex,x)==='STANDARD'&&!warmup(x))
            .map(x=>e1rm(ex,x,session,reg,weights)).filter(x=>x>0);
          if(legacy.length)point.e1=Math.max(...legacy);
        }
        const row = map.get(key) || {
          key,
          base: point.base,
          sourceId: key,
          points: [],
          sets: 0,
        };
        row.points.push(point);
        row.sets += point.sets;
        map.set(key, row);
      }
    }
    return [...map.values()]
      .map((row) => {
        const first = row.points[0],
          last = row.points.at(-1),
          best = Math.max(...row.points.map((x) => x.e1));
        return {
          ...row,
          first,
          last,
          best,
          bestWeight: Math.max(...row.points.map((x) => x.maxWeight)),
          best5: Math.max(...row.points.map((x) => x.best5)),
          workouts: row.points.length,
          growth:
            first.e1 > 0
              ? Math.round(((best - first.e1) / first.e1) * 1000) / 10
              : 0,
        };
      })
      .sort((a, b) => (b.last.started || 0) - (a.last.started || 0));
  }
  function bestResults(e, rows, reg) {
    const groups = new Map();
    for (const x of rows) {
      const type = loadType(x.exercise, reg),
        w = number(x.set.w) || 0,
        key =
          type === "bodyweight_added"
            ? w === 0
              ? "Без отягощения"
              : "С дополнительным весом"
            : type === "bodyweight_only"
              ? "Без отягощения"
              : type === "bodyweight_assisted"
                ? "С помощью"
                : "Лучший результат";
      const old = groups.get(key);
      if (
        !old ||
        greater(
          recordScore(x.exercise, x.set, reg),
          recordScore(old.exercise, old.set, reg),
        )
      )
        groups.set(key, x);
    }
    return [...groups].map(([label, x]) => ({
      label,
      result: setLabel(x.exercise, x.set, reg),
      ...x,
    }));
  }
  function migrate(state, reg) {
    if ((state.schemaVersion || 0) >= SCHEMA_VERSION) return state;
    for (const s of [...(state.sessions || []), state.current].filter(
      Boolean,
    )) {
      s.activeWorkoutId = s.activeWorkoutId || s.id;
      for (const e of s.ex || []) {
        const row = reg.resolve(e);
        if (row) {
          e.exerciseId = e.exerciseId || row.id;
          e.loadType = e.loadType || row.loadType;
        }
        for (const set of e.set || []) {
          if (set.ok && number(set.actualReps) == null && number(set.r) != null)
            set.actualReps = number(set.r);
        }
      }
    }
    state.schemaVersion = SCHEMA_VERSION;
    return state;
  }
  return {
    SCHEMA_VERSION,
    strengthSeries,
    bestResults,
    number,
    norm,
    registry,
    loadType,
    profile,
    roundWeight,
    normalizePendingWeights,
    repairLegacyEffortTargets,
    moveWeight,
    method,
    warmup,
    validSet,
    complete,
    bodyWeightAt,
    effectiveLoad,
    tonnageLoad,
    tonnage,
    pairedLoad,
    weightText,
    legReps,
    planRepDivisor,
    repPair,
    repsText,
    parseReps,
    performedReps,
    repRangeText,
    setLabel,
    e1rm,
    manualExerciseMaximum,
    manualOneRepMax,
    manualTotalMax,
    history,prepareHistorySessions,historyFromPrepared,prepareRecommendationHistory,
    recommendationSessions,calibrationSession,
    repRange,
    effortRpe,
    loadForEstimate,suspectLoadRows,
    estimateMaxFromSet,
    strengthEvidence,
    intensityBand,
    setRole,
    loadComparable,equipmentIdentity,recordedEquipment,
    weekProfiles,
    upgradePercentageWeeks,upgradeSessionVolume,allocateWeek,bandPrescription,cycleProfiles,dayRoles,validatePrescription,exerciseKind,applyWeekProfile,generateCycle,fatigueSignals,isRecoveryForAutoweight,isLightEvidence,boundedProgression,
    strengthEstimate,currentStrengthEstimate,returnToTraining,personalRepCurve,setEnduranceModel,predictionAccuracy,unsafeLoadEvidence,wholeBodyAdded,bodyweightSystemStrength,
    setDecision,
    effortTarget,
    recommend,
    acceptRecommendation,acceptDisplayedRecommendation,dismissRecommendation,recommendationWeight,applicationWeight,clearLoadDecision,
    applyAuto,
    prepareTestBlocks,
    summary,
    migrate,
  };
});
