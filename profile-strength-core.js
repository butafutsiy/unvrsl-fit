'use strict';
(()=>{
  if(window.__unvrslProfileStrengthCoreV249)return;
  window.__unvrslProfileStrengthCoreV249=true;
  if(!window.st)return;
  const W=window;
  if(!st.profileBio||typeof st.profileBio!=='object')st.profileBio={heightCm:null,birthDate:null,sex:null};

  const css=document.createElement('style');
  css.id='profile-strength-core-v249-style';
  css.textContent=`
    .strength-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:12px}.strength-summary .metric{min-width:0;padding:12px;border-color:var(--line)}.strength-summary .metric span{font-size:11px;line-height:1.3}.strength-summary .metric b{font-size:20px;overflow-wrap:anywhere}
    .strength-list{display:flex;flex-direction:column}.strength-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:13px 0;border-bottom:1px solid #303034;background:transparent;border-left:0;border-right:0;border-top:0;width:100%;color:inherit;text-align:left}.strength-item:last-child{border-bottom:0}
    .strength-item-title{font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.strength-item-meta{color:#8e8e93;font-size:12px;margin-top:4px}.strength-delta{font-weight:800;font-variant-numeric:tabular-nums}.strength-delta.up{color:var(--green)}.strength-delta.down{color:#ff9f0a}
    .strength-chart{width:100%;height:auto;display:block;margin:12px 0 4px}.strength-history-row{display:grid;grid-template-columns:75px minmax(0,1fr) auto;gap:9px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}.strength-history-row:last-child{border-bottom:0}
    .strength-history-row>span:nth-child(2){min-width:0}.strength-history-row b{font-size:15px}.strength-history-row .small{font-size:11px}.strength-history-row>span:first-child{font-size:11px}.strength-chart line{stroke:var(--line)}
    @media(max-width:360px){.strength-summary{grid-template-columns:1fr 1fr}.strength-summary .metric:last-child{grid-column:1/-1}.strength-history-row{grid-template-columns:1fr auto}.strength-history-row>span:first-child{grid-column:1/-1}}
    .strength-equipment-picker{display:block;color:var(--muted);font-size:12px;margin:10px 0}.strength-equipment-picker select{display:block;width:100%;min-width:0;margin-top:6px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel);color:var(--text);font:inherit}
    .profile-edit-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.profile-edit-grid .field:last-child{grid-column:1/-1}.strength-empty{padding:18px;text-align:center;color:#8e8e93}
  `;
  css.textContent+=`
    .strength-live-summary{margin:13px 0 10px;padding:13px;border:1px solid var(--line,#34343a);border-radius:17px;background:var(--panel2,#26262b)}
    .strength-live-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 9px}
    .strength-live-grid>div{min-width:0}.strength-live-grid span{display:block;color:var(--muted,#8e8e95);font-size:10px;line-height:1.3}
    .strength-live-grid strong{display:block;margin-top:4px;color:var(--text,#f5f5f7);font-size:17px;line-height:1.2;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    .strength-live-grid .strength-live-main strong{color:var(--green,#30d158);font-size:23px}
    .strength-live-grid .strength-live-confirmed strong{font-size:12px;line-height:1.4}
    .strength-live-detail{margin-top:12px;padding-top:10px;border-top:1px solid var(--line,#34343a);font-size:11px;line-height:1.4;color:var(--muted,#8e8e95)}
    .strength-recovery-note{margin:9px 0 2px;font-size:11px;line-height:1.4;color:var(--muted,#8e8e95)}
    .strength-recovery-note b{color:var(--text,#f5f5f7)}
    .strength-marker.recovery .strength-dot{fill:var(--panel,#1a1a20)!important;stroke:var(--accent,#bf5af2)!important;stroke-width:2.8;stroke-dasharray:2 2}
    .strength-record.recovery{border-style:dashed}.strength-recovery-legend{display:inline-flex;align-items:center;gap:6px}
    .strength-recovery-legend i{width:10px;height:10px;border:2px dashed var(--accent,#bf5af2);border-radius:50%;background:transparent}
    @media(max-width:380px){.strength-live-summary{padding:11px}.strength-live-grid strong{font-size:15px}.strength-live-grid .strength-live-main strong{font-size:21px}}
  `;
  css.textContent+=`
    .strength-point-compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:11px 0 10px}
    .strength-point-compare>div{min-width:0;padding:11px;border:1px solid var(--line,#34343a);background:var(--panel2,#232328);border-radius:14px}
    .strength-point-compare span{display:block;color:var(--muted,#8e8e95);font-size:10px;line-height:1.3}
    .strength-point-compare strong{display:block;margin-top:5px;font-size:19px;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--text,#f5f5f7)}
    .strength-point-compare [data-strength-program-max]{color:var(--green,#30d158)}
    .strength-point-compare small{display:block;margin-top:6px;color:var(--muted,#8e8e95);font-size:10px;line-height:1.35}
    .strength-point-compare .is-recovery{border-style:dashed}
    @media(max-width:360px){.strength-point-compare{gap:6px}.strength-point-compare>div{padding:9px}.strength-point-compare strong{font-size:17px}}
  `;
  css.textContent+=`\n    .strength-live-grid small{display:block;margin-top:5px;color:var(--muted,#8e8e95);font-size:10px;line-height:1.35}
    .strength-live-latest{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line,#34343a);padding-top:11px}
    .strength-live-latest strong{flex:0 0 auto;font-size:19px}
    .strength-live-trend{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:3px 10px;margin-top:12px;font-size:12px;font-weight:650}
    .strength-live-trend span:last-child{font-size:10px;font-weight:400;color:var(--muted,#8e8e95)}
    .strength-live-detail small{display:block;margin-top:5px;font-size:10px;line-height:1.4;color:var(--muted,#8e8e95)}
    .strength-live-more{margin-top:10px;border-top:1px solid var(--line,#34343a);padding-top:9px;font-size:11px;color:var(--muted,#8e8e95)}
    .strength-live-more summary{cursor:pointer;list-style:none;color:var(--text,#f5f5f7)}
    .strength-live-more summary::after{content:' ›';color:var(--muted,#8e8e95)}
    .strength-live-more>div{margin-top:7px;display:flex;justify-content:space-between;gap:10px}
    .strength-live-more b{color:var(--text,#f5f5f7);text-align:right}
  `;
  document.head.appendChild(css);

  function ageFromBirth(v){if(!v)return null;const d=new Date(v+'T12:00:00');if(Number.isNaN(d.getTime()))return null;const now=new Date();let a=now.getFullYear()-d.getFullYear();const m=now.getMonth()-d.getMonth();if(m<0||(m===0&&now.getDate()<d.getDate()))a--;return a>=0&&a<130?a:null}
  function currentWeight(){const w=typeof W.latestW==='function'?W.latestW():typeof latestW==='function'?latestW():null;return w==null?null:+w}
  function sexLabel(v){return v==='male'?'Мужской':v==='female'?'Женский':v==='other'?'Другой':'Не указан'}
  function baseName(n){return typeof W.baseExerciseName==='function'?W.baseExerciseName(n):String(n||'').split(' — ')[0]}
  function displayName(n){return typeof W.displayExerciseName==='function'?W.displayExerciseName(n):n}
  function E(v){return typeof W.esc==='function'?W.esc(String(v??'')):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

  const F=v=>Number.isFinite(Number(v))?Number(v).toLocaleString('ru-RU',{maximumFractionDigits:1}):'—';
  const filter={group:'all'}, selected=new Map(), modes=new Map(), equipmentViews=new Map();
  let expandedKey=null, searchQuery='', overviewRows=null, searchFrame=0;
  const token=x=>encodeURIComponent(x).replace(/'/g,'%27');
  function series(){const sessions=typeof W.unvrslStatsSessions254==='function'?W.unvrslStatsSessions254():(st.sessions||[]);return W.StrengthAnalytics.build(sessions,workoutRegistry,st.bw||[],WorkoutDomain,{...filter,deleted:st.deletedSessionIds||[],equipmentProfiles:st.equipmentProfiles||{}})}
  const families=()=>W.StrengthAnalytics.families(series());
  const findSeries=key=>series().find(z=>z.key===key)||families().find(z=>z.key===key);
  const units=x=>x.type==='per_dumbbell'?'На одну гантель':x.type==='per_side'?'На одну сторону':x.type==='bodyweight_added'?'Дополнительный вес':x.type==='bodyweight_assisted'?'Вес помощи':x.type==='bodyweight_only'?'Без дополнительного веса':'Вес снаряда';
  const dateLabel=d=>String(d).slice(8,10)+'.'+String(d).slice(5,7);
  function delta(x){return x.growth==null?'Мало данных':`${x.growth>0?'+':''}${F(x.growth)}%`}
  function row(x){
    const open=expandedKey===x.key, variants=x.variants;
    const meta=variants?variants.length+' вар. оборудования':x.equipmentName||units(x);
    return `<article class="strength-exercise strength-accordion${open?' is-open':''}" data-strength-row="${E(x.key)}">
      <button type="button" class="strength-accordion-head" aria-expanded="${open}" onclick="strengthToggle('${token(x.key)}',this)">
        <span class="strength-accordion-main"><span class="strength-item-title">${E(displayName(x.base))}</span><span class="strength-item-meta">${E(meta)} · ${x.workouts} трен.</span><span class="strength-accordion-last">${F(x.last.maxWeight)} кг × ${F(x.last.maxReps)}</span></span>
        <span class="strength-accordion-end"><span class="strength-delta ${x.growth>0?'up':x.growth<0?'down':''}">${delta(x)}</span><span class="strength-accordion-chevron" aria-hidden="true">⌄</span></span>
      </button>
      <div class="strength-accordion-body" ${open?'':'hidden'}>${open?`<div class="strength-expanded" data-strength-key="${E(x.key)}">${detail(x)}</div>`:''}</div>
    </article>`;
  }
  const normalizedSearch=v=>String(v||'').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
  function visibleRows(rows){const q=normalizedSearch(searchQuery);return q?rows.filter(x=>normalizedSearch(displayName(x.base)+' '+(x.equipmentName||'')+' '+(x.variants||[]).map(v=>v.equipmentName||'').join(' ')).includes(q)):rows}
  function listHtml(rows){const visible=visibleRows(rows);return visible.length?visible.map(row).join(''):'<div class="strength-empty">'+(searchQuery?'Ничего не найдено. Попробуй другое название.':'В этой группе нет выполненных подходов.')+'</div>'}
  function overview(){
    W.requestAnimationFrame?.(()=>document.querySelectorAll('.strength-accordion.is-open [data-strength-key]').forEach(focusChart));
    const rows=overviewRows=families(),comparable=rows.filter(x=>x.growth!=null),sets=rows.reduce((a,x)=>a+x.sets,0),sessions=new Set(rows.flatMap(x=>x.points.map(p=>p.id))).size;
    return `<div class="card strength-overview"><div class="title">Силовой прогресс</div><div class="muted small">Все выполненные рабочие подходы за всю историю</div>
    <div class="strength-filters strength-groups" aria-label="Мышечные группы">${W.StrengthAnalytics.groups.map(([v,l])=>`<button type="button" aria-pressed="${filter.group===v}" onclick="strengthFilter('group','${v}')">${l}</button>`).join('')}</div>
    <div class="strength-summary"><div class="metric"><span>Занятий</span><b>${sessions}</b></div><div class="metric"><span>Подходов</span><b>${sets}</b></div><div class="metric"><span>С прогрессом</span><b>${comparable.filter(x=>x.growth>0).length} из ${comparable.length}</b></div></div>
    <details class="strength-overview-help"><summary>Как считается прогресс</summary><div class="muted small strength-caption">Рост 1ПМ: лучшая оценка последней тренировки к первой. График включает разгрузки, но актуальный 1ПМ, TM и исторический средний пригодных рабочих подходов их исключают. Для разного оборудования общий рост считается в процентах внутри каждого тренажёра.</div></details>
    <div class="strength-list-heading"><b>Упражнения</b><span data-strength-count>${visibleRows(rows).length} из ${rows.length}</span></div>
    <div class="strength-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" aria-label="Поиск упражнения" placeholder="Найти упражнение" value="${E(searchQuery)}" oninput="strengthSearch(this.value)"></div>
    <div class="strength-list" data-strength-list>${listHtml(rows)}</div></div>`;
  }
  W.strengthSearch=function(value){
    searchQuery=String(value||'');expandedKey=null;
    const host=document.querySelector('.strength-overview');if(!host)return;
    if(searchFrame)W.cancelAnimationFrame?.(searchFrame);
    const update=()=>{searchFrame=0;if(!host.isConnected)return;
      const rows=overviewRows||families(),list=host.querySelector('[data-strength-list]'),count=host.querySelector('[data-strength-count]');
      if(list)list.innerHTML=listHtml(rows);if(count)count.textContent=visibleRows(rows).length+' из '+rows.length;
    };if(typeof W.requestAnimationFrame==='function')searchFrame=W.requestAnimationFrame(update);else update();
  };
  W.strengthToggle=function(encoded,button){
    const key=decodeURIComponent(encoded),host=button?.closest('.strength-overview'),row=button?.closest('[data-strength-row]');if(!host||!row)return;
    const wasOpen=expandedKey===key;const x=wasOpen?null:(overviewRows||families()).find(v=>v.key===key);if(!wasOpen&&!x)return;
    host.querySelectorAll('.strength-accordion.is-open').forEach(el=>{el.classList.remove('is-open');el.querySelector('.strength-accordion-head')?.setAttribute('aria-expanded','false');const body=el.querySelector('.strength-accordion-body');if(body){body.hidden=true;body.innerHTML=''}});
    expandedKey=wasOpen?null:key;if(wasOpen)return;
    const body=row.querySelector('.strength-accordion-body');if(!body)return;
    row.classList.add('is-open');button.setAttribute('aria-expanded','true');body.hidden=false;body.innerHTML=`<div class="strength-expanded" data-strength-key="${E(x.key)}">${detail(x)}</div>`;
    W.requestAnimationFrame?.(()=>{body.querySelectorAll('[data-strength-key]').forEach(focusChart);const rect=button.getBoundingClientRect(),top=document.querySelector('.topbar')?.getBoundingClientRect().bottom||0;if(rect.top<top+8)button.scrollIntoView({block:'start',behavior:'instant'})});
  };
  function strengthSummaryHtml(x){
    const rolling=x.currentStrength||{},historical=x.historicalWorkingMean;
    const number=v=>v!=null?F(v)+' кг':'—';
    const basis=x.strengthBasis==='full'?'По полной нагрузке':x.strengthBasis==='single'?'На одну гантель':'Оценка текущей силы';
    const same=x.atSameLoad;
    const sameLoad=same?`${number(same.weight)} · RIR ${F(10-same.rpe)} · ${same.previous} → ${same.current} повт.`:'';
    const lastWorking=x.points.filter(p=>!p.deload&&p.entries.some(e=>e.strengthEvidence)).at(-1);
    const lastEstimates=(lastWorking?.entries||[]).map(e=>e.strengthEvidence?.estimate).filter(Number.isFinite);
    const lastValue=lastEstimates.length?Math.max(...lastEstimates):null;
    const lastNote=lastWorking?.date?dateLabel(lastWorking.date)+'.'+lastWorking.date.slice(0,4):'Пока нет рабочих подходов';
    const verified=rolling.confirmedFloor!=null?`${F(rolling.confirmedFloor)} кг × 1 · ${rolling.confirmedFloorDate?E(dateLabel(rolling.confirmedFloorDate)+'.'+rolling.confirmedFloorDate.slice(0,4)):'подтверждено'}`:'Нет актуального';
    const trends={confirmed_growth:'устойчивый рост',confirmed_decline:'устойчивое снижение',single_decline:'проверяем разовое снижение',unconfirmed_growth:'рост проверяется',stable:'стабильно'};
    const count=(n,one,few,many)=>{const v=Math.abs(Number(n))%100,tail=v%10;return v>=11&&v<=14?many:tail===1?one:tail>=2&&tail<=4?few:many};
    const sessions=rolling.qualitySessionCount||0,sets=rolling.qualitySetCount||0;
    const details=sets?`${sessions} ${count(sessions,'тренировка','тренировки','тренировок')} · ${sets} ${count(sets,'подход','подхода','подходов')} · достоверность ${rolling.confidence||'низкая'} · ${rolling.stabilityFloorApplied?'защита от разового снижения':rolling.declineConfirmed?'снижение подтверждено':rolling.provisional?'предварительная калибровка':trends[rolling.trend]||'без тренда'}`:'Для оценки силы нужны качественные рабочие подходы с RPE 7–10';
    const month=x.monthChange==null?'Недостаточно данных за 30 дней':`${x.monthChange>0?'+':''}${F(x.monthChange)}% за 30 дней`;
    return `<section class='strength-live-summary' aria-label='Сводка силовых показателей' data-strength-summary>
      <div class='strength-live-grid'>
        <div class='strength-live-main'><span>Актуальный 1ПМ</span><strong data-strength-current>${number(rolling.estimate)}</strong><small>${E(basis)}</small></div>
        <div><span>Тренировочный максимум (ТМ)</span><strong data-strength-tm>${number(rolling.trainingMax)}</strong><small>Для планирования нагрузки</small></div>
        <div class='strength-live-latest'><div><span>Последняя рабочая тренировка</span><small>${E(lastNote)}</small></div><strong>${number(lastValue)}</strong></div>
      </div>
      <div class='strength-live-trend'><span>${E(month)}</span><span>30-дневная динамика 1ПМ</span></div>
      ${sameLoad?`<div class='strength-live-trend'><span>${E(sameLoad)}</span><span>При том же весе и RIR</span></div>`:''}
      <div class='strength-live-detail'>${E(details)}<small>${E(rolling.confidenceReason||'')}</small></div>
      <div class='strength-recovery-note' data-strength-recovery>Разгрузка / восстановление: <b>${x.recoverySessionCount||0}</b> · только на графике, не влияет на автовес</div>
      <details class='strength-live-more'><summary>Исторические показатели</summary><div>Средний рабочий 1ПМ: <b data-strength-historical>${number(historical)}</b></div><div>Подтверждённый сингл: <b data-strength-single>${verified}</b></div></details>
    </section>`;
  }
    function selectedStrengthCompare(point,group){
    const graphMax=point.e1==null?'—':F(point.e1)+' кг';
    const programMax=group.currentStrength?.estimate==null?'—':F(group.currentStrength.estimate)+' кг';
    const status=point.deload?'Разгрузка / восстановление · только график':'Оценка по этой тренировке';
    return `<div class="strength-point-compare" aria-label="Сравнение 1ПМ тренировки и программы" data-strength-compare>
      <div class="${point.deload?'is-recovery':''}"><span>1ПМ выбранной тренировки</span><strong data-strength-session-max>${graphMax}</strong><small data-strength-session-note>${status}</small></div>
      <div><span>Актуальный 1ПМ для программы</span><strong data-strength-program-max>${programMax}</strong><small>${group.strengthBasis==='full'?'По полной нагрузке':group.strengthBasis==='single'?'На одну гантель':'Рабочие тренировки · без разгрузок'}</small></div>
    </div>`;
  }
  function chart(x,mode,index,normalized=false){
    const unit=normalized?'%':'кг';
    const points=x.points,keys=mode==='both'?['maxWeight','e1']:mode==='weight'?['maxWeight']:['e1'];
    const values=points.flatMap(p=>keys.map(k=>p[k]).filter(v=>v!=null&&Number.isFinite(v)));
    if(!values.length)return '<div class="strength-empty">Нет подходящих данных для расчёта 1ПМ. Рабочие веса доступны на соседней вкладке.</div>';
    const w=Math.max(300,76+Math.max(0,points.length-1)*60),h=205,L=42,R=34,T=38,B=32,lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(.5,(hi-lo)*.16),min=Math.max(0,lo-pad),max=hi+pad;
    const xp=i=>points.length===1?w/2:L+i*(w-L-R)/(points.length-1),yp=v=>h-B-(v-min)/(max-min)*(h-T-B);
    const line=k=>{const parts=[];let part=[];points.forEach((p,i)=>{if(normalized&&i>0&&p.variantKey!==points[i-1].variantKey){if(part.length)parts.push(part);part=[]}if(p[k]==null){if(part.length)parts.push(part);part=[]}else part.push(`${xp(i)},${yp(p[k])}`)});if(part.length)parts.push(part);return parts.map(p=>`<polyline class="strength-line ${k}" points="${p.join(' ')}"/>`).join('')};
    const markers=keys.map(k=>points.map((p,i)=>{const v=p[k];if(v==null)return '';const label=F(v)+' '+unit,pw=Math.max(52,label.length*6+12),py=Math.max(3,yp(v)-28);return `<g class="strength-marker ${k} ${p.deload?'recovery':''} ${i===index?'selected':''}" role="button" tabindex="0" aria-label="${E(p.date)}${p.deload?' · разгрузка, только график':''} · ${normalized?'Относительный 1ПМ · '+E(p.equipmentName):k==='e1'?'Расчётный 1ПМ':'Рабочий вес'}: ${F(v)} ${unit}" onclick="strengthSelect('${token(x.key)}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();strengthSelect('${token(x.key)}',${i})}"><circle class="strength-hit" cx="${xp(i)}" cy="${yp(v)}" r="18"/>${i===index?`<g class="strength-value-pill" pointer-events="none"><rect x="${xp(i)-pw/2}" y="${py}" width="${pw}" height="20" rx="8"/><text x="${xp(i)}" y="${py+14}" text-anchor="middle">${label}</text></g>`:''}<circle class="strength-dot" cx="${xp(i)}" cy="${yp(v)}" r="4.5" pointer-events="none"/></g>`}).join('')).join('');
    return `<div class="strength-chart-scroll"><svg class="strength-chart strength-offline-chart" style="width:${w}px;min-width:100%" viewBox="0 0 ${w} ${h}" role="group" aria-label="Динамика силы"><text x="6" y="15">${normalized?'100% = старт на каждом тренажёре':'кг'}</text>${[min,(min+max)/2,max].map(v=>`<line x1="${L}" x2="${w-R}" y1="${yp(v)}" y2="${yp(v)}" stroke-dasharray="3 5"/><text x="${L-6}" y="${yp(v)+4}" text-anchor="end">${F(v)}</text>`).join('')}${keys.map(line).join('')}${markers}${points.map((p,i)=>`<text x="${xp(i)}" y="${h-8}" text-anchor="middle">${dateLabel(p.date)}</text>`).join('')}</svg></div>`;
  }
  function detail(x){
    if(x.variants)return familyDetail(x);
    const index=Math.min(selected.get(x.key)??x.points.length-1,x.points.length-1),p=x.points[index],mode=modes.get(x.key)||'both',estimate=p.e1==null?'Расчётный 1ПМ: нет оценки':`Расчётный 1ПМ ≈ ${F(p.e1)} кг`;
    const origin=p.estimateSet,originNote=origin&&(origin.w!==p.maxWeight||origin.r!==p.maxReps)?`Оценка 1ПМ из подхода ${F(origin.w)} кг × ${F(origin.r)}`:'',effort=origin?.rpe!=null?`RPE ${F(origin.rpe)}${origin.rir!=null?' · RIR '+F(origin.rir):''}`:'';
    return `${strengthSummaryHtml(x)}<div class="strength-modes" aria-label="Вид графика">${[['weight','Рабочий вес'],['e1','1ПМ'],['both','Оба']].map(([v,l])=>`<button type="button" aria-pressed="${mode===v}" onclick="strengthMode('${token(x.key)}','${v}')">${l}</button>`).join('')}</div><div class="strength-focus"><div><span>Выбранная точка</span><strong>${F(p.maxWeight)} кг</strong><b>× ${F(p.maxReps)} повторений</b><small>${estimate}${p.deload?' · Разгрузка: только график, без автовеса':''}</small><small class="strength-session-average">${effort?E(effort)+' · ':''}Средний 1ПМ тренировки: ${p.meanE1==null?'нет оценки':F(p.meanE1)+' кг'} · ${p.estimateCount} подх.</small></div><div class="strength-focus-side"><b>${dateLabel(p.date)}.${p.date.slice(0,4)}</b><small>${p.deload?'Разгрузка':'Тренировка'}</small></div>${originNote?`<p>${originNote}</p>`:''}</div>${selectedStrengthCompare(p,x)}<div class="strength-legend">${mode!=='e1'?'<span><i></i>Рабочий вес</span>':''}${mode!=='weight'?'<span><i class="estimate"></i>Расчётный 1ПМ</span>':''}</div><div class="strength-recovery-legend muted small"><i></i>Разгрузка / восстановление · только график</div><div class="muted small strength-unit-note">${units(x)}${x.type==='bodyweight_added'?' · 1ПМ только по отягощению':x.type==='bodyweight_assisted'?' · помощь не является отягощением, 1ПМ не рассчитывается':x.type==='bodyweight_only'?' · нет внешнего веса для расчёта 1ПМ':''}</div>${chart(x,mode,index)}<div class="strength-records">${x.points.map((v,i)=>({v,i})).map(({v,i})=>`<button type="button" class="strength-record ${v.deload?'recovery':''}" aria-pressed="${i===index}" onclick="strengthSelect('${token(x.key)}',${i})"><strong>${F(v.maxWeight)} кг × ${F(v.maxReps)}</strong><b>${v.e1==null?'1ПМ: нет оценки':'1ПМ ≈ '+F(v.e1)+' кг'}</b><small>${dateLabel(v.date)}.${v.date.slice(0,4)}${v.deload?' · разгрузка':''}</small></button>`).join('')}</div><details class="strength-history"><summary>Все тренировки · ${x.points.length}<span>›</span></summary><div class="strength-session"><label>Тренировка <select aria-label="Выбрать тренировку" onchange="strengthSelect('${token(x.key)}',Number(this.value))">${x.points.map((v,i)=>`<option value="${i}" ${i===index?'selected':''}>${E(v.date)}${v.deload?' · разгрузка':''}</option>`).join('')}</select></label><div class="strength-set-list">${p.entries.map((s,i)=>`<div><div><b>${i+1}. ${F(s.w)} кг × ${F(s.r)}</b><strong class="strength-set-estimate">${s.e1==null?'1ПМ: нет оценки':'1ПМ ≈ '+F(s.e1)+' кг'}</strong></div><span class="muted small">${E(s.method==='STANDARD'?'Обычный подход':s.method)}${s.rpe==null?'':' · RPE '+F(s.rpe)}</span></div>`).join('')}</div></div></details><details class="strength-help"><summary>Как считается 1ПМ</summary><p>Для точек графика используется прогноз 1ПМ по весу, повторениям и указанному RPE/RIR. Без данных об усилии остаётся приблизительная формула Эпли. Подтверждённый сингл – реально поднятый вес, а не прогноз. Для гантелей и тренажёров показатели считаются раздельно.</p><p>График показывает все завершённые подходы, включая разгрузочные и восстановительные. Верхняя сводка использует только достоверные рабочие подходы с RPE/RIR, исключает разгрузку и разминку и обновляет актуальный 1ПМ по адаптивному сглаживанию. Высокая достоверность требует 4 независимых тренировочных дней, минимум 6 качественных подходов за 56 дней, согласованных оценок 1ПМ и отсутствия неподтверждённой просадки. Исторический средний – среднее пригодных подходов и доступен в подробностях. ТМ – консервативный ориентир, не обязательная база недельных процентов.</p><p>Это оценка по весу и повторам, а не проверенный максимум. При большом числе повторов и в специальных методах точность ниже. Для упражнений без отягощения и с помощью 1ПМ по внешнему весу не рассчитывается.</p></details>`;
  }
  function equipmentControls(x){
    const view=equipmentViews.get(x.key)||'all';
    return `<label class="strength-equipment-picker">Оборудование <select aria-label="Оборудование в статистике" onchange="strengthEquipment('${token(x.key)}',this.value)"><option value="all" ${view==='all'?'selected':''}>Все · ${x.workouts} трен.</option>${x.variants.map(v=>`<option value="${E(v.key)}" ${view===v.key?'selected':''}>${E(v.equipmentName)} · ${v.workouts} трен.</option>`).join('')}</select></label>`;
  }
  function familyDetail(x){
    const controls=equipmentControls(x),variant=x.variants.find(v=>v.key===equipmentViews.get(x.key));
    if(variant)return controls+`<div data-strength-key="${E(variant.key)}">${detail(variant)}</div>`;
    const index=Math.min(selected.get(x.key)??x.points.length-1,x.points.length-1),p=x.points[index];
    const normalized={...x,points:x.points.map(v=>({...v,e1:v.indexE1}))};
    return controls+`<div class="strength-average"><span>Средний рост · по оборудованию</span><strong>${x.growth==null?'Мало данных':delta(x)}</strong><small>По ${x.comparableEquipment} из ${x.variants.length} вариантов с повторными тренировками</small></div><p class="muted small">100% – первый расчётный 1ПМ на каждом тренажёре. Разные тренажёры не имеют общего актуального 1ПМ: для сравнения в килограммах выбери конкретное оборудование. Разгрузочные точки учитываются только в графике.</p><div class="strength-focus"><div><span>Выбранная точка · ${E(p.equipmentName)}</span><strong>${F(p.maxWeight)} кг</strong><b>× ${F(p.maxReps)} повторений</b><small>${p.e1==null?'1ПМ: нет оценки':'Расчётный 1ПМ ≈ '+F(p.e1)+' кг'}</small><small>${p.indexE1==null?'Нет базы для сравнения':F(p.indexE1)+'% от старта на этом оборудовании'}</small></div><div class="strength-focus-side"><b>${dateLabel(p.date)}.${p.date.slice(0,4)}</b><small>${p.deload?'Разгрузка':'Тренировка'}</small></div></div>${chart(normalized,'e1',index,true)}<div class="strength-records">${x.points.map((v,i)=>({v,i})).map(({v,i})=>`<button type="button" class="strength-record ${v.deload?'recovery':''}" aria-pressed="${i===index}" onclick="strengthSelect('${token(x.key)}',${i})"><strong>${F(v.maxWeight)} кг × ${F(v.maxReps)}</strong><b>${E(v.equipmentName)}</b><small>${dateLabel(v.date)}.${v.date.slice(0,4)}${v.deload?' · разгрузка':''}</small></button>`).join('')}</div><details class="strength-history"><summary>Все тренировки · ${x.workouts}<span>›</span></summary><div class="strength-session"><label>Тренировка <select aria-label="Выбрать тренировку" onchange="strengthSelect('${token(x.key)}',Number(this.value))">${x.points.map((v,i)=>`<option value="${i}" ${i===index?'selected':''}>${E(v.date)} · ${E(v.equipmentName)}</option>`).join('')}</select></label><div class="strength-set-list">${p.entries.map((s,i)=>`<div><b>${i+1}. ${F(s.w)} кг × ${F(s.r)}</b><span>${s.e1==null?'1ПМ: нет оценки':'1ПМ ≈ '+F(s.e1)+' кг'}</span></div>`).join('')}</div></div></details><details class="strength-help"><summary>Как объединяется прогресс</summary><p>Для каждого оборудования берётся его первый положительный расчётный 1ПМ за 100%. Точки графика показывают лучший расчётный 1ПМ тренировки относительно этой базы. Линия прерывается при смене оборудования.</p><p>Средний рост – среднее изменений от первой до последней тренировки внутри каждого оборудования. Каждый вариант с тренировками в разные даты имеет одинаковый вес. Один результат ещё не показывает рост. Разгрузочные недели включены; смена усилия, техники и числа повторов влияет на оценку.</p><p>Записи без указанного оборудования хранятся отдельно: приложение не угадывает, какой тренажёр использовался. Рабочий вес и 1ПМ в килограммах доступны после выбора конкретного оборудования.</p></details>`;
  }
  W.strengthEquipment=function(encoded,key){const familyKey=decodeURIComponent(encoded),x=families().find(v=>v.key===familyKey);if(!x||!x.variants||(key!=='all'&&!x.variants.some(v=>v.key===key)))return;equipmentViews.set(familyKey,key);refreshDetail(familyKey,x)};
  function focusChart(el){for(const [container,target] of [['.strength-chart-scroll','.strength-marker.selected .strength-dot'],['.strength-records','[aria-pressed=true]']]){const wrap=el.querySelector(container),marker=wrap?.querySelector(target);if(!wrap||!marker)continue;const a=wrap.getBoundingClientRect(),b=marker.getBoundingClientRect();if(b.left<a.left+8||b.right>a.right-8)wrap.scrollLeft+=(b.left+b.right-a.left-a.right)/2}}

  function refreshDetail(key,resolved){const x=resolved||findSeries(key);if(!x)return;document.querySelectorAll('[data-strength-key]').forEach(el=>{if(el.dataset.strengthKey!==key)return;const scroll=el.querySelector('.strength-chart-scroll')?.scrollLeft||0,records=el.querySelector('.strength-records')?.scrollLeft||0,history=el.querySelector('.strength-history')?.open,help=el.querySelector('.strength-help')?.open;el.innerHTML=detail(x);el.querySelector('.strength-chart-scroll')?.scrollTo({left:scroll});el.querySelector('.strength-records')?.scrollTo({left:records});if(el.querySelector('.strength-history'))el.querySelector('.strength-history').open=!!history;if(el.querySelector('.strength-help'))el.querySelector('.strength-help').open=!!help;focusChart(el)})}
  W.strengthMode=function(encoded,mode){if(!['weight','e1','both'].includes(mode))return;const key=decodeURIComponent(encoded);modes.set(key,mode);refreshDetail(key)};
  W.strengthFilter=function(key,value){if(key!=='group'||!W.StrengthAnalytics.groups.some(x=>x[0]===value))return;filter[key]=value;expandedKey=null;searchQuery='';overviewRows=null;if(searchFrame){W.cancelAnimationFrame(searchFrame);searchFrame=0}selected.clear();const host=document.querySelector('.strength-overview');if(host)host.outerHTML=overview()};
  W.strengthSelect=function(encoded,index){const key=decodeURIComponent(encoded),x=findSeries(key);if(!x||!Number.isInteger(index)||index<0||index>=x.points.length)return;selected.set(key,index);refreshDetail(key,x)};
  W.profileAgeFromBirth=ageFromBirth;W.profileSexLabel=sexLabel;W.profileExerciseSeries=series;W.profileStrengthOverviewHtml=overview;
  try{profileAgeFromBirth=ageFromBirth;profileSexLabel=sexLabel;profileExerciseSeries=series;profileStrengthOverviewHtml=overview}catch(_){}
  W.openStrengthExercise=function(encoded){const key=decodeURIComponent(encoded),x=findSeries(key);if(!x)return;W.modal?.(`<h2>${E(displayName(x.base))}</h2><div data-strength-key="${E(x.key)}">${detail(x)}</div>`)};
  try{openStrengthExercise=W.openStrengthExercise}catch(_){}

  W.profileEditSheet=function(){const b=st.profileBio||{};W.modal?.(`<div class="sheet-grabber"></div><h2>Профиль спортсмена</h2><div class="profile-edit-grid"><div class="field"><label>Рост, см</label><input id="bioHeight" inputmode="decimal" type="number" min="100" max="250" step="0.5" value="${b.heightCm||''}" placeholder="Например, 183"></div><div class="field"><label>Дата рождения</label><input id="bioBirth" type="date" value="${E(b.birthDate||'')}"></div><div class="field"><label>Пол</label><select id="bioSex"><option value="" ${!b.sex?'selected':''}>Не указан</option><option value="male" ${b.sex==='male'?'selected':''}>Мужской</option><option value="female" ${b.sex==='female'?'selected':''}>Женский</option><option value="other" ${b.sex==='other'?'selected':''}>Другой</option></select></div></div><div class="card"><div class="row between"><div><b>Текущий вес</b><div class="muted small">Записывается отдельно и строит собственный график</div></div><b>${currentWeight()==null?'—':currentWeight()+' кг'}</b></div></div><button class="btn primary full" onclick="profileSaveBio()">Сохранить</button>`)};
  try{profileEditSheet=W.profileEditSheet}catch(_){}
  W.profileSaveBio=async function(){const h=Number(String(document.getElementById('bioHeight')?.value||'').replace(',','.'))||null,birth=document.getElementById('bioBirth')?.value||null,sex=document.getElementById('bioSex')?.value||null;if(h&&(h<100||h>250))return W.toast?.('Проверь рост');st.profileBio={heightCm:h,birthDate:birth,sex};W.save?.();if(W.cloud?.ready&&W.cloud.user){const r=await W.cloud.client.from('profiles').update({height_cm:h,birth_date:birth,sex,updated_at:new Date().toISOString()}).eq('id',W.cloud.user.id).select().single();if(r.data)W.cloud.profile={...(W.cloud.profile||{}),...r.data};if(r.error)console.warn('profile bio sync',r.error)}W.closeModal?.();if(typeof W.statsProgressRefresh==='function')W.statsProgressRefresh(false);else W.statsPage?.();W.toast?.('Профиль сохранён')};
  try{profileSaveBio=W.profileSaveBio}catch(_){}

  let hydrated=false,attempt=0;
  async function hydrate(){if(hydrated||!W.cloud?.ready||!W.cloud.user){if(!hydrated&&attempt++<20)setTimeout(hydrate,350);return}hydrated=true;try{const r=await W.cloud.client.from('profiles').select('height_cm,birth_date,sex,display_name').eq('id',W.cloud.user.id).maybeSingle();if(!r.data)return;const remote={heightCm:r.data.height_cm==null?null:+r.data.height_cm,birthDate:r.data.birth_date||null,sex:r.data.sex||null},hasRemote=remote.heightCm||remote.birthDate||remote.sex;if(hasRemote){st.profileBio=remote;W.save?.()}else if(st.profileBio.heightCm||st.profileBio.birthDate||st.profileBio.sex){await W.cloud.client.from('profiles').update({height_cm:st.profileBio.heightCm||null,birth_date:st.profileBio.birthDate||null,sex:st.profileBio.sex||null,updated_at:new Date().toISOString()}).eq('id',W.cloud.user.id)}}catch(e){console.warn('profile hydrate',e)}}
  setTimeout(hydrate,250);
})();

