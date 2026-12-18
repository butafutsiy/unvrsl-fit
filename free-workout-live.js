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
    remapExercises(c,index,physical);
  }
  function remapExercises(c,index,physical){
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
  function canMove(c,index,delta){
    if(delta!==-1&&delta!==1)return false;
    const all=groups(c),i=all.findIndex(g=>g.index===index),a=all[i],b=all[i+delta];
    return !!(a?.pending&&b?.pending&&a.indices.every((n,k)=>n===a.index+k)&&b.indices.every((n,k)=>n===b.index+k)&&
      (delta===1?a.index+a.indices.length===b.index:b.index+b.indices.length===a.index));
  }
  function move(c,index,delta){
    if(!canMove(c,index,delta))return false;
    const all=groups(c),i=all.findIndex(g=>g.index===index),a=all[Math.min(i,i+delta)],b=all[Math.max(i,i+delta)];
    const order=c.ex.map((_,j)=>j);order.splice(a.index,a.indices.length+b.indices.length,...b.indices,...a.indices);
    const prior=c.ex;remapExercises(c,j=>{const k=order.indexOf(j);return k<0?null:k},true);
    c.ex=order.map(j=>prior[j]);
    // Follow the new order, while keeping any unsaved inputs bound to their exercise.
    const next=c.ex.findIndex(e=>e.set?.some(pending));
    const f=c.focusState;
    if(f&&next>=0){
      const flow=typeof window!=='undefined'?window.WorkoutFocusFlow:null,row=flow?.next(c);
      f.token=row?flow.token(row):`${next}:${c.ex[next].set.findIndex(pending)}`;
      if(f.inputs?.key!==f.token)delete f.inputs;
      if(f.rest)delete f.rest.nextLabel;
    }
    return true;
  }
  function editStrength(c,index,values,block){
    const e=c.ex[index],g=groups(c).find(x=>x.indices.includes(index));
    if(!e?.programExerciseId||!g||!e.set?.some(pending)||e.kind==='cardio'||e.mode==='timer'||e.method&&e.method!=='STANDARD'||c.loadCalibrationDraft?.ei===index)return false;
    const {count,lo,hi,rpe,rest,weight}=values,rir=10-rpe,mutable=e.set.filter(pending);
    if(!Number.isInteger(count)||count<1||count>12||!Number.isInteger(lo)||lo<1||!Number.isInteger(hi)||hi<lo||hi>100||!Number.isFinite(rpe)||rpe<6||rpe>10||!Number.isInteger(rest)||rest<0||rest>600||weight!==null&&(!Number.isFinite(weight)||weight<0||weight>999))return false;
    if(g.indices.length>1&&count!==mutable.length)return false;
    const old=e.set,remaining=old.length-mutable.length;
    if(remaining+count>12&&count>mutable.length)return false;
    const target={targetRpeMin:rpe,targetRpeMax:rpe,targetRirMin:rir,targetRirMax:rir};
    const make=()=>({ok:false,w:weight??'',r:'',rpe:'',targetRepMin:lo,targetRepMax:hi,rMin:lo,rMax:hi,rest,...target,...(weight===null?{}:{manualOverride:true,weightSource:'manual'})});
    let used=0;const next=old.flatMap(s=>!pending(s)?[s]:used++<count?[make()]:[]);
    while(next.length<remaining+count)next.push(make());
    let last=0;
    for(const [position,s] of next.entries()){
      if(!pending(s)){last=Math.max(last,Number(s.n)||0);continue;}
      // Use physical position, including completed entries, without modifying their objects.
      s.n=Math.max(last+1,position+1);last=s.n;
    }
    e.set=next;e.rest=rest;Object.assign(e,target,{target:rpe});
    const source={...block,id:e.programExerciseId,n:e.n,kind:e.kind,method:'STANDARD',sourceId:e.sourceId,exerciseId:e.exerciseId,repMin:lo,repMax:hi,reps:{mode:'manual',min:lo,max:hi},weightMode:weight===null?'auto':'manual',rpe,rir,rest,parameterOverrides:{...(block?.parameterOverrides||{}),weight:{mode:weight===null?'auto':'manual'},rest:{mode:'manual',value:rest}},sets:next.map(s=>({w:pending(s)?weight??0:s.assignedW??s.w,r:lo,rMin:lo,rMax:hi,rest,...target}))};
    c.freeWorkoutLiveBlocks=(c.freeWorkoutLiveBlocks||[]).filter(b=>String(b.id)!==String(source.id));c.freeWorkoutLiveBlocks.push(source);
    const f=c.focusState;
    if(f){
      if(String(f.inputs?.key||'').startsWith(`${index}:`))delete f.inputs;
      const si=next.findIndex(pending);
      if(String(f.token||'').startsWith(`${index}:`))f.token=`${index}:${si}`;
      if(f.rest)delete f.rest.nextLabel;
    }
    return true;
  }
  return {isActive,append,groups,remove,canMove,move,editStrength};
});
