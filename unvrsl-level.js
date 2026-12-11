'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.UNVRSLLevel=api;if(root.document?.getElementById('home'))api.install(root,root.document);else if(root.document)api.styles(root.document)}})(typeof window==='undefined'?null:window,function factory(){
 const levels=[[0,"ROOKIE"],[100,"ATHLETE"],[300,"WARRIOR"],[600,"MACHINE"],[1000,"BEAST"],[1500,"ELITE"],[2100,"VANGUARD"],[2800,"TITAN"],[3600,"IRON"],[4500,"CHAMPION"],[5500,"GLADIATOR"],[6600,"LEGEND"],[7800,"COLOSSUS"],[9100,"APEX"],[10500,"VETERAN"],[12000,"MASTER"],[13600,"GRANDMASTER"],[15300,"PHANTOM"],[17100,"IMMORTAL"],[19000,"UNSTOPPABLE"],[21000,"OVERLORD"],[23200,"OMEGA"],[25600,"NEXUS"],[28200,"ASCENDANT"],[31000,"MYTHIC"],[34000,"ETERNAL"],[37300,"INFINITY"],[40900,"TRANSCENDENT"],[44800,"SINGULARITY"],[49000,"UNVRSL"]];
 const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const shift=(d,n)=>{const a=new Date(d);a.setDate(a.getDate()+n);return a};
 const monday=d=>shift(d,-((d.getDay()+6)%7));
 const valid=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
 function rankOf(xp){let i=0;while(i+1<levels.length&&levels[i+1][0]<=xp)i++;return i}
 function rankScore(completed,today){
 const days=new Map(),seen=new Set();
 const positive=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
 for(const x of completed){
  const date=typeof x==='string'?x:x?.date;if(!valid(date)||date>today)continue;
  const id=typeof x==='object'&&x?.id!=null?'id:'+String(x.id):'date:'+date;
  if(seen.has(id))continue;seen.add(id);
  const a=days.get(date)||{sets:0,reps:0,conditioning:0,hasDetail:false,legacy:false};
  const w=x?.workload;
  if(w&&typeof w==='object'){a.hasDetail=true;a.sets+=positive(w.sets);a.reps+=positive(w.reps);a.conditioning+=positive(w.conditioning)}else a.legacy=true;
  days.set(date,a);
 }
 const entries=[...days].sort((a,b)=>a[0].localeCompare(b[0]));
 let xp=0,lifetimeXP=0,lostXP=0,rankLosses=0,last=null,lastAward=0;
 const gap=(a,b)=>Math.max(0,Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000));
 const decay=days=>{
  let periods=Math.max(0,Math.floor((days-7)/7));
  while(periods-->0&&xp>0){
   const rank=rankOf(xp),old=xp;
   if(rank===0){xp=0}else{
    const low=levels[rank][0],high=levels[rank+1]?.[0]??low;
    const frac=high>low?Math.max(0,Math.min(.999,(xp-low)/(high-low))):0;
    const prev=levels[rank-1][0];
    xp=prev+Math.floor(frac*(low-prev));rankLosses++;
   }
   lostXP+=old-xp;
  }
 };
 for(const [date,w] of entries){
  if(last)decay(gap(last,date));
  // One base award per date. Rep credits are capped at 20 per recorded working set.
  const detailed=50+Math.min(25,w.sets)*5+Math.floor(Math.min(500,w.reps,w.sets*20)/5)+Math.min(5,w.conditioning)*10;
  const award=Math.min(200,w.hasDetail?Math.max(detailed,w.legacy?100:0):100);
  lifetimeXP+=award;xp=Math.min(levels.at(-1)[0],xp+award);last=date;lastAward=award;
 }
 const daysInactive=last?gap(last,today):null;
 if(last)decay(daysInactive);
 const nextDecayIn=daysInactive==null||xp===0?null:daysInactive<14?14-daysInactive:7-((daysInactive-14)%7);
 return {xp,lifetimeXP,lostXP,rankLosses,daysInactive,nextDecayIn,lastAward,trainingDays:days.size};
}
 function derive({completed=[],planned=[],today=key(new Date()),historyKnown=true}={}){
  if(!valid(today))throw Error('Invalid date');
  const start=monday(new Date(today+'T12:00:00')),done=new Set(completed.map(x=>typeof x==='string'?x:x?.date).filter(k=>valid(k)&&k<=today)),plan=new Set(planned.map(x=>typeof x==='string'?x:x?.date).filter(valid));
  const week=d=>Array.from({length:7},(_,i)=>{const date=key(shift(d,i));return{date,done:done.has(date),planned:plan.has(date),future:date>today}});
  const current=week(start),target=current.filter(d=>d.planned).length,finished=current.filter(d=>d.planned&&d.done).length;
  let streak=0,activityWeeks=0;for(let i=0;i<520;i++){const days=week(shift(start,-7*i)),p=days.filter(d=>d.planned),active=days.some(d=>d.done);const qualifies=p.length?p.every(d=>d.done):active;if(qualifies){streak++;if(!p.length)activityWeeks++;continue}if(i===0)continue;break}
  const score=rankScore(completed,today),xp=score.xp,i=rankOf(xp);
  const next=levels[i+1];
  return {...score,streak,historyKnown,activityWeeks,activeDays:current.filter(d=>d.done).length,target,done:finished,xp,level:i+1,name:levels[i][1],next:next?.[1]||null,nextXP:next?.[0]||null,remaining:next?next[0]-xp:0,percent:next?Math.round(100*xp/next[0]):100,days:current.map(d=>({...d,status:d.done?'done':!d.planned?'rest':d.future||d.date===today?'planned':'missed'}))};
 }
 const flame='<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4.4 0 7-3.1 7-7 0-3.5-2.2-6.1-4-7.5.2 2.2-.8 3.8-2 4.5.5-4-1.6-7.1-4-10 .2 3.5-1.2 5.2-2.6 7.3C5 11.4 5 13.3 5 15c0 3.9 2.6 7 7 7Z"/></svg>';
 const dumbbell='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 12h6M3 9v6m18-6v6M6 6h3v12H6zM15 6h3v12h-3z"/></svg>';
 const num=n=>Number(n).toLocaleString('ru-RU');
 const weeks=n=>{const a=n%100,b=n%10;return n+' '+(a>=11&&a<=14?'недель':b===1?'неделя':b>=2&&b<=4?'недели':'недель')};
 function html(m){
  if(!m)return '';
  const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],labels={done:'Выполнено',rest:'День отдыха / нет плана',planned:'Запланировано',missed:'Нет отметки о завершении'},glyph={done:'✓',rest:'–',planned:dumbbell,missed:'·'};
  return '<section class="ul718-card" aria-label="Серия тренировок и уровень"><div class="ul718-head">'+flame+'<div><div class="ul718-muted">Текущая серия</div><strong class="ul718-streak">'+weeks(m.streak)+'</strong><div class="ul718-muted">'+(m.target?('Выполнение плана: '+m.done+' / '+m.target):('Тренировочных дней на неделе: '+m.activeDays))+'</div></div></div><div class="ul718-week">'+m.days.map((d,i)=>'<div><span>'+days[i]+'</span><div class="ul718-day '+d.status+'" title="'+labels[d.status]+'" aria-label="'+days[i]+': '+labels[d.status]+'">'+glyph[d.status]+'</div></div>').join('')+'</div><div class="ul718-divider"></div><div class="ul718-level"><strong>LVL '+m.level+' · '+m.name+'</strong><span>'+num(m.xp)+(m.nextXP?' / '+num(m.nextXP):'')+' XP</span></div><div class="ul718-track" role="progressbar" aria-label="Опыт до следующего уровня" aria-valuenow="'+m.percent+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+m.percent+'%"></div></div><div class="ul718-muted">'+(m.next?'Следующий уровень: '+m.next+' · '+num(m.remaining)+' XP':'Максимальный уровень')+'</div><details class="ul720-details"><summary>Опыт и уровни</summary><div class="ul720-meta"><span>Всего заработано</span><strong>'+num(m.lifetimeXP)+' XP</strong><span>Потеряно за перерывы</span><strong>'+num(m.lostXP)+' XP</strong><span>Последний тренировочный день</span><strong>'+num(m.lastAward)+' XP</strong></div>'+(m.nextDecayIn!=null?'<p class="ul718-muted">До снижения уровня без тренировок: '+m.nextDecayIn+' дн.</p>':'')+'<p class="ul718-muted">50 XP за тренировочный день, 5 за рабочий подход, 1 за каждые 5 повторов (до 20 на подход), 10 за завершённый блок кондиционной работы. До 200 XP в день. Если подробностей нет, 100 XP за подтверждённый день. Через 14 дней без занятий теряется уровень, затем ещё один каждые 7 дней.</p><div class="ul720-ranks">'+levels.map(([xp,name],i)=>'<div class="'+(i+1===m.level?'current':'')+'"><span>LVL '+(i+1)+' · '+name+'</span><span>'+num(xp)+' XP</span></div>').join('')+'</div></details></section>';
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
  .ul720-details{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}.ul720-details summary{cursor:pointer;color:var(--text);font-size:13px;font-weight:650}.ul720-meta{display:grid;grid-template-columns:1fr auto;gap:8px;margin:12px 0;font-size:13px}.ul720-meta span{color:var(--muted)}.ul720-ranks{max-height:240px;overflow:auto;display:grid;gap:3px}.ul720-ranks>div{display:flex;justify-content:space-between;gap:10px;padding:8px;font-size:12px;border-radius:8px;color:var(--muted)}.ul720-ranks>.current{background:var(--panel2);color:var(--text);font-weight:750}
  @media(max-width:360px){.ul718-card{padding:14px}.ul718-week{gap:3px}.ul718-day{min-height:38px}.ul718-level strong{font-size:15px}}
  `;doc.head.appendChild(s);
 }
 function install(W,D){
  styles(D);let queued=false;
  function refresh(){
   queued=false;const root=D.getElementById('home');if(!root)return;
   let state;try{state=typeof st!=='undefined'?st:W.st}catch(_){return}if(!state||!W.UNVRSLActivity)return;
   let c;try{c=typeof cloud!=='undefined'?cloud:W.cloud}catch(_){}
   const own=String(c?.user?.id||'')||null,records=W.UNVRSLActivity.completedWorkouts(state.sessions||[],[],{ownerId:own,currentId:state.current?.id,includeWorkload:true});
   const planned=[],today=new Date();today.setHours(12,0,0,0);
   const calendar=typeof W.calendarPlanForDateV234==='function'?W.calendarPlanForDateV234:null,resolve=calendar||W.plannedForDate;
   if(typeof resolve==='function'){
    const done=new Set(records.map(x=>x.date)),start=monday(today);
    for(let i=0;i<520;i++){const p=[];let active=false;for(let j=0;j<7;j++){const d=shift(start,-7*i+j),k=key(d);if(done.has(k))active=true;try{if(resolve(calendar?k:d))p.push(k)}catch(_){}}planned.push(...p);if(i>0&&(p.length?!p.every(d=>done.has(d)):!active))break}
   }
   const model=derive({completed:records,planned,today:key(today)});
   if(own&&records.length){try{const k='unvrsl:rank-v720:'+own,raw=W.localStorage.getItem(k),last=raw===null?null:Number(raw);if(last!==null&&Number.isFinite(last)&&model.level>last)W.toast?.('Новый уровень: '+model.name+'! Персонаж прокачался.');else if(last!==null&&Number.isFinite(last)&&model.level<last)W.toast?.('Текущий уровень: '+model.name+'. Можно вернуться к тренировкам в своём темпе.');if(last===null||model.level!==last)W.localStorage.setItem(k,String(model.level))}catch(_){}}
   const markup=html(model),old=root.querySelector(':scope > .ul718-card'),checkin=root.querySelector(':scope > .weekly-checkin-card');
   root.querySelectorAll(':scope > .card.streak').forEach(n=>n.remove());
   if(!old||old.dataset.signature!==markup){const t=D.createElement('template');t.innerHTML=markup;const node=t.content.firstElementChild;node.dataset.signature=markup;if(old)old.replaceWith(node);else if(checkin)checkin.after(node);else root.prepend(node)}
   const card=root.querySelector(':scope > .ul718-card');if(checkin&&checkin.nextElementSibling!==card)checkin.after(card);
   root.querySelectorAll(':scope > .uwr-home-button').forEach(button=>button.remove());
   if(card&&W.UNVRSLWeeklyRecap?.teaser&&!card.querySelector(':scope > .uwr-home-button')){const t=D.createElement('template');t.innerHTML=W.UNVRSLWeeklyRecap.teaser();card.append(t.content.firstElementChild)}

  }
  function queue(){if(!queued){queued=true;W.requestAnimationFrame(refresh)}}
  function start(){const root=D.getElementById('home');if(!root)return;new MutationObserver(queue).observe(root,{childList:true});queue()}
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start,{once:true});else start();
  W.addEventListener('focus',queue);W.addEventListener('pageshow',queue);W.addEventListener('storage',queue);W.unvrslRefreshLevel=queue;
 }
 return {levels,derive,rankScore,html,styles,install};
});
