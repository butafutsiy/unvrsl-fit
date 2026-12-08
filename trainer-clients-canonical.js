'use strict';
(()=>{
  const W=window,D=document,REV=391;
  if(W.__unvrslTrainerClientsCanonicalV391)return;

  const state={tab:'online',onlineToken:0,offlineToken:0};
  let directory=[],directoryOwner='',onlineSearch='';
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
    const sleep=Number(row.sleep)||3,energy=Number(row.energy)||3,stress=Number(row.stress)||3,soreness=Number(row.soreness)||3,appetite=Number(row.appetite)||3;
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
      <div id="unvrslOwnerPanel"></div>
      <div class="clients-tools">
        <button type="button" class="btn" id="clientsInviteHistory" onclick="unvrslTelegramInviteMenu('clients')">Приглашения</button>
        <button type="button" class="btn" onclick="unvrslOpenClientArchive()">Архив клиентов</button>
      </div>
      <div id="onlineClientsPane" role="tabpanel" aria-labelledby="clientsOnlineTab">
        <div id="unvrslIntakePanel"></div>
        <div id="clientMetrics" class="clients-stats">${metricsHtml()}</div>
        <div class="clients-search" id="onlineClientSearch" hidden>
          <input type="search" aria-label="Поиск онлайн-клиентов" placeholder="Имя или @ник" autocomplete="off">
        </div>
        <div id="clientList"><div class="card muted" role="status">Загружаю клиентов…</div></div>
        <div id="clientCheckinOverview"></div>
        <button type="button" class="btn full" onclick="trainerPlansSheet()">Отправленные планы</button>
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

  function renderOnlineDirectory(){
    const list=D.getElementById('clientList');
    if(!list||!directory.length||directoryOwner!==W.cloud?.user?.id)return;
    const key=searchKey(onlineSearch);
    const matches=directory.filter(row=>[row.label,row.profile_name,row.telegram_handle].some(value=>searchKey(value).includes(key)));
    list.innerHTML=matches.map(row=>{
      const id=row.client_id,name=row.label||row.profile_name||'Клиент';
      const handle=row.telegram_handle?'@'+row.telegram_handle:'';
      const account=row.label&&row.profile_name&&row.profile_name!==row.label?row.profile_name:'';
      const identity=[...new Set([account,handle].filter(Boolean))].join(' · ');
      const review=row.intake_status==='submitted'&&isClientId(row.intake_id);
      const status=review?'Анкета получена':row.intake_status==='pending'?'Ждёт анкету':row.has_program?'Программа назначена':'Без программы';
      const detail=row.last?`Последняя: ${E(row.last.workout_date)} · RPE ${E(row.last.avg_rpe??'–')}`:'Нет тренировок за 7 дней';
      return `<article class="card clients-online-row clients-action-row">
        <button type="button" class="client-card" data-client-id="${E(id)}" onclick="trainerClientDetail(this.dataset.clientId)">
          <b>${E(name)}</b>
          ${identity?`<div class="catalog-meta">${E(identity)}</div>`:''}
          <div class="clients-row-status"><span class="clients-status${review?' needs-review':''}">${status}</span>
          ${row.high?'<span class="chip orange">Высокий RPE</span>':''}</div>
          <div class="catalog-meta">${detail}</div>
        </button>
        ${clientActionsButton('online',id,name)}
        ${review?`<button type="button" class="btn clients-review-action" data-intake-id="${E(row.intake_id)}" onclick="unvrslTrainerIntakeOpen(this.dataset.intakeId)">Открыть анкету</button>`:''}
      </article>`;
    }).join('')||'<div class="card muted" role="status">Клиенты по запросу не найдены.</div>';
  }

  async function refreshOnline(){
    const token=++state.onlineToken,metrics=D.getElementById('clientMetrics'),list=D.getElementById('clientList'),overview=D.getElementById('clientCheckinOverview');
    if(!metrics||!list||!overview)return;
    const c=W.cloud,owner=c?.user?.id;
    const search=D.getElementById('onlineClientSearch');
    const current=()=>token===state.onlineToken&&owner===W.cloud?.user?.id&&list.isConnected;
    if(directoryOwner!==owner){
      directory=[];
      directoryOwner=owner;
      onlineSearch='';
      search.querySelector('input').value='';
      search.hidden=true;
      metrics.innerHTML=metricsHtml();
      overview.replaceChildren();
      list.innerHTML='<div class="card muted" role="status">Загружаю клиентов…</div>';
    }
    W.unvrslTrainerIntakeRefresh?.();
    if(!c?.ready||!owner||!c?.client){metrics.innerHTML=metricsHtml();search.hidden=true;list.innerHTML='<div class="card muted">Войди в аккаунт, чтобы видеть клиентов.</div>';overview.innerHTML='';return}
    try{
      const rels=await c.client.rpc('unvrsl_trainer_online_directory',{p_archived:false});
      if(rels.error)throw rels.error;if(!current())return;
      const rows=A(rels.data),ids=rows.map(row=>row.client_id);
      if(!ids.length){directory=[];search.hidden=true;metrics.innerHTML=metricsHtml(0,0);overview.innerHTML='';list.innerHTML='<div class="card"><div class="title">Пока нет онлайн-клиентов</div><div class="muted" style="margin-top:6px">Отправь приглашение в Telegram. Клиент появится здесь после принятия ссылки.</div></div>';return}
      const since=new Date(Date.now()-7*86400000).toISOString().slice(0,10);
      const [workouts,checkins]=await Promise.all([
        c.client.from('workouts').select('user_id,workout_date,avg_rpe').in('user_id',ids).gte('workout_date',since).order('workout_date',{ascending:false}),
        c.client.from('checkins').select('user_id,checkin_date,sleep,energy,stress,soreness,appetite').in('user_id',ids).order('checkin_date',{ascending:false}).limit(500)
      ]);
      const failed=[workouts,checkins].find(result=>result.error);if(failed)throw failed.error;if(!current())return;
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
      metrics.innerHTML=metricsHtml(ids.length,workoutRows.length);
      overview.innerHTML=checkinHtml(ids,checkins.data);
      search.hidden=false;
      renderOnlineDirectory();
    }catch(error){if(!current())return;directory=[];search.hidden=true;metrics.innerHTML=metricsHtml();overview.innerHTML='';list.innerHTML=`<div class="card"><div class="title">Не удалось загрузить клиентов</div><div class="muted" style="margin-top:7px">${E(error?.message||'Проверь подключение')}</div><button type="button" class="btn full" style="margin-top:12px" onclick="unvrslRefreshOnlineClientsV391()">Повторить</button></div>`}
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
        await refreshOnline();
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
        if(online)await refreshOnline();else await W.renderOfflineClients?.();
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
