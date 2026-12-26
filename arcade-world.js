'use strict';
// Local cosmetic world; never imports or changes training history.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLArcadeWorld=api})(typeof window==='undefined'?null:window,()=>{
 const rooms=[
  ['garage','Гараж',0,'Стартовая база','garage'],
  ['iron','Iron Gym',3,'Свободные веса','iron'],
  ['street','Street Workout',6,'Уличная площадка','street'],
  ['box','Boxing Club',9,'Боксёрский клуб','box'],
  ['underground','Underground',12,'Подземная качалка','underground'],
  ['recovery','Recovery Spa',16,'Зона отдыха','recovery'],
  ['lab','Performance Lab',24,'Лаборатория движения','lab'],
  ['roof','Rooftop',32,'Зал на крыше','roof'],
  ['beach','Muscle Beach',40,'Тренировки у моря','beach'],
  ['mountain','Mountain Camp',48,'Горная база','mountain'],
  ['olympus','Olympus',60,'Клуб чемпионов','olympus'],
  ['arena','UNVRSL Arena',80,'Арена команды','arena']
 ].map(([id,name,at,description,theme],i)=>({id,name,at,description,theme,index:i}));
 const decorGroups=[
 ['wall','Стена',[
 ['poster','Плакат',0,'<rect x="-15" y="-19" width="30" height="38" rx="2"/><path d="M-9 8l7-12 5 7 6-10M-9 13H9"/>'],
 ['clock','Часы',1,'<circle r="17"/><path d="M0-12V0L9 5M0 13v1m-13-14h1m24 0h1"/>'],
 ['flag','Флаг',6,'<path d="M-15 18V-19H15L9-6l6 12h-30M-9-12h14"/>'],
 ['neon','Неон',12,'<path d="M3-20L-13 3H-1L-6 20 14-7H2Z" fill="#ddd"/>'],
 ['shelf','Полка медалей',24,'<path d="M-18 17H18M-13 17V4M0 17V-4M13 17V-10"/><circle cx="-13" cy="0" r="6"/><circle cx="0" cy="-8" r="6"/><circle cx="13" cy="-14" r="6"/>'],
 ['crest','Герб',40,'<path d="M-16-16H16V2Q16 14 0 20Q-16 14-16 2Z"/><path d="M0-10l4 9 10 1-8 7 2 9-8-5-8 5 2-9-8-7 10-1Z" fill="#ccc"/>']
 ]],
 ['corner','Угол',[
 ['plant','Растение',0,'<path d="M-11 0H11L7 20H-7Z"/><path d="M0 0V-22M0-7Q-20-20-14-5Q-10 1 0-7M0-13Q20-25 16-9Q8-4 0-13" fill="#999"/>'],
 ['lamp','Торшер',3,'<path d="M0-10V18M-12 19H12M-12-10L-7-23H7L12-10Z" fill="#ddd"/>'],
 ['locker','Шкаф',9,'<rect x="-15" y="-22" width="30" height="43" rx="2" fill="#bbb"/><path d="M0-22V21M-10-14h6m8 0h6M-5 5h1m8 0h1"/>'],
 ['speaker','Колонка',16,'<rect x="-13" y="-22" width="26" height="42" rx="3" fill="#777"/><circle cy="-10" r="5"/><circle cy="7" r="9"/><circle cy="7" r="3" fill="#ccc"/>'],
 ['vending','Автомат',32,'<rect x="-16" y="-24" width="32" height="46" rx="3" fill="#aaa"/><rect x="-11" y="-19" width="22" height="24"/><path d="M-7-15h14M-7-8h14M-7-1h14M-8 13h16"/>'],
 ['statue','Статуэтка',60,'<path d="M-15 20h30v-6h-30zM-9 14V5H9v9M-10-18H10v11Q10 1 0 1T-10-7ZM-10-14h-7v6q0 7 7 7M10-14h7v6q0 7-7 7M0 1v6" fill="#ccc"/>']
 ]],
 ['rest','Отдых',[
 ['cushion','Подушка',0,'<path d="M-18 8Q-21-9-12-13H12Q21-9 18 8Q0 15-18 8Z" fill="#bbb"/><path d="M-11-8Q0-3 11-8"/>'],
 ['books','Книги',3,'<rect x="-16" y="3" width="32" height="9" rx="2"/><rect x="-12" y="-6" width="28" height="9" rx="2" fill="#bbb"/><rect x="-16" y="-15" width="26" height="9" rx="2"/><path d="M-10 7h15m-12-9h16"/>'],
 ['radio','Радио',6,'<rect x="-18" y="-10" width="36" height="23" rx="4" fill="#bbb"/><path d="M-10-10L8-24M-12-3h14m-14 5h14"/><circle cx="10" cy="2" r="4"/>'],
 ['game','Приставка',12,'<path d="M-13-9H13Q22 0 18 10Q13 14 6 6H-6Q-13 14-18 10Q-22 0-13-9Z" fill="#ddd"/><path d="M-12-4v9m-4-4h8M8-2h1m5 5h1"/>'],
 ['camera','Фотоаппарат',24,'<rect x="-18" y="-12" width="36" height="25" rx="4" fill="#999"/><rect x="-10" y="-18" width="12" height="6"/><circle r="9"/><circle r="5" fill="#ccc"/>'],
 ['guitar','Гитара',40,'<path d="M-7 1Q-20-5-18 8Q-16 23-5 19Q7 19 6 7L15-20 10-23 0 1Z" fill="#bbb"/><circle cx="-5" cy="9" r="5"/><path d="M-5 10L13-21"/>']
 ]],
 ['floor','Площадка',[
 ['roller','Ролик',0,'<rect x="-17" y="-7" width="34" height="14" rx="7" fill="#aaa"/><ellipse cx="12" rx="5" ry="7"/><path d="M-11-6v12m7-12v12m7-12v12"/>'],
 ['rope','Скакалка',3,'<path d="M-17 8Q-25-16 0-16T17 8M-17 8l-1 8m35-8 1 8" fill="none" stroke-width="4"/>'],
 ['ball','Медбол',6,'<circle r="14" fill="#aaa"/><path d="M-13-4Q0 5 13-4M-5-13Q3 0-5 13"/>'],
 ['board','Скейт',16,'<rect x="-19" y="-5" width="38" height="10" rx="5" fill="#bbb"/><circle cx="-12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/>'],
 ['step','Степ',24,'<path d="M-18 7L-12-6H18L12 7Z" fill="#bbb"/><path d="M-17 7v5h29V7M-10-2H12"/>'],
 ['bag','Боксёрская груша',32,'<path d="M0-22v7M-9-15H9Q13-15 13-9V15Q13 20 0 20T-13 15V-9Q-13-15-9-15Z" fill="#888"/><path d="M-8 10H8"/>']
 ]]
 ];
 const decor=decorGroups.flatMap(([slot,label,items])=>items.map(([id,name,at,art])=>({id,name,at,art,slot,label})));
 // Dedicated decor niches, shared by every room. They reserve their own
 // space even before later gym upgrades unlock. Floor objects are anchored
 // by their bottom edge, wall decor is mounted clear of the mirror/window.
 const zones=Object.freeze({
  wall:{x:28,bottom:106,width:24,height:28,target:[42,137]},
  corner:{x:134,bottom:113,width:26,height:29,target:[146,125]},
  rest:{x:102,bottom:154,width:18,height:13,target:[131,159]},
  floor:{x:207,bottom:154,width:24,height:20,target:[185,155]}
 });
 // Conservative drawing bounds (including the stroke), in icon coordinates.
 const artBounds={
  poster:[-17,-21,17,21],clock:[-19,-19,19,19],flag:[-17,-21,17,20],neon:[-15,-22,16,22],shelf:[-20,-22,21,19],crest:[-18,-18,18,22],
  plant:[-19,-26,20,22],lamp:[-14,-25,14,21],locker:[-17,-24,17,23],speaker:[-15,-24,15,22],vending:[-18,-26,18,24],statue:[-19,-20,19,22],
  cushion:[-21,-15,21,14],books:[-18,-17,18,14],radio:[-20,-26,20,15],game:[-23,-11,23,16],camera:[-20,-20,20,15],guitar:[-21,-25,17,24],
  roller:[-19,-9,19,9],rope:[-27,-18,27,18],ball:[-16,-16,16,16],board:[-21,-7,21,14],step:[-20,-8,20,14],bag:[-15,-24,15,22]
 };
 function decorationPlacement(d){
  const z=zones[d?.slot],b=artBounds[d?.id];if(!z||!b)return null;
  const [left,top,right,bottom]=b,w=right-left,h=bottom-top,k=Math.min(.67,z.width/w,z.height/h);
  const x=z.x-(left+right)*k/2,y=z.bottom-bottom*k;
  return {x,y,k,hit:[x+left*k,y+top*k,w*k,h*k],target:z.target};
 }
 const clamp=n=>Math.max(0,Math.min(100,n));
 const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
 const unlock=(entry,credits)=>!!entry&&num(credits,0)>=entry.at;
 function room(id,credits){return rooms.find(r=>r.id===id&&unlock(r,credits))||rooms[0]}
 function placed(raw={},id,credits){const current=room(id,credits);return Object.fromEntries(decorGroups.map(([slot])=>{const pick=decor.find(d=>d.slot===slot&&d.id===raw?.[current.id]?.[slot]&&unlock(d,credits));return [slot,pick?.id||'none']}))}
 function place(raw,id,slot,item,credits){const r=rooms.find(x=>x.id===id&&unlock(x,credits));if(!r||!decorGroups.some(x=>x[0]===slot))return raw||{};if(item!=='none'&&!decor.some(d=>d.id===item&&d.slot===slot&&unlock(d,credits)))return raw||{};return {...raw,[id]:{...placed(raw,id,credits),[slot]:item}}}
 function pet(raw={},now=Date.now()){const last=Math.min(now,Math.max(0,num(raw?.at,now))),hours=Math.max(0,now-last)/3600000;return {bond:Math.round(clamp(num(raw?.bond,10))),mood:Math.round(clamp(num(raw?.mood,80)+Math.min(hours,8)*2)),energy:Math.round(clamp(num(raw?.energy,82)+Math.min(hours,12)*4)),at:now,actionAt:Math.min(now,Math.max(0,num(raw?.actionAt,0)))}}
 const careActions={water:['Вода',8,3,12],nap:['Отдых',12,4,20],dance:['Играть',14,5,-4],wave:['Дать пять',8,3,0]};
 function care(raw,action,now=Date.now()){const p=pet(raw,now),a=careActions[action];if(!a||now-p.actionAt<20000)return p;return {...p,mood:clamp(p.mood+a[1]),bond:clamp(p.bond+a[2]),energy:clamp(p.energy+a[3]),actionAt:now}}
 const art={
 garage:'<path d="M168 43l55 15v23l-55-15z" fill="#aaa"/><path d="M173 51l44 12m-44-5 44 12m-44-5 44 12"/>',
 iron:'<path d="M166 40l66 18v27l-66-18z" fill="#aaa"/><path d="M174 50l48 13M174 58l48 13M174 66l48 13" stroke-width="3"/>',
 street:'<path d="M170 40l105 28v49l-105-28z" fill="#d9d9d9"/><path d="M174 82l20-31 13 27 16-13 21 29 13-12 15 26" fill="#aaa"/>',
 box:'<path d="M170 45l88 24v45l-88-24z" fill="#888"/><path d="M176 55l75 20M176 65l75 20M176 75l75 20" stroke="#fff"/><path d="M183 48v41m62-23v40" stroke-width="3"/>',
 underground:'<path d="M166 40l104 28v45l-104-28z" fill="#747474"/><path d="M166 52l104 28M166 65l104 28M166 78l104 28M192 47v12m26 7v13m26 7v13" stroke="#aaa"/>',
 recovery:'<path d="M168 44l93 25v41l-93-25z" fill="#eee"/><path d="M185 84V63m0 9q-18-15-12-20m12 13q18-10 13-18M230 97V76m0 10q-18-15-12-20m12 13q18-10 13-18" fill="none" stroke="#777" stroke-width="2"/>',
 lab:'<path d="M168 40l90 25v41l-90-25z" fill="#ddd"/><path d="M178 69l10-17 10 24 11-8 10 13 14-15 17 20" fill="none" stroke="#555" stroke-width="2"/>',
 roof:'<path d="M168 42l112 30v41l-112-30z" fill="#e9e9e9"/><path d="M174 84V59l12 3v15l12 3V50l18 5v33l12 3V68l19 5v23l15 4V83l11 3v25" fill="#999"/>',
 beach:'<path d="M168 41l112 30v42l-112-30z" fill="#eee"/><circle cx="248" cy="75" r="11" fill="#bbb"/><path d="M170 70q12-8 24 7t24 7 24 7 34 8M170 78q10-8 24 7t24 7 24 7 34 8" fill="none" stroke="#999" stroke-width="2"/>',
 mountain:'<path d="M168 39l112 30v44l-112-30z" fill="#eee"/><path d="M169 82l27-34 25 37 17-28 41 54Z" fill="#aaa"/><path d="M188 58l8-10 9 14-9-3Zm42 11 8-12 10 13-10-3Z" fill="#fff"/>',
 olympus:'<path d="M169 43l103 28v40l-103-28z" fill="#ddd"/><path d="M180 48v35m25-28v35m25-28v35m25-28v35" stroke="#999" stroke-width="7"/><path d="M170 42l101 28M170 82l101 28" stroke-width="3"/>',
 arena:'<path d="M168 45l106 28v35l-106-28z" fill="#444"/><path d="M176 57l90 24M176 67l90 24" stroke="#888" stroke-width="3"/><path d="M206 64l15-3 15 11-15 7Z" fill="#eee"/>'
 };
 const frame=(id)=>'<g stroke="#666" stroke-width="1" stroke-linejoin="round">'+(art[id]||art.garage)+'</g>';
 const icon=d=>'<svg viewBox="-25 -29 50 58" aria-hidden="true" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</svg>';
 function furniture(layout){return Object.entries(layout||{}).map(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?'<g data-world-decor="'+id+'" data-world-slot="'+slot+'" transform="translate('+p.x+' '+p.y+') scale('+p.k+')" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</g>':''}).join('')}
 const decorActions={poster:'lookAround',clock:'lookAround',flag:'salute',neon:'dance',shelf:'polish',crest:'celebrate',plant:'lookAround',lamp:'lookAround',locker:'idle',speaker:'dance',vending:'water',statue:'celebrate',cushion:'nap',books:'floorSit',radio:'dance',game:'floorSit',camera:'wave',guitar:'dance',roller:'stretch',rope:'jumpingJack',ball:'gobletSquat',board:'balance',step:'stepUp',bag:'boxing'};
 function stations(layout){return Object.entries(layout||{}).flatMap(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?[{id:'decor-'+id,name:d.name,x:p.target[0],y:p.target[1],hit:p.hit,actions:[decorActions[id]]}]:[]})}
 // Floor is a convex diamond; keep the feet inside with a margin.
 function floorPoint(x,y){x=Math.max(42,Math.min(270,num(x,156)));const side=Math.abs(x-156)*40/144;const lo=100+side,hi=170-side;return [x,Math.max(lo,Math.min(hi,num(y,145)))]}
 return {rooms,decor,decorGroups,room,unlock,placed,place,pet,care,careActions,frame,icon,furniture,stations,decorationPlacement,zones,floorPoint};
});
