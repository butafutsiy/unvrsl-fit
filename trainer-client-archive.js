'use strict';
(()=>{
  const W=window,D=document;
  const E=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2});
  const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium'});
  const dateLabel=value=>{
    if(!value)return '';
    const parsed=new Date(String(value).length===10?value+'T12:00:00':value);
    return Number.isNaN(parsed.getTime())?'':date.format(parsed);
  };
  const measureNames={chest:'Грудь',waist:'Талия',abdomen:'Живот',hips:'Ягодицы',thigh:'Бедро',arm:'Рука',calf:'Голень'};
  let view='online',rows=[],archiveOwner='';

  function loading(title){
    W.modal?.(`<h2>${E(title)}</h2><p class="card muted" id="trainerArchiveLoading" role="status">Загружаю архив…</p>`);
    return D.getElementById('trainerArchiveLoading');
  }

  function showError(pending,retry){
    if(!pending)return;
    pending.textContent='Не удалось загрузить архив.';
    const button=D.createElement('button');
    button.type='button';button.className='btn full';button.textContent='Повторить';button.onclick=retry;
    pending.after(button);
  }

  function archiveTabs(){
    return `<div class="clients-tools" role="group" aria-label="Тип архива">
      <button type="button" class="btn" aria-pressed="${view==='online'}" onclick="unvrslOpenClientArchive('online')">Онлайн</button>
      <button type="button" class="btn" aria-pressed="${view==='offline'}" onclick="unvrslOpenClientArchive('offline')">Офлайн</button>
    </div>`;
  }

  function nameOf(row){
    return row.label||row.profile_name||row.display_name||'Клиент';
  }

  W.unvrslOpenClientArchive=async function(kind){
    const c=W.cloud,owner=c?.user?.id;
    if(!owner||!c?.client||c.offlineIdentity)return W.toast?.('Войди в тренерский аккаунт');
    const offline=kind==='offline'||(!kind&&D.getElementById('clientsOfflineTab')?.getAttribute('aria-selected')==='true');
    view=offline?'offline':'online';
    rows=[];archiveOwner='';
    const pending=loading('Архив клиентов');
    if(!pending)return;
    pending.insertAdjacentHTML('beforebegin',archiveTabs());
    try{
      const result=offline?
        await c.client.from('offline_clients').select('id,display_name,archived_at').eq('trainer_id',owner).not('archived_at','is',null).order('archived_at',{ascending:false}):
        await c.client.rpc('unvrsl_trainer_online_directory',{p_archived:true});
      if(!pending.isConnected||W.cloud?.user?.id!==owner)return;
      if(result.error)throw result.error;
      rows=Array.isArray(result.data)?result.data:[];archiveOwner=owner;
      W.modal?.(`<h2>Архив клиентов</h2><div class="uf-intake">
        ${archiveTabs()}
        ${rows.length?rows.map((row,index)=>`<button type="button" class="uf-entry" onclick="unvrslArchivedClientDetail(${index})">
          <span><b>${E(nameOf(row))}</b>${row.archived_at?`<small>В архиве с ${E(dateLabel(row.archived_at))}</small>`:''}</span>
          <i class="uf-arrow" aria-hidden="true"></i>
        </button>`).join(''):'<p class="uf-note">В этом архиве пока нет клиентов.</p>'}
      </div>`);
    }catch(_){if(pending.isConnected&&W.cloud?.user?.id===owner)showError(pending,()=>W.unvrslOpenClientArchive(offline?'offline':'online'))}
  };

  function entry(title,detail){
    return `<div class="uf-listrow"><div><b>${E(title)}</b><small>${E(detail)}</small></div></div>`;
  }

  function history(title,items,render){
    return `<details class="uf-group clients-archive-history"><summary>${title} · ${items.length}</summary>
      ${items.map(render).join('')||'<p class="uf-note">Пока без записей.</p>'}
    </details>`;
  }

  async function historyRows(query,dateKey){
    const rows=[];
    for(let offset=0;;offset+=100){
      const result=await query().order(dateKey,{ascending:false}).order('id',{ascending:false}).range(offset,offset+99);
      if(result.error)throw result.error;
      const batch=result.data||[];
      rows.push(...batch);
      if(batch.length<100)return rows;
    }
  }

  W.unvrslArchivedClientDetail=async function(index){
    const row=rows[index],kind=view,c=W.cloud,owner=c?.user?.id;
    if(!row||!owner||archiveOwner!==owner||!c?.client||c.offlineIdentity)return;
    const pending=loading(nameOf(row));
    if(!pending)return;
    try{
      let content;
      if(kind==='offline'){
        const read=(table,columns,dateKey)=>historyRows(()=>c.client.from(table).select(columns).eq('trainer_id',owner).eq('offline_client_id',row.id),dateKey);
        const [sessions,measurements,strengths]=await Promise.all([
          read('offline_session_events','id,event_type,session_date,occurred_at,revenue_cents','occurred_at'),
          read('offline_client_measurements','id,measure_date,weight_kg,measurements','measure_date'),
          read('offline_client_strengths','id,measured_at,exercise_name,weight_kg,reps','measured_at')
        ]);
        const attended=sessions.filter(item=>item.event_type==='completed');
        const total=attended.reduce((sum,item)=>sum+(Number(item.revenue_cents)||0),0);
        content=`<div class="clients-stats">
          <div class="clients-stat"><b>${attended.length}</b><span>Проведено занятий</span></div>
          <div class="clients-stat"><b>${E(money.format(total/100))}</b><span>Выручка за занятия</span></div>
        </div>`+history('Занятия',attended,item=>entry(dateLabel(item.session_date||item.occurred_at),money.format((Number(item.revenue_cents)||0)/100)))+
          history('Вес и замеры',measurements,item=>{
            const values=[];
            if(item.weight_kg!=null)values.push(item.weight_kg+' кг');
            for(const [key,label] of Object.entries(measureNames)){
              const amount=item.measurements?.[key];
              if(amount!=null)values.push(label+' '+amount+' см');
            }
            return entry(dateLabel(item.measure_date),values.join(' · ')||'Без значений');
          })+
          history('Силовые показатели',strengths,item=>entry(item.exercise_name||'Упражнение',
            [dateLabel(item.measured_at),item.weight_kg!=null?item.weight_kg+' кг':'',item.reps!=null?item.reps+' повт.':''].filter(Boolean).join(' · ')));
      }else{
        const plans=await historyRows(()=>c.client.from('plan_assignments')
          .select('id,assigned_at,client_title:snapshot->>clientTitle,plans(title)').eq('trainer_id',owner).eq('client_id',row.client_id),'assigned_at');
        content=history('Назначенные ранее программы',plans,plan=>entry(plan.client_title||plan.plans?.title||'Программа',dateLabel(plan.assigned_at)))+
          `<button type="button" class="btn primary full" onclick="unvrslTelegramInviteIssue('client')">Создать новое приглашение</button>`;
      }
      if(!pending.isConnected||W.cloud?.user?.id!==owner)return;
      W.modal?.(`<h2>${E(nameOf(row))}</h2><div class="uf-intake">
        ${content}
        <button type="button" class="btn full" onclick="unvrslOpenClientArchive('${kind}')">К списку архива</button>
      </div>`);
    }catch(_){if(pending.isConnected&&W.cloud?.user?.id===owner)showError(pending,()=>W.unvrslArchivedClientDetail(index))}
  };
})();
