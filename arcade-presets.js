'use strict';
// Fixed, moderate-volume optional workouts; no changes to the main program.
// UMD so the same exact prescription and completion check are exercised in tests.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLArcadePresets=api})(typeof window==='undefined'?null:window,()=>{
 const exercise={
   press:{id:'canon:machine_chest_press',name:'Жим в тренажёре на грудь'},
   curl:{id:'canon:cable_curl',name:'Сгибание рук на нижнем блоке'},
   pushdown:{id:'canon:rope_pushdown',name:'Разгибание рук на верхнем блоке с канатом'},
   leg:{id:'canon:leg_extension',name:'Разгибание ног в тренажёре'},
   squat:{id:'og:3168',name:'Приседания с собственным весом',body:true},
   incline:{id:'og:0490',name:'Отжимания от опоры',body:true},
   calf:{id:'og:1373',name:'Подъём на носки стоя',body:true}
 };
 const st=(name,reps,tempo='2-0-2',rest=75,method='STANDARD')=>({name,reps,tempo,rest,method});
 const group=(names,reps,rounds=2)=>({names,reps,rounds,rest:75,transitionSec:15});
 const timer=(type,duration,stations,extra={})=>({type,duration,stations,...extra});
 const station=(name,target)=>({name,target});
 const bike=station('Велотренажёр','Умеренно, без максимального усилия');
 const squats=station('Приседания с собственным весом','4–6 спокойных повторений');
 const pushups=station('Отжимания от опоры','4–6 спокойных повторений');
 const calf=station('Подъём на носки стоя','6–8 спокойных повторений');
 const presets=[
   {id:'straight',title:'Прямые подходы',group:'Силовые',tag:'БАЗА',reward:'Основа',mark:'2×',desc:'Два обычных упражнения, одинаковый диапазон повторений; отдых между подходами.',strength:[st('press',[10,10]),st('curl',[10,10])]},
   {id:'tempo',title:'Медленный негатив',group:'Силовые',tag:'TEMPO',reward:'Контроль темпа',mark:'312',desc:'Два подхода по 8. Сохраняй заданный темп; приложение не измеряет движение.',strength:[st('curl',[8,8],'3-1-2',90)]},
   {id:'pause',title:'Пауза в повторении',group:'Силовые',tag:'PAUSED REPS',reward:'Пауза',mark:'II',desc:'Спокойное движение, двухсекундная пауза в удобной точке. Не углубляй амплитуду через дискомфорт.',strength:[st('press',[8,8],'2-2-2',90)]},
   {id:'ladder',title:'Лесенка повторений',group:'Силовые',tag:'LADDER',reward:'Лесенка',mark:'↗',desc:'8, 10 и 12 повторений. Вес не обязан расти; подстрой его под запас усилия.',strength:[st('curl',[8,10,12])]},
   {id:'drop',title:'Дроп-сет · 3 ступени',group:'Силовые',tag:'DROP SET',reward:'Ступени',mark:'↘',desc:'Одна управляемая серия на блоке. Снизь вес на следующих ступенях, без обязательного отказа.',strength:[st('pushdown',[8,6,6],'2-0-2',60,'DS')]},
   {id:'restpause',title:'Короткие паузы',group:'Силовые',tag:'REST-PAUSE LIGHT',reward:'Пульс',mark:'R-P',desc:'Адаптированный формат: 8 + 4 + 4 повторения, 20 секунд между мини-подходами, без отказа.',strength:[st('curl',[8,4,4],'2-0-2',20)]},
   {id:'superset',title:'Антагонисты',group:'Связки',tag:'SUPERSET',reward:'Баланс',mark:'A/B',desc:'Сгибания и разгибания рук, два круга. Переход между упражнениями 15 секунд.',combo:group(['curl','pushdown'],8)},
   {id:'triset',title:'Тройная связка',group:'Связки',tag:'TRI-SET',reward:'Трио',mark:'3',desc:'Три упражнения на верх тела, два умеренных круга.',combo:group(['press','curl','pushdown'],8)},
   {id:'giant',title:'Четыре станции',group:'Связки',tag:'GIANT SET',reward:'Круг',mark:'4',desc:'Один круг из четырёх упражнений, с переходами и отдыхом; техника важнее скорости.',combo:group(['squat','incline','calf','curl'],6,1)},
   {id:'emom',title:'Каждую минуту',group:'На время',tag:'EMOM',reward:'Минута',mark:'60',desc:'Шесть минут: начало каждой минуты — одна станция. Остаток минуты отдыхай.',clock:timer('EMOM',360,[squats,pushups],{interval:60})},
   {id:'amrap',title:'Круги в своём темпе',group:'На время',tag:'AMRAP QUALITY',reward:'Ритм кругов',mark:'6m',desc:'Шесть минут на спокойные качественные круги. Нет цели выжать максимум повторений.',clock:timer('AMRAP',360,[squats,pushups])},
   {id:'interval',title:'Интервалы 30/30',group:'На время',tag:'INTERVAL',reward:'Интервал',mark:'30',desc:'Шесть умеренных интервальных циклов на велотренажёре: 30 секунд работы и 30 отдыха.',clock:timer('HIIT',360,[bike],{work:30,rest:30,rounds:6})},
   {id:'tabata',title:'20/10 · формат Табата',group:'На время',tag:'20/10',reward:'20/10',mark:'20',desc:'Восемь циклов по 20/10. Это умеренная адаптация формата, не протокол максимальной интенсивности.',clock:timer('HIIT',240,[bike],{work:20,rest:10,rounds:8})},
   {id:'fortime',title:'Два круга с лимитом',group:'На время',tag:'FOR TIME',reward:'Два круга',mark:'2R',desc:'Два качественных круга, лимит 8 минут; без гонки за временем, отдыхай по необходимости.',clock:timer('FORTIME',480,[squats,pushups,calf],{rounds:2})},
   {id:'isometric',title:'Статический контроль',group:'На время',tag:'ISOMETRIC',reward:'Статика',mark:'ISO',desc:'Три спокойных удержания планки по 20 секунд, 40 секунд отдыха. Дыши свободно, остановись при дискомфорте.',clock:timer('HIIT',180,[station('Планка','Удобная амплитуда и спокойное дыхание')],{work:20,rest:40,rounds:3})}
 ];
 const byId=id=>presets.find(p=>p.id===id)||null;
 const clockId=id=>'arcade-preset-'+id+'-clock';
 function entry(key,registry){
   const def=exercise[key],meta=registry.resolve({exerciseId:def.id,n:def.name});
   if(!meta)throw Error('Упражнение недоступно: '+def.name);
   return {id:def.id,n:meta.n||def.name,exerciseId:meta.id||def.id,sourceId:meta.id||def.id,bp:meta.bp||'',tg:meta.tg||'',eq:meta.eq||'',loadType:meta.loadType,implementCount:meta.implementCount,weightMode:def.body?'manual':'auto',programWeightMode:def.body?'prescribed':'autoweight'};
 }
 function build(preset,registry,clock){
   const p=typeof preset==='string'?byId(preset):preset;
   if(!p)throw Error('Неизвестное испытание');
   const ex=(p.strength||[]).map((s,i)=>{
     const item=entry(s.name,registry);
     return {...item,id:'arcade-preset-'+p.id+'-'+i,method:s.method,rpe:6,rir:4,tempo:s.tempo,rest:s.rest,repMin:Math.min(...s.reps),repMax:Math.max(...s.reps),note:p.desc,
       sets:s.reps.map((r,j)=>({label:s.method==='DS'?'DS'+(j+1):String(j+1),w:0,r,plannedReps:r,rMin:r,rMax:r,targetRepMin:r,targetRepMax:r,targetRpeMin:5,targetRpeMax:7,targetRirMin:3,targetRirMax:5,tempo:s.tempo,rest:s.method==='DS'&&j<s.reps.length-1?0:s.rest}))};
   });
   if(p.combo){const g=p.combo,items=g.names.map(n=>entry(n,registry));ex.push({id:'arcade-preset-'+p.id+'-group',n:items.map(e=>e.n).join(' + '),method:'SUPERSET',items,rounds:g.rounds,itemSettings:items.map(e=>({r:g.reps,w:0,weightMode:e.weightMode,transitionSec:g.transitionSec})),rpe:6,rir:4,betweenRest:g.transitionSec,rest:g.rest,note:p.desc})}
   const conditioning=p.clock?[clock.normalize({...p.clock,id:clockId(p.id),title:p.title,note:p.desc})]:[];
   return {name:'Испытание · '+p.title,ex,conditioning};
 }
 function prescription(p){
   if(p.clock){const c=p.clock,n=c.type==='HIIT'?(c.work+c.rest)*c.stations.length*c.rounds:c.duration;
     return {volume:Math.floor(n/60)+' мин'+(n%60?' '+n%60+' сек':''),lines:c.stations.map(s=>s.name+' · '+s.target)}}
   if(p.combo)return {volume:p.combo.rounds+' кр. · '+p.combo.names.length+' упр.',lines:p.combo.names.map(n=>exercise[n].name+' · '+p.combo.reps+' повт.')};
   return {volume:(p.strength||[]).reduce((a,s)=>a+s.reps.length,0)+' подхода',lines:(p.strength||[]).map(s=>exercise[s.name].name+' · '+s.reps.join(' / ')+' повт. · '+s.tempo)};
 }
 // Only recorded work matters. The app does not infer actual tempo or form.
 function completed(preset,session,domain,registry){
   const p=typeof preset==='string'?byId(preset):preset;
   if(!p||!session||!session.ended||session.pendingCompletion||session.cancelled||session.discarded)return false;
   if(p.clock){
     const b=(session.conditioning||[]).find(x=>x.config?.id===clockId(p.id)&&x.status==='completed'&&x.result);
     if(!b||b.config.type!==p.clock.type||b.result.type!==p.clock.type)return false;
     const c=p.clock,r=b.result,t=c.type==='HIIT'?(c.work+c.rest)*c.stations.length*c.rounds:c.duration;
     const elapsed=Number(r.elapsedSeconds)||0;
     if(c.type==='FORTIME')return Number(r.rounds)>=c.rounds&&elapsed>0&&elapsed<=t+2;
     if(elapsed<t-2)return false;
     if(c.type==='EMOM'||c.type==='HIIT')return Number(r.intervals)>=(c.type==='EMOM'?Math.ceil(t/c.interval):c.stations.length*c.rounds);
     return Number(r.rounds)>0||Number(r.reps)>0;
   }
   const rows=(key)=>{const d=exercise[key];return (session.ex||[]).filter(e=>String(e.exerciseId||e.sourceId||'')===d.id||String(e.n||e.name||'')===d.name).flatMap(e=>(e.set||[]).filter(s=>domain.complete(e,s,registry)).map(s=>({e,s})))};
   if(p.combo)return p.combo.names.every(key=>rows(key).filter(x=>x.e.superGroup&&domain.performedReps(x.e,x.s)>=p.combo.reps).length>=p.combo.rounds);
   return (p.strength||[]).every(x=>{const r=rows(x.name).filter(y=>domain.method(y.e,y.s)===x.method);
     if(r.length<x.reps.length||!x.reps.every((n,i)=>domain.performedReps(r[i].e,r[i].s)>=n))return false;
     if(x.method==='DS'){const loads=r.slice(0,x.reps.length).map(y=>Number(y.s.actualW??y.s.w));return loads.every(Number.isFinite)&&loads[0]>0&&loads.every((w,i)=>!i||w<=loads[i-1])&&loads.at(-1)<loads[0]}
     if(['tempo','pause'].includes(p.id))return r.slice(0,x.reps.length).every(y=>String(y.s.tempo||y.e.tempo||'')===x.tempo);
     return true;
   })
 }
 return {presets,byId,build,prescription,completed,clockId};
});
