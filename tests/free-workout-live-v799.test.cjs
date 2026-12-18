const test=require('node:test'),assert=require('node:assert/strict'),L=require('../free-workout-live.js');
const ex=(id,done=false,group=null)=>({n:id,programExerciseId:id,superGroup:group,set:[{ok:done,w:68,r:10},{ok:false,w:70}]});
const current=(...es)=>({id:'s',programId:'free-workout-v335-owner',ex:es});
test('only active owned free workout is mutable',()=>{const c=current();assert(L.isActive(c,[],'owner'));assert(!L.isActive(c,[],'other'));assert(!L.isActive({...c,ended:1},[],'owner'));assert(!L.isActive({...c,programId:'regular'},[],'owner'));});
test('append keeps current recorded values and unique source IDs',()=>{const e=ex('old',true),c=current(e);const b={id:'new',sets:[{w:22.5,r:9}]};assert(L.append(c,b,[ex('new')]));assert.equal(c.ex[0],e);assert.equal(c.ex[0].set[0].w,68);assert.equal(c.freeWorkoutLiveBlocks[0],b);assert(!L.append(c,b,[ex('new')]));});
test('remove only unstarted exercise and remap focus index and input',()=>{const a=ex('a',true),b=ex('b'),d=ex('d'),c=current(a,b,d);c.focusState={token:'2:1',inputs:{key:'2:1',weight:'45'},cardioTimers:{'1:0':{end:12},'2:0':{end:42}},rest:{end:100}};c.loadCalibrationDraft={ei:2};c.freeWorkoutLiveBlocks=[{id:'b'},{id:'d'}];assert(L.remove(c,1));assert.deepEqual(c.ex,[a,d]);assert.equal(c.focusState.token,'1:1');assert.equal(c.focusState.inputs.weight,'45');assert.equal(c.focusState.inputs.key,'1:1');assert.deepEqual(c.focusState.cardioTimers,{'1:0':{end:42}});assert.equal(c.focusState.rest.end,100);assert.equal(c.loadCalibrationDraft.ei,1);assert.deepEqual(c.freeWorkoutLiveBlocks,[{id:'d'}]);});
test('partially completed group retains all completed sets and skips pending',()=>{const a=ex('a',true,'g'),b=ex('b',false,'g'),c=current(a,b,ex('c'));c.focusState={token:'1:0',inputs:{key:'1:0'}};assert(L.remove(c,0));assert.equal(c.ex.length,3);assert.deepEqual(a.set[0],{ok:true,w:68,r:10});assert(a.set[1].skipped);assert(b.set.every(s=>s.skipped));assert(!c.ex[2].set[0].skipped);assert.equal(c.focusState.token,undefined);assert.equal(c.focusState.inputs,undefined);assert(!L.remove(c,0));});
test('warmup history stays and removing last unstarted entry can be followed by append',()=>{const a=ex('a');a.warmup=[{ok:true,w:10}];const c=current(a);assert(L.remove(c,0));assert.equal(c.ex[0].warmup[0].w,10);const d=current(ex('z'));assert(L.remove(d,0));assert.equal(d.ex.length,0);assert(L.append(d,{id:'y'},[ex('y')]));});
test('moves complete exercise groups as units and remaps indexed workout state',()=>{
 const a=ex('a',true),b=ex('b',false,'group'),c=ex('c',false,'group'),d=ex('d'),s=current(a,b,c,d);
 s.focusState={token:'3:0',rest:{nextLabel:'d',end:500},cardioTimers:{'3:0':{end:30}}};
 s.loadCalibrationDraft={ei:3};s.exerciseStops=[{exerciseIndex:2}];
 assert(L.move(s,1,1));assert.deepEqual(s.ex,[a,d,b,c]);assert.equal(s.focusState.rest.end,500);assert.deepEqual(s.focusState.cardioTimers,{'1:0':{end:30}});assert.equal(s.loadCalibrationDraft.ei,1);assert.equal(s.exerciseStops[0].exerciseIndex,3);
 assert(!L.move(s,0,-1));assert.equal(s.ex[0].set[0].w,68);
});
test('editing rebuilds only remaining strength sets with session-local parameters',()=>{
 const a=ex('a',true),c=current(a),log=a.set[0],before=JSON.stringify(log),warmup=[{ok:true,w:20}];
 a.warmup=warmup;c.focusState={token:'0:1',inputs:{key:'0:1'},rest:{end:500}};
 assert(L.editStrength(c,0,{count:2,lo:9,hi:12,rpe:8,rest:75,weight:62.5}));
 assert.equal(a.set[0],log);assert.equal(JSON.stringify(a.set[0]),before);assert.equal(a.warmup,warmup);
 assert.deepEqual(a.set.slice(1).map(s=>[s.w,s.targetRepMin,s.targetRepMax,s.rest]),[[62.5,9,12,75],[62.5,9,12,75]]);
 assert.equal(c.freeWorkoutLiveBlocks[0].id,'a');assert.equal(c.focusState.rest.end,500);assert.equal(c.focusState.inputs,undefined);
 assert(L.editStrength(c,0,{count:1,lo:7,hi:7,rpe:7,rest:0,weight:null}));
 assert.equal(a.set[1].w,'');assert.equal(c.freeWorkoutLiveBlocks.length,1);assert.equal(c.freeWorkoutLiveBlocks[0].weightMode,'auto');
});
