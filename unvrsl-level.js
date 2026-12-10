'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.UNVRSLLevel=api;if(root.document?.getElementById('home'))api.install(root,root.document);else if(root.document)api.styles(root.document)}})(typeof window==='undefined'?null:window,function factory(){
 const levels=[[0,'ROOKIE'],[100,'ATHLETE'],[300,'WARRIOR'],[600,'MACHINE'],[1000,'BEAST'],[1600,'ELITE'],[2500,'LEGEND'],[4000,'TITAN'],[6500,'UNVRSL'],[10000,'MASTER']];
 const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const shift=(d,n)=>{const a=new Date(d);a.setDate(a.getDate()+n);return a};
 const monday=d=>shift(d,-((d.getDay()+6)%7));
 const valid=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
 function derive({completed=[],planned=[],today=key(new Date()),historyKnown=true}={}){
  if(!valid(today))throw Error('Invalid date');
  const start=monday(new Date(today+'T12:00:00')),done=new Set(completed.map(x=>typeof x==='string'?x:x?.date).filter(k=>valid(k)&&k<=today)),plan=new Set(planned.map(x=>typeof x==='string'?x:x?.date).filter(valid));
  const week=d=>Array.from({length:7},(_,i)=>{const date=key(shift(d,i));return{date,done:done.has(date),planned:plan.has(date),future:date>today}});
  const current=week(start),target=current.filter(d=>d.planned).length,finished=current.filter(d=>d.planned&&d.done).length;
  let streak=0,activityWeeks=0;for(let i=0;i<520;i++){const days=week(shift(start,-7*i)),p=days.filter(d=>d.planned),active=days.some(d=>d.done);const qualifies=p.length?p.every(d=>d.done):active;if(qualifies){streak++;if(!p.length)activityWeeks++;continue}if(i===0)continue;break}
  const xp=done.size*100;let i=0;while(i+1<levels.length&&levels[i+1][0]<=xp)i++;
  const next=levels[i+1];
  return {streak,historyKnown,activityWeeks,activeDays:current.filter(d=>d.done).length,target,done:finished,xp,level:i+1,name:levels[i][1],next:next?.[1]||null,nextXP:next?.[0]||null,remaining:next?next[0]-xp:0,percent:next?Math.round(100*xp/next[0]):100,days:current.map(d=>({...d,status:d.done?'done':!d.planned?'rest':d.future||d.date===today?'planned':'missed'}))};
 }
 const flame='<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4.4 0 7-3.1 7-7 0-3.5-2.2-6.1-4-7.5.2 2.2-.8 3.8-2 4.5.5-4-1.6-7.1-4-10 .2 3.5-1.2 5.2-2.6 7.3C5 11.4 5 13.3 5 15c0 3.9 2.6 7 7 7Z"/></svg>';
 const dumbbell='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 12h6M3 9v6m18-6v6M6 6h3v12H6zM15 6h3v12h-3z"/></svg>';
 const num=n=>Number(n).toLocaleString('ru-RU');
 const weeks=n=>{const a=n%100,b=n%10;return n+' '+(a>=11&&a<=14?'недель':b===1?'неделя':b>=2&&b<=4?'недели':'недель')};
 function html(m){
  if(!m)return '';
  const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],labels={done:'Выполнено',rest:'День отдыха / нет плана',planned:'Запланировано',missed:'Нет отметки о завершении'},glyph={done:'✓',rest:'–',planned:dumbbell,missed:'·'};
  return '<section class="ul718-card" aria-label="Серия тренировок и уровень"><div class="ul718-head">'+flame+'<div><div class="ul718-muted">Текущая серия</div><strong class="ul718-streak">'+weeks(m.streak)+'</strong><div class="ul718-muted">'+(m.target?('Выполнение плана: '+m.done+' / '+m.target):('Тренировочных дней на неделе: '+m.activeDays))+'</div></div></div><div class="ul718-week">'+m.days.map((d,i)=>'<div><span>'+days[i]+'</span><div class="ul718-day '+d.status+'" title="'+labels[d.status]+'" aria-label="'+days[i]+': '+labels[d.status]+'">'+glyph[d.status]+'</div></div>').join('')+'</div><div class="ul718-divider"></div><div class="ul718-level"><strong>LVL '+m.level+' · '+m.name+'</strong><span>'+num(m.xp)+(m.nextXP?' / '+num(m.nextXP):'')+' XP</span></div><div class="ul718-track" role="progressbar" aria-label="Опыт до следующего уровня" aria-valuenow="'+m.percent+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+m.percent+'%"></div></div><div class="ul718-muted">'+(m.next?'Следующий уровень: '+m.next+' · '+num(m.remaining)+' XP':'Максимальный уровень')+'</div></section>';
 }
 function styles(doc){
  if(doc.getElementById('ul718-css'))return;
  const s=doc.createElement('style');s.id='ul718-css';s.textContent=`
  .ul718-card{box-sizing:border-box;background:var(--panel,#1d1d1f);color:var(--text,#f5f5f7);border:1px solid var(--line,#343438);border-radius:22px;padding:18px;margin:12px 0;min-width:0}
  .ul718-head{display:flex;align-items:center;gap:14px}.ul718-head>svg{flex:0 0 36px}.ul718-head>div{min-width:0}
  .ul718-muted,.ul718-level span,.ul718-week span{font-size:13px;color:var(--muted,#8e8e93);line-height:1.35}
  .ul718-streak{display:block;font-size:clamp(23px,7vw,34px);line-height:1.2;margin:3px 0;font-weight:800;letter-spacing:-.4px}
  .ul718-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin:18px 0 22px;text-align:center}.ul718-week>div{min-width:0}
  .ul718-day{display:grid;place-items:center;min-height:42px;border-radius:12px;margin-top:8px;background:var(--panel2,#27272a);font-size:19px;color:var(--muted,#8e8e93)}
  .ul718-day.done{color:var(--text,#f5f5f7);font-weight:750}.ul718-day.missed{outline:1px dashed var(--muted,#8e8e93);outline-offset:-1px}
  .ul718-divider{height:1px;background:var(--line,#343438);margin:0 0 18px}.ul718-level{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
  .ul718-level strong{font-size:17px;font-weight:800}.ul718-level span{white-space:nowrap}.ul718-track{height:9px;border-radius:99px;background:var(--panel2,#27272a);overflow:hidden;margin:13px 0}.ul718-track>div{height:100%;border-radius:inherit;background:var(--text,#f5f5f7);opacity:.66}
  @media(max-width:360px){.ul718-card{padding:14px}.ul718-week{gap:3px}.ul718-day{min-height:38px}.ul718-level strong{font-size:15px}}
  `;doc.head.appendChild(s);
 }
 function install(W,D){
  styles(D);let queued=false;
  function refresh(){
   queued=false;const root=D.getElementById('home');if(!root)return;
   let state;try{state=typeof st!=='undefined'?st:W.st}catch(_){return}if(!state||!W.UNVRSLActivity)return;
   let c;try{c=typeof cloud!=='undefined'?cloud:W.cloud}catch(_){}
   const own=String(c?.user?.id||'')||null,records=W.UNVRSLActivity.completedWorkouts(state.sessions||[],[],{ownerId:own,currentId:state.current?.id});
   const planned=[],today=new Date();today.setHours(12,0,0,0);
   const calendar=typeof W.calendarPlanForDateV234==='function'?W.calendarPlanForDateV234:null,resolve=calendar||W.plannedForDate;
   if(typeof resolve==='function'){
    const done=new Set(records.map(x=>x.date)),start=monday(today);
    for(let i=0;i<520;i++){const p=[];let active=false;for(let j=0;j<7;j++){const d=shift(start,-7*i+j),k=key(d);if(done.has(k))active=true;try{if(resolve(calendar?k:d))p.push(k)}catch(_){}}planned.push(...p);if(i>0&&(p.length?!p.every(d=>done.has(d)):!active))break}
   }
   const model=derive({completed:records,planned,today:key(today)});
   if(own&&records.length){try{const k='unvrsl:level-seen:'+own,raw=W.localStorage.getItem(k),last=raw===null?null:Number(raw);if(last!==null&&Number.isFinite(last)&&model.level>last)W.toast?.('Новый уровень: '+model.name+'! Персонаж прокачался.');if(last===null||model.level>last)W.localStorage.setItem(k,String(model.level))}catch(_){}}
   const markup=html(model),old=root.querySelector(':scope > .ul718-card'),checkin=root.querySelector(':scope > .weekly-checkin-card');
   root.querySelectorAll(':scope > .card.streak').forEach(n=>n.remove());
   if(!old||old.dataset.signature!==markup){const t=D.createElement('template');t.innerHTML=markup;const node=t.content.firstElementChild;node.dataset.signature=markup;if(old)old.replaceWith(node);else if(checkin)checkin.after(node);else root.prepend(node)}
   const card=root.querySelector(':scope > .ul718-card');if(checkin&&checkin.nextElementSibling!==card)checkin.after(card);
  }
  function queue(){if(!queued){queued=true;W.requestAnimationFrame(refresh)}}
  function start(){const root=D.getElementById('home');if(!root)return;new MutationObserver(queue).observe(root,{childList:true});queue()}
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start,{once:true});else start();
  W.addEventListener('focus',queue);W.addEventListener('pageshow',queue);W.addEventListener('storage',queue);W.unvrslRefreshLevel=queue;
 }
 return {levels,derive,html,styles,install};
});
