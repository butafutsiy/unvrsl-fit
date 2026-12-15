'use strict';
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else{root.UNVRSLNotificationSettings=api;api.install(root.document)}
})(typeof window==='undefined'?null:window,function(){
 const labels={friendly:'Дружелюбный',irony:'Ироничный',savage:'Дерзкий',neutral:'Спокойный'};
 const keys=Object.keys(labels),mix=keys.slice(0,3);
 const samples={
  friendly:['Сегодня тренировка. Загляни в план, чтобы спокойно собраться.','Тренировка отмечена. Хорошего восстановления!'],
  irony:['Напоминаю про тренировку. Сам бы сходил, но у меня даже абонемента нет.','Тренировка завершена. Аплодирую. Мысленно, рук-то нет.'],
  savage:['Тренировка в плане. Я бы тоже взял гантели, но у меня лапки. Точнее, и лапок нет.','Новый рекорд. Хотел сделать вид, что ожидал. Получилось плохо.'],
  neutral:['Сегодня запланирована тренировка.','Тренировка завершена. Запись сохранена.']
 };
 const windowStart='07:00',windowEnd='21:59';
 function validClock(value){return typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)&&value>=windowStart&&value<=windowEnd}
 function clock(value,fallback='09:00'){const slot=String(value??'').slice(0,5);return validClock(slot)?slot:fallback}
 function select(value,legacy='mix'){
  const picked=Array.isArray(value)?keys.filter(key=>value.includes(key)):[];
  return picked.length?picked:keys.includes(legacy)?[legacy]:[...mix];
 }
 function legacyTone(styles){return styles.length===1?styles[0]:'mix'}
 function choices(prefix,styles,{inherit=false,allowInherit=false}={}){
  return '<fieldset class="ntf-style-picker" id="'+prefix+'-styles" data-ntf-style-picker><legend class="ntf-visually-hidden">Стиль сообщений</legend>'+
   (allowInherit?'<label class="ntf-inherit"><input id="'+prefix+'-inherit-style" data-ntf-inherit type="checkbox" '+(inherit?'checked':'')+'> Как настроил тренер</label>':'')+
   '<div class="ntf-style-list">'+keys.map(key=>'<label class="ntf-style-option"><input type="checkbox" data-ntf-style="'+key+'" '+(styles.includes(key)?'checked ':'')+(inherit?'disabled':'')+'><span>'+labels[key]+'</span></label>').join('')+'</div>'+
   '<p class="ntf-style-help">Можно выбрать несколько. Бот чередует только отмеченные стили.</p></fieldset>';
 }
 function selected(root){return keys.filter(key=>root?.querySelector('[data-ntf-style="'+key+'"]')?.checked)}
 function hasInheritedStyles(root){return root?.querySelector('[data-ntf-inherit]')?.checked===true}
 function example(styles,index=0){
  if(!styles.length)return 'Выбери хотя бы один стиль.';
  const i=Math.max(0,Number(index)||0),list=samples[styles[i%styles.length]];
  return list?.[Math.floor(i/styles.length)%list.length]||'';
 }
 function timeInput(id,controlledBy,displayTime,{enabled=true,inheritId='',inherited=false,suffix=''}={}){
  const time=clock(displayTime);
  return '<div class="ntf-time-box" data-ntf-time-box data-toggle-id="'+controlledBy+'"'+(inheritId?' data-inherit-id="'+inheritId+'"':'')+'>'+
   (inheritId?'<label class="ntf-inherit"><input type="checkbox" id="'+inheritId+'" '+(inherited?'checked ':'')+(!enabled?'disabled':'')+'> По времени тренера</label>':'')+
   '<label class="ntf-time-row" for="'+id+'"><span>Время напоминания'+(suffix?' <small>'+suffix+'</small>':'')+'</span><input id="'+id+'" data-ntf-time type="time" min="'+windowStart+'" max="'+windowEnd+'" value="'+time+'" '+(!enabled||inherited?'disabled':'')+'></label></div>';
 }
 function install(d){
  if(!d?.head||d.getElementById('ntf-settings-style'))return;
  const css=d.createElement('style');css.id='ntf-settings-style';
  css.textContent='.ntf-style-picker{min-inline-size:0;border:0;padding:0;margin:0;color:var(--text,var(--pp-text,inherit))}.ntf-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.ntf-style-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.ntf-style-option,.ntf-inherit{display:flex;align-items:center;gap:7px;min-height:44px;min-width:0;margin:0;font-size:13px;font-weight:650;cursor:pointer}.ntf-style-option{padding:7px;border:1px solid var(--line,#8885);border-radius:11px;background:var(--panel,var(--pp-panel,transparent));overflow-wrap:normal}.ntf-style-option:has(input:checked){border-color:var(--text,#888);background:var(--panel2,var(--pp-cell,transparent))}.ntf-style-picker input[type=checkbox],.ntf-time-box input[type=checkbox]{width:18px!important;height:18px!important;min-width:18px;flex:none;margin:0;accent-color:var(--text,#27272a)}.ntf-style-picker:has([data-ntf-inherit]:checked) .ntf-style-list{opacity:.55}.ntf-style-help{margin:8px 0 0!important;font-size:12px;color:var(--muted,var(--pp-muted,#777));line-height:1.35}.ntf-time-box{border:1px solid var(--line,#8885);border-radius:12px;padding:2px 9px;margin:6px 0;color:var(--text,var(--pp-text,inherit))}.ntf-time-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin:0;font-size:14px}.ntf-time-row small{display:block;color:var(--muted,var(--pp-muted,#777))}.ntf-time-row input[type=time]{width:auto!important;min-width:94px;max-width:48%;min-height:38px;border:1px solid var(--line,#8885);border-radius:9px;padding:4px 7px;background:var(--panel,var(--pp-panel,transparent));color:inherit;font:inherit}.ntf-time-row input:disabled{opacity:.55}.tg-group>.ntf-style-picker{margin:8px 0 12px}@media(max-width:350px){.ntf-style-list{grid-template-columns:1fr}}';
  d.head.append(css);
  d.addEventListener('change',e=>{
   const target=e.target;
   if(target?.matches?.('[data-ntf-inherit]'))target.closest('[data-ntf-style-picker]')?.querySelectorAll('[data-ntf-style]').forEach(x=>{x.disabled=target.checked});
   if(!target?.id)return;
   for(const box of d.querySelectorAll('[data-ntf-time-box]')){
    const {toggleId,inheritId}=box.dataset;
    if(target.id!==toggleId&&target.id!==inheritId)continue;
    const enabled=d.getElementById(toggleId)?.checked===true,inherit=inheritId?d.getElementById(inheritId):null;
    if(inherit)inherit.disabled=!enabled;
    const input=box.querySelector('[data-ntf-time]');if(input)input.disabled=!enabled||inherit?.checked===true;
   }
  });
 }
 return {clock,validClock,select,legacyTone,choices,selected,hasInheritedStyles,example,timeInput,install};
});
