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
   calf:{id:'og:1373',name:'Подъём на носки стоя',body:true},
   row:{id:'canon:seated_cable_row',name:'Горизонтальная тяга нижнего блока'},
   pulldown:{id:'canon:lat_pulldown',name:'Тяга верхнего блока'},
   legpress:{id:'canon:horizontal_leg_press',name:'Горизонтальный жим ногами'},
   legcurl:{id:'canon:lying_leg_curl',name:'Сгибание ног лёжа в тренажёре'},
   shoulder:{id:'canon:machine_shoulder_press',name:'Жим в тренажёре на плечи'},
   lateral:{id:'canon:lateral_raise',name:'Махи гантелями в стороны'},
   pec:{id:'canon:pec_deck',name:'Сведение рук в тренажёре'},
   rear:{id:'canon:rear_delt',name:'Разведение на заднюю дельту'},
   calfMachine:{id:'canon:calf_machine',name:'Подъём на носки в тренажёре'}
 };
 const st=(name,reps,tempo='2-0-2',rest=75,method='STANDARD')=>({name,reps,tempo,rest,method});
 const group=(names,reps,rounds=2)=>({names,reps,rounds,rest:75,transitionSec:15});
 const timer=(type,duration,stations,extra={})=>({type,duration,stations,...extra});
 const station=(name,target)=>({name,target});
 const bike=station('Велотренажёр','Умеренно, без максимального усилия');
 const squats=station('Приседания с собственным весом','4–6 спокойных повторений');
 const pushups=station('Отжимания от опоры','4–6 спокойных повторений');
 const calf=station('Подъём на носки стоя','6–8 спокойных повторений');
 const standard=(names,reps=10,count=3,tempo='2-0-2',rest=90)=>names.map(n=>st(n,Array(count).fill(reps),tempo,rest));
 const warm='Разминка 5–8 мин: лёгкое кардио, движения суставами и 1–2 лёгких подводящих подхода.';
 const cool='Заминка 3–5 мин: спокойно походи и восстанови дыхание.';
 const prescriptions=[
   {id:'straight',title:'Прямые подходы',group:'Силовые',tag:'БАЗА',reward:'Основа',mark:'2×',duration:'40–55',focus:'Всё тело',desc:'Классическая тренировка всего тела: одинаковые рабочие подходы, 90–120 секунд отдыха.',strength:[...standard(['legpress','press','row','legcurl','shoulder'],10,3,'2-0-2',120),...standard(['calfMachine'],12,2)]},
   {id:'tempo',title:'Медленный негатив',group:'Силовые',tag:'TEMPO',reward:'Контроль темпа',mark:'312',duration:'40–55',focus:'Всё тело',desc:'Контролируемое опускание 3 секунды, пауза 1, подъём 2. Снизь рабочий вес относительно обычного.',strength:standard(['legpress','press','pulldown','legcurl','row','curl'],8,2,'3-1-2',120)},
   {id:'pause',title:'Пауза в повторении',group:'Силовые',tag:'PAUSED REPS',reward:'Пауза',mark:'II',duration:'40–55',focus:'Всё тело',desc:'Двухсекундная пауза в удобной точке амплитуды, без пружины и дискомфорта.',strength:standard(['legpress','press','row','legcurl','shoulder','calfMachine'],8,2,'2-2-2',120)},
   {id:'ladder',title:'Лесенка повторений',group:'Силовые',tag:'LADDER',reward:'Лесенка',mark:'↗',duration:'40–55',focus:'Всё тело',desc:'Каждое упражнение 8, 10, 12 повторений. При необходимости уменьши вес, сохраняй запас.',strength:['legpress','press','row','legcurl','shoulder'].map(n=>st(n,[8,10,12],'2-0-2',120))},
   {id:'drop',title:'Дроп-сеты',group:'Силовые',tag:'DROP SET',reward:'Ступени',mark:'↘',duration:'35–50',focus:'Верх тела',desc:'Сначала базовые движения, затем два дроп-сета на блоке. На каждой ступени уменьши вес, не работай до отказа.',strength:[...standard(['press','pulldown','row','shoulder'],10,3,'2-0-2',120),st('curl',[8,6,6],'2-0-2',120,'DS'),st('pushdown',[8,6,6],'2-0-2',120,'DS')]},
   {id:'restpause',title:'Rest-pause · умеренный',group:'Силовые',tag:'REST-PAUSE LIGHT',reward:'Пульс',mark:'R-P',duration:'35–50',focus:'Верх тела',desc:'После базы две серии 8 + 4 + 4 с паузой 20 секунд внутри серии. Между упражнениями 2 минуты; без отказа.',strength:[...standard(['press','pulldown','row','shoulder'],10,3,'2-0-2',120),st('curl',[8,4,4],'2-0-2',20,'REST-PAUSE'),st('pushdown',[8,4,4],'2-0-2',20,'REST-PAUSE')]},
   {id:'superset',title:'Антагонисты',group:'Связки',tag:'SUPERSET',reward:'Баланс',mark:'A/B',duration:'35–50',focus:'Всё тело',desc:'Три пары движений на противоположные группы мышц. Три круга каждой пары, 15 секунд переход, 120 секунд после пары.',combos:[group(['press','row'],8,3),group(['leg','legcurl'],10,3),group(['curl','pushdown'],10,3)].map(g=>({...g,rest:120}))},
   {id:'triset',title:'Тройные связки',group:'Связки',tag:'TRI-SET',reward:'Трио',mark:'3',duration:'35–45',focus:'Всё тело',desc:'Два разных трисета, по три круга. Между станциями 15 секунд, между кругами 120 секунд.',combos:[group(['legpress','press','row'],8,3),group(['legcurl','lateral','curl'],10,3)].map(g=>({...g,rest:120}))},
   {id:'giant',title:'Большой круг',group:'Связки',tag:'GIANT SET',reward:'Круг',mark:'4',duration:'30–45',focus:'Всё тело',desc:'Четыре станции по три круга, затем два дополнительных упражнения. Переходы 15 секунд, после круга 2 минуты.',combos:[{...group(['legpress','press','row','legcurl'],8,3),rest:120}],strength:standard(['shoulder','calfMachine'],10,2),comboFirst:true},
   {id:'emom',title:'Каждую минуту',group:'На время',tag:'EMOM',reward:'Минута',mark:'60',duration:'30–45',focus:'Сила + выносливость',desc:'Силовой блок, затем 12 минут EMOM: чередуй 3 станции. Остаток каждой минуты отдыхай.',strength:standard(['legpress','press','row','legcurl'],8,2),clock:timer('EMOM',720,[squats,pushups,calf],{interval:60})},
   {id:'amrap',title:'Круги в своём темпе',group:'На время',tag:'AMRAP QUALITY',reward:'Ритм кругов',mark:'6m',duration:'30–45',focus:'Сила + выносливость',desc:'Четыре силовых упражнения, затем 12 минут качественных кругов. Не гонись за отказом или скоростью.',strength:standard(['legcurl','press','row','shoulder'],10,2),clock:timer('AMRAP',720,[squats,pushups,calf])},
   {id:'interval',title:'Интервалы 30/30',group:'На время',tag:'INTERVAL',reward:'Интервал',mark:'30',duration:'35–45',focus:'Сила + кардио',desc:'Силовая часть и 12 умеренных интервалов на велотренажёре: 30 секунд работы, 30 легко.',strength:standard(['legpress','press','row','legcurl'],10,2),clock:timer('HIIT',720,[bike],{work:30,rest:30,rounds:12})},
   {id:'tabata',title:'20/10 · формат Табата',group:'На время',tag:'20/10',reward:'20/10',mark:'20',duration:'30–45',focus:'Сила + кардио',desc:'Пять силовых упражнений и один 4-минутный умеренный блок 20/10 на велосипеде. Это адаптация, не оригинальный максимальный протокол Табаты.',strength:standard(['legpress','press','row','legcurl','shoulder'],10,2),clock:timer('HIIT',240,[bike],{work:20,rest:10,rounds:8})},
   {id:'fortime',title:'Круги с лимитом',group:'На время',tag:'FOR TIME',reward:'Три круга',mark:'3R',duration:'30–45',focus:'Сила + выносливость',desc:'Силовая часть, затем три качественных круга с лимитом 12 минут. Не ускоряйся за счёт техники.',strength:standard(['legpress','press','row','legcurl'],8,2),clock:timer('FORTIME',720,[squats,pushups,calf],{rounds:3})},
   {id:'isometric',title:'Статический контроль',group:'На время',tag:'ISOMETRIC',reward:'Статика',mark:'ISO',duration:'30–45',focus:'Сила + корпус',desc:'Динамическая часть с паузами, затем 3 круга из планки и удержания у стены по 20 секунд, 40 секунд отдыха. Дыши свободно.',strength:standard(['legpress','press','row','legcurl','calfMachine'],8,2,'2-2-2',90),clock:timer('HIIT',360,[station('Планка','Удобная амплитуда и спокойное дыхание'),station('Стульчик у стены','Неглубокое положение, без боли')],{work:20,rest:40,rounds:3})}
 ];
 const presets=prescriptions.map(p=>({...p,desc:p.desc,warm,cool}));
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
     return {...item,id:'arcade-preset-'+p.id+'-'+i,method:s.method,rpe:6,rir:4,tempo:s.tempo,rest:s.rest,repMin:Math.min(...s.reps),repMax:Math.max(...s.reps),note:(i===0&&!p.comboFirst?warm+' ':'')+p.desc,
       sets:s.reps.map((r,j)=>({label:s.method==='DS'?'DS'+(j+1):String(j+1),w:0,r,plannedReps:r,rMin:r,rMax:r,targetRepMin:r,targetRepMax:r,targetRpeMin:5,targetRpeMax:7,targetRirMin:3,targetRirMax:5,tempo:s.tempo,rest:s.method==='DS'&&j<s.reps.length-1?0:p.id==='restpause'&&s.rest===20&&j===s.reps.length-1?120:s.rest}))};
   });
   const groups=(p.combos||[]).map((g,i)=>{const items=g.names.map(n=>entry(n,registry));return {id:'arcade-preset-'+p.id+'-group-'+i,n:items.map(e=>e.n).join(' + '),method:'SUPERSET',items,rounds:g.rounds,itemSettings:items.map(e=>({r:g.reps,w:0,weightMode:e.weightMode,transitionSec:g.transitionSec})),rpe:6,rir:4,betweenRest:g.transitionSec,rest:g.rest,note:(!i&&(p.comboFirst||!ex.length)?warm+' ':'')+p.desc}});
   if(p.comboFirst)ex.unshift(...groups);else ex.push(...groups);
   const conditioning=p.clock?[clock.normalize({...p.clock,id:clockId(p.id),title:p.title,note:p.desc})]:[];
   return {name:'Испытание · '+p.title,ex,conditioning};
 }
 function prescription(p){
   const strength=(p.strength||[]).map(s=>exercise[s.name].name+' · '+s.reps.join(' / ')+' повт. · '+s.tempo+' · '+s.rest+' с');
   const groups=(p.combos||[]).flatMap((g,i)=>['Связка '+(i+1)+' · '+g.rounds+' круга · '+g.rest+' с отдых',...g.names.map(n=>exercise[n].name+' · '+g.reps+' повт.')]);
   const lines=[p.warm,...(p.comboFirst?[...groups,...strength]:[...strength,...groups])];
   if(p.clock){const c=p.clock,n=c.type==='HIIT'?(c.work+c.rest)*c.stations.length*c.rounds:c.duration;
     lines.push('Блок '+c.type+' · '+Math.floor(n/60)+' мин',...c.stations.map(s=>s.name+' · '+s.target));}
   lines.push(p.cool);
   return {volume:p.duration+' мин',lines};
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
     if(c.type==='FORTIME'){if(!(Number(r.rounds)>=c.rounds&&elapsed>0&&elapsed<=t+2))return false;}
     else {if(elapsed<t-2)return false;
       if(c.type==='EMOM'||c.type==='HIIT'){if(Number(r.intervals)<(c.type==='EMOM'?Math.ceil(t/c.interval):c.stations.length*c.rounds))return false;}
       else if(!(Number(r.rounds)>0||Number(r.reps)>0))return false;}
   }
   const rows=(key)=>{const d=exercise[key];return (session.ex||[]).filter(e=>String(e.exerciseId||e.sourceId||'')===d.id||String(e.n||e.name||'')===d.name).flatMap(e=>(e.set||[]).filter(s=>domain.complete(e,s,registry)).map(s=>({e,s})))};
   if(!(p.combos||[]).every(g=>g.names.every(key=>rows(key).filter(x=>x.e.superGroup&&domain.performedReps(x.e,x.s)>=g.reps).length>=g.rounds)))return false;
   return (p.strength||[]).every(x=>{const r=rows(x.name).filter(y=>!y.e.superGroup&&domain.method(y.e,y.s)===(x.method==='REST-PAUSE'?'STANDARD':x.method));
     if(r.length<x.reps.length||!x.reps.every((n,i)=>domain.performedReps(r[i].e,r[i].s)>=n))return false;
     if(x.method==='DS'){const loads=r.slice(0,x.reps.length).map(y=>Number(y.s.actualW??y.s.w));return loads.every(Number.isFinite)&&loads[0]>0&&loads.every((w,i)=>!i||w<loads[i-1])&&loads.at(-1)<loads[0]}
     if(x.tempo!=='2-0-2')return r.slice(0,x.reps.length).every(y=>String(y.s.tempo||y.e.tempo||'')===x.tempo);
     return true;
   })
 }
 return {presets,byId,build,prescription,completed,clockId};
});
