'use strict';
(()=>{
  const W=window,D=document,REV=292;
  if(W.__unvrslProgramIntensityAutoWeightV261)return;
  W.__unvrslProgramIntensityAutoWeightV261=true;
  W.__unvrslProgramIntensityUiOnlyV292=true;

  const BUILTIN=Object.freeze(Object.fromEntries(Object.entries(W.WorkoutDomain.weekProfiles).map(([n,p])=>[n,p.pct])));
  const N=v=>{if(v===''||v==null)return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
  const num=v=>N(v)??0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const state=()=>{try{return typeof st!=='undefined'?st:W.st}catch(_){return W.st}};
  const program=id=>{try{return typeof programById==='function'?programById(id):(state()?.programs||[]).find(p=>String(p?.id)===String(id))||null}catch(_){return null}};
  const ui=()=>{try{return typeof programUi!=='undefined'?programUi:null}catch(_){return null}};
  const base=n=>{try{return W.baseExerciseName?W.baseExerciseName(n):String(n||'').replace(/\s+—\s+.*$/,'').trim()}catch(_){return String(n||'')}};

  function normalizePct(v){const n=N(v);if(!(n>0))return null;return n>1?n/100:n}
  function weekBand(w){const lo=normalizePct(w?.intensityMin??w?.weekIntensityMin??w?.intensity?.min),hi=normalizePct(w?.intensityMax??w?.weekIntensityMax??w?.intensity?.max);return lo>0&&hi>0?[Math.min(lo,hi),Math.max(lo,hi)]:null}
  function weekBandPct(w){const b=weekBand(w);return b?[Math.round(b[0]*1000)/10,Math.round(b[1]*1000)/10]:null}
  function useWeekIntensity(w){return !!weekBand(w)&&w?.useIntensity!==false}
  function weightMode(e){const mode=e?.parameterOverrides?.weight?.mode||e?.weightMode;if(mode==='auto'||mode==='manual')return mode;return (e?.sets||[]).some(s=>num(s?.w)>0)?'manual':'auto'}
  function saveState(){try{if(typeof save==='function')save();else W.save?.()}catch(_){}}
  function recalc(force=true){try{return W.trainingLoadModel292?.schedule?.()||W.trainingLoadModel292?.run?.(force)||W.trainingLoadModel258?.run?.(force)}catch(_){return null}}
  function style(){
    if(D.getElementById('program-intensity-autoweight-v261-style'))return;
    const s=D.createElement('style');s.id='program-intensity-autoweight-v261-style';s.textContent=`
      .pi261-week{margin:10px 0 14px;padding:14px 15px;border-radius:20px;background:#1b1b1e;border:1px solid #303034}
      .pi261-week-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.pi261-week-title{font-weight:800;font-size:15px}.pi261-band{color:var(--green);font-size:13px;font-weight:800}
      .pi261-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.pi261-grid .field{margin:0}.pi261-presets{display:flex;flex-wrap:wrap;gap:6px;overflow:auto;padding:9px 0 2px;scrollbar-width:none}.pi261-presets::-webkit-scrollbar{display:none}
      .pi261-preset{white-space:nowrap;background:#29292d;border:1px solid #37373c;border-radius:999px;padding:7px 9px;font-size:11px;font-weight:750;color:#c8c8cd}.pi261-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;padding-top:10px;border-top:1px solid #303034}.pi261-toggle input{width:22px;height:22px;accent-color:var(--green)}
      .pi261-week [hidden]{display:none!important}.pi261-note{color:#85858b;font-size:11px;line-height:1.4;margin-top:8px}.pi261-mode-note{font-size:11px;color:#85858b;margin-top:6px;line-height:1.35}.pi261-auto-input{opacity:.55}
    `;D.head?.appendChild(s)
  }

  function updateWeekOverview(card=D.querySelector('#sheet .pi261-week')){
    if(!card)return;
    const value=id=>card.querySelector('#'+id)?.value;
    const format=v=>v==null||v===''?'–':String(v).replace('.',',');
    const range=(a,b,suffix='')=>{const x=value(a),y=value(b);return x==null||y==null||x===''||y===''?'–':format(x)+(String(x)===String(y)?'':'–'+format(y))+suffix};
    const rir=(a,b)=>{const x=N(value(a)),y=N(value(b));return x==null||y==null?'–':format(10-Math.min(x,y))+'→'+format(10-Math.max(x,y))};
    const use=card.querySelector('#pi261Use')?.checked!==false;
    const values={
      'base-pct':use?range('pi261Min','pi261Max','%'):'По RPE',
      'iso-pct':use?range('wr264IsoPctMin','wr264IsoPctMax','%'):'По RPE',
      'base-rpe':range('wr264RpeMin','wr264RpeMax'),
      'iso-rpe':range('wr264IsoRpeMin','wr264IsoRpeMax'),
      'base-rir':rir('wr264RpeMin','wr264RpeMax'),
      'iso-rir':rir('wr264IsoRpeMin','wr264IsoRpeMax'),
      'base-sets':format(value('wr264BaseSets')),
      'iso-sets':format(value('wr264IsoSets')),
      'base-reps':range('wrg268BaseMin','wrg268BaseMax'),
      'iso-reps':range('wrg268IsoMin','wrg268IsoMax'),
      'base-rest':range('wr264BaseRestMin','wr264BaseRestMax',' с'),
      'iso-rest':range('wr264IsoRestMin','wr264IsoRestMax',' с'),
      tempo:format(value('wr264Tempo')),
      focus:value('wr264Focus')||'Профиль нагрузки'
    };
    for(const [key,text] of Object.entries(values)){const node=card.querySelector('[data-week-summary="'+key+'"]');if(node&&node.textContent!==text)node.textContent=text}
    const lo=N(value('pi261Min')),hi=N(value('pi261Max'));
    card.querySelectorAll('.pi261-preset').forEach(button=>{const nums=(button.textContent||'').match(/[\d,.]+/g)||[],a=N(nums[0]),b=N(nums[1]??(a===100?105:null));const selected=use&&a!==null&&b!==null&&lo===a&&hi===b;const next=String(selected);if(button.getAttribute('aria-pressed')!==next)button.setAttribute('aria-pressed',next)});
  }
  W.unvrslWeekOverviewRefresh=()=>updateWeekOverview();
  function syncIntensityMode(){
    const card=D.querySelector('#sheet .pi261-week');if(!card)return;
    const enabled=D.getElementById('pi261Use')?.checked!==false;
    card.querySelectorAll('[data-week-percent-fields]').forEach(el=>{el.hidden=!enabled});
    for(const id of ['wr264IsoPctMin','wr264IsoPctMax']){
      const el=D.getElementById(id),field=el?.closest('.field');if(field)field.hidden=!enabled;
    }
    const band=card.querySelector('.pi261-band');
    if(band){
      const lo=N(D.getElementById('pi261Min')?.value),hi=N(D.getElementById('pi261Max')?.value);
      const label=!enabled?'По усилию':lo>0&&hi>0?`${lo}–${hi}%`:'Задай проценты';if(band.textContent!==label)band.textContent=label;
    }
    const help=card.querySelector('.wr264-effort-help');
    if(help){const text=enabled?'RIR = 10 − RPE. Нагрузка проверяется вместе с повторами и % e1RM.':'RIR = 10 − RPE. Вес подбирается по повторам и запасу. Проценты 1ПМ не заданы.';if(help.textContent!==text)help.textContent=text;}updateWeekOverview(card);
  }
  W.programWeekIntensityModeV607=syncIntensityMode;
  function injectWeekCard(){
    style();const u=ui(),p=u?.pid?program(u.pid):null,wi=Number(u?.week)||0,w=p?.weeks?.[wi],sheet=D.getElementById('sheet'),bar=sheet?.querySelector('.weekbar');if(!p||!w||!bar)return;if(p.cycleOptions?.periodizationMode==='none'){sheet.querySelector('.pi261-week')?.remove();return;}
    const editorKey=`${String(p.id)}|${wi}`,existing=sheet.querySelector('.pi261-week');
    if(existing?.dataset?.editorKey===editorKey){syncIntensityMode();W.dispatchEvent?.(new CustomEvent('unvrsl:program-intensity-mounted',{detail:{key:editorKey}}));return existing}
    existing?.remove();const pct=weekBandPct(w),node=D.createElement('div');node.className='pi261-week';node.dataset.editorKey=editorKey;const lo=pct?.[0]??'',hi=pct?.[1]??'';
    node.innerHTML=`<div class="pi261-week-head"><div class="pi261-week-title">Профиль недели · W${wi+1}</div><div class="pi261-band">${pct?`${String(lo).replace('.',',')}–${String(hi).replace('.',',')}%`:'Не задана'}</div></div>
      <p class="wp-focus" data-week-summary="focus">Профиль нагрузки</p>
      <table class="wp-overview"><thead><tr><th scope="col">Нагрузка</th><th scope="col">База</th><th scope="col">Изоляция</th></tr></thead><tbody>${[['% от 1ПМ','pct'],['RPE','rpe'],['RIR','rir'],['Подходы / нед.','sets'],['Повторы','reps'],['Отдых','rest']].map(([label,key])=>`<tr><th scope="row">${label}</th><td data-week-summary="base-${key}">–</td><td data-week-summary="iso-${key}">–</td></tr>`).join('')}</tbody></table><div class="wp-tempo"><span>Темп</span><b data-week-summary="tempo">–</b></div>
      <details class="wp-edit"><summary>Настроить нагрузку недели <span aria-hidden="true">⌄</span></summary><div class="wp-edit-content">
      <details class="wp-section"><summary>Интенсивность базы <span aria-hidden="true">⌄</span></summary>
      <div class="pi261-grid" data-week-percent-fields><div class="field"><label>От, %</label><input id="pi261Min" inputmode="decimal" placeholder="70" value="${lo}"></div><div class="field"><label>До, %</label><input id="pi261Max" inputmode="decimal" placeholder="75" value="${hi}"></div></div>
      <div class="pi261-presets" data-week-percent-fields>${[[60,65],[65,70],[70,75],[75,80],[80,85],[85,88],[88,90],[90,95],[95,100],[100,105]].map(([lo,hi])=>`<button class="pi261-preset" onclick="programWeekIntensityPresetV261(${lo},${hi})">${lo===100?'100+':`${lo}–${hi}`}%</button>`).join('')}</div>
      </details><label class="pi261-toggle"><span><b>Задать проценты от 1ПМ</b><div class="muted small">Корректировать нагрузку по интенсивности недели</div></span><input id="pi261Use" type="checkbox" onchange="programWeekIntensityModeV607()" ${w.useIntensity===false?'':'checked'}></label>
      <div class="pi261-note">Рекомендации учитывают завершённые подходы, шаг оборудования и самочувствие.</div>
      <button class="btn primary full" style="margin-top:11px" onclick="programWeekIntensitySaveV261('${String(p.id).replace(/'/g,"\\'")}',${wi})">Сохранить интенсивность</button></div></details>`;
    node.addEventListener('input',()=>updateWeekOverview(node));node.addEventListener('change',()=>updateWeekOverview(node));
    bar.insertAdjacentElement('afterend',node);syncIntensityMode();W.dispatchEvent?.(new CustomEvent('unvrsl:program-intensity-mounted',{detail:{key:editorKey}}));return node
  }

  W.programWeekIntensityPresetV261=(lo,hi)=>{const a=D.getElementById('pi261Min'),b=D.getElementById('pi261Max');if(a)a.value=lo;if(b)b.value=hi;syncIntensityMode()};
  W.programWeekIntensitySaveV261=(pid,wi)=>{
    const p=program(pid),w=p?.weeks?.[Number(wi)];if(!p||!w)return;let lo=N(D.getElementById('pi261Min')?.value),hi=N(D.getElementById('pi261Max')?.value);
    if(lo==null&&hi==null){delete w.intensityMin;delete w.intensityMax;w.useIntensity=false}else{if(lo==null)lo=hi;if(hi==null)hi=lo;lo=clamp(lo,40,110);hi=clamp(hi,40,110);w.intensityMin=Math.min(lo,hi);w.intensityMax=Math.max(lo,hi);w.useIntensity=D.getElementById('pi261Use')?.checked!==false}
    p.updated=Date.now();saveState();try{typeof renderProgramEditor==='function'&&renderProgramEditor()}catch(_){}recalc(true)
  };

  function bindCurrentToProgram(p,w,d,wi){
    const cur=state()?.current;if(!cur||String(cur.programId||'')!==String(p?.id||''))return;const b=weekBand(w);cur.programWeekNumber=wi+1;cur.programWeekIntensityMin=b?b[0]*100:null;cur.programWeekIntensityMax=b?b[1]*100:null;cur.programWeekUseIntensity=useWeekIntensity(w);cur.programIntensityRevision=REV;
    const blocks=W.WorkoutFocusFlow?.programEntries(d?.ex)||d?.ex||[];(cur.ex||[]).forEach(ex=>{const bn=base(ex?.n).toLowerCase(),src=blocks.find(b=>(ex?.sourceId&&b?.sourceId&&String(ex.sourceId)===String(b.sourceId))||base(b?.n).toLowerCase()===bn)||blocks.find(b=>bn.startsWith(base(b?.n).toLowerCase())),mode=weightMode(src);ex.programWeightMode=mode==='auto'?'adaptive':'prescribed';(ex.set||[]).forEach(s=>{if(mode==='auto')s.programW=0;else if(!(num(s.programW)>0)&&num(s.w)>0)s.programW=num(s.w)})});saveState()
  }
  W.programIntensityApplyV261=()=>recalc(true);

  function install(){
    style();let ok=false;
    try{
      if(typeof beginProgramDay==='function'&&!beginProgramDay.__pi261){const old=beginProgramDay,wrapped=function(pid,wi,di){const p=program(pid),w=p?.weeks?.[wi],d=w?.days?.[di];if(d)(d.ex||[]).forEach(e=>{const m=weightMode(e);e.weightMode=m});const r=old.apply(this,arguments);if(p&&w&&d){bindCurrentToProgram(p,w,d,Number(wi));[40,180,600].forEach(ms=>setTimeout(()=>recalc(true),ms))}return r};wrapped.__pi261=true;wrapped.__pi261Base=old;W.beginProgramDay=wrapped;beginProgramDay=wrapped;ok=true}
      if(typeof addProgramWeek==='function'&&!addProgramWeek.__pi261){const old=addProgramWeek,wrapped=function(id){const p=program(id),prev=p?.weeks?.at?.(-1),b=weekBandPct(prev),use=prev?.useIntensity!==false,r=old.apply(this,arguments),nw=p?.weeks?.at?.(-1);if(nw&&p.cycleOptions?.periodizationMode!=='none'&&b){nw.intensityMin=b[0];nw.intensityMax=b[1];nw.useIntensity=use;saveState()}return r};wrapped.__pi261=true;W.addProgramWeek=wrapped;addProgramWeek=wrapped;ok=true}
      if(typeof cloneBuiltInCycle==='function'&&!cloneBuiltInCycle.__pi261){const old=cloneBuiltInCycle,wrapped=function(){const before=(state()?.programs||[]).length,r=old.apply(this,arguments),list=state()?.programs||[],p=list.length>before?list[list.length-1]:null;if(p)(p.weeks||[]).forEach((w,i)=>{const b=BUILTIN[i+1];if(b){w.intensityMin=b[0];w.intensityMax=b[1];w.useIntensity=true}});if(p)saveState();return r};wrapped.__pi261=true;W.cloneBuiltInCycle=wrapped;cloneBuiltInCycle=wrapped;ok=true}
    }catch(e){console.warn('program intensity UI v292 install',e)}return ok
  }

  W.programIntensityMountV382=injectWeekCard;
  W.addEventListener?.('unvrsl:program-editor-rendered',()=>{install();injectWeekCard()},{passive:true});
  for(const name of ['unvrsl:modules-ready','unvrsl:app-ready','unvrsl:training-engine-ready','unvrsl:cloud-modules-settled'])W.addEventListener?.(name,install,{passive:true});
  D.addEventListener?.('visibilitychange',()=>{if(!D.hidden)install()},{passive:true});
  install();injectWeekCard();
})();

