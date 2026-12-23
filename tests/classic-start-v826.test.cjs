'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('classic-start.js','utf8'), domain=require('../workout-domain.js'),dayEffort=require('../program-day-effort.js');
function runtime(role='trainer'){
 const clicks={},store=new Map(),root={innerHTML:'',classList:{contains:()=>true}},modal={html:''};let saved=0,preview=null,free=0;
 const exercise={n:'Жим',method:'STANDARD',rpe:8,sets:[{w:95,r:8}]};
 const p=(id,n)=>({id,name:n,weeks:[1,2,3,4,5,6,7,8].map(i=>({n:i,intensityMin:i===2?75:70,intensityMax:i===2?80:75,rpeMin:7,rpeMax:8,days:[{id:id+'-'+i,name:'Верх',ex:[exercise]}]}))});
 const programs=[p('one','Обычная'),p('two','Без SLDR и UNVRSL'),{...p('deleted','Удалённая'),archived:true}];
 const w={cloud:{user:{id:'qa'},profile:{role}},unvrslTrainerMode:()=>role==='trainer',st:{accountOwnerId:'qa',programs,startProgramId:'two',primaryProgramId:'one',startProgramWeeks:{two:2},sessions:[],current:null},WorkoutDomain:domain,unvrslDayEffortV545:dayEffort,UNVRSLArcade:{mode:()=>'classic'},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},document:{addEventListener:(name,fn)=>clicks[name]=fn,getElementById:()=>root},confirm(){return true},save(){saved++},startPage(){w.UNVRSLClassicStart.render(root,'')},nav(){},modal(html){modal.html=html},closeModal(){modal.html=''},previewPrimaryProgramDay(...args){preview=args},clientFreeWorkoutOpenV334(){free++}};
 w.window=w;vm.createContext(w);vm.runInContext(source,w);
 const click=(action,attrs={})=>clicks.click({target:{closest:()=>({dataset:{classicAction:action,...attrs},closest:()=>true})},preventDefault(){}});
 return {w,root,modal,click,store,values:()=>({saved,preview,free})};
}
test('Classic shows previously chosen program and one eight-week grid, no duplicate modal carousel',()=>{
 const x=runtime(),C=x.w.UNVRSLClassicStart;assert.equal(C.selected().id,'two');assert.equal(C.savedWeek(C.selected()),2);
 C.render(x.root,'<tabs/>');assert.match(x.root.innerHTML,/Без SLDR и UNVRSL/);assert.doesNotMatch(x.root.innerHTML,/start-program-strip/);
 assert.equal((x.root.innerHTML.match(/data-classic-action="week"/g)||[]).length,8);
 assert.match(x.root.innerHTML,/75–80%/);assert.match(x.root.innerHTML,/W2/);
 assert.equal(x.values().saved,0);
 x.click('week',{week:'8'});assert.equal(C.savedWeek(C.selected()),8);assert.equal(x.values().saved,0);
 x.click('day',{dayIndex:'0'});assert.deepEqual(x.values().preview,['two',7,0]);assert.equal(x.w.st.startProgramWeeks.two,8);
});
test('program selection does not change primary and retains previous per-program week',()=>{
 const x=runtime(),C=x.w.UNVRSLClassicStart;x.click('program');
 assert.match(x.modal.html,/Выбрать программу/);assert.ok(x.modal.html.indexOf('Без SLDR')<x.modal.html.indexOf('Обычная'));
 x.click('week',{week:'5'});x.click('choose-program',{programKey:'one'});assert.equal(C.selected().id,'one');
 x.click('week',{week:'3'});x.click('choose-program',{programKey:'two'});assert.equal(C.savedWeek(C.selected()),5);assert.equal(x.w.st.primaryProgramId,'one');assert.equal(x.values().saved,0);
 x.click('free');assert.equal(x.values().free,1);
});
test('active draft is never replaced by Classic actions',()=>{
 const x=runtime();x.w.st.current={id:'active'};x.click('day',{dayIndex:'0'});assert.equal(x.values().preview,null);
});
test('client route uses only current assigned list, revoked plans not launched',()=>{
 const x=runtime('client'),C=x.w.UNVRSLClassicStart;x.w.__unvrslClientRuntimeUserIdV519='qa';x.w.st.clientPrimaryProgramKey='coach:one';x.w.st.clientProgramWeeks={'coach:one':4};
 x.w.unvrslArcadeClientPrograms=()=>[{key:'coach:one',id:'one',name:'Назначенная',weeks:8,kind:'coach',p:x.w.st.programs[0]}];
 assert.equal(C.available().length,1);assert.equal(C.savedWeek(C.selected()),4);C.render(x.root,'');assert.doesNotMatch(x.root.innerHTML,/Без SLDR/);
 x.click('day',{dayIndex:'0'});assert.deepEqual(x.values().preview,['one',3,0]);
 x.w.unvrslArcadeClientPrograms=()=>[];x.click('day',{dayIndex:'0'});assert.equal(x.values().saved,1);C.render(x.root,'');assert.match(x.root.innerHTML,/Нет доступных программ/);
});
test('for a new account no previous account choices or source programs appear',()=>{
 const x=runtime(),C=x.w.UNVRSLClassicStart;x.click('week',{week:'5'});
 x.w.cloud.user.id='other';assert.equal(C.available().length,0);assert.equal(C.render(x.root,'tabs'),false);
});
test('Classic visibly marks actual saved workouts and allows repeating them',()=>{
 const x=runtime(),C=x.w.UNVRSLClassicStart;
 x.w.st.sessions=[{id:'old',programId:'two',programDayId:'two-2',w:2,date:'2026-12-22',ended:1,userId:'qa'},{id:'draft',programId:'two',programDayId:'two-2',w:2,date:'2026-12-23',ended:1,pendingCompletion:true,userId:'qa'}];
 C.render(x.root,'tabs');assert.match(x.root.innerHTML,/Выполнено · 22.12/);assert.doesNotMatch(x.root.innerHTML,/Повторить/);assert.match(x.root.innerHTML,/>Старт<\/button>/);assert.match(x.root.innerHTML,/1 из 1 выполнено/);assert.doesNotMatch(x.root.innerHTML,/Выполнено · 23.12/);
});

test('new cycle requires final completed week, preserves history, starts W1 and scopes visual marks to new cycle',()=>{
 const x=runtime(),C=x.w.UNVRSLClassicStart;const p=C.selected();
 x.click('week',{week:'8'});C.render(x.root,'tabs');assert.doesNotMatch(x.root.innerHTML,/Начать новый цикл/);
 const ended=Date.now()-1000;
 x.w.st.sessions=[{id:'one-old',programId:'two',programDayId:'two-1',w:1,date:'2026-12-22',started:ended-1000,ended,userId:'qa'},{id:'test',programId:'two',programDayId:'two-8',w:8,date:'2026-12-23',started:ended-1000,ended,userId:'qa'}];
 C.render(x.root,'tabs');assert.match(x.root.innerHTML,/Начать новый цикл/);
 const history=JSON.stringify(x.w.st.sessions),programs=JSON.stringify(x.w.st.programs);
 x.w.confirm=()=>false;x.click('restart-cycle');assert.equal(C.savedWeek(p),8);
 x.w.confirm=()=>true;x.click('restart-cycle');assert.equal(C.savedWeek(p),1);
 assert.equal(JSON.stringify(x.w.st.sessions),history);assert.equal(JSON.stringify(x.w.st.programs),programs);assert.equal(x.values().saved,0);
 C.render(x.root,'tabs');assert.match(x.root.innerHTML,/Цикл 2/);assert.match(x.root.innerHTML,/0 из 1 выполнено/);
 x.click('day',{dayIndex:'0'});assert.deepEqual(x.values().preview,['two',0,0]);
 const nextTime=Date.now()+1000;x.w.st.sessions.push({id:'new-day',programId:'two',programDayId:'two-1',w:1,date:'2026-12-23',started:nextTime,ended:nextTime+1000,userId:'qa'});
 C.render(x.root,'tabs');assert.match(x.root.innerHTML,/1 из 1 выполнено/);assert.match(x.root.innerHTML,/Выполнено · 23.12/);
 x.click('week',{week:'8'});C.render(x.root,'tabs');assert.doesNotMatch(x.root.innerHTML,/Начать новый цикл/);
});
