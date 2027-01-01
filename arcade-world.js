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
 ['poster','Плакат',1,'<rect x="-15" y="-19" width="30" height="38" rx="2"/><path d="M-9 8l7-12 5 7 6-10M-9 13H9"/>'],
 ['clock','Часы',1,'<circle r="17"/><path d="M0-12V0L9 5M0 13v1m-13-14h1m24 0h1"/>'],
 ['flag','Флаг',6,'<path d="M-15 18V-19H15L9-6l6 12h-30M-9-12h14"/>'],
 ['neon','Неон',12,'<path d="M3-20L-13 3H-1L-6 20 14-7H2Z" fill="#ddd"/>'],
 ['shelf','Полка медалей',24,'<path d="M-18 17H18M-13 17V4M0 17V-4M13 17V-10"/><circle cx="-13" cy="0" r="6"/><circle cx="0" cy="-8" r="6"/><circle cx="13" cy="-14" r="6"/>'],
 ['crest','Герб',40,'<path d="M-16-16H16V2Q16 14 0 20Q-16 14-16 2Z"/><path d="M0-10l4 9 10 1-8 7 2 9-8-5-8 5 2-9-8-7 10-1Z" fill="#ccc"/>']
 ]],
 ['corner','Угол',[
 ['plant','Растение',1,'<path d="M-11 0H11L7 18Q0 22-7 18Z" fill="#b9bbbc"/><ellipse rx="11" ry="3" fill="#555"/><path d="M0 2V-22M0-7Q-20-20-14-5Q-10 1 0-7M0-13Q20-25 16-9Q8-4 0-13M0-19Q-8-30-10-20Q-5-13 0-19" fill="#888"/><path d="M-8 5L-5 16" stroke="#eee" stroke-width="1.5"/>'],
 ['lamp','Торшер',3,'<path d="M0-10V18M-12 19H12M-12-10L-7-23H7L12-10Z" fill="#ddd"/>'],
 ['locker','Шкаф',9,'<rect x="-15" y="-22" width="30" height="43" rx="2" fill="#bbb"/><path d="M0-22V21M-10-14h6m8 0h6M-5 5h1m8 0h1"/>'],
 ['speaker','Колонка',16,'<rect x="-13" y="-22" width="26" height="42" rx="3" fill="#777"/><circle cy="-10" r="5"/><circle cy="7" r="9"/><circle cy="7" r="3" fill="#ccc"/>'],
 ['vending','Автомат',32,'<rect x="-16" y="-24" width="32" height="46" rx="3" fill="#aaa"/><rect x="-11" y="-19" width="22" height="24"/><path d="M-7-15h14M-7-8h14M-7-1h14M-8 13h16"/>'],
 ['statue','Статуэтка',60,'<path d="M-15 20h30v-6h-30zM-9 14V5H9v9M-10-18H10v11Q10 1 0 1T-10-7ZM-10-14h-7v6q0 7 7 7M10-14h7v6q0 7-7 7M0 1v6" fill="#ccc"/>']
 ]],
 ['rest','Отдых',[
 ['cushion','Подушка',1,'<path d="M-18 8Q-21-9-12-13H12Q21-9 18 8Q0 15-18 8Z" fill="#bbb"/><path d="M-11-8Q0-3 11-8"/>'],
 ['books','Книги',3,'<rect x="-16" y="3" width="32" height="9" rx="2"/><rect x="-12" y="-6" width="28" height="9" rx="2" fill="#bbb"/><rect x="-16" y="-15" width="26" height="9" rx="2"/><path d="M-10 7h15m-12-9h16"/>'],
 ['radio','Радио',6,'<rect x="-18" y="-10" width="36" height="23" rx="4" fill="#bbb"/><path d="M-10-10L8-24M-12-3h14m-14 5h14"/><circle cx="10" cy="2" r="4"/>'],
 ['game','Приставка',12,'<path d="M-13-9H13Q22 0 18 10Q13 14 6 6H-6Q-13 14-18 10Q-22 0-13-9Z" fill="#ddd"/><path d="M-12-4v9m-4-4h8M8-2h1m5 5h1"/>'],
 ['camera','Фотоаппарат',24,'<rect x="-18" y="-12" width="36" height="25" rx="4" fill="#999"/><rect x="-10" y="-18" width="12" height="6"/><circle r="9"/><circle r="5" fill="#ccc"/>'],
 ['guitar','Гитара',40,'<path d="M-7 1Q-20-5-18 8Q-16 23-5 19Q7 19 6 7L15-20 10-23 0 1Z" fill="#bbb"/><circle cx="-5" cy="9" r="5"/><path d="M-5 10L13-21"/>']
 ]],
 ['floor','Площадка',[
 ['roller','Ролик',1,'<rect x="-17" y="-7" width="34" height="14" rx="7" fill="#aaa"/><ellipse cx="12" rx="5" ry="7"/><path d="M-11-6v12m7-12v12m7-12v12"/>'],
 ['rope','Скакалка',3,'<ellipse cy="5" rx="14" ry="7" fill="none" stroke-width="3"/><ellipse cy="5" rx="9" ry="4" fill="none" stroke-width="2"/><path d="M-12 9l-6 4m30-4 6 4" fill="none" stroke-width="4" stroke-linecap="round"/>'],
 ['ball','Медбол',6,'<circle r="14" fill="#aaa"/><path d="M-13-4Q0 5 13-4M-5-13Q3 0-5 13"/>'],
 ['board','Скейт',16,'<rect x="-19" y="-5" width="38" height="10" rx="5" fill="#bbb"/><circle cx="-12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/>'],
 ['step','Степ',24,'<path d="M-18 7L-12-6H18L12 7Z" fill="#bbb"/><path d="M-17 7v5h29V7M-10-2H12"/>'],
 ['bag','Боксёрская груша',32,'<path d="M0-22v7M-9-15H9Q13-15 13-9V15Q13 20 0 20T-13 15V-9Q-13-15-9-15Z" fill="#888"/><path d="M-8 10H8"/>']
 ]]
 ];
 // New objects use the same four reserved niches, saved independently in each room.
 const additions={
 wall:[
 ['photo','Фото команды',2,'<rect x="-18" y="-14" width="36" height="28" rx="2"/><circle cx="-8" cy="-4" r="4"/><circle cx="7" cy="-4" r="4"/><path d="M-15 9q6-15 13 0m3 0q6-15 13 0"/>','lookAround'],
 ['chalk','Доска рекордов',8,'<rect x="-18" y="-20" width="36" height="40" rx="2" fill="#777"/><path d="M-12-10h24m-24 8h16m-16 8h20m-20 8h13" stroke="#fff"/>','lookAround'],
 ['banner','Вымпел',14,'<path d="M-15-20H15V8L0 21-15 8Z" fill="#aaa"/><path d="M-8-9H8M0-9V6" stroke="#fff"/>','salute'],
 ['medal','Медаль чемпиона',20,'<path d="M-12-21L-4 0H4L12-21H5L0-7-5-21Z"/><circle cy="10" r="11" fill="#bbb"/><path d="M0 3l2 5 5 1-4 4 1 5-4-3-4 3 1-5-4-4 5-1Z"/>','celebrate'],
 ['thermo','Термометр',27,'<rect x="-8" y="-21" width="16" height="42" rx="7"/><path d="M0-14V8m4-15h3m-3 7h3"/><circle cy="10" r="5" fill="#999"/>','lookAround'],
 ['artwork','Графика',35,'<rect x="-19" y="-19" width="38" height="38"/><path d="M-15 12L-7-7 0 7 11-14 15 14Z" fill="#888"/>','lookAround'],
 ['record','Золотой диск',65,'<rect x="-19" y="-19" width="38" height="38"/><circle r="14" fill="#aaa"/><circle r="8" fill="none"/><circle r="3" fill="#eee"/>','polish']
 ],
 corner:[
 ['fan','Вентилятор',2,'<circle cy="-10" r="14"/><circle cy="-10" r="3" fill="#777"/><path d="M0-13Q-18-24-9-5L0-7Q13 8 11-12L3-10Q8-29 0-13Z" fill="#aaa"/><path d="M0 4V20M-10 20H10"/>','breathe'],
 ['basket','Корзина',5,'<path d="M-16-5H16L12 21H-12Z" fill="#aaa"/><path d="M-10-5q0-26 20 0M-12 3h24M-10 10h20M-7 17h14"/>','lookAround'],
 ['cabinet','Тумба',11,'<rect x="-17" y="-13" width="34" height="34" rx="2" fill="#bbb"/><path d="M-17 1h34M-6-6h12M-6 10h12"/>','polish'],
 ['humidifier','Увлажнитель',18,'<ellipse cy="15" rx="15" ry="7"/><path d="M-15 15V-2Q-15-16 0-16T15-2V15" fill="#bbb"/><path d="M-3-20q-6-5 0-10m7 10q6-5 0-10"/>','breathe'],
 ['tree','Фикус',26,'<path d="M-14 2H14L9 22H-9Z"/><path d="M0 2v-28M0-10Q-25-24-17-2Q-5 4 0-10M0-14Q22-32 19-9Q8-6 0-14" fill="#888"/>','lookAround'],
 ['fridge','Мини-холодильник',42,'<rect x="-17" y="-23" width="34" height="46" rx="3" fill="#bbb"/><path d="M-17-5h34M-10-18v8M-10 1v15"/>','water'],
 ['jukebox','Музыкальный автомат',72,'<path d="M-17 22V-5Q-17-25 0-25T17-5V22Z" fill="#777"/><path d="M-11 0V-5Q-11-18 0-18T11-5V0Z" fill="#ddd"/><circle cy="12" r="7"/>','dance']
 ],
 rest:[
 ['towel','Полотенце',1,'<path d="M-17 2l6-5h27l2 4-5 9h-30Z" fill="#ccc"/><path d="M-17 5H14l3-5M-12 1h23" fill="none"/>','stretch'],
 ['mug','Кружка',4,'<path d="M-12-14H9V12Q0 20-12 12Z"/><path d="M9-10Q28-14 21 3L9 6" fill="none"/><path d="M-5-17q-7-6 0-11"/>','water'],
 ['headphones','Наушники',8,'<path d="M-16 8V-2Q-16-24 0-24T16-2V8" fill="none" stroke-width="4"/><rect x="-20" y="-5" width="9" height="20" rx="3"/><rect x="11" y="-5" width="9" height="20" rx="3"/>','dance'],
 ['notebook','Дневник',13,'<rect x="-16" y="-20" width="32" height="40" rx="2"/><path d="M-9-20v40M-5-9h15m-15 8h15m-15 8h12"/>','floorSit'],
 ['chess','Шахматы',22,'<path d="M-20-10H20V12H-20Z"/><path d="M-10-10v22M0-10v22M10-10v22M-20 1h40"/><path d="M-15-5h10v9h-10m20-1h10v9h-10" fill="#777"/>','floorSit'],
 ['tea','Чайник',36,'<path d="M-12-10H12L16 10Q0 20-16 10Z"/><path d="M12-6l12-6-7 14M-12-6q-18-12-13 9l9 5M-6-12h12m-3-4h-6"/>','water']
 ],
 floor:[
 ['cones','Конусы',2,'<path d="M-21 13h20v-4h-20zM-18 9l7-21L-4 9ZM1 13h20v-4H1ZM4 9l7-21L18 9Z" fill="#bbb"/>','march'],
 ['bands','Резинки',5,'<ellipse rx="19" ry="10" fill="none" stroke-width="5"/><ellipse rx="12" ry="4" fill="none" stroke="#888" stroke-width="3"/>','stretch'],
 ['abwheel','Колесо для пресса',10,'<path d="M-22 0H22" stroke-width="6"/><ellipse rx="10" ry="16" fill="#999"/><ellipse rx="5" ry="12" fill="#ddd"/>','plank'],
 ['minihurdle','Барьер',18,'<path d="M-18 14V-12H18V14M-23 14h10m26 0h10" fill="none" stroke-width="4"/>','jumpingJack'],
 ['sandal','Баланс-подушка',28,'<ellipse cy="3" rx="20" ry="11" fill="#aaa"/><path d="M-14 1h28m-21-5h14m-14 9h14"/>','balance'],
 ['plates','Набор дисков',50,'<ellipse cx="-5" cy="5" rx="17" ry="10" fill="#777"/><ellipse cx="-5" cy="0" rx="17" ry="10" fill="#aaa"/><ellipse cx="-5" cy="0" rx="5" ry="3"/><ellipse cx="12" cy="4" rx="9" ry="6" fill="#ddd"/>','gobletSquat']
 ]};
 for(const [slot,,items] of decorGroups)items.push(...additions[slot]);
 const decor=decorGroups.flatMap(([slot,label,items])=>items.map(([id,name,at,art,action])=>({id,name,at,art,slot,label,action})));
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
  plant:[-19,-32,20,22],lamp:[-14,-25,14,21],locker:[-17,-24,17,23],speaker:[-15,-24,15,22],vending:[-18,-26,18,24],statue:[-19,-20,19,22],
  cushion:[-21,-15,21,14],books:[-18,-17,18,14],radio:[-20,-26,20,15],game:[-23,-11,23,16],camera:[-20,-20,20,15],guitar:[-21,-25,17,24],
  roller:[-19,-9,19,9],rope:[-27,-18,27,18],ball:[-16,-16,16,16],board:[-21,-7,21,14],step:[-20,-8,20,14],bag:[-15,-24,15,22],
  photo:[-20,-16,20,16],chalk:[-20,-22,20,22],banner:[-17,-22,17,23],medal:[-14,-23,14,23],thermo:[-10,-23,10,23],artwork:[-21,-21,21,21],record:[-21,-21,21,21],
  fan:[-16,-26,16,22],basket:[-18,-20,18,23],cabinet:[-19,-15,19,23],humidifier:[-17,-32,17,24],tree:[-22,-34,22,24],fridge:[-19,-25,19,25],jukebox:[-19,-27,19,24],
  towel:[-22,-12,22,14],mug:[-14,-30,25,20],headphones:[-22,-26,22,17],notebook:[-18,-22,18,22],chess:[-22,-12,22,14],tea:[-27,-18,27,17],
  cones:[-23,-14,23,15],bands:[-22,-13,22,13],abwheel:[-25,-18,25,18],minihurdle:[-26,-15,26,17],sandal:[-22,-10,22,16],plates:[-24,-12,23,17]
 };
 function decorationPlacement(d){
  const z=zones[d?.slot],b=artBounds[d?.id]||(d?.action?[-29,-33,29,25]:null);if(!z||!b)return null;
  const [left,top,right,bottom]=b,w=right-left,h=bottom-top,k=Math.min(.67,z.width/w,z.height/h);
  const x=z.x-(left+right)*k/2,y=z.bottom-bottom*k;
  return {x,y,k,hit:[x+left*k,y+top*k,w*k,h*k],target:z.target};
 }
 const clamp=n=>Math.max(0,Math.min(100,n));
 const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
 const unlock=(entry,credits)=>!!entry&&num(credits,0)>=entry.at;
 function room(id,credits){return rooms.find(r=>r.id===id&&unlock(r,credits))||rooms[0]}
 function placed(raw={},id,credits,zone="main"){const current=room(id,credits),key=zone==="main"?current.id:current.id+"::"+zone;return Object.fromEntries(decorGroups.map(([slot])=>{const pick=decor.find(d=>d.slot===slot&&d.id===raw?.[key]?.[slot]&&unlock(d,credits));return [slot,pick?.id||'none']}))}
 function place(raw,id,slot,item,credits,zone="main"){const r=rooms.find(x=>x.id===id&&unlock(x,credits));if(!r||!decorGroups.some(x=>x[0]===slot))return raw||{};if(item!=='none'&&!decor.some(d=>d.id===item&&d.slot===slot&&unlock(d,credits)))return raw||{};const key=zone==="main"?id:id+"::"+zone;return {...raw,[key]:{...placed(raw,id,credits,zone),[slot]:item}}}
 function pet(raw={},now=Date.now()){const last=Math.min(now,Math.max(0,num(raw?.at,now))),hours=Math.max(0,now-last)/3600000;return {bond:Math.round(clamp(num(raw?.bond,10))),mood:Math.round(clamp(num(raw?.mood,80)+Math.min(hours,8)*2)),energy:Math.round(clamp(num(raw?.energy,82)+Math.min(hours,12)*4)),at:now,actionAt:Math.min(now,Math.max(0,num(raw?.actionAt,0)))}}
 const careCooldown=20000;
 const careActions={water:['Вода',8,3,12],nap:['Отдых',12,4,20],dance:['Играть',14,5,-4],wave:['Дать пять',8,3,0]};
 function care(raw,action,now=Date.now()){const p=pet(raw,now),a=careActions[action];if(!a||now-p.actionAt<careCooldown)return p;return {...p,mood:clamp(p.mood+a[1]),bond:clamp(p.bond+a[2]),energy:clamp(p.energy+a[3]),actionAt:now}}
 // Architectural materials keep the monochrome UNVRSL palette while making
 // each location recognizable without its label. Scene geometry stays stable.
 const materials={
 garage:['#babfc0','#e7e5df','#a9aeae','#c9ccca','concrete'],
 iron:['#747d7d','#a9b0ad','#4c5352','#777f7b','rubber'],
 street:['#97a79a','#c8d6cc','#8dada0','#b9cac0','concrete'],
 box:['#a4a19a','#bebbb5','#625d58','#8e817a','rubber'],
 underground:['#74777a','#9b9b95','#42494c','#707676','brick'],
 recovery:['#c9bb9f','#ece8df','#bbad91','#ded5bf','wood'],
 lab:['#b8caca','#e5ecea','#9baeb0','#d3e2e1','tile'],
 roof:['#aebcc1','#dce6e9','#71868a','#9eb1b3','concrete'],
 beach:['#b8c6b6','#e9eee1','#c4b397','#e5d6b8','sand'],
 mountain:['#a2b1ad','#e6e9e2','#96947e','#c7c2ac','wood'],
 olympus:['#c4bdb0','#efebe3','#aaa497','#e4dfd4','tile'],
 arena:['#4b565a','#828d8c','#303a3e','#576669','rubber']
 };
 // Each destination has its own exterior silhouette, not a reskinned room.
 const landmarkArt={
 garage:'<path d="M13 44 45 13 83 29 53 59Z" fill="#c6c8c8"/><path d="M13 44V56L53 72V43L32 20Z" fill="#b3b5b5"/><path d="M53 43 83 29V57L53 72Z" fill="#777d7e"/><path d="M10 43 32 17 58 41 53 46 32 26 15 47Z" fill="#3c4142"/><path d="M21 43 43 51V66L21 57Z" fill="#656a6c"/><path d="m23 47 18 7m-18-3 18 7m-18-3 18 7" stroke="#ddd"/><path d="M62 42 73 37V47L62 52Z" fill="#e9e9e9"/>',
 iron:'<path d="M19 31 56 13 88 27 51 46Z" fill="#c4c6c6"/><path d="M19 31V59L51 71V46Z" fill="#737879"/><path d="M51 46 88 27V55L51 71Z" fill="#9ea2a1"/><path d="M65 20V4L77 1V19L70 23Z" fill="#555a5a"/><path d="M23 38 47 47V57L23 49Z" fill="#e1e4e3"/><path d="m27 40v10m9-7v10m7-7v10M56 50l27-14" stroke="#343838"/><path d="M57 60 81 48" stroke="#e9e9e9" stroke-width="4"/><circle cx="13" cy="58" r="8" fill="#555"/><circle cx="13" cy="58" r="3" fill="#ddd"/>',
 street:'<path d="M7 39 48 20 94 41 53 64Z" fill="#b8c5bd"/><path d="M17 40 48 27 82 41 52 56Z" fill="#d9ddda"/><path d="M27 47 59 32M39 52 70 37" stroke="#fff"/><path d="M24 43V13L49 4V34M24 13 49 4M65 52V23L87 14V42M65 23 87 14" stroke="#404948" stroke-width="4" fill="none"/><path d="M9 35V22L18 17M91 39V25" stroke="#586b61" stroke-width="2"/><circle cx="10" cy="17" r="7" fill="#8fa99a"/>',
 box:'<path d="M10 43 49 24 92 43 52 65Z" fill="#878b8b"/><path d="M19 42 49 28 83 43 52 57Z" fill="#d9d8d5"/><path d="M19 42V18M49 28V4M83 43V19M52 57V33" stroke="#3b4142" stroke-width="4"/><path d="M19 19 49 5 83 20 52 34 19 19M19 27 49 13 83 28 52 42 19 27M19 35 49 21 83 36 52 50 19 35" fill="none" stroke="#777"/><path d="M42 40q9-10 15-2l-1 7-10 3Z" fill="#555"/>',
 underground:'<path d="M8 55 27 20 65 15 93 47 54 68Z" fill="#999c9d"/><path d="M22 51V36Q23 15 48 12Q72 12 74 35V54L53 65Z" fill="#777d7e"/><path d="M32 50V36Q32 22 48 21Q63 22 63 36V55L53 60Z" fill="#383c3e"/><path d="M33 51 53 60 63 55M35 46 53 54 61 50M38 40 53 47 59 44" stroke="#a9adad" fill="none"/><path d="M24 28 31 31M51 14V21M71 27 64 32" stroke="#d4d7d6" stroke-width="2"/>',
 recovery:'<path d="M7 48 50 25 94 45 50 68Z" fill="#d4d6ce"/><path d="M19 45 50 30 80 45 50 60Z" fill="#8eadae"/><path d="M24 46q7-4 14 0t14 0 14 0" fill="none" stroke="#fff"/><path d="M12 37V16L45 2 76 16 45 31Z" fill="#c0beb4"/><path d="M12 16 45 2 76 16 45 31Z" fill="#f3f1e9"/><path d="M17 19v22M69 20v20M45 31v21" stroke="#686d68" stroke-width="3"/><path d="M84 42V25" stroke="#666"/><circle cx="84" cy="21" r="9" fill="#91aa95"/>',
 lab:'<path d="M14 23 52 6 90 23 51 40Z" fill="#f2f4f3"/><path d="M14 23V56L51 71V40Z" fill="#aabdbf"/><path d="M51 40 90 23V56L51 71Z" fill="#7d999d"/><path d="M21 27 44 38V62L21 52ZM58 42 83 31V52L58 64Z" fill="#dbe7e7"/><path d="M32 32v24M69 37v20M20 39l24 10M58 52l25-11" stroke="#848f90"/><path d="M32 17 44 12 54 16 62 12 73 17" stroke="#536365" stroke-width="2.5" fill="none"/>',
 roof:'<path d="M25 25 53 11 80 25 53 39Z" fill="#c7d1d1"/><path d="M25 25V62L53 73V39Z" fill="#899396"/><path d="M53 39 80 25V61L53 73Z" fill="#aab2b3"/><path d="M31 34v26m9-21v25m22-27v27m10-32v27" stroke="#e9eded" stroke-width="3"/><path d="M25 25V14L53 1 80 14V25M25 14 53 28 80 14M53 28V39" stroke="#515b5c" fill="none" stroke-width="2"/><path d="M36 21 54 13 68 20 50 28Z" fill="#899d92"/>',
 beach:'<path d="M5 45Q39 24 94 42L88 58 53 72 8 54Z" fill="#d9d0bc"/><path d="M53 72 88 58 94 42 61 51Z" fill="#9eb8bc"/><path d="M61 51 94 42M60 59 91 50" stroke="#f6f7f2" stroke-width="2"/><path d="M25 48Q24 29 36 10" stroke="#7b7d6e" stroke-width="4" fill="none"/><path d="M36 10Q19-2 10 12Q24 8 36 10Q48-5 58 6Q43 4 36 10Q56 9 58 21Q45 13 36 10Q30 28 18 29Q24 17 36 10" fill="#7a9985"/><path d="M47 48V27" stroke="#5f6563" stroke-width="2"/><path d="M28 34Q47 11 66 34Z" fill="#f3f0e9"/>',
 mountain:'<path d="M3 43 28 3 49 34 64 8 97 49 51 69Z" fill="#a1acb0"/><path d="M16 24 28 3 40 20 30 17 24 25ZM53 25 64 8 77 25 65 21 61 26Z" fill="#fff"/><path d="M29 46 49 29 72 44 52 57Z" fill="#616c70"/><path d="M35 45V58L52 67V54L49 34Z" fill="#a39a89"/><path d="M52 54 72 44V57L52 67Z" fill="#c0b7a4"/><path d="M43 49v10" stroke="#393e3d" stroke-width="5"/>',
 olympus:'<path d="M6 57 49 39 94 57 51 74Z" fill="#b3b4ae"/><path d="M12 48 49 32 88 48 51 65Z" fill="#e7e5df"/><path d="M17 48V24M34 55V31M51 60V36M69 52V28M83 46V22" stroke="#f7f6f0" stroke-width="7"/><path d="M17 48V24M34 55V31M51 60V36M69 52V28M83 46V22" stroke="#a5a6a2" stroke-width="1"/><path d="M9 25 49 5 91 23 51 42Z" fill="#eeeae2"/><path d="M9 25 49 5 51 42Z" fill="#b9b8ad"/><path d="M23 23 49 12 48 34Z" fill="#f6f4ed"/>',
 arena:'<ellipse cx="50" cy="47" rx="45" ry="22" fill="#7d8587"/><path d="M5 38V47Q5 68 50 69Q95 68 95 47V38Z" fill="#a4abad"/><ellipse cx="50" cy="38" rx="45" ry="24" fill="#d8dbda"/><ellipse cx="50" cy="38" rx="34" ry="17" fill="#5a6364"/><ellipse cx="50" cy="38" rx="23" ry="11" fill="#8da79b"/><path d="M28 38H72M50 28V49" stroke="#e5e9e4"/><path d="M11 47v9m12-2v8m15-5v10m25-10v10m15-13v8m11-15v9" stroke="#626c6e" stroke-width="2"/><path d="M11 28V13m78 15V13M6 13h12m64 0h12" stroke="#555f60" stroke-width="3"/>'
 };
 const landmark=id=>mapLandmark(id);
 const openAir=['street','roof','beach','mountain'];
 function architecture(id){
  const outdoor=openAir.includes(id);
  const scene={
   street:'<path d="M0 49V21H18V9H38V44H53V16H73V31H88V3H103V48H142V64H0Z" fill="#9ba8a5"/><path d="M6 57V29M29 57V19M52 57V28M75 57V18M98 57V22M121 57V33M0 45H142M0 52H142" stroke="#586663" stroke-width="1.5"/>',
   roof:'<path d="M0 58V26H16V15H32V50H45V6H63V43H78V24H90V0H106V28H125V15H142V58Z" fill="#a0a9ae"/><path d="M1 56H142M1 42H142M12 42V66M40 42V66M68 42V66M96 42V66M124 42V66" stroke="#525d60" stroke-width="2"/>',
   beach:'<circle cx="106" cy="16" r="11" fill="#e4d7b1"/><path d="M0 32Q28 24 55 32T112 32T142 32V70H0Z" fill="#a7bec0"/><path d="M0 41Q28 33 55 41T112 41T142 41M0 54Q28 46 55 54T112 54T142 54" stroke="#f1f5f2" stroke-width="2" fill="none"/><path d="M118 70Q111 46 123 15" stroke="#74796d" stroke-width="4" fill="none"/><path d="M123 15Q100-1 89 15Q108 9 123 15Q139-2 142 6Q130 8 123 15Q143 15 142 29Q133 18 123 15Q120 34 104 33Q116 26 123 15" fill="#819a83"/>',
   mountain:'<path d="M0 54 32 1 69 48 91 10 142 57V70H0Z" fill="#a4afb3"/><path d="M19 22 32 1 47 21 34 15 29 24ZM82 24 91 10 104 22 94 20 88 27Z" fill="#f8f9f8"/><path d="M0 59Q29 46 58 59T115 58T142 58V70H0Z" fill="#778c80"/>',
   iron:'<path d="M0 0H142V70H0Z" fill="#a2a4a4"/><path d="M6 0V70M65 0V70M136 0V70" stroke="#565b5d" stroke-width="6"/><path d="M0 4H142M0 64H142" stroke="#505456" stroke-width="5"/><path d="M10 8 60 58M70 8 131 58" stroke="#83888a" stroke-width="3"/>',
   box:'<path d="M0 0H142V70H0Z" fill="#9a9e9e"/><path d="M3 46H139V70H3Z" fill="#545a5b"/><path d="M9 47v23m14-23v23m14-23v23m14-23v23m14-23v23m14-23v23m14-23v23m14-23v23m14-23v23" stroke="#777d7e"/>',
   underground:'<path d="M0 0H142V70H0Z" fill="#676d6f"/><path d="M3 70V40Q3 4 31 4Q59 4 59 40V70M78 70V40Q78 4 106 4Q134 4 134 40V70" fill="#363d40" stroke="#9a9e9f" stroke-width="5"/><path d="M0 13H142" stroke="#babec0" stroke-width="2"/>',
   recovery:'<path d="M0 0H142V70H0Z" fill="#d9d4c6"/><path d="M7 0V70M19 0V70M31 0V70M43 0V70M55 0V70M67 0V70M79 0V70M91 0V70M103 0V70M115 0V70M127 0V70" stroke="#b3b0a5" stroke-width="2"/><path d="M0 60H142" stroke="#88a5a5" stroke-width="7"/>',
   lab:'<path d="M0 0H142V70H0Z" fill="#e4ebeb"/><path d="M0 0H142V44H0Z" fill="#afc7c9"/><path d="M0 22H142M28 0V44M58 0V44M88 0V44M118 0V44" stroke="#eaf4f4" stroke-width="3"/>',
   olympus:'<path d="M0 0H142V70H0Z" fill="#e4e2dc"/><path d="M5 4H137M5 65H137" stroke="#c3c0b7" stroke-width="6"/><path d="M8 8V62M47 8V62M95 8V62M134 8V62" stroke="#fbfaf5" stroke-width="12"/><path d="M10 9V62M49 9V62M97 9V62M136 9V62" stroke="#b4b1a9" stroke-width="1.4"/>',
   arena:'<path d="M0 0H142V70H0Z" fill="#4e5659"/><path d="M0 9H142M0 20H142M0 31H142M0 42H142" stroke="#90999a" stroke-width="5"/><path d="M13 0V45M50 0V45M92 0V45M128 0V45" stroke="#5b6264" stroke-width="3"/><path d="M0 58H142" stroke="#d8dcdc" stroke-width="5"/>'
  }[id];
  return scene?'<g data-room-architecture="'+id+'" transform="matrix(1 .2676 0 1 156 27)">'+(outdoor?'<path d="M0 0H142V70H0Z" fill="#e5eaea"/>':'')+scene+'</g>':'';
 }
 // The left side retains a physically supported wall for the existing
 // equipment and decoration slots. Each theme has its own material details.
 function leftArchitecture(id){
  const art={
   garage:'<path d="M2 5H140V11H2Z" fill="#b9bbbc"/><path d="M5 24H29V47H5Z" fill="#c3c6c6" stroke="#969a9a"/><path d="M10 28h14m-14 5h14m-14 5h14" stroke="#888"/>',
   iron:'<path d="M0 4H144M0 63H144" stroke="#626668" stroke-width="5"/><path d="M12 0V70M76 0V70M138 0V70" stroke="#85898a" stroke-width="5"/><path d="M17 7 70 60M81 7 133 60" stroke="#929899" stroke-width="2.5"/>',
   street:'<path d="M0 0H144V70H0Z" fill="#c9ceca"/><path d="M0 8H144M0 29H144M0 50H144M20 8v21m40 0v21m40-42v21m29 0v21" stroke="#a1a9a3"/><path d="M91 34l9-13 9 10 12-15 9 7" fill="none" stroke="#889b8b" stroke-width="4"/>',
   box:'<path d="M0 41H144V70H0Z" fill="#777d7d"/><path d="M0 46H144" stroke="#e1e2de" stroke-width="3"/><path d="M0 38H144" stroke="#535a5a" stroke-width="2"/><path d="M9 10H44V36H9Z" fill="#8f9494"/><path d="M15 17h23m-23 6h23m-23 6h23" stroke="#d7d8d5"/>',
   underground:'<path d="M0 0H144V70H0Z" fill="#777d7f"/><path d="M0 8H144M0 17H144" stroke="#4b5255" stroke-width="3"/><path d="M0 10H144" stroke="#b3b8b8" stroke-width="1"/><path d="M4 35H29V56H4Z" fill="#a8adaa"/><path d="M8 45h17m-5-5 5 5-5 5" stroke="#545c5c" stroke-width="2" fill="none"/>',
   recovery:'<path d="M0 0H144V70H0Z" fill="#ddd7c8"/><path d="M9 0V70M26 0V70M43 0V70M60 0V70M77 0V70M94 0V70M111 0V70M128 0V70" stroke="#bfb7a8" stroke-width="2"/><path d="M0 4H144" stroke="#f8f2e7" stroke-width="3"/>',
   lab:'<path d="M0 0H144V70H0Z" fill="#e1e8e8"/><path d="M0 8H144M0 59H144" stroke="#aac3c4" stroke-width="5"/><path d="M5 17H46V45H5Z" fill="#a8bfc1" stroke="#829b9d"/><path d="M10 37l6-9 5 5 7-11 5 12 8-7" stroke="#ebf6f5" stroke-width="2" fill="none"/>',
   roof:'<path d="M0 0H144V70H0Z" fill="#c8d0d1"/><path d="M0 14H144M0 59H144" stroke="#8c9a9c" stroke-width="3"/><path d="M12 18v36m38-36v36m38-36v36m38-36v36" stroke="#adb8b9" stroke-width="2"/>',
   beach:'<path d="M0 0H144V70H0Z" fill="#e3ddd0"/><path d="M7 0V70M21 0V70M35 0V70M49 0V70M63 0V70M77 0V70M91 0V70M105 0V70M119 0V70M133 0V70" stroke="#c7bead"/><path d="M0 5H144" stroke="#f8f1e2" stroke-width="4"/>',
   mountain:'<path d="M0 0H144V70H0Z" fill="#c9c4b8"/><path d="M0 8H144M0 19H144M0 30H144M0 41H144M0 52H144M0 63H144" stroke="#a7a092" stroke-width="2"/><path d="M8 0V70M136 0V70" stroke="#8f8c80" stroke-width="5"/>',
   olympus:'<path d="M0 0H144V70H0Z" fill="#e8e6e1"/><path d="M7 0V70M71 0V70M136 0V70" stroke="#faf9f4" stroke-width="10"/><path d="M4 5H140M4 65H140" stroke="#c7c3b9" stroke-width="4"/>',
   arena:'<path d="M0 0H144V70H0Z" fill="#6e7779"/><path d="M0 7H144M0 63H144" stroke="#b7c0c0" stroke-width="3"/><path d="M11 13V57M74 13V57M137 13V57" stroke="#4b5659" stroke-width="5"/><path d="M87 18h36l-9 7H78ZM87 29h36l-9 7H78Z" fill="#c4cecc" opacity=".8"/>'
  }[id]||'';
  return '<g transform="matrix(1 -.2639 0 1 12 65)">'+art+'</g>';
 }
 function floorDetail(id){
  const marks={
   street:'<path d="M50 135 156 107 261 135 156 164Z M156 107V164" stroke="#e8efea" stroke-width="1.8" fill="none"/><ellipse cx="156" cy="135" rx="26" ry="8" fill="none" stroke="#e8efea" stroke-width="1.4"/>',
   box:'<path d="M28 135 156 101 282 135 156 170Z M35 135 156 104 274 135 156 167Z" stroke="#d9d9d6" stroke-width="1.4" fill="none"/><path d="M28 135l30-8m194 0 30 8" stroke="#f1f0eb" stroke-width="3"/>',
   underground:'<path d="M24 135 156 170 288 135" stroke="#bcbcaf" stroke-width="5" stroke-dasharray="9 6" fill="none"/>',
   recovery:'<path d="M21 135 156 172 290 135" stroke="#8ba9a5" stroke-width="3.5" fill="none"/>',
   lab:'<path d="M26 135 156 101 286 135 156 170Z" stroke="#edf9f7" stroke-width="1.8" fill="none"/><path d="M156 105v12M156 153v12M56 135h26m148 0h26" stroke="#658e91" stroke-width="1.6"/>',
   roof:'<path d="M32 135 156 103 279 135 156 168Z" fill="none" stroke="#e9efec" stroke-dasharray="8 5" stroke-width="1.4"/>',
   beach:'<path d="M18 135 156 99 298 135" stroke="#aabdb9" stroke-width="5" fill="none"/>',
   mountain:'<path d="M20 135 156 171 290 135" stroke="#a19378" stroke-width="4" fill="none"/>',
   olympus:'<path d="M22 135 156 101 288 135 156 172Z M32 135 156 104 278 135 156 168Z" stroke="#f8f7ed" stroke-width="2" fill="none"/><path d="M22 135 156 101 288 135 156 172Z" stroke="#9e9c90" stroke-dasharray="4 4" fill="none"/>',
   arena:'<path d="M32 135 156 104 279 135 156 167Z" stroke="#d5ddda" stroke-width="3" fill="none"/><path d="M40 135 156 107 271 135 156 164Z" stroke="#aebdb6" stroke-width="1" fill="none"/>'
  }[id]||'';
  return marks;
 }
 // The outdoor rooms are real open-air stages: skyline and landscape sit
 // behind the floor, with low perimeter rails rather than false interior walls.
 function outdoorBackdrop(id,tag){
  const sky='<rect x="12" y="12" width="286" height="124" rx="8" fill="#dbe4e3"/>';
  const bands={
   street:'<path d="M12 94V42H30V25H47V76H61V48H83V33H103V84H118V51H136V20H155V74H175V43H192V29H212V76H229V53H248V20H268V65H298V136H12Z" fill="#a8b7b2"/><path d="M12 103Q58 75 110 93T206 88T298 82V136H12Z" fill="#87a591"/><path d="M12 113Q65 91 120 111T233 98T298 110V136H12Z" fill="#6f8e78"/>',
   roof:'<path d="M12 103V65H34V46H54V81H69V24H91V71H112V52H129V10H150V83H170V43H188V25H206V65H230V18H252V61H270V38H298V136H12Z" fill="#9babaf"/><path d="M19 72h13m40-40h13m48-14h14m74 15h13m22 13h12" stroke="#f1f3ea" stroke-width="2"/><path d="M12 108H298V136H12Z" fill="#798e92"/>',
   beach:'<circle cx="238" cy="33" r="13" fill="#f3deb3"/><path d="M12 64Q72 58 128 65T242 64T298 59V135H12Z" fill="#90b5bb"/><path d="M12 77Q80 69 151 76T298 73M12 91Q78 83 145 91T298 87" stroke="#e0ece7" stroke-width="2" fill="none"/><path d="M12 113Q70 97 129 110T242 106T298 98V136H12Z" fill="#e1cfaa"/><path d="M278 105Q268 83 278 46" stroke="#857d64" stroke-width="4" fill="none"/><path d="M278 46Q255 29 240 44Q263 40 278 46Q282 27 298 30L278 46Q300 40 298 56Q288 50 278 46Q274 65 259 65Z" fill="#698d72"/>',
   mountain:'<path d="M12 97 67 21 112 74 144 32 191 80 239 14 298 94V136H12Z" fill="#8faaa9"/><path d="M46 51 67 21 88 47 69 41 59 51ZM222 36 239 14 258 39 240 32 230 42Z" fill="#f4f4ee"/><path d="M12 107Q56 74 117 100T226 88T298 101V136H12Z" fill="#799184"/><path d="M33 95l10-25 10 25Zm31 0 11-27 11 27Zm170-2 12-30 12 30Z" fill="#4d7464"/>'
  }[id]||'';
  const base='M12 135L156 97 298 135',rail=id==='beach'?'#a49372':id==='mountain'?'#7b7765':'#687f80',height=id==='beach'?9:id==='mountain'?13:18;
  const posts=[12,48,84,120,156,192,228,264,298].map(x=>{const y=97+Math.abs(x-156)*38/144;return '<path d="M'+x+' '+y+'v-'+height+'" stroke="'+rail+'" stroke-width="2.5"/>'}).join('');
  return '<g data-outdoor-landscape="'+id+'"><defs><clipPath id="'+tag+'-sky"><rect x="12" y="12" width="286" height="124" rx="9"/></clipPath></defs><g clip-path="url(#'+tag+'-sky)">'+sky+bands+'</g><g stroke-linecap="round" fill="none">'+posts+'<path d="M12 '+(135-height)+'L156 '+(97-height)+' 298 '+(135-height)+'" stroke="'+rail+'" stroke-width="3"/><path d="M12 '+(135-height+1)+'L156 '+(97-height+1)+' 298 '+(135-height+1)+'" stroke="#f1f0e5" opacity=".55" stroke-width=".8"/><path d="'+base+'" stroke="'+rail+'" stroke-width="2"/></g></g>';
 }
 // Built-in, location-specific features: placed on the rear wall or perimeter
 // with no collision against the shared training stations or decor slots.
 function signature(id){
  const art={
   garage:'<rect x="0" y="0" width="37" height="44" rx="1" fill="#7e8786"/><path d="M0 10H37M0 21H37M0 32H37" stroke="#bfc6c3" stroke-width="1"/><path d="M30 14h4m-4 11h4m-4 11h4" stroke="#e6e6db" stroke-width="2"/>',
   iron:'<rect width="37" height="44" rx="2" fill="#444d4d"/><path d="M8 5V39M28 5V39" stroke="#a1aca4" stroke-width="2"/><g stroke="#b3bbad" stroke-width=".8" fill="#626f68"><circle cx="8" cy="13" r="6"/><circle cx="28" cy="17" r="8"/><circle cx="8" cy="30" r="8"/><circle cx="28" cy="35" r="5"/></g>',
   box:'<path d="M18 0v8" stroke="#3d4344" stroke-width="2"/><path d="M10 8q8-4 16 0l2 28q-10 7-20 0Z" fill="#80665e" stroke="#433f3c" stroke-width="1"/><path d="M10 16H26M9 29H27" stroke="#bca79a" stroke-width="2"/><path d="M13 11v23" stroke="#a58a7c" stroke-width="1"/>',
   underground:'<path d="M6 0v18q0 7 8 7h15v19M17 0v9q0 6 6 6h10v29" fill="none" stroke="#515b5c" stroke-width="6"/><path d="M7 3v15q0 6 7 6h15v17M18 2v7q0 5 5 5h10v27" fill="none" stroke="#b2b6af" stroke-width="1"/><circle cx="7" cy="11" r="5" fill="#ac8d69" stroke="#4e5656"/>',
   recovery:'<rect width="37" height="44" rx="1" fill="#bba98e"/><path d="M2 14h33M2 28h33M2 42h33" stroke="#786f61" stroke-width="2"/><g fill="#f5f0e7" stroke="#b6a991" stroke-width=".8"><rect x="5" y="4" width="12" height="9" rx="3"/><rect x="20" y="5" width="11" height="8" rx="3"/><rect x="6" y="18" width="24" height="9" rx="3"/><rect x="8" y="31" width="20" height="10" rx="3"/></g>',
   lab:'<rect width="37" height="44" rx="2" fill="#6b9093"/><rect x="3" y="4" width="31" height="25" rx="1" fill="#243f42"/><path d="M5 19h6l4-9 5 14 4-9 3 4h5" stroke="#a8d7ce" stroke-width="1.5" fill="none"/><path d="M4 35h13m5 0h10m-28 4h28" stroke="#d6e5df" stroke-width="1"/>',
   olympus:'<path d="M0 4h37v39H0Z" fill="#cbc5b6" stroke="#a19b8e"/><path d="M5 6H32V30Q18 43 5 30Z" fill="#f0eadc"/><path d="M12 13H25v9q0 6-7 6t-6-6zM12 15H8v5q0 4 5 4M25 15h4v5q0 4-5 4M18 27v6m-6 0h12" fill="none" stroke="#8c8066" stroke-width="1.6"/>',
   arena:'<rect width="37" height="44" rx="2" fill="#293437"/><rect x="3" y="3" width="31" height="23" rx="1" fill="#394748"/><path d="M7 18l7-9 5 5 7-7 5 7" stroke="#c6d9cd" stroke-width="2" fill="none"/><path d="M6 31h25M6 37h25" stroke="#9eada5" stroke-width="2" stroke-dasharray="4 2"/>'
  }[id];
  return art?'<g data-room-signature="'+id+'" transform="matrix(.62 .1659 0 .78 232 51)" opacity=".92">'+art+'</g>':'';
 }
 function roomShell(id='garage',variant='full'){
  const [left,right,floor,light,kind]=materials[id]||materials.garage;
  const tag='room-'+id+'-'+variant,gradient=(name,a,b)=>'<linearGradient id="'+tag+'-'+name+'" x1="0" x2="0.8" y1="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  let texture='';
  const seam=(d,w=.65,opacity=.55)=>'<path d="'+d+'" stroke="#74787b" stroke-width="'+w+'" opacity="'+opacity+'" fill="none"/>';
  if(kind==='wood'){
   for(let i=1;i<12;i++){const t=i/12;texture+=seam('M'+(12+144*t)+' '+(135+40*t)+'L'+(156+142*t)+' '+(97+38*t),.8,.4)}
   for(let i=1;i<7;i++){const t=i/7;texture+=seam('M'+(12+144*t)+' '+(135-38*t)+'L'+(156+142*t)+' '+(175-40*t),.4,.25)}
  }else if(kind==='sand'){
   for(let i=0;i<17;i++){const x=53+(i*47)%204,y=132+(i*13)%31;texture+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+(1+i%3)+'" ry=".5" fill="#777" opacity=".18"/>'}
  }else{
   const count=kind==='tile'?6:4;
   for(let i=1;i<count;i++){const t=i/count;texture+=seam('M'+(12+144*t)+' '+(135+40*t)+'L'+(156+142*t)+' '+(97+38*t),kind==='rubber'?1:.7,.5);texture+=seam('M'+(12+144*t)+' '+(135-38*t)+'L'+(156+142*t)+' '+(175-40*t),.7,.45)}
  }
  let wallTexture='';
  if(kind==='brick'){for(let i=0;i<5;i++){const y=69+i*11;wallTexture+=seam('M17 '+y+'L150 '+(y-35),.8,.35);for(let j=0;j<4;j++){const x=30+j*35+(i%2)*12,yy=y-(x-17)*.263;wallTexture+=seam('M'+x+' '+yy+'v10',.6,.38)}}}
  else if(kind==='wood'){for(let i=1;i<8;i++){const x=12+i*18,y=65-i*4.75;wallTexture+=seam('M'+x+' '+y+'v62',.75,.28)}}
  else {for(let i=1;i<5;i++){const x=12+i*28,y=65-i*7.4;wallTexture+=seam('M'+x+' '+y+'v61',.65,.24)}
    for(let i=1;i<4;i++){const y=65+i*17;wallTexture+=seam('M15 '+y+'L153 '+(y-36),.65,.22)}}
  return '<defs>'+gradient('left','#fff',left)+gradient('right',right,'#c7c9cb')+gradient('floor',light,floor)+'<clipPath id="'+tag+'-ground"><path d="M12 135l144-38 142 38-142 40Z"/></clipPath><clipPath id="'+tag+'-wall"><path d="M12 65l144-38v70L12 135Z"/></clipPath></defs>'+
   '<ellipse cx="155" cy="151" rx="137" ry="25" fill="#333" opacity=".09"/>'+
   '<path d="M12 135l144 40 142-40v7l-142 40L12 142Z" fill="#6d7072"/><path d="M12 135l144 40v7L12 142Z" fill="#96999a"/><path d="M156 175l142-40v7l-142 40Z" fill="#7e8184"/>'+
   (openAir.includes(id)?outdoorBackdrop(id,tag):'<path d="M12 65l144-38v70L12 135Z" fill="url(#'+tag+'-left)" stroke="#85888a" stroke-width="1"/><path d="M156 27l142 38v70L156 97Z" fill="url(#'+tag+'-right)" stroke="#85888a" stroke-width="1"/>'+
   architecture(id)+'<path d="M12 65l144-38 142 38" stroke="#fdfdfd" stroke-width="2.5" fill="none"/><path d="M156 27v70" stroke="#808486" stroke-width="1.5"/>'+
   '<g clip-path="url(#'+tag+'-wall)">'+wallTexture+leftArchitecture(id)+'</g><path d="M12 129l144-38 142 38v6L156 97 12 135Z" fill="#9ea1a3"/><path d="M12 129l144-38 142 38" fill="none" stroke="#e9e9ea" stroke-width="1"/>'+signature(id))+
   '<path d="M12 135l144-38 142 38-142 40Z" fill="url(#'+tag+'-floor)" stroke="#747779" stroke-width="1.2"/><g clip-path="url(#'+tag+'-ground)">'+texture+floorDetail(id)+'<path d="M158 101l133 35-133 36-136-37Z" stroke="#fff" opacity=".25" fill="none"/></g>'+
   (openAir.includes(id)?'':'<path d="M25 64L137 34" stroke="#777b7e" stroke-width="4" stroke-linecap="round"/><path d="M25 63L137 33" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M160 35l133 35" stroke="#fff" opacity=".7" stroke-width="1.5"/>');
 }
 // The feature wall is not a floating icon: use a wall-aligned recessed
 // window, industrial door, padded panels, display or architectural finish.
 const feature={
 garage:'<rect width="85" height="43" fill="#9ca0a2"/><path d="M3 8H82M3 16H82M3 24H82M3 32H82" stroke="#626668" stroke-width="2"/><path d="M3 4H82M3 12H82M3 20H82M3 28H82M3 36H82" stroke="#d6d8d9" stroke-width=".8"/><rect x="34" y="34" width="17" height="4" rx="1" fill="#4d5052"/>',
 iron:'<rect width="85" height="43" fill="#55585a"/><path d="M8 3V40M29 3V40M50 3V40M71 3V40" stroke="#888" stroke-width="5"/><path d="M0 5H85M0 38H85" stroke="#a9abad" stroke-width="2"/><path d="M9 10h14m-14 3h14m15 12h14m-14 3h14m16-13h12" stroke="#d2d3d4"/>',
 street:'<rect width="85" height="43" fill="#ddd"/><path d="M0 30V13h13v17h6V6h15v24h7V17h12v13h9V9h12v21h11V43H0Z" fill="#a2a3a4"/><path d="M0 35H85M0 41H85" stroke="#666" stroke-width="2"/><path d="M9 13v30m64-34v34" stroke="#444" stroke-width="2"/>',
 box:'<rect width="85" height="43" fill="#525456"/><path d="M5 6H80V37H5Z" fill="#929496"/><path d="M8 10H77M8 20H77M8 30H77" stroke="#eee" stroke-width="2"/><path d="M10 5V38M75 5V38" stroke="#333" stroke-width="4"/><path d="M28 0v9m27-9v9" stroke="#d5d6d6" stroke-width="2"/>',
 underground:'<rect width="85" height="43" fill="#7b7d7e"/><path d="M0 10H85M0 21H85M0 32H85M14 0v10m29-10v10m28-10v10M28 10v11m28-11v11M14 21v11m29-11v11m28-11v11M28 32v11m28-11v11" stroke="#a8aaac"/><path d="M3 4H82V40H3Z" stroke="#494b4d" stroke-width="2" fill="none"/>',
 recovery:'<rect width="85" height="43" fill="#d7d4d0"/><path d="M8 0v43m9-43v43m9-43v43m9-43v43m9-43v43m9-43v43m9-43v43m9-43v43m9-43v43" stroke="#aca9a6"/><path d="M20 21q-12-10-5-16m5 16q13-8 9-16M64 21q-12-10-5-16m5 16q13-8 9-16" stroke="#777" stroke-width="2" fill="none"/><path d="M20 12v23m44-23v23" stroke="#777" stroke-width="2"/>',
 lab:'<rect width="85" height="43" fill="#f3f5f6"/><rect x="5" y="5" width="75" height="32" rx="2" fill="#666a6c"/><path d="M10 28h65M10 13h65M20 9v23m14-23v23m14-23v23m14-23v23" stroke="#a9adae" stroke-width=".5"/><path d="M10 27l9-10 8 6 8-14 9 23 10-13 9 5 10-9" stroke="#fff" stroke-width="1.8" fill="none"/>',
 roof:'<rect width="85" height="43" fill="#e1e4e6"/><path d="M0 30V18h10V9h12v21h8V2h15v28h8V13h13v17h7V6h12v37H0Z" fill="#94999d"/><path d="M4 35H81M4 40H81M15 28v15m27-15v15m27-15v15" stroke="#505456" stroke-width="1.8"/>',
 beach:'<rect width="85" height="43" fill="#eee"/><circle cx="67" cy="12" r="8" fill="#bbb"/><path d="M0 25q10-6 21 0t21 0 21 0 22 0v18H0Z" fill="#aeb4b6"/><path d="M0 31q10-5 21 0t21 0 21 0 22 0M0 37q10-5 21 0t21 0 21 0 22 0" fill="none" stroke="#eee"/><path d="M0 40H85V43H0Z" fill="#d7d4cf"/>',
 mountain:'<rect width="85" height="43" fill="#e6e9ea"/><path d="M0 37L24 5 45 34 61 11 85 43H0Z" fill="#90979b"/><path d="M15 17l9-12 11 15-10-4-5 4zm39 4 7-10 10 14-10-5-4 3z" fill="#fff"/><path d="M0 40Q20 33 42 39T85 39V43H0Z" fill="#cbd0d1"/>',
 olympus:'<rect width="85" height="43" fill="#d9d9da"/><path d="M0 4H85V9H0ZM0 35H85V41H0Z" fill="#a0a0a1"/><path d="M10 9v26m21-26v26m23-26v26m21-26v26" stroke="#f8f8f8" stroke-width="9"/><path d="M8 10v24m21-24v24m23-24v24m21-24v24" stroke="#aaa" stroke-width="1"/>',
 arena:'<rect width="85" height="43" fill="#353638"/><path d="M5 5H80V38H5Z" stroke="#999" fill="#555"/><path d="M8 10H77M8 33H77" stroke="#aaa" stroke-width="1"/><path d="M23 16L42 9 62 16 42 25Z" fill="#ddd"/><path d="M28 28H57" stroke="#eee" stroke-width="3"/>'
 };
 const frame=(id)=>['garage','box','lab','arena'].includes(id)?'<g data-room-feature="'+id+'" transform="matrix(.70 .1876 0 1 166 43)" stroke-linecap="round" stroke-linejoin="round"><rect x="-2" y="-2" width="89" height="47" rx="1" fill="#777b7e" opacity=".27"/><rect width="85" height="43" fill="#ddd" stroke="#494b4d" stroke-width="2"/>'+(feature[id]||feature.garage)+'<rect width="85" height="43" fill="none" stroke="#505355" stroke-width="1.8"/><path d="M-1 43H86" stroke="#f5f5f5" stroke-width="1.3"/>'+(['street','roof','beach','mountain'].includes(id)?'<path d="M42 0V43" stroke="#575b5d" stroke-width="2"/><path d="M2 3H83" stroke="#fff" opacity=".65"/>':'')+'</g>':'';
 const icon=d=>'<svg viewBox="-25 -29 50 58" aria-hidden="true" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</svg>';
 function furniture(layout){return Object.entries(layout||{}).map(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?'<g data-world-decor="'+id+'" data-world-slot="'+slot+'"'+(slot==='wall'?'':' data-hq-depth="'+zones[slot].bottom+'"')+' transform="translate('+p.x+' '+p.y+') scale('+p.k+')" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</g>':''}).join('')}
 const decorActions={poster:'lookAround',clock:'lookAround',flag:'salute',neon:'dance',shelf:'polish',crest:'celebrate',plant:'lookAround',lamp:'lookAround',locker:'idle',speaker:'dance',vending:'water',statue:'celebrate',cushion:'nap',books:'floorSit',radio:'dance',game:'floorSit',camera:'wave',guitar:'dance',roller:'stretch',rope:'jumpingJack',ball:'gobletSquat',board:'balance',step:'stepUp',bag:'boxing'};
 function stations(layout){return Object.entries(layout||{}).flatMap(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?[{id:'decor-'+id,name:d.name,x:p.target[0],y:p.target[1],hit:p.hit,actions:[d.action||decorActions[id]]}]:[]})}
 // Floor is a convex diamond; keep the feet inside with a margin.
 function obstacles(layout){return Object.entries(layout||{}).flatMap(([slot,id])=>{if(slot==='wall')return [];const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return p?[{id:'decor-'+id,box:[p.hit[0]-1,p.hit[1]+p.hit[3]-5,p.hit[2]+2,6]}]:[]})}
 function floorPoint(x,y){x=Math.max(42,Math.min(270,num(x,156)));const side=Math.abs(x-156)*40/144;const lo=100+side,hi=170-side;return [x,Math.max(lo,Math.min(hi,num(y,145)))]}
 // Spatial plan: a single projection drives floors, walls, wall objects,
 // boundaries and station positions. Rooms have different dimensions and zones.
 const sceneCatalog={
  garage:[['main','Гараж',168,162,'garage','rack mat bench mirror weights recovery awards sign','left']],
  iron:[['main','Силовой зал',198,157,'iron','rack bench mat weights mirror','right'],['free','Свободные веса',156,149,'iron','bench mat weights recovery awards sign','left']],
  street:[['main','Воркаут-парк',186,155,'street','rack mat bench recovery mirror weights awards sign','center']],
  box:[['main','Боксёрский ринг',175,178,'box','mat mirror recovery awards sign','center'],['strength','ОФП',153,165,'iron','rack bench mat weights','left']],
  underground:[['main','Подземная качалка',184,172,'underground','rack weights mat bench mirror','right'],['tunnel','Тоннель подготовки',172,145,'underground','mat recovery awards sign','left']],
  recovery:[['main','Студия мобильности',175,160,'recovery','mat recovery mirror awards sign','center'],['studio','Лёгкая нагрузка',149,156,'recovery','rack bench mat weights','right']],
  lab:[['main','Тестовая лаборатория',190,170,'lab','mat mirror bench awards sign','right'],['performance','Зал мощности',168,174,'lab','rack weights bench mat recovery','left']],
  roof:[['main','Терраса',198,160,'roof','rack mat weights bench recovery mirror awards sign','center']],
  beach:[['main','Пляжная площадка',195,175,'beach','rack mat weights bench','right'],['deck','Зона под навесом',161,143,'beach','mat recovery mirror awards sign','left']],
  mountain:[['main','Горная площадка',188,158,'mountain','rack mat bench weights','left'],['lodge','Шале',150,157,'recovery','mat recovery mirror awards sign','right']],
  olympus:[['main','Зал чемпионов',200,183,'olympus','rack bench weights mat mirror','center'],['gallery','Галерея наград',158,173,'olympus','mat recovery awards sign','left']],
  arena:[['main','Главная арена',220,198,'arena','mat rack weights bench mirror','right'],['warmup','Разминочная',170,162,'iron','rack mat bench weights recovery','left'],['trophies','Клубная галерея',166,178,'olympus','mat recovery awards sign mirror','center']]
 };
 const roomScenes=id=>(sceneCatalog[id]||sceneCatalog.garage).map(([key,name,w,d,theme,equipment,style],index)=>({id:key,name,w,d,theme,equipment:equipment.split(' '),style,index}));
 // Coordinates run from the rear corner to the two front edges.
 // Each pair of side bays has the same depth; the exercise mat sits on axis.
 const layouts={
  garage:{main:[.54,.81,.21,.70,.26,.83,'#7d8e78','lanes']},
  iron:{main:[.60,.78,.27,.84,.22,.89,'#5c7478','grid'],free:[.40,.83,.24,.78,.28,.88,'#9a694d','lanes']},
  street:{main:[.42,.65,.14,.70,.66,.91,'#527d65','court']},
  box:{main:[.49,.78,.23,.83,.28,.87,'#a26451','ring'],strength:[.57,.81,.20,.75,.20,.90,'#956b51','grid']},
  underground:{main:[.54,.86,.23,.74,.19,.88,'#ad9761','rails'],tunnel:[.47,.77,.26,.77,.22,.86,'#778e85','lanes']},
  recovery:{main:[.53,.77,.26,.86,.27,.91,'#719186','rings'],studio:[.48,.65,.14,.70,.66,.87,'#8a806b','grid']},
  lab:{main:[.39,.80,.21,.79,.28,.90,'#5b9093','grid'],performance:[.57,.82,.25,.75,.22,.89,'#6a778f','rails']},
  roof:{main:[.54,.72,.22,.88,.18,.91,'#657f83','court']},
  beach:{main:[.58,.85,.24,.82,.20,.91,'#a88053','court'],deck:[.49,.73,.27,.76,.27,.87,'#739193','rings']},
  mountain:{main:[.52,.79,.19,.78,.22,.89,'#627d71','rails'],lodge:[.42,.76,.26,.85,.24,.87,'#936e52','lanes']},
  olympus:{main:[.52,.84,.22,.89,.20,.91,'#a18c68','rings'],gallery:[.46,.74,.24,.78,.28,.87,'#9e7c5f','grid']},
  arena:{main:[.57,.86,.26,.81,.21,.91,'#638b7c','court'],warmup:[.56,.75,.21,.84,.24,.89,'#6f8493','lanes'],trophies:[.44,.82,.23,.85,.24,.91,'#a48a59','rings']}
 };
 function sceneLayout(room,zone){
  const [axis,outer,inner,front,edge,near,accent,mark]=layouts[room]?.[zone]||layouts.garage.main;
  return {rack:[inner,outer],weights:[outer,inner],bench:[front,edge],mat:[axis,axis],recovery:[edge,front],water:[near,0],accent,mark};
 }
 // Each location has its own story and prop sequence. Offsets are counted
 // from opening the location; shared item thresholds still apply.
 const decorStories={
  'garage-main':['Из гаража в тренировочную базу',[
   [1,'poster','Первый план закрепили на стене.'],
   [3,'rope','Под светом у кулера закрепили полку для скакалки.'],
   [4,'towel','Рядом со скакалкой на полке теперь лежит полотенце.'],
   [9,'photo','На месте первого плана теперь фото команды.']
  ]],
  'iron-main':['Силовой зал растёт вместе с рабочими весами',[[0,'clock','На стене часы для отдыха между подходами.'],[2,'basket','Мелкий инвентарь получает свою корзину.'],[5,'chalk','На доске теперь есть место для личных результатов.'],[7,'abwheel','Добавили отдельный инструмент для работы на корпус.']]],
  'iron-free':['У свободных весов появляется своя мастерская',[[2,'bands','Тут хранят резинки для разминки.'],[8,'cabinet','Для принадлежностей поставили тумбу.'],[10,'notebook','Записи переехали в общий дневник зала.']]],
  'street-main':['На площадке собирается команда воркаута',[[0,'flag','Флаг отмечает площадку команды.'],[2,'cones','Конусами обозначили место для разминки.'],[4,'towel','Рядом с площадкой появилась зона отдыха.']]],
  'box-main':['Ринг постепенно становится залом для спаррингов',[[0,'locker','У ринга появился шкаф для экипировки.'],[3,'banner','Вымпел обозначает угол клуба.'],[5,'radio','На разминке включают радио.'],[12,'bag','У ринга теперь есть отдельная груша.']]],
  'box-strength':['Здесь готовятся к раундам',[[0,'rope','Подготовку начинают со скакалки.'],[3,'towel','После раунда здесь можно перевести дух.'],[6,'ball','Добавили медбол для общей подготовки.'],[9,'minihurdle','У стены хранится барьер для работы над ногами.']]],
  'underground-main':['Старая качалка постепенно оживает',[[0,'neon','У входа включили неон.'],[2,'cabinet','Зал получил тумбу для инвентаря.'],[5,'radio','Из угла играет старое радио.'],[10,'plates','Для тяжёлых подходов привезли запас дисков.']]],
  'underground-tunnel':['В тоннеле обустроили место перед выходом в зал',[[0,'cones','Конусы отмечают короткую дорожку.'],[2,'clock','Часы помогают не затянуть разминку.'],[8,'speaker','Перед выходом в зал включают колонку.']]],
  'recovery-main':['После нагрузки команда возвращается сюда восстановиться',[[0,'roller','У коврика появился массажный ролик.'],[2,'humidifier','Для спокойной зоны поставили увлажнитель.'],[4,'cushion','Появилось место, где можно посидеть.'],[8,'artwork','Спокойная графика завершает интерьер.']]],
  'recovery-studio':['Малая студия подходит для лёгкого движения',[[0,'bands','У площадки лежат резинки.'],[2,'towel','Полотенце готово к новой тренировке.'],[4,'plant','В свободном углу поставили растение.'],[12,'sandal','Добавили подушку для упражнений на равновесие.']]],
  'lab-main':['Лаборатория записывает первые измерения',[[0,'notebook','В дневнике фиксируют результаты тестов.'],[2,'cones','Конусы задают границы тестовой зоны.'],[4,'thermo','У входа следят за температурой.'],[8,'camera','Камера помогает сравнить движение на разных тестах.']]],
  'lab-performance':['В зале мощности тесты становятся сложнее',[[0,'minihurdle','Для тестовой дорожки подготовили барьер.'],[3,'chalk','Результаты серий записывают на доске.'],[6,'fan','Между сериями включают вентилятор.'],[9,'plates','К стойке добавили набор дисков.']]],
  'roof-main':['На крыше обустроили открытую площадку',[[0,'plant','На террасе появилось растение.'],[3,'flag','Флаг хорошо видно на открытом воздухе.'],[8,'step','Для разминки привезли степ.']]],
  'beach-main':['Тренировки у моря постепенно собирают свою базу',[[0,'rope','Скакалку хранят у края деревянного настила.'],[3,'towel','Полотенце оставляют возле места отдыха.'],[6,'flag','Флаг отмечает площадку со стороны берега.'],[8,'basket','Для мелочей поставили плетёную корзину.']]],
  'beach-deck':['Под навесом отдыхают между подходами',[[0,'cushion','В тени можно присесть.'],[2,'fan','В жару включают вентилятор.'],[5,'photo','На стенде появилось фото с пляжа.'],[8,'roller','В тени оставили ролик для заминки.']]],
  'mountain-main':['Горная база собирает вещи для тренировок на воздухе',[[0,'banner','Вымпел отмечает место сбора.'],[3,'cones','Конусами отмечена граница площадки.'],[6,'camera','Камера остаётся для кадров с горной базы.'],[8,'locker','Инвентарь теперь складывают в шкаф.']]],
  'mountain-lodge':['В шале согреваются после тренировок',[[0,'lamp','Вечером в шале включают торшер.'],[3,'tea','После прохладной площадки здесь ставят чайник.'],[6,'thermo','На стене отмечают температуру.'],[8,'roller','Ролик держат рядом для вечерней заминки.']]],
  'olympus-main':['В зале чемпионов остаются следы больших блоков',[[0,'crest','На стене появился герб зала.'],[3,'plates','У площадки готов запас дисков.'],[6,'statue','В углу поставили кубок команды.'],[8,'notebook','Финальные результаты записывают в дневник.']]],
  'olympus-gallery':['Галерея собирает памятные вещи команды',[[0,'medal','Первую медаль разместили в галерее.'],[3,'photo','Рядом появилось фото команды.'],[6,'statue','В углу выставили кубок.']]],
  'arena-main':['Арена готовится к финальному выходу',[[0,'banner','Баннер встречает команду на арене.'],[3,'plates','У рабочей зоны готовы диски.'],[6,'fridge','Между выходами здесь берут воду.'],[9,'record','Золотой диск остаётся как память о финале.']]],
  'arena-warmup':['Разминочная собрана для подготовки перед ареной',[[0,'bands','Резинки лежат у коврика.'],[2,'towel','У выхода оставили полотенце.'],[4,'clock','Часы помогают вовремя выйти на арену.'],[6,'locker','Между выходами экипировка хранится в шкафу.']]],
  'arena-trophies':['Клубная галерея хранит историю прохождения',[[0,'photo','Начали со снимка команды.'],[3,'statue','Появился кубок для клубной галереи.'],[9,'record','Золотой диск занял главное место на стене.']]]
 };
 function decorStory(id,zone,credits){
  const location=rooms.find(r=>r.id===id)||rooms[0],scene=roomScenes(location.id).find(s=>s.id===zone)||roomScenes(location.id)[0];
  const [title,steps]=decorStories[location.id+'-'+scene.id];
  const events=steps.map(([offset,itemId,note])=>{
   const item=decor.find(d=>d.id===itemId),at=Math.max(location.at+offset,item.at);
   return {item,at,note,unlocked:credits>=at};
  }).sort((a,b)=>a.at-b.at);
  const layout={};
  for(const {item,unlocked} of events)if(unlocked)layout[item.slot]=item.id;
  return {title,events,layout,next:events.find(event=>!event.unlocked)};
 }
 const round=n=>Math.round(n*100)/100;
 function spacePlan(id='garage',zone='main',custom={}){
  const spec=roomScenes(id).find(x=>x.id===zone)||roomScenes(id)[0],w=spec.w+28,d=spec.d+24,k=.32,ox=d+14,oy=96;
  const point=(u,v,z=0)=>[round(ox+u-v),round(oy+k*(u+v)-z)];
  const at=(u,v)=>point(u*w,v*d);
  const inverse=([x,y])=>[((x-ox)+(y-oy)/k)/2,((y-oy)/k-(x-ox))/2];
  const floorValid=(p,margin=7)=>{const [u,v]=inverse(p);return u>=margin-.1&&v>=margin-.1&&u<=w-margin+.1&&v<=d-margin+.1};
  const floorPoint=(x,y)=>{const [u,v]=inverse([x,y]);return point(Math.max(8,Math.min(w-8,u)),Math.max(8,Math.min(d-8,v)))};
  // Use a common sight line through the middle, with stations in paired bays.
  const pos=sceneLayout(id,spec.id);
  const outdoor=openAir.includes(spec.theme),floor=[point(0,0),point(w,0),point(w,d),point(0,d)];
  // Conservative footprints are measured in the original equipment art units.
  // Reserve every unlocked future station and maximum decor footprint once,
  // so the layout does not jump when credits or furniture change.
  // The hydration fixture is placed before loose equipment: its rear edge
  // is 5 units from the boundary and its drinking position faces the room.
  const waterU=Math.min(w-12,w*pos.water[0]),waterV=12,waterCenter=point(waterU,waterV),waterTarget=point(waterU,waterV+25);
  const corners=(u,v,ww,dd,z=0)=>[point(u-ww/2,v-dd/2,z),point(u+ww/2,v-dd/2,z),point(u+ww/2,v+dd/2,z),point(u-ww/2,v+dd/2,z)];
  const bounds=pts=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]};
  const hydration={u:waterU,v:waterV,center:waterCenter,target:waterTarget,base:corners(waterU,waterV,14,12),hit:bounds([...corners(waterU,waterV,16,14),...corners(waterU,waterV,16,14,49)])};
  hydration.box=bounds(hydration.base);
  const footprints={rack:[[-38,-7,22,10],[18,-7,23,10]],weights:[[-24,-17,49,21]],bench:[[-39,-18,75,23]],mat:[[-40,-13,80,26]],recovery:[[-21,-7,42,14]],corner:[[-15,-6,30,10]],rest:[[-15,-6,30,10]],floor:[[-15,-6,30,10]]};
  const anchors={water:waterTarget},occupied=[hydration.box,[waterTarget[0]-12,waterTarget[1]-5,24,10]],candidates=[];
  for(let u=10;u<=w-10;u+=6)for(let v=10;v<=d-10;v+=6)candidates.push(point(u,v));
  const rects=(key,[x,y])=>footprints[key].map(([l,t,ww,hh])=>[x+l,y+t,ww,hh]);
  const fit=q=>[[q[0],q[1]],[q[0]+q[2],q[1]],[q[0],q[1]+q[3]],[q[0]+q[2],q[1]+q[3]]].every(v=>floorValid(v,1));
  const overlaps=(a,b)=>a[0]<b[0]+b[2]+2&&a[0]+a[2]+2>b[0]&&a[1]<b[1]+b[3]+2&&a[1]+a[3]+2>b[1];
  const silhouettes={rack:[-39,-68,82,72],weights:[-28,-43,56,49],bench:[-42,-18,74,28],mat:[-35,-10,70,19],recovery:[-21,-8,42,15],corner:[-15,-32,30,35],rest:[-15,-24,30,27],floor:[-15,-27,30,30]};
  const visual=(k,p)=>{const a=silhouettes[k];return a?[p[0]+a[0],p[1]+a[1],a[2],a[3]]:null};
  function reserve(key,desired,edge=false){
   const cost=p=>{const [u,v]=inverse(p);return Math.hypot(p[0]-desired[0],(p[1]-desired[1])*1.9)+(edge?Math.max(0,Math.min(u,v)-29)*8:0)};
   const sorted=[desired,...candidates.slice().sort((a,b)=>cost(a)-cost(b))];
   const clear=p=>{const a=visual(key,p);return !a||!overlaps(a,hydration.hit)&&Object.entries(anchors).every(([k,q])=>{const b=visual(k,q);return !b||!overlaps(a,b)})};
   const free=p=>rects(key,p).every(q=>fit(q)&&!occupied.some(o=>overlaps(q,o)));
   const pick=sorted.find(p=>clear(p)&&free(p))||sorted.find(free)||desired;
   occupied.push(...rects(key,pick));return pick;
  }
  for(const key of ['mat','rack','weights','bench','recovery'])if(spec.equipment.includes(key))anchors[key]=reserve(key,at(...pos[key]));
  // A pull-up station needs clear space BETWEEN its feet, not just beneath
  // the uprights. Keep landing and approach areas clear of every accessory.
  if(anchors.rack)occupied.push([anchors.rack[0]-29,anchors.rack[1]-16,58,32]);
  const equipmentOccupied=occupied.slice();
  // Put the wall inventory in separate horizontal bays. A highlight in the
  // middle (door, screen or view) remains readable at every equipment stage.
  const width=w+d+28;
  const wallPositions={
   'wall-low':{side:'left',fraction:.8,height:25,x:outdoor?.32:.38,y:outdoor?76:22},
   'wall-high':{side:'left',fraction:.31,height:49,x:outdoor?.68:.62,y:outdoor?76:22},
   mirror:{side:'right',fraction:.54,height:33,x:.84,y:83},
   awards:{side:'right',fraction:.64,height:53,x:.84,y:49},
   sign:{side:'right',fraction:.25,height:62,x:.5,y:21}
  };
  const wall={wall:wallPositions['wall-low'],mirror:wallPositions.mirror,awards:wallPositions.awards,sign:wallPositions.sign};
  const wallCenter=({x,y})=>[round(width*x),y];
  const wallNear=mount=>floorPoint(wallCenter(mount)[0],155);
  for(const key of ['mirror','awards','sign'])anchors[key]=wallNear(wall[key]);
  // Storage and lounge accessories belong to the perimeter, never the main
  // exercise lane. Niches reserve both their physical base and visual height.
  const prefs=spec.style==='right'?[[.09,.22],[.12,.84],[.53,.10]]:spec.style==='center'?[[.10,.10],[.12,.82],[.50,.10]]:[[.09,.09],[.30,.87],[.78,.12]];
  const niches={},floorSlots=['corner','rest','floor'];
  for(const [i,key] of floorSlots.entries()){niches[key]=reserve(key,at(...prefs[i]),true);anchors[key]=niches[key]}
  const nicheBox=([x,y])=>[x-15,y-6,30,10];
  const decorVisual=(slot,p)=>visual(slot,p);
  const fixedArtwork=Object.entries(anchors).filter(([key])=>!floorSlots.includes(key)).map(([key,p])=>visual(key,p)).filter(Boolean);
  fixedArtwork.push(hydration.hit);
  const artClear=(slot,p)=>fixedArtwork.every(box=>!overlaps(decorVisual(slot,p),box));
  const visuallyFree=(slot,p,places)=>floorSlots.filter(k=>k!==slot).every(k=>!overlaps(decorVisual(slot,p),decorVisual(k,places[k])));

  const wallChoices=['wall-low','wall-high'].map(id=>({id,...wallPositions[id]}));
  const floorOptions=slot=>{
   const other=floorSlots.filter(k=>k!==slot).map(k=>nicheBox(niches[k]));
   const choices=[niches[slot],...candidates.filter((_,i)=>i%2===0)];
   const result=[],seen=new Set();
   for(const p of choices){
    const box=nicheBox(p),code=p.map(n=>Math.round(n*100)/100).join(',');
    if(seen.has(code)||!fit(box)||[...equipmentOccupied,...other].some(o=>overlaps(o,box))||(!visuallyFree(slot,p,niches)&&p!==niches[slot]))continue;
    seen.add(code);if(result.some(q=>Math.hypot(q.x-p[0],q.y-p[1])<23))continue;
    result.push({id:code,x:p[0],y:p[1]});
   }
   return result.sort((a,b)=>Number(artClear(slot,[b.x,b.y]))-Number(artClear(slot,[a.x,a.y])));
  };
  const requested={...niches};
  for(const slot of floorSlots){
   const value=custom?.[slot];if(typeof value!=='string')continue;
   const p=value.split(',').map(Number);
   if(p.length===2&&p.every(Number.isFinite)&&fit(nicheBox(p))&&!equipmentOccupied.some(o=>overlaps(o,nicheBox(p))))requested[slot]=p;
  }
  // Apply the stored layout together, so moving A into B's old position
  // after B was moved does not silently revert A on the next launch.
  if(floorSlots.every((slot,i)=>floorSlots.slice(i+1).every(other=>!overlaps(nicheBox(requested[slot]),nicheBox(requested[other]))&&(!overlaps(decorVisual(slot,requested[slot]),decorVisual(other,requested[other]))||requested[slot]===niches[slot]&&requested[other]===niches[other])))){
   for(const slot of floorSlots){niches[slot]=requested[slot];anchors[slot]=niches[slot]}
  }
  const wc=wallChoices.find(c=>c.id===custom?.wall);if(wc)wall.wall=wc;
  occupied.splice(0,occupied.length,...equipmentOccupied,...floorSlots.map(slot=>nicheBox(niches[slot])));
  const placementOptions=slot=>slot==='wall'?wallChoices.map(c=>{const [x,y]=wallCenter(c);return {...c,x,y}}):floorSlots.includes(slot)?floorOptions(slot):[];

  const spawn=at(.52,.84),roam=[at(.30,.54),at(.68,.42),at(.52,.84)];
  const grid=[];for(let u=10;u<w;u+=18)for(let v=10;v<d;v+=18)if(floorValid(point(u,v)))grid.push(point(u,v));
  return {...spec,accent:pos.accent,mark:pos.mark,w,d,roomId:id,k,ox,oy,outdoor,point,at,inverse,floorValid,floorPoint,floor,wall,wallCenter,wallNear,anchors,niches,hydration,corners,bounds,occupied,equipmentOccupied,placementOptions,spawn,roam,grid,width,height:Math.ceil(oy+k*(w+d)+14)};
 }
 const xy=p=>p.join(' '),poly=(pts,fill,stroke='#64706d',sw=.9)=>'<polygon points="'+pts.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
 function wallDecoration(plan,key,art,width,height){
  const [x,y]=plan.wallCenter(plan.wall[key]);
  return '<g transform="translate('+round(x-width/2)+' '+round(y-height/2)+')">'+art+'</g>';
 }
 function floorMarkings(plan,base){
  const {width:w,height:h,accent,mark}=plan,mid=w/2;
  const ink='stroke="'+accent+'" opacity=".32" fill="none"';
  let marking='';
  if(mark==='court'||mark==='ring'){
   for(const gap of [0,7])marking+='<path d="M'+(w*.18+gap)+' '+(base+27+gap)+'H'+(w*.82-gap)+'L'+(w*.91-gap)+' '+(h-19-gap)+'H'+(w*.09+gap)+'Z" '+ink+'/>';
  }else if(mark==='rings'){
   for(const radius of [22,41,59])marking+='<ellipse cx="'+mid+'" cy="'+(base+55)+'" rx="'+radius*1.8+'" ry="'+radius*.39+'" '+ink+'/>';
  }else{
   for(const y of [base+24,base+50,h-18])marking+='<path d="M'+(w*.12)+' '+y+'H'+(w*.88)+'" '+ink+'/>';
  }
  return '<g data-floor-markings="'+plan.roomId+'-'+plan.id+'" aria-hidden="true">'+marking+'</g>';
 }
 // Display racks keep location-specific loose equipment off the walking floor.
 // The mounted pieces are rewards; the actual exercise station is separate.
 const specialtyGear={
  garage:['bands','handles'],
  iron:['bars','plates','hex'],
  street:['rings','parallettes'],
  box:['mitts','gloves','cones'],
  underground:['chains','collars','plates'],
  recovery:['rollers','blocks','bands'],
  lab:['sensors','cones','straps'],
  roof:['straps','rings','bands'],
  beach:['sandbags','parallettes','rope'],
  mountain:['handles','sandbags','rollers'],
  olympus:['plates','bars','collars'],
  arena:['hex','handles','sensors','gloves']
 };
 const specialtyArt={
  rope:'<path d="M11 7Q1 7 3 18Q5 27 14 21Q21 15 16 8M3 18l-1 6m12-3 3 4" fill="none" stroke-width="1.8"/>',
  bands:'<ellipse cx="7" cy="15" rx="4" ry="8" fill="none"/><ellipse cx="16" cy="17" rx="3" ry="7" fill="none"/>',
  bars:'<path d="M4 5v20m7-22v22m7-16v16M2 6h4m3-2h4m3 6h4" fill="none" stroke-width="2"/>',
  plates:'<circle cx="10" cy="14" r="8"/><circle cx="10" cy="14" r="3" fill="#e2ded1"/><path d="M4 9l4 2m8 4-4 1m-4 4 1-3" fill="none"/>',
  hex:'<path d="M4 8l4 4-4 4-4-4Zm16 6 3 4-4 4-4-4ZM8 13l7 4" stroke-linejoin="round" stroke-width="2"/>',
  rings:'<path d="M6 3v10m11-10v10" fill="none"/><ellipse cx="6" cy="17" rx="4" ry="5" fill="none" stroke-width="1.8"/><ellipse cx="17" cy="17" rx="4" ry="5" fill="none" stroke-width="1.8"/>',
  parallettes:'<path d="M3 19v-8l7-3v8m3 6v-8l7-3v8M1 20l4-2m3-1 4-2m-1 8 4-2m3-1 4-2" fill="none" stroke-width="1.7"/>',
  mitts:'<path d="M7 4Q1 6 2 14L6 20l5-4V7ZM17 7q7 1 5 9l-4 6-5-4V9Z"/>',
  gloves:'<path d="M4 8q6-4 7 3l-1 8H3l-1-7Zm12 1q6-4 7 3l-1 8h-7l-1-7Z"/><path d="M3 19h7m5 1h7" stroke-width="2.3"/>',
  cones:'<path d="M2 19 7 7l4 12Zm10 3 5-12 4 12Z"/><path d="M1 19h11m-1 3h11" stroke-width="1.7"/>',
  chains:'<path d="M5 5q-5 3 2 8t1 8m8-16q-5 2 1 7t1 9" fill="none" stroke-width="2.2" stroke-dasharray="1.4 1.3"/>',
  collars:'<ellipse cx="7" cy="13" rx="4" ry="6"/><ellipse cx="17" cy="17" rx="4" ry="6"/><path d="M5 13h4m6 4h4" stroke="#e4ded1"/>',
  rollers:'<rect x="2" y="9" width="18" height="6" rx="3"/><rect x="5" y="18" width="17" height="5" rx="2"/><path d="M7 9v6m5-6v6m2 3v5" stroke="#e8e5d9"/>',
  blocks:'<path d="M3 12l8-4 6 3v6l-8 4-6-4Zm6 3v6m0-6 8-4"/>',
  sensors:'<rect x="4" y="6" width="15" height="15" rx="2"/><path d="M7 15h3l2-5 3 8 1-3h2" fill="none" stroke="#e1e9e4"/>',
  straps:'<path d="M6 4v13l4 5 3-5V4m4 1v14l3 3 3-4V8" fill="none" stroke-width="1.8"/>',
  sandbags:'<path d="M2 13Q4 9 9 10l3 4v6H2Zm12 2q2-4 6-3l3 4v5h-9Z"/><path d="M4 11l2-3 4 1m6 4 2-3 3 1" fill="none"/>',
  handles:'<path d="M2 15l5-8 5 9Zm10 4 5-9 5 9Z" fill="none" stroke-width="1.8"/>'
 };
 function specialtyRack(plan,level){
  const stages=specialtyGear[plan.roomId],count=Math.min(stages.length,Math.max(0,level-3));
  if(!count)return '';
  const offset=plan.id==='main'?0:plan.index;
  const slots=Array.from({length:count},(_,i)=>stages[(i+offset)%stages.length]);
  const width=count*24+6,height=31,x=plan.width*.16-width/2,y=plan.outdoor?54:48;
  const tray='<rect width="'+width+'" height="'+height+'" rx="2" fill="#e0ded2" stroke="#57635c"/><path d="M3 5H'+(width-3)+'M3 26H'+(width-3)+'" stroke="#a9afa4"/>';
  const gear=slots.map((name,i)=>'<g transform="translate('+(3+i*24)+' 2)" fill="'+plan.accent+'" stroke="#333e38" stroke-width="1.2">'+specialtyArt[name]+'</g>').join('');
  const posts=plan.outdoor?'<path d="M5 '+height+'V67M'+(width-5)+' '+height+'V67" stroke="#778982" stroke-width="2.4"/>':'';
  return '<g data-specialty-gear="'+slots.join(' ')+'" aria-hidden="true" transform="translate('+round(x)+' '+y+')">'+posts+tray+gear+'</g>';
 }
 const stagePalettes={
  garage:['#293331','#434b43','#1c2323','#d4aa77'],
  iron:['#27353b','#435861','#202a30','#9abdc3'],
  street:['#3b4f4c','#73877d','#353f3c','#c3cb9d'],
  box:['#402f32','#6c4444','#322b2d','#e0a27e'],
  underground:['#272b30','#474a4c','#1c2226','#d6b675'],
  recovery:['#35443e','#617166','#2e3733','#d4cea5'],
  lab:['#253740','#4d6772','#203039','#9cc8d1'],
  roof:['#344c65','#677c8f','#303f4a','#b5d2d9'],
  beach:['#466c78','#91aaa1','#685f4c','#f1d1a0'],
  mountain:['#435753','#748477','#353c37','#ddd0b1'],
  olympus:['#3d3a39','#625b4b','#302e2c','#dfcda1'],
  arena:['#242d34','#3a4d57','#192429','#94c4b2']
 };
 function stageFeature(plan,x,y,w,h){
  const t=plan.theme,ink=stagePalettes[t][3];
  let panel='';
  if(t==='garage'){
   for(let i=1;i<9;i++)panel+='<path d="M4 '+i*h/9+'H'+(w-4)+'" stroke="#7f938a" stroke-opacity=".34"/>';
   panel+='<rect x="'+(w*.44)+'" y="'+(h-8)+'" width="'+(w*.12)+'" height="3" rx="1.5" fill="#a7b2a6"/>';
  }else if(t==='underground'){
   panel='<path d="M6 '+h+'V'+(h*.45)+'Q6 5 '+(w/2)+' 5Q'+(w-6)+' 5 '+(w-6)+' '+(h*.45)+'V'+h+'" fill="#151d21" stroke="'+ink+'" stroke-width="3"/>';
  }else if(t==='lab'){
   const points=[[.08,.73],[.20,.70],[.32,.32],[.44,.64],[.57,.27],[.72,.52],[.92,.18]];
   panel='<polyline points="'+points.map(([u,v])=>[u*w,v*h].join(',')).join(' ')+'" fill="none" stroke="'+ink+'" stroke-width="2"/>';
   for(const [u,v] of points)panel+='<circle cx="'+u*w+'" cy="'+v*h+'" r="2" fill="'+ink+'"/>';
  }else if(t==='box'){
   for(let i=1;i<5;i++)panel+='<rect x="'+(w*i/5-7)+'" y="7" width="'+(w/5+2)+'" height="'+(h-14)+'" rx="3" fill="'+(i%2?'#683e40':'#583437')+'" stroke="#8c5555"/>';
  }else{
   for(let i=1;i<6;i++)panel+='<path d="M'+(w*i/6)+' 5V'+(h-5)+'" stroke="'+ink+'" stroke-opacity=".4" stroke-width="'+(t==='olympus'?5:2)+'"/>';
  }
  return '<g transform="translate('+round(x)+' '+y+')"><rect width="'+w+'" height="'+h+'" rx="4" fill="#1b2427" stroke="'+ink+'" stroke-opacity=".38"/>'+panel+'</g>';
 }
 function spaceShell(plan,variant='live'){
  const {theme,outdoor,width:w,height:h}=plan,[shade,wall,floor,light]=stagePalettes[theme];
  const tag='space-'+plan.roomId+'-'+plan.id+'-'+variant,base=121,mid=w/2;
  let out='<defs><linearGradient id="'+tag+'-wall" x2="0" y2="1"><stop stop-color="'+shade+'"/><stop offset="1" stop-color="'+wall+'"/></linearGradient><linearGradient id="'+tag+'-floor" x2="0" y2="1"><stop stop-color="'+floor+'"/><stop offset="1" stop-color="'+shade+'"/></linearGradient><radialGradient id="'+tag+'-spill" gradientTransform="translate(0 .17) scale(1 .66)"><stop stop-color="'+light+'" stop-opacity=".48"/><stop offset="1" stop-color="'+light+'" stop-opacity="0"/></radialGradient></defs>';
  out+='<rect width="'+w+'" height="'+h+'" fill="url(#'+tag+'-wall)"/>';
  if(outdoor){
   out+='<g data-outdoor-landscape="'+theme+'"><circle cx="'+(w*.74)+'" cy="43" r="17" fill="'+light+'" opacity=".82"/>';
   if(theme==='mountain'){
    for(let i=0;i<5;i++){const x=w*(.04+i*.24),y=29+(i%2)*19;out+=poly([[x-76,115],[x,y],[x+82,115]],i%2?'#536f68':'#82968a','none')+poly([[x-27,y+30],[x,y],[x+29,y+30],[x+5,y+21]],'#d7dfcc','none');}
   }else if(theme==='beach'){
    out+='<path d="M0 75Q'+(w*.25)+' 68 '+mid+' 77T'+w+' 73V126H0Z" fill="#6f9ea3"/>';
    for(const y of [89,101,113])out+='<path d="M0 '+y+'Q'+(w*.22)+' '+(y-4)+' '+mid+' '+y+'T'+w+' '+(y-3)+'" fill="none" stroke="#c8dbcf" opacity=".56"/>';
   }else{
    for(let i=0;i<14;i++){const x=i*w/13,bh=16+(i*37)%60,bw=w/15;out+='<rect x="'+x+'" y="'+(119-bh)+'" width="'+bw+'" height="'+bh+'" fill="'+(i%2?shade:floor)+'"/>';for(let z=13;z<bh-5;z+=11)out+='<path d="M'+(x+4)+' '+(119-bh+z)+'h'+(bw-9)+'" stroke="'+light+'" opacity=".42"/>';}
    out+='<path d="M0 112H'+w+'M0 120H'+w+'" stroke="'+light+'" opacity=".48"/>';
   }
   out+='</g>';
  }else{
   const size=theme==='garage'?w*.46:w*.36,side=(w-size)/2;
   for(const x of [w*.075,w*.235,w*.765,w*.925])out+='<path d="M'+x+' 0V'+base+'" stroke="#161f20" stroke-width="2" opacity=".32"/>';
   out+='<rect x="0" y="99" width="'+w+'" height="19" fill="#141d1e" opacity=".47"/>'+stageFeature(plan,side,37,size,81);
   const lamps=theme==='garage'?[w*.20,w*.80]:[w*.29,w*.71];
   for(const x of lamps)out+=poly([[x-17,23],[x+17,23],[x+60,base],[x-60,base]],light,'none',0).replace('/>',' opacity=".09"/>')+'<rect x="'+(x-18)+'" y="20" width="36" height="3.5" rx="1.75" fill="'+light+'"/>';
  }
  out+='<rect y="'+base+'" width="'+w+'" height="'+(h-base)+'" fill="url(#'+tag+'-floor)"/><rect y="'+base+'" width="'+w+'" height="'+(h-base)+'" fill="url(#'+tag+'-spill)"/><path d="M0 '+base+'H'+w+'" stroke="'+light+'" opacity=".27"/>';
  out+=floorMarkings(plan,base);
  if(theme==='box'&&plan.id==='main'){
   const far=base+17,x=w*.16,end=w-x;
   for(const h of [0,8,16])out+='<path d="M'+x+' '+(far+h)+'H'+end+'" stroke="'+light+'" opacity=".5"/>';
   out+='<path d="M'+x+' '+(far-3)+'v29M'+end+' '+(far-3)+'v29" stroke="'+light+'" stroke-width="3"/>';
  }
  return out;
 }
 function hydrationArt(plan){
  const {u,v,base,hit}=plan.hydration,p=plan.point,face=(pts,fill)=>poly(pts,fill,'#53615e',.8);
  const C=(du,dv,z)=>p(u+du,v+dv,z),top=plan.corners(u,v,14,12,28);
  // A true projected cabinet: visible front parallel to the back wall,
  // the drinking recess is in the front, and the bottle has a rounded neck.
  const [a,b,c,d]=base,[A,B,Cc,D]=top;
  const front=(x,z)=>C(x,6,z);
  const body=face([d,c,Cc,D],'#808a85')+face([c,b,B,Cc],'#5d6a64')+face(top,'#c4ccc6');
  const panel=face([front(-5,9),front(5,9),front(5,23),front(-5,23)],'#364843')
    +face([front(-5,9),front(5,9),front(5,11),front(-5,11)],'#b9c9c2');
  const [x,y]=p(u,v,30),bottle='<path d="M'+(x-6)+' '+(y+1)+' Q'+(x-8)+' '+(y-3)+' '+(x-7)+' '+(y-8)+' L'+(x-6)+' '+(y-19)+' Q'+x+' '+(y-23)+' '+(x+6)+' '+(y-19)+' L'+(x+7)+' '+(y-8)+' Q'+(x+8)+' '+(y-3)+' '+(x+5)+' '+(y+1)+' Z" fill="#b9d1d0" stroke="#667b78" stroke-width=".8"/><path d="M'+(x-5)+' '+(y-12)+'q5 3 10 0m-10 5q5 3 10 0" fill="none" stroke="#e8f4ef" stroke-width="1.2"/>';
  return '<g data-hq-equipment="water-station" data-hq-depth="'+c[1]+'"><ellipse cx="'+plan.hydration.center[0]+'" cy="'+(plan.hydration.center[1]+2)+'" rx="11" ry="4" fill="#263832" opacity=".12"/>'+body+panel+'<path d="M'+xy(front(-2,21))+'L'+xy(front(2,21))+'L'+xy(front(2,18))+'" stroke="#edf0eb" stroke-width="1.6" fill="none"/>'+bottle+'</g>';
 }
 function exerciseMat(plan){
  const [x,y]=plan.anchors.mat;
  const shape=[[x-28,y-10],[x+28,y-10],[x+35,y+9],[x-35,y+9]];
  const inset=[[x-25,y-7],[x+25,y-7],[x+30,y+6],[x-30,y+6]];
  return '<g data-gym-mat="true">'+poly(shape,'#222c2b','#96a495',.85)+poly(inset,plan.accent,'#c3c6ad',.55)+'</g>';
 }
 function spaceFurniture(plan,layout){
  const result={art:'',mounted:'',stations:[],obstacles:[]};
  const stored=['rope','towel','bands','abwheel','sandal','notebook','tea','radio','speaker','camera'];
  const shelfItems=Object.values(layout||{}).filter(id=>stored.includes(id));
  const shelfX=round(plan.width*.84),shelfY=plan.outdoor?89:64;
  if(shelfItems.length){
   const support=plan.outdoor?'M-17 2V57M17 2V57':'M-17 1v8l8-8m18 0 8 8V1';
   result.mounted='<g data-decor-shelf transform="translate('+shelfX+' '+shelfY+')"><path d="'+support+'" fill="none" stroke="#62756c" stroke-width="2.5"/><rect x="-24" y="-23" width="48" height="24" rx="2" fill="#879184" stroke="'+plan.accent+'"/><path d="M-23-1H23" stroke="#c5b99e" stroke-width="3" stroke-linecap="round"/></g>';
  }
  for(const [slot,id] of Object.entries(layout||{})){
   const d=decor.find(x=>x.id===id&&x.slot===slot),base=decorationPlacement(d);if(!d||!base)continue;
   const tint=d.art.replace(/fill="#(?:bbb|aaa|999)"/g,'fill="'+plan.accent+'"');
   // Decorative gear is inspected. Only mounted stations provide
   // physical support or exercise props to the character rig.
   const act=['rope','ball','board','step','bag','bands','abwheel','minihurdle','sandal','plates'].includes(id)?'lookAround':d.action||decorActions[id];
   if(stored.includes(id)){
    const x=shelfX+(slot==='rest'?11:slot==='corner'?0:-11),[left,top,right,bottom]=artBounds[id]||[-29,-33,29,25];
    const scale=Math.min(.45,18/(right-left),17/(bottom-top)),y=shelfY-2;
    const [tx,ty]=plan.floorPoint(x,151);
    result.mounted+='<g data-world-decor="'+id+'" data-world-slot="'+slot+'" data-decor-stored transform="translate('+round(x-(left+right)*scale/2)+' '+round(y-bottom*scale)+') scale('+scale+')" fill="#eee" stroke="#303735" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+tint+'</g>';
    result.stations.push({id:'decor-'+id,name:d.name,x:tx,y:ty,hit:[x-9,shelfY-22,18,22],actions:[act]});continue;
   }
   if(slot==='wall'){
    const [wx,wy]=plan.wallCenter(plan.wall.wall),[tx,ty]=plan.wallNear(plan.wall.wall);
    const x=plan.outdoor?wx:plan.width/2,y=plan.outdoor?wy:19;
    const support=plan.outdoor?'<path d="M0 12V'+(131-y)+'" stroke="#65736d" stroke-width="2.4"/>':'';
    result.mounted+='<g data-world-decor="'+id+'" data-world-slot="wall" transform="translate('+round(x)+' '+y+')">'+support+'<rect x="-15" y="-14" width="30" height="28" rx="2" fill="#34433c" stroke="'+plan.accent+'"/><g transform="scale(.49)" fill="#eee" stroke="#303735" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+tint+'</g></g>';
    result.stations.push({id:'decor-'+id,name:d.name,x:tx,y:ty,hit:[x-15,y-14,30,28],actions:[act]});continue;
   }
   const [x,y]=plan.niches[slot]||plan.spawn,dx=x-zones[slot].x,dy=y-zones[slot].bottom;
   const [u,v]=plan.inverse([x,y]),towardU=u<plan.w*.35?1:u>plan.w*.65?-1:0,towardV=v<plan.d*.35?1:v>plan.d*.65?-1:0;
   const preferred=plan.floorPoint(...plan.point(u+towardU*24,v+towardV*24)),free=q=>plan.floorValid(q)&&!plan.occupied.some(([l,t,w,h])=>q[0]>l-2&&q[0]<l+w+2&&q[1]>t-2&&q[1]<t+h+2);
   const fromCenter=q=>{const [a,b]=plan.inverse(q);return Math.hypot((a-plan.w/2)/plan.w,(b-plan.d/2)/plan.d)};
   const centerDist=fromCenter([x,y]),inward=q=>free(q)&&fromCenter(q)<centerDist+.015;
   const near=plan.grid.slice().sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));
   const target=[preferred,...near].find(inward)||[preferred,...near].find(free)||preferred;
   // Each small accessory has an intentional home: a low lounge platform
   // or a shallow rubber equipment tray; large tools keep their own feet.
   const onStand=slot==='rest'&&!['cushion','guitar'].includes(id),tray=slot==='floor'&&!['bag','step','minihurdle','board'].includes(id),h=onStand?8:tray?2:0;
   const bottom=plan.corners(u,v,17,12),top=plan.corners(u,v,17,12,h),pad=(slot==='rest'||slot==='floor')&&id!=='bag';
   let ground=pad?poly(bottom,'#56645d','none',0):'';
   if(h)ground+=poly([bottom[3],bottom[2],top[2],top[3]],'#7d8b81')+poly([bottom[2],bottom[1],top[1],top[2]],'#56675e')+poly(top,'#a4afa4','#68776b',.65);
   if(id==='bag')ground+='<path d="M'+xy(plan.point(u,v))+'L'+xy(plan.point(u,v,34))+'l8 -3" stroke="#525d56" stroke-width="2.3" fill="none"/>';
   const hit=[base.hit[0]+dx,base.hit[1]+dy-h,base.hit[2],base.hit[3]+h];
   result.art+='<g data-world-decor="'+id+'" data-world-slot="'+slot+'" data-hq-depth="'+y+'"><ellipse cx="'+x+'" cy="'+(y-1)+'" rx="13" ry="3" fill="#263832" opacity=".14"/>'+ground+'<g transform="translate('+round(base.x+dx)+' '+round(base.y+dy-h)+') scale('+base.k+')" fill="#eee" stroke="#303735" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+tint+'</g></g>';
   result.stations.push({id:'decor-'+id,name:d.name,x:target[0],y:target[1],hit,actions:[act]});
   result.obstacles.push({id:'decor-'+id,box:[x-15,y-6,30,10]});
  }
  result.floorArt=result.art;
  result.art=result.mounted+result.floorArt;
  return result;
 }
 // Map construction kit. The same 3D vertices generate the roof and the two
 // visible faces, preventing cracks, detached walls and nonparallel projections.
 function mapLandmark(id){
  const p=(u,v,z=0)=>[round(50+(u-v)*.87),round(40+(u+v)*.40-z*.60)];
  const face=(points,fill,stroke='#4f5c55',sw=.9)=>poly(points.map(q=>p(...q)),fill,stroke,sw);
  const box=(u,v,w,d,h,z=0,colors=['#d8ded5','#aebbb0','#8c9c93'])=>{
   const a=[u,v,z],b=[u+w,v,z],c=[u+w,v+d,z],e=[u,v+d,z],top=q=>[q[0],q[1],q[2]+h];
   return face([e,c,top(c),top(e)],colors[1])+face([c,b,top(b),top(c)],colors[2])+face([top(a),top(b),top(c),top(e)],colors[0]);
  };
  const beam=(a,b,color='#53615a',width=2.5)=>'<path d="M'+xy(p(...a))+'L'+xy(p(...b))+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" fill="none"/>';
  const facade=(u,v,w,h,z,fill)=>face([[u,v,z],[u+w,v,z],[u+w,v,z+h],[u,v,z+h]],fill,'#596961',.65);
  const side=(u,v,d,h,z,fill)=>face([[u,v,z],[u,v+d,z],[u,v+d,z+h],[u,v,z+h]],fill,'#596961',.65);
  const tree=(u,v,h=12)=>{const [x,y]=p(u,v,h);return beam([u,v,0],[u,v,h],'#78826c',2)+'<ellipse cx="'+x+'" cy="'+y+'" rx="6" ry="7" fill="#809d80" stroke="#5d7e66" stroke-width=".8"/>'};
  let body=box(-25,-22,50,45,2,-2,['#dce4d8','#aebbb0','#9dac9f']);
  const roof=(u,v,w,d,h)=>{const ridge1=[u+w/2,v,h+10],ridge2=[u+w/2,v+d,h+10];return face([[u,v+d,h],[u+w,v+d,h],ridge2],'#ccd3c8')+face([[u,v,h],[u,v+d,h],ridge2,ridge1],'#a0b0a5')+face([ridge1,ridge2,[u+w,v+d,h],[u+w,v,h]],'#687b6e')};
  if(id==='garage'){
   body+=box(-17,-15,34,32,20,0,['#dce0d8','#acb9ae','#87998b'])+roof(-17,-15,34,32,20)+facade(-11,17,22,14,0,'#616e65');for(let z=3;z<14;z+=3)body+=beam([-11,17.1,z],[11,17.1,z],'#dce3d8',.8);body+=side(17,-8,9,7,9,'#e5e9dd');
  }else if(id==='iron'){
   body+=box(-20,-14,40,30,23,0,['#b7c8bc','#798b80','#64766d']);for(let i=0;i<4;i++)body+=facade(-17+i*9,16,6,9,9,'#e0e9dd');body+=facade(7,16,10,8,1,'#394d44')+box(8,-10,8,8,8,23,['#83958a','#637b6c','#52695c']);
  }else if(id==='street'){
   body+=box(-20,-18,40,36,1,0,['#8dac98','#688d77','#5d826a']);for(const [u,v] of [[-13,-11],[13,-11],[-13,11],[13,11]])body+=beam([u,v,1],[u,v,24],'#485e53',3);body+=beam([-13,-11,24],[13,-11,24])+beam([-13,11,24],[13,11,24])+beam([-13,-11,24],[-13,11,24]);body+=tree(-20,17,11);
  }else if(id==='box'){
   body+=box(-19,-18,38,36,4,0,['#d0b6a4','#9a8274','#80695d']);const corners=[[-16,-15],[16,-15],[16,15],[-16,15]];for(let i=0;i<4;i++)body+=beam([...corners[i],4],[...corners[i],25],'#4f6058',3);for(let z=10;z<=24;z+=7)for(let i=0;i<4;i++)body+=beam([...corners[i],z],[...corners[(i+1)%4],z],'#8a6e61',1.3);
  }else if(id==='underground'){
   body+=box(-19,-16,38,33,19,0,['#9faeaa','#768985','#596b67']);body+=facade(-13,17,26,17,0,'#394743');for(let z=2;z<14;z+=4)body+=beam([-10,17.1,z],[10,17.1,z],'#95a49a',1.2);body+=box(-18,-15,36,33,3,19,['#c0c9bd','#9aa79d','#82968b']);
  }else if(id==='recovery'){
   body+=box(-19,-15,38,30,14,0,['#e2ddce','#bdbaaa','#a3ac9c']);body+=box(-17,-13,34,26,2,14,['#f2eee0','#c7c7b5','#aeb8a9']);body+=facade(-15,15,12,10,2,'#91b5b1')+facade(1,15,14,10,2,'#91b5b1');body+=tree(21,17,12);
  }else if(id==='lab'){
   body+=box(-20,-16,40,32,24,0,['#dbe6df','#94b0ac','#73958f']);for(let i=0;i<3;i++){body+=facade(-16+i*11,16,8,17,3,'#c8dcd5');body+=side(20,-12+i*9,7,17,3,'#bcd5cc')}body+=box(-10,-8,20,16,2,24,['#7b9b8e','#718f80','#647f70']);
  }else if(id==='roof'){
   body+=box(-14,-14,28,28,39,0,['#d8e0d9','#93a8a0','#748e83']);for(let z=4;z<31;z+=8){body+=facade(-11,14,22,5,z,'#c9dbd2');body+=side(14,-11,22,5,z,'#b9d1c5')}body+=box(-12,-12,24,24,1,39,['#8eaa91','#6f917a','#54785f']);for(const [u,v] of [[-13,-13],[13,-13],[13,13],[-13,13]])body+=beam([u,v,40],[u,v,48],'#516e5c',1.6);body+=beam([-13,-13,48],[13,-13,48])+beam([13,-13,48],[13,13,48]);
  }else if(id==='beach'){
   body+=box(-23,-19,46,38,1,0,['#dcccaa','#b7ab8e','#9fada0']);body+=face([[7,-19,1],[23,-19,1],[23,19,1],[7,19,1]],'#9ebfc0','none');body+=tree(-16,-11,21);for(const [u,v] of [[-9,-3],[6,-3],[-9,12],[6,12]])body+=beam([u,v,1],[u,v,18],'#8b8874',1.8);body+=face([[-11,-5,18],[8,-5,18],[8,14,18],[-11,14,18]],'#f0e2c6');
  }else if(id==='mountain'){
   body+=face([[-24,-22,0],[-7,-22,31],[10,-22,0]],'#9caeaa')+face([[-7,-22,31],[11,-6,0],[10,-22,0]],'#7c9590');body+=face([[-13,-22,20],[-7,-22,31],[-1,-22,20]],'#f0f3ec','none');body+=box(-9,-5,24,21,15,0,['#c9c3aa','#ab9f85','#8d947c'])+roof(-9,-5,24,21,15)+facade(-3,16,9,10,0,'#4e6256');body+=tree(19,15,11);
  }else if(id==='olympus'){
   body+=box(-21,-18,42,36,4,0,['#deddd0','#c4c6b7','#a4b2a1']);for(const v of [-12,0,12])for(const u of [-15,15])body+=box(u-2,v-2,4,4,21,4,['#f0ede0','#d3cbbb','#b4b8aa']);body+=box(-20,-17,40,34,2,25,['#ebe8da','#c7cbbd','#abb8a6'])+roof(-20,-17,40,34,27);
  }else{
   const ring=(r,z)=>Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*r,Math.sin(i*Math.PI/12)*r,z]);
   const bottom=ring(24,0),top=ring(24,12),inner=ring(16,12);
   for(let i=0;i<24;i++){const j=(i+1)%24;if((bottom[i][0]+bottom[i][1]+bottom[j][0]+bottom[j][1])>0)body+=face([bottom[i],bottom[j],top[j],top[i]],i%2?'#9cad9e':'#889d90')}
   body+=face(top,'#cbd7c9')+face(inner,'#617e6e')+face(ring(12,12),'#93b49a');for(const [u,v] of [[-20,0],[0,-20],[20,0],[0,20]])body+=beam([u,v,12],[u,v,28],'#52695b',2.4);
  }
  return '<svg viewBox="0 0 100 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="50" cy="58" rx="43" ry="10" fill="#43594b" opacity=".14"/>'+body+'</svg>';
 }
 return {rooms,roomScenes,spacePlan,spaceShell,wallDecoration,spaceFurniture,hydrationArt,exerciseMat,specialtyRack,openAir,decor,decorGroups,decorStory,room,unlock,placed,place,pet,care,careActions,careCooldown,frame,roomShell,landmark,icon,furniture,stations,decorationPlacement,zones,obstacles,floorPoint};
});
