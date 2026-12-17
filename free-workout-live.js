'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.UNVRSLFreeWorkoutLive=api})(typeof window!=='undefined'?window:null,()=>{
  const pending=s=>!s.ok&&!s.skipped;
  function isActive(c,programs,owner){
    if(!c||c.ended||c.pendingCompletion||!Array.isArray(c.ex)||!owner)return false;
    const id=String(c.programId||'');if(id===`free-workout-v335-${owner}`)return true;
    return !!(programs||[]).find(p=>String(p.id)===id&&p.isFreeWorkout&&p.isClientFreeWorkout&&String(p.ownerUserId)===String(owner));
  }
  function append(c,block,entries){
    if(!c||c.ended||!block?.id||!Array.isArray(entries)||!entries.length||!Array.isArray(c.ex)||entries.some(e=>String(e.programExerciseId)!==String(block.id)||!e.set?.length)||c.ex.some(e=>String(e.programExerciseId)===String(block.id)))return false;
    (c.freeWorkoutLiveBlocks||=[]).push(block);c.ex.push(...entries);return true;
  }
  const groupKey=e=>e.superGroup||e.g||null;
  function groups(c){
    const groups=[],seen=new Set();
    for(let i=0;i<c.ex.length;i++){
      const e=c.ex[i],key=groupKey(e);if(key&&seen.has(key))continue;if(key)seen.add(key);
      const indices=key?c.ex.flatMap((x,j)=>groupKey(x)===key?[j]:[]):[i],ex=indices.map(j=>c.ex[j]),sets=ex.flatMap(x=>x.set||[]);
      const done=sets.filter(s=>s.ok).length,recorded=done>0||ex.some(x=>(x.warmup||x.warmups||[]).some?.(s=>s.ok));
      groups.push({index:i,indices,names:[...new Set(ex.map(x=>x.n))],done,pending:sets.filter(pending).length,recorded});
    }return groups;
  }
  function transformState(c,indices,physical){
    const removed=new Set(indices),index=i=>removed.has(i)?null:physical?i-indices.filter(j=>j<i).length:i;
    const token=value=>{const parts=String(value??'').match(/^(\d+):(\d+)$/);if(!parts)return value;const i=index(+parts[1]);return i==null?null:`${i}:${parts[2]}`};
    const f=c.focusState;
    if(f){
      const t=token(f.token);if(t==null)delete f.token;else f.token=t;
      if(f.inputs?.key!=null){const k=token(f.inputs.key);if(k==null)delete f.inputs;else f.inputs.key=k;}
      for(const field of ['warmupInputs','cardioTimers'])if(f[field]&&typeof f[field]==='object')f[field]=Object.fromEntries(Object.entries(f[field]).map(([k,v])=>[token(k),v]).filter(([k])=>k!=null));
      if(f.rest?.nextLabel&&t==null)delete f.rest.nextLabel;
    }
    if(c.loadCalibrationDraft?.ei!=null){const i=index(+c.loadCalibrationDraft.ei);if(i==null)delete c.loadCalibrationDraft;else c.loadCalibrationDraft.ei=i}
    if(physical&&Array.isArray(c.exerciseStops))c.exerciseStops=c.exerciseStops.flatMap(x=>{const i=index(+x.exerciseIndex);return i==null?[]:[{...x,exerciseIndex:i}]});
  }
  function remove(c,index){
    const g=groups(c).find(x=>x.index===index);if(!g?.pending)return false;
    if(g.recorded){
      for(const i of g.indices)for(const s of c.ex[i].set||[])if(pending(s)){s.skipped=true;s.skipReason='free_workout_removed'}
      transformState(c,g.indices,false);return true;
    }
    const ids=new Set(g.indices.map(i=>String(c.ex[i].programExerciseId||'')).filter(Boolean));
    transformState(c,g.indices,true);
    c.ex=c.ex.filter((_,i)=>!g.indices.includes(i));
    if(Array.isArray(c.freeWorkoutLiveBlocks))c.freeWorkoutLiveBlocks=c.freeWorkoutLiveBlocks.filter(b=>!ids.has(String(b.id))||c.ex.some(e=>String(e.programExerciseId)===String(b.id)));
    return true;
  }
  return {isActive,append,groups,remove};
});
