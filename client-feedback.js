'use strict';
(()=>{
 const W=window,D=document;if(W.UNVRSLFeedback)return;
 const E=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
 const A=x=>Array.isArray(x)?x:[];
 const names={session:'После тренировки',weekly:'Восстановление за неделю',question:'Вопрос тренеру',reschedule:'Запрос на перенос'};

 const fields=[['motivation','Мотивация','Нет желания','Очень хочется'],['mood','Настроение','Плохое','Отличное'],['energy','Уровень энергии','Очень низкий','Высокий'],['recovery','Восстановление','Плохое','Полное'],['training_satisfaction','Удовлетворённость тренировками','Не нравятся','Очень нравятся']];
 const legacyFields=[['sleep','Сон'],['weekly_fatigue','Усталость после отдыха (5 – лучше)'],['weekly_performance','Работоспособность (5 – лучше)']];
 function weeklyFields(){return fields}
 function weeklyFlags(row){return ['energy','recovery','motivation','mood','training_satisfaction','weekly_fatigue','weekly_performance'].some(k=>row[k]!=null&&Number(row[k])<=2)}
 const scale=(id,label,left,right,value=null,max=5)=>'<div class="ufb-rating'+(max===5?' ufb-rating-five':'')+'"><div class="ufb-rating-head"><b>'+E(label)+'</b><span id="'+E(id)+'Val">'+(value==null?'–':E(value)+'/'+max)+'</span></div><input type="hidden" id="'+E(id)+'" value="'+(value==null?'':E(value))+'"><div class="ufb-scale'+(max===10?' ufb-scale-ten':'')+'" role="group" aria-label="'+E(label)+'">'+Array.from({length:max},(_,i)=>'<button type="button" class="'+(Number(value)===i+1?'on':'')+'" aria-pressed="'+(Number(value)===i+1)+'" onclick="UNVRSLFeedback.rate(this,\''+E(id)+'\','+(i+1)+','+max+')">'+(i+1)+'</button>').join('')+'</div><div class="ufb-ends"><span>'+E(left)+'</span><span>'+E(right)+'</span></div></div>';
 const css=D.createElement('style');css.id='unvrsl-feedback-v710-css';css.textContent='.ufb-root{display:grid;gap:12px;color:var(--text);min-width:0}.ufb-root h2,.ufb-root h3,.ufb-root p{margin:0}.ufb-panel{display:grid;gap:12px;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}.ufb-rating{display:grid;gap:7px;min-width:0;padding:9px 0}.ufb-rating-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:15px}.ufb-rating-head span{font-size:12px;color:var(--muted);font-weight:750}.ufb-scale{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.ufb-scale button,.ufb-choice button{min-width:0;min-height:44px;background:var(--panel2)!important;color:var(--text)!important;border:1px solid var(--line)!important;border-radius:12px!important;font:inherit;font-weight:750}.ufb-scale button.on,.ufb-choice button.on{background:var(--action)!important;color:var(--action-text)!important;border-color:var(--action)!important}.ufb-ends{display:flex;justify-content:space-between;font-size:11px;color:var(--muted)}.ufb-choice{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}.ufb-choice button{font-size:12px;padding:6px}.ufb-root textarea,.ufb-root input:not([type=hidden]):not([type=file]){width:100%;min-width:0;border:1px solid var(--line);border-radius:12px;padding:11px;background:var(--panel);color:var(--text);font:inherit}.ufb-root textarea{resize:vertical;min-height:76px}.ufb-root label{display:grid;gap:6px;font-size:13px;color:var(--muted)}.ufb-root .ufb-main,.ufb-main{min-height:46px;width:100%;border-radius:12px;background:var(--action)!important;color:var(--action-text)!important;border:1px solid var(--action)!important;font:inherit;font-weight:800;padding:11px}.ufb-main:disabled{opacity:.5}.ufb-secondary{min-height:43px;width:100%;border-radius:12px;background:var(--panel2)!important;color:var(--text)!important;border:1px solid var(--line)!important;font:inherit;font-weight:700;padding:10px}.ufb-status{font-size:13px;color:var(--muted);line-height:1.45}.ufb-error{color:var(--error,#b54141)}.ufb-list{display:grid;gap:9px}.ufb-item{display:grid;gap:8px;padding:13px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}.ufb-item-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.ufb-item-head small{color:var(--muted);font-size:11px;white-space:nowrap}.ufb-item p,.ufb-reply{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45;font-size:14px}.ufb-reply{padding:10px;border-radius:10px;background:var(--panel2)}.ufb-reply b{display:block;font-size:12px;margin-bottom:5px}.ufb-mini{display:grid;gap:7px}.ufb-metric{display:flex;justify-content:space-between;font-size:13px;gap:10px}.ufb-alert{font-size:12px;color:var(--error,#b54141);font-weight:750}.ufb-actions{display:grid;gap:7px}.ufb-home{margin-top:8px}.ufb-home-card{display:grid;gap:10px}.ufb-home-card .ufb-home-title{font-size:18px;font-weight:800;line-height:1.25}.ufb-subtle{font-size:12px;color:var(--muted)}.ufb-more{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--panel)}.ufb-more summary{font-weight:750;cursor:pointer}.ufb-more[open] summary{margin-bottom:12px}.ufb-form-measures{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ufb-form-measures label{min-width:0}.ufb-root .field{margin:0}.ufb-root .ufb-rating+.ufb-rating{border-top:1px solid var(--line)}';
 css.textContent+=`
 .ufb-root.ufb-compact{gap:9px}
 .ufb-author{font-size:13px;font-weight:650;line-height:1.35;overflow-wrap:anywhere;color:var(--text);min-width:0}
 .ufb-root .ufb-compact-panel{padding:9px 10px;gap:0;border-radius:14px;min-width:0;container-type:inline-size}
 .ufb-compact-panel>.ufb-status,.ufb-compact-panel>label,.ufb-compact-panel>button{margin:5px 0}
 .ufb-compact-panel .ufb-rating-five{grid-template-columns:minmax(0,0.49fr) minmax(0,1fr);grid-template-areas:"label scale" "label ends";column-gap:9px;row-gap:3px;padding:8px 0;align-items:center}
 .ufb-compact-panel .ufb-rating-head{grid-area:label;display:block;font-size:13px;line-height:1.2;overflow-wrap:anywhere;min-width:0}
 .ufb-compact-panel .ufb-rating-head span{display:none}
 .ufb-compact-panel .ufb-scale{grid-area:scale;gap:4px}
 .ufb-compact-panel .ufb-ends{grid-area:ends;font-size:10px;line-height:1.2;gap:4px;align-items:start}
 .ufb-compact-panel .ufb-ends span:last-child{text-align:right}
 .ufb-compact-panel .ufb-scale button{min-height:44px!important;height:44px!important;padding:0!important;border-radius:10px!important;font-size:14px!important}
 .ufb-compact-panel .ufb-rating-five:last-child{padding-bottom:5px}
 .ufb-compact .ufb-panel.ufb-weekly-inputs{gap:8px;padding:10px 12px;border-radius:14px}
 .ufb-compact .ufb-weekly-inputs label{gap:4px}
 .ufb-compact .ufb-weekly-inputs .ufb-weight-row{display:grid;grid-template-columns:1fr minmax(0,1fr);align-items:center;gap:8px}
 .ufb-compact .ufb-weekly-inputs input{min-height:44px;padding:8px 10px}
 .ufb-compact .ufb-weekly-inputs textarea{min-height:52px;padding:8px 10px}
 .ufb-compact .ufb-more{padding:10px 12px}
 .ufb-compact .ufb-status:empty{display:none}
 .ufb-home-card.ufb-home-compact{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center}
 .ufb-home-compact .ufb-home-info{min-width:0;display:grid;gap:4px}
 .ufb-home-compact .ufb-home-title{font-size:16px;line-height:1.25}
 .ufb-home-compact .ufb-subtle{font-size:10px;letter-spacing:.04em}
 .ufb-home-compact .ufb-status{font-size:12px;line-height:1.3}
 .ufb-home-compact .ufb-main{width:auto;min-width:88px;padding:9px 12px;min-height:44px;font-size:13px}
 .ufb-home-compact .ufb-secondary{grid-column:1/-1}
 @container (max-width:320px){.ufb-compact-panel .ufb-rating-five{grid-template-columns:minmax(0,1fr);grid-template-areas:"label" "scale" "ends";gap:4px}.ufb-compact-panel .ufb-rating-head{font-size:13px}.ufb-compact-panel .ufb-scale{gap:5px}}
 `;
 D.head.append(css);
 const rate=(button,id,value,max)=>{const hidden=D.getElementById(id);if(!hidden)return;hidden.value=value;const lbl=D.getElementById(id+'Val');if(lbl)lbl.textContent=value+'/'+max;for(const b of button.parentElement.children){const selected=b===button;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected))}};
 const pain=(button,value)=>{const e=D.getElementById('ufbPain');if(!e)return;e.value=value;for(const b of button.parentElement.children){b.classList.toggle('on',b===button);b.setAttribute('aria-pressed',String(b===button))}};
 const read=id=>D.getElementById(id)?.value??'';
 const date=x=>String(x||'').slice(0,10).split('-').reverse().join('.');
 const weekStart=()=>{const n=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Irkutsk'}),d=new Date(n+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)};
 function open(title,html){W.modal?.('<div class="sheet-grabber"></div><div class="ufb-root"><h2>'+E(title)+'</h2>'+html+'</div>');const h=D.getElementById('mpPublicTitle');if(h){h.textContent=title;D.querySelector('#mpPublicModal header button')?.setAttribute('aria-label','Закрыть окно');D.querySelector('#mpPublicModal #sheet > .ufb-root > h2')?.remove();D.querySelector('#mpPublicModal #sheet > .sheet-grabber')?.remove()}}
 css.textContent+=`
 .ufb-inbox{display:grid;gap:12px}
 .ufb-inbox-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
 .ufb-inbox-meta b{padding:4px 8px;border-radius:8px;background:var(--panel2);color:var(--text);font-size:12px}
 .ufb-person{min-width:0;display:grid;gap:6px;border:1px solid var(--line);border-radius:16px;background:var(--panel);padding:11px 12px}
 .ufb-person-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
 .ufb-person-head h3{font-size:15px;overflow-wrap:anywhere}
 .ufb-inbox .ufb-person .ufb-item{border:0;border-top:1px solid var(--line);background:transparent;border-radius:0;padding:9px 0 2px;gap:4px}
 .ufb-inbox .ufb-item-head{align-items:flex-start}
 .ufb-inbox .ufb-item-head>b{min-width:0;line-height:1.25;font-size:14px}
 .ufb-inbox .ufb-item-head>small{flex-shrink:0;font-variant-numeric:tabular-nums;font-size:11px}
 .ufb-inbox .ufb-metric{font-size:13px;padding:2px 0;gap:8px}
 .ufb-inbox .ufb-metric b{font-variant-numeric:tabular-nums}
 .ufb-inbox .ufb-secondary{width:auto;min-height:44px;font-size:13px;justify-self:start;padding:6px 12px}
 .ufb-person-head .ufb-secondary{flex-shrink:0}
 .ufb-unread{color:var(--muted);font-size:11px;font-weight:650}
 .ufb-inbox button:focus-visible{outline:2px solid var(--text);outline-offset:2px}
 `;
 function status(message,error=false){const el=D.getElementById('ufbStatus');if(el){el.textContent=message;el.classList.toggle('ufb-error',error)}}
 function describe(r){if(r.kind==='session')return [['Сложность',r.difficulty+'/10'],['Самочувствие',r.feeling+'/5'],['Боль',({no:'Нет',little:'Дискомфорт',yes:'Была боль'})[r.pain]||'–']];if(r.kind==='weekly')return [...fields,...legacyFields].filter(([k])=>r[k]!=null).map(([k,n])=>[n,r[k]+'/5']);return[]}
 function item(r,trainer=false,author=null){return '<article class="ufb-item"><div class="ufb-item-head"><b>'+E(names[r.kind]||'Обратная связь')+'</b><small>'+E(date(r.entry_date))+'</small></div>'+(author!==null?'<div class="ufb-author">'+(author?'От: '+E(author):'Автор не указан')+'</div>':'')+(((r.kind==='session'&&(r.pain==='yes'||r.difficulty>=9||r.feeling<=2))||(r.kind==='weekly'&&weeklyFlags(r)))?'<span class="ufb-alert">Стоит обсудить самочувствие</span>':'')+describe(r).map(([k,v])=>'<div class="ufb-metric"><span>'+E(k)+'</span><b>'+E(v)+'</b></div>').join('')+(r.note?'<p>'+E(r.note)+'</p>':'')+(r.trainer_reply?'<div class="ufb-reply"><b>Ответ тренера</b>'+E(r.trainer_reply)+'</div>':'')+(trainer&&!r.reviewed_at?'<small class="ufb-unread">Новое</small>':'')+(trainer?'<button class="ufb-secondary" onclick="UNVRSLFeedback.reply(\''+E(r.id)+'\')">'+(r.trainer_reply?'Изменить ответ':'Ответить')+'</button>':'')+'</article>'}
 let form=null,trainerView=null,offlineRequest=null;
 function formHtml(kind){return (kind==='session'?scale('ufbDifficulty','Сложность тренировки','Легко','Очень тяжело',null,10)+scale('ufbFeeling','Самочувствие после занятия','Плохое','Отличное')+'<div class="ufb-rating"><b>Была ли боль?</b><input type="hidden" id="ufbPain" value=""><div class="ufb-choice">'+[['no','Нет'],['little','Дискомфорт'],['yes','Была боль']].map(([k,v])=>'<button type="button" aria-pressed="false" onclick="UNVRSLFeedback.pain(this,\''+k+'\')">'+v+'</button>').join('')+'</div></div><p class="ufb-status">Если появилась острая или усиливающаяся боль, не продолжай болезненное движение. Сообщи тренеру; при выраженных симптомах обратись за медицинской помощью.</p>':kind==='weekly'?'<p class="ufb-status">Оцени последние 7 дней. Если занятий не было, укажи это в комментарии.</p>'+weeklyFields().map(([k,n,l,r])=>scale('ufb_'+k,n,l,r)).join(''):'')+'<label>'+(kind==='question'?'Твой вопрос':kind==='reschedule'?'Какое занятие и на какое время перенести?':'Комментарий (необязательно)')+'<textarea id="ufbNote" maxlength="1000" rows="3" placeholder="'+(kind==='question'?'Напиши тренеру':kind==='reschedule'?'Например, четверг 20:00 на пятницу 18:00':'Что получилось, что беспокоит')+'"></textarea></label><button id="ufbSubmit" class="ufb-main" onclick="UNVRSLFeedback.submit()">Отправить тренеру</button><button class="ufb-secondary" onclick="UNVRSLFeedback.clientBack()">Назад</button><div class="ufb-status" id="ufbStatus" role="status"></div>'}
 async function openOfflineWeekly(){
   open('Еженедельный чек-ин','<p id="ufbWeeklyLoad" class="ufb-status">Проверяю чек-ин…</p>');
   const marker=D.getElementById('ufbWeeklyLoad');
   try{
     const result=await offlineRequest('read',{});
     if(!marker?.isConnected)return;
     const row=A(result.feedback).find(x=>x.kind==='weekly'&&x.entry_date===weekStart());
     if(row){open('Еженедельный чек-ин',item(row)+'<button class="ufb-main" onclick="closeModal()">Готово</button>');return}
     showForm('weekly','offline');
   }catch(e){if(marker?.isConnected)marker.textContent=e.message||'Не удалось проверить чек-ин. Открой его ещё раз.'}
 }
 function showForm(kind,mode,session){form={kind,mode,session,requestId:crypto.randomUUID()};open(names[kind],'<div class="ufb-panel'+(kind==='weekly'?' ufb-compact-panel':'')+'">'+formHtml(kind)+'</div>')}
 const onlineRelation=async()=>{const c=W.cloud;if(!c?.user||!c?.client)throw Error('Войди в аккаунт');const r=await c.client.from('trainer_clients').select('trainer_id').eq('client_id',c.user.id).eq('status','active').is('archived_at',null).limit(2);if(r.error)throw r.error;if(A(r.data).length!==1)throw Error(A(r.data).length?'У тебя несколько тренеров. Выбор получателя пока недоступен.':'Сначала подключись к тренеру.');return r.data[0].trainer_id};
 async function openOnline(session=null){try{const c=W.cloud,owner=c?.user?.id,trainer=await onlineRelation();if(owner!==W.cloud?.user?.id)return;if(session){const row=await c.client.from('workouts').select('external_id,workout_date,completed_sets,payload').eq('user_id',owner).eq('external_id',String(session.id)).maybeSingle();if(row.error||!row.data||!row.data.completed_sets||!row.data.payload?.ended)throw Error('Сначала сохрани завершённую тренировку в облаке.');const existing=await c.client.from('unvrsl_client_feedback').select('*').eq('user_id',owner).eq('trainer_id',trainer).eq('kind','session').eq('workout_ref',String(session.id)).maybeSingle();if(existing.error)throw existing.error;if(existing.data){open('Твой ответ',item(existing.data)+'<button class="ufb-secondary" onclick="closeModal()">Закрыть</button>');return}showForm('session','online',{id:String(session.id),date:row.data.workout_date,trainer,owner});return}const r=await c.client.from('unvrsl_client_feedback').select('*').eq('user_id',owner).eq('trainer_id',trainer).order('created_at',{ascending:false}).limit(30);if(r.error)throw r.error;if(owner!==W.cloud?.user?.id)return;open('Связь с тренером','<button class="ufb-main" onclick="UNVRSLFeedback.onlineQuestion()">Задать вопрос</button><div class="ufb-list">'+(A(r.data).map(x=>item(x)).join('')||'<p class="ufb-status">Пока нет обращений. Здесь будут твои ответы и сообщения тренера.</p>')+'</div>')}catch(e){open('Связь с тренером','<p class="ufb-status">'+E(e.message||'Не удалось загрузить')+'</p>')}}
 async function onlineQuestion(){try{const trainer=await onlineRelation();showForm('question','online',{trainer,owner:W.cloud.user.id})}catch(e){open('Связь с тренером','<p class="ufb-status">'+E(e.message)+'</p>')}}
 async function openOffline(){open('Связь с тренером','<p id="ufbStatus" class="ufb-status">Загружаю…</p>');try{const result=await offlineRequest('read',{});if(!D.getElementById('ufbStatus'))return;const rows=A(result.feedback),day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Irkutsk'});const hasWeekly=rows.some(x=>x.kind==='weekly'&&x.entry_date===weekStart()),hasSession=rows.some(x=>x.kind==='session'&&x.entry_date===day);open('Связь с тренером','<div class="ufb-actions">'+[['session','Как прошла тренировка?',hasSession],['weekly','Еженедельный чек-ин',hasWeekly],['question','Задать вопрос',false],['reschedule','Перенести тренировку',false]].map(([k,n,done])=>'<button class="'+(k==='session'?'ufb-main':'ufb-secondary')+'" '+(done?'disabled':'onclick="UNVRSLFeedback.offlineForm(\''+k+'\')"')+'>'+n+(done?' · отправлено':'')+'</button>').join('')+'</div><p class="ufb-status">Перенос вступает в силу после согласования с тренером.</p><div class="ufb-list">'+(rows.map(x=>item(x)).join('')||'<p class="ufb-status">Ответы тренера появятся здесь.</p>')+'</div>')}catch(e){status(e.message||'Не удалось загрузить',true)}}
 async function submit(){const f=form,btn=D.getElementById('ufbSubmit');if(!f||!btn||btn.disabled)return;const payload={kind:f.kind,requestId:f.requestId,note:read('ufbNote').trim()};if(f.kind==='session'){Object.assign(payload,{difficulty:Number(read('ufbDifficulty')),feeling:Number(read('ufbFeeling')),pain:read('ufbPain')});if(!payload.difficulty||!payload.feeling||!payload.pain)return status('Ответь на три вопроса.',true)}else if(f.kind==='weekly'){for(const [k] of fields){payload[k]=Number(read('ufb_'+k));if(!payload[k])return status('Оцени все пять показателей.',true)}}else if(!payload.note)return status('Напиши сообщение.',true);btn.disabled=true;status('Отправляю…');try{if(f.mode==='offline'){const result=await offlineRequest('submit',payload);if(form===f&&btn.isConnected){if(f.kind==='weekly'){const row=A(result.feedback).find(x=>x.kind==='weekly'&&x.entry_date===weekStart());if(!row)throw Error('Не удалось подтвердить сохранение. Попробуй ещё раз.');open('Чек-ин сохранён',item(row)+'<button class="ufb-main" onclick="closeModal()">Готово</button>')}else await openOffline()}}else{const c=W.cloud;if(c?.user?.id!==f.session.owner)throw Error('Аккаунт изменился');const {requestId,...row}=payload;const r=await c.client.from('unvrsl_client_feedback').insert({...row,request_id:requestId,trainer_id:f.session.trainer,user_id:f.session.owner,...(f.kind==='session'?{workout_ref:f.session.id,entry_date:f.session.date}:{})});if(r.error)throw r.error;if(form===f&&btn.isConnected){if(f.kind==='session')open('Ответ отправлен','<p class="ufb-status">Тренер увидит твою оценку в карточке клиента.</p><button class="ufb-main" onclick="closeModal()">Готово</button>');else await openOnline()}}}catch(e){if(btn.isConnected)status(e.message||'Не удалось отправить. Попробуй ещё раз.',true)}finally{btn.disabled=false}}
 const clientBack=()=>form?.mode==='offline'?openOffline():openOnline();
 async function feedbackAuthors(client,owner,rows){
   const offline=[...new Set(rows.map(r=>r.offline_client_id).filter(Boolean))];
   const online=[...new Set(rows.filter(r=>!r.offline_client_id).map(r=>r.user_id).filter(Boolean))];
   const read=async(table,ids,ownerScoped)=>{
     if(!ids.length)return new Map();
     try{
       let query=client.from(table).select('id,display_name').in('id',ids);
       if(ownerScoped)query=query.eq('trainer_id',owner);
       const {data,error}=await query;
       if(error)return new Map();
       return new Map(A(data).filter(x=>ids.includes(x.id)).map(x=>[x.id,String(x.display_name??'').trim()]));
     }catch(_){return new Map()}
   };
   const [offlineNames,onlineNames]=await Promise.all([read('offline_clients',offline,true),read('profiles',online,false)]);
   return r=>(r.offline_client_id?offlineNames.get(r.offline_client_id):onlineNames.get(r.user_id))||'';
 }
 function trainerInbox(context){
   const {rows,id,author,fromInbox}=context;
   const groups=new Map();
   for(const row of rows){
     const key=row.offline_client_id?'offline:'+row.offline_client_id:row.user_id?'online:'+row.user_id:'unknown';
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push(row);
   }
   const unread=rows.filter(row=>!row.reviewed_at).length;
   const list=Array.from(groups.values(),items=>{
     const first=items[0],clientId=first.offline_client_id||first.user_id,mode=first.offline_client_id?'offline':'online';
     const link=!id&&clientId?'<button type="button" class="ufb-secondary" aria-label="Все ответы · '+E(author(first)||'Клиент')+'" onclick="UNVRSLFeedback.openTrainer(\''+mode+'\',\''+E(clientId)+'\',true)">Все ответы</button>':'';
     return '<section class="ufb-person"><div class="ufb-person-head"><h3>'+E(author(first)||'Автор не указан')+'</h3>'+link+'</div>'+items.map(x=>item(x,true)).join('')+'</section>';
   }).join('');
   return '<div class="ufb-inbox">'+(id?'<button type="button" class="ufb-secondary" onclick="UNVRSLFeedback.trainerBack()">‹ '+(fromInbox?'Все клиенты':'К карточке клиента')+'</button>':'')+
     '<div class="ufb-inbox-meta"><b>Новые · '+unread+'</b><span>Всего · '+rows.length+'</span></div>'+
     (list||'<p class="ufb-status">Ответов пока нет.</p>')+'</div>';
 }
 async function openTrainer(mode,id,fromInbox=false){
   const c=W.cloud,owner=c?.user?.id;
   if(!owner||!c?.client)return;
   const context={mode,id,owner,fromInbox,rows:[]};
   trainerView=context;
   open('Обратная связь','<div id="ufbTrainerLoad" class="ufb-status" role="status">Загружаю ответы…</div>');
   const marker=D.getElementById('ufbTrainerLoad');
   const current=()=>trainerView===context&&marker?.isConnected&&W.cloud?.user?.id===owner;
   try{
     let q=c.client.from('unvrsl_client_feedback').select('*').eq('trainer_id',owner).order('created_at',{ascending:false}).limit(100);
     if(id)q=q.eq(mode==='offline'?'offline_client_id':'user_id',id);
     const r=await q;
     if(r.error)throw r.error;
     if(!current())return;
     context.rows=A(r.data);
     context.author=await feedbackAuthors(c.client,owner,context.rows);
     if(current())open('Обратная связь',trainerInbox(context));
   }catch(e){if(current())open('Обратная связь','<p class="ufb-status">'+E(e.message||'Ошибка загрузки')+'</p>')}
 }
 function trainerBack(){
   const c=trainerView;
   if(c?.fromInbox)return openTrainer();
   if(c?.id){if(c.mode==='offline')W.offlineClientDetail?.(c.id);else W.trainerClientDetail?.(c.id)}
   else W.closeModal?.();
 }
 function reply(id){const c=trainerView,r=c?.rows.find(x=>x.id===id);if(!r)return;open('Ответ тренера',item(r,false,c.author?.(r)||'')+'<label>Твой ответ<textarea id="ufbReply" maxlength="1000" rows="4">'+E(r.trainer_reply||'')+'</textarea></label><button class="ufb-main" id="ufbReplySave" onclick="UNVRSLFeedback.saveReply(\''+E(id)+'\')">Сохранить ответ</button><button class="ufb-secondary" onclick="UNVRSLFeedback.saveReply(\''+E(id)+'\',true)">Отметить прочитанным</button><button class="ufb-secondary" onclick="UNVRSLFeedback.openTrainer(\''+E(c.mode)+'\', '+(c.id?"'"+E(c.id)+"'":'null')+','+c.fromInbox+')">Назад</button><div id="ufbStatus" class="ufb-status"></div>')}
 async function saveReply(id,onlyRead=false){const c=trainerView,btn=D.getElementById('ufbReplySave'),owner=W.cloud?.user?.id;if(!c||!btn||btn.disabled||c.owner!==owner)return;const value=read('ufbReply').trim();if(!onlyRead&&!value)return status('Напиши ответ или отметь прочитанным.',true);btn.disabled=true;try{const r=await W.cloud.client.from('unvrsl_client_feedback').update({reviewed_at:new Date().toISOString(),...(onlyRead?{}:{trainer_reply:value})}).eq('id',id).eq('trainer_id',owner).select('id').single();if(r.error)throw r.error;if(btn.isConnected)await openTrainer(c.mode,c.id,c.fromInbox)}catch(e){status(e.message||'Не удалось сохранить ответ',true)}finally{btn.disabled=false}}
 W.UNVRSLFeedback={fields,weeklyFields,weeklyFlags,scale,rate,pain,openOnline,onlineQuestion,openOffline,openOfflineWeekly,offlineForm:k=>showForm(k,'offline'),setOfflineRequest:fn=>offlineRequest=fn,submit,clientBack,openTrainer,trainerBack,reply,saveReply};
})();
