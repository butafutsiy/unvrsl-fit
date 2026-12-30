'use strict';
(()=>{
 const W=window,D=document,A=W.UNVRSLArcadeDomain;
 if(!A||W.UNVRSLArcade)return;
 const S=()=>W.st||{}, user=()=>String(W.cloud?.user?.id||S().accountOwnerId||'local');
 const trainer=()=>!!W.unvrslTrainerMode?.();
 const isClient=()=>!!W.cloud?.user&&!trainer();
 const safeAccount=()=>!W.cloud?.user||!S().accountOwnerId||String(S().accountOwnerId)===String(W.cloud.user.id);
 const key=()=> 'unvrsl-arcade-ui-v1:'+encodeURIComponent(user());
 const memory=new Map();
 const read=()=>{try{return JSON.parse(localStorage.getItem(key())||'null')||memory.get(key())||{mode:'classic',programs:{}}}catch(_){return memory.get(key())||{mode:'classic',programs:{}}}};
 function write(next){memory.set(key(),next);try{localStorage.setItem(key(),JSON.stringify(next))}catch(_){}}
 const mode=()=>read().mode==='arcade'?'arcade':'classic';
 const gameMemory=new Map(),gameKey=()=> 'unvrsl-arcade-ledger-v2:'+encodeURIComponent(user());
 const blankGame=()=>({version:2,tracks:{},receipt:null});
 function game(){try{const v=JSON.parse(localStorage.getItem(gameKey())||'null');return v?.version===2?v:gameMemory.get(gameKey())||blankGame()}catch(_){return gameMemory.get(gameKey())||blankGame()}}
 function saveGame(next){gameMemory.set(gameKey(),next);try{localStorage.setItem(gameKey(),JSON.stringify(next));return true}catch(_){return false}}
 const trackKey=p=>encodeURIComponent(p.key);
 const trackFor=(p,ledger=game())=>ledger.tracks?.[trackKey(p)]||{records:[],closedWeeks:[]};
 function storeTrack(p,value,ledger=game()){
   return saveGame({...ledger,tracks:{...(ledger.tracks||{}),[trackKey(p)]:value}})
 }
 function reconcileReceipt(id=null){
   if(!safeAccount()||!W.cloud?.user)return false;
   const ledger=game(),receipt=ledger.receipt;if(!receipt||receipt.owner!==user()||id&&String(id)!==receipt.sessionId)return false;
   if(String(S().current?.id||'')===receipt.sessionId)return false;
   const session=(S().sessions||[]).find(x=>String(x.id)===receipt.sessionId);
   if(!session)return false;
   const record=A.completedArcadeRecord(receipt,session,{owner:user(),domain:W.WorkoutDomain,registry:reg()});
   if(!record)return false;
   const k=encodeURIComponent(receipt.planKey),track=ledger.tracks?.[k]||{records:[],closedWeeks:[]};
   const records=(track.records||[]).filter(r=>r.weekNumber!==record.weekNumber||r.dayId!==record.dayId);
   records.push(record);
   const ok=saveGame({...ledger,receipt:null,tracks:{...(ledger.tracks||{}),[k]:{...track,records}}});
   if(!ok)W.toast?.('Аркада: локальное сохранение недоступно. Тренировка сохранена в обычной истории.');
   return true
 }

 function reconcileChallengeReceipt(id=null){
   if(!safeAccount()||!W.cloud?.user)return false;
   const ledger=game(),receipt=ledger.challengeReceipt;
   if(!receipt||receipt.owner!==user()||receipt.kind!=='challenge-free'||!knownChallenge(receipt.challengeId)||id&&String(id)!==receipt.sessionId)return false;
   if(String(S().current?.id||'')===receipt.sessionId)return false;
   const session=(S().sessions||[]).find(x=>String(x.id)===receipt.sessionId);
   if(!session)return false;
   const record=A.completedArcadeRecord({...receipt,kind:'program'},session,{owner:user(),domain:W.WorkoutDomain,registry:reg()});
   if(!record||!A.validHero(record.hero))return false;
   const preset=receipt.challengeId.startsWith('preset:')?W.UNVRSLArcadePresets?.byId(receipt.challengeId.slice(7)):null;
   if(preset&&!W.UNVRSLArcadePresets.completed(preset,session,W.WorkoutDomain,reg())){
     saveGame({...ledger,challengeReceipt:null});
     W.toast?.('Тренировка сохранена. Испытание пока не завершено, награда не открыта.');
     return true
   }
   const records=Array.isArray(ledger.challengeRecords)?ledger.challengeRecords:[];
   // Each distinct challenge earns its badge once per starting hero.
   const seen=records.some(r=>r.sessionId===record.sessionId||r.hero===record.hero&&r.challengeId===receipt.challengeId);
   const ok=saveGame({...ledger,challengeReceipt:null,challengeRecords:seen?records:[...records,{...record,challengeId:receipt.challengeId,...(preset?{presetCompleted:true}:{})}]});
   if(!ok)W.toast?.('Испытание: локальное сохранение недоступно. Тренировка сохранена в обычной истории.');
   return true;
 }
 function knownChallenge(id){return id==='free'||typeof id==='string'&&id.startsWith('preset:')&&!!W.UNVRSLArcadePresets?.byId(id.slice(7))}
 function challengeDraftAllowed(ticket){
   return !!ticket&&ticket.kind==='challenge-free'&&knownChallenge(ticket.challengeId)&&A.validHero(ticket.hero)&&ticket.owner===user()&&!!W.cloud?.user&&safeAccount()&&mode()==='arcade'&&!S().current&&Date.now()-Number(ticket.at||0)<20*60*1000;
 }

 const es=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const routines=()=>{try{return typeof ROUTINES!=='undefined'?ROUTINES:W.UNVRSL_ROUTINES||[]}catch(_){return W.UNVRSL_ROUTINES||[]}};
 const today=()=>typeof W.iso==='function'?W.iso():new Date().toLocaleDateString('sv-SE');
 const reg=()=>{try{return typeof workoutRegistry!=='undefined'?workoutRegistry:W.WorkoutDomain.registry(W.UNVRSL_EXERCISES||[])}catch(_){return undefined}};
 const eligible=p=>p&&p.id&&!p.archived&&!p.isFreeWorkout&&!p.isClientFreeWorkout&&!W.unvrslIsDeletedProgram?.(p)&&p.intakeDraft?.status!=='review';
 const BUILTIN='__builtin_cycle__';
 const ui={owner:null,view:'week',viewWeek:null,summary:null,wardrobe:'poses',gearSlot:'head',challengeFilter:'Все',skinGroup:'Классика',decorOpen:false,decorSlot:null,moveDecor:null};
 function refreshOwner(){if(ui.owner!==user()){ui.owner=user();ui.view='week';ui.viewWeek=null;ui.summary=null;ui.wardrobe='poses';ui.gearSlot='head';ui.challengeFilter='Все';ui.skinGroup='Классика';ui.decorOpen=false;ui.decorSlot=null;ui.moveDecor=null}}
 function programs(){
   if(!safeAccount()||!W.cloud?.user)return [];
   if(isClient()){
     // Reuse the exact current authenticated assignment picker. Never inspect
     // stale remote assignments, client history belonging to another account,
     // or show trainer-local programs to a client.
     if(W.__unvrslClientRuntimeUserIdV519!==user())return [];
     return (W.unvrslArcadeClientPrograms?.()||[]).filter(x=>eligible(x.p)).map(x=>({
       key:x.key,p:x.p,kind:x.kind==='remote'?'remote':'program',
       plan:A.normalizeProgram(x.p,x.kind==='remote'?'remote':'program',x.p?.snapshot?.routines||[])
     })).filter(x=>x.plan?.weeks.length);
   }
   if(!trainer())return [];
   const ps=(S().programs||[]).filter(p=>eligible(p)&&!p.assignedUserId&&!p.clientId&&(!p.ownerUserId||String(p.ownerUserId)===user())&&Array.isArray(p.weeks)&&p.weeks.length)
     .map(p=>({key:String(p.id),p,kind:'program',plan:A.normalizeProgram(p)}));
   if(!S().builtinProgramHidden&&routines().length){
     const p={id:BUILTIN,name:W.unvrslBuiltInProgramName?.()||S().builtinProgramName||'Встроенный цикл'};
     ps.unshift({key:BUILTIN,p,kind:'builtin',plan:A.normalizeProgram(p,'builtin',routines())})
   }
   return ps.filter(x=>x.plan?.weeks.length);
 }
 function selected(){
   const ps=programs(),selectedKey=isClient()?S().clientPrimaryProgramKey:S().primaryProgramId;
   return ps.find(x=>x.key===String(selectedKey||''))||ps[0]||null
 }
 function model(){
   refreshOwner();reconcileReceipt();reconcileChallengeReceipt();const p=selected();if(!p)return null;
   // Old Classic progress, previous v825 projection, dates and start week are
   // never imported: on this device the first Arcade campaign starts at W1.
   const track=trackFor(p),result=A.deriveLocal(p.plan,trackFor(p),{today:today()});
   if(result){result.entry=p;result.cycle=Number(track.cycle)||1;if(result.finished&&!track.victory)storeTrack(p,{...track,victory:true,victoryHero:A.weekWinner(result.week)});return result}return null;
 }
 const glyph={check:'M5 12l4 4L19 6',play:'M8 5l12 7-12 7z',lock:'M6 11h12v10H6z M8 11V7a4 4 0 018 0v4',trophy:'M6 3h12v8q0 6-6 6t-6-6z M6 5H2v4q0 4 4 4 M18 5h4v4q0 4-4 4 M12 17v4 M7 21h10',boss:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M13 6l-4 7h4l-2 5 5-7h-4z',arrow:'M4 12h16 M14 6l6 6-6 6',back:'M20 12H4 M10 6l-6 6 6 6'};
 const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[k]+'"/></svg>';
 // Four transparent PNG atlases (14 poses per character). Each tile has
 // the same 320px canvas; CSS only changes background position, no network fetch
 // or animation work during a pose change.
 const poses=Object.freeze({"kettlebell":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","lift","squat","coach","stretch","medal","encourage"],"plate":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","roll","spotter","cheer","balance","record","highfive"],"shaker":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","water","protein","meal","sleep","checklist","refill"],"sneaker":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","sprint","jump","warmup","finish","cooldown","laces"]});
 const rotation=(week,choices,salt=0)=>choices[(Number(week||0)+Number(String(today()).slice(-2)||0)+salt)%choices.length];
 function mascot(who,state,cls='',look=null,vector=false){
   const states=poses[who];if(!states)return '';
   const i=Math.max(0,states.indexOf(state)),x=(i%4)*100/3,y=Math.floor(i/4)*100/3;
   const custom=(W.UNVRSLWardrobe?.hasLook(look)||vector&&look)?' data-arcade-look="'+es(JSON.stringify(look))+'" data-arcade-who="'+who+'" data-arcade-pose="'+states[i]+'"':'';
   const atlas=who==='sneaker'?'assets/arcade/sneaker.png?v=840':'assets/arcade/'+who+'.png?v=831';
   return '<span class="arcade-mascot '+cls+'" aria-hidden="true"'+custom+' style="background-image:url('+atlas+');background-position:'+x+'% '+y+'%"></span>';
 }

 const heroNames={kettlebell:'Гиря',plate:'Блин',shaker:'Шейкер',sneaker:'Секундомер'};
 const heroTitles=['Новичок','В деле','Боец','Ветеран','Элита','Мастер','Легенда','Титан'];
 const heroPoses={kettlebell:['normal','ready','lift','squat','coach','stretch','medal','encourage'],plate:['normal','ready','roll','spotter','balance','record','highfive','cheer'],shaker:['normal','ready','water','protein','meal','sleep','refill','checklist'],sneaker:['normal','ready','sprint','jump','warmup','finish','cooldown','laces']};
 const poseNames={normal:'Стартовая',ready:'Готов к делу',lift:'Подъём',squat:'Присед',coach:'Тренер',stretch:'Растяжка',medal:'Медаль',roll:'В движении',spotter:'Страховщик',balance:'Баланс',record:'Рекорд',highfive:'Дай пять',water:'Вода',protein:'Протеин',meal:'Перекус',sleep:'Отдых',refill:'Пополнение',sprint:'Рывок',jump:'Прыжок',warmup:'Разминка',finish:'Финиш',cooldown:'Заминка',encourage:'Поддержка',cheer:'Мегафон',checklist:'План готов',laces:'Ремешок',trophy:'Кубок'};
 const requirements=[0,1,3,6,12,24,40,60];
 const creditsLabel=n=>n+' '+(n%100>=11&&n%100<=14?'тренировок':n%10===1?'тренировка':n%10>=2&&n%10<=4?'тренировки':'тренировок');
 function heroInfo(m,override=null){
   const pref=read(),who=A.validHero(override)?override:A.validHero(pref.hero)?pref.hero:'kettlebell',progress=A.characterProgress(game(),who);
   const unlocked=heroPoses[who].slice(0,progress.level);if(progress.finals>0)unlocked.push('trophy');
   const look=W.UNVRSLWardrobe?.normalize(pref.looks?.[who],who,progress)||null,chosenPose=pref.heroPoses?.[who]??(who===pref.hero?pref.heroPose:null);
   return {who,progress,unlocked,look,pose:unlocked.includes(chosenPose)?chosenPose:unlocked.at(-1)};
 }
 function heroCard(m){
   const h=heroInfo(m),p=h.progress,g=A.gymProgress(game(),m),r=worldRoom(g);
   return '<section class="arcade-card arcade-gym-preview arcade-hq-preview arcade-hero-status">'+act('hero','<span class="arcade-gym-thumb arcade-hq-thumb">'+gymScene(g,false,r,world()?.placed(read().worldDecor,r?.id,g.credits))+mascot(h.who,h.pose,'arcade-hq-mini',h.look,true)+'</span><span class="arcade-gym-copy"><small>ШТАБ · ЗАЛ '+(r?r.index+1:1)+'/12</small><b>'+heroNames[h.who]+' · '+heroTitles[p.level-1]+'</b><span>'+es('LVL '+p.level+' · Лично '+p.personal+' · '+g.current.name)+'</span></span><span class="arcade-gym-arrow">›</span>','arcade-gym-button')+'</section>';
 }
 const world=()=>W.UNVRSLArcadeWorld;
 const worldRoom=g=>world()?.room(read().worldRoom,g.credits);
 const zoneKey=(id,zone)=>id+'::'+zone;
 const customPlacement=(id,zone)=>read().worldPlacement?.[zoneKey(id,zone)]||{};
 const selectedZone=r=>world()?.roomScenes(r?.id).find(x=>x.id===read().worldZones?.[r?.id])?.id||'main';
 function worldPreview(m){
   const g=A.gymProgress(game(),m),v=world(),r=worldRoom(g);if(!v||!r)return '';
   return '<section class="arcade-card arcade-world-preview">'+act('world','<span class="arcade-world-emblem">'+miniRoom(r)+'</span><span class="arcade-gym-copy"><small>UNVRSL CITY · '+v.rooms.filter(x=>v.unlock(x,g.credits)).length+'/12</small><b>Карта мира</b><span>'+es(r.name)+' · Переход между залами</span></span><span class="arcade-gym-arrow">›</span>','arcade-gym-button')+'</section>';
 }
 function miniRoom(r){return world().landmark(r.id)}
 function cityMap(v,g,r){
   const points=[[57,53],[178,45],[299,70],[285,161],[165,144],[51,181],[64,265],[179,251],[298,276],[283,374],[171,360],[56,387]];
   const road=points.map((p,i)=>{if(!i)return 'M'+p.join(' ');const prev=points[i-1],m=(prev[0]+p[0])/2;return 'C'+m+' '+prev[1]+' '+m+' '+p[1]+' '+p.join(' ')}); 
   const opened=v.rooms.filter(x=>v.unlock(x,g.credits)).length;
   // Layered city scenery: little blocks, parks, waterfront and mountains
   // remain behind the actual interactive destinations.
   const trees=Array.from({length:76},(_,i)=>{const x=(i*67+23)%350+5,y=(i*43+17)%410+8;return points.some(p=>Math.abs(p[0]-x)<41&&Math.abs(p[1]-y)<35)||y>194&&y<230?'':'<g transform="translate('+x+' '+y+')"><ellipse cy="3" rx="5" ry="2" fill="#62746b" opacity=".16"/><path d="M0 5V-2" stroke="#828d80" stroke-width="1"/><circle cy="-3" r="'+(3+i%3)+'" fill="'+['#a0b29f','#859b87','#b5c3a9'][i%3]+'"/><circle cx="-1" cy="-4" r="1.5" fill="#dbe4d5" opacity=".65"/></g>'}).join('');
   const block=(x,y,w,h)=>'<g transform="translate('+x+' '+y+')"><path d="M0 0L'+w+' -5L'+(w+11)+' 1L11 6Z" fill="#e1e4dc" stroke="#a2aaa0" stroke-width=".6"/><path d="M0 0L11 6V'+(6+h)+'L0 '+h+'Z" fill="#aeb9ac"/><path d="M11 6L'+(w+11)+' 1V'+(1+h)+'L11 '+(6+h)+'Z" fill="#bec6ba"/><path d="M14 '+(h/2+5)+'l'+(w-5)+' -4" stroke="#f1f3ea" stroke-width="1"/></g>';
   const blocks=[[102,18,22,10],[120,29,11,7],[227,14,20,11],[244,25,11,8],[102,111,20,10],[116,121,13,9],[222,114,22,12],[238,128,12,8],[121,311,21,10],[139,323,11,7],[221,319,17,10]].map(p=>block(...p)).join('');
   const terrain='<rect width="360" height="438" fill="#e5e9e3"/><path d="M0 0H360V112Q304 117 261 92T140 101T0 111Z" fill="#d4d8d2"/><path d="M0 112Q68 77 136 111T264 108T360 127V212Q283 187 222 208T104 192T0 209Z" fill="#dce0db"/><path d="M0 223Q92 194 155 223T260 216T360 222V337Q303 320 242 340T118 325T0 348Z" fill="#d5e0d7"/><path d="M0 350Q53 324 122 355T238 346T360 340V438H0Z" fill="#dce0d9"/>'+
   '<path d="M0 22L96 0H143L100 19 89 103 0 135M215 0L232 96 360 112M0 112L114 95 234 109 360 92M105 102L118 196M228 107L214 199" fill="none" stroke="#f8f8f2" stroke-width="4"/><path d="M0 22L96 0M89 103 0 135M0 112L114 95 234 109 360 92" fill="none" stroke="#bac4bc" stroke-width=".7"/>'+
   '<path d="M0 146Q20 118 39 139T76 129L86 165 0 191Z" fill="#bacab4" opacity=".6"/><path d="M102 240Q122 218 151 234L139 303 91 318Z" fill="#bdcdb8" opacity=".7"/><path d="M216 259Q238 224 279 230L263 303 218 315Z" fill="#b5c8b7" opacity=".62"/>'+
   '<path d="M-15 218Q70 187 139 216T256 218T375 207" stroke="#a9c1c3" stroke-width="24" fill="none"/><path d="M-15 218Q70 187 139 216T256 218T375 207" stroke="#d4e4e1" stroke-width="1.8" fill="none"/><path d="M25 214l17-4m53-2 15 3m105 12 21-1m60-10 19-4" stroke="#e0eae5" stroke-width="1" stroke-linecap="round"/>'+
   '<path d="M334 224Q312 280 340 333L360 345V215Z" fill="#aec5c7"/><path d="M334 235Q316 284 340 333" stroke="#f6f2e6" stroke-width="8" fill="none"/><path d="M350 254q-8 12-4 23m5 17 7 11" stroke="#e9f1ea" stroke-width="1.5" fill="none"/>'+
   '<path d="M0 438 29 401 53 425 79 390 120 438M232 438 275 395 294 418 323 384 360 438" fill="#b2c0ba"/><path d="M22 410 29 401 38 411 30 408ZM65 409 79 390 91 406 79 400ZM264 408 275 395 286 407 275 403ZM310 399 323 384 336 403 324 395Z" fill="#f3f5ef"/>';
   const route=road.join(' '),openRoute=road.slice(0,opened).join(' ');
   const base='<svg viewBox="0 0 360 438" aria-hidden="true">'+terrain+blocks+trees+
     '<path d="M52 194Q61 211 59 239" stroke="#6c827e" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M52 194Q61 211 59 239" stroke="#ccd4c9" stroke-width="12" stroke-linecap="round" fill="none"/>'+
     '<path d="'+route+'" stroke="#b6beb7" stroke-width="11" stroke-linecap="round" fill="none"/><path d="'+route+'" stroke="#f8f8f3" stroke-width="7" stroke-linecap="round" fill="none"/><path d="'+route+'" stroke="#9ba6a0" stroke-dasharray="2 5" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="'+openRoute+'" stroke="#536c5c" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
   return '<div class="arcade-city-plan" role="group" aria-label="Интерактивная карта UNVRSL CITY">'+base+v.rooms.map((x,i)=>{const [px,py]=points[i],open=v.unlock(x,g.credits),current=x.id===r.id;return act('visit-map-room','<span class="arcade-city-landmark">'+v.landmark(x.id)+'</span><span class="arcade-city-label">'+es(x.name)+'</span><span class="arcade-city-status">'+(current?'Вы здесь':open?'✓':i===opened?icon('lock')+' '+Math.max(0,x.at-g.credits):icon('lock'))+'</span>','arcade-city-pin'+(current?' chosen':'')+(!open?' locked':'')+(i===opened?' next-room':''),'data-map-room="'+x.id+'" aria-label="'+es(x.name+(open?'':' · закрыто'))+'" style="left:'+(px/360*100)+'%;top:'+(py/438*100)+'%"'+(!open?' disabled':''))}).join('')+'</div>';
 }
 function worldMarkup(m){
   const v=world(),g=A.gymProgress(game(),m),r=worldRoom(g);
   if(!v||!r)return '';
   const unlocked=v.rooms.filter(x=>v.unlock(x,g.credits)).length,next=v.rooms.find(x=>!v.unlock(x,g.credits));
   const cards=v.rooms.map(x=>{const open=v.unlock(x,g.credits),current=x.id===r.id;return act('visit-room','<span class="arcade-world-art">'+gymScene({level:open?g.level:Math.max(1, g.stages.filter(st=>st.at<=x.at).length),finals:0},false,x,null)+'</span><span class="arcade-world-room-name"><b>'+es(x.name)+'</b></span><small>'+es(current?'Вы здесь':open?'Посетить':creditsLabel(x.at))+' · '+v.roomScenes(x.id).length+' пом.</small><span class="arcade-world-node">'+icon(current?'check':open?'arrow':'lock')+'</span>','arcade-world-room'+(current?' chosen':'')+(!open?' locked':'')+(x.id===next?.id?' next-room':''),'data-world-room="'+x.id+'" aria-label="'+es(x.name+' · '+x.description)+'" aria-pressed="'+current+'"'+(!open?' disabled':''))});
   const districts=['Базовый район','Городской район','Новые горизонты','Лига чемпионов'];
   return '<div class="arcade-week-header">'+act('hero',icon('back')+' Штаб','arcade-link')+'<b>Карта мира</b></div><section class="arcade-card arcade-world-header"><h2>UNVRSL CITY</h2><div class="arcade-world-summary"><b>'+unlocked+' / 12 залов</b><span>'+es(r.name)+'</span></div>'+progress(unlocked,12)+(next?'<span>Следующий: '+es(next.name)+' · ещё '+creditsLabel(next.at-g.credits)+'</span>':'<span>Все районы открыты</span>')+'</section>'+cityMap(v,g,r)+'<div class="arcade-world-map" aria-label="Маршрут по городу">'+districts.map((title,i)=>'<section class="arcade-world-district district-'+i+'"><h3>'+title+'</h3><div class="arcade-world-district-route">'+cards.slice(i*3,i*3+3).join('')+'</div></section>').join('')+'</div>';
 }
 function activityStatus(){return '<div class="arcade-activity-status"><span class="arcade-activity-dot"></span><span data-hq-activity aria-live="polite">В зале</span><small>Нажми на тренажёр</small></div>'}
 function decorEditor(g,r,zone="main"){
   const v=world();if(!v||!r)return '';
   const layout=v.placed(read().worldDecor,r.id,g.credits,zone),groups=v.decorGroups.map(([slot,label])=>{
     const items=v.decor.filter(d=>d.slot===slot);
     return '<details class="arcade-decor-group"'+(ui.decorSlot===slot?' open':'')+'><summary>'+es(label)+' · '+es(items.find(d=>d.id===layout[slot])?.name||'Пусто')+'</summary><div class="arcade-decor-grid">'+act('place-decor','<span class="arcade-decor-empty">×</span><b>Убрать</b>','arcade-decor-item'+(layout[slot]==='none'?' chosen':''),'data-decor-slot="'+slot+'" data-decor-id="none"')+items.map(d=>{const open=v.unlock(d,g.credits),selected=layout[slot]===d.id;return act('place-decor',v.icon(d)+'<b>'+es(d.name)+'</b><small>'+es(open?selected?'Установлено':'Поставить':creditsLabel(d.at))+'</small>','arcade-decor-item'+(selected?' chosen':'')+(!open?' locked':''),'data-decor-slot="'+slot+'" data-decor-id="'+d.id+'"'+(!open?' disabled':''))}).join('')+'</div></details>';
   }).join('');
   return '<details class="arcade-hq-upgrades"'+(ui.decorOpen?' open':'')+' data-world-editor><summary>Обстановка · '+Object.values(layout).filter(x=>x!=='none').length+' / 4 · '+v.decor.filter(x=>v.unlock(x,g.credits)).length+' / '+v.decor.length+' предметов</summary>'+groups+'</details>';
 }
 const heroRoles={kettlebell:'Сила и техника',plate:'Стратегия и прогресс',shaker:'Отдых и восстановление',sneaker:'Темп и отдых'};
 // Gym scenery is composed from fixed monochrome vector layers. Unlocking a
 // stage changes only the visible equipment, never the active workout.
 function gymScene(g,interactive=false,r=null,layout=null,zone='main',editing=null){
   const l=g.level,parts=[],v=world(),G=W.UNVRSLGymLife,plan=v.spacePlan(r?.id||'garage',zone,layout?customPlacement(r?.id||'garage',zone):{}),outdoor=plan.outdoor,theme=plan.theme;parts.push(G?.waterStationArt()||'');
   const layer=(n,svg)=>{if(l>=n)parts.push(svg)};
   // Symmetrical floor-aligned mat. All four edges follow the room's
   // ±40/144 isometric slopes; a thin inset and muted fill keep it light.
   layer(1,'<g data-gym-mat="true"'+(l>=3?' transform="translate(58 17) scale(.78 .98)"':'')+'><path d="M142 140L191 126 222 135 173 149Z" fill="#454b4d" stroke="#363b3d" stroke-width="1.1" stroke-linejoin="round"/><path d="M148 140L191 128 216 135 173 147Z" fill="#64696b" stroke="#a2a7a5" stroke-width=".65"/><path d="M158 137l25 7m-13-11 25 7m-13-10 25 7" fill="none" stroke="#969b9a" stroke-width=".55" opacity=".58"/></g>');
   layer(2,W.UNVRSLGymLife?.pullupArt()||'');
   layer(3,'<g data-hq-equipment="bench" data-hq-depth="155"><ellipse cx="153" cy="150" rx="43" ry="7" fill="#222" opacity=".16"/><path d="M126 141l-3 15m45-27 4 16" stroke="#484b4d" stroke-width="5"/><path d="M117 156l15 4m34-15 12 3" stroke="#323436" stroke-width="3" stroke-linecap="round"/><path d="M113 138l61-16 17 10v5l-64 17-14-10Z" fill="#47494b" stroke="#252729" stroke-width="1"/><path d="M113 138l61-16 17 10-64 17Z" fill="#777a7b" stroke="#343638" stroke-width="1.2"/><path d="M119 138l55-14 11 8-57 15Z" fill="#616365"/><path d="M120 139l8 6 55-14" stroke="#96999a" stroke-width=".8" fill="none"/></g>');
   layer(4,'<g data-hq-equipment="mirror"><path d="M258 64l32 9v20l-32-9z" fill="#55595b" stroke="#404244" stroke-width="1.2"/><path d="M260 66l28 8v16l-28-8z" fill="#d6d9db"/><path d="M262 68l9 2-9 12m13-10 9 2-9 12" fill="none" stroke="#fff" opacity=".9"/></g>');
   layer(5,'<g data-hq-equipment="weights" data-hq-depth="146"><ellipse cx="246" cy="143" rx="25" ry="6" fill="#222" opacity=".16"/><path d="M222 105v34m44-22v30m-44-11 44 12" stroke="#36383a" stroke-width="3.5"/><path d="M220 111l49 13v5l-49-13Z M220 124l49 13v5l-49-13Z" fill="#55585a" stroke="#37393b" stroke-width=".8"/>'+[0,1,2].map((n)=>{const x=229+n*14,y=108+n*3.7;return '<g transform="translate('+x+' '+y+')"><path d="M-5-1l10 3" stroke="#bfc1c2" stroke-width="2.5"/><ellipse cx="-5" cy="-1" rx="3.7" ry="5.4" fill="#4a4b4d" stroke="#252627" stroke-width="1"/><ellipse cx="5" cy="2" rx="3.7" ry="5.4" fill="#777a7c" stroke="#292b2d" stroke-width="1"/></g><g transform="translate('+x+' '+(y+13)+')"><path d="M-4-1l8 2" stroke="#bbb" stroke-width="2"/><ellipse cx="-4" cy="-1" rx="3" ry="4" fill="#414345"/><ellipse cx="4" cy="1" rx="3" ry="4" fill="#747779"/></g>'}).join('')+'</g>');
   layer(6,'<g data-hq-equipment="recovery-pad" data-hq-depth="172"><path d="M136 165l20-5 20 5-20 7z" fill="#9a9b9d" stroke="#686a6b" stroke-width="1"/><path d="M143 165l13 4 13-4" fill="none" stroke="#fff" stroke-width="1"/><path d="M148 162l10-2 4 3-10 3z" fill="#dedede" stroke="#5d6062" stroke-width=".8"/><ellipse cx="164" cy="166" rx="4" ry="2" fill="#727476" stroke="#454749" stroke-width=".8"/></g>');
   layer(7,'<g data-hq-equipment="awards"><path d="M116 65l36-10v19l-36 10z" fill="#ccc" stroke="#444" stroke-width="1.5"/><path d="M119 77l30-8" stroke="#444" stroke-width="1.3"/><g fill="#555"><path d="M132 64l7-2v5q0 3-4 4t-3-2z"/><path d="M135 70v4l-3 1 7-2-3-1z"/></g></g>');
   layer(8,'<g data-hq-equipment="sign"><path d="M114 51l39-11v11l-39 11z" fill="#202124"/><text x="134" y="52" font-size="5" font-weight="900" text-anchor="middle" fill="#fff" transform="rotate(-15 134 52)">IRON CREW</text></g>');

   // Room-specific finishes on shared equipment; identical interaction anchors
   // remain valid across every destination.
   const finishes={iron:['#777a7b','#343c3c'],street:['#777a7b','#849b91'],box:['#777a7b','#93786b'],underground:['#777a7b','#495052'],recovery:['#777a7b','#b6a48b'],lab:['#777a7b','#8ea8aa'],roof:['#777a7b','#829d9b'],beach:['#777a7b','#a99170'],mountain:['#777a7b','#8e8d73'],olympus:['#777a7b','#b9ac90'],arena:['#777a7b','#536c69']};
   if(finishes[theme])for(let i=0;i<parts.length;i++)if(parts[i].includes('data-hq-equipment="bench"'))parts[i]=parts[i].replaceAll(finishes[theme][0],finishes[theme][1]).replaceAll('#616365',finishes[theme][1]);
   const stations=G.sceneStations(l,plan),art=[];
   const ids={'pullup-bar':'rack','recovery-pad':'recovery','water-station':'water-station'};
   for(const part of parts){
    const type=part.includes('data-gym-mat')?'mat':part.match(/data-hq-equipment="([^"]+)"/)?.[1],id=ids[type]||type,st=stations.find(s=>s.id===id);if(!st)continue;
    if(id==='water-station'){art.push(v.hydrationArt(plan));continue;}
    if(id==='mat'){art.push(v.exerciseMat(plan));continue;}
    if(plan.wall[id]){
     const icon={mirror:'<rect x="0" y="0" width="32" height="22" rx="1" fill="#62716e"/><rect x="2" y="2" width="28" height="18" fill="#c6d6d3"/><path d="M5 17L15 3M17 19L27 5" stroke="#f4f6ef" stroke-width="1.5"/>',awards:'<rect width="34" height="23" rx="1" fill="#d9d4c7" stroke="#817760"/><path d="M12 5h10v8q0 5-5 5t-5-5zM12 7H7v4q0 4 5 4M22 7h5v4q0 4-5 4M17 18v3m-5 0h10" stroke="#8c7c53" fill="none" stroke-width="1.2"/>',sign:'<rect width="40" height="12" rx="1" fill="#354541"/><text x="20" y="8" text-anchor="middle" fill="#fff" font-size="5" font-weight="800">UNVRSL</text>'}[id],dims={mirror:[32,22],awards:[34,23],sign:[40,12]}[id];
     if(outdoor){const w=plan.wall[id],p=plan.wallCenter(w),base=w.side==='left'?plan.point(0,w.fraction*plan.d):plan.point(w.fraction*plan.w,0);art.push('<path d="M'+p[0]+' '+p[1]+'L'+base.join(' ')+'" stroke="#65736d" stroke-width="3"/>')}
     art.push('<g data-hq-equipment="'+id+'">'+v.wallDecoration(plan,id,icon,...dims)+'</g>');continue;
    }
    const depth=part.match(/data-hq-depth="([^"]+)"/),attr=depth?' data-hq-depth="'+(Number(depth[1])+st.dy)+'"':'';
    art.push('<g data-hq-equipment="'+type+'"'+attr+' transform="translate('+st.dx+' '+st.dy+')">'+part.replace(/ data-hq-depth="[^"]+"/g,'').replace(/ data-hq-equipment="[^"]+"/g,'')+'</g>');
   }
   art.sort((a,b)=>{const depth=x=>Number(x.match(/data-hq-depth="([^"]+)"/)?.[1]||0);return depth(a)-depth(b)});
   const furniture=v.spaceFurniture(plan,layout),viewBox='0 0 '+plan.width+' '+plan.height;
   const marks=editing?plan.placementOptions(editing).map((o,i)=>{
    const current=editing==='wall'?o.side===plan.wall.wall.side&&o.fraction===plan.wall.wall.fraction&&o.height===plan.wall.wall.height:Math.hypot(o.x-plan.niches[editing][0],o.y-plan.niches[editing][1])<.1;
    return '<g class="arcade-placement-mark'+(current?' selected':'')+'" role="button" tabindex="0" aria-label="'+(current?'Текущее место':'Место '+(i+1))+'" data-arcade-action="move-decor-to" data-spot="'+es(o.id)+'" transform="translate('+o.x+' '+o.y+')"><circle r="11" fill="'+(current?'#315846':'#f1f5ed')+'" stroke="#315846" stroke-width="1.8"/><path d="'+(current?'M-4 0l3 3 6-6':'M-4 0H4M0-4V4')+'" fill="none" stroke="'+(current?'#fff':'#315846')+'" stroke-width="1.7" stroke-linecap="round"/></g>';
   }).join(''):'';
   return '<svg class="arcade-gym-scene" data-space="'+plan.roomId+'-'+plan.id+'" viewBox="'+viewBox+'" '+(editing?'role="group" aria-label="Выбор места для предмета"':interactive?'role="group" aria-label="Интерактивный штаб"':'aria-hidden="true" focusable="false"')+' xmlns="http://www.w3.org/2000/svg">'+v.spaceShell(plan,interactive?'live':'preview')+art.join('')+furniture.art+marks+(interactive&&!editing?G.stationHits([...stations,...furniture.stations]):'')+'</svg>';

 }
 function challengeCard(m){
   const h=heroInfo(m),list=W.UNVRSLArcadePresets?.presets||[],earned=list.filter(c=>h.progress.presetAwards?.includes(c.id)).length;
   return '<section class="arcade-card arcade-challenges-preview">'+act('challenges','<span class="arcade-challenge-icon">'+icon('trophy')+'</span><span><small>ИСПЫТАНИЯ · '+es(heroNames[h.who])+'</small><b>Готовые тренировки</b><span>'+earned+' из '+list.length+' пройдено · награды</span></span><i>›</i>','arcade-challenges-button')+'</section>';
 }
 function challengesMarkup(m){
   const h=heroInfo(m),p=h.progress,catalog=W.UNVRSLArcadePresets,list=catalog?.presets||[],earned=list.filter(c=>p.presetAwards?.includes(c.id)).length,groups=['Все','Силовые','Связки','На время'];
   const done=(id)=>p.presetAwards?.includes(id)===true;
   const old=(p.challenges||[]).slice().sort((a,b)=>Number(b.id==='free')-Number(a.id==='free'));
   const oldList=old.map(c=>'<section class="arcade-card arcade-challenge-task'+(c.unlocked?' fulfilled':'')+'"><div class="arcade-challenge-head">'+(W.UNVRSLWardrobe?.gearIcon('badge','challenge_'+c.id)||icon('trophy'))+'<div><small>'+es(c.unlocked?'НАГРАДА ОТКРЫТА':c.id==='free'?'НЕОБЯЗАТЕЛЬНАЯ ТРЕНИРОВКА':'ДОСТИЖЕНИЕ ПО ПЛАНУ')+'</small><h3>'+es(c.name)+'</h3><span>Значок: '+es(c.reward)+'</span></div><span class="arcade-challenge-check">'+icon(c.unlocked?'check':'lock')+'</span></div><p>'+es(c.description)+'</p><div class="arcade-challenge-counter"><b>'+c.progress+' / '+c.goal+'</b><span>'+es(c.unlocked?'В коллекции':'В процессе')+'</span></div>'+progress(c.progress,c.goal)+(c.id==='free'&&!c.unlocked?act('challenge-free','Собрать свободный вызов','btn primary full'):'')+'</section>').join('');
   const cards=list.filter(c=>ui.challengeFilter==='Все'||c.group===ui.challengeFilter).map(c=>{
     const d=catalog.prescription(c);
     return '<section class="arcade-card arcade-challenge-task arcade-preset-task'+(done(c.id)?' fulfilled':'')+'" data-preset-card="'+es(c.id)+'"><div class="arcade-challenge-head">'+(W.UNVRSLWardrobe?.gearIcon('badge','preset_'+c.id)||icon('trophy'))+'<div><small>'+es(c.tag)+' · '+es(d.volume)+' · '+es(c.focus)+'</small><h3>'+es(c.title)+'</h3><span>Значок: '+es(c.reward)+'</span></div><span class="arcade-challenge-check">'+icon(done(c.id)?'check':'lock')+'</span></div><p>'+es(c.desc)+'</p><details class="arcade-preset-details"><summary>План тренировки</summary><div class="arcade-preset-prescription">'+d.lines.map(line=>'<span>'+es(line)+'</span>').join('')+'</div></details><div class="arcade-preset-start-row"><small>'+es(done(c.id)?'Награда в коллекции':'Награда за выполнение')+'</small>'+act('challenge-preset','Старт '+icon('arrow'),'btn primary','data-preset-id="'+es(c.id)+'"')+'</div></section>';
   }).join('');
   return '<div class="arcade-week-header">'+act('back',icon('back')+' Аркада','arcade-link')+'<b>Испытания</b></div><section class="arcade-card arcade-challenges-overview"><small>ЛИЧНАЯ КОЛЛЕКЦИЯ · '+es(heroNames[h.who])+'</small><h2>'+earned+' из '+list.length+' методик пройдено</h2>'+progress(earned,list.length)+'<p>Готовые самостоятельные тренировки. Выбирай допустимую нагрузку, не выполняй через боль и не добавляй испытание ради награды к тяжёлому плану. Кампания не меняется.</p></section><div class="arcade-preset-filters" role="group" aria-label="Методики">'+groups.map(g=>act('challenge-filter',g,'arcade-preset-filter'+(g===ui.challengeFilter?' chosen':''),'data-challenge-filter="'+es(g)+'" aria-pressed="'+(g===ui.challengeFilter)+'"')).join('')+'</div><div class="arcade-challenge-list">'+cards+'</div><details class="arcade-card arcade-plan-challenges"><summary>Достижения по плану · '+old.filter(c=>c.unlocked).length+'/'+old.length+'</summary><div class="arcade-challenge-list">'+oldList+'</div></details><div class="arcade-note">Награда выдаётся за реально выполненное испытание. Остановиться можно в любой момент без штрафа. Повторный запуск не даёт второй такой же значок.</div>';
 }
 function moveDecorControls(layout,editing){
   const entries=Object.entries(layout||{}).filter(([slot,id])=>id!=='none'&&world().decor.some(d=>d.id===id&&d.slot===slot));
   if(!editing)return '<div class="arcade-placement-toolbar">'+act('edit-decor','Переставить предметы','arcade-placement-button',entries.length?'':'disabled')+(entries.length?'':'<small>Сначала выбери предмет в обстановке</small>')+'</div>';
   const item=entries.find(([slot])=>slot===editing),name=world().decor.find(d=>d.id===item?.[1])?.name||'Предмет';
   return '<div class="arcade-placement-editor"><div class="arcade-placement-head"><b>Расстановка</b>'+act('finish-decor','Готово','arcade-placement-button primary')+'</div><div class="arcade-placement-items" role="group" aria-label="Предмет для перемещения">'+entries.map(([slot,id])=>act('select-move-decor',es(world().decor.find(d=>d.id===id)?.name||id),'arcade-placement-chip'+(slot===editing?' chosen':''),'data-move-slot="'+slot+'" aria-pressed="'+(slot===editing)+'"')).join('')+'</div><small>'+es(name)+' · Нажми на свободную отметку</small>'+act('reset-decor-placement','Вернуть готовую расстановку','arcade-placement-reset')+'</div>';
 }
 function gymProfile(m,h){
   const g=A.gymProgress(game(),m),p=h.progress,next=g.next,r=worldRoom(g),zone=selectedZone(r),custom=customPlacement(r?.id,zone),plan=world().spacePlan(r?.id,zone,custom),layout=r?world().placed(read().worldDecor,r.id,g.credits,zone):null,sceneLayout=layout,editing=ui.moveDecor&&layout?.[ui.moveDecor]&&layout[ui.moveDecor]!=='none'?ui.moveDecor:null;
   const tabs=world().roomScenes(r?.id).length>1?'<div class="arcade-space-tabs" role="group" aria-label="Помещения зала">'+world().roomScenes(r?.id).map(z=>act('visit-zone',es(z.name),'arcade-space-tab'+(z.id===zone?' chosen':''),'data-world-zone="'+z.id+'" aria-pressed="'+(z.id===zone)+'"')).join('')+'</div>':'';
   return '<section class="arcade-card arcade-hq-profile arcade-gym-full arcade-profile"><div class="arcade-hq-title"><div><small>ШТАБ · LVL '+p.level+' · '+heroTitles[p.level-1].toUpperCase()+'</small><h2>'+heroNames[h.who]+'</h2><p>'+heroRoles[h.who]+'</p></div><div class="arcade-hq-top-actions"><span class="arcade-hq-label">ЗАЛ '+(r?r.index+1:1)+'/12</span>'+act('world','Карта мира '+icon('arrow'),'arcade-map-button')+'</div></div>'+tabs+(editing?moveDecorControls(layout,editing):'')+'<div class="arcade-hq-scene arcade-profile-art" style="aspect-ratio:'+plan.width+'/'+plan.height+'" data-hq-room="'+plan.roomId+'" data-hq-zone="'+zone+'" '+(editing?'data-hq-edit':'data-hq-life')+' data-hq-placement="'+es(JSON.stringify(custom))+'" data-hq-level="'+g.level+'" data-hq-who="'+h.who+'" data-hq-look="'+es(JSON.stringify(h.look||{}))+'" data-hq-decor="'+es(JSON.stringify(sceneLayout||{}))+'">'+gymScene(g,!editing,r,sceneLayout,zone,editing)+(editing?'':mascot(h.who,h.pose,'arcade-hq-hero',h.look,true))+'</div>'+(editing?'':activityStatus()+moveDecorControls(layout,null))+decorEditor(g,r,zone)+'<div class="arcade-gym-stats"><b>'+es(r?.name||g.current.name)+'</b><span>'+creditsLabel(g.credits)+'</span></div>'+progress(g.level,8)+'<p>'+es(next?'Следующая награда: '+next.item+' · ещё '+creditsLabel(next.at-g.credits):'Все улучшения открыты.')+'</p>'+(g.finals?'<p>Кубков кампании: '+g.finals+'</p>':'')+'<details class="arcade-hq-upgrades"><summary>Улучшения зала · '+g.level+'/8</summary><div class="arcade-gym-upgrades">'+g.stages.map(s=>'<div class="arcade-gym-stage'+(s.unlocked?' unlocked':'')+'"><span class="arcade-gym-stage-icon">'+icon(s.unlocked?'check':'lock')+'</span><span><b>'+es(s.item)+'</b><small>'+es(s.name)+'</small></span><small>'+es(s.unlocked?'Открыто':creditsLabel(s.at))+'</small></div>').join('')+'</div></details><div class="arcade-hq-rank"><span>Лично · '+p.personal+' зачтено'+(p.legacy?' · прежний зачёт '+p.legacy:'')+'</span><b>'+(p.next==null?'MAX':'до LVL '+(p.level+1))+'</b></div>'+progress(p.next==null?1:p.credits-p.base,p.next==null?1:p.next-p.base)+'</section>';
 }
 // Eight hand-drawn, independent monochrome silhouettes. Each rival has
 // separate rubber-hose arm groups, shoes, body, and facial expression.
 const rivalShapes=[
   {id:'inertia',body:'<path d="M47 48Q47 38 59 36L121 36Q134 37 135 49L139 103Q139 115 126 116L52 116Q40 114 42 100Z" fill="#c6c6c8"/><path d="M47 48L58 42H125M49 103L61 110H126M61 36l8 13-6 10 10 11M132 93l-11-3-7 12" fill="none" stroke="#797a7d" stroke-width="2.5"/><path d="M51 53h9M119 52h10" stroke="#111" stroke-width="3"/>'},
   {id:'excuses',body:'<path d="M43 69Q43 37 88 33Q135 34 140 65Q145 91 120 102L128 120L102 108Q44 116 43 69Z" fill="#fff"/><path d="M63 48q13-9 29-8M48 82q5 14 17 20" fill="none" stroke="#777" stroke-width="2.5"/><path d="M65 107l-11 13 29-12" fill="#fff"/>'},
   {id:'plateau',body:'<path d="M39 106L57 73L69 44L110 44L123 72L141 106Q145 117 131 118H48Q35 117 39 106Z" fill="#bababc"/><path d="M69 44L61 65l13-5 9 10 10-13 18 7-1-20Z" fill="#fff"/><path d="M46 109l17-28M131 110l-15-27" fill="none" stroke="#777" stroke-width="3"/>'},
   {id:'impatience',body:'<circle cx="90" cy="76" r="44" fill="#303134"/><circle cx="90" cy="76" r="35" fill="#fff"/><path d="M90 41v8M90 103v8M55 76h7M118 76h7M90 51v12l20 8" fill="none" stroke="#151617" stroke-width="3"/><path d="M58 34l-12-9 12-10 15 13M122 34l12-9-12-10-15 13" fill="#b9b9ba"/><path d="M80 29h20v7H80z" fill="#fff"/>'},
   {id:'monotony',body:'<path d="M45 62Q45 50 58 47L122 47Q135 48 135 62V104Q135 116 122 116H58Q45 116 45 104Z" fill="#bdbdbf"/><path d="M49 71H131M49 96H131" fill="none" stroke="#777" stroke-width="3"/><path d="M65 40h50l-5 7H70z" fill="#f3f3f3"/><path d="M61 108h58" stroke="#fff" stroke-width="2"/><path d="M130 53l10 12-10 12M50 110l-10-12 10-12" fill="none" stroke="#202124" stroke-width="3"/>'},
   {id:'doubt',body:'<path d="M48 104Q32 95 39 78Q30 60 49 51Q54 31 76 37Q90 26 106 40Q130 34 134 54Q153 65 141 82Q150 103 130 111Q120 129 100 117Q76 131 65 116Q51 120 48 104Z" fill="#e1e1e2"/><path d="M60 51q8-10 20-9M110 48q13 1 17 10M50 91q4 13 13 15" fill="none" stroke="#929294" stroke-width="2.5"/><path d="M87 35q-7-10 1-15 7-5 7-11" fill="none" stroke="#222" stroke-width="3"/>'},
   {id:'barrier',body:'<path d="M62 65V45a28 28 0 0 1 56 0v20h-13V45a15 15 0 0 0-30 0v20Z" fill="#a2a3a5"/><rect x="45" y="58" width="90" height="62" rx="13" fill="#303134"/><rect x="52" y="65" width="76" height="48" rx="10" fill="#f3f3f3"/><path d="M61 69h58" stroke="#a9a9aa" stroke-width="2"/>'},
   {id:'final',body:'<path d="M45 51L62 30L76 46L90 20L104 46L118 30L135 51L129 101Q124 117 90 130Q56 117 51 101Z" fill="#333436"/><path d="M57 56L90 47L123 56L119 99Q114 111 90 120Q66 111 61 99Z" fill="#fff"/><path d="M63 35l-1-8M90 20V10M118 34l1-8" stroke="#333" stroke-width="3"/><circle cx="90" cy="18" r="4" fill="#fff"/><path d="M63 102l27 16 27-16" fill="none" stroke="#929294" stroke-width="3"/>'}
 ];
 function rivalArt(b){
   const r=rivalShapes[b.final?7:b.index%7]||rivalShapes[0],lost=b.defeated;
   if(W.UNVRSLBossDamage?.render)return W.UNVRSLBossDamage.render(r,b);
   const face=lost?'<path d="M66 74q8 6 16 0M99 74q8 6 16 0M83 96q7 4 14 0" fill="none" stroke="#191a1c" stroke-width="3"/>':'<path d="M64 68l18 5M100 73l17-6" fill="none" stroke="#111" stroke-width="3.5"/><ellipse cx="74" cy="81" rx="9" ry="12" fill="#fff"/><ellipse cx="107" cy="81" rx="9" ry="12" fill="#fff"/><ellipse cx="71" cy="82" rx="4" ry="7" fill="#18191b" stroke="none"/><ellipse cx="104" cy="82" rx="4" ry="7" fill="#18191b" stroke="none"/><path d="M81 103q9-7 18 0" fill="none" stroke="#191a1c" stroke-width="3"/>';
   const gl=(x,y)=>'<path d="M'+(x-10)+' '+(y+3)+'q-4-7 2-12q5-7 12-5q9-1 12 7q4 8-2 12q-11 7-24-2Z" fill="#fff"/><path d="M'+(x-4)+' '+(y-5)+'l2 5m5-7 1 5m5-6 1 5" stroke="#222" stroke-width="1.5" fill="none"/>';
   return '<svg class="arcade-rival-art" data-rival="'+r.id+'" viewBox="0 0 180 170" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><ellipse cx="90" cy="155" rx="49" ry="6" fill="#888" opacity=".22"/><g stroke="#191a1c" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"><g class="rival-leg" fill="none"><path d="M75 111q-2 22-10 31M103 112q2 21 10 30" stroke-width="7"/><path d="M72 120l-4 9m38-9 4 9" stroke="#fff" stroke-width="1.5"/><path d="M62 137q-12-2-17 10-3 7 6 9h23l6-7-7-12zM110 137q12-2 17 10 3 7-6 9H98l-6-7 7-12z" fill="#fff"/><path d="M46 150h32M96 150h32M58 141l7 4m49-4-7 4" stroke-width="1.6"/></g><g class="rival-arm rival-arm-left"><path d="M47 80q-13 2-20-10l-6-12" fill="none" stroke-width="7"/>'+gl(21,54)+'</g><g class="rival-arm rival-arm-right"><path d="M133 80q13 2 20-10l6-12" fill="none" stroke-width="7"/>'+gl(158,54)+'</g><g class="rival-body">'+r.body+face+'</g></g>'+(lost?'<g fill="#fff" stroke="#222" stroke-width="1.5"><path d="M31 28l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM147 19l2 6 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z"/></g>':'')+'</svg>';
 }
 function duelScene(m,b){
   const h=heroInfo(m,b.defeated?A.weekWinner(m.week):null),state=b.defeated?(b.final?'trophy':'celebrate'):'focus';
   return '<div class="arcade-duel'+(b.defeated?' victory':b.closed?' archived':'')+'" aria-label="'+es(heroNames[h.who]+' и '+b.name+(b.defeated?', победа':b.closed?', этап закрыт с пропусками':', босс ещё не побеждён'))+'"><div class="arcade-duel-fighter"><div class="arcade-duel-floor">'+mascot(h.who,state,'arcade-duel-hero',h.look,true)+'</div><b>'+heroNames[h.who]+'</b></div><div class="arcade-duel-vs" aria-hidden="true">'+(b.defeated?'✓':'VS')+'</div><div class="arcade-duel-fighter"><div class="arcade-duel-floor arcade-duel-rival">'+rivalArt(b)+'</div><b>'+es(b.name)+'</b></div></div>';
 }
 function bossCard(m,clickable=true){
   const b=A.weeklyBoss(m);if(!b)return '';
   const label=b.defeated?'Побеждён':b.closed?'Этап закрыт с пропусками':(b.remaining===1?'Осталась ':'Осталось ')+creditsLabel(b.remaining);
   const meter='<span class="arcade-boss-hp" role="progressbar" aria-label="Оставшиеся тренировки босса" aria-valuenow="'+b.remaining+'" aria-valuemax="'+b.total+'"><i style="width:'+(100*b.remaining/b.total)+'%"></i></span>';
   const detail='<span class="arcade-boss-emblem" aria-hidden="true">'+rivalArt(b)+'</span><span class="arcade-boss-copy"><small>'+(b.final?'ФИНАЛЬНЫЙ БОСС':'БОСС НЕДЕЛИ')+'</small><b>'+es(b.name)+'</b>'+(clickable?'<span class="arcade-boss-meter-line">'+meter+'<span>'+es(b.defeated?'Побеждён':b.closed?'С пропусками':b.remaining+'/'+b.total+' HP')+'</span></span>':meter+'<span>'+es(label)+' · '+b.remaining+'/'+b.total+' HP</span>')+'</span>';
   return '<section class="arcade-card arcade-week-boss'+(b.defeated?' defeated':'')+'">'+(clickable?act('summary',detail+'<span class="arcade-gym-arrow">›</span>','arcade-boss-button','aria-label="Открыть сцену босса '+es(b.name+', '+label)+'"'):duelScene(m,b)+'<div class="arcade-boss-button">'+detail+'</div><p>'+es(b.line)+' Считаются только выполненные тренировки Аркады.</p>')+'</section>';
 }
 function heroesMarkup(m){
   const h=heroInfo(m),p=h.progress,basePoses=heroPoses[h.who],nextPose=basePoses[p.level];
   const wardrobe=W.UNVRSLWardrobe;
   const characters=Object.entries(heroNames).map(([who,label])=>{const info=heroInfo(m,who),q=info.progress;return act('choose-hero',mascot(who,'normal','',info.look)+'<b>'+label+'</b><small class="arcade-hero-lvl">LVL '+q.level+' · '+q.personal+'</small>'+(who===h.who?'<span class="arcade-crew-check">'+icon('check')+'</span>':''),'arcade-hero-choice'+(who===h.who?' chosen':''),'data-hero="'+who+'" aria-pressed="'+(who===h.who)+'"')}).join('');
   const choices=[...basePoses,'trophy'].map((pose,i)=>{
     const unlocked=h.unlocked.includes(pose),selected=h.pose===pose,final=pose==='trophy',next=pose===nextPose;
     const status=unlocked?(selected?'Экипировано':'Открыто'):final?'Пройди финал':creditsLabel(requirements[i]);
     const badge=unlocked?icon('check'):icon('lock');
     const label=poseNames[pose]+': '+status;
     return act('choose-pose','<span class="arcade-pose-mark">'+badge+'</span><span class="arcade-pose-index">'+(final?'ФИНАЛ':'0'+(i+1))+'</span>'+mascot(h.who,pose,'',h.look)+'<b>'+poseNames[pose]+'</b><small>'+es(status)+'</small>','arcade-pose-choice'+(selected?' chosen':'')+(!unlocked?' locked':'')+(next?' next-reward':'')+(final?' trophy-tile':''),'data-pose="'+pose+'" aria-label="'+es(label)+'" aria-pressed="'+selected+'"'+(!unlocked?' disabled':''));
   }).join('');
   const next=nextPose?'<div class="arcade-next-reward">'+mascot(h.who,nextPose,'',h.look)+'<div><small>СЛЕДУЮЩАЯ НАГРАДА</small><b>'+poseNames[nextPose]+'</b><span>'+p.credits+' / '+p.next+' · '+(p.next-p.credits===1?'ещё 1 тренировка':'ещё '+creditsLabel(p.next-p.credits))+'</span></div>'+icon('lock')+'</div>':'<div class="arcade-next-reward">'+mascot(h.who,'trophy','',h.look)+'<div><small>КОЛЛЕКЦИЯ</small><b>'+(p.finals?'Все позы открыты':'Впереди кубок')+'</b><span>'+(p.finals?'Кубок уже в коллекции':'Пройди финал кампании')+'</span></div>'+icon(p.finals?'check':'lock')+'</div>';
   const unlockedSkins=wardrobe?wardrobe.skins(h.who).filter(x=>wardrobe.eligible(x.req,p)).length:0;
   const nav=wardrobe?'<div class="arcade-wardrobe-tabs" role="group" aria-label="Коллекция героя">'+[['poses','Позы'],['skins','Скины'],['gear','Предметы']].map(([id,label])=>act('wardrobe-tab',label,'arcade-wardrobe-tab'+(ui.wardrobe===id?' chosen':''),'data-wardrobe-tab="'+id+'" aria-pressed="'+(ui.wardrobe===id)+'"')).join('')+'</div>':'';
   const requirement=req=>req&&typeof req==='object'?((req.challenge||req.preset)?'За испытание':req.personal===0?'Фирменный':req.personal+' за героя'+(req.final?' + финал':'')):req==='final'?'Пройди финал':req===0?'Доступно':creditsLabel(req);
   const itemTile=(entry,slot,isSkin=false)=>{
     const unlocked=wardrobe.eligible(entry.req,p),selected=h.look[slot]===entry.id,preview=isSkin?{...wardrobe.defaultLook(),skin:entry.id}:{...h.look,[slot]:entry.id};
     const status=selected?'Экипировано':unlocked?'Открыто':requirement(entry.req);
     const badge=unlocked?icon('check'):icon('lock');
     const label=entry.name+': '+status;
     const extra=entry.challenge?'<span class="arcade-skin-rarity signature">Испытание</span>':entry.exclusive?'<span class="arcade-skin-rarity signature">Фирменный</span>':isSkin?'<span class="arcade-skin-rarity '+(entry.rarity==='Легендарный'?'legend':entry.rarity==='Эпический'?'epic':entry.rarity==='Редкий'?'rare':'common')+'">'+es(entry.rarity)+'</span>':'';
     return act('equip-item','<span class="arcade-pose-mark">'+badge+'</span>'+extra+(isSkin?mascot(h.who,'normal','',preview):wardrobe.gearIcon(slot,entry.id))+'<b>'+es(entry.name)+'</b><small>'+es(status)+'</small>','arcade-pose-choice arcade-wardrobe-item'+(selected?' chosen':'')+(!unlocked?' locked':'')+(isSkin&&entry.i===11?' legendary':''),'data-item-slot="'+slot+'" data-item="'+entry.id+'" aria-label="'+es(label)+'" aria-pressed="'+selected+'"'+(!unlocked?' disabled':''));
   };
   let collection='<div class="arcade-inventory-title"><b>Коллекция поз</b><strong>'+h.unlocked.length+' <span>/ '+(basePoses.length+1)+'</span></strong></div>'+nav+next+'<div class="arcade-pose-grid">'+choices+'</div>';
   if(wardrobe&&ui.wardrobe==='skins')collection='<div class="arcade-inventory-title"><b>Скины героя</b><strong>'+unlockedSkins+' <span>/ '+wardrobe.skins(h.who).length+'</span></strong></div>'+nav+'<div class="arcade-gear-tabs arcade-skin-groups" role="group" aria-label="Коллекции скинов">'+[...new Set(wardrobe.skins(h.who).map(x=>x.collection||'Классика'))].map(group=>act('skin-group',es(group),'arcade-gear-tab'+(ui.skinGroup===group?' chosen':''),'data-skin-group="'+es(group)+'" aria-pressed="'+(ui.skinGroup===group)+'"')).join('')+'</div><div class="arcade-pose-grid arcade-skin-grid">'+wardrobe.skins(h.who).filter(x=>(x.collection||'Классика')===ui.skinGroup).map(x=>itemTile(x,'skin',true)).join('')+'</div>';
   if(wardrobe&&ui.wardrobe==='gear'){
     const characterSlots=wardrobe.slotsFor(h.who),slot=characterSlots.find(x=>x.id===ui.gearSlot)||characterSlots[0],gear=characterSlots.flatMap(x=>x.items).filter(x=>!['auto','none'].includes(x.id)),count=gear.filter(x=>wardrobe.eligible(x.req,p)).length;
     collection='<div class="arcade-inventory-title"><b>Экипировка</b><strong>'+count+' <span>/ '+gear.length+'</span></strong></div>'+nav+'<div class="arcade-gear-tabs" role="group" aria-label="Тип предмета">'+characterSlots.map(x=>act('gear-slot',({head:'Шляпы',eyes:'Очки',neck:'Одежда',wrist:'Кисти',back:'Снаряжение',badge:'Значки'})[x.id],'arcade-gear-tab'+(x.id===slot.id?' chosen':''),'data-gear-slot="'+x.id+'" aria-pressed="'+(x.id===slot.id)+'"')).join('')+'</div><div class="arcade-pose-grid arcade-gear-grid">'+slot.items.map(x=>itemTile(x,slot.id)).join('')+'</div>';
   }
   return '<div class="arcade-week-header arcade-inventory-head">'+act('back',icon('back')+' Аркада','arcade-link')+'<b>Штаб команды</b></div>'+
     gymProfile(m,h)+
     '<section class="arcade-card arcade-crew"><div class="arcade-inventory-title"><b>Команда</b><small>Выбери спутника</small></div><div class="arcade-character-grid">'+characters+'</div></section>'+
     '<section class="arcade-card arcade-inventory">'+collection+'<p class="arcade-inventory-note">Личные награды за зачёты именно этого героя. Ранее открытая коллекция сохранена.</p></section>'+
     '<div class="arcade-note">Герой получает зачёт, только если тренировку начали за него. Коллекция хранится на этом устройстве.</div>';
 }
 const finalWeek=m=>m.week.index===m.weeks.length-1&&m.week.total>0;
 function finalAttempts(m){
   const domain=W.WorkoutDomain,registry=reg(),out=[];
   if(!domain||!safeAccount())return out;
   for(const day of m.week.days){
     if(!day.done)continue;
     const session=(S().sessions||[]).find(s=>String(s.id)===String(day.result?.session.id)&&s.ended&&!s.pendingCompletion&&!s.discarded&&!s.cancelled&&(!s.userId||String(s.userId)===user())&&A.identity(m.plan,m.week,day,s));
     if(!session)continue;
     for(const e of session.ex||[])for(const set of e.set||[]){
       if(!['test_attempt','isolation_test'].includes(domain.setRole(e,set))||!domain.complete(e,set,registry)||!(domain.performedReps(e,set)>0))continue;
       out.push({name:e.n||e.name||'Упражнение',label:domain.setLabel(e,set,registry)});
     }
   }
   return out;
 }
 function bossReportMarkup(m){
   const b=A.bossReport(m),attempts=finalAttempts(m),line=(w)=>w.completed+' / '+w.total;
   return '<section class="arcade-card arcade-boss-report"><small>КАМПАНИЯ · ЦИКЛ '+m.cycle+'</small><h2>Результаты цикла</h2><div class="arcade-boss-tally"><div><small>W'+b.first.n+' · старт</small><b>'+line(b.first)+'</b></div><div><small>W'+b.last.n+' · финал</small><b>'+line(b.last)+'</b></div></div><p>За цикл зачтено '+b.completed+' из '+b.total+' тренировок'+(b.missed?' · '+b.missed+' не зачтено':'')+'. Это выполнение плана, не оценка роста силы.</p>'+(attempts.length?'<div class="arcade-test-results"><b>Записанные попытки проходки</b>'+attempts.map(t=>'<div><span>'+es(t.name)+'</span><strong>'+es(t.label)+'</strong></div>').join('')+'</div>':'<p>Записанные тестовые попытки появятся здесь после сохранения проходки, если они предусмотрены программой.</p>')+(m.finished?'<div class="arcade-boss-reward">'+mascot(heroInfo(m,A.weekWinner(m.week)).who,'trophy','',heroInfo(m,A.weekWinner(m.week)).look)+'<span><b>Кубок кампании открыт'+(A.weekWinner(m.week)?' · '+heroNames[A.weekWinner(m.week)]:'')+'</b><small>Новый цикл сохраняет коллекцию героя.</small></span></div>':'')+'</section>';
 }
 const act=(action,label,cls='btn',attrs='')=>'<button type="button" class="'+cls+'" data-arcade-action="'+action+'" '+attrs+'>'+label+'</button>';
 function tabs(){return '<div class="arcade-tabs" role="group" aria-label="Режим тренировок">'+act('classic','Классика','arcade-tab'+(mode()==='classic'?' current':''),'aria-pressed="'+(mode()==='classic')+'"')+act('arcade','Аркада','arcade-tab'+(mode()==='arcade'?' current':''),'aria-pressed="'+(mode()==='arcade')+'"')+'</div>'}
 function progress(n,total){return '<div class="arcade-progress" role="progressbar" aria-valuenow="'+n+'" aria-valuemax="'+Math.max(1,total)+'" aria-label="Выполнено"><i style="width:'+Math.min(100,total?n/total*100:0)+'%"></i></div>'}
 const countLabel=n=>n+' '+(n%100>=11&&n%100<=14?'упражнений':n%10===1?'упражнение':n%10>=2&&n%10<=4?'упражнения':'упражнений');
 function dateLabel(date){if(!date)return '';try{return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(date+'T12:00:00'))}catch(_){return date}}
 // All connectors are confined to the same reserved rail. Each curve ends
 // at the midpoint between rows, so longer names cannot shift it over text.
 function routeRail(i,total,done){
   const x=i%2?52:24,parts=[];
   if(i>0)parts.push('M38 0 C38 28 '+x+' 22 '+x+' 50');
   if(i<total-1)parts.push('M'+x+' 50 C'+x+' 78 38 72 38 100');
   return '<svg class="arcade-rail'+(done?' passed':'')+'" viewBox="0 0 76 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="'+parts.join(' ')+'" vector-effect="non-scaling-stroke"/></svg>';
 }
 function route(m){
   const w=m.week;
   const rows=w.days.map((d,i)=>{
     const active=!m.archived&&m.next?.id===d.id;
     const label=d.done?(d.result.work<d.plannedSets?'Зачтено · адаптация':'Зачтено в Аркаде'):active?'Следующая · '+countLabel(d.count):countLabel(d.count);
     const kind=d.done?'check':m.archived?'lock':'play';
     return '<li class="arcade-stop '+(d.done?'done':active?'next':'')+'">'+routeRail(i,w.days.length+1,d.done)+act('day','<span class="arcade-node">'+icon(kind)+'</span><span class="arcade-stop-label"><b>'+es(d.name)+'</b><small>'+es(label)+'</small></span>','arcade-stop-button','data-day-index="'+i+'"'+(!d.done&&m.archived?' disabled':''))+'</li>'
   }).join('');
   const complete=w.complete||!w.total,final=finalWeek(m);
   return '<div class="arcade-week-header"><b>Маршрут недели</b>'+act('map','Все недели ›','arcade-link')+'</div>'+
     '<ol class="arcade-route">'+rows+'<li class="arcade-stop '+(complete?'done':'')+'">'+routeRail(w.days.length,w.days.length+1,complete)+act('summary','<span class="arcade-node">'+icon('trophy')+'</span><span class="arcade-stop-label"><b>'+ (final?'Финальный босс':'Итог недели')+'</b><small>'+(complete?'Посмотреть результат':w.completed?'Текущий результат':'После тренировки')+'</small></span>','arcade-stop-button','')+'</li></ol>';
 }
 function weekMarkup(m){
   const w=m.week,complete=w.complete,final=finalWeek(m),h=heroInfo(m);
   const state=complete?(final?'trophy':'celebrate'):h.pose;
   const nextAction=m.archived?act('back','К текущей неделе','btn primary full'):complete||!w.total?act('summary','Посмотреть итоги '+icon('arrow'),'btn primary full'):act('next','Начать следующую '+icon('arrow'),'btn primary full');
   return '<div class="arcade-week-dashboard"><section class="arcade-hero'+(final?' arcade-boss':'')+'"><div class="arcade-hero-meta"><small>'+(final?'ФИНАЛЬНЫЙ БОСС':'КАМПАНИЯ')+' · '+(m.cycle>1?'ЦИКЛ '+m.cycle:'ЛОКАЛЬНО')+'</small><h2>Неделя '+w.n+' из '+m.weeks.length+'</h2><p title="'+es(m.plan.name)+'">'+es(m.plan.name)+'</p><div class="arcade-hero-progress"><strong>'+w.completed+' из '+w.total+' тренировок</strong>'+progress(w.completed,w.total)+'</div></div><div class="arcade-picture">'+mascot(h.who,state,'',h.look)+'</div><div class="arcade-hero-action">'+nextAction+'</div></section>'+
     '<div class="arcade-week-hub" aria-label="Босс, штаб, карта и испытания">'+bossCard(m)+heroCard(m)+worldPreview(m)+challengeCard(m)+'</div>'+route(m)+'<div class="arcade-note">Зачёт только за тренировки из Аркады. История Классики не влияет.</div></div>';
 }
 function mapMarkup(m){
   const rows=m.weeks.map((w,i)=>{
     const active=i===m.current,unlocked=i<=m.current||(i===m.current+1&&m.nextWeekOpen),final=i===m.weeks.length-1;
     const status=w.complete?'Пройдена':active?'Текущая':w.closed?'С пропусками':unlocked?'Доступна':'Закрыта';
     const title='Неделя '+w.n+(final?' · Финал':'');
     const state=active?' active':w.complete?' passed':w.closed?' missed':unlocked?' available':' locked';
     const pct=w.total?Math.min(100,w.completed/w.total*100):0;
     const contents='<span class="arcade-map-card-head"><b>'+es(title)+'</b><span class="arcade-node">'+icon(w.complete?'check':unlocked?(final?'trophy':'play'):'lock')+'</span></span><span class="arcade-map-card-state"><small>'+es(status)+'</small><strong>'+w.completed+'/'+w.total+'</strong></span><span class="arcade-map-meter" aria-hidden="true"><i style="width:'+pct+'%"></i></span>';
     return '<li class="arcade-map-row'+state+'">'+act('view-week',contents,'arcade-map-btn','data-week-index="'+i+'" aria-label="'+es(title+', '+status+', '+w.completed+' из '+w.total+' тренировок')+'"'+(active?' aria-current="step"':'')+(!unlocked?' disabled':''))+'</li>'
   }).join('');
   return '<div class="arcade-week-header">'+act('back',icon('back')+' Аркада','arcade-link')+'<b>Карта кампании</b></div><section class="arcade-card arcade-map-overview"><small>ТВОЙ МАРШРУТ · ЦИКЛ '+m.cycle+'</small><h2>'+es(m.plan.name)+'</h2><div class="arcade-map-overview-progress"><b>'+m.completedWeeks+' из '+m.weeks.length+' недель пройдено</b><span>'+Math.round(m.completedWeeks/m.weeks.length*100)+'%</span></div>'+progress(m.completedWeeks,m.weeks.length)+'</section><ol class="arcade-map" aria-label="Недели кампании">'+rows+'</ol><div class="arcade-note">Зачёты Аркады независимы от Классики. Следующий этап открывается по правилам кампании.</div>';
 }
 function summaryMarkup(m){
   const w=m.week,full=w.complete,known=w.repKnown>0,final=finalWeek(m),h=heroInfo(m);
   const status=final?(full?'Босс пройден!':'Финальный босс'):(full?'Неделя пройдена!':'Итоги недели');
   return '<div class="arcade-week-header arcade-summary-header">'+act('back',icon('back')+' К маршруту','arcade-link')+'<b>Неделя '+w.n+'</b></div><section class="arcade-card arcade-celebrate'+(final?' arcade-final-celebrate':'')+'"><small>'+ (full?'НЕДЕЛЯ '+w.n+' ЗАВЕРШЕНА':'НЕДЕЛЯ '+w.n+' · ПРОГРЕСС')+'</small>'+(A.weeklyBoss(m)?'':mascot(h.who,full?(final?'trophy':'celebrate'):h.pose,'',h.look))+'<h2>'+status+'</h2><p>'+(full?'Результаты сохранены.':'Все записанные тренировки учтены.')+'</p></section>'+
     bossCard(m,false)+(final?bossReportMarkup(m):'')+'<section class="arcade-card arcade-metrics"><div><span>Тренировки</span><b>'+w.completed+' / '+w.total+'</b></div><div><span>Рабочие подходы</span><b>'+w.work+' / '+w.plannedSets+'</b></div><div><span>Цели по повторениям</span><b>'+(known?w.repMet+' / '+w.repKnown:'—')+'</b></div></section>'+
     '<div class="arcade-note arcade-feedback">'+mascot('plate',full?rotation(w.n,['record','highfive','cheer']):rotation(w.n,['balance','spotter','roll','normal']))+'<div><b>Прогресс сохранён</b><p>Автовес и прописанные тренером веса работают как обычно. Не достигнутые повторения не лишают зачёта выполненной тренировки.</p></div></div>'+
     '<section class="arcade-card">'+(m.archived?'<b>История этапа</b>':m.nextWeek?'<b>Дальше · Неделя '+m.nextWeek.n+'</b><p>'+es(m.nextWeekOpen?(w.complete?'Следующая неделя открыта.':'Можно продолжить без зачёта пропусков.'):'Откроется после прохождения недели. Если часть пройдена, через семь дней можно продолжить без зачёта пропусков.')+'</p>':full?'<b>Кампания завершена</b><p>Новый цикл с W1. Автовес будет учитывать сохранённые результаты проходки и историю.</p>':'<b>Последняя неделя</b>')+
       (m.nextWeek&&m.nextWeekOpen?act('advance',w.complete||!w.total?'К следующей неделе '+icon('arrow'):'Продолжить с пропусками','btn primary full') :m.finished&&!m.archived?act('restart-cycle','Начать новый цикл '+icon('arrow'),'btn primary full')+act('summary-back','К маршруту','btn full'):act('summary-back','К маршруту','btn full'))+'</section>';
 }
 function noPlan(){
   return '<section class="arcade-card arcade-empty">'+mascot('shaker','checklist')+'<h2>Пока нет программы</h2><p>'+(isClient()?'Выбери назначенную тренером программу. Свободные тренировки остаются в Классике.':'Выбери основную программу, чтобы увидеть маршрут.')+'</p>'+act('pick','Выбрать тренировку','btn primary full')+act('plan','Мой план','btn full')+'</section>';
 }
 // Keep launch/credit hooks synchronous, but defer the purely cosmetic world.
 let scenery,ready=!!(W.UNVRSLArcadeWorld&&W.UNVRSLWardrobe&&W.UNVRSLGymLife);
 function loadStyle(name){
   const href=name+'.css?v=895';
   if(/** @type {HTMLLinkElement|null} */ (D.querySelector('link[data-scene="'+name+'"]'))?.sheet)return Promise.resolve();
   return new Promise((resolve,reject)=>{
     const link=D.createElement('link');
     link.rel='stylesheet';link.href=href;link.dataset.scene=name;
     link.onload=resolve;link.onerror=()=>{link.remove();reject(Error(name))};
     D.head.appendChild(link);
   });
 }
 function renderArcade(root){
   if(!ready){
     if(!root.querySelector('[data-scene-wait]'))root.innerHTML=tabs()+'<div class="card uf-skeleton" data-scene-wait role="status">Загружаю зал…</div>';
     if(!scenery)scenery=Promise.all([
       import('./arcade-skin-motion.js?v=895'),import(D.querySelector('meta[name=arcade-wardrobe]').getAttribute('content')),
       import('./arcade-world.js?v=895'),import('./arcade-gym-life.js?v=895'),
       import('./arcade-boss-damage.js?v=895'),
       ...['arcade-gym-life','arcade-boss-damage','arcade-skin-motion'].map(loadStyle)
     ]).then(()=>{
       ready=true;
       if(mode()==='arcade'&&root.querySelector('[data-scene-wait]'))rerender();
     },()=>{
       scenery=null;
       const box=root.querySelector('[data-scene-wait]');
       if(box){box.classList.remove('uf-skeleton');box.textContent='Зал недоступен. Проверь сеть и снова нажми «Аркада».'}
     });
     return;
   }
   const m=model();let html='';
   if(!m)html=ui.view==='hero'?heroesMarkup(m):ui.view==='world'?worldMarkup(m):noPlan()+heroCard(m)+worldPreview(m);
   else {
     const viewModel=forView(m);
     html=ui.view==='world'?worldMarkup(m):ui.view==='map'?mapMarkup(m):ui.view==='hero'?heroesMarkup(m):ui.view==='challenges'?challengesMarkup(m):ui.view==='summary'?summaryMarkup(viewModel):weekMarkup(viewModel);
   }
   root.innerHTML=tabs()+'<div class="arcade-content">'+html+'</div>';W.UNVRSLWardrobe?.hydrate(root);W.UNVRSLGymLife?.mount(root);
 }
 function openStart(){refreshOwner();install();if(!S().current){ui.view='week';ui.viewWeek=null}return W.nav?.('start')}
 function classic(root){
   // For clients the classic page previously opened the picker directly.
   // Preserve the actual authenticated picker, not an alternate workout start.
   if(isClient()&&!root.querySelector('[data-arcade-action="pick"]')){
     const card=root.querySelector('.card');if(card)card.insertAdjacentHTML('beforeend',act('pick','Выбрать тренировку','btn primary full'));
   }
   if(!root.querySelector('.arcade-tabs'))root.insertAdjacentHTML('afterbegin',tabs());
 }
 function install(){
   const base=W.startPage;if(typeof base!=='function'||base.__arcadeWrapper)return;
   const wrapped=function(){
     refreshOwner();
     // The existing active-workout entry point owns the DOM, input nodes,
     // timers, pending completion and every training recommendation.
     if(S().current||!W.cloud?.user||!safeAccount()){W.UNVRSLGymLife?.stop();return base.apply(this,arguments)}
     const root=D.getElementById('start');if(!root)return base.apply(this,arguments);
     if(mode()==='arcade'){renderArcade(root);return}
     W.UNVRSLGymLife?.stop();
     if(W.UNVRSLClassicStart?.render(root,tabs()))return;
     const result=base.apply(this,arguments);classic(root);return result
   };
   Object.assign(wrapped,base);wrapped.__arcadeWrapper=true;W.startPage=wrapped;try{startPage=wrapped}catch(_){}
 }
 function scrollTop(){requestAnimationFrame(()=>{try{const root=D.getElementById('start');for(let n=root;n;n=n.parentElement){if(n.scrollTop>0)n.scrollTop=0}if(D.scrollingElement)D.scrollingElement.scrollTop=0;if(typeof W.unvrslScrollTo==='function')W.unvrslScrollTo(0,0);else W.scrollTo?.(0,0)}catch(_){}})}
 function rerender(){if(!S().current&&D.getElementById('start')?.classList.contains('active')){install();W.startPage?.()}}
 function launchTicket(m,d){
   return {owner:user(),hero:heroInfo(m).who,planKey:m.entry.key,planId:m.plan.id,kind:m.entry.kind,weekIndex:m.week.index,weekNumber:m.week.n,dayIndex:d.index,dayId:d.id,code:d.code,routineName:d.routineName,at:Date.now()};
 }
 function resolveLaunch(ticket){
   if(!ticket||mode()!=='arcade'||!safeAccount()||ticket.owner!==user()||S().current||Date.now()-Number(ticket.at||0)>20*60*1000)return null;
   if(ticket.kind==='challenge-free'){
     if(!challengeDraftAllowed(ticket))return null;
     const id='free-workout-v335-'+user();
     const p=(S().programs||[]).find(p=>String(p.id)===id&&p.isFreeWorkout&&p.isClientFreeWorkout&&String(p.ownerUserId)===user());
     const day=p?.weeks?.[0]?.days?.[0],preset=ticket.challengeId.startsWith('preset:')?W.UNVRSLArcadePresets?.byId(ticket.challengeId.slice(7)):null;
     if(preset&&p?.name!=='Испытание · '+preset.title)return null;
     if(!day||ticket.planId!==id||ticket.dayId!==String(day.id)||ticket.weekIndex!==0||ticket.dayIndex!==0||ticket.weekNumber!==1||!((day.ex||[]).length||(day.conditioning||[]).length))return null;
     return {fn:'beginProgramDay',args:[id,0,0]};
   }
   const p=programs().find(x=>x.key===ticket.planKey&&x.plan.id===ticket.planId&&x.kind===ticket.kind);if(!p)return null;
   const m=A.deriveLocal(p.plan,trackFor(p),{today:today()});
   const week=m?.weeks[ticket.weekIndex],day=week?.days.find(x=>x.id===ticket.dayId&&x.index===ticket.dayIndex);
   if(!day||week.n!==ticket.weekNumber||week.index!==m.current||day.done)return null;
   return p.kind==='program'?{fn:'beginProgramDay',args:[p.plan.id,week.index,day.index]}:p.kind==='remote'?{fn:'beginRemotePlan',args:[p.plan.id,day.index]}:{fn:'begin',args:[week.n,day.code]};
 }
 function captureStarted(cur,ticket){
   try{
     const challenge=ticket.kind==='challenge-free';
     if(!cur?.id||ticket.owner!==user()||!safeAccount()||(cur.userId&&String(cur.userId)!==user())||!A.identity({id:ticket.planId,kind:challenge?'program':ticket.kind},{n:ticket.weekNumber},{id:ticket.dayId,code:ticket.code,routineName:ticket.routineName},cur))return false;
     const ok=saveGame({...game(),[challenge?'challengeReceipt':'receipt']:{...ticket,sessionId:String(cur.id)}});
     if(!ok)W.toast?.('Аркада: нет доступа к локальному хранилищу. Результат тренировки сохранится как обычно.');
     return true
   }catch(error){console.warn('Arcade local receipt',error);return false}
 }
 function startDay(m,idx){
   if(S().current)return W.nav?.('start');
   const d=m.week.days[idx];if(!d)return;
   if(d.done){if(d.result?.session?.id&&(S().sessions||[]).some(s=>String(s.id)===String(d.result.session.id)))W.openWorkoutSummaryV596?.(d.result.session.id);else W.toast?.('Зачёт сохранён на этом устройстве');return}
   const ticket=launchTicket(m,d),launch=resolveLaunch(ticket);
   if(!launch)return W.toast?.('Сначала пройди текущую неделю Аркады');
   const beginArcade=()=>{if(!resolveLaunch(ticket))return W.toast?.('Тренировка Аркады недоступна');if(typeof W.trainingRequestArcadeStartV827!=='function')return W.toast?.('Модуль тренировки ещё загружается');return W.trainingRequestArcadeStartV827(ticket)};
   if(ticket.kind==='remote')return beginArcade();
   // Open the existing preview, then intercept only this preview's real start
   // button. No global last-mode marker, no Classic training can claim a ticket.
   if(ticket.kind==='program'&&typeof W.previewPrimaryProgramDay==='function')W.previewPrimaryProgramDay(ticket.planId,ticket.weekIndex,ticket.dayIndex);
   else if(ticket.kind==='builtin'&&typeof W.preview==='function')W.preview(ticket.weekNumber,ticket.code);
   else return beginArcade();
   const sheet=D.getElementById('sheet');
   const b=sheet?.querySelector(ticket.kind==='program'?'[data-program-editor-start]':'button[onclick^="begin("]');
   if(!b)return W.toast?.('Не удалось открыть подготовку Аркады');
   b.removeAttribute('onclick');b.onclick=e=>{e.preventDefault();e.stopPropagation();beginArcade()};
 }
 function forView(m){
   const i=ui.viewWeek==null?m.current:Math.max(0,Math.min(m.current,ui.viewWeek));
   if(i===m.current)return m;
   const w=m.weeks[i];return {...m,week:w,current:i,next:w.days.find(d=>!d.done)||null,nextWeek:m.weeks[i+1]||null,nextWeekOpen:false,finished:false,archived:true};
 }
 function viewModel(m){return forView(m)}
 D.addEventListener('unvrsl:hq-status',event=>{const root=D.getElementById('start');if(!root?.contains(event.target))return;const label=root.querySelector('[data-hq-activity]');if(label)label.textContent=event.detail?.label||'В зале'});
 D.addEventListener('keydown',event=>{const b=event.target.closest?.('[data-arcade-action="move-decor-to"]');if(b&&(event.key==='Enter'||event.key===' ')){event.preventDefault();b.dispatchEvent(new W.MouseEvent('click',{bubbles:true}))}});
 D.addEventListener('click',event=>{
   const b=event.target.closest?.('[data-arcade-action]');if(!b||b.disabled)return;
   const action=b.dataset.arcadeAction;if(!b.closest('#start')&&!b.closest('#sheet'))return;
   event.preventDefault();
   refreshOwner();
   if(action==='classic'||action==='arcade'){
     if(S().current)return W.nav?.('start');
     write({...read(),mode:action});ui.view='week';ui.viewWeek=null;rerender();scrollTop();return
   }
   if(action==='pick')return isClient()?W.unvrslClientStartV519?.():W.quick?.();
   if(action==='plan')return W.nav?.('plan');
   if(S().current)return W.nav?.('start');
   const m=model();if(!m&&!['hero','gym','world','visit-room','visit-map-room','visit-zone','place-decor','edit-decor','select-move-decor','move-decor-to','finish-decor','reset-decor-placement','choose-hero','choose-pose','wardrobe-tab','gear-slot','skin-group','equip-item','back','replay-skin'].includes(action)){rerender();return}
   if(action==='world'){ui.moveDecor=null;ui.view='world';ui.viewWeek=null;rerender();scrollTop();return}
   if(action==='visit-room'||action==='visit-map-room'){const v=world(),g=A.gymProgress(game(),m),r=v?.rooms.find(x=>x.id===(b.dataset.worldRoom||b.dataset.mapRoom));if(!v?.unlock(r,g.credits))return;write({...read(),worldRoom:r.id});ui.view='hero';ui.moveDecor=null;ui.decorOpen=false;rerender();scrollTop();return}
   if(action==='visit-zone'){ui.moveDecor=null;const g=A.gymProgress(game(),m),r=worldRoom(g),zone=b.dataset.worldZone;if(!world().roomScenes(r?.id).some(z=>z.id===zone))return;const pref=read();write({...pref,worldZones:{...(pref.worldZones||{}),[r.id]:zone}});rerender();return}
   if(action==='skin-group'){const groups=W.UNVRSLWardrobe?.skins(heroInfo(m).who).map(x=>x.collection||'Классика')||[];if(groups.includes(b.dataset.skinGroup)){ui.skinGroup=b.dataset.skinGroup;rerender()}return}
   if(action==='place-decor'){ui.moveDecor=null;const v=world(),g=A.gymProgress(game(),m),r=worldRoom(g);if(!v||!r)return;const pref=read(),layout=v.place(pref.worldDecor,r.id,b.dataset.decorSlot,b.dataset.decorId,g.credits,selectedZone(r));write({...pref,worldDecor:layout});ui.decorOpen=true;ui.decorSlot=b.dataset.decorSlot;rerender();return}
   if(['edit-decor','select-move-decor','move-decor-to','finish-decor','reset-decor-placement'].includes(action)){
     const v=world(),g=A.gymProgress(game(),m),r=worldRoom(g);if(!v||!r)return;
     const zone=selectedZone(r),layout=v.placed(read().worldDecor,r.id,g.credits,zone),pref=read(),key=zoneKey(r.id,zone),custom=customPlacement(r.id,zone);
     if(action==='edit-decor'){ui.moveDecor=Object.keys(layout).find(k=>layout[k]!=='none')||null}
     if(action==='select-move-decor'&&layout[b.dataset.moveSlot]&&layout[b.dataset.moveSlot]!=='none')ui.moveDecor=b.dataset.moveSlot;
     if(action==='finish-decor')ui.moveDecor=null;
     if(action==='reset-decor-placement')write({...pref,worldPlacement:{...(pref.worldPlacement||{}),[key]:{}}});
     if(action==='move-decor-to'&&ui.moveDecor&&layout[ui.moveDecor]!=='none'){
      const plan=v.spacePlan(r.id,zone,custom),choice=plan.placementOptions(ui.moveDecor).find(x=>x.id===b.dataset.spot);
      if(!choice)return;write({...pref,worldPlacement:{...(pref.worldPlacement||{}),[key]:{...custom,[ui.moveDecor]:choice.id}}});
     }
     rerender();return;
   }
   if(action==='gym'){ui.view='hero';ui.wardrobe='poses';ui.viewWeek=null;rerender();scrollTop();return}
   if(action==='hero'){ui.view='hero';ui.wardrobe='poses';ui.viewWeek=null;rerender();scrollTop();return}
   if(action==='choose-hero'){if(!Object.prototype.hasOwnProperty.call(heroNames,b.dataset.hero))return;const pref=read(),h=heroInfo(m);write({...pref,hero:b.dataset.hero,heroPose:pref.heroPoses?.[b.dataset.hero]??null,heroPoses:{...(pref.heroPoses||{}),[h.who]:h.pose}});rerender();return}
   if(action==='wardrobe-tab'){if(!['poses','skins','gear'].includes(b.dataset.wardrobeTab))return;ui.wardrobe=b.dataset.wardrobeTab;rerender();return}
   if(action==='gear-slot'){if(!W.UNVRSLWardrobe?.slots.some(x=>x.id===b.dataset.gearSlot))return;ui.gearSlot=b.dataset.gearSlot;rerender();return}
   if(action==='equip-item'){
     const ward=W.UNVRSLWardrobe,h=heroInfo(m);if(!ward||!h.look)return;
     const slot=b.dataset.itemSlot,items=slot==='skin'?ward.skins(h.who):ward.slotsFor(h.who).find(x=>x.id===slot)?.items;
     const item=items?.find(x=>x.id===b.dataset.item);if(!item||!ward.eligible(item.req,h.progress))return;
     const pref=read(),look=ward.normalize(slot==='skin'?{...ward.defaultLook(),skin:item.id}:{...h.look,[slot]:item.id},h.who,h.progress);
     write({...pref,looks:{...(pref.looks||{}),[h.who]:look}});rerender();return;
   }
   if(action==='choose-pose'){const h=heroInfo(m);if(!h.unlocked.includes(b.dataset.pose))return;const pref=read();write({...pref,hero:h.who,heroPose:b.dataset.pose,heroPoses:{...(pref.heroPoses||{}),[h.who]:b.dataset.pose}});rerender();return}
   if(action==='challenges'){ui.view='challenges';ui.viewWeek=null;ui.challengeFilter='Все';W.closeModal?.();rerender();scrollTop();return}
   if(action==='challenge-filter'){if(!['Все','Силовые','Связки','На время'].includes(b.dataset.challengeFilter))return;ui.challengeFilter=b.dataset.challengeFilter;rerender();return}
   if(action==='challenge-preset'){const preset=W.UNVRSLArcadePresets?.byId(b.dataset.presetId);if(!preset)return;const h=heroInfo(m);const ticket={kind:'challenge-free',challengeId:'preset:'+preset.id,owner:user(),hero:h.who,at:Date.now()};if(typeof W.clientFreeWorkoutPresetV843!=='function')return W.toast?.('Конструктор ещё загружается');return W.clientFreeWorkoutPresetV843(ticket,preset.id)}
   if(action==='replay-skin'){if(W.UNVRSLGymLife?.replay())return;const node=D.querySelector('#start .arcade-hq-hero');if(node)W.UNVRSLSkinMotion?.replay(node);return}
   if(action==='challenge-free'){
     const h=heroInfo(m);if(h.progress.challenges?.find(c=>c.id==='free')?.unlocked)return;
     const ticket={kind:'challenge-free',challengeId:'free',owner:user(),hero:h.who,at:Date.now()};
     if(typeof W.clientFreeWorkoutChallengeV842!=='function')return W.toast?.('Конструктор тренировки ещё загружается');
     return W.clientFreeWorkoutChallengeV842(ticket);
   }
   if(action==='map'){ui.view='map';ui.viewWeek=null;rerender();scrollTop();return}
   if(action==='back'||action==='summary-back'){ui.view='week';ui.viewWeek=null;W.closeModal?.();rerender();scrollTop();return}
   if(action==='view-week'){
     const idx=Number(b.dataset.weekIndex),w=m.weeks[idx];if(!w||idx>m.current){if(idx===m.current+1&&m.nextWeekOpen){ui.viewWeek=m.current;ui.view='summary';rerender()}return;}
     ui.viewWeek=idx;ui.view='week';rerender();scrollTop();return;
   }
   if(action==='summary'){ui.view='summary';W.closeModal?.();rerender();scrollTop();return}
   const v=viewModel(m);
   if(action==='day')return startDay(v,Number(b.dataset.dayIndex));
   if(action==='next'){const idx=v.week.days.indexOf(v.next);if(idx>=0)return startDay(v,idx)}
   if(action==='restart-cycle'){
     if(!m.finished||v.archived||S().current)return;
     if(!W.confirm('Начать новый цикл Аркады с W1? Зачёты прошлого цикла останутся в локальном архиве, а обычная история и расчёты весов не изменятся.'))return;
     const ledger=game(),track=trackFor(m.entry,ledger),number=Number(track.cycle)||1;
     const previous={cycle:number,finishedAt:Date.now(),records:track.records||[],closedWeeks:track.closedWeeks||[],victoryHero:track.victoryHero??A.weekWinner(m.week)};
     const key=trackKey(m.entry),fresh={cycle:number+1,records:[],closedWeeks:[],archive:[...(track.archive||[]),previous]};
     const saved=saveGame({...ledger,receipt:ledger.receipt?.planKey===m.entry.key?null:ledger.receipt,tracks:{...(ledger.tracks||{}),[key]:fresh}});
     if(!saved)return W.toast?.('Не удалось сохранить новый цикл Аркады');
     ui.view='week';ui.viewWeek=null;rerender();scrollTop();return;
   }
   if(action==='advance'&&v.current===m.current&&v.nextWeekOpen&&v.nextWeek){
     if(!v.week.complete&&v.week.total&&!W.confirm('Перейти к следующей неделе? Пропущенные тренировки не будут засчитаны.'))return;
     const track=trackFor(v.entry),closedWeeks=[...new Set([...(track.closedWeeks||[]),v.week.n])];
     storeTrack(v.entry,{...track,closedWeeks});ui.view='week';ui.viewWeek=null;rerender();scrollTop()
   }

 });
 // The summary modal is never replaced. Offer a single explicit return to the
 // campaign only after a real matching session was durably saved.
 W.addEventListener('unvrsl:workout-completed',e=>{
   const id=String(e.detail?.sessionId||'');
   const challengeCredited=reconcileChallengeReceipt(id)||(game().challengeRecords||[]).some(r=>r.sessionId===id);
   if(challengeCredited&&!S().current&&mode()==='arcade'){
     ui.view='challenges';ui.viewWeek=null;rerender();
     const sheet=D.getElementById('sheet');if(sheet&&D.getElementById('modal')?.classList.contains('show')&&!sheet.querySelector('[data-arcade-action="challenges"]')){
       const box=D.createElement('div');box.className='arcade-summary-return';box.innerHTML=act('challenges','К испытаниям','btn primary full');sheet.append(box)
     }
     return
   }
   const credited=reconcileReceipt(id)||Object.values(game().tracks||{}).some(t=>(t.records||[]).some(r=>r.sessionId===id));
   if(S().current)return;
   if(!credited||mode()!=='arcade'){rerender();return;}
   const m=model();
   const wi=m?.weeks.findIndex(w=>w.days.some(d=>String(d.result?.session.id||'')===id));
   if(wi==null||wi<0)return;
   ui.viewWeek=wi;ui.view=m.weeks[wi].complete?'summary':'week';
   rerender();
   const sheet=D.getElementById('sheet');
   if(sheet&&D.getElementById('modal')?.classList.contains('show')&&!sheet.querySelector('[data-arcade-action="summary"]')){
     const holder=D.createElement('div');holder.className='arcade-summary-return';
     holder.innerHTML=act(m.weeks[wi].complete?'summary':'back',m.weeks[wi].complete?'Итоги недели · Аркада':'Вернуться в Аркаду','btn primary full');
     sheet.append(holder)
   }
 });
 for(const n of ['unvrsl:app-ready','unvrsl:client-ready','unvrsl:storage-hydrated','unvrsl:auth-changed','unvrsl:cloud-modules-settled']){
   W.addEventListener(n,()=>{install();refreshOwner();if(!S().current)rerender()})
 }
 W.addEventListener('click',e=>{if(!S().current&&e.target?.closest?.('.nav button[data-p="start"]'))install()},true);
 W.UNVRSLArcade={openStart,mode,model,install,resolveLaunch,captureStarted,challengeDraftAllowed};
 install();
})();

