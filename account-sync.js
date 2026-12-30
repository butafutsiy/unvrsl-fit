'use strict';
(()=>{
  if(window.__unvrslAccountSync)return;
  window.__unvrslAccountSync=true;

  const META_KEY='unvrsl-account-sync-meta-v1';
  const DEVICE_KEY='unvrsl-device-id-v1';
  let suppress=false,timerId=null,inflight=null,syncOwner=null,lastUserId=null,conflictRetries=0;
  let localRevision=0,uploadedRevision=-1;
  const structuredCache=new Map(),uploadedSessions=new Map(),attempts=new Map(),weightSignatures=new Map();
  const owner=()=>String(window.cloud?.user?.id||window.st?.accountOwnerId||'local');
  const localSignatures=new Map(),draftSignatures=new Map();
  function draftSignature(state){
    if(!state?.current)return null;
    const draft={...state.current};
    delete draft.scrollY;
    return JSON.stringify(draft);
  }
  function signature(value){return JSON.stringify(value,(k,v)=>{if(v&&typeof v==='object'&&!Array.isArray(v)){const out={};for(const key of Object.keys(v).sort())if(key!=='__proto__')Object.defineProperty(out,key,{value:v[key],enumerable:true});return out}return v})}
  function stateSignature(value){const x={...(value||{})};delete x.storageRevision;if(x.current){x.current={...x.current};delete x.current.scrollY}return signature(x)}
  const BACKGROUND_MS=180000, DIRTY_MS=15000, MAX_BACKOFF=600000;

  const clone=x=>{try{return JSON.parse(JSON.stringify(x))}catch(e){return null}};
  const parse=x=>{try{return x?JSON.parse(x):null}catch(e){return null}};
  const metadataCache=new Map();let memoryDeviceId=null;
  function readLocal(key){try{return localStorage.getItem(key)}catch(_){return null}}
  function deviceId(){
    let id=memoryDeviceId||readLocal(DEVICE_KEY);
    if(!id){id='d_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);try{localStorage.setItem(DEVICE_KEY,id)}catch(_){}}
    memoryDeviceId=id;return id;
  }
  function metaKey(){return META_KEY+':'+String(typeof window!=='undefined'?window.cloud?.user?.id||window.st?.accountOwnerId||'local':'local')}
  function meta(){
    const key=metaKey(),value=metadataCache.get(key)||parse(readLocal(key))||{localModifiedAt:0,lastSyncedAt:0,lastUserId:typeof window!=='undefined'?window.st?.accountOwnerId||null:null};
    if(typeof window!=='undefined'&&window.__unvrslStorageModeV393==='indexeddb')return{...value,localModifiedAt:Math.max(Number(value.localModifiedAt||0),Number(window.st?.storageRevision||0))};
    return value;
  }
  function setMeta(patch){const key=metaKey(),m={...meta(),...patch};metadataCache.set(key,m);try{localStorage.setItem(key,JSON.stringify(m))}catch(_){}return m}
  function markLocal(){if(!suppress){localRevision++;setMeta({localModifiedAt:Date.now()});window.__unvrslSyncState={status:'pending',owner:window.cloud?.user?.id||st?.accountOwnerId||null};window.dispatchEvent(new CustomEvent('unvrsl:sync-state'))}}
  function arr(x){return Array.isArray(x)?x:[]}
  function doneCount(session){return arr(session?.ex).reduce((sum,e)=>sum+arr(e?.set).filter(x=>x?.ok).length,0)}
  function sessionTime(s){for(const value of [s?.ended,s?.endedAt,s?.started,s?.startedAt,s?.date]){if(typeof value==='number'&&Number.isFinite(value))return value;const num=Number(value);if(Number.isFinite(num)&&num>1e11)return num;const parsed=typeof value==='string'?Date.parse(value):NaN;if(Number.isFinite(parsed))return parsed}return 0}
  // An edited completed workout must win over its older cloud snapshot even
  // when the edit reduces the number of completed sets or changes the date.
  function sessionScore(s){return Math.max(sessionTime(s),Number(s?.editedAt||0))+doneCount(s)*10}
  function mergeByKey(first,second,keyFn,scoreFn){
    const map=new Map();
    for(const item of [...arr(first),...arr(second)]){
      if(!item)continue;const key=keyFn(item);if(!key)continue;
      const old=map.get(key);if(!old||scoreFn(item)>scoreFn(old))map.set(key,clone(item));
    }
    return [...map.values()]
  }
  function mergeStates(local,remote,remoteStamp=0){
    local=clone(local)||{};remote=clone(remote)||{};
    const lm=Number(meta().localModifiedAt||0),preferRemote=remoteStamp>lm;
    const first=preferRemote?remote:local,second=preferRemote?local:remote;
    const base=preferRemote?{...local,...remote}:{...remote,...local};
    base.sessions=mergeByKey(first.sessions,second.sessions,x=>String(x.id||''),sessionScore).sort((a,b)=>sessionTime(a)-sessionTime(b));
    base.bw=mergeByKey(first.bw,second.bw,x=>String(x.d||''),x=>Number(x.updatedAt||x.t||x.ts||0)).sort((a,b)=>String(a.d||'').localeCompare(String(b.d||'')));
    base.deletedBodyweights=mergeByKey(first.deletedBodyweights,second.deletedBodyweights,x=>String(x?.d||x||''),x=>Number(x?.at||x?.t||0));
    const weightStamp=new Map(base.bw.map(x=>[String(x.d||'').slice(0,10),Number(x.updatedAt||x.t||x.ts||0)]));
    base.deletedBodyweights=base.deletedBodyweights.filter(x=>{const d=String(x?.d||x||'').slice(0,10),deletedAt=Number(x?.at||x?.t||0);return d&&deletedAt>=Number(weightStamp.get(d)||0)});
    const deletedWeights=new Set(base.deletedBodyweights.map(x=>String(x?.d||x||'').slice(0,10)).filter(Boolean));
    base.bw=base.bw.filter(x=>!deletedWeights.has(String(x.d||'').slice(0,10)));
    base.deletedSessionIds=[...new Set([...arr(local.deletedSessionIds),...arr(remote.deletedSessionIds)])];
    const deletedSessions=new Set(base.deletedSessionIds.map(String));base.sessions=base.sessions.filter(x=>!deletedSessions.has(String(x.id)));
    base.mealNutritionV1=(typeof window!=='undefined'?window.UNVRSLNutritionState:null)?.merge(local.mealNutritionV1,remote.mealNutritionV1,preferRemote)||base.mealNutritionV1;
    for(const field of ['programDeletedAt','programRestoredAt','programPurgedAt','templateDeletedAt']){
      base[field]={...local[field]};
      for(const [key,stamp] of Object.entries(remote[field]||{}))base[field][key]=Math.max(Number(stamp)||0,Number(base[field][key])||0);
    }
    base.builtinProgramPurgedAt=Math.max(Number(local.builtinProgramPurgedAt||0),Number(remote.builtinProgramPurgedAt||0));
    base.programTemplates=mergeByKey(first.programTemplates,second.programTemplates,x=>String(x.id||''),x=>Math.max(Number(x.updated||0),Number(x.created||0))).filter(x=>!base.templateDeletedAt['saved:'+x.id]);
    base.deletedProgramKeys=[...new Set([...arr(local.deletedProgramKeys),...arr(remote.deletedProgramKeys),...Object.keys(base.programDeletedAt)])]
      .filter(key=>Number(base.programRestoredAt[key]||0)<=Number(base.programDeletedAt[key]||0));
    const deletedPrograms=new Set(base.deletedProgramKeys);
    const programKeys=p=>[p.id&&`id:${p.id}`,!p.independentCopy&&p.isMasterPlan&&'seed:master-trainer-plan',!p.independentCopy&&p.seedId&&`seed:${p.seedId}`,p.cloudPlanId&&`cloud:${p.cloudPlanId}`,!p.independentCopy&&p.templateKey&&`template:${p.templateKey}`,!p.independentCopy&&(p.seedId||p.internetTemplate||p.femaleTemplate||p.templateKey)&&p.name&&`name:${String(p.name).toLowerCase().replace(/[·•]/g,' ').replace(/\s+/g,' ').trim()}`].filter(Boolean);
    base.programs=mergeByKey(first.programs,second.programs,x=>String(x.id||x.title||x.name||''),x=>Math.max(Number(x.updated||0),Number(x.updatedAt||0),Number(x.created||0),Number(x.createdAt||0))).filter(p=>!programKeys(p).some(k=>deletedPrograms.has(k)));
    const recovered=[...arr(local.programs),...arr(remote.programs)].filter(p=>programKeys(p).some(k=>deletedPrograms.has(k)))
      .map(p=>({id:String(p.id),program:p,deletedAt:Math.max(1,...programKeys(p).map(k=>Number(base.programDeletedAt[k]||0)))}));
    base.programTrash=mergeByKey([...arr(first.programTrash),...recovered],second.programTrash,x=>String(x.id||''),x=>Number(x.deletedAt||0))
      .filter(x=>x.program&&programKeys(x.program).some(k=>deletedPrograms.has(k))&&Math.max(0,...programKeys(x.program).map(k=>Number(base.programPurgedAt[k]||0)))<Number(x.deletedAt||1));
    base.seededPrograms={...(remote.seededPrograms||{}),...(local.seededPrograms||{})};
    base.templateVisibility={...(local.templateVisibility||{})};
    for(const [key,value] of Object.entries(remote.templateVisibility||{})){
      if(!base.templateVisibility[key]||Number(value?.at||0)>Number(base.templateVisibility[key]?.at||0))base.templateVisibility[key]=clone(value);
    }
    const visibilitySource=Number(remote.builtinProgramVisibilityUpdatedAt||0)>Number(local.builtinProgramVisibilityUpdatedAt||0)?remote:local;
    base.builtinProgramVisibilityUpdatedAt=Number(visibilitySource.builtinProgramVisibilityUpdatedAt||0);
    base.builtinProgramHidden=base.builtinProgramVisibilityUpdatedAt?!!visibilitySource.builtinProgramHidden:!!(local.builtinProgramHidden||remote.builtinProgramHidden);
    const builtinSource=Number(remote.builtinProgramNameUpdatedAt||0)>Number(local.builtinProgramNameUpdatedAt||0)?remote:local;
    if(builtinSource.builtinProgramName){base.builtinProgramName=builtinSource.builtinProgramName;base.builtinProgramNameUpdatedAt=builtinSource.builtinProgramNameUpdatedAt||0}
    base.remotePlans=mergeByKey(first.remotePlans,second.remotePlans,x=>String(x.id||''),x=>Number(x.version||x.updatedAt||0));
    for(const [field,stamp] of [['primaryProgramId','primaryProgramSelectedAt'],['clientPrimaryProgramKey','clientPrimaryProgramSelectedAt']]){
      const source=Number(remote[stamp]||0)>Number(local[stamp]||0)?remote:local;
      if(source[stamp]){base[field]=source[field];base[stamp]=source[stamp]}
    }
    base.customExercises=mergeByKey(first.customExercises,second.customExercises,x=>String(x.id||x.n||x.name||''),x=>Number(x.updatedAt||x.createdAt||0));
    base.favorites=[...new Set([...arr(remote.favorites),...arr(local.favorites)])];
    base.hiddenExercises=[...new Set([...arr(remote.hiddenExercises),...arr(local.hiddenExercises)])];
    base.aliases=preferRemote?{...(local.aliases||{}),...(remote.aliases||{})}:{...(remote.aliases||{}),...(local.aliases||{})};
    base.equipmentProfiles={...(remote.equipmentProfiles||{}),...(local.equipmentProfiles||{})};
    for(const [id,profile] of Object.entries(remote.equipmentProfiles||{})){
      const other=local.equipmentProfiles?.[id];
      if(other&&Number(profile.updatedAt||0)>Number(other.updatedAt||0))base.equipmentProfiles[id]=clone(profile);
    }
    base.equipmentDefaultByExercise=preferRemote?{...(local.equipmentDefaultByExercise||{}),...(remote.equipmentDefaultByExercise||{})}:{...(remote.equipmentDefaultByExercise||{}),...(local.equipmentDefaultByExercise||{})};

    // A session that is already present in history with `ended` can never be active again.
    // Also treat a fresh local `current: null` as an explicit completion/cancel state instead
    // of reviving an older remote current session during the next cloud reconcile.
    const completedById=new Map(base.sessions.filter(x=>x?.ended&&x?.id).map(x=>[String(x.id),x]));
    const completedSetsEqual=(a,b)=>JSON.stringify((a?.ex||[]).map(e=>(e?.set||[]).map(s=>[
      !!s.ok,String(s.w??''),String(s.r??''),String(s.rpe??''),String(s.rir??'')
    ])))===JSON.stringify((b?.ex||[]).map(e=>(e?.set||[]).map(s=>[
      !!s.ok,String(s.w??''),String(s.r??''),String(s.rpe??''),String(s.rir??'')
    ])))&&(a?.ex||[]).length===(b?.ex||[]).length;
    const closed=workoutStore.journal().closed;
    const validCurrent=x=>{
      if(!x||closed[x.id])return null;
      const completed=completedById.get(String(x.id));
      if(!completed)return x;
      // A pending draft already archived with the same completed sets must
      // never be revived after cloud reconcile. Keep unsynced local edits.
      return x.pendingCompletion&&!completedSetsEqual(x,completed)?x:null;
    };
    const lc=validCurrent(local.current),rc=validCurrent(remote.current);
    if(lc&&rc&&lc.id!==rc.id){base.current=lc;}else if(lc&&rc){
      const ls=sessionScore(lc),rs=sessionScore(rc);
      base.current=ls===rs?(preferRemote?rc:lc):(ls>rs?lc:rc);
    }else if(lc){
      base.current=lc;
    }else if(rc){
      base.current=(!local.current&&!preferRemote)?null:rc;
    }else base.current=null;
    return base;
  }
  async function waitCloud(){
    if(window.UNVRSL_SUPABASE_READY)try{await window.UNVRSL_SUPABASE_READY}catch(e){}
    for(let i=0;i<80;i++){
      if(window.cloud?.client)return window.cloud;
      await new Promise(r=>setTimeout(r,100));
    }
    return window.cloud||null;
  }
  window.accountSyncStatusText=function(){
    const user=window.cloud?.user,state=window.__unvrslSyncState;
    if(!user)return 'Программы сохранены только на этом устройстве. Войди для синхронизации.';
    const account=user.email||'Аккаунт подключён';
    const status=state?.owner!==user.id?'Ожидает синхронизации':state.status==='loading'?'Синхронизация…':state.status==='pending'?'Есть изменения на устройстве':state.status==='synced'?`Синхронизировано · ${new Date(state.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}`:'Синхронизация не завершена. Повтори при подключении к сети.';
    return `${account} · ${status}`;
  };
  function renderSyncStatus(){document.querySelectorAll?.('[data-account-sync-status]').forEach(el=>{const text=window.accountSyncStatusText();if(el.textContent!==text)el.textContent=text})}
  window.addEventListener('unvrsl:sync-state',renderSyncStatus);
  window.addEventListener('unvrsl:programs-rendered',renderSyncStatus);
  window.addEventListener('unvrsl:settings-opened',renderSyncStatus);
  renderSyncStatus();
  async function fetchAll(client,table,columns,userId,order){const out=[];for(let from=0;;from+=500){const r=await client.from(table).select(columns).eq('user_id',userId).order(order,{ascending:true}).range(from,from+499);if(r.error)throw r.error;out.push(...arr(r.data));if(arr(r.data).length<500)return out}}
  // Compare every row, including deletions. Device clocks can disagree.
  // Explicit sync and periodic full reads also cover legacy writers.
  async function readWorkouts(client,id,cache){
    if(cache?.versions && Date.now()-cache.fullReadAt<900000){
      const rows=await fetchAll(client,'workouts','id,updated_at',id,'id');
      if(rows.length===cache.versions.length&&rows.every((r,i)=>
        r.id===cache.versions[i][0]&&r.updated_at===cache.versions[i][1]))return cache;
    }
    const rows=await fetchAll(client,'workouts','id,payload,updated_at',id,'id');
    return {
      fullReadAt:Date.now(),
      versions:rows.every(r=>r.id!=null&&r.updated_at)?rows.map(r=>[r.id,r.updated_at]):null,
      sessions:rows.map(r=>r.payload).filter(x=>x&&typeof x==='object'),
      stamp:rows.reduce((n,r)=>Math.max(n,Date.parse(r.updated_at)||0),0)
    };
  }
  async function fetchStructuredCloud(c,user,force=false){
    const cached=structuredCache.get(user.id);
    if(!force&&cached&&Date.now()-cached.at<BACKGROUND_MS)return cached.value;
    const [history,weights]=await Promise.all([
      readWorkouts(c.client,user.id,force?null:cached?.history),
      fetchAll(c.client,'bodyweights','measure_date,weight_kg,created_at',user.id,'measure_date')
    ]);
    if(c.user?.id!==user.id)throw Error('Account changed during sync');
    const out={sessions:history.sessions,bw:weights.filter(x=>x.measure_date&&x.weight_kg!=null).map(x=>({d:x.measure_date,w:Number(x.weight_kg),t:Date.parse(x.created_at)||0})),stamp:weights.reduce((n,r)=>Math.max(n,Date.parse(r.created_at)||0),history.stamp)};
    structuredCache.set(user.id,{at:Date.now(),value:out,history});
    if(history!==cached?.history)for(const session of out.sessions)uploadedSessions.set(user.id+':'+session.id,JSON.stringify(session));
    return out;
  }
  async function reconcile({quiet=false,force=false}={}){
    const c=await waitCloud();
    const user=c?.user;
    if(!c?.client||!user||window.__workoutFinishing)return false;
    if(inflight){
      if(syncOwner===user.id)return inflight;
      await inflight;
      if(window.cloud?.user?.id!==user.id)return false;
      return reconcile({quiet,force});
    }
    const now=Date.now(),previous=attempts.get(user.id)||{at:0,failures:0};
    const delay=previous.failures?Math.min(MAX_BACKOFF,30000*2**Math.min(previous.failures-1,5)):localRevision>uploadedRevision?DIRTY_MS:BACKGROUND_MS;
    if(!force&&(document.visibilityState==='hidden'||now-previous.at<delay)){if(localRevision>uploadedRevision&&document.visibilityState!=='hidden')schedule(Math.max(1000,delay-(now-previous.at)));return false}
    attempts.set(user.id,{at:now,failures:previous.failures});
    // Background account reconciliation may update local history but must
    // not destroy/rebuild the mounted exercise inputs mid-workout.
    const visibleWorkoutId=document.querySelector('#start.active')?.id&&st.current?.id?String(st.current.id):null;
    window.__unvrslSyncState={status:'loading',owner:user.id};window.dispatchEvent(new CustomEvent('unvrsl:sync-state'));
    syncOwner=user.id;
    inflight=(async()=>{
      let completed=false;
      try{
        st=workoutStore.activateAccount(st,user.id,meta().lastUserId,{persist:false});workoutStore.restore(st,user.id);
        const beforeMergeSignature=stateSignature(st);
        const [stateRes,structured]=await Promise.all([
          c.client.from('user_app_state').select('state,client_updated_at,updated_at,device_id').eq('user_id',user.id).maybeSingle(),
          fetchStructuredCloud(c,user,force)
        ]);
        if(stateRes.error)throw stateRes.error;if(window.__workoutFinishing||c.user?.id!==user.id)return false;
        const appState=stateRes.data?.state&&typeof stateRes.data.state==='object'?clone(stateRes.data.state):{};
        appState.sessions=mergeByKey(appState.sessions,structured.sessions,x=>String(x.id||''),sessionScore);
        appState.bw=mergeByKey(appState.bw,structured.bw,x=>String(x.d||''),x=>Number(x.t||x.updatedAt||0));
        const remoteExists=!!stateRes.data||appState.sessions.length>0||appState.bw.length>0;
        const remoteStamp=Math.max(stateRes.data?.client_updated_at?Date.parse(stateRes.data.client_updated_at):0,structured.stamp||0);
        let merged=clone(st)||{};
        if(remoteExists)merged=mergeStates(st,appState,remoteStamp);merged.accountOwnerId=user.id;workoutStore.restore(merged,user.id);
        suppress=true;
        try{st=merged;restoreAppearance(user.id);if(typeof save==='function')save()}finally{suppress=false}
        const mergedSignature=stateSignature(st),remoteSignature=stateSignature(stateRes.data?.state);
        localSignatures.set(user.id,mergedSignature);
        draftSignatures.set(user.id,draftSignature(st));
        const stamp=Math.max(Date.now(),Number(meta().localModifiedAt||0),remoteStamp||0);
        const unchanged=!!stateRes.data&&mergedSignature===remoteSignature;
        const payload=unchanged?null:{user_id:user.id,state:clone(st),client_updated_at:new Date(stamp).toISOString(),device_id:deviceId()};
        const sentRevision=localRevision;
        let up;
        if(c.user?.id!==user.id)return false;
        if(unchanged){up={error:null};}
        else if(stateRes.data?.updated_at){
          up=await c.client.from('user_app_state').update(payload).eq('user_id',user.id).eq('updated_at',stateRes.data.updated_at).select('user_id');
          if(!up.error&&Array.isArray(up.data)&&!up.data.length)throw new Error('Другой прибор обновил данные. Повтори синхронизацию.');
        }else up=await c.client.from('user_app_state').insert(payload);
        if(up.error)throw up.error;conflictRetries=0;
        if(!stateRes.data||mergedSignature!==remoteSignature)setMeta({localModifiedAt:stamp});
        if(c.user?.id!==user.id)return false;
        if(typeof cloudSyncSession==='function')for(const s of arr(st.sessions)){
          if(s.userId&&s.userId!==user.id||s.pendingCompletion)continue;
          const key=user.id+':'+s.id,value=JSON.stringify(s);
          if(uploadedSessions.get(key)===value&&s.syncStatus!=='pending')continue;
          if(await cloudSyncSession(s)!==true)throw new Error('Не удалось синхронизировать тренировку');
          if(c.user?.id!==user.id)return false;
          // Only a confirmed row upload changes the local pending status.
          if(s.syncStatus==='pending'){s.syncStatus='synced';if(typeof save==='function')save();}
          uploadedSessions.set(key,JSON.stringify(s));
        }
        const weightSignature=signature([arr(st.bw),arr(st.deletedBodyweights)]);
        if(typeof cloudSyncBodyweights==='function'&&(force||weightSignatures.get(user.id)!==weightSignature)){const ok=await cloudSyncBodyweights();if(ok===false)throw Error('Не удалось синхронизировать вес');weightSignatures.set(user.id,weightSignature)}
        uploadedRevision=sentRevision;completed=true;attempts.set(user.id,{at:Date.now(),failures:0});
        setMeta({lastSyncedAt:Date.now(),lastUserId:user.id});window.__unvrslSyncState={status:localRevision>sentRevision?'pending':'synced',owner:user.id,at:Date.now()};window.dispatchEvent(new CustomEvent('unvrsl:sync-state'));
        if(!quiet)try{toast(remoteExists?'Данные аккаунта синхронизированы':'Облачная копия создана')}catch(e){}
        if(beforeMergeSignature!==mergedSignature)window.dispatchEvent?.(new CustomEvent('unvrsl:history-updated',{detail:{sessions:arr(st.sessions).length}}));
        try{
          const sameVisibleWorkout=!!visibleWorkoutId&&
            document.querySelector('#start.active')&&String(st.current?.id||'')===visibleWorkoutId;
          if(!sameVisibleWorkout&&(beforeMergeSignature!==mergedSignature||localRevision>sentRevision))render();
          if(beforeMergeSignature!==mergedSignature&&document.querySelector('#programs.active'))window.trainerProgramsPage?.();
        }catch(e){console.warn('Account UI refresh',e)}
        return true;
      }catch(e){attempts.set(user.id,{at:Date.now(),failures:Math.min(10,previous.failures+1)});if((e.code==='23505'||/Другой прибор обновил/.test(e.message))&&conflictRetries<2){conflictRetries++;setTimeout(()=>{if(window.cloud?.user?.id===user.id)reconcile({quiet:true})},30000)}window.__unvrslSyncState={status:'error',owner:user.id,message:e.message};window.dispatchEvent(new CustomEvent('unvrsl:sync-state'));console.warn('UNVRSL account sync',e);if(!quiet)try{toast('Не удалось синхронизировать аккаунт')}catch(_){}return false}
      finally{inflight=null;syncOwner=null;if(completed&&c.user?.id===user.id&&localRevision>uploadedRevision)schedule()}
    })();
    return inflight;
  }
  function schedule(delay=15000){
    if(suppress||timerId!=null)return;
    timerId=setTimeout(()=>{timerId=null;reconcile({quiet:true})},delay);
  }

  const baseSave=typeof window.save==='function'?window.save:null;
  if(baseSave){
    localSignatures.set(owner(),stateSignature(window.st));
    draftSignatures.set(owner(),draftSignature(window.st));
    window.save=function(options){
      // Checkpoint synchronously. A draft edit must never walk unrelated history.
      const result=baseSave.apply(this,arguments);
      if(result===false||suppress)return result;
      const id=owner(),draft=draftSignature(window.st);
      if(options?.draftOnly){
        if(draftSignatures.get(id)===draft)return result;
        localSignatures.delete(id);
      }else{
        const next=stateSignature(window.st);
        if(localSignatures.get(id)===next)return result;
        localSignatures.set(id,next);
      }
      draftSignatures.set(id,draft);
      markLocal();schedule(15000);
      return result;
    };
    try{save=window.save}catch(e){}
  }

  window.accountSyncNow=async options=>{
    const quiet=options?.quiet===true;
    const failed=()=>{if(!quiet)try{toast('Не удалось синхронизировать аккаунт')}catch(_){}return false};
    const ok=await reconcile({quiet:true,force:true});
    if(!ok)return failed();
    // A save can arrive while another tab/device snapshot is being uploaded.
    // Confirm the latest local revision before reporting explicit save success.
    if(localRevision>uploadedRevision){if(!await reconcile({quiet:true,force:true}))return failed()}
    if(localRevision>uploadedRevision)return failed();
    if(!quiet)try{toast('Данные аккаунта синхронизированы')}catch(_){}
    return true;
  };

  (async()=>{
    const c=await waitCloud();if(!c?.client)return;
    const {data}=await c.client.auth.getSession();
    c.user=data?.session?.user||c.user||null;
    if(c.user){lastUserId=c.user.id;await reconcile({quiet:true})}
    c.client.auth.onAuthStateChange((_event,session)=>{
      const uid=session?.user?.id||null;
      if(lastUserId&&uid!==lastUserId){
        for(const map of [structuredCache,attempts,weightSignatures,localSignatures,draftSignatures])map.delete(lastUserId);
        for(const key of uploadedSessions.keys())if(key.startsWith(lastUserId+':'))uploadedSessions.delete(key);
      }
      if(uid&&uid!==lastUserId){lastUserId=uid;setTimeout(()=>reconcile({quiet:false}),200)}
      if(!uid)lastUserId=null;
    });
  })();

  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')reconcile({quiet:true})});
  window.addEventListener('pageshow',()=>reconcile({quiet:true}));
  window.addEventListener('online',()=>reconcile({quiet:true}));
  if(typeof setInterval==='function')setInterval(()=>{
    if(document.visibilityState!=='hidden'&&window.cloud?.user)reconcile({quiet:true});
  },180000);
})();
