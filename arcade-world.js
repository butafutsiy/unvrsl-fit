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
 ['plant','Растение',0,'<path d="M-11 0H11L7 18Q0 22-7 18Z" fill="#b9bbbc"/><ellipse rx="11" ry="3" fill="#555"/><path d="M0 2V-22M0-7Q-20-20-14-5Q-10 1 0-7M0-13Q20-25 16-9Q8-4 0-13M0-19Q-8-30-10-20Q-5-13 0-19" fill="#888"/><path d="M-8 5L-5 16" stroke="#eee" stroke-width="1.5"/>'],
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
 ['towel','Полотенце',1,'<path d="M-20-10H16L20 12H-16Z" fill="#ccc"/><path d="M-12-10l4 22m4-22 4 22"/>','stretch'],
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
 function placed(raw={},id,credits){const current=room(id,credits);return Object.fromEntries(decorGroups.map(([slot])=>{const pick=decor.find(d=>d.slot===slot&&d.id===raw?.[current.id]?.[slot]&&unlock(d,credits));return [slot,pick?.id||'none']}))}
 function place(raw,id,slot,item,credits){const r=rooms.find(x=>x.id===id&&unlock(x,credits));if(!r||!decorGroups.some(x=>x[0]===slot))return raw||{};if(item!=='none'&&!decor.some(d=>d.id===item&&d.slot===slot&&unlock(d,credits)))return raw||{};return {...raw,[id]:{...placed(raw,id,credits),[slot]:item}}}
 function pet(raw={},now=Date.now()){const last=Math.min(now,Math.max(0,num(raw?.at,now))),hours=Math.max(0,now-last)/3600000;return {bond:Math.round(clamp(num(raw?.bond,10))),mood:Math.round(clamp(num(raw?.mood,80)+Math.min(hours,8)*2)),energy:Math.round(clamp(num(raw?.energy,82)+Math.min(hours,12)*4)),at:now,actionAt:Math.min(now,Math.max(0,num(raw?.actionAt,0)))}}
 const careCooldown=20000;
 const careActions={water:['Вода',8,3,12],nap:['Отдых',12,4,20],dance:['Играть',14,5,-4],wave:['Дать пять',8,3,0]};
 function care(raw,action,now=Date.now()){const p=pet(raw,now),a=careActions[action];if(!a||now-p.actionAt<careCooldown)return p;return {...p,mood:clamp(p.mood+a[1]),bond:clamp(p.bond+a[2]),energy:clamp(p.energy+a[3]),actionAt:now}}
 // Architectural materials keep the monochrome UNVRSL palette while making
 // each location recognizable without its label. Scene geometry stays stable.
 const materials={
 garage:['#d9dbdc','#f3f3f3','#b8bbbd','#d0d2d3','concrete'],
 iron:['#c0c2c3','#e5e5e6','#777a7c','#9a9c9e','rubber'],
 street:['#c9cacb','#e6e7e8','#a5a8aa','#b8babc','brick'],
 box:['#c5c6c7','#e4e5e6','#898b8d','#a9abad','rubber'],
 underground:['#989b9d','#c5c7c8','#686c6f','#9a9da0','brick'],
 recovery:['#e4e2df','#f7f5f2','#bdbbb8','#e1dfdc','wood'],
 lab:['#e5e7e8','#f8f8f8','#b9bec2','#e1e3e5','tile'],
 roof:['#d4d7da','#e9edef','#969da1','#bdc3c6','concrete'],
 beach:['#e8e5e0','#f4f3f0','#c3c0ba','#dedbd5','sand'],
 mountain:['#d0d4d6','#f0f2f3','#a7adb0','#c8cdd0','wood'],
 olympus:['#d3d4d5','#fafafa','#b9babc','#e6e6e7','tile'],
 arena:['#b8b9bb','#d8dadb','#777a7d','#a3a5a7','rubber']
 };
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
   '<path d="M12 65l144-38v70L12 135Z" fill="url(#'+tag+'-left)" stroke="#85888a" stroke-width="1"/><path d="M156 27l142 38v70L156 97Z" fill="url(#'+tag+'-right)" stroke="#85888a" stroke-width="1"/>'+
   '<path d="M12 65l144-38 142 38" stroke="#fdfdfd" stroke-width="2.5" fill="none"/><path d="M156 27v70" stroke="#808486" stroke-width="1.5"/>'+
   '<g clip-path="url(#'+tag+'-wall)">'+wallTexture+'</g><path d="M12 129l144-38 142 38v6L156 97 12 135Z" fill="#9ea1a3"/><path d="M12 129l144-38 142 38" fill="none" stroke="#e9e9ea" stroke-width="1"/>'+
   '<path d="M12 135l144-38 142 38-142 40Z" fill="url(#'+tag+'-floor)" stroke="#747779" stroke-width="1.2"/><g clip-path="url(#'+tag+'-ground)">'+texture+'<path d="M158 101l133 35-133 36-136-37Z" stroke="#fff" opacity=".25" fill="none"/></g>'+
   '<path d="M36 64l79-21 13 3-80 22Z" fill="#878b8d"/><path d="M39 64l77-20 9 2-77 21Z" fill="#fdfdfd"/><path d="M49 68l77-20" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><path d="M160 35l133 35" stroke="#fff" opacity=".7" stroke-width="1.5"/>';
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
 const frame=(id)=>'<g data-room-feature="'+id+'" transform="matrix(1 .268 0 1 166 43)" stroke-linecap="round" stroke-linejoin="round"><rect x="-2" y="-2" width="89" height="47" rx="1" fill="#777b7e" opacity=".27"/><rect width="85" height="43" fill="#ddd" stroke="#494b4d" stroke-width="2"/>'+(feature[id]||feature.garage)+'<rect width="85" height="43" fill="none" stroke="#505355" stroke-width="1.8"/><path d="M-1 43H86" stroke="#f5f5f5" stroke-width="1.3"/>'+(['street','roof','beach','mountain'].includes(id)?'<path d="M42 0V43" stroke="#575b5d" stroke-width="2"/><path d="M2 3H83" stroke="#fff" opacity=".65"/>':'')+'</g>';
 const icon=d=>'<svg viewBox="-25 -29 50 58" aria-hidden="true" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</svg>';
 function furniture(layout){return Object.entries(layout||{}).map(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?'<g data-world-decor="'+id+'" data-world-slot="'+slot+'"'+(slot==='wall'?'':' data-hq-depth="'+zones[slot].bottom+'"')+' transform="translate('+p.x+' '+p.y+') scale('+p.k+')" fill="#eee" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d.art+'</g>':''}).join('')}
 const decorActions={poster:'lookAround',clock:'lookAround',flag:'salute',neon:'dance',shelf:'polish',crest:'celebrate',plant:'lookAround',lamp:'lookAround',locker:'idle',speaker:'dance',vending:'water',statue:'celebrate',cushion:'nap',books:'floorSit',radio:'dance',game:'floorSit',camera:'wave',guitar:'dance',roller:'stretch',rope:'jumpingJack',ball:'gobletSquat',board:'balance',step:'stepUp',bag:'boxing'};
 function stations(layout){return Object.entries(layout||{}).flatMap(([slot,id])=>{const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return d&&p?[{id:'decor-'+id,name:d.name,x:p.target[0],y:p.target[1],hit:p.hit,actions:[d.action||decorActions[id]]}]:[]})}
 // Floor is a convex diamond; keep the feet inside with a margin.
 function obstacles(layout){return Object.entries(layout||{}).flatMap(([slot,id])=>{if(slot==='wall')return [];const d=decor.find(x=>x.id===id&&x.slot===slot),p=decorationPlacement(d);return p?[{id:'decor-'+id,box:[p.hit[0]-1,p.hit[1]+p.hit[3]-5,p.hit[2]+2,6]}]:[]})}
 function floorPoint(x,y){x=Math.max(42,Math.min(270,num(x,156)));const side=Math.abs(x-156)*40/144;const lo=100+side,hi=170-side;return [x,Math.max(lo,Math.min(hi,num(y,145)))]}
 return {rooms,decor,decorGroups,room,unlock,placed,place,pet,care,careActions,careCooldown,frame,roomShell,icon,furniture,stations,decorationPlacement,zones,obstacles,floorPoint};
});
