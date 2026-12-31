'use strict';
(()=>{
 const sources=[
  'premium-ui.js?v=561','stable-ui.js?v=561','mockup-ui.js?v=561','density-ui.js?v=561',
  'mobile-final-fix.js?v=561','home-stats.js?v=897',
  'client-nav-hotfix.js?v=561','trainer-shell.js?v=561'
 ];
 const seen=new Set();
 for(const href of sources){
  if(seen.has(href))continue;seen.add(href);
  const link=document.createElement('link');link.rel='preload';link.as='script';link.href=href.split('?')[0]+'?v='+String(window.__unvrslRelease||'v598').replace(/^v/,'');link.fetchPriority=seen.size<=6?'high':'auto';link.dataset.unvrslPreloadV320='1';document.head.appendChild(link)
 }
 window.__unvrslCanonicalPreloadsV320=Object.freeze([...seen]);window.__unvrslCanonicalPreloadsV260=window.__unvrslCanonicalPreloadsV320;
})();
function exerciseUseIndex(){const ids=new Map(),names=new Map(),pairs=new Map();const add=(m,k,n)=>m.set(k,(m.get(k)||0)+n);st.sessions.forEach(s=>s.ex.forEach(e=>{const n=e.set.filter(x=>x.ok).length;if(!n)return;const id=String(e.sourceId||''),name=baseExerciseName(e.n).toLowerCase();if(id){add(ids,id,n);add(pairs,JSON.stringify([id,name]),n)}add(names,name,n)}));return {ids,names,pairs}}
function exerciseUseCount(ex,index=exerciseUseIndex()){const sid=String(ex?.rawId||ex?.sourceId||''),target=baseExerciseName(ex?.custom?ex.n:ruExerciseName(ex?.n||'')).toLowerCase();return (index.names.get(target)||0)+(sid?(index.ids.get(sid)||0)-(index.pairs.get(JSON.stringify([sid,target]))||0):0)}
renderBodyFilters=function(){const el=$('#bodyFilters');if(!el||el.closest('#exercises[data-canonical-catalog="392"]'))return;const parts=['all','favorites','frequent','recent','upper legs','chest','back','shoulders','upper arms','lower legs','waist','cardio'];el.innerHTML=parts.map(bp=>`<button class="filterchip ${exBody===bp?'on':''}" onclick="setExerciseBody('${bp}')">${bp==='all'?'Все':bp==='favorites'?'★ Избранные':bp==='frequent'?'Частые':bp==='recent'?'Недавние':BP_RU[bp]||bp}</button>`).join('')}
const _renderExerciseResultsFrequent=renderExerciseResults;
renderExerciseResults=function(){if(exBody!=='frequent')return _renderExerciseResultsFrequent();const el=$('#exList');if(!el)return;const q=exQuery.trim().toLowerCase();const index=exerciseUseIndex();let filtered=catalogRecords().map(e=>({e,c:exerciseUseCount(e,index)})).filter(x=>x.c>0).filter(x=>{const e=x.e,rn=e.custom?e.n:ruExerciseName(e.n),hay=`${rn} ${e.n} ${ruTarget(e.tg)} ${BP_RU[e.bp]||''}`.toLowerCase();return !q||hay.includes(q)}).sort((a,b)=>b.c-a.c).slice(0,100);el.innerHTML=filtered.map(x=>{const html=exerciseLibRow(x.e);return html.replace('</b>',`</b><div class="muted small">${x.c} выполненных подходов</div>`)}).join('')||'<div class="card muted">После первых тренировок здесь появятся часто используемые упражнения.</div>'}

const EXTRA_EXERCISES_RU=Object.freeze([
'Присед в Смите','Присед в Смите с ногами впереди','Фронтальный присед в Смите','Присед сумо в Смите',
'Болгарский сплит-присед в Смите','Болгарский сплит-присед с гантелями','Болгарский сплит-присед со штангой',
'Выпады назад в Смите','Выпады назад с гантелями','Выпады ходьбой с гантелями','Зашагивания на платформу с гантелями',
'Гакк-присед','Обратный гакк-присед','Поясной присед (belt squat)','Жим ногами 45°','Горизонтальный жим ногами',
'Жим ногами одной ногой','Разгибание ног по одной','Сгибание ног лёжа','Сгибание ног сидя','Сгибание ног стоя по одной',
'Сведение ног в тренажёре','Разведение ног в тренажёре','Румынская тяга в Смите','Румынская тяга с гантелями',
'Румынская тяга на одной ноге с гантелью','Ягодичный мостик в Смите','Ягодичный мостик со штангой',
'Ягодичный мостик в тренажёре','Ягодичный мостик на одной ноге','Кикбэк ногой в кроссовере','Кикбэк в тренажёре',
'Отведение ноги назад в кроссовере','Отведение ноги в сторону в кроссовере','Приведение ноги в кроссовере',
'Протяжка между ног на блоке','Гиперэкстензия с акцентом на ягодичные','Good morning в Смите',
'Жим лёжа в Смите','Жим на наклонной скамье в Смите','Жим на отрицательной скамье в Смите',
'Жим в тренажёре на грудь','Наклонный жим в тренажёре на грудь','Жим Hammer на грудь','Жим Hammer на верх груди',
'Сведение рук в тренажёре','Кроссовер сверху вниз','Кроссовер снизу вверх','Кроссовер на уровне груди',
'Разведение гантелей на наклонной скамье',
'Тяга Т-грифа с упором грудью','Тяга Т-грифа без упора','Тяга штанги в Смите в наклоне',
'Тяга гантелей лёжа на наклонной скамье','Тяга гантели одной рукой','Горизонтальная тяга в тренажёре',
'Горизонтальная тяга Hammer','Тяга верхнего блока широким хватом','Тяга верхнего блока нейтральным хватом',
'Тяга верхнего блока обратным хватом','Тяга верхнего блока узким нейтральным хватом','Тяга верхнего блока одной рукой',
'High row в тренажёре','Вертикальная тяга Hammer','Пуловер на верхнем блоке прямыми руками','Пуловер в тренажёре',
'Тяга каната к лицу','Подтягивания нейтральным хватом','Подтягивания в гравитроне нейтральным хватом',
'Шраги в Смите','Шраги с гантелями',
'Жим в Смите сидя на плечи','Жим в Смите стоя на плечи','Жим в тренажёре на плечи','Жим Hammer на плечи',
'Жим Арнольда','Махи гантелями в стороны сидя','Махи гантелями в стороны стоя',
'Отведение руки в сторону на нижнем блоке','Махи в тренажёре на среднюю дельту',
'Обратная бабочка на заднюю дельту','Разведение рук на заднюю дельту в кроссовере',
'Сгибание рук на скамье Скотта с EZ-штангой','Сгибание рук на скамье Скотта в тренажёре',
'Сгибание рук с гантелями на наклонной скамье','Паучьи сгибания с гантелями',
'Сгибание рук на нижнем блоке с прямой рукоятью','Сгибание рук на нижнем блоке с канатом',
'Сгибание руки на нижнем блоке одной рукой','Молотковые сгибания на нижнем блоке с канатом',
'Концентрированное сгибание с гантелью',
'Разгибание рук на верхнем блоке с канатом','Разгибание рук на верхнем блоке с прямой рукоятью',
'Разгибание рук на верхнем блоке с V-рукоятью','Разгибание руки на верхнем блоке одной рукой',
'Разгибание рук из-за головы на блоке с канатом','Французский жим с EZ-штангой лёжа',
'Французский жим с гантелью сидя','Разгибание гантели из-за головы двумя руками',
'Отжимания в тренажёре на трицепс','Жим узким хватом в Смите',
'Подъём на носки в Смите','Подъём на носки в тренажёре стоя','Подъём на носки в тренажёре сидя',
'Подъём на носки в жиме ногами','Скручивания на верхнем блоке','Подъём ног в висе','Подъём коленей в упоре',
'Разгибание с роликом для пресса','Pallof press на блоке','Боковая планка'
]);

const _inferCustomMetaExtra=inferCustomMeta;
inferCustomMeta=function(n){
 const meta={..._inferCustomMetaExtra(n)},x=baseExerciseName(n).toLowerCase();
 if(/смит/.test(x))meta.eq='smith machine';
 else if(/гантел/.test(x))meta.eq='dumbbell';
 else if(/ez-штанг|ez штанг/.test(x))meta.eq='ez barbell';
 else if(/кроссовер|блок|канат/.test(x))meta.eq='cable';
 else if(/штанг/.test(x))meta.eq='barbell';
 else if(/гравитрон/.test(x))meta.eq='assisted';
 else if(/тренаж|hammer|гакк|жим ногами|belt squat|поясной присед/.test(x))meta.eq=/жим ногами|гакк/.test(x)?'sled machine':'leverage machine';
 else if(/подтяг|планк|висе|упоре/.test(x))meta.eq='body weight';

 if(/икр|носок/.test(x)){meta.bp='lower legs';meta.tg='calves'}
 else if(/ягодич|кикбэк|отведение ноги назад|протяжка между ног|гиперэкстензия с акцентом на ягод/.test(x)){meta.bp='upper legs';meta.tg='glutes'}
 else if(/сведение ног|приведение ноги/.test(x)){meta.bp='upper legs';meta.tg='adductors'}
 else if(/разведение ног|отведение ноги в сторону/.test(x)){meta.bp='upper legs';meta.tg='abductors'}
 else if(/румын|сгибание ног|good morning/.test(x)){meta.bp='upper legs';meta.tg='hamstrings'}
 else if(/присед|болгар|выпад|зашаг|жим ногами|гакк|разгибание ног|belt squat|поясной присед/.test(x)){meta.bp='upper legs';meta.tg='quads'}
 else if(/кроссовер|жим .*груд|жим лёжа|жим на наклонной|жим на отрицательной|сведение рук|разведение гантелей/.test(x)){meta.bp='chest';meta.tg='pectorals'}
 else if(/шраг/.test(x)){meta.bp='shoulders';meta.tg='traps'}
 else if(/жим .*плеч|жим арнольда|мах[и]|среднюю дельт|заднюю дельт|тяга каната к лицу/.test(x)){meta.bp='shoulders';meta.tg='delts'}
 else if(/трицеп|разгибание рук|разгибание руки|француз|жим узким хватом|отжимания в тренажёре/.test(x)){meta.bp='upper arms';meta.tg='triceps'}
 else if(/бицеп|сгибание рук|сгибание руки|паучь|молотков|концентрирован/.test(x)){meta.bp='upper arms';meta.tg='biceps'}
 else if(/тяга т-грифа|тяга штанги|тяга гантел|горизонтальная тяга|тяга верхнего|high row|вертикальная тяга|пуловер|подтяг/.test(x)){meta.bp='back';meta.tg=/верхнего|вертикальная|пуловер|подтяг/.test(x)?'lats':'upper back'}
 else if(/скручив|подъём ног|подъем ног|подъём колен|подъем колен|ролик.*пресс|pallof|планк/.test(x)){meta.bp='waist';meta.tg='abs'}
 return meta
};

const _customCatalogExtra=customCatalog;
customCatalog=function(){
 const base=_customCatalogExtra(),seen=new Set(base.map(e=>baseExerciseName(e.raw||e.n).toLowerCase()));
 EXTRA_EXERCISES_RU.forEach(n=>{const key=baseExerciseName(n).toLowerCase();if(seen.has(key))return;seen.add(key);base.push({id:`custom:${n}`,n:displayExerciseName(n),raw:n,...inferCustomMeta(n),custom:true})});
 return base
};

let cloudModulesLoading=false,cloudModulesLoaded=false;
const startupAssetsSeen=new Set();
function markStartupAsset(src){const key=String(src||'').replace(/[?#].*$/,'');if(startupAssetsSeen.has(key))return;startupAssetsSeen.add(key);try{(window.unvrslStartupAssetLoadedV320||window.unvrslStartupAssetLoadedV319)?.(key)}catch(_){ }}
const scriptLoads=new Map();
document.addEventListener('load',event=>{if(event.target?.tagName==='SCRIPT')event.target.dataset.unvrslLoaded='1'},true);
function scriptIdentity(src){const url=new URL(src,location.href);return url.origin===location.origin?url.origin+url.pathname:url.href}
function versionedScript(src){
 if(!/^https?:/.test(src)&&/\.js(?:\?|$)/.test(src)){
  const url=new URL(src,location.href);url.searchParams.set('v',String(window.__unvrslRelease||'v561').replace(/^v/,''));return url.pathname+url.search;
 }
 return src;
}
const preloadedScripts=new Set([...document.querySelectorAll('link[rel="preload"][as="script"]')].map(n=>n.href));
// Reuse parsed URLs across lookahead steps. The parser can still append
// scripts at this point, so do not freeze a snapshot of the document.
const scriptKeys=new WeakMap();
function scriptFor(identity){
 for(const node of document.querySelectorAll('script[src]')){
  const raw=node.getAttribute('src');
  let entry=scriptKeys.get(node);
  if(entry?.raw!==raw){
   entry={raw,key:scriptIdentity(node.src)};
   scriptKeys.set(node,entry);
  }
  if(entry.key===identity)return node;
 }
}
function packedScript(src){
 const url=new URL(src,location.href);
 if(url.origin!==location.origin)return false;
 const name=url.pathname.split('/').pop().replace(/\.js$/,'');
 return /^[a-z0-9-]+$/.test(name)&&document.querySelector('script[data-packed~="'+name+'"]');
}
function preloadScript(src){
 if(packedScript(src))return;
 const href=new URL(versionedScript(src),location.href).href;
 if(preloadedScripts.has(href))return;
 if(new URL(href).origin!==location.origin||scriptLoads.has(scriptIdentity(href)))return;
 if(scriptFor(scriptIdentity(href)))return;
 preloadedScripts.add(href);
 const link=document.createElement('link');link.rel='preload';link.as='script';link.href=href;link.fetchPriority='low';document.head.appendChild(link);
}
function loadExternalScript(src){
 if(packedScript(src)){markStartupAsset(src);return Promise.resolve()}
 src=versionedScript(src);
 const identity=scriptIdentity(src);
 if(scriptLoads.has(identity))return scriptLoads.get(identity);
 // Classic scripts already parsed by the shell have executed. Reuse them
 // even when a legacy loader requested another cache-busting query string.
 const existing=scriptFor(identity);
 if(existing&&(existing.dataset.unvrslLoaded==='1'||!Object.keys(existing.dataset).length&&!existing.async&&!existing.defer)){markStartupAsset(src);return Promise.resolve()}
 let script;
 const promise=new Promise((resolve,reject)=>{
  const done=()=>{if(script)script.dataset.unvrslLoaded='1';markStartupAsset(src);resolve()};
  if(existing){existing.addEventListener('load',done,{once:true});existing.addEventListener('error',()=>{existing.remove();scriptLoads.delete(identity);reject(new Error(`Failed to load ${src}`))},{once:true});return}
  script=document.createElement('script');script.src=src;script.async=false;script.dataset.unvrslSrc=String(src).replace(/^\.\//,'');
  script.onload=done;
  script.onerror=()=>{script.remove();scriptLoads.delete(identity);reject(new Error(`Failed to load ${src}`))};
 });
 scriptLoads.set(identity,promise);
 if(script)document.body.appendChild(script);
 return promise;
}
window.loadExternalScript=loadExternalScript;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function loadCriticalScript(src){
 try{return await loadExternalScript(src)}catch(first){
  await wait(120);const retry=`${src}${src.includes('?')?'&':'?'}retry=320`;
  try{return await loadExternalScript(retry)}catch(second){console.warn('UNVRSL critical module',src,second);return{failed:true,src}}
 }
}
async function loadSequence(sources,loader=loadExternalScript){
 // Keep a bounded lookahead while executing in dependency order.
 let next=1;
 for(let i=0;i<sources.length;i++){
  while(next<Math.min(i+7,sources.length))preloadScript(sources[next++]);
  await loader(sources[i]);
 }
}
async function loadCloudModules(){
 if(cloudModulesLoaded||cloudModulesLoading)return;cloudModulesLoading=true;
 try{
  if(!window.supabase)await loadExternalScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
  await loadSequence(['cloud-config.js','cloud.js?v=850','auth-ux.js?v=667','auth-handoff.js?v=667','trainer-style.js','trainer.js?v=561','trainer-nav-patch.js','progression.js','cloud-patch.js','cloud-programs.js?v=676','app-mode.js?v=561','client-link.js?v=678','auth-password.js?v=671','checkin.js?v=775','checkin-singleton-fix.js','online-progress.js?v=710','client-ui-fix.js?v=561','trainer-plan-controls.js','client-avatars.js?v=693']);
  const trainerSources=['journal-local.js','booking-coach-v877.js','offline-journal-v786.js','trainer-direct-ui.js?v=716','offline-progress.js?v=884','offline-schedule.js?v=818','trainer-client-archive.js?v=678','trainer-control-model.js?v=718','strength-monitor.js?v=745','trainer-clients-canonical.js?v=718'];
  let trainerTask;
  function ensureTrainerTools(){
    if(!window.cloud?.user||!window.unvrslTrainerMode?.())return;
    if(trainerTask||window.__trainerToolsUnavailable)return trainerTask;
    window.__trainerToolsUnavailable=false;
    const styles=Array.from(/** @type {NodeListOf<HTMLLinkElement>} */ (document.querySelectorAll('link[rel="unvrsl-trainer"]')),link=>new Promise((resolve,reject)=>{
      link.onload=resolve;
      link.onerror=()=>{link.rel='unvrsl-trainer';reject(Error(link.href))};
      link.rel='stylesheet';
    }));
    trainerTask=Promise.all([...styles,loadSequence(trainerSources)]).catch(error=>{
      trainerTask=null;
      window.__trainerToolsUnavailable=true;
      console.warn('Trainer modules unavailable',error);
      window.unvrslTryFinalizeStartupV260?.();
    });
    return trainerTask;
  }
  window.ensureTrainerTools=ensureTrainerTools;
  window.addEventListener('online',()=>{window.__trainerToolsUnavailable=false;ensureTrainerTools()});
  window.addEventListener('focus',()=>{if(window.__trainerToolsUnavailable){window.__trainerToolsUnavailable=false;ensureTrainerTools()}});
  window.addEventListener('unvrsl:trainer-shell-ready',ensureTrainerTools);
  await ensureTrainerTools();
  cloudModulesLoaded=true;
 }catch(e){console.warn('UNVRSL cloud modules',e)}finally{cloudModulesLoading=false;window.__unvrslCloudModulesSettledV257=true;window.__unvrslCloudModulesSettledV260=true;window.dispatchEvent(new CustomEvent('unvrsl:cloud-modules-settled',{detail:{loaded:cloudModulesLoaded,release:260}}))}
}
// Do not render a hidden exercise catalog during startup. The page owner
// initializes it when exercises is actually opened.
if(document.getElementById('exercises')?.classList.contains('active'))try{renderBodyFilters();renderExerciseResults()}catch(e){console.warn('UNVRSL initial exercise filters',e)}
const cloudChain=loadCloudModules();window.__unvrslCloudModulesPromiseV316=cloudChain;

const criticalSources=[
 'premium-ui.js?v=561','stable-ui.js?v=561','mockup-ui.js?v=561','density-ui.js?v=561',
 'mobile-final-fix.js?v=561','home-stats.js?v=897',
 'client-nav-hotfix.js?v=561','trainer-shell.js?v=561','trainer-self-plan.js?v=780'
];
const criticalChain=loadSequence(criticalSources,loadCriticalScript).finally(()=>{
 window.__unvrslCriticalModulesReadyV320=true;
 window.__unvrslDynamicModulesReadyV257=true;window.__unvrslDynamicModulesReadyV260=true;
 window.dispatchEvent(new CustomEvent('unvrsl:modules-ready',{detail:{release:321,layer:'critical'}}))
});
window.__unvrslCriticalModulesPromiseV320=criticalChain;window.__unvrslDynamicModulesPromiseV257=criticalChain;

let deferredStarted=false,deferredPromise=null;
function startDeferredModules(){
 if(deferredStarted)return deferredPromise;deferredStarted=true;
 const safe=(promise,label)=>promise.catch(e=>{console.warn(label,e);return{failed:true,label}});
 const templates=safe(loadSequence(['popular-programs.js?v=561','female-program-templates.js?v=561']),'program templates');
 const programs=safe(loadSequence(['anton-gorkusha-plan.js?v=561','anton-plan-rules.js?v=561','free-workout-live.js?v=800','client-free-workout.js?v=843']),'program modules');
 const workout=safe(loadSequence(['wake-lock.js?v=561','workout-duration.js?v=561','cardio-timer.js?v=561','advanced-training.js?v=561','workout-template-ux.js?v=561','cardio-exercise-library.js?v=561','client-workout-scroll.js?v=587']),'workout modules');
 const stats=safe(loadSequence(['profile-strength-core.js?v=590','sheet-swipe.js?v=642','stats-dashboard.js?v=621','stats-authority.js?v=561']),'stats modules');
 deferredPromise=Promise.allSettled([templates,programs,workout,stats]).finally(()=>{
  window.__unvrslDeferredModulesReadyV320=true;
  window.dispatchEvent(new CustomEvent('unvrsl:deferred-modules-ready',{detail:{release:321}}))
 });
 window.__unvrslDeferredModulesPromiseV320=deferredPromise;return deferredPromise
}
window.unvrslWarmDeferredModulesV320=startDeferredModules;
function scheduleDeferred(){
 if(deferredStarted)return;
 if('requestIdleCallback'in window)requestIdleCallback(startDeferredModules,{timeout:1200});
 else setTimeout(startDeferredModules,280)
}
function warmForIntent(e){
 const target=e.target?.closest?.('#gear,.nav button[data-p]');
 if(!target)return;const page=target.dataset?.p;
 if(target.id==='gear'||['plan','start','stats','exercises','programs','clients'].includes(page))startDeferredModules()
}
document.addEventListener('pointerdown',warmForIntent,{capture:true,passive:true});
document.addEventListener('touchstart',warmForIntent,{capture:true,passive:true});
window.addEventListener('unvrsl:app-ready',scheduleDeferred,{once:true,passive:true});
if(window.__unvrslStartupComplete)scheduleDeferred();
