'use strict';
// Local cosmetic wardrobe. Does not read or mutate workout history.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLWardrobe=api})(typeof window==='undefined'?null:window,()=>{
 const HEROES=['kettlebell','plate','shaker','sneaker'];
 const names={
 kettlebell:['Чугун Classic','Кэп-тренер','Боксёр','Street Кэп','Спринтер','Old School','Детектив','Путешественник','DJ Кэп','Джентльмен','Iron Pro','Iron King'],
 plate:['Old School','Диск-тренер','Диск-боксёр','Street Disc','Спринтер','Ретро Диск','Детектив','Путешественник','DJ Disc','Джентльмен','Competition Pro','Король дисков'],
 shaker:['Classic Шейк','Шейк-тренер','Боксёр Шейк','Street Mix','Спринтер','Retro Mix','Шейк-детектив','Путешественник','DJ Mix','Джентльмен','Recovery Pro','Король Шейк'],
 sneaker:['Таймер Classic','Таймер-тренер','Боксёр Тайм','Street Time','Спринтер','Retro Time','Тайм-детектив','Путешественник','DJ Time','Джентльмен','Tempo Pro','Хранитель времени']};
 // All outfits preserve the original black & white illustration. A skin is a costume preset.
 const presets=[
 {},{head:'cap',eyes:'square',neck:'whistle',badge:'shield'},
 {head:'band',wrist:'wrap',neck:'towel',badge:'bolt'},
 {head:'bucket',eyes:'shade',neck:'chain',wrist:'watch'},
 {head:'visor',eyes:'sport',wrist:'watch',badge:'bolt'},
 {head:'beanie',eyes:'round',neck:'scarf',wrist:'wrap'},
 {head:'fedora',eyes:'square',neck:'tie',badge:'shield'},
 {head:'cowboy',neck:'bandana',back:'pack',eyes:'round'},
 {head:'phones',eyes:'shade',neck:'chain',badge:'star'},
 {head:'tophat',eyes:'round',neck:'bow',wrist:'cuff'},
 {head:'helmet',eyes:'sport',back:'pack',wrist:'watch',badge:'flame'},
 {head:'crown',neck:'sash',badge:'medal',wrist:'cuff'}];
 const skinReq=[0,1,3,6,9,12,16,24,32,40,60,'final'];
 const rarity=i=>i===11?'Легендарный':i>=8?'Эпический':i>=4?'Редкий':'Обычный';
 const skins=who=>(names[who]||[]).map((name,i)=>({id:'s'+i,name,req:skinReq[i],rarity:rarity(i),i,preset:presets[i]}));
 const slots=[
 {id:'head',name:'Головные уборы',items:[['auto','По образу',0],['none','Без убора',0],['band','Повязка',0],['cap','Кепка',1],['beanie','Шапка',3],['beret','Берет',4],['bucket','Панама',6],['phones','Наушники',6],['visor','Козырёк',12],['fedora','Федора',12],['cowboy','Ковбойская шляпа',18],['tophat','Цилиндр',24],['ushanka','Ушанка',32],['helmet','Шлем',40],['crown','Корона','final']]},
 {id:'eyes',name:'Очки',items:[['auto','По образу',0],['none','Без очков',0],['round','Круглые',1],['sport','Спортивные',3],['square','Квадратные',6],['shade','Тёмные',12],['aviator','Авиаторы',18],['mono','Монокль',24],['goggles','Гогглы',32]]},
 {id:'neck',name:'Одежда и аксессуары',items:[['auto','По образу',0],['none','Без аксессуара',0],['whistle','Свисток',0],['towel','Полотенце',3],['chain','Цепочка',6],['scarf','Шарф',6],['bandana','Бандана',9],['hood','Капюшон',10],['bow','Бабочка',12],['tie','Галстук',18],['bib','Нагрудник',24],['sash','Лента чемпиона','final']]},
 {id:'wrist',name:'Кисти',items:[['auto','По образу',0],['none','Без аксессуара',0],['wrap','Напульсники',0],['watch','Часы',3],['tape','Тейпы',6],['cuff','Манжеты',12],['bracelet','Браслеты',18],['straps','Лямки',24],['smartband','Фитнес-браслет',32]]},
 {id:'back',name:'Снаряжение',items:[['auto','По образу',0],['none','Без снаряжения',0],['pack','Рюкзак',6],['duffel','Спортивная сумка',12],['roller','Массажный ролик',18],['cape','Накидка','final']]},
 {id:'badge',name:'Значки',items:[['auto','По образу',0],['none','Без значка',0],['bolt','Молния',1],['star','Звезда',3],['shield','Щит',6],['dumbbell','Гантель',9],['flame','Огонь',12],['hourglass','Песочные часы',18],['medal','Медаль','final']]}
 ].map(s=>({...s,items:s.items.map(([id,name,req])=>({id,name,req}))}));
 const eligible=(req,progress={})=>req==='final'?Number(progress.finals)>0:Number(progress.credits||0)>=req;
 const defaultLook=()=>Object.fromEntries([['skin','s0'],...slots.map(s=>[s.id,'auto'])]);
 const normalize=(raw={},who,progress={})=>{
   const user=raw&&typeof raw==='object'?raw:{};const out=defaultLook();
   const skin=skins(who).find(s=>s.id===user.skin&&eligible(s.req,progress));if(skin)out.skin=skin.id;
   for(const slot of slots)out[slot.id]=slot.items.find(s=>s.id===user[slot.id]&&eligible(s.req,progress))?.id||'auto';
   return out;
 };
 const resolve=(look={},who)=>{
   const preset=skins(who).find(s=>s.id===look.skin)?.preset||{},out={skin:look.skin||'s0'};
   for(const slot of slots)out[slot.id]=look[slot.id]&&look[slot.id]!=='auto'?look[slot.id]:(preset[slot.id]||'none');
   return out;
 };
 const hasLook=v=>v&&(v.skin&&v.skin!=='s0'||slots.some(s=>v[s.id]&&v[s.id]!=='auto'&&v[s.id]!=='none'));
 const NS='http://www.w3.org/2000/svg';
 function el(doc,tag,attrs){const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n}
 function append(doc,parent,tag,attrs){const n=el(doc,tag,attrs);parent.append(n);return n}
 function svgFragment(doc,markup,parent,transform){const g=el(doc,'g',{transform:transform||'',stroke:'#161616','stroke-width':6,'stroke-linecap':'round','stroke-linejoin':'round',fill:'#ffffff'});const parsed=new DOMParser().parseFromString('<svg xmlns="'+NS+'">'+markup+'</svg>','image/svg+xml');for(const n of [...parsed.documentElement.children])g.append(doc.importNode(n,true));parent.append(g);return g}
 function bodyParts(svg,who){
   const path=(prefix)=>[...svg.querySelectorAll('path[d]')].find(x=>x.getAttribute('d').startsWith(prefix));
   if(who==='kettlebell')return {base:path('M252 135 C306'),trim:[path('M178 178 L157'),path('M314 151 C355')],accent:[],head:[247,138,1],badge:[335,307,.65]};
   if(who==='plate')return {base:svg.querySelector('circle[cx="240"][cy="214"][r="107"]'),trim:[svg.querySelector('circle[cx="260"][r="143"]'),svg.querySelector('circle[cx="240"][r="126"]')],accent:[svg.querySelector('circle[cx="240"][r="143"]')],head:[240,76,1],badge:[240,320,.68]};
   if(who==='shaker')return {base:path('M143 131 L355'),trim:[path('M320 137 L355'),path('M153 99 L167'),path('M208 47 Q218'),svg.querySelector('rect[x="134"][y="98"]')],accent:[path('M212 72 L210')],head:[250,69,.85],badge:[296,324,.6]};
   // Retain the old internal sneaker identity so existing possessions stay equipped.
   return {base:svg.querySelector('[data-timer-base]'),trim:[],accent:[],head:[245,81,1],badge:[321,312,.6]};
 }
 const headArt={
 beret:'<path d="M-57 11Q-72-9-56-26Q-34-49 14-45Q62-44 66-12Q68 7 47 15Z" fill="#777"/><path d="M-54 9Q0 21 51 9V23H-54Z" fill="#333"/><path d="M4-43l9-10" fill="none" stroke-width="6"/>',
 ushanka:'<path d="M-49 9Q-53-48 0-51Q53-48 49 9Z" fill="#aaa"/><path d="M-55-1H55V20H-55Z" fill="#555"/><path d="M-55 13L-70 48H-43L-33 13M55 13L70 48H43L33 13" fill="#777"/><path d="M-32-37l8 13M32-37l-8 13" fill="none" stroke-width="4"/>',
 band:'<path d="M-59 8Q0-8 59 8L55 26Q0 9-55 26Z" fill="#2b2b2b"/><path d="M48 23l24 12-8-22" fill="#2b2b2b"/>',
 cap:'<path d="M-57 9Q-53-48 5-49Q49-48 55 6Z" fill="#d9d9d9"/><path d="M-57 9Q9-2 72 8Q96 17 61 24L-38 21Z" fill="#777777"/><path d="M5-47v47" fill="none" stroke-width="3"/>',
 beanie:'<path d="M-54 9Q-55-41-6-49Q50-47 55 9Z" fill="#c8c8c8"/><rect x="-58" y="2" width="116" height="22" rx="8" fill="#525252"/><path d="M-36 6v14M-15 6v14M10 6v14M35 6v14" fill="none" stroke-width="3"/>',
 phones:'<path d="M-61 24V-6Q-61-65 0-65Q61-65 61-6V24" fill="none" stroke="#444444" stroke-width="12"/><rect x="-72" y="8" width="24" height="43" rx="8" fill="#777777"/><rect x="48" y="8" width="24" height="43" rx="8" fill="#777777"/>',
 visor:'<path d="M-54 1Q0-17 55 0L55 15H-54Z" fill="#bbbbbb"/><path d="M-38 16H76Q92 20 68 31L-40 29Z" fill="#eeeeee"/>',
 bucket:'<path d="M-39-45H39L50 5H-50Z" fill="#c6c6c6"/><path d="M-50 0Q0-8 50 0L72 25Q0 37-72 25Z" fill="#eee"/><path d="M-45 0h90" stroke-width="4"/>',
 fedora:'<path d="M-39 5L-28-38Q-17-48 0-35Q20-48 29-34L42 5Z" fill="#777"/><path d="M-48-2H48V12H-48Z" fill="#222"/><ellipse cy="15" rx="72" ry="12" fill="#999"/>',
 cowboy:'<path d="M-37 5L-31-34Q-10-47 0-24Q13-47 34-34L38 5Z" fill="#d0d0d0"/><path d="M-40 1h80v12h-80z" fill="#555"/><path d="M-80-3Q-53 22-38 7H38Q62 20 80-3Q67 36 0 29Q-67 36-80-3Z" fill="#eee"/>',
 tophat:'<path d="M-41 10L-35-55H35L41 10Z" fill="#353535"/><path d="M-39-4h78v14h-78z" fill="#d9d9d9"/><ellipse cy="14" rx="66" ry="12" fill="#424242"/>',
 helmet:'<path d="M-58 6Q-55-52 0-52Q55-52 58 6L34 16H-34Z" fill="#bcbcbc"/><path d="M-31-41Q-5-49 14-35M-9-44v30M18-41l-8 23M-60 8H60" fill="none" stroke-width="4"/>',
 crown:' <path d="M-53 18L-58-35 -22-12 0-48 22-12 58-35 53 18Z" fill="#d9d9d9"/><path d="M-52 10H52" fill="none" stroke="#ffffff" stroke-width="4"/><circle cy="-11" r="7" fill="#2b2b2b"/>'
 };
 const eyeArt={
 goggles:'<rect x="-71" y="-26" width="142" height="54" rx="25" fill="#444"/><ellipse cx="-34" rx="26" ry="19" fill="#eee"/><ellipse cx="34" rx="26" ry="19" fill="#eee"/><path d="M-50-8l20-4M18-8l20-4" stroke="#aaa" fill="none" stroke-width="4"/>',
 round:'<circle cx="-35" r="27" fill="none"/><circle cx="35" r="27" fill="none"/><path d="M-8 0H8M-62-4h-12M62-4h12" fill="none"/>',
 sport:'<path d="M-66-18Q0-27 66-18L58 17Q35 33 8 11H-8Q-35 33-58 17Z" fill="#e5e5e5" fill-opacity=".72"/><path d="M-49-9l25-5M20-12l28-3" stroke="#ffffff" stroke-width="4"/>',
 square:'<rect x="-64" y="-25" width="57" height="48" rx="8" fill="none"/><rect x="7" y="-25" width="57" height="48" rx="8" fill="none"/><path d="M-7-1H7" fill="none"/>',
 shade:'<path d="M-65-22H65L58 15Q35 29 9 10L0-2-9 10Q-35 29-58 15Z" fill="#3b3b3b"/><path d="M-51-13l23 0M18-13h23" stroke="#ffffff" stroke-width="4"/>',
 aviator:'<path d="M-68-15Q-45-24-9-14Q-5 16-33 24Q-56 22-68-15M68-15Q45-24 9-14Q5 16 33 24Q56 22 68-15" fill="#bcbcbc" fill-opacity=".72"/><path d="M-9-12H9M-10-5H10" fill="none" stroke-width="4"/>',
 mono:'<circle cx="35" r="29" fill="none"/><path d="M61 3Q75 40 56 60" fill="none" stroke-width="3"/>',
 gold:'<circle cx="-35" r="27" fill="none" stroke="#3b3b3b" stroke-width="8"/><circle cx="35" r="27" fill="none" stroke="#3b3b3b" stroke-width="8"/><path d="M-8 0H8" stroke="#3b3b3b" stroke-width="7"/>'
 };
 const badges={dumbbell:'<rect x="-29" y="-12" width="18" height="24" rx="4" fill="#555"/><rect x="11" y="-12" width="18" height="24" rx="4" fill="#555"/><path d="M-11 0H11" stroke-width="8"/>',hourglass:'<path d="M-20-23H20L14-9 4 0 14 9 20 23H-20L-14 9-4 0-14-9Z" fill="#ddd"/><path d="M-20-23h40M-20 23h40M-9-11h18M-10 15h20" stroke-width="3"/>',bolt:'<path d="M1-24L-19 4H-3L-9 24 20-7H4Z" fill="#d9d9d9"/>',star:'<path d="M0-23l7 15 17 2-13 12 4 17L0 15-15 23l4-17-13-12 17-2Z" fill="#d9d9d9"/>',shield:'<path d="M-20-18L0-24 20-18V3Q20 18 0 25Q-20 18-20 3Z" fill="#bcbcbc"/><path d="M-9 0l6 7 12-14" fill="none"/>',flame:'<path d="M0-25Q7-10 14-13Q27 8 10 21Q-12 31-20 10Q-25-3-6-15Q-9 2 0 2Z" fill="#ededed"/>',medal:'<path d="M-14-26l9 23h10l10-23M-14-26h8L0-12l6-14h9" fill="#2b2b2b"/><circle cy="9" r="16" fill="#d9d9d9"/><path d="M-5 10l4 4 7-10" fill="none" stroke-width="3"/>'};
 const neckArt={
 hood:'<path d="M-50-20Q0-8 50-20L58 17 20 34H-20L-58 17Z" fill="#555"/><path d="M-35-10Q0 10 35-10M-19 0l-4 22M19 0l4 22" stroke="#ddd" fill="none" stroke-width="4"/>',
 bib:'<path d="M-38-22H38V27H-38Z" fill="#eee"/><path d="M-29-22l-5-13M29-22l5-13" fill="none" stroke-width="4"/><text x="0" y="12" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="900" fill="#222" stroke="none">07</text>',
 whistle:'<path d="M-33-10Q0 28 33-10" fill="none" stroke-width="3"/><path d="M-4 12h24v13H-4Q-16 20-4 12Z" fill="#ccc"/><circle cx="2" cy="18" r="4" fill="none" stroke-width="2"/>',
 towel:'<path d="M-43-14Q0 10 43-14L54 37 31 44 26 10Q0 24-25 10L-29 44-53 37Z" fill="#eee"/><path d="M-48 29l17 4M32 33l17-4" stroke-width="3" fill="none"/>',
 chain:'<path d="M-46-10Q0 36 46-10" fill="none" stroke-width="7" stroke-dasharray="7 4"/><circle cy="28" r="9" fill="#d5d5d5"/>',
 scarf:'<path d="M-49-12Q0 2 49-12L44 6Q0 24-44 6Z" fill="#999"/><path d="M25 5l19 37 18-10L43-2Z" fill="#aaa"/><path d="M45 32l14-6" fill="none" stroke-width="3"/>',
 bandana:'<path d="M-48-12Q0 8 48-12L0 32Z" fill="#bbb"/><path d="M-18 7L0 22 17 7" fill="none" stroke-width="3"/>',
 bow:'<path d="M-38-16L-7-3H7L38-16V17L7 5H-7L-38 17Z" fill="#333"/><rect x="-7" y="-8" width="14" height="16" rx="3" fill="#ddd"/>',
 tie:'<path d="M-12-19L0-10 12-19 8-2 0 4-8-2Z" fill="#444"/><path d="M-5 3L-13 34 0 47 13 34 5 3Z" fill="#555"/>',
 sash:'<path d="M-52-23L-41-34 46 28 32 41Z" fill="#ccc"/><path d="M-44-25L39 26" stroke="#fff" fill="none" stroke-width="3"/>'
 };
 const wristArt={
 tape:'<rect x="-21" y="11" width="42" height="17" rx="3" fill="#eee"/><path d="M-17 13l10 13M-4 13l10 13M9 13l10 13" stroke="#666" fill="none" stroke-width="3"/>',
 smartband:'<rect x="-20" y="12" width="40" height="15" rx="5" fill="#555"/><rect x="-7" y="7" width="14" height="23" rx="4" fill="#222"/><path d="M-3 15h6M-3 20h6" stroke="#eee" stroke-width="2"/>',
 wrap:'<rect x="-20" y="12" width="40" height="13" rx="4" fill="#aaa"/><path d="M-17 16h34M-17 21h34" fill="none" stroke-width="2"/>',
 watch:'<rect x="-18" y="11" width="36" height="15" rx="4" fill="#888"/><circle cy="18" r="11" fill="#eee"/><path d="M0 12v6h6" fill="none" stroke-width="2"/>',
 cuff:'<rect x="-21" y="12" width="42" height="14" rx="3" fill="#eee"/><circle cx="12" cy="19" r="3" fill="#333" stroke-width="2"/>',
 bracelet:'<path d="M-20 15Q0 20 20 15L19 24Q0 29-19 24Z" fill="#aaa"/><path d="M-12 18v6M0 20v6M12 18v6" stroke-width="2"/>',
 straps:'<rect x="-21" y="10" width="42" height="16" rx="3" fill="#555"/><rect x="7" y="12" width="9" height="11" fill="#eee" stroke-width="2"/>'
 };
 const backArt={
 roller:'<g transform="rotate(-18)"><rect x="-15" y="-42" width="30" height="84" rx="12" fill="#777"/><ellipse cy="-31" rx="12" ry="8" fill="#ddd"/><path d="M-12-14h24M-12-4h24M-12 6h24M-12 16h24M-12 26h24" stroke="#eee" stroke-width="3"/></g>',
 pack:'<path d="M-31-13Q-32-37 0-37Q32-37 31-13L38 30Q0 45-38 30Z" fill="#aaa"/><rect x="-21" y="4" width="42" height="23" rx="7" fill="#ddd"/><path d="M-9-30Q0-49 9-30" fill="none"/>',
 duffel:'<rect x="-41" y="-9" width="82" height="39" rx="15" fill="#aaa"/><path d="M-23-9Q-14-35 0-35Q14-35 23-9M-13 0L-8 23M13 0L8 23" fill="none" stroke-width="4"/>',
 cape:'<path d="M-26-20Q0-8 26-20L45 42Q17 31 0 44Q-17 31-45 42Z" fill="#777"/><path d="M-13-5L-16 26M13-5L16 26" fill="none" stroke-width="3"/>'
 };
 function gearIcon(slot,id){
   let art='',transform='';
   if(id==='auto')art='<circle r="35" fill="none"/><path d="M-17 0l11 12 23-25" fill="none"/>';
   else if(slot==='head'){art=headArt[id]||'';transform='translate(0 13)'}
   else if(slot==='eyes')art=eyeArt[id]||'';
   else if(slot==='badge'){art=badges[id]||'';transform='scale(1.7)'}
   else if(slot==='neck')art=neckArt[id]||'';
   else if(slot==='wrist'){art=wristArt[id]||'';transform='translate(0 -29) scale(1.6)'}
   else if(slot==='back')art=backArt[id]||'';
   if(!art)art='<circle r="35" fill="none" stroke="#adadad" stroke-width="5"/><path d="M-25 25L25-25" stroke="#adadad" stroke-width="5"/>';
   return '<svg class="arcade-gear-icon" viewBox="-80 -76 160 152" aria-hidden="true" fill="#fff" stroke="#161616" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><g transform="'+transform+'">'+art+'</g></svg>';
 }
 // Distinct monochrome clothing silhouettes; no recolouring of the underlying body.
 // Anchored at its lower edge, leaving the face and both gripping hands intact.
 const outfitArt={
 s1:'<path d="M-104-26L-72-38-44-11H44L72-38 104-26 91 23Q0 42-91 23Z" fill="#ededed"/><path d="M-72-38L-52 2 -29 25M72-38L52 2 29 25" stroke="#333" stroke-width="9" fill="none"/><rect x="-35" y="-3" width="70" height="22" rx="4" fill="#222"/><text x="0" y="12" font-size="15" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" fill="#fff" stroke="none">COACH</text>',
 s2:'<path d="M-104-15Q0 1 104-15L98 20Q0 37-98 20Z" fill="#252525"/><path d="M-98-6Q0 10 98-6M-96 14Q0 29 96 14" stroke="#eee" stroke-width="4" fill="none"/><path d="M-29-12H29L38 4 25 21H-25L-38 4Z" fill="#eee"/><path d="M-15 0h30M-10 10h20" stroke-width="4"/>',
 s3:'<path d="M-109-35L-68-42-34-12-13 25H-95Z M109-35L68-42 34-12 13 25H95Z" fill="#303030"/><path d="M-70-34L-47-10-66-4M70-34L47-10 66-4M-13 6H13" stroke="#eee" stroke-width="5" fill="none"/><path d="M-87 5h31M56 5h31" stroke="#bbb" stroke-width="3"/>',
 s4:'<path d="M-102-24L-62-35-32-14H32L62-35 102-24 93 23Q0 36-93 23Z" fill="#3c3c3c"/><path d="M-81-19l21 39M-68-23l21 40M81-19L60 20M68-23L47 17" stroke="#f1f1f1" stroke-width="6"/><rect x="-28" y="-10" width="56" height="33" rx="4" fill="#fff"/><text x="0" y="13" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="25" fill="#222" stroke="none">01</text>',
 s5:'<path d="M-105-18L-73-34-48-15Q0 0 48-15L73-34 105-18 97 25Q0 42-97 25Z" fill="#ddd"/><path d="M-99-9Q0 7 99-9M-97 5Q0 21 97 5M-94 19Q0 35 94 19" fill="none" stroke="#424242" stroke-width="8"/><path d="M-47-15Q0 10 47-15" stroke="#f5f5f5" stroke-width="9" fill="none"/>',
 s6:'<path d="M-113-38L-71-41 -22-12 -4 30H-99Z M113-38L71-41 22-12 4 30H99Z" fill="#727272"/><path d="M-70-40L-44-10-61-4-32 19M70-40L44-10 61-4 32 19" stroke="#eee" stroke-width="5" fill="none"/><circle cx="-24" cy="12" r="4" fill="#222"/><circle cx="24" cy="12" r="4" fill="#222"/>',
 s7:'<path d="M-107-28L-78-42-48-20H48L78-42 107-28 97 29H-97Z" fill="#adadad"/><path d="M-87-32l24 58M87-32L63 26" stroke="#333" stroke-width="11"/><rect x="-52" y="0" width="36" height="24" rx="4" fill="#e2e2e2"/><rect x="16" y="0" width="36" height="24" rx="4" fill="#e2e2e2"/><path d="M-52 7h36M16 7h36" fill="none" stroke-width="4"/>',
 s8:'<path d="M-109-24L-65-37-35-10H35L65-37 109-24 93 24Q0 36-93 24Z" fill="#222"/><path d="M-29 12v-15l29-8v22M0-11l29-7v21" stroke="#fff" stroke-width="6" fill="none"/><circle cx="-36" cy="16" r="6" fill="#fff" stroke="none"/><circle cx="-7" cy="15" r="6" fill="#fff" stroke="none"/><circle cx="22" cy="7" r="6" fill="#fff" stroke="none"/>',
 s9:'<path d="M-108-34L-70-40-26-8 0 25 26-8 70-40 108-34 95 25Q0 38-95 25Z" fill="#292929"/><path d="M-33-19H33L0 29Z" fill="#fff"/><path d="M-70-40L-39-5-55 0-23 27M70-40L39-5 55 0 23 27" stroke="#ddd" fill="none" stroke-width="5"/><path d="M-20-10L0-4 20-10V5L0-1-20 5Z" fill="#222"/>',
 s10:'<path d="M-108-34L-75-45-36-25H36L75-45 108-34 96 26Q0 41-96 26Z" fill="#555"/><path d="M-91-22L-39 16M-91-5l32 24M91-22L39 16M91-5L59 19" stroke="#eee" fill="none" stroke-width="7"/><path d="M-28-2L0-13 28-2 20 24H-20Z" fill="#ddd"/><path d="M-9 5l7 7 14-14" stroke-width="4" fill="none"/>',
 s11:'<path d="M-109-35L-69-44 -37-20H37L69-44 109-35 96 27Q0 42-96 27Z" fill="#333"/><path d="M-102-29L-79-36 -39-10M102-29L79-36 39-10" stroke="#fff" fill="none" stroke-width="10"/><path d="M-43-19L-29-32 51 24 33 32Z" fill="#f3f3f3"/><path d="M0-10l5 8 10 1-7 7 2 10L0 11-10 16-8 6-15-1l10-1Z" fill="#ddd"/>'
 };
 const costumeAnchors={kettlebell:[247,318,.98,.85],plate:[240,301,.96,.8],shaker:[248,324,.72,.82],sneaker:[244,312,.91,.72]};
 const hatsTop={kettlebell:[247,42,1.2],plate:[240,80,1.2],shaker:[250,45,1.05],sneaker:[244,79,1.12]};
 const forehead={kettlebell:[247,149,1.22],plate:[240,94,1.25],shaker:[250,110,1.04],sneaker:[244,107,1.05]};
 function addCostume(doc,part,who,skin){
   const art=outfitArt[skin];if(!art)return;
   const [x,y,sx,sy]=costumeAnchors[who];
   svgFragment(doc,art,part.base.parentNode,'translate('+x+' '+y+') scale('+sx+' '+sy+')').setAttribute('data-outfit',skin);
 }
 function compose(text,who,look){
   const doc=new DOMParser().parseFromString(text,'image/svg+xml'),svg=doc.documentElement;
   if(svg.localName!=='svg'||doc.querySelector('parsererror'))return null;
   // This is a fixed same-origin asset, used only inside an image, not the DOM.
   const part=bodyParts(svg,who);if(!part.base)return null;
   look=resolve(look,who);
   const bodyGroup=part.base.parentNode;
   // Extra canvas over the silhouette keeps tall hats, hands and props within frame.
   if(hasLook(look)){svg.setAttribute('viewBox','-12 -44 524 548');svg.setAttribute('width','524');svg.setAttribute('height','548')}
   addCostume(doc,part,who,look.skin);
   if(headArt[look.head]){const [x,y,s]=(['band','visor','phones'].includes(look.head)?forehead:hatsTop)[who];svgFragment(doc,headArt[look.head],bodyGroup,'translate('+x+' '+y+') scale('+s+')')}
   if(badges[look.badge]){const [x,y,s]=part.badge;svgFragment(doc,badges[look.badge],bodyGroup,'translate('+x+' '+y+') scale('+Math.min(1,s*1.25)+')')}
   const anchors={kettlebell:{neck:[247,329,.95],back:[357,269,1.12]},plate:{neck:[240,322,.91],back:[358,257,1.04]},shaker:{neck:[248,332,.82],back:[342,272,.96]},sneaker:{neck:[244,312,.84],back:[363,263,.92]}}[who];
   if(neckArt[look.neck]){const [x,y,s]=anchors.neck;svgFragment(doc,neckArt[look.neck],bodyGroup,'translate('+x+' '+y+') scale('+s+')')}
   if(backArt[look.back]){const [x,y,s]=anchors.back;const g=svgFragment(doc,backArt[look.back],bodyGroup,'translate('+x+' '+y+') scale('+s+')');bodyGroup.insertBefore(g,part.base);}
   if(wristArt[look.wrist]){
     const hands=[...svg.querySelectorAll('g[transform]')].filter(g=>/rotate\([-\d.]+\) scale\(-?1 1\)/.test(g.getAttribute('transform'))&&[...g.children].some(e=>/^(M-23 13 Q-33|M-11 20 Q-27)/.test(e.getAttribute('d')||'')));
     for(const g of hands)svgFragment(doc,wristArt[look.wrist],g,'translate(0 7)');
     if(!hands.length&&who==='kettlebell'){svgFragment(doc,wristArt[look.wrist],bodyGroup,'translate(101 173) rotate(-30)');svgFragment(doc,wristArt[look.wrist],bodyGroup,'translate(421 174) rotate(25)')}
   }
   const glasses=eyeArt[look.eyes];
   if(glasses){
     const face=[...svg.querySelectorAll('g[transform]')].find(g=>{const m=g.getAttribute('transform').match(/^translate\((\d+) (\d+)\) scale\([\d.]+ [\d.]+\)$/);return m&&+m[1]>160&&+m[1]<300&&+m[2]>180&&+m[2]<310});
     if(face)svgFragment(doc,glasses,face,'scale(1.08)');
     else {const [x,y,sx,sy]={kettlebell:[245,241,1,1],plate:[240,222,1.3,1],shaker:[240,232,.88,.9],sneaker:[244,246,.94,.84]}[who];svgFragment(doc,glasses,bodyGroup,'translate('+x+' '+y+') scale('+sx+' '+sy+')')}
   }
   return new XMLSerializer().serializeToString(svg);
 }
 let pack=null;const artworks=new Map();
 function fetchPack(){
   if(!pack)pack=fetch('assets/arcade/vector.json?v=840').then(r=>{if(!r.ok)throw Error('artwork offline');return r.json()}).catch(e=>{pack=null;throw e});
   return pack;
 }
 async function image(who,pose,look){
   if(!HEROES.includes(who))return null;
   const key=JSON.stringify([who,pose,look]);if(artworks.has(key))return artworks.get(key);
   const p=fetchPack().then(all=>{const text=all[who]?.[pose];if(!text)return null;const result=compose(text,who,look);return result?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(result):null;}).catch(()=>null);
   artworks.set(key,p);p.then(v=>{if(!v&&artworks.get(key)===p)artworks.delete(key)});if(artworks.size>96)artworks.delete(artworks.keys().next().value);
   return p;
 }
 function hydrate(container){
   for(const node of container.querySelectorAll('[data-arcade-look]')){
     let look;try{look=JSON.parse(node.dataset.arcadeLook)}catch(_){continue}
     const who=node.dataset.arcadeWho,pose=node.dataset.arcadePose;
     image(who,pose,look).then(url=>{if(!url||!node.isConnected)return;const img=new Image();img.alt='';img.decoding='async';img.onload=()=>{if(node.isConnected){node.replaceChildren(img);node.classList.add('arcade-vector-ready')}};img.src=url});
   }
 }
 return {HEROES,skins,slots,eligible,normalize,defaultLook,resolve,hasLook,gearIcon,compose,image,hydrate};
});
