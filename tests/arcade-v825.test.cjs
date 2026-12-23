'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../arcade-domain.js'),W=require('../workout-domain.js');
const reg=W.registry([]);
const ex={id:'ex',n:'Жим',method:'STANDARD',loadType:'external_total',sets:[{w:100,r:8},{w:100,r:8}]};
const program={id:'plan-a',name:'QA plan',weeks:[1,2,3].map(n=>({n,days:[{id:'d'+n+'a',name:'Верх',ex:[ex]},{id:'d'+n+'b',name:'Низ',ex:[ex]}]}))};
const plan=A.normalizeProgram(program);
const set=(opts={})=>({w:90,r:8,ok:true,targetRepMin:8,targetRepMax:10,rpe:8,...opts});
const session=(id,d='d1a',w=1,extra={})=>({id,programId:'plan-a',programDayId:d,w,date:'2026-12-21',ended:1,userId:'qa',ex:[{n:'Жим',method:'STANDARD',loadType:'external_total',set:[set()]}],...extra});
const derive=(sessions,opts={},p=plan)=>A.derive(p,sessions,{today:'2026-12-23',owner:'qa',domain:W,registry:reg,...opts});
test('a saved partial day counts once, work and target adherence remain separate',()=>{
 const one=session('s1'),two=session('s2','d1a',1,{date:'2026-12-22',ex:[{...one.ex[0],set:[set({r:6,rpe:9}),set({ok:false}),set({warmup:true})]}]});
 const snapshots=JSON.stringify([program,one,two]);
 const m=derive([one,two,session('other-uid','d1b',1,{userId:'other'}),session('pending','d1b',1,{pendingCompletion:true}),session('wrong-plan','d1b',1,{programId:'plan-b'})]);
 assert.equal(m.week.completed,1);assert.equal(m.week.total,2);assert.equal(m.week.work,1);assert.equal(m.week.plannedSets,4);assert.equal(m.week.repKnown,1);assert.equal(m.week.repMet,0);assert.equal(m.next.id,'d1b');assert.equal(JSON.stringify([program,one,two]),snapshots);
});
test('saved adapted workouts can finish week; next week open independently of rep targets',()=>{
 const m=derive([session('a'),session('b','d1b',1,{ex:[{...session('a').ex[0],set:[set({r:4})]}]})]);
 assert.equal(m.week.complete,true);assert.equal(m.next,null);assert.equal(m.nextWeekOpen,true);
 const next=derive([session('a'),session('b','d1b')],{selectedIndex:1});assert.equal(next.week.n,2);
});
test('an unfinished undated week advances when seven days elapse',()=>{
 const m=derive([session('a')],{today:'2026-12-28'});assert.equal(m.week.n,2);assert.equal(m.weeks[0].completed,1);
});
test('scheduled dates and manual moves decide availability without altering source',()=>{
 const dated=structuredClone(program);dated.weeks.forEach((week,i)=>{week.days[0].date='2026-12-'+(21+i*3);week.days[1].date='2026-12-'+(22+i*3)});
 const p=A.normalizeProgram(dated);
 const early=derive([],{today:'2026-12-20',selectedIndex:2},p);assert.equal(early.week.n,1);assert.equal(early.futureWeek,true);assert.equal(early.nextWeekOpen,false);
 const later=derive([session('a')],{today:'2026-12-24'},p);assert.equal(later.week.n,2);assert.equal(later.weeks[0].completed,1);
 const moved=derive([session('a')],{calendar:{'2026-12-22':{removed:true},'2026-12-23':{kind:'program',programId:'plan-a',weekIndex:0,dayIndex:1}}},p);
 assert.equal(moved.week.days[1].date,'2026-12-23');assert.equal(dated.weeks[0].days[1].date,'2026-12-22');
});
test('no target guessed from actual repetitions, invalid/warmup/skipped work excluded',()=>{
 const s=session('s','d1a',1,{ex:[{n:'Жим',loadType:'external_total',method:'STANDARD',set:[{ok:true,w:90,r:8},set({skipped:true}),set({warmup:true}),set({r:0})]}]});
 const res=A.evaluateSession(s,W,reg);assert.equal(res.work,1);assert.equal(res.repKnown,0);
});
test('remote and builtin day identity does not accept a session from another program',()=>{
 const routine=[{w:1,c:'A',t:'Test',e:[{n:'Жим',s:2}]}];
 const remote=A.normalizeProgram({id:'remote-x',title:'Remote'},'remote',routine),builtin=A.normalizeProgram({id:'__builtin_cycle__',name:'Builtin'},'builtin',routine);
 const remoteSession={...session('r'),programId:null,programDayId:null,planId:'remote-x',c:'A',name:'Test'};
 const builtinSession={...remoteSession,id:'builtin',planId:null,builtinCycle:true};
 assert.equal(derive([remoteSession,builtinSession],{},remote).week.completed,1);
 assert.equal(derive([remoteSession,builtinSession],{},builtin).week.completed,1);
 assert.equal(derive([remoteSession],{},builtin).week.completed,0);
});
test('assets and entry point are in the release shell',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(html,/arcade-domain\.js\?v=\d+/);assert.match(html,/arcade-ui\.js\?v=\d+/);assert.match(html,/arcade\.css\?v=\d+/);assert.match(sw,/assets\/arcade\//);
 for(const who of ['kettlebell','plate','shaker','sneaker'])for(const state of ['normal','ready','celebrate','focus','surprise','tired','recovery','trophy'])assert.ok(fs.existsSync('assets/arcade/'+who+'/'+state+'.svg'));
});
test('a completely missed undated week expires by its anchor; future stages do not unlock immediately',()=>{
 const first=derive([],{anchorDate:'2026-12-21',anchorIndex:0,today:'2026-12-23'});
 assert.equal(first.week.n,1);assert.equal(first.nextWeekOpen,false);
 const later=derive([],{anchorDate:'2026-12-21',anchorIndex:0,today:'2026-12-28'});
 assert.equal(later.week.n,2);assert.equal(later.weeks[0].completed,0);assert.equal(later.nextWeekOpen,false);
});
test('a long break never jumps across multiple undated weeks or treats actual reps as the target',()=>{
 const m=derive([],{anchorDate:'2026-10-01',anchorIndex:0,today:'2026-12-23'});
 assert.equal(m.week.n,2);
 const s=session('s','d1a',1,{ex:[{n:'Жим',method:'STANDARD',loadType:'external_total',set:[{ok:true,w:90,r:5,plannedReps:8}]}]});
 const result=A.evaluateSession(s,W,reg);
 assert.equal(result.repKnown,1);assert.equal(result.repMet,0);
});
test('transparent PNG sprite atlases include fourteen different poses per character',()=>{
 const manifest=JSON.parse(fs.readFileSync('assets/arcade/manifest.json','utf8')),ui=fs.readFileSync('arcade-ui.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
 for(const [who,states] of Object.entries(manifest)){
  assert.equal(new Set(states).size,14);
  const bytes=fs.readFileSync('assets/arcade/'+who+'.png');
  assert.equal(bytes.readUInt32BE(16),1280);assert.equal(bytes.readUInt32BE(20),1280);
  assert.ok(bytes.includes(Buffer.from('tRNS')),'indexed PNG must have alpha transparency');
  for(const s of states)assert.ok(fs.existsSync('assets/arcade/'+who+'/'+s+'.svg'));
 }
 assert.match(ui,/const atlas=.*assets\/arcade\//);assert.match(ui,/background-image:url\('.*atlas/);
 const atlasVersion=ui.match(/\.png\?v=(\d+)/)?.[1];assert.ok(atlasVersion);assert.ok(sw.includes('.png?v='+atlasVersion));
});
