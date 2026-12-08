'use strict';

function cloudProgramSnapshot(p){
  const clean=JSON.parse(JSON.stringify(p));
  delete clean.intakeDraft;delete clean.intakeSourceKey;delete clean.intakeRequestId;delete clean.intakeClientId;delete clean.autoWeightCloudPlanId;delete clean.autoWeightCloudVersion;
  delete clean.id;delete clean.cloudPlanId;delete clean.cloudVersion;delete clean.trainerId;delete clean.pendingCloudUpdate;
  return{kind:'coach-program',schema:1,program:clean}
}

function clientAssignmentAccess(){
  const userId=String(window.cloud?.user?.id||'');
  if(!userId||String(st.clientAssignedUserId||'')!==userId||st.clientAssignmentsLoaded!==true){
    return{userId,loaded:false,planIds:[]}
  }
  const planIds=[...new Set((Array.isArray(st.clientAssignedPlanIds)?st.clientAssignedPlanIds:[]).map(String).filter(Boolean))];
  return{userId,loaded:true,planIds}
}
function clientHasActivePlan(planId){
  const id=String(planId||'');if(!id)return false;
  const access=clientAssignmentAccess();
  return access.loaded&&access.planIds.includes(id)
}
function setClientAssignmentAccess(userId,planIds){
  const uid=String(userId||'');
  const ids=[...new Set((Array.isArray(planIds)?planIds:[]).map(String).filter(Boolean))];
  const prevUid=String(st.clientAssignedUserId||'');
  const prevIds=(Array.isArray(st.clientAssignedPlanIds)?st.clientAssignedPlanIds:[]).map(String);
  const changed=prevUid!==uid||st.clientAssignmentsLoaded!==true||prevIds.length!==ids.length||prevIds.some((x,i)=>x!==ids[i]);
  st.clientAssignedUserId=uid;
  st.clientAssignedPlanIds=ids;
  st.clientAssignmentsLoaded=true;
  return changed
}
function allowAcceptedClientPlan(planId){
  const uid=String(window.cloud?.user?.id||''),id=String(planId||'');
  if(!uid||!id)return;
  const ids=String(st.clientAssignedUserId||'')===uid&&Array.isArray(st.clientAssignedPlanIds)?st.clientAssignedPlanIds.map(String):[];
  if(!ids.includes(id))ids.push(id);
  setClientAssignmentAccess(uid,ids)
}
window.clientAssignmentAccess=clientAssignmentAccess;
window.clientHasActivePlan=clientHasActivePlan;

window.unvrslCheckAssignedWorkoutAccess=function(programId){
  const c=window.cloud;
  if(typeof trainerIsTrainer==='function'&&trainerIsTrainer())return;
  const planId=programById(programId)?.cloudPlanId||
    (st.remotePlans||[]).find(p=>p.id===programId&&p.trainerId)?.id;
  if(!planId)return;
  const prompt=document.getElementById('sheet')?.firstElementChild;
  return (async()=>{
    const owner=c?.user?.id;
    if(!owner||!c?.client||c.offlineIdentity||window.navigator?.onLine===false){
      toast('Для запуска программы тренера нужно проверить доступ в интернете');
      return false;
    }
    try{
      const {data,error}=await c.client.from('plan_assignments').select('plan_id')
        .eq('client_id',owner).eq('plan_id',planId).eq('status','active').maybeSingle();
      if(window.cloud?.user?.id!==owner)return false;
      if(error)throw error;
      if(data)return true;
      const remaining=clientAssignmentAccess().planIds.filter(id=>id!==String(planId));
      setClientAssignmentAccess(owner,remaining);
      save();
      if(prompt?.isConnected)closeModal();
      render();
      toast('Программа тренера больше недоступна');
    }catch(_){toast('Не удалось проверить доступ. Попробуй ещё раз')}
    return false;
  })();
};

async function cloudShareProgram(id,weightMode){
  if(!weightMode&&window.chooseProgramWeights)return window.chooseProgramWeights(mode=>cloudShareProgram(id,mode));
  const p=typeof programById==='function'?programById(id):null;
  if(!p||window.intakeDraftBlocked?.(p))return;
  if(!cloudConfigured())return _cloudLocalShareProgram(id,weightMode);
  if(!cloud.user)return cloudAccountSheet();
  if(!trainerIsTrainer())return alert('Включи роль «Тренер» в аккаунте.');
  toast('Создаю ссылку…');
  try{
    // Assignment and link sharing must publish the same current snapshot.
    const {planId}=await trainerCloudPlanForProgram(p,weightMode);
    const token=(crypto.randomUUID?.()||('t'+Date.now()+Math.random())).replaceAll('-','');
    const inv=await cloud.client.from('plan_invites').insert({token,trainer_id:cloud.user.id,plan_id:planId,max_uses:1}).select().single();
    if(inv.error)throw inv.error;
    trainerShareSheet(p.name,`${location.origin}${location.pathname}?invite=${encodeURIComponent(token)}`)
  }catch(error){
    console.warn('Program sharing failed',error);
    alert('Не удалось создать ссылку на программу: '+(error.message||error))
  }
}
const _cloudLocalShareProgram=window.shareProgram;
if(typeof _cloudLocalShareProgram==='function')window.shareProgram=async function(id,weightMode){
  if(!cloudConfigured())return _cloudLocalShareProgram(id,weightMode);
  if(!cloud.user)return cloudAccountSheet();
  if(!trainerIsTrainer())return alert('В аккаунте включи роль «Тренер», чтобы отправлять программы клиентам.');
  return cloudShareProgram(id,weightMode)
};

let acceptingProgramInvite=false;
async function cloudAcceptInviteProgramAware(){
  if(!cloud.user)return cloudAccountSheet();
  if(acceptingProgramInvite)return;
  acceptingProgramInvite=true;
  try{
  await cloudEnsureProfile();
  const {data,error}=await cloud.client.rpc('accept_plan_invite',{p_token:cloud.invite});
  if(error)throw error;
  if(!data)throw new Error('Приглашение недействительно или истекло');
  const snap=data.snapshot||{};
  if(snap.kind==='coach-program'&&!Array.isArray(snap.program?.weeks))throw new Error('План содержит неверные данные. Попроси тренера создать новую ссылку');
  if(snap.kind==='coach-program'&&snap.program&&Array.isArray(st.programs)){
    let p=JSON.parse(JSON.stringify(snap.program));
    p.id=typeof uid==='function'?uid('prog'):'prog-'+Date.now();
    p.cloudPlanId=data.plan_id;p.cloudVersion=data.version||1;p.trainerId=data.trainer_id;p.trainerName=data.trainer;
    p.created=Date.now();p.updated=Date.now();
    window.unvrslRestoreProgramKeys?.(p);
    if(typeof ensureProgramShape==='function')ensureProgramShape(p);
    p.weeks?.forEach(w=>w.days?.forEach(d=>d.id=typeof uid==='function'?uid('day'):'day-'+Math.random()));
    const old=st.programs.findIndex(x=>x.cloudPlanId===data.plan_id);
    if(old>=0)st.programs[old]=p;else st.programs.push(p)
  }else{
    st.remotePlans=Array.isArray(st.remotePlans)?st.remotePlans:[];
    const obj={id:data.plan_id,title:data.title,version:data.version,trainer:data.trainer,trainerId:data.trainer_id,snapshot:snap};
    const i=st.remotePlans.findIndex(x=>x.id===obj.id);
    if(i>=0)st.remotePlans[i]=obj;else st.remotePlans.push(obj)
  }
  allowAcceptedClientPlan(data.plan_id);
  const persisted=window.persistWorkoutState?await window.persistWorkoutState():save();
  if(persisted===false)throw new Error('Программа получена, но пока не сохранилась на устройстве. Повтори добавление');
  history.replaceState({},'',location.pathname);
  cloud.invite=null;
  closeModal();
  render();
  toast('Программа добавлена');
  window.accountSyncNow?.({quiet:true});
  }catch(error){console.warn('Program invite failed',error);alert('Не удалось добавить программу: '+(error.message||error))}
  finally{acceptingProgramInvite=false}
}
window.cloudAcceptInvite=cloudAcceptInviteProgramAware;

const cloudProgramUpdatesInFlight=new Set();
function programActionResult(title,message,id){modal(`<h2>${esc(title)}</h2><p role="status">${esc(message)}</p>${id?`<button class="btn primary full" onclick="openProgramEditor('${esc(id)}')">Вернуться в редактор</button>`:'<button class="btn primary full" onclick="closeModal()">Понятно</button>'}`)}
async function cloudPushProgramUpdate(id){
  const p=programById(id);
  if(!(p?.cloudPlanId||p?.autoWeightCloudPlanId)||!cloud.user||!trainerIsTrainer())return programActionResult('Обновление не отправлено','Открой аккаунт тренера и проверь облачную программу.',id);
  if(cloudProgramUpdatesInFlight.has(id))return;
  cloudProgramUpdatesInFlight.add(id);let published=false,version=null;
  programActionResult('Обновляю программу','Сохраняю новую версию и обновляю назначения клиентов…');
  try{
    let count=0;
    const variants=[{planId:p.cloudPlanId,versionField:'cloudVersion',auto:false},{planId:p.autoWeightCloudPlanId,versionField:'autoWeightCloudVersion',auto:true}].filter(x=>x.planId);
    for(const variant of variants){
      const snapshot=cloudProgramSnapshot(variant.auto?window.prepareProgramWeights(p,'auto'):p);
      const q=await cloud.client.from('plans').select('version').eq('id',variant.planId).single();if(q.error)throw q.error;
      version=(q.data.version||1)+1;
      const up=await cloud.client.from('plans').update({title:p.name,version,snapshot,updated_at:new Date().toISOString()}).eq('id',variant.planId).eq('trainer_id',cloud.user.id).select('id').single();if(up.error)throw up.error;
      published=true;p[variant.versionField]=version;save();
      const history=await cloud.client.from('plan_versions').insert({plan_id:variant.planId,trainer_id:cloud.user.id,version,snapshot});if(history.error)throw history.error;
      const assignments=await cloud.client.from('plan_assignments').select('client_id,snapshot,updated_at').eq('plan_id',variant.planId).eq('trainer_id',cloud.user.id).eq('status','active');if(assignments.error)throw assignments.error;
      for(const assignment of assignments.data||[]){
        const personal=window.assignmentSnapshotTitle521?window.assignmentSnapshotTitle521(snapshot,assignment.snapshot):snapshot;
        let update=cloud.client.from('plan_assignments').update({version,snapshot:personal,updated_at:new Date().toISOString()}).eq('plan_id',variant.planId).eq('trainer_id',cloud.user.id).eq('client_id',assignment.client_id).eq('status','active');
        if(assignment.updated_at)update=update.eq('updated_at',assignment.updated_at);
        const result=await update.select('client_id');if(result.error)throw result.error;
        if(!result.data?.length)throw Error('Назначение клиента изменилось. Повтори обновление.');
        count+=result.data.length;
      }
    }
    programActionResult('Программа обновлена',`Версия ${version} сохранена в облаке. ${count?`Обновлено назначений: ${count}. Клиенты получат её при синхронизации приложения.`:'Активных назначений нет. Клиентам обновление не отправлялось.'}`,id);
  }catch(error){programActionResult('Обновление не завершено',(published?`Версия ${version} сохранена в облаке, но обновление назначений не завершено. `:'Новая версия не сохранена в облаке. ')+(error.message||error),id)}
  finally{cloudProgramUpdatesInFlight.delete(id)}
}
const _cloudRenderProgramEditor=window.renderProgramEditor;
if(typeof _cloudRenderProgramEditor==='function')window.renderProgramEditor=function(){
  _cloudRenderProgramEditor();
  const p=programById(programUi.pid),sh=$('#sheet');
  if((p?.cloudPlanId||p?.autoWeightCloudPlanId)&&trainerIsTrainer()&&sh&&!sh.querySelector('.cloud-update-program')){
    const b=document.createElement('button');
    b.className='btn primary full cloud-update-program';b.style.marginTop='12px';
    b.textContent=`Обновить клиентам · версия ${p.cloudVersion||p.autoWeightCloudVersion||1}`;
    b.onclick=()=>cloudPushProgramUpdate(p.id);sh.appendChild(b)
  }
};

let assignmentFlight=null,assignmentOwner='',assignmentLast=0;
async function cloudLoadAssignments(force=false){
  if(!cloud.ready||!cloud.user||!Array.isArray(st.programs))return;
  if(typeof trainerIsTrainer==='function'&&trainerIsTrainer())return;
  const owner=String(cloud.user.id);if(assignmentFlight&&assignmentOwner===owner)return assignmentFlight;if(!force&&assignmentOwner===owner&&Date.now()-assignmentLast<120000)return;
  assignmentOwner=owner;assignmentLast=Date.now();const task=(async()=>{
  const r=await cloud.client.from('plan_assignments').select('plan_id,trainer_id,version,snapshot,status').eq('client_id',owner).eq('status','active');
  if(r.error||String(cloud.user?.id||'')!==owner||String(st.accountOwnerId||owner)!==owner)return;
  const rows=r.data||[];
  let changed=setClientAssignmentAccess(cloud.user.id,rows.map(a=>a.plan_id));
  const activeIds=new Set(rows.map(a=>String(a.plan_id)));
  (st.programs||[]).forEach(p=>{
    if(p?.pendingCloudUpdate&&p.cloudPlanId&&!activeIds.has(String(p.cloudPlanId))){delete p.pendingCloudUpdate;changed=true}
  });
  rows.forEach(a=>{
    if(a.snapshot?.kind!=='coach-program'||!a.snapshot.program)return;
    const p=st.programs.find(x=>String(x.cloudPlanId||'')===String(a.plan_id));
    if(!p){
      let n=JSON.parse(JSON.stringify(a.snapshot.program));
      n.id=typeof uid==='function'?uid('prog'):'prog-'+Date.now()+Math.random();
      n.cloudPlanId=a.plan_id;n.cloudVersion=a.version;n.trainerId=a.trainer_id;n.created=Date.now();n.updated=Date.now();
      if(typeof ensureProgramShape==='function')ensureProgramShape(n);
      n.weeks?.forEach(w=>w.days?.forEach(d=>d.id=typeof uid==='function'?uid('day'):'day-'+Math.random()));
      st.programs.push(n);changed=true
    }else if((p.cloudVersion||1)===a.version&&a.snapshot.clientTitle&&p.name!==a.snapshot.clientTitle){
      p.name=a.snapshot.clientTitle;changed=true;
    }else if((p.cloudVersion||1)<a.version){
      if(p.pendingCloudUpdate?.version!==a.version||JSON.stringify(p.pendingCloudUpdate?.snapshot)!==JSON.stringify(a.snapshot)){p.pendingCloudUpdate={version:a.version,snapshot:a.snapshot};changed=true}
    }
  });
  if(changed){save();if(!document.querySelector('#start.active')||!st.current)render()}
  })();assignmentFlight=task;try{return await task}finally{if(assignmentFlight===task)assignmentFlight=null}
}

function cloudPendingProgramsHtml(){
  const trainer=typeof trainerIsTrainer==='function'&&trainerIsTrainer();
  const pending=(st.programs||[]).filter(p=>p.pendingCloudUpdate&&(trainer||clientHasActivePlan(p.cloudPlanId)));
  if(!pending.length)return'';
  return `<div class="section">ОБНОВЛЕНИЯ ОТ ТРЕНЕРА</div>${pending.map(p=>`<div class="card"><div class="row between"><div><b>${esc(p.name)}</b><div class="muted small">Доступна версия ${p.pendingCloudUpdate.version}</div></div><button class="btn tiny primary" onclick="applyCloudProgramUpdate('${p.id}')">Обновить</button></div></div>`).join('')}`
}
function applyCloudProgramUpdate(id){
  const p=programById(id);if(!p?.pendingCloudUpdate)return;
  const keep={id:p.id,cloudPlanId:p.cloudPlanId,trainerId:p.trainerId,trainerName:p.trainerName,created:p.created};
  const fresh=JSON.parse(JSON.stringify(p.pendingCloudUpdate.snapshot.program));
  Object.assign(fresh,keep,{cloudVersion:p.pendingCloudUpdate.version,updated:Date.now()});
  if(typeof ensureProgramShape==='function')ensureProgramShape(fresh);
  fresh.weeks?.forEach(w=>w.days?.forEach(d=>d.id=typeof uid==='function'?uid('day'):'day-'+Math.random()));
  const i=st.programs.findIndex(x=>x.id===id);st.programs[i]=fresh;save();planPage();toast('Программа обновлена')
}
const _cloudPlanPageUpdates=window.planPage;
if(typeof _cloudPlanPageUpdates==='function')window.planPage=function(){
  _cloudPlanPageUpdates();
  const el=$('#plan'),html=cloudPendingProgramsHtml();
  if(el&&html)el.insertAdjacentHTML('afterbegin',html)
};

const _cloudBeginProgramDay=window.beginProgramDay;
if(typeof _cloudBeginProgramDay==='function')window.beginProgramDay=function(pid,wi,di){
  if(window.unvrslIntakeGate?.(pid))return;
  const p=programById(pid);
  const clientMode=!!cloud?.user&&!(typeof trainerIsTrainer==='function'&&trainerIsTrainer());
  if(clientMode&&p?.cloudPlanId&&!clientHasActivePlan(p.cloudPlanId)){
    if(typeof toast==='function')toast('Эта программа тебе не назначена');
    return
  }
  _cloudBeginProgramDay(pid,wi,di);
  if(st.current&&p?.cloudPlanId){st.current.planId=p.cloudPlanId;st.current.trainerId=p.trainerId||null;save()}
};

setTimeout(cloudLoadAssignments,1400);
window.document?.addEventListener('visibilitychange',()=>{if(!window.document.hidden)cloudLoadAssignments(true)});
window.addEventListener?.('online',()=>cloudLoadAssignments(true));
