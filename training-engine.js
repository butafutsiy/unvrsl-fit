'use strict';
(()=>{
 const W=window,REV=297,MATH_OWNER='workout-domain';
 if(W.__unvrslTrainingEngineV297)return;
 let STATE=W.st||null;
 try{if(typeof st!=='undefined')STATE=st}catch(_){}
 if(!STATE)return;
 W.st=STATE;W.__unvrslTrainingEngineV297=true;W.__unvrslTrainingEngineV296=true;W.__unvrslTrainingEngineV295=true;W.__unvrslTrainingEngineV259=true;W.__unvrslTrainingEngineV257=true;W.__unvrslTrainingEngineV200=true;W.__unvrslRecommendationMathOwner=MATH_OWNER;
 const N=v=>{if(v===''||v==null)return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
 const UNVRSL=W.UNVRSL_METHOD_V211||null;
 const num=v=>N(v)??0,mean=a=>{a=(a||[]).filter(Number.isFinite);return a.length?a.reduce((s,x)=>s+x,0)/a.length:null};
 const base=n=>{try{return W.baseExerciseName?W.baseExerciseName(n):String(n||'').replace(/\s+—\s+.*$/,'').trim()}catch(_){return String(n||'')}};
 const same=(e,n,id)=>(id&&String(e?.sourceId||'')===String(id))||base(e?.n).toLowerCase()===base(n).toLowerCase();
 const key=e=>e?.sourceId?`id:${e.sourceId}`:`n:${base(e?.n).toLowerCase()}`;
 if(!Array.isArray(W.st?.readinessLog))W.st.readinessLog=[];
 const style=document.createElement('style');style.id='training-engine-v200-style';style.textContent=`
 #start{overflow-anchor:none}
 .te200-rec{display:block!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;margin:9px 0 2px;padding:9px 11px;border-radius:14px;background:#191d1a;border:1px solid rgba(48,209,88,.28);overflow:visible!important}
 .te200-rec .te200-rec-main{display:block!important;min-width:0!important;width:auto!important;max-width:none!important}.te200-rec b{display:block;font-size:12px;color:#30d158}.te200-rec span{display:block;font-size:11px;color:#8e8e93;margin-top:2px;white-space:normal}.te200-rec .te200-rec-actions{display:flex!important;flex-wrap:wrap!important;gap:8px!important;width:100%!important;margin-top:12px!important}.te200-rec .te200-rec-actions>button{flex:1 1 180px;min-width:0;min-height:42px;padding:9px 12px;border-radius:13px;font-size:12px;font-weight:850}.te200-rec .te200-rec-actions>.te200-rec-apply{flex:2 1 240px;background:#30d158;color:#061108}.te200-rec>.te200-rec-apply{display:block!important;width:100%!important;min-width:0;min-height:42px;margin-top:12px;padding:9px 12px;border-radius:13px;background:#30d158;color:#061108;font-size:12px;font-weight:850}.te200-rec>.btn:not(.te200-rec-apply){display:block!important;width:100%!important;min-height:42px;margin-top:8px}.te200-rec .te200-rec-apply:disabled{background:#313135;color:#85858b;cursor:default}
 .te200-rec .te200-rec-quick{font-size:11px;color:#91929a;margin-top:4px;line-height:1.3}
 .te200-rec .te200-rec-metrics{margin-top:7px;font-size:11px;color:#a0a0a6}
 .te200-rec .te200-rec-metrics>summary{font-size:12px;font-weight:650;cursor:pointer;color:#a0a0a6;padding:3px 0}
 .te200-rec .te200-rec-metrics[open]{padding-top:4px}
 .te200-rec .te200-rec-actions{flex-wrap:nowrap!important;gap:8px!important;margin-top:8px!important}
 .te200-rec .te200-rec-actions>button{flex:1 1 0!important;min-height:40px!important}
 .te200-rec .te200-rec-actions>.te200-rec-apply{flex:1.5 1 0!important}
 .te200-auto{margin:9px 0 2px;padding:8px 10px;border-radius:13px;background:rgba(48,209,88,.10);color:#30d158;font-size:11px;font-weight:750}
 .te200-readiness{width:100%;margin:10px 0 4px;padding:11px 13px;border-radius:15px;background:#2a2a2d;border:1px solid #3a3a3e;font-weight:760;text-align:center}
 .te200-readiness.done{color:#30d158;border-color:rgba(48,209,88,.25);background:rgba(48,209,88,.08)}
 .te200-ready{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.te200-item{background:#202023;border:1px solid #303034;border-radius:18px;padding:13px}.te200-item b{display:flex;justify-content:space-between;margin-bottom:9px}.te200-item input{width:100%;accent-color:var(--green)}
 .te200-ready-result{margin:12px 0;padding:13px 14px;border-radius:16px;background:#202023;border:1px solid #303034}.te200-ready-result b{display:block;color:#f5f5f7}.te200-ready-result span{display:block;color:#8e8e93;font-size:11px;margin-top:4px}.te200-ready-result.ready{border-color:rgba(48,209,88,.32);background:rgba(48,209,88,.08)}.te200-ready-result.ready b{color:#30d158}.te200-ready-result.down{border-color:rgba(255,159,10,.35);background:rgba(255,159,10,.08)}.te200-ready-result.down b{color:#ff9f0a}
 .te200-scale{display:flex;justify-content:space-between;color:#777;font-size:10px;margin-top:3px}.te200-explicit{margin-top:10px;color:#777;font-size:11px;line-height:1.4}.te406-basis,.te410-week{font-size:11px;color:#a0a0a6;margin:5px 0;line-height:1.4}.te410-week{color:var(--accent-ink)}.te410-equipment{font-size:10px;color:#85858b;margin-top:4px}
 html.te200-preparing #start>*{visibility:hidden!important}.te200-preparing-view{text-align:center;padding:24px 4px 14px}.te200-preparing-view h2{margin-bottom:8px}.te200-preparing-view .muted{line-height:1.45}
 `;document.head.appendChild(style);
 function lockLegacy(cur){if(!cur)return;cur.unvrslAdaptive174Applied=true;cur.adaptiveEffortV2Applied=true;cur.adaptiveDecision='engine295';cur.adaptivePrompted=true;delete cur.trainingWeightChoice;delete cur.engine196Prepared;delete cur.engine196FlowShown;delete cur.weightsPrepared194}
 function captureLaunchWeights(cur){if(!cur||cur.launchWeightsCaptured206)return;for(const ex of cur.ex||[]){for(const s of ex.set||[]){s.launchW=N(s.w)??0;s.launchWeightCaptured206=true}}cur.launchWeightsCaptured206=true;lockLegacy(cur)}
 function program(cur){
  try{if(cur?.programId&&W.programById){const p=W.programById(cur.programId);if(p)return p}}catch(_){}
  if(cur?.planId){const p=(W.st?.programs||[]).find(x=>String(x?.cloudPlanId||'')===String(cur.planId));if(p)return p}
  if(cur?.programName){const p=(W.st?.programs||[]).find(x=>String(x?.name||'')===String(cur.programName));if(p)return p}
  return null
 }
 function fullName(v){return String(v||'').trim().toLowerCase()}
 function sourceFromEntries(entries,ex){
  const list=W.WorkoutFocusFlow?.programEntries(entries)||entries||[],idMatches=ex?.sourceId?list.filter(x=>String(x?.sourceId||'')===String(ex.sourceId)):[],byName=list.find(x=>fullName(x?.n||x?.name)===fullName(ex?.n));
  const exact=list.find(x=>ex.programExerciseId&&String(x.id)===String(ex.programExerciseId))||byName||(idMatches.length===1?idMatches[0]:null);
  if(exact){if(Array.isArray(exact.sets))return exact;const count=Math.max(1,Number(exact.s)||1);return{...exact,method:exact.method||(/UNVRSL/i.test(exact.n||'')?'UNVRSL':/FST-7/i.test(exact.n||'')?'FST-7':/SLDR/i.test(exact.n||'')?'SLDR':/\bDS\b/i.test(exact.n||'')?'DS':'STANDARD'),sets:Array.from({length:count},()=>({w:num(exact.w),r:num(exact.r)}))}}
  const matches=idMatches.length?idMatches:list.filter(x=>same({n:x.n,sourceId:x.sourceId},ex.n,ex.sourceId));if(!matches.length)return null;
  if(matches.length===1)return sourceFromEntries(matches,{...ex,n:matches[0].n});
  const expanded=UNVRSL?.expandPlanEntries?UNVRSL.expandPlanEntries(matches):null;
  if(expanded?.sets?.length)return{...matches[0],n:base(ex.n),method:expanded.method,sets:expanded.sets};
  return{...matches[0],n:base(ex.n),method:/UNVRSL/i.test(matches.map(x=>x.n).join(' '))?'UNVRSL':'STANDARD',sets:matches.flatMap(x=>Array.from({length:Math.max(1,Number(x.s)||1)},()=>({w:num(x.w),r:num(x.r)})))}
 }
 function builtInSource(ex,cur){let r=null;try{if(typeof rmap!=='undefined'&&rmap?.get)r=rmap.get(`${cur?.w}-${cur?.c}`)}catch(_){}if(!r)r=(W.UNVRSL_ROUTINES||[]).find(x=>Number(x?.w)===Number(cur?.w)&&String(x?.c||'')===String(cur?.c||''));return sourceFromEntries(r?.e||[],ex)}
 function source(ex,cur){const live=cur?.freeWorkoutLiveBlocks?.find(b=>ex.programExerciseId&&String(b.id)===String(ex.programExerciseId));if(live)return sourceFromEntries([live],ex);const p=program(cur);if(!p)return builtInSource(ex,cur);const week=p?.weeks?.[Math.max(0,(N(cur?.w)||1)-1)];if(!week)return null;let days=week.days||[];const exact=days.find(d=>String(d?.name||'')===String(cur?.c||''));if(exact)days=[exact,...days.filter(d=>d!==exact)];for(const d of days){const s=sourceFromEntries(d.ex||[],ex);if(s)return s}return null}
 function isOwnerEightWeekPlan(cur){
  if(!cur||program(cur)||cur.programId||cur.planId||cur.programName)return false;
  const w=N(cur.w);if(!(w>=1&&w<=8)||!cur.c)return false;
  return(cur.ex||[]).some(ex=>ex?.mode!=='cardio'&&!!builtInSource(ex,cur))
 }
 function step(ex){return WorkoutDomain.profile(ex,workoutRegistry,st.exerciseWeightProfiles||{}).step}
 function round(v,s){return WorkoutDomain.roundWeight(v,{step:s,min:0})}
 function method(src,ex){return String(src?.method||ex?.method||'STANDARD').trim().toUpperCase()||'STANDARD'}
 function occurrenceIndex(ex,cur){const a=(cur.ex||[]).filter(x=>same(x,ex.n,ex.sourceId));const i=a.indexOf(ex);return i<0?0:i}
 function sourceWeight(src,ex,setIndex,cur){const sets=src?.sets||[];if(!sets.length)return 0;if((ex.set||[]).length>1)return num(sets[setIndex]?.w??sets.at(-1)?.w);const i=occurrenceIndex(ex,cur),m=method(src,ex),count=(cur.ex||[]).filter(x=>same(x,ex.n,ex.sourceId)).length;if(m==='UNVRSL'&&count>sets.length){const map=sets.length>=3?[0,1,0,1,0,1,2,2]:sets.length===2?[0,1,0,1,0,1,1,1]:[0,0,0,0,0,0,0,0];return num(sets[map[i]??map.at(-1)]?.w)}return num(sets[i]?.w??sets.at(-1)?.w)}
 function initializeSetWeights(cur){
  if(!cur||cur.ended)return;
  for(const ex of cur.ex||[]){
   if(['time','distance'].includes(WorkoutDomain.loadType(ex,workoutRegistry)))continue;
   const src=source(ex,cur),declared=src?.parameterOverrides?.weight?.mode||src?.weightMode;
   for(const [i,s] of (ex.set||[]).entries()){
    if(s.weightPolicyRevision===528)continue;
    const original=src?sourceWeight(src,ex,i,cur):N(s.assignedW??s.programW);
    const zeroAssigned=declared==='manual'&&['bodyweight_added','bodyweight_assisted','bodyweight_only','repetitions_only'].includes(WorkoutDomain.loadType(ex,workoutRegistry));
    const auto=declared==='auto'||(!src&&ex.programWeightMode==='adaptive')||!(original>0)&&!zeroAssigned;
    s.assignedW=auto?null:original??0;s.programW=auto?0:s.assignedW;s.weightMode=auto?'auto':'prescribed';
    if(!s.ok&&!s.skipped&&!s.manualOverride&&s.weightSource!=='manual'&&!s.dismissedRecommendation&&s.recommendationDecision?.status!=='applied'){
     if(auto&&(src||s.weightSource==='auto')){s.w='';s.plannedW='';s.launchW=0;s.recommendationOriginalWeight=0;delete s.autoInitialApplied;delete s.recommendationRestore;delete s.recommendationDecision}
     else if(!auto&&s.weightSource!=='recommendation'){s.w=s.assignedW;s.plannedW=s.assignedW;}
    }
    if(auto&&!src&&num(s.w)>0){s.autoInitialApplied=true;s.autoInitialWeight=s.w}
    s.selectedW=s.w;s.weightPolicyRevision=528;
   }
   const modes=new Set((ex.set||[]).map(s=>s.weightMode));
   ex.programWeightMode=modes.size>1?'mixed':modes.has('auto')?'adaptive':'prescribed';
  }
 }
 W.trainingInitializeSetWeights=initializeSetWeights;
 async function ensureLoadModel(){
  if(W.trainingLoadModel292?.run)return true;
  if(!document.querySelector('script[data-unvrsl-load-model-v292]')){const s=document.createElement('script');s.src='training-load-model.js?v=849';s.async=false;s.dataset.unvrslLoadModelV292='1';document.body.appendChild(s)}
  for(let i=0;i<40;i++){if(W.trainingLoadModel292?.run)return true;await new Promise(r=>setTimeout(r,50))}
  return !!W.trainingLoadModel292?.run
 }
 function clearRecommendationState(cur){
  delete cur.trainingLoadModelRevision;delete cur.trainingProgressionRevision;delete cur.trainingProgressionAt;delete cur.trainingLoadModelAt;
  (cur.ex||[]).forEach(ex=>{delete ex.trainingProgression315;delete ex.trainingProgression292;delete ex.trainingProgression291;delete ex.trainingProgression290;(ex.set||[]).forEach(s=>{delete s.recommendedW;delete s.trainingIntensity292;delete s.progressionGateV315;delete s.progressionGateV292;delete s.progressionGateV291;delete s.progressionGateV290})})
 }
 async function prepare(cur){
  if(!cur)return false;const p=program(cur);if((cur.programId||cur.planId)&&!p)return false;
  const ownerPlan=isOwnerEightWeekPlan(cur);cur.trainingWeightPolicy214=ownerPlan?'recommendation':'autoweight';
  let unresolved=false,adaptive=0,prescribed=0;
  lockLegacy(cur);W.equipmentAttachDefaults405?.(cur);clearRecommendationState(cur);
  for(const ex of cur.ex||[]){
   if(['time','distance'].includes(WorkoutDomain.loadType(ex,workoutRegistry)))continue;const src=source(ex,cur);if((cur.programId||cur.planId)&&!src){unresolved=true;continue}
   const launch=(ex.set||[]).map(s=>s.launchWeightCaptured206?num(s.launchW):([s.programW,s.plannedW,s.w].map(num).find(x=>x>0)||0)),sets=ex.set||[];
   const sourceWeights=sets.map((s,i)=>src?sourceWeight(src,ex,i,cur):0);
   const declaredMode=src?.parameterOverrides?.weight?.mode||src?.weightMode;
   const mode=declaredMode==='auto'?'adaptive':declaredMode==='manual'||sourceWeights.some(x=>x>0)?'prescribed':'adaptive';
   const seeds=sets.map((s,i)=>declaredMode==='auto'?0:sourceWeights[i]>0?sourceWeights[i]:num(launch[i]));
   ex.programWeightMode=mode;delete ex.recommendation194;delete ex.engine196Recommendation;delete ex.progression187;
   const activeMethod=method(src,ex);
   if(mode==='adaptive'){
    adaptive++;
    sets.forEach((s,i)=>{s.programW=0;if(!s.ok&&!s.manualOverride&&s.weightSource!=='manual'&&s.recommendationDecision?.status!=='applied'){const start=num(seeds[i]);s.w=start;s.plannedW=start;s.baselineW=start;s.baselineSource=start>0?'autoweight_seed':'adaptive_pending'}});
    ex.weightDecision=sets.some(s=>num(s.plannedW)>0)?'adaptive_seed':'calibration'
   }else{
    prescribed++;
    sets.forEach((s,i)=>{s.programW=num(seeds[i]);if(!s.ok&&!s.manualOverride&&s.weightSource!=='manual'&&s.recommendationDecision?.status!=='applied'){s.w=num(s.programW);s.plannedW=s.w;s.baselineW=s.w;s.baselineSource='program'}});
    ex.weightDecision='program'
   }
   ex.trainingEstimate200={...(ex.trainingEstimate200||{}),mode,method:activeMethod,mathOwner:MATH_OWNER}
  }
  if(unresolved)return false;
  initializeSetWeights(cur);
  if(cur.trainingReadinessDone)(cur.ex||[]).forEach(ex=>(ex.set||[]).forEach(s=>{if(!s.ok&&!s.skipped&&!s.manualOverride&&s.weightSource!=='manual'&&s.weightSource!=='auto'&&s.recommendationDecision?.status!=='applied'&&num(s.plannedW)>0)s.w=todayWeight(s.plannedW,ex,cur)}));
  cur.trainingWeightPolicy214=adaptive&&prescribed?'mixed':prescribed?'recommendation':'autoweight';
  cur.trainingEngineRevision=REV;cur.trainingEngineVersion=REV;cur.trainingPreparedAt=new Date().toISOString();cur.trainingMathOwner=MATH_OWNER;cur.trainingTrace200={adaptive,prescribed,policy:cur.trainingWeightPolicy214,mathOwner:MATH_OWNER};
  try{
   W.unvrslTrainingPrescriptionPrepareV292?.(cur);
   const ok=await ensureLoadModel();
   if(ok)await (W.trainingLoadModel292.schedule?.()??W.trainingLoadModel292.run(true));
   W.save?.();W.startPage?.()
  }catch(e){console.warn('training engine v295 prepare',e)}
  return true
 }
 function groupIndices(cur,k){const a=[];(cur.ex||[]).forEach((e,i)=>{if(key(e)===k)a.push(i)});return a}
 function fmtWeights(a){const vals=(a||[]).map(x=>num(x)).filter(x=>x>0),unique=[];vals.forEach(x=>{if(!unique.some(y=>Math.abs(y-x)<.001))unique.push(x)});if(!unique.length)return'—';return unique.map(x=>x.toLocaleString('ru-RU',{maximumFractionDigits:6})).join(' / ')}
 function todayWeight(v,ex,cur){
  if(N(v)==null)return null;
  try{const fn=W.unvrslTrainingReadinessWeightV292||W.trainingLoadModel292?.readinessWeight;if(typeof fn==='function'){const out=fn(num(v),ex,cur,step(ex));if(out!=null)return out}}catch(_){ }
  const f=cur?.trainingReadinessDone&&cur?.readinessAdjusted?num(cur?.readiness?.factor)||1:1;return f===1?num(v):round(num(v)*f,step(ex))
 }
 function readinessPercent(cur){if(!cur?.trainingReadinessDone||!cur?.readinessAdjusted)return'';const p=Math.round(((num(cur?.readiness?.factor)||1)-1)*1000)/10;return`${p>0?'+':''}${String(p).replace('.',',')}%`}
 function v292Ready(group,cur){return Number(cur?.trainingLoadModelRevision)===292&&group.some(ex=>ex?.trainingProgression292?.actualEffort===true||(ex?.set||[]).some(s=>s?.recommendation?.testWeekSuggestion))&&group.some(ex=>(ex?.set||[]).some(s=>N(s?.recommendedW)!=null&&!!s?.trainingIntensity292))}
 // Legacy entry points use the same rendered next-set action, never a bulk recalculation.
 function acceptLiveRecommendation(cur,item,rec,indices){
  const {e,s}=item;
  if(W.st?.current!==cur||!cur.ex.includes(e)||!e.set.includes(s))return false;
  if(!WorkoutDomain.acceptDisplayedRecommendation(s,rec))return false;
  s.recommendedW=s.w;e.weightDecision='recommendation';
  W.save?.();W.unvrslSyncWorkoutWeightsV604?.();enhanceDom();W.trainingLoadModel292?.schedule?.({exerciseIndices:indices});return true;
 }
 function applyRecommendation(k){
  const cur=W.st?.current;if(!cur)return;
  const groups=typeof groupIndexedEntries==='function'?groupIndexedEntries(cur.ex):cur.ex.map((x,i)=>({entries:[x],indices:[i]}));
  const group=groups.find(g=>g.entries.some(ex=>key(ex)===k));if(!group)return;
  const item=group.entries.flatMap(e=>(e.set||[]).filter(s=>!s.ok&&!s.skipped&&!s.testOmitted&&!WorkoutDomain.warmup(s)).map(s=>({e,s}))).find(x=>x.s.recommendation);
  if(item)acceptLiveRecommendation(cur,item,item.s.recommendation,group.indices);
 }
 function restoreProgram(k){const cur=W.st?.current;if(!cur)return;groupIndices(cur,k).forEach(i=>{const ex=cur.ex[i];if(ex?.programWeightMode!=='prescribed')return;(ex.set||[]).forEach(s=>{if(s.ok||s.skipped||s.manualOverride||s.weightSource==='manual'||num(s.programW)<=0)return;WorkoutDomain.clearLoadDecision(s);s.plannedW=num(s.programW);s.baselineW=s.plannedW;s.baselineSource='program';s.w=todayWeight(s.plannedW,ex,cur);s.selectedW=s.w});ex.weightDecision='program'});try{W.save?.();W.unvrslSyncWorkoutWeightsV604?.();enhanceDom()}catch(_){}setTimeout(enhanceDom,0)}
 function readiness(){const g=id=>num(document.getElementById(id)?.value||3),sl=g('te200Sleep'),en=g('te200Energy'),so=g('te200Sore'),st=g('te200Stress'),pos=v=>(v-1)/4,neg=v=>(5-v)/4,score=Math.round(pos(sl)*25+pos(en)*30+neg(so)*30+neg(st)*15);let percent=0;if(score<30)percent=-10;else if(score<50)percent=-7.5;else if(score<70)percent=-5;else if(score<85)percent=-2.5;return{sleep:sl,energy:en,soreness:so,stress:st,score,percent,factor:1+percent/100,skipped:false,at:new Date().toISOString()}}
 function item(id,label,left,right){return `<div class="te200-item"><b><span>${label}</span><span id="${id}V">3</span></b><input id="${id}" data-touched="0" type="range" min="1" max="5" value="3" oninput="this.dataset.touched='1';document.getElementById('${id}V').textContent=this.value;trainingUpdateReadiness200()"><div class="te200-scale"><span>${left}</span><span>${right}</span></div></div>`}
 function readinessText(d){const p=num(d?.percent),label=p<0?`Убавить ${String(Math.abs(p)).replace('.',',')}%`:'Оставить базовый вес';return{label,meta:`Готовность ${d?.score??0}/100 · решение применяется только после нажатия кнопки`}}
 function updateReadiness(){const ids=['te200Sleep','te200Energy','te200Sore','te200Stress'],fields=ids.map(id=>document.getElementById(id)),box=document.getElementById('te200ReadyResult'),button=document.getElementById('te200ApplyReadiness');if(!box||!button)return;const ready=fields.every(x=>x?.dataset?.touched==='1');if(!ready){box.className='te200-ready-result';box.innerHTML='<b>Оцени все четыре показателя</b><span>После этого появится расчёт от 0% до −10%</span>';button.disabled=true;button.textContent='Сначала оцени самочувствие';return}const d=readiness(),t=readinessText(d);box.className='te200-ready-result ready'+(d.percent<0?' down':'');box.innerHTML=`<b>${t.label}</b><span>${t.meta}</span>`;button.disabled=false;button.textContent=`${t.label} и открыть тренировку`}
 function readinessMarkup(){return `<div data-te200-flow="readiness"><div class="sheet-grabber"></div><h2>Самочувствие перед тренировкой</h2><div class="muted">Хорошее самочувствие не увеличивает вес. При отклонениях сайт предложит снизить его до −10%. Ты увидишь результат и сам выберешь: применить его или оставить базовый вес.</div><div class="te200-ready">${item('te200Sleep','Сон','плохо','отлично')}${item('te200Energy','Энергия','низкая','высокая')}${item('te200Sore','Крепатура','нет','сильная')}${item('te200Stress','Стресс','низкий','высокий')}</div><div id="te200ReadyResult" class="te200-ready-result"><b>Оцени все четыре показателя</b><span>После этого появится расчёт от 0% до −10%</span></div><button id="te200ApplyReadiness" class="btn primary full" disabled onclick="trainingConfirmReadiness200(true)">Сначала оцени самочувствие</button><button class="btn full" style="margin-top:10px" onclick="trainingConfirmReadiness200(false)">Оставить базовый вес</button><div class="te200-explicit">Если в программе уже указан вес, он остаётся плановым, а рекомендация применяется только вручную. Автовес включается только для упражнений без заданного веса.</div></div>`}
 function preparingMarkup(){return `<div data-te200-flow="preparing"><div class="sheet-grabber"></div><div class="te200-preparing-view"><h2>Подготавливаем тренировку</h2><div class="muted">Проверяем программу и рассчитываем рабочие веса по истории тренировок.</div></div></div>`}
 let pendingStart=null,startingAfterReadiness=false,checkingStart=null;
 function showReadiness(){const cur=W.st?.current;if(!cur)return;pendingStart=null;cur.trainingReadinessPromptShown=true;try{W.save?.()}catch(_){}W.modal?.(readinessMarkup())}
 function askBeforeStart(fn,args,ctx,arcadeTicket=null){pendingStart={fn,args:Array.from(args||[]),ctx,before:W.st?.current||null,arcadeTicket};W.modal?.(readinessMarkup())}
 function requestProgramStart(pid,wi,di){
  if(W.intakeDraftBlocked?.(W.programById?.(pid)))return false;
  const fn=typeof W.beginProgramDay==='function'?W.beginProgramDay:W.programBeginDayCoreV382;
  if(typeof fn!=='function'){W.toast?.('Запуск тренировки ещё загружается');return false}
  W.__unvrslPendingProgramStartV382={pid:String(pid),wi:Number(wi)||0,di:Number(di)||0,at:Date.now(),source:'program-editor'};
  askBeforeStart(fn,[pid,Number(wi)||0,Number(di)||0],W);return true
 }
 function requestArcadeStart(ticket){
   if(W.st?.current)return W.nav?.('start');
   const launch=W.UNVRSLArcade?.resolveLaunch(ticket);
   const fn=launch&&W[launch.fn];
   if(typeof fn!=='function'){W.toast?.('Тренировка Аркады недоступна');return false}
   if(launch.fn==='beginProgramDay'){
    W.__unvrslPendingProgramStartV382={pid:launch.args[0],wi:launch.args[1],di:launch.args[2],at:Date.now(),source:'arcade'};
   }
   askBeforeStart(fn,launch.args,W,ticket);return true;
 }
 function readinessData(adjust){return adjust?readiness():{sleep:null,energy:null,soreness:null,stress:null,score:null,percent:0,factor:1,skipped:true,at:new Date().toISOString()}}
 function attachReadiness(cur,d,adjust){cur.readiness=d;cur.readinessUsed=!!adjust;cur.readinessAdjusted=!!adjust&&Math.abs(d.factor-1)>.001;cur.trainingReadinessDone=true;cur.trainingReadinessPromptShown=true;W.st.readinessLog.push({date:cur.date,sessionId:cur.id,...d})}
 async function confirm(adjust,manualPercent=null){
  if(adjust){const fields=['te200Sleep','te200Energy','te200Sore','te200Stress'].map(id=>document.getElementById(id));if(fields.some(x=>!x||x.dataset.touched!=='1')){W.toast?.('Оцени все четыре показателя');return}}
  const d=readinessData(adjust);
  if(adjust&&N(manualPercent)!=null){
    const percent=Math.max(-10,Math.min(0,N(manualPercent)));
    Object.assign(d,{autoPercent:d.percent,percent,factor:1+percent/100,manual:true});
  }
  if(pendingStart){
   const p=pendingStart;
   if(checkingStart===p)return;
   if(p.arcadeTicket&&!W.UNVRSLArcade?.resolveLaunch(p.arcadeTicket)){pendingStart=null;W.toast?.('Тренировка Аркады больше недоступна');W.closeModal?.();return}
   const access=W.unvrslCheckAssignedWorkoutAccess?.(p.args[0]);
   if(access){
    const sheet=document.getElementById('sheet')?.firstElementChild;
    checkingStart=p;
    let allowed;
    try{allowed=await access}finally{if(checkingStart===p)checkingStart=null}
    if(!allowed||pendingStart!==p||!sheet?.isConnected||!document.getElementById('modal')?.classList.contains('show'))return;
   }
   if(p.arcadeTicket&&!W.UNVRSLArcade?.resolveLaunch(p.arcadeTicket)){pendingStart=null;W.toast?.('Тренировка Аркады больше недоступна');W.closeModal?.();return}
   pendingStart=null;document.documentElement?.classList?.add('te200-preparing');startingAfterReadiness=true;
   try{p.fn.apply(p.ctx,p.args)}finally{startingAfterReadiness=false}
   const cur=W.st?.current;if(!cur||cur===p.before){pendingStart=p;document.documentElement?.classList?.remove('te200-preparing');return}
   if(p.arcadeTicket){try{W.UNVRSLArcade?.captureStarted(cur,p.arcadeTicket)}catch(error){console.warn('Arcade local receipt unavailable',error)}}
   captureLaunchWeights(cur);attachReadiness(cur,d,adjust);W.__unvrslPendingProgramStartV382=null;try{W.save?.();W.modal?.(preparingMarkup())}catch(_){}
   busy=true;last=String(cur.id||'');
   try{await prepare(cur);enhanceDom()}catch(e){console.warn('v295 prepare before reveal',e);W.toast?.('Не удалось подготовить веса')}finally{busy=false;document.documentElement?.classList?.remove('te200-preparing');try{W.closeModal?.()}catch(_){}}
   setTimeout(tick,0);return
  }
  const cur=W.st?.current;if(!cur)return;lockLegacy(cur);attachReadiness(cur,d,adjust);(cur.ex||[]).forEach(ex=>{(ex.set||[]).forEach(s=>{if(s.ok||s.skipped||s.manualOverride||s.weightSource==='manual'||s.weightSource==='auto'||s.recommendationDecision?.status==='applied'||num(s.plannedW)<=0)return;s.w=todayWeight(s.plannedW,ex,cur)})});try{W.save?.();W.startPage?.();W.closeModal?.()}catch(_){}try{await (W.trainingLoadModel292?.schedule?.()??W.trainingLoadModel292?.run?.(true))}catch(_){}setTimeout(enhanceDom,0);if(adjust)W.toast?.(readinessText(d).label)
 }
 function domSignature(cur){return JSON.stringify([cur.id,cur.trainingWeightPolicy214,cur.trainingLoadModelRevision||0,cur.programWeekNumber||cur.w,cur.dayRole,cur.weeklyLoadProfile?.focus,!!cur.trainingReadinessDone,!!cur.readinessAdjusted,cur.readiness?.score??null,(cur.ex||[]).map(ex=>[key(ex),ex.programWeightMode,ex.weightDecision,ex.trainingProgression292?.action||'',ex.trainingProgression292?.reason||'',(ex.set||[]).map(s=>[s.dismissedRecommendation,s.testOmitted,num(s.programW),num(s.recommendedW),!!s.trainingIntensity292,num(s.plannedW),num(s.w),!!s.ok,s.actualReps,s.actualRpe,s.recommendation?.repRange,s.recommendation?.basis?.date,s.recommendation?.excludedHistory,s.recommendation?.strength,s.recommendation?.conflict,s.recommendation?.nextSetSuggestion?.weight,s.recommendation?.proposalKey,s.recommendation?.reason,s.recommendation?.currentOneRepMax,s.recommendation?.systemLoadPrescription,s.recommendation?.setRepGoal,s.recommendation?.shortSetInterval,s.recommendation?.readinessLoad,s.recommendation?.fatigue?.suggestDeload,s.recommendation?.predictionStats?.firstSetCount,s.recommendation?.strength?.confidenceReason,s.recommendation?.strength?.qualitySessionCount,s.recommendation?.strength?.qualitySetCount,s.recommendation?.systemStrength?.confidenceReason,s.recommendation?.systemStrength?.qualitySessionCount,s.recommendation?.systemStrength?.qualitySetCount,s.recommendation?.canApply,s.recommendation?.planPreserved,s.recommendation?.action,s.recommendation?.calculatedWeight,s.recommendation?.weeklyIntensity,s.recommendation?.nextSetSuggestion?.reason])])])}
 // Recommendation panels can change height above the user's current set.
 // Anchor an existing row/header; never replace or refocus the workout inputs.
 let lastInteractionRow=null;
 for(const event of ['pointerdown','focusin','click'])document.addEventListener?.(event,e=>{const row=e.target?.closest?.('#start .setrow');if(row)lastInteractionRow=row},true);
 function viewportAnchor(root){
  if(!root.classList.contains('active')||document.getElementById('modal')?.classList.contains('show'))return null;
  const top=Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom||0),bottom=W.innerHeight-120;
  const visible=node=>{if(!node?.isConnected)return false;const r=node.getBoundingClientRect();return r.bottom>top+4&&r.top<bottom};
  const node=visible(lastInteractionRow)?lastInteractionRow:W.scrollY>0?[...root.querySelectorAll('.exname,.setrow,.workout-finish-card')].find(visible):null;
  return node?{node,top:node.getBoundingClientRect().top}:null;
 }
 function restoreViewportAnchor(anchor){
  if(!anchor?.node.isConnected)return;
  const delta=anchor.node.getBoundingClientRect().top-anchor.top;
  if(Math.abs(delta)>1)(W.unvrslScrollBy||W.scrollBy).call(W,{top:delta,left:0,behavior:'auto'});
 }
 function enhanceDom(){const cur=W.st?.current,root=document.getElementById('start');if(!cur||!root)return;if(root.contains(document.activeElement)&&document.activeElement?.matches?.('input,textarea,select'))return;const sig=domSignature(cur);if(root.dataset.te200Sig===sig&&root.querySelector('.te200-readiness'))return;const anchor=viewportAnchor(root);root.querySelectorAll('.te200-rec,.te200-auto,.te200-readiness,.te405-next,.te200-stage-percent').forEach(x=>x.remove());const cards=[...root.querySelectorAll('.exercise')],seen=new Set();
  const groups=typeof groupIndexedEntries==='function'?groupIndexedEntries(cur.ex):cur.ex.map((e,i)=>({entries:[e],indices:[i]}));
  groups.forEach((group,index)=>{const ex=group.entries[0],card=cards[index];if(!card||['time','distance'].includes(WorkoutDomain.loadType(ex,workoutRegistry)))return;const pending=group.entries.flatMap(e=>(e.set||[]).filter(s=>!s.ok&&!s.skipped&&!s.testOmitted&&!WorkoutDomain.warmup(s)).map(s=>({e,s}))),item=pending.find(x=>x.s.recommendation);if(!item)return;
   const rec=item.s.recommendation;if(rec.proposalKey&&item.s.dismissedRecommendation===rec.proposalKey)return;
   const liveHint=item.s.recommendation?.nextSetSuggestion;
   const el=document.createElement('div');el.className='te200-rec';el.dataset.recommendationOwner=MATH_OWNER;
   const showHint=()=>{};
   if(rec.systemLoadPrescription?.blocked){el.textContent=rec.reason;card.querySelector('.row')?.insertAdjacentElement('afterend',el);return;}
   if(rec.backoffPending){
     el.textContent='Запиши контрольную попытку. Вес объёмных подходов будет рассчитан от подтверждённого результата.';
     card.querySelector('.row')?.insertAdjacentElement('afterend',el);return;
   }
   if(!rec.sessionIds?.length&&!rec.nextSetSuggestion&&!rec.testWeekSuggestion){el.textContent=rec.excludedHistory?`Тренировка ${rec.excludedHistory.date} не объединена с текущей: ${rec.excludedHistory.reason}. Проверь оборудование или тип нагрузки.`:group.entries.some(e=>e.programWeightMode==='prescribed')?'Плановый вес сохранён. После первого выполненного подхода запиши повторы и RPE – следующая тренировка получит рекомендацию.':'С этим оборудованием пока нет истории – укажи комфортный вес, затем фактические повторы и RPE. После тренировки появится рекомендация.';if(W.WorkoutFocusFlow?.needsCalibration(item.e,item.s,WorkoutDomain,workoutRegistry)){const button=document.createElement('button');button.type='button';button.className='wf-launch';button.textContent='Тестовые подходы · рассчитать вес';button.onclick=()=>W.openLoadCalibration?.(cur.ex.indexOf(item.e));el.appendChild(button)}card.querySelector('.row')?.insertAdjacentElement('afterend',el);showHint();return}
   const fmt=(v,digits=1)=>v!=null&&Number.isFinite(Number(v))?Number(v).toLocaleString('ru-RU',{maximumFractionDigits:digits}):'—',range=rec.repRange,repText=WorkoutDomain.repRangeText(item.e,range);
   const type=WorkoutDomain.loadType(ex,workoutRegistry),suggested=WorkoutDomain.applicationWeight(rec)??WorkoutDomain.recommendationWeight(rec),weightText=WorkoutDomain.pairedLoad(ex,workoutRegistry,item.s)?`${WorkoutDomain.weightText(ex,suggested,workoutRegistry,item.s)} кг`:type==='bodyweight_only'?'свой вес':type==='per_dumbbell'?`${fmt(suggested,6)} кг на гантель`:type==='per_side'?`${fmt(suggested,6)} кг на сторону`:type==='bodyweight_assisted'?`${fmt(suggested,6)} кг помощи`:type==='bodyweight_added'?`свой вес + ${fmt(suggested,6)} кг`:`${fmt(suggested,6)} кг`;
   const title=document.createElement('div');title.className='te200-rec-main';const b=document.createElement('b');b.textContent=`${rec.action==='stop'?'Нужна проверка':item.s.weightMode==='auto'&&!rec.nextSetSuggestion?'Автовес':rec.planPreserved?'План сохранён, нужна проверка':rec.nextSetSuggestion?'Следующий подход':rec.methodStage==='test_attempt'?'Тестовая попытка':rec.methodStage==='isolation_test'?'Проверка рабочего веса':rec.backoffPreview?'Back-off после теста, предварительно':'Рекомендация на подход'}: ${weightText} · ${repText} повт.`;title.append(b);
   const quick=document.createElement('div');quick.className='te200-rec-quick';
   quick.textContent=`W${cur.programWeekNumber||cur.w||1} · ${ex.set?.length||0} подходов · RIR ${fmt(10-rec.targetEffort.hi)}–${fmt(10-rec.targetEffort.lo)}`;
   title.append(quick);
   const goal=pending.find(({s})=>s.recommendation?.setRepGoal&&
     Math.abs((N(s.w)??-1)-s.recommendation.setRepGoal.weight)<1e-6)?.s.recommendation.setRepGoal;
   const addHint=value=>{const note=document.createElement('div');note.className='te200-rec-quick';note.textContent=value;title.append(note)};
   if(goal)addHint(`Цель · подход ${goal.position}: ${goal.reps} повт. при RIR ${fmt(goal.rirMin)}–${fmt(goal.rirMax)}`);
   group.entries.forEach((e,local)=>{
     const ei=group.indices[local];
     (e.set||[]).forEach((s,si)=>{
       const r=s.recommendation,basis=r?.systemLoadPrescription;
       if(s.ok||s.skipped||s.testOmitted||!basis?.stage||basis.effectivePercent==null||r.canApply===false)return;
       const row=card.querySelector(`.setrow .check[onclick="toggleSet(${ei},${si})"]`)?.closest('.setrow');
       if(!row)return;
       const weight=WorkoutDomain.applicationWeight(r),line=document.createElement('div');
       if(weight==null)return;
       const value=weight===0?'Свой вес':`+${WorkoutDomain.weightText(e,weight,workoutRegistry,s)} кг`;
       line.className='prev-set te200-stage-percent';
       line.textContent=`Расчёт: ${value} · ${fmt(basis.effectivePercent)}% от ${basis.percentLabel}`;
       row.insertAdjacentElement('afterend',line);
     });
   });
   if(rec.systemLoadPrescription?.belowBodyWeight)addHint('Цель ниже массы тела. Для меньшей нагрузки нужна помощь тренажёра.');
   if(rec.shortSetInterval)addHint(`Между отметками ${rec.shortSetInterval.elapsed} сек. Отдых по плану ${rec.shortSetInterval.planned} сек.`);
   const beforeReadiness=rec.readinessLoad?.before??(cur.readinessAdjusted&&item.s.weightMode==='prescribed'&&!rec.nextSetSuggestion?N(item.s.assignedW??item.s.programW):null);
   if(beforeReadiness!=null&&suggested!=null&&(rec.readinessLoad||item.s.weightSource!=='manual')){
     const after=rec.readinessLoad?suggested:N(item.s.w);
     if(after!=null&&Math.abs(beforeReadiness-after)>1e-6)addHint(`С учётом самочувствия · ${WorkoutDomain.weightText(item.e,beforeReadiness,workoutRegistry,item.s)} → ${WorkoutDomain.weightText(item.e,after,workoutRegistry,item.s)} кг`);
   }
   if(rec.action==='hold'&&rec.reasonCodes?.includes('LOW_STRENGTH_CONFIDENCE')){
     const note=document.createElement('div');note.className='te200-rec-quick';
     note.textContent='Прибавка отложена. После первого подхода запиши повторы и RPE или RIR.';
     title.append(note);
   }
   const metrics=document.createElement('details');metrics.className='te200-rec-metrics';
   const metricsLabel=document.createElement('summary');metricsLabel.textContent='История и расчёт веса';
   metrics.append(metricsLabel);
   const planned=N(item.s.assignedW??(item.s.weightMode==='auto'?null:item.s.programW??item.s.plannedW??item.s.w));
   if(suggested!=null&&planned!=null&&Math.abs(planned-suggested)>1e-6){const comparison=document.createElement('div');comparison.className='te406-plan-comparison';const plan=document.createElement('div'),calculated=document.createElement('div');plan.textContent=`Назначено тренером: ${WorkoutDomain.weightText(ex,planned,workoutRegistry,item.s)} кг`;calculated.textContent=`Расчётная рекомендация: ${weightText}`;comparison.append(plan,calculated);title.append(comparison)}
   if(rec.basis){const basis=document.createElement('div');basis.className='te406-basis';basis.textContent=`История: ${rec.strength?.sessionCount||rec.sessionIds.length} тренировок · ${rec.strength?.setCount||0} подходов${(rec.strength?.estimate??rec.basis.estimatedOneRepMax)?` · ${rec.systemLoadPrescription?'историческая оценка только отягощения':'расчётный 1ПМ'} ≈ ${fmt(rec.strength?.estimate??rec.basis.estimatedOneRepMax)} кг`:''}${item.s.assignedW!=null?` · назначено ${WorkoutDomain.weightText(ex,rec.basis.planned,workoutRegistry,item.s)} кг`:''}`;metrics.append(basis)}
   if(rec.systemLoadPrescription){
     const sys=rec.systemLoadPrescription,current=document.createElement('div');current.className='te410-week';current.textContent=`Масса тела ≈ ${fmt(sys.bodyWeight)} кг · 1ПМ полной нагрузки ≈ ${fmt(sys.totalOneRepMax)} кг · эквивалент отягощения +${fmt(sys.additionalEquivalent)} кг. База процентов: ${rec.percentageBasis==='trainingMax'?`тренировочный максимум ≈ ${fmt(sys.totalTrainingMax)} кг`:'1ПМ полной нагрузки'}. В журнале указан дополнительный вес.`;metrics.append(current);
   }else if(rec.currentOneRepMax>0){
     const current=document.createElement('div');current.className='te410-week';
     current.textContent=`Актуальный 1ПМ ≈ ${fmt(rec.currentOneRepMax)} кг${rec.strengthProvisional?' · предварительная калибровка 70–75%':''} · TM ≈ ${fmt(rec.trainingMax)} кг · ${rec.strengthSourceSessions.length} рабочих тренировок. Исторический средний ≈ ${fmt(rec.historicalOneRepMax)} кг. Основа процентов: ${rec.percentageBasis==='trainingMax'?'TM':'актуальный 1ПМ'}`;
     metrics.append(current);
   }
   const strengthEvidence=rec.systemLoadPrescription?rec.systemStrength:rec.strength;
   if(strengthEvidence?.estimate>0&&strengthEvidence.confidenceReason){
     const confidence=document.createElement('div');confidence.className='te410-week';
     confidence.textContent=`Уверенность в 1ПМ ${strengthEvidence.confidence} · рабочих дней ${strengthEvidence.qualitySessionCount} · рабочих подходов ${strengthEvidence.qualitySetCount}${strengthEvidence.ageDays!=null?` · последняя оценка ${strengthEvidence.ageDays} дн. назад`: ''}. ${strengthEvidence.confidenceReason.replace(/\.$/,'')}.`;
     metrics.append(confidence);
     if(strengthEvidence.confidence==='низкая'&&strengthEvidence.sensitivity){
       const variation=document.createElement('div');variation.className='te410-week';
       variation.textContent=`При ошибке оценки запаса на 1 повтор последний подход даёт ориентир ${fmt(strengthEvidence.sensitivity.low)}–${fmt(strengthEvidence.sensitivity.high)} кг.`;
       metrics.append(variation);
     }
   }
   if(!rec.systemLoadPrescription&&rec.strengthSmoothingAlpha!=null){
     const trends={confirmed_growth:'устойчивый рост',confirmed_decline:'устойчивое снижение',single_decline:'единичное снижение',unconfirmed_growth:'рост ещё проверяется',stable:'стабильный уровень'};
     const trend=document.createElement('div');trend.className='te410-week';
     trend.textContent=`Динамика 1ПМ: ${trends[rec.strengthTrend]||'недостаточно данных'} · вес новой тренировки ${Math.round(rec.strengthSmoothingAlpha*100)}% · ограничение ${fmt(rec.strengthMaxChangePct)}% на шаг.`;
     metrics.append(trend);
   }
   if(!rec.systemLoadPrescription&&rec.confirmedOneRepFloor>0){
     const confirmed=document.createElement('div');confirmed.className='te410-week';
     confirmed.textContent=`Подтверждённый сингл: ${fmt(rec.confirmedOneRepFloor)} кг · ${rec.confirmedOneRepFloorDate||'дата неизвестна'}${rec.confirmedOneRepFloorApplied?' · нижняя граница актуального 1ПМ':''}. Не равен прогнозному максимуму.`;
     metrics.append(confirmed);
   }
   if(rec.excludedHistory){const skip=document.createElement('div');skip.className='te410-week';skip.textContent=`Есть более новая тренировка ${rec.excludedHistory.date}, но она не объединена с этой: ${rec.excludedHistory.reason}. Проверь настройки упражнения и оборудования.`;metrics.append(skip)}
   if(rec.weeklyIntensity){const week=document.createElement('div');week.className='te410-week';const wi=rec.weeklyIntensity;week.textContent=`Неделя: ${fmt(wi.min)}–${fmt(wi.max)}%${wi.estimatedMin!=null?` · коридор ≈ ${fmt(wi.estimatedMin)}–${fmt(wi.estimatedMax)} кг`:''}${(rec.testWeekSuggestion||wi.applied)?' · учтено в весе':' · диапазон повторений имеет приоритет'}`;metrics.append(week)}
   if(rec.adaptiveStart?.applied){const a=rec.adaptiveStart,forecast=document.createElement('div');forecast.className='te410-week';forecast.textContent='Работоспособность сегодня ≈ '+fmt(a.capacity)+' кг · последняя оценка '+fmt(a.recent)+' кг ('+a.date+') · стабильный 1ПМ не изменён. По повторам/RIR: '+fmt(a.low)+'–'+fmt(a.high)+' кг. Выбран '+fmt(a.selected.weight,6)+' кг из доступных нагрузок.';metrics.append(forecast)}
   if(rec.series){const series=document.createElement('div');series.className='te410-week';series.textContent=`Прошлая серия: ${rec.series.reps.join(' / ')} · ${rec.series.completed} из ${rec.series.planned} подходов${rec.repetitionGoal!=null&&!goal?` · цель следующей серии: ${rec.repetitionGoal} повторений суммарно при заданном усилии`:''}`;metrics.append(series)}
   if(rec.recoveryEvidenceExcluded>0){const note=document.createElement('div');note.className='te410-week';note.textContent=`Разгрузочных/восстановительных тренировок пропущено при расчёте: ${rec.recoveryEvidenceExcluded}${rec.recoveryEvidenceLastDate?` · последняя ${rec.recoveryEvidenceLastDate}`:''}. Результаты остаются в истории.`;metrics.append(note)}
   if(rec.calibration?.applied){const calibration=document.createElement('div');calibration.className='te410-week';calibration.textContent=`Личная поправка: ${Math.round((rec.calibration.factor-1)*1000)/10}% · проверено ${rec.calibration.samples} прошлых прогнозов`;metrics.append(calibration)}
   if(rec.prediction||rec.predictionStats?.count||rec.enduranceModel?.days){
     const predict=document.createElement('details');predict.className='te410-week';
     const label=document.createElement('summary');label.textContent='Прогноз и точность подбора';predict.append(label);
     const line=t=>{const el=document.createElement('div');el.className='small muted';el.textContent=t;predict.append(el)};
     const f=rec.prediction,stats=rec.predictionStats,m=rec.enduranceModel;
     if(f){line('Прогноз: ≈ '+fmt(f.predictedReps)+' повт. при RPE '+fmt(f.targetRpe)+' · '+fmt(f.weight,6)+' кг. '+(f.predictedRpe>10?'Цель '+fmt(f.targetReps)+' повт. выше прогнозируемого предела.':'При '+fmt(f.targetReps)+' повт. расчётное RPE ≈ '+fmt(f.predictedRpe)+'.'));}
     if(m?.applied)line('Работоспособность в подходе '+(m.position+1)+': '+fmt(m.retention*100)+'% от первого · проверено на '+m.validationDays+' независимых тренировках.');
     else if(m?.days)line('Индивидуальная выносливость: '+m.days+' сопоставимых дней из минимум 6; поправка пока не подтверждена.');
     if(stats?.count){
       line('Проверено '+stats.count+' подходов за '+stats.days+' дней · попадание в повторы '+fmt(stats.repsHit)+'% · в RPE '+fmt(stats.effortHit)+'% · в обе цели '+fmt(stats.jointHit)+'%.');
       if(stats.eligibleCount>stats.count)line('Прогноз есть для '+stats.count+' из '+stats.eligibleCount+' подходов с оценкой усилия.');
       if(stats.firstSetCount)line('Первый подход: '+fmt(stats.firstSetHit)+'% в обе цели · '+stats.firstSetCount+' проверок.');
       if(stats.completeSeriesCount)line('Вся серия: '+fmt(stats.completeSeriesHit)+'% в обе цели · '+stats.completeSeriesCount+' полных серий.');
       if(stats.shadowAlternatives)line('Альтернативных стартовых весов в наблюдении: '+stats.shadowAlternatives+'. Их точность оценивается после применения.');
       line('Средняя абсолютная ошибка: '+fmt(stats.repMAE)+' повт. при одинаковом усилии; '+fmt(stats.rpeMAE)+' RPE при одинаковом числе повторов. Признаки завышения: '+stats.tooHeavy+' · занижения: '+stats.tooLight+'.');
     }else line('Статистика появится после выполнения подходов с сохранённым прогнозом.');
     line('Наблюдательный режим: прогноз не меняет рабочие веса и 1ПМ.');metrics.append(predict);
   }
   if(rec.conflict){const warning=document.createElement('div');warning.className='te410-week';warning.textContent=rec.conflict;metrics.append(warning)}

   if(['test_preparation','test_attempt','isolation_test','backoff'].includes(rec.methodStage)||['UNVRSL','SLDR','DS','FST-7'].includes(WorkoutDomain.method(item.e,item.s))){const stages=document.createElement('details'),head=document.createElement('summary');head.textContent='Вес по этапам';stages.append(head);pending.forEach(({e,s},i)=>{const row=document.createElement('div');row.className='small muted';const r=s.recommendation;if(!r)return;row.textContent=`${s.phaseLabel||s.label||s.role||`Подход ${i+1}`}: ${WorkoutDomain.weightText(e,WorkoutDomain.applicationWeight(r)??WorkoutDomain.recommendationWeight(r),workoutRegistry,s)} кг${r.systemLoadPrescription?.effectivePercent!=null?` · ${fmt(r.systemLoadPrescription.effectivePercent)}% от ${r.systemLoadPrescription.percentLabel}`:''} · ${r.repRange.lo===r.repRange.hi?r.repRange.lo:`${r.repRange.lo}–${r.repRange.hi}`} повт.`;stages.append(row)});metrics.append(stages)}
   if(rec.equipmentName){const equipment=document.createElement('div');equipment.className='te410-equipment';equipment.textContent=`Оборудование: ${rec.equipmentName} · история считается отдельно`;metrics.append(equipment)}
   if(rec.correctionPolicy?.blocked){const warning=document.createElement('div');warning.className='te410-week';warning.textContent='Для этого упражнения проверь тип нагрузки и настройки оборудования перед применением';metrics.append(warning)}
   const context=document.createElement('div');context.className='te410-week';context.textContent=`W${cur.programWeekNumber||cur.w||1} · ${cur.dayRole||'Middle'} · ${cur.weeklyLoadProfile?.focus||cur.programWeekFocus||''} · ${ex.set?.length||0} подходов · RPE ${fmt(rec.targetEffort.lo)}–${fmt(rec.targetEffort.hi)}, RIR ${fmt(10-rec.targetEffort.hi)}–${fmt(10-rec.targetEffort.lo)}${!rec.weeklyCalculated&&rec.allowedWeightRange?` · коридор по повторам и RPE ≈ ${fmt(rec.allowedWeightRange.min)}–${fmt(rec.allowedWeightRange.max)} кг`:''}${rec.calculatedWeight!=null?` · расчёт ${fmt(rec.calculatedWeight,2)} кг`:''}`;metrics.append(context);
   const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Почему этот вес?';detail.append(summary);const text=document.createElement('p');text.className='small muted';text.textContent=`${rec.reason}. Цель: ${repText} повт., RPE ${fmt(rec.targetEffort.lo)}–${fmt(rec.targetEffort.hi)}. ${rec.nextSetSuggestion?`После подхода сегодня: ${rec.nextSetSuggestion.reason}, ${fmt(rec.nextSetSuggestion.weight,6)} кг. `:''}${rec.previous==null?'Нет прошлой сопоставимой нагрузки':`Изменение: ${rec.delta>0?'+':''}${fmt(rec.delta,6)} кг`}. Шаг: ${fmt(rec.step,6)} кг. Уверенность в рекомендации: ${rec.confidence}. ${rec.rounding}. Прошлые подходы: ${rec.evidence.join('; ')||'нет'}`;detail.append(text);if(rec.systemStrength?.estimate>0){const sys=document.createElement('div');sys.className='small muted';sys.textContent='Расчётный 1ПМ полной нагрузки: '+fmt(rec.systemStrength.estimate,1)+' кг · масса тела '+fmt(rec.systemStrength.bodyWeight,1)+' кг. Рабочий вес и журнал показывают только дополнительное отягощение.';detail.append(sys)}if(rec.fatigue?.score!=null){const fatigue=document.createElement('div');fatigue.className='small muted';fatigue.textContent='Индекс признаков усталости: '+rec.fatigue.score+'/100 · по '+rec.fatigue.evidenceCount+' сопоставимым тренировкам (ориентир, не диагноз)';detail.append(fatigue)}if(rec.returnPlan?.checkSuggested){const note=document.createElement('div');note.className='small muted';note.textContent='Без подтверждённой рабочей нагрузки: '+rec.returnPlan.days+' дн.'+(rec.returnPlan.exposureDays!=null&&rec.returnPlan.exposureDays!==rec.returnPlan.days?' · последнее выполнение '+rec.returnPlan.exposureDays+' дн. назад':'')+' · '+(rec.returnPlan.applied?'временная поправка к стартовому весу':'проверь рабочую нагрузку по первому подходу');detail.append(note)}if(rec.strength?.sources?.length){const source=document.createElement('div');source.className='te410-equipment';source.textContent=`Учтены: ${rec.strength.sources.map(x=>`${String(x.date).slice(0,10)} · ${x.method} · ${fmt(x.weight,6)} × ${x.reps}${x.rpe!=null?` @${fmt(x.rpe)}`:''}`).join('; ')}`;detail.append(source)}if(!rec.systemLoadPrescription&&rec.strength?.protocols){const means=document.createElement('div');means.className='small muted';means.textContent='Оценки по протоколам: '+Object.entries(rec.strength.protocols).map(([name,p])=>`${name}: ${fmt(Number(p.estimate.toFixed(1)))} кг (${p.sets} подходов)`).join('; ');detail.append(means)}metrics.append(detail);title.append(metrics);el.append(title);
   if(!rec.planPreserved&&rec.canApply!==false&&rec.action!=='stop'&&WorkoutDomain.applicationWeight(rec)!=null){
    const actions=document.createElement('div');actions.className='te200-rec-actions';
    const button=document.createElement('button');button.type='button';button.className='te200-rec-apply';button.textContent='Применить';
    button.onclick=()=>{
     if(!acceptLiveRecommendation(cur,item,rec,group.indices)){
      delete root.dataset.te200Sig;enhanceDom();W.toast?.('Рекомендация обновилась. Проверь вес и примени снова');
     }
    };
    actions.append(button);
    const cancel=document.createElement('button');cancel.type='button';cancel.className='btn';cancel.textContent='Отменить';
    cancel.onclick=()=>{if(W.st?.current!==cur||!item.e.set.includes(item.s))return;if(item.s.recommendation?.proposalKey===rec.proposalKey)WorkoutDomain.dismissRecommendation(item.s,rec);W.save();W.unvrslSyncWorkoutWeightsV604?.();enhanceDom()};
    actions.append(cancel);el.append(actions);
   }
   card.querySelector('.row')?.insertAdjacentElement('afterend',el);
   showHint();
  });
  const head=root.querySelector('.workout-head')||root.firstElementChild;if(head){const b=document.createElement('button');b.className='te200-readiness'+(cur.trainingReadinessDone?' done':'');b.type='button';const rp=readinessPercent(cur);b.textContent=cur.trainingReadinessDone?(cur.readiness?.skipped?'Самочувствие · базовый вес':rp?`Самочувствие · ${rp}`:'Самочувствие · вес оставить'):'Самочувствие · рассчитать коррекцию';b.onclick=showReadiness;head.insertAdjacentElement('afterend',b)}root.dataset.te200Sig=sig;restoreViewportAnchor(anchor)
 }
 let last='',busy=false;
 function assignStart(name,fn){W[name]=fn;try{if(name==='begin')begin=fn;else if(name==='beginProgramDay')beginProgramDay=fn;else if(name==='beginRemotePlan')beginRemotePlan=fn}catch(_){}}
 function installStart(name){const fn=W[name];if(typeof fn!=='function'||fn.__te205PreStart)return;const wrapped=function(){if(W.st?.current){W.nav?.('start');W.toast?.('У вас есть незавершённая тренировка');return}if(startingAfterReadiness)return fn.apply(this,arguments);askBeforeStart(fn,arguments,this)};wrapped.__te205PreStart=true;wrapped.__te205Base=fn;assignStart(name,wrapped)}
 function installStartHooks(){['begin','beginProgramDay','beginRemotePlan'].forEach(installStart)}
 async function tick(){installStartHooks();const cur=W.st?.current;if(!cur?.id||cur.ended)return;lockLegacy(cur);const id=String(cur.id);if(id!==last){last=id;busy=false;const root=document.getElementById('start');if(root)delete root.dataset.te200Sig}if(busy)return;busy=true;try{if(cur.trainingEngineRevision!==REV){const ok=await prepare(cur);if(!ok)return}else if(!W.trainingLoadModel292?.run){await ensureLoadModel()}
   if(WorkoutDomain.normalizePendingWeights(cur,workoutRegistry,st.exerciseWeightProfiles||{})){
    W.save?.({draftOnly:true});await (W.trainingLoadModel292?.schedule?.()??W.trainingLoadModel292?.run?.(true));W.unvrslSyncWorkoutWeightsV604?.();
   }
   enhanceDom()}finally{busy=false}}
 W.trainingApplyRecommendation200=applyRecommendation;W.trainingRestoreProgram200=restoreProgram;W.trainingShowReadiness200=showReadiness;W.trainingConfirmReadiness200=confirm;W.trainingUpdateReadiness200=updateReadiness;W.trainingRequestProgramStartV382=requestProgramStart;W.trainingRequestArcadeStartV827=requestArcadeStart;W.trainingEngine200Tick=tick;
 let tickQueued=false;const scheduleTick=()=>{if(tickQueued)return;tickQueued=true;queueMicrotask(()=>{tickQueued=false;tick()})};
 installStartHooks();['unvrsl:workout-rendered','unvrsl:workout-set-changed','unvrsl:readiness-ready','pageshow'].forEach(ev=>W.addEventListener?.(ev,scheduleTick,{passive:true}));[0,120,500].forEach(t=>setTimeout(scheduleTick,t));
 let blurTick=0;document.addEventListener('focusout',event=>{if(!event.target?.closest?.('#start .setrow'))return;clearTimeout(blurTick);blurTick=setTimeout(scheduleTick,350)});
 W.dispatchEvent?.(new CustomEvent('unvrsl:training-engine-ready',{detail:{release:REV,mathOwner:MATH_OWNER}}));
})();
