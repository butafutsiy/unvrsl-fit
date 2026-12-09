'use strict';
(()=>{
  const W=window,D=document,REV=391;
  if(W.__unvrslTrainerClientsCanonicalV391)return;

  const state={tab:'online',onlineToken:0,offlineToken:0};
  let directory=[],directoryOwner='',onlineSearch='',directoryExpanded=new Set(),onlineRequest=null,onlineRequestOwner=null;
  const control={events:[],filter:'all',owner:'',failed:0,loading:false,ready:false,marks:{},marksReady:false,saving:false,summaries:[],feed:[],view:'clients',feedFilter:'all',expanded:5,monitor:[],monitorClient:'all',monitorPeriod:'30',monitorMode:'records',totalClients:null,weekWorkouts:null,sortBy:{},onlyRelevant:false};
  const A=value=>Array.isArray(value)?value:[];
  const E=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const isClientId=id=>/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
  const searchKey=value=>String(value??'').trim().toLocaleLowerCase('ru').replaceAll('ё','е').replace(/^@/,'');
  const metricsHtml=(clients='–',workouts='–')=>`
    <div class="clients-stat"><b>${clients}</b><span>Онлайн-клиенты</span></div>
    <div class="clients-stat"><b>${workouts}</b><span>Тренировок за 7 дней</span></div>`;
  const daysAgo=value=>value?Math.floor((Date.now()-Date.parse(`${String(value).slice(0,10)}T12:00:00`))/86400000):999;
  const checkinScore=row=>{
    if(!row)return null;
    if(typeof W.UNVRSLCheckinScore==='function')return W.UNVRSLCheckinScore(row);
    const [sleep,energy,stress,soreness,appetite]=['sleep','energy','stress','soreness','appetite'].map(k=>Number(row[k]));
    if(![sleep,energy,stress,soreness,appetite].every(x=>Number.isInteger(x)&&x>=1&&x<=5))return null;
    return Math.max(0,Math.min(100,Math.round((sleep+energy+(6-stress)+(6-soreness)+appetite)/25*100)));
  };

  function shell(){
    const root=D.getElementById('clients');if(!root)return null;
    if(root.dataset.clientsOwner===String(REV))return root;
    root.dataset.clientsOwner=String(REV);
    root.innerHTML=`
      <header class="clients-header">
        <h1>Клиенты</h1>
        <button type="button" class="btn primary" aria-label="Добавить клиента" onclick="unvrslAddClientV391()">＋ Клиент</button>
      </header>
      <div class="clients-mode" role="tablist" aria-label="Тип клиентов">
        <button type="button" id="clientsOnlineTab" class="on" data-tab="online" role="tab" aria-selected="true" aria-controls="onlineClientsPane" onclick="offlineSwitchTab('online')">Онлайн</button>
        <button type="button" id="clientsOfflineTab" data-tab="offline" role="tab" aria-selected="false" aria-controls="offlineClientsPane" tabindex="-1" onclick="offlineSwitchTab('offline')">Офлайн</button>
      </div>
      <div id="unvrslOwnerPanel"></div><button type="button" class="btn full" style="margin:8px 0" onclick="UNVRSLFeedback.openTrainer('all',null)">Обратная связь · все клиенты</button>
      <div class="clients-tools">
        <button type="button" class="btn" id="clientsInviteHistory" onclick="unvrslTelegramInviteMenu('clients')">Приглашения</button>
        <button type="button" class="btn" onclick="unvrslOpenClientArchive()">Архив клиентов</button>
      </div>
      <div id="onlineClientsPane" role="tabpanel" aria-labelledby="clientsOnlineTab">
        <div id="unvrslIntakePanel"></div>
        <div id="clientMetrics" class="clients-stats" hidden>${metricsHtml()}</div>
        <section class="tc-workspace" aria-label="Управление онлайн-клиентами">
          <div id="trainerControlCenter"></div>
          <div id="onlineDirectoryPane">
            <div class="clients-search" id="onlineClientSearch" hidden>
              <input type="search" aria-label="Поиск онлайн-клиентов" placeholder="Имя или @ник" autocomplete="off">
            </div>
            <div id="clientList"><div class="card muted" role="status">Загружаю клиентов…</div></div>
            <button type="button" class="btn full tc-sent-plans" onclick="trainerPlansSheet()">Отправленные планы</button>
          </div>
        </section>
        <div id="clientCheckinOverview" hidden></div>
      </div>
      <div id="offlineClientsPane" role="tabpanel" aria-labelledby="clientsOfflineTab" hidden></div>`;
    const tabs=[...root.querySelectorAll('.clients-mode button')];
    root.querySelector('#onlineClientSearch input').value=onlineSearch;
    root.querySelector('#onlineClientSearch input').addEventListener('input',event=>{
      onlineSearch=event.target.value;
      renderOnlineDirectory();
    });
    root.querySelector('.clients-mode').addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs[1]:tabs.find(button=>button!==event.target);
      next.focus();
      next.click();
    });
    return root
  }

  function checkinHtml(ids,rows){
    if(!ids.length)return'';
    const latest=new Map();A(rows).forEach(row=>{if(!latest.has(row.user_id))latest.set(row.user_id,row)});
    let due=0,attention=0;
    ids.forEach(id=>{const row=latest.get(id),score=checkinScore(row);if(!row||daysAgo(row.checkin_date)>=7)due++;if(score!=null&&score<68)attention++});
    return `<div class="card checkin-overview"><div class="row between"><div><div class="muted small">ЧЕК-ИНЫ КЛИЕНТОВ</div><div class="title" style="margin-top:4px">${attention?`${attention} требуют внимания`:'Восстановление под контролем'}</div></div><span class="chip ${attention?'orange':'green'}">${attention||'✓'}</span></div><div class="adv-stat-grid" style="margin-top:12px"><div class="adv-stat"><span>Пора заполнить</span><b>${due}</b></div><div class="adv-stat"><span>Низкое восстановление</span><b>${attention}</b></div></div></div>`
  }

  const controlKey=owner=>'unvrsl:trainer-control:v1:'+owner;
  function readControl(owner){try{const v=JSON.parse(W.localStorage.getItem(controlKey(owner))||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return{}}}
  function markValue(row){return row.status==='done'?'done':row.status==='snoozed'?Date.parse(row.snoozed_until):null}
  function markRow(owner,event,value){return {trainer_id:owner,client_id:event.clientId,event_key:event.id,status:value==='done'?'done':typeof value==='number'?'snoozed':'open',snoozed_until:typeof value==='number'?new Date(value).toISOString():null,updated_at:new Date().toISOString()}}
  async function fetchMarks(c,owner,current){
    const rows=[];
    for(let offset=0;;offset+=500){
      const r=await c.client.from('trainer_control_marks').select('event_key,status,snoozed_until').eq('trainer_id',owner).order('event_key').range(offset,offset+499);
      if(r.error)throw r.error;if(!current())return null;
      rows.push(...A(r.data));if(A(r.data).length<500)break;
    }
    return Object.fromEntries(rows.map(x=>[x.event_key,markValue(x)]));
  }
  async function persistControl(events,value){
    const c=W.cloud,owner=control.owner;
    if(!control.marksReady||control.saving||owner!==c?.user?.id||!c.client||!events.length)return;
    control.saving=true;renderControl();
    try{
      const payload=events.map(e=>markRow(owner,e,value));
      const r=await c.client.from('trainer_control_marks').upsert(payload,{onConflict:'trainer_id,event_key'});
      if(r.error)throw r.error;if(owner!==W.cloud?.user?.id||control.owner!==owner)return;
      for(const e of events)control.marks[e.id]=value;
      W.toast?.(value==='done'?'Отмечено в облаке':typeof value==='number'?'Отложено на 24 часа':'События возвращены');
    }catch{if(owner===W.cloud?.user?.id)W.toast?.('Не удалось сохранить в облаке. Повтори попытку.')}
    finally{if(control.owner===owner){control.saving=false;renderControl()}}
  }
  async function loadMarks(c,owner,current,events,complete){
    let marks=await fetchMarks(c,owner,current);if(!marks||!current())return;
    // Preserve prior device-only marks, without overwriting newer cloud decisions.
    const local=readControl(owner),imports=events.filter(e=>!(e.id in marks)&&(local[e.id]==='done'||typeof local[e.id]==='number'&&local[e.id]>Date.now())).map(e=>markRow(owner,e,local[e.id]));
    if(imports.length){
      const r=await c.client.from('trainer_control_marks').upsert(imports,{onConflict:'trainer_id,event_key',ignoreDuplicates:true});
      if(r.error)throw r.error;if(!current())return;
      marks=await fetchMarks(c,owner,current);if(!marks||!current())return;
    }
    if(complete)try{W.localStorage.removeItem(controlKey(owner))}catch{}
    if(current()){control.marks=marks;control.marksReady=true}
  }
  function controlToday(){const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
  function viewRows(){
    const api=W.UNVRSLTrainerControl;
    if(!api?.clientViews||directoryOwner!==W.cloud?.user?.id)return [];
    return api.clientViews(directory,{...control,today:controlToday(),period:control.monitorPeriod});
  }
  function changeView(view){
    if(!['clients','attention','feed','strength'].includes(view))return;
    if(control.view!==view){control.onlyRelevant=false;control.expanded=5;directoryExpanded.clear()}
    control.view=view;renderControl();
  }
  function showWeeklyReport(id){
    if(directoryOwner!==W.cloud?.user?.id||control.owner!==directoryOwner||!control.ready||control.loading||control.failed)return;
    const row=viewRows().find(x=>x.id===id),report=W.UNVRSLTrainerControl?.weeklyReport(row,controlToday());
    if(!report){W.toast?.('Недостаточно данных для отчёта');return}
    const owner=directoryOwner;
    W.modal?.('<div class="sheet-grabber"></div><h2>Отчёт за неделю</h2><p class="muted small">Проверь данные перед отправкой клиенту.</p><textarea id="tcWeeklyReport" readonly aria-label="Текст отчёта" style="width:100%;min-height:240px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel2);color:var(--text);font:inherit;resize:vertical">'+E(report)+'</textarea><button type="button" class="btn primary full" id="tcCopyReport" style="margin-top:8px">Скопировать отчёт</button>');
    D.getElementById('tcCopyReport')?.addEventListener('click',async()=>{
      if(W.cloud?.user?.id!==owner){W.closeModal?.();return}
      const field=D.getElementById('tcWeeklyReport');if(!field)return;
      try{await W.navigator.clipboard.writeText(report);W.toast?.('Отчёт скопирован')}
      catch{field.focus();field.select();W.toast?.('Выделен текст для ручного копирования')}
    });
  }
  function renderControl(){
    const root=D.getElementById('trainerControlCenter'),api=W.UNVRSLTrainerControl,pane=D.getElementById('onlineDirectoryPane');
    if(pane)pane.hidden=false;
    if(!root||!api||control.owner!==W.cloud?.user?.id){if(root)root.replaceChildren();return}
    const visible=api.visible(control.events,control.marks,Date.now()),attention=new Set(visible.filter(e=>e.priority<=2).map(e=>e.clientId)).size;
    const filters=[['all','Все'],['activity','Активность'],['recovery','Восстановление'],['plans','Программы'],['progress','Прогресс']];
    const modes=[['clients','Клиенты'],['attention','Внимание'],['feed','Активность'],['strength','Сила']];
    const sortOptions=api.sorts?.[control.view]||[['name','По имени']],sortKey=control.sortBy[control.view]||sortOptions[0][0];
    const chips=(pairs,attr,selected)=>`<div class="tc-control-filters" role="group">${pairs.map(([k,label])=>`<button type="button" ${attr}="${k}" aria-pressed="${selected===k}" class="${selected===k?'on':''}">${label}</button>`).join('')}</div>`;
    const filterHtml=control.view==='attention'?chips(filters,'data-filter',control.filter):control.view==='feed'?chips([['all','Все события'],['workout','Тренировки'],['checkin','Чек-ины'],['record','Результаты']],'data-feed-filter',control.feedFilter):control.view==='strength'?chips([['7','7 дней'],['30','30 дней'],['90','90 дней'],['cycle','Цикл']],'data-monitor-period',control.monitorPeriod):'';
    const suppressed=control.events.length-visible.length;
    const complete=control.ready&&!control.loading&&!control.failed&&control.marksReady;
    const rows=viewRows(),urgent=visible.filter(e=>e.priority===1).slice(0,3);
    const active=rows.filter(x=>x.workoutCount>0).length;
    const known=rows.every(x=>x.workoutCount!=null);
    const brief=complete?'<div style="display:grid;gap:6px;margin:10px 0;padding:11px;border:1px solid var(--line);border-radius:14px;background:var(--panel)"><div class="row between"><b>Фокус тренера</b><small class="muted">'+(known?active+' / '+rows.length+' тренировались':'Активность неполная')+'</small></div>'+(urgent.length?urgent.map(e=>'<button type="button" data-focus-event="'+E(e.id)+'" style="text-align:left;padding:9px;border-radius:10px;background:var(--panel2);color:var(--text);overflow-wrap:anywhere"><b>'+E(e.name)+'</b> · '+E(e.title)+' ›</button>').join(''):'<span class="muted small">Нет открытых событий высокого приоритета</span>')+'</div>':'';
    root.innerHTML=`<section class="tc-control" aria-label="Центр контроля">
      <div class="tc-control-head"><div><h2>Центр контроля</h2><p>Онлайн-клиенты</p></div><button type="button" class="tc-refresh" aria-label="Обновить центр контроля" onclick="unvrslRefreshOnlineClientsV391(true)">↻</button></div>
      <div class="tc-control-metrics"><button type="button" data-quick-view="clients"><strong>${control.totalClients??'–'}</strong><span>Клиенты</span></button><button type="button" data-quick-view="feed"><strong>${control.weekWorkouts??'–'}</strong><span>Тренировок · 7 дн.</span></button><button type="button" data-quick-view="attention"><strong>${control.ready&&control.marksReady&&!control.failed?attention:'–'}</strong><span>Требуют внимания</span></button></div>
      ${brief}
      <div class="tc-control-tabs" role="group" aria-label="Режим списка клиентов">${modes.map(([k,label])=>`<button type="button" data-view="${k}" aria-pressed="${control.view===k}" class="${control.view===k?'on':''}">${label}</button>`).join('')}</div>
      ${filterHtml}
      <div class="tc-sortbar"><label><span>Сортировка</span><select data-client-sort>${sortOptions.map(([k,l])=>`<option value="${k}"${k===sortKey?' selected':''}>${l}</option>`).join('')}</select></label>${control.view!=='clients'?`<label class="tc-relevant"><input type="checkbox" data-relevant${control.onlyRelevant?' checked':''}> ${control.view==='attention'?'Только с событиями':control.view==='feed'?'Только с активностью':'Только с данными'}</label>`:''}</div>
      ${control.loading?'<p class="tc-control-note tc-loading-note" role="status">Обновляю аналитику…</p>':''}
      ${control.failed?'<p class="tc-control-note" role="status">Часть данных не загрузилась. Показатели могут быть неполными.</p>':''}
      ${control.view==='attention'&&!control.marksReady&&!control.loading?'<p class="tc-control-note">Не удалось синхронизировать отметки.</p>':''}
      ${control.view==='attention'&&suppressed?`<button type="button" class="tc-control-restore"${!control.marksReady||control.saving||control.loading?' disabled':''}>Вернуть отложенные и обработанные · ${suppressed}</button>`:''}
      ${control.view==='strength'?'<p class="tc-control-foot">Рост и снижение – по отдельным сопоставимым упражнениям, не общий рейтинг. Рекорды за 30 дней, в пределах последних 180 занятий.</p>':''}
    </section>`;
    root.querySelectorAll('[data-focus-event]').forEach(b=>b.onclick=()=>{
      if(control.owner!==W.cloud?.user?.id)return;
      const e=control.events.find(x=>x.id===b.dataset.focusEvent);if(!e)return;
      if(e.intakeId&&typeof W.unvrslTrainerIntakeOpen==='function')W.unvrslTrainerIntakeOpen(e.intakeId);else W.trainerClientDetail?.(e.clientId);
    });
    root.querySelectorAll('[data-view],[data-quick-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view||b.dataset.quickView));
    root.querySelector('[data-client-sort]')?.addEventListener('change',e=>{control.sortBy[control.view]=e.target.value;renderOnlineDirectory()});
    root.querySelector('[data-relevant]')?.addEventListener('change',e=>{control.onlyRelevant=e.target.checked;renderOnlineDirectory()});
    root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{control.filter=b.dataset.filter;renderControl()});
    root.querySelectorAll('[data-feed-filter]').forEach(b=>b.onclick=()=>{control.feedFilter=b.dataset.feedFilter;renderControl()});
    root.querySelectorAll('[data-monitor-period]').forEach(b=>b.onclick=()=>{control.monitorPeriod=b.dataset.monitorPeriod;renderControl()});
    root.querySelector('.tc-control-restore')?.addEventListener('click',()=>{const shown=new Set(visible.map(e=>e.id));persistControl(control.events.filter(e=>!shown.has(e.id)),null)});
    renderOnlineDirectory();
  }
  async function loadControl(rows,c,owner,current){
    if(!W.UNVRSLTrainerControl||!current())return;
    if(control.owner!==owner){control.filter='all';control.view='clients';control.sortBy={};control.onlyRelevant=false;control.feedFilter='all';control.events=[];control.marks={};control.summaries=[];control.feed=[];control.monitor=[];control.monitorClient='all';control.monitorPeriod='30';control.monitorMode='records'}
    const activeIds=new Set(rows.map(row=>row.client_id));
    for(const key of ['events','summaries','feed','monitor'])control[key]=control[key].filter(e=>activeIds.has(e.clientId));
    Object.assign(control,{owner,loading:true,failed:0,ready:false,marksReady:false});renderControl();
    const events=[],summaries=[],feed=[],monitor=[],today=controlToday(),api=W.UNVRSLTrainerControl;let next=0,failed=0;
    async function worker(){
      while(current()&&next<rows.length){
        const row=rows[next++],id=row.client_id;
        const results=await Promise.allSettled([
          c.client.from('workouts').select('id,user_id,external_id,plan_id,workout_date,avg_rpe,completed_sets,total_sets,payload').eq('user_id',id).gt('completed_sets',0).lte('workout_date',today).order('workout_date',{ascending:false}).order('id',{ascending:false}).limit(181),
          c.client.from('checkins').select('id,user_id,checkin_date,sleep,energy,stress,soreness,appetite,recovery,mood,motivation,training_satisfaction').eq('user_id',id).lte('checkin_date',today).order('checkin_date',{ascending:false}).limit(20),
          c.client.from('body_measurements').select('measure_date').eq('user_id',id).lte('measure_date',today).order('measure_date',{ascending:false}).limit(1),
          c.client.from('plan_assignments').select('plan_id,assigned_at').eq('trainer_id',owner).eq('client_id',id).eq('status','active').limit(2)
        ]);
        if(!current())return;
        const data=results.map(r=>{if(r.status!=='fulfilled'||r.value.error){failed++;return null}return A(r.value.data)});
        const history=data[0]?.slice(0,180)??null,checkins=data[1],measures=data[2],strength=[],records=[],capped=data[0]?.length>180;
        let monitorResult=null;
        try{
          const Dm=W.WorkoutDomain,reg=typeof workoutRegistry==='undefined'?null:workoutRegistry;
          if(history&&Dm&&reg){
            if(W.UNVRSLStrengthMonitor){
              const assignments=data[3]||[],assignment=assignments.length===1?assignments[0]:null;
              monitorResult=W.UNVRSLStrengthMonitor.scan(history,Dm,reg,today,{assignment,capped});
              records.push(...monitorResult.records);
              // Reuse the same filtered evidence in attention and progress, not the old broader history series.
              strength.push(...monitorResult.series.filter(x=>x.periods['30']).map(x=>({key:x.key,base:x.name,monthChange:x.periods['30'].pct,estimateDate:x.periods['30'].toDate})));
            }else failed++;
          }
        }catch{failed++}
        if(monitorResult)monitor.push({clientId:id,name:row.label||row.profile_name||'Клиент',...monitorResult});
        const stats=api.stats(row,history,checkins,measures,today,checkinScore,strength,capped);
        summaries.push(stats);events.push(...api.build(row,history,checkins,today,checkinScore,{stats,strength}));feed.push(...api.feed(row,history,checkins,today,records));
      }
    }
    await Promise.all(Array.from({length:Math.min(3,rows.length)},worker));
    if(!current())return;
    // Keep only current events. Do not clear cloud marks when a query fails.
    try{await loadMarks(c,owner,current,events,!failed)}catch{failed++}
    if(!current())return;
    if(!monitor.some(x=>x.clientId===control.monitorClient))control.monitorClient='all';
    Object.assign(control,{events,monitor:monitor.sort((a,b)=>a.name.localeCompare(b.name,'ru')),summaries:summaries.sort((a,b)=>a.name.localeCompare(b.name,'ru')),feed:feed.sort((a,b)=>b.date.localeCompare(a.date)||b.stamp-a.stamp||a.name.localeCompare(b.name,'ru')),failed,loading:false,ready:true});renderControl();
  }

  function renderOnlineDirectory(){
    const list=D.getElementById('clientList'),api=W.UNVRSLTrainerControl;
    if(!list||!directory.length||directoryOwner!==W.cloud?.user?.id||!api?.clientViews)return;
    const key=searchKey(onlineSearch),sort=control.sortBy[control.view]||api.sorts[control.view][0][0],mode=control.view;
    let items=viewRows().filter(x=>[x.row.label,x.row.profile_name,x.row.telegram_handle].some(v=>searchKey(v).includes(key)));
    if(control.onlyRelevant&&mode!=='clients')items=items.filter(x=>mode==='attention'?x.events.length:mode==='feed'?x.feed.length||(control.feedFilter==='all'||control.feedFilter==='workout')&&x.workoutCount>0:x.records.length||x.trends.length||x.monitor?.series?.length);
    items=api.sortClients(items,sort);
    const fmt=v=>v==null?'–':E(v),num=v=>v==null?'–':E(Number(v).toLocaleString('ru-RU',{maximumFractionDigits:1})),pct=v=>v==null?'–':(v>0?'+':'')+num(v)+'%';
    const dateLabel=v=>v?E(String(v).slice(0,10).split('-').reverse().join('.')):'Нет записи';
    const metric=(label,value)=>`<div><span>${label}</span><strong>${value}</strong></div>`;
    const locked=!control.marksReady||control.saving||control.loading?' disabled':'';
    const event=e=>`<div class="tc-person-event"><button type="button" data-open="${E(e.id)}" class="tc-person-event-title"><span class="tc-event-dot p${e.priority}"></span><span><b>${E(e.title)}</b><small>${E(e.detail)}</small></span><span>›</span></button><div class="tc-event-actions"><button type="button" data-snooze="${E(e.id)}"${locked}>На завтра</button><button type="button" data-done="${E(e.id)}"${locked}>Обработано</button></div></div>`;
    const feed=x=>`<div class="tc-person-feed"><span>${x.kind==='record'?'★':x.kind==='workout'?'✓':'▤'}</span><span><b>${E(x.title)}</b><small>${E(x.detail)}</small></span><small>${dateLabel(x.date)}</small></div>`;
    const record=x=>`<div class="tc-person-feed"><span>★</span><span><b>${E(x.title)}</b><small>${E(x.name)}${x.equipmentName?' · '+E(x.equipmentName):''}</small><strong>${E(x.label)}</strong></span><small>${dateLabel(x.date)}</small></div>`;
    const trend=x=>{const p=x.periods?.[control.monitorPeriod];return `<div class="tc-person-trend"><div><b>${E(x.name)}</b><small>${E(x.equipmentName||'')} · ${x.days} сопост. дн.</small></div><strong class="${p?.pct>0?'tc-strength-up':p?.pct<0?'tc-strength-down':''}">${pct(p?.pct)}</strong><small class="tc-trend-wide">${p?num(p.from)+' → '+num(p.to)+' '+E(x.estimateUnit)+' · '+dateLabel(p.fromDate)+' – '+dateLabel(p.toDate):'Нет достаточной базы для периода'}${x.current!=null?'<br>Расчётный 1ПМ: '+num(x.current)+' '+E(x.estimateUnit)+(x.stale?' · устарел':''):''}${x.best?.single?'<br>Лучший одиночный: '+num(x.best.single.value)+' '+E(x.unit):''}${x.best?.weight?'<br>Рабочий максимум: '+num(x.best.weight.value)+' '+E(x.unit):''}${x.best?.test?'<br>Тест 1ПМ (RPE 10): '+num(x.best.test.value)+' '+E(x.unit):''}</small></div>`};
    const unknown=control.loading?'Обновляю данные…':control.failed?'Недостаточно доступных данных.':'Нет записей.';
    list.innerHTML=items.map(x=>{
      const row=x.row,id=x.id,name=x.name,s=x.stats;
      const handle=row.telegram_handle?'@'+row.telegram_handle:'',account=row.label&&row.profile_name&&row.profile_name!==row.label?row.profile_name:'',identity=[...new Set([account,handle].filter(Boolean))].join(' · ');
      const review=row.intake_status==='submitted'&&isClientId(row.intake_id),status=review?'Анкета получена':row.intake_status==='pending'?'Ждёт анкету':row.has_program?'Программа назначена':'Без программы';
      const last=x.lastDate,detail=last?'Последняя тренировка: '+dateLabel(last):s&&s.countCurrent!=null?'Нет записанных тренировок':'Нет тренировок за 7 дней';
      const expanded=directoryExpanded.has(mode+'|'+id),notice=x.allEvents.length;
      let preview='',inside='',label='Статистика';
      if(mode==='attention'){
        label='Все события';
        preview=`<div class="tc-person-metrics">${metric('Открытых событий',fmt(x.eventCount))}${metric('Восстановление',x.recovery==null?'–':fmt(x.recovery)+'%')}${metric('Приоритет',x.priority==null?'–':x.priority===1?'Высокий':x.priority===2?'Средний':x.priority===3?'Низкий':'Нет')}</div>`+(x.events.length?`<div class="tc-person-stack" style="margin-top:7px">${x.events.slice(0,1).map(event).join('')}</div>`:`<p class="tc-person-empty">${x.attentionKnown?'Нет открытых событий по фильтру':unknown}</p>`);
        inside=x.events.slice(1).map(event).join('')+(x.hiddenEvents.length?`<button type="button" class="tc-person-restore" data-restore-client="${E(id)}"${locked}>Вернуть обработанные / отложенные · ${x.hiddenEvents.length}</button>`:'');
      }else if(mode==='feed'){
        label='История за 7 дней';
        preview=`<div class="tc-person-metrics">${metric('Тренировок · 7 дн.',fmt(x.workoutCount))}${metric('Подходов · 7 дн.',fmt(x.sets))}${metric('За прошлые 7 дн.',fmt(s?.countPrevious))}</div>`;
        inside=x.feed.map(feed).join('')||'<p class="tc-person-empty">'+(control.ready&&!control.failed?'Нет событий по фильтру.':unknown)+'</p>';
      }else if(mode==='strength'){
        label='Рекорды и упражнения';
        const chosen=sort==='decline'?x.worstTrend:x.bestTrend,change=chosen?.periods?.[control.monitorPeriod]?.pct;
        preview=`<div class="tc-person-metrics">${metric('Рекордов · 30 дн.',fmt(x.recordCount))}${metric(sort==='decline'?'Мин. изменение':'Макс. изменение',pct(change))}${metric('Сопост. упражнений',x.monitor?fmt(x.trends.length):'–')}</div>${chosen?`<p class="tc-person-context">${E(chosen.name)}${chosen.equipmentName?' · '+E(chosen.equipmentName):''} · ${num(chosen.periods[control.monitorPeriod].from)} → ${num(chosen.periods[control.monitorPeriod].to)} ${E(chosen.estimateUnit)}</p>`:''}`;
        const series=[...(x.monitor?.series||[])].sort((a,b)=>{const ap=a.periods?.[control.monitorPeriod]?.pct,bp=b.periods?.[control.monitorPeriod]?.pct;return ap==null?bp==null?a.name.localeCompare(b.name,'ru'):1:bp==null?-1:sort==='decline'?ap-bp:bp-ap});
        inside=(x.records.length?'<h4>Рекорды за 30 дней</h4>'+x.records.map(record).join(''):'')+(series.length?'<h4>Динамика по упражнениям</h4>'+series.map(trend).join(''):'')||'<p class="tc-person-empty">Недостаточно сопоставимой истории.</p>';
      }else{
        inside=s?`<div class="tc-summary-grid">${metric('Тренировок · 7 дн.',fmt(s.countCurrent))}${metric('Подходов · 7 дн.',fmt(s.setsCurrent))}${metric('Восстановление',s.recoveryScore==null?'–':fmt(s.recoveryScore)+'%')}${metric('Средний RPE',fmt(s.rpe))}</div><div class="tc-summary-meta">Предыдущая неделя: ${fmt(s.countPrevious)} занятий · ${fmt(s.setsPrevious)} подходов<br>Замеры: ${s.measureKnown?dateLabel(s.measureDate):'Нет доступных данных'}${s.checkinDate?' · чек-ин '+dateLabel(s.checkinDate):''}</div>`:'<p class="tc-person-empty">'+unknown+'</p>';
        inside+=`<div class="tc-client-links"><button type="button" data-client-strength="${E(id)}">Силовые показатели ›</button><button type="button" data-client-open="${E(id)}">Карточка клиента ›</button>${control.ready&&!control.loading&&!control.failed&&api.weeklyReport(x,controlToday())?`<button type="button" data-client-report="${E(id)}">Отчёт за неделю ›</button>`:''}</div>`;
      }
      const showDetails=mode!=='attention'||inside.length>0;
      return `<article class="card clients-online-row clients-action-row tc-client-row" data-person-id="${E(id)}">
        <button type="button" class="client-card" data-client-id="${E(id)}" onclick="trainerClientDetail(this.dataset.clientId)"><span class="uca-name-row">${W.UNVRSLClientAvatars?.badge(row.avatar_key,name)||''}<span class="uca-client-copy"><b>${E(name)}</b></span></span>${identity?'<div class="catalog-meta">'+E(identity)+'</div>':''}<div class="clients-row-status"><span class="clients-status${review?' needs-review':''}">${status}</span>${notice?'<span class="tc-client-event-count">Событий: '+notice+'</span>':''}</div><div class="catalog-meta">${detail}</div></button>
        ${clientActionsButton('online',id,name)}
        ${review?`<button type="button" class="btn clients-review-action" data-intake-id="${E(row.intake_id)}" onclick="unvrslTrainerIntakeOpen(this.dataset.intakeId)">Открыть анкету</button>`:''}
        ${preview?`<div class="tc-client-mode-preview">${preview}</div>`:''}
        ${showDetails?`<details class="tc-client-details" data-detail-id="${E(mode+'|'+id)}"${expanded?' open':''}><summary><span>${label}</span><span class="tc-client-details-preview">${mode==='attention'?(x.events.length>1?Math.max(0,x.events.length-1)+' ещё':x.hiddenEvents.length?'Обработанные: '+x.hiddenEvents.length:''):mode==='feed'?x.feed.length+' событий':mode==='strength'?fmt(x.recordCount)+' рек.':s&&s.countCurrent!=null?fmt(s.countCurrent)+' трен. за 7 дн.':''}</span><span class="tc-client-chevron" aria-hidden="true">⌄</span></summary><div class="tc-person-stack">${inside}</div></details>`:''}
      </article>`;
    }).join('')||'<div class="card muted" role="status">Нет клиентов по выбранному фильтру.</div>';
    const stillCurrent=()=>directoryOwner===W.cloud?.user?.id&&control.owner===directoryOwner;
    list.querySelectorAll('details[data-detail-id]').forEach(el=>el.addEventListener('toggle',()=>{if(!el.isConnected||!stillCurrent())return;if(el.open)directoryExpanded.add(el.dataset.detailId);else directoryExpanded.delete(el.dataset.detailId)}));
    list.querySelectorAll('[data-client-strength]').forEach(b=>b.onclick=()=>{if(!stillCurrent())return;const id=b.dataset.clientStrength;control.view='strength';control.onlyRelevant=false;directoryExpanded.add('strength|'+id);renderControl();[...list.querySelectorAll('[data-person-id]')].find(e=>e.dataset.personId===id)?.scrollIntoView?.({block:'nearest',behavior:'smooth'})});
    list.querySelectorAll('[data-client-report]').forEach(b=>b.onclick=()=>{if(stillCurrent())showWeeklyReport(b.dataset.clientReport)});
    list.querySelectorAll('[data-client-open]').forEach(b=>b.onclick=()=>{if(stillCurrent())W.trainerClientDetail?.(b.dataset.clientOpen)});
    list.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{if(!stillCurrent())return;const e=control.events.find(x=>x.id===b.dataset.open);if(!e)return;if(e.intakeId&&typeof W.unvrslTrainerIntakeOpen==='function')W.unvrslTrainerIntakeOpen(e.intakeId);else W.trainerClientDetail?.(e.clientId)});
    list.querySelectorAll('[data-done],[data-snooze]').forEach(b=>b.onclick=()=>{if(!stillCurrent())return;const e=control.events.find(x=>x.id===(b.dataset.done||b.dataset.snooze));if(e)persistControl([e],b.dataset.done?'done':Date.now()+86400000)});
    list.querySelectorAll('[data-restore-client]').forEach(b=>b.onclick=()=>{if(stillCurrent()){const x=viewRows().find(x=>x.id===b.dataset.restoreClient);if(x)persistControl(x.hiddenEvents,null)}});
  }

  function refreshOnline(force=false){
    const owner=W.cloud?.user?.id;
    if(!force&&onlineRequest&&onlineRequestOwner===owner)return onlineRequest;
    onlineRequestOwner=owner;
    const task=refreshOnlineOnce();
    onlineRequest=task;
    return task.finally(()=>{if(onlineRequest===task){onlineRequest=null;onlineRequestOwner=null}});
  }
  async function refreshOnlineOnce(){
    if(control.saving&&control.owner===W.cloud?.user?.id)return;
    const token=++state.onlineToken,metrics=D.getElementById('clientMetrics'),list=D.getElementById('clientList'),overview=D.getElementById('clientCheckinOverview');
    if(!metrics||!list||!overview)return;
    const c=W.cloud,owner=c?.user?.id;
    const search=D.getElementById('onlineClientSearch');
    const current=()=>token===state.onlineToken&&owner===W.cloud?.user?.id&&list.isConnected;
    if(directoryOwner!==owner){
      directory=[];
      directoryOwner=owner;
      onlineSearch='';directoryExpanded.clear();
      search.querySelector('input').value='';
      search.hidden=true;
      metrics.innerHTML=metricsHtml();
      overview.replaceChildren();
      Object.assign(control,{owner,events:[],summaries:[],feed:[],monitor:[],monitorClient:'all',marks:{},marksReady:false,saving:false,filter:'all',view:'clients',sortBy:{},onlyRelevant:false,feedFilter:'all',expanded:5,failed:0,loading:false,ready:false,totalClients:null,weekWorkouts:null});
      D.getElementById('trainerControlCenter')?.replaceChildren();D.getElementById('onlineDirectoryPane').hidden=false;
      list.innerHTML='<div class="card muted" role="status">Загружаю клиентов…</div>';
    }
    W.unvrslTrainerIntakeRefresh?.();
    if(!c?.ready||!owner||!c?.client){Object.assign(control,{events:[],summaries:[],feed:[],monitor:[],monitorClient:'all',marksReady:false,view:'clients'});D.getElementById('onlineDirectoryPane').hidden=false;D.getElementById('trainerControlCenter')?.replaceChildren();metrics.innerHTML=metricsHtml();search.hidden=true;list.innerHTML='<div class="card muted">Войди в аккаунт, чтобы видеть клиентов.</div>';overview.innerHTML='';return}
    try{
      const rels=await c.client.rpc('unvrsl_trainer_online_directory',{p_archived:false});
      if(rels.error)throw rels.error;if(!current())return;
      const rows=A(rels.data),ids=rows.map(row=>row.client_id);
      if(ids.length){try{const av=await c.client.from('trainer_clients').select('client_id,avatar_key').eq('trainer_id',owner).eq('status','active').in('client_id',ids);if(!current())return;if(!av.error){const byId=new Map(A(av.data).map(x=>[x.client_id,x.avatar_key]));for(const row of rows)row.avatar_key=byId.get(row.client_id)||null}}catch{if(!current())return}}
      if(!ids.length){Object.assign(control,{owner,events:[],summaries:[],feed:[],monitor:[],monitorClient:'all',view:'clients',loading:false,failed:0,ready:true,marksReady:true,totalClients:0,weekWorkouts:0});directory=[];renderControl();search.hidden=true;metrics.innerHTML=metricsHtml(0,0);overview.innerHTML='';list.innerHTML='<div class="card"><div class="title">Пока нет онлайн-клиентов</div><div class="muted" style="margin-top:6px">Отправь приглашение в Telegram. Клиент появится здесь после принятия ссылки.</div></div>';return}
      const since=W.UNVRSLTrainerControl?.dateOffset(controlToday(),-6)||new Date(Date.now()-6*86400000).toISOString().slice(0,10);
      const workouts=await c.client.from('workouts').select('user_id,workout_date,avg_rpe').in('user_id',ids).gt('completed_sets',0).gte('workout_date',since).lte('workout_date',controlToday()).order('workout_date',{ascending:false});
      if(workouts.error)throw workouts.error;if(!current())return;
      const workoutRows=A(workouts.data),activity=new Map();
      for(const row of workoutRows){
        const existing=activity.get(row.user_id);
        if(!existing)activity.set(row.user_id,{last:row,high:Number(row.avg_rpe)>=9.5});
        else if(Number(row.avg_rpe)>=9.5)existing.high=true;
      }
      const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
      const clientName=row=>row.label||row.profile_name||'';
      directory=rows.map(row=>({...row,...activity.get(row.client_id)})).sort((a,b)=>
        Number(b.intake_status==='submitted')-Number(a.intake_status==='submitted')||collator.compare(clientName(a),clientName(b)));
      control.totalClients=ids.length;control.weekWorkouts=workoutRows.length;
      const activeIds=new Set(ids);directoryExpanded=new Set([...directoryExpanded].filter(key=>activeIds.has(key.split('|').at(-1))));
      metrics.innerHTML=metricsHtml(ids.length,workoutRows.length);
      overview.innerHTML='';
      search.hidden=false;
      renderOnlineDirectory();
      await loadControl(rows,c,owner,current).catch(()=>{if(current()){control.loading=false;control.failed++;renderControl()}});
    }catch(error){if(!current())return;Object.assign(control,{events:[],summaries:[],feed:[],monitor:[],monitorClient:'all',loading:false,failed:1,marksReady:false,ready:false,totalClients:null,weekWorkouts:null,view:'clients'});directory=[];renderControl();search.hidden=true;metrics.innerHTML=metricsHtml();overview.innerHTML='';list.innerHTML=`<div class="card"><div class="title">Не удалось загрузить клиентов</div><div class="muted" style="margin-top:7px">${E(error?.message||'Проверь подключение')}</div><button type="button" class="btn full" style="margin-top:12px" onclick="unvrslRefreshOnlineClientsV391()">Повторить</button></div>`}
  }

  async function switchTab(tab){
    shell();state.tab=tab==='offline'?'offline':'online';
    const online=D.getElementById('onlineClientsPane'),offline=D.getElementById('offlineClientsPane');
    if(online)online.hidden=state.tab!=='online';if(offline)offline.hidden=state.tab!=='offline';
    const invite=D.getElementById('clientsInviteHistory');
    if(invite)invite.hidden=state.tab!=='online';
    D.querySelectorAll('#clients .clients-mode button').forEach(button=>{
      const on=button.dataset.tab===state.tab;
      button.classList.toggle('on',on);button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;
    });
    if(state.tab==='offline'){
      W.unvrslTrainerIntakeRefresh?.();
      const token=++state.offlineToken;
      if(typeof W.renderOfflineClients==='function')await W.renderOfflineClients();
      else if(token===state.offlineToken&&offline)offline.innerHTML='<div class="card muted">Расписание пока недоступно.</div>';
    }else await refreshOnline()
  }

  async function clientsPage(){
    const root=shell();if(!root)return;
    if(typeof W.trainerIsTrainer==='function'&&!W.trainerIsTrainer()){delete root.dataset.clientsOwner;root.innerHTML='<div class="card"><div class="title">Режим тренера выключен</div></div>';return}
    return switchTab(state.tab)
  }

  function addClient(){
    if(state.tab==='offline'&&typeof W.offlineNewClientSheet==='function')return W.offlineNewClientSheet();
    return W.intakeClientActions?.()||undefined
  }

  function clientActionsButton(kind,id,name){
    if(!isClientId(id))return '';
    return `<button type="button" class="clients-action-button" data-client-id="${E(id)}" data-kind="${kind}" data-name="${E(name)}"
      aria-label="Управление клиентом ${E(name)}" aria-haspopup="dialog" onclick="unvrslClientActions(this)">···</button>`;
  }

  W.unvrslClientActions=function(source){
    if(source.dataset.kind==='offline')return W.unvrslClientRemovalSheet(source);
    const row=directory.find(item=>item.client_id===source.dataset.clientId);
    const c=W.cloud,owner=c?.user?.id;
    if(!row||!owner||owner!==directoryOwner||!c.client||c.offlineIdentity)return;
    W.modal?.(`<h2>${E(row.label||row.profile_name||'Клиент')}</h2>
      <form class="uf-intake" id="trainerClientLabelForm">
        <label class="uf-field"><span>Имя в твоём списке</span><input name="label" maxlength="80" placeholder="${E(row.profile_name||'Имя клиента')}" value="${E(row.label)}"></label>
        <label class="uf-field"><span>Ник в Telegram</span><input name="handle" maxlength="33" placeholder="@username" autocomplete="off" autocapitalize="off" value="${row.telegram_handle?'@'+E(row.telegram_handle):''}"></label>
        <button class="btn primary full" type="submit">Сохранить</button>
        <p class="uf-note" role="alert"></p>
        <button class="btn danger full" type="button" id="trainerClientRemovalAction">Удалить и отозвать доступ</button>
      </form>`);
    const form=D.getElementById('trainerClientLabelForm');
    D.getElementById('trainerClientRemovalAction')?.addEventListener('click',()=>W.unvrslClientRemovalSheet(source));
    form?.addEventListener('submit',async event=>{
      event.preventDefault();
      const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[role="alert"]');
      if(button.disabled||W.cloud?.user?.id!==owner)return;
      const label=form.elements.label.value.trim()||null,handle=form.elements.handle.value.trim().replace(/^@/,'')||null;
      if(handle&&!/^[a-z0-9_]{5,32}$/i.test(handle)){status.textContent='Укажи ник из 5–32 латинских букв, цифр или знаков подчёркивания.';return}
      button.disabled=true;status.textContent='';
      try{
        const result=await c.client.from('trainer_client_directory').upsert({
          trainer_id:owner,client_id:row.client_id,label,telegram_handle:handle
        },{onConflict:'trainer_id,client_id'});
        if(result.error)throw result.error;
        if(W.cloud?.user?.id!==owner)return;
        if(form.isConnected)W.closeModal?.();
        await refreshOnline(true);
      }catch(_){if(form.isConnected){status.textContent='Не удалось сохранить данные клиента. Попробуй ещё раз.';button.disabled=false}}
    });
  };

  W.unvrslClientRemovalSheet=function(source){
    const {clientId,kind,name}=source.dataset;
    const c=W.cloud,owner=c?.user?.id;
    if(!owner||!c?.client||c.offlineIdentity)return W.toast?.('Войди в тренерский аккаунт');
    if(!isClientId(clientId)||!['online','offline'].includes(kind))return;
    const online=kind==='online';
    const label=online?'Удалить и отозвать доступ':'Убрать в архив';
    const description=online?
      'Клиент исчезнет из списка. Назначенные тобой программы станут недоступны, а старые приглашения перестанут работать для этого клиента. Его аккаунт и дневник сохранятся.':
      'Карточка уйдёт из списка, время в расписании освободится, а ссылки на прогресс перестанут работать. История занятий и суммы сохранятся.';
    W.modal?.(`<h2>${E(name)}</h2><div class="uf-intake">
      <p class="clients-removal-note">${description}</p>
      <button type="button" class="btn danger full" id="clientsRemoveConfirm">${label}</button>
      <button type="button" class="btn full" onclick="closeModal()">Отмена</button>
      <div class="uf-note" id="clientsRemoveError" role="alert"></div>
    </div>`);
    const button=D.getElementById('clientsRemoveConfirm'),error=D.getElementById('clientsRemoveError');
    if(!button||!error)return;
    button.onclick=async()=>{
      if(button.disabled||W.cloud?.user?.id!==owner)return;
      button.disabled=true;button.textContent='Сохраняю…';error.textContent='';
      try{
        const result=await c.client.rpc('unvrsl_remove_trainer_client',{p_kind:kind,p_client_id:clientId});
        if(result.error||result.data!==true)throw result.error||new Error('CLIENT_NOT_FOUND');
        if(W.cloud?.user?.id!==owner)return;
        if(button.isConnected)W.closeModal?.();
        W.toast?.(online?'Доступ клиента отозван':'Клиент перенесён в архив');
        if(online)await refreshOnline(true);else await W.renderOfflineClients?.();
      }catch(err){
        if(button.isConnected){
          error.textContent=err?.message==='CLIENT_NOT_FOUND'?'Клиент не найден. Обнови список.':'Не удалось сохранить. Проверь подключение и попробуй ещё раз.';
          button.disabled=false;button.textContent=label;
        }
      }
    };
  };
  W.unvrslClientActionsButton=clientActionsButton;

  const style=D.createElement('style');style.id='trainer-clients-canonical-v391';style.textContent=`

    #clients #clientMetrics[hidden],#clients #onlineDirectoryPane[hidden],#clients #onlineClientSearch[hidden]{display:none!important}
    #clients .tc-workspace{min-width:0;margin:10px 0 16px}
    #clients .tc-control{margin:0 0 10px;padding:12px 0 0;border:0;border-radius:0;background:transparent;color:var(--text);min-width:0}
    #clients .tc-control-head{padding:0 2px}
    #clients #onlineDirectoryPane{min-width:0}
    #clients .tc-sent-plans{margin-top:12px}
    #clients .tc-client-row{min-width:0}
    #clients .tc-client-row .client-card b{overflow-wrap:anywhere;font-size:15px}
    #clients .tc-client-event-count{display:inline-flex;font-size:11px;color:var(--muted);font-weight:600;white-space:nowrap}
    #clients .tc-client-details{grid-column:1/-1;width:auto;margin:0 12px 6px;border-top:1px solid var(--line);min-width:0}
    #clients .tc-client-details summary{display:flex;align-items:center;gap:8px;list-style:none;min-height:44px;font-size:12px;font-weight:650;cursor:pointer;color:var(--text)}
    #clients .tc-client-details summary::-webkit-details-marker{display:none}
    #clients .tc-client-details-preview{margin-left:auto;font-size:11px;font-weight:400;color:var(--muted)}
    #clients .tc-client-chevron{color:var(--muted);font-size:16px;transition:transform .15s}
    #clients .tc-client-details[open] .tc-client-chevron{transform:rotate(180deg)}
    #clients .tc-client-links{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    #clients .tc-client-links button{flex:1 1 120px;min-height:42px;border:1px solid var(--line);background:var(--panel2);border-radius:10px;color:var(--text);font-size:11px;font-weight:650;padding:7px}
    #clients .tc-loading-note{font-size:11px!important}
    #clients .tc-sortbar{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:8px 0}
    #clients .tc-sortbar>label:first-child{flex:1 1 175px;min-width:0;color:var(--muted);font-size:11px}
    #clients .tc-sortbar select{display:block;width:100%;min-height:44px;margin-top:4px;padding:8px 10px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--text);font:inherit;font-size:13px}
    #clients .tc-relevant{display:flex;gap:6px;align-items:center;min-height:44px;font-size:12px;color:var(--text)}
    #clients .tc-relevant input{width:17px;height:17px;accent-color:var(--action)}
    #clients .tc-client-mode-preview{grid-column:1/-1;margin:0 12px 8px;min-width:0}
    #clients .tc-person-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
    #clients .tc-person-metrics>div{background:var(--panel2);border-radius:9px;padding:8px;min-width:0}
    #clients .tc-person-metrics span{display:block;color:var(--muted);font-size:10px;line-height:1.3;overflow-wrap:anywhere}
    #clients .tc-person-metrics strong{display:block;color:var(--text);font-size:17px;line-height:1.2;font-variant-numeric:tabular-nums;margin-top:4px;overflow-wrap:anywhere}
    #clients .tc-person-stack{display:grid;gap:6px;min-width:0;padding-bottom:5px}
    #clients .tc-person-stack h4{font-size:12px;margin:6px 0 0;color:var(--muted)}
    #clients .tc-person-empty,#clients .tc-person-context{font-size:12px;color:var(--muted);line-height:1.4;margin:6px 0}
    #clients .tc-person-event{border:1px solid var(--line);border-radius:11px;overflow:hidden;background:var(--panel2)}
    #clients .tc-person-event-title{display:flex;align-items:flex-start;gap:8px;width:100%;border:0;background:transparent;color:var(--text);text-align:left;padding:9px;min-height:44px}
    #clients .tc-person-event-title>span:nth-child(2){flex:1;min-width:0}
    #clients .tc-person-event-title b,#clients .tc-person-feed b,#clients .tc-person-trend b{display:block;font-size:12px;font-weight:650;overflow-wrap:anywhere}
    #clients .tc-person-event-title small,#clients .tc-person-feed small,#clients .tc-person-trend small{display:block;color:var(--muted);font-size:11px;line-height:1.4;overflow-wrap:anywhere;margin-top:3px}
    #clients .tc-person-feed,#clients .tc-person-trend{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:7px;align-items:start;padding:9px 0;border-bottom:1px solid var(--line);min-width:0}
    #clients .tc-person-feed>span:first-child{color:var(--muted)}
    #clients .tc-person-feed strong{display:block;font-size:12px;margin-top:4px}
    #clients .tc-person-trend{grid-template-columns:minmax(0,1fr) auto}
    #clients .tc-person-trend>strong{font-variant-numeric:tabular-nums;font-size:14px}
    #clients .tc-trend-wide{grid-column:1/-1}
    #clients .tc-person-restore{min-height:44px;border:0;background:transparent;color:var(--muted);font-size:12px;text-align:left}
    #clients .tc-sortbar select:focus-visible,#clients .tc-person-event-title:focus-visible{outline:2px solid var(--text);outline-offset:-2px}

    #clients .tc-control-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;background:var(--panel);border:1px solid var(--line);border-radius:12px;margin:12px 0}
     #clients .tc-control-tabs button{min-height:42px;background:transparent;color:var(--muted);border:0;border-radius:9px;font-size:12px;font-weight:650;min-width:0;padding:5px}
    #clients .tc-control-tabs button.on{background:var(--text);color:var(--panel)}
    #clients .tc-summary{padding:12px;border:1px solid var(--line);background:var(--panel);border-radius:14px;min-width:0}
    #clients .tc-summary-title{display:flex;width:100%;align-items:center;justify-content:space-between;min-height:44px;text-align:left;background:transparent;color:var(--text);border:0;padding:0;gap:8px;font-size:14px}
    #clients .tc-summary-meta{font-size:11px;color:var(--muted);line-height:1.55;overflow-wrap:anywhere}
    #clients .tc-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:9px 0}
    #clients .tc-summary-grid>div{border:1px solid var(--line);border-radius:10px;padding:9px;min-width:0}
    #clients .tc-summary-grid span{font-size:10px;color:var(--muted);display:block;line-height:1.35}
    #clients .tc-summary-grid strong{font-size:18px;display:block;font-variant-numeric:tabular-nums;margin-top:3px}
    #clients button.tc-feed-row{display:flex;align-items:center;gap:9px;width:100%;min-height:68px;padding:10px;background:var(--panel);border:1px solid var(--line);color:var(--text);border-radius:12px;text-align:left}
    #clients .tc-feed-icon{width:28px;height:28px;display:grid;place-items:center;flex:0 0 28px;border-radius:9px;background:var(--panel2);color:var(--muted);font-size:16px}
    #clients .tc-feed-date{color:var(--muted);font-size:10px;flex-shrink:0}
    #clients .tc-event-actions button:disabled,#clients .tc-control-restore:disabled{opacity:.45;cursor:default}
    #clients .tc-strength-select{display:block;color:var(--muted);font-size:11px;margin:10px 0}
    #clients .tc-strength-select select{display:block;width:100%;margin-top:5px;min-height:44px;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:11px;padding:8px 10px;font:inherit;font-size:13px}
    #clients .tc-strength-value{font-size:13px;color:var(--text);font-weight:700;line-height:1.35}
    #clients .tc-strength-card .tc-summary-title small,#clients .tc-strength-card .tc-summary-grid small{display:block;color:var(--muted);font-size:10px;font-weight:400;margin-top:3px;overflow-wrap:anywhere;line-height:1.35}
    #clients .tc-strength-card .tc-summary-grid strong{font-size:16px;overflow-wrap:anywhere}
    #clients .tc-strength-up{color:var(--success,#239463)}#clients .tc-strength-down{color:var(--error,#d97706)}
    #clients .tc-control-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
    #clients .tc-control-head h2{font-size:18px;line-height:1.25;margin:0;font-weight:750}
    #clients .tc-control-head p,#clients .tc-control-note,#clients .tc-control-foot{font-size:12px;color:var(--muted);margin:5px 0;line-height:1.45}
    #clients button.tc-refresh{width:44px;height:44px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--text);font-size:22px;flex-shrink:0}
    #clients .tc-control-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:12px 0}
    #clients .tc-control-metrics>button{min-width:0;padding:10px 8px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--text);text-align:left}
    #clients .tc-control-metrics strong{display:block;font-size:23px;line-height:1.15;font-variant-numeric:tabular-nums}
    #clients .tc-control-metrics span{display:block;font-size:10px;color:var(--muted);line-height:1.3;margin-top:5px;overflow-wrap:anywhere}
    #clients .tc-control-filters{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 8px}
    #clients .tc-control-filters button{flex:0 0 auto;min-height:36px;padding:6px 9px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--text);font-size:12px;font-weight:600;white-space:nowrap}
    #clients .tc-control-filters button.on{background:var(--text);color:var(--panel);border-color:var(--text)}
    #clients .tc-control-filters small{font-size:10px;opacity:.75;margin-left:2px}
    #clients .tc-control-list{display:grid;gap:8px}
    #clients .tc-event{border:1px solid var(--line);border-radius:13px;background:var(--panel);overflow:hidden}
    #clients button.tc-event-main{display:flex;align-items:flex-start;gap:10px;width:100%;padding:12px;border:0;background:transparent;color:var(--text);text-align:left;min-height:68px}
    #clients .tc-event-dot{width:8px;height:8px;border-radius:50%;background:var(--muted);flex:0 0 8px;margin-top:5px}
    #clients .tc-event-dot.p1{background:#d97706}#clients .tc-event-dot.p2{background:#d1a153}
    #clients .tc-event-copy{display:grid;gap:4px;flex:1;min-width:0;overflow-wrap:anywhere}
    #clients .tc-event-copy strong{font-size:13px;font-weight:750}#clients .tc-event-copy b{font-size:13px;font-weight:600}#clients .tc-event-copy small{color:var(--muted);font-size:11px;line-height:1.4}
    #clients .tc-event-arrow{color:var(--muted);font-size:22px;margin-top:3px}
    #clients .tc-event-actions{display:flex;justify-content:flex-end;gap:8px;padding:0 8px;border-top:1px solid var(--line)}
    #clients .tc-event-actions button,#clients .tc-control-more,#clients .tc-control-restore{min-height:44px;background:transparent;color:var(--muted);border:0;font-size:12px;font-weight:600;padding:8px 6px}
    #clients .tc-event-actions button:last-child{color:var(--text)}
    #clients .tc-control-more,#clients .tc-control-restore{width:100%;text-align:center}
    #clients .tc-control-foot{font-size:10px;margin:10px 0 0}
#clients .tc-client-details summary:focus-visible,#clients .tc-control-tabs button:focus-visible,#clients .tc-control-metrics button:focus-visible{outline:2px solid var(--text);outline-offset:-2px}
    @media(max-width:350px){#clients .tc-control{padding:10px 0 0}#clients .tc-control-tabs button{font-size:10px;padding:4px 2px}#clients .tc-control-metrics>button{padding:8px 6px}}
    #clients[data-clients-owner] .client-card{display:block;width:100%;text-align:left;pointer-events:auto;touch-action:manipulation}
    .offline-measure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.offline-measure-grid .field{min-width:0}
    @media(max-width:430px){.offline-measure-grid{grid-template-columns:1fr}}
  `;D.head.appendChild(style);

  W.clientsPage=clientsPage;W.offlineSwitchTab=switchTab;W.unvrslRefreshOnlineClientsV391=refreshOnline;W.unvrslAddClientV391=addClient;
  W.unvrslRefreshOnlineClientsIfOpen=()=>{
    if(state.tab==='online'&&D.getElementById('clients')?.classList.contains('active'))return refreshOnline();
  };
  D.addEventListener('visibilitychange',()=>{if(!D.hidden)W.unvrslRefreshOnlineClientsIfOpen()});
  W.__unvrslTrainerClientsCanonicalV391=true;
  W.dispatchEvent(new CustomEvent('unvrsl:trainer-clients-ready',{detail:{release:REV}}));
})();
