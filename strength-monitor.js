'use strict';
// A display/achievement layer. All strength and comparability math belongs to WorkoutDomain.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLStrengthMonitor=api})(typeof window==='undefined'?globalThis:window,function(){
 const DAY=86400000, A=x=>Array.isArray(x)?x:[], n=x=>x==null||x===''?null:Number.isFinite(Number(x))?Number(x):null;
 const date=x=>String(x||'').slice(0,10), stamp=x=>Date.parse(date(x)+'T12:00:00Z');
 const diff=(a,b)=>(stamp(a)-stamp(b))/DAY;
 const shift=(d,days)=>new Date(stamp(d)+days*DAY).toISOString().slice(0,10);
 const round=x=>Math.round(x*10)/10;
 const fmt=x=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:1});
 const typeUnits={external_total:'кг',per_dumbbell:'кг на гантель',per_side:'кг на сторону',machine_stack:'кг на стеке',bodyweight_added:'кг доп.'};
 const title={weight:'Максимальный рабочий вес',single:'Лучший одиночный подход',test:'Новый результат теста 1ПМ',reps:'Рекорд повторений с тем же весом',estimate:'Новый расчётный 1ПМ подхода',effort:'Меньший RPE при той же нагрузке'};
 function normalized(rows){
   const seen=new Set(),out=[];
   for(const row of A(rows)){
     const p=row.payload||row;
     const id=String(row.id||p.id||''),d=date(row.workout_date||p.date);
     if(!id||seen.has(id)||!p.ended||p.pendingCompletion||p.isLoadCalibration||!Number.isFinite(stamp(d))||!A(p.ex).length)continue;
     seen.add(id);out.push({...p,id,date:d,planId:row.plan_id||p.planId||null,userId:row.user_id||p.userId||null});
   }
   return out.sort((a,b)=>a.date.localeCompare(b.date)||(n(a.ended)||0)-(n(b.ended)||0)||a.id.localeCompare(b.id));
 }
 function scan(rows,D,reg,today,{assignment=null,capped=false}={}){
   if(!D||!reg||!Number.isFinite(stamp(today)))return {records:[],series:[],capped};
   const sessions=normalized(rows).filter(s=>diff(today,s.date)>=0),groups=new Map(),records=[];
   for(const session of sessions){
     if(D.isRecoveryForAutoweight(session))continue;
     const byGroup=new Map();
     for(const e of A(session.ex)){
       if(e.superGroup)continue;
       for(const raw of A(e.set)){
         const s={...raw,w:raw.w??raw.weight,r:raw.actualReps??raw.r??raw.reps,ok:raw.ok??(raw.completed===true||raw.done===true||raw.status==='completed')};
         const ex=D.recordedEquipment(e,s),type=D.loadType(ex,reg),equipment=D.equipmentIdentity(e,s),role=D.setRole(e,s);
         if(!typeUnits[type]||D.method(e,s)!=='STANDARD'||!['standard','test_attempt'].includes(role)||s.warm||s.superGroup||!D.complete(ex,s,reg)||D.warmup(s)||s.skipped||s.techniqueFailed||s.techniqueDangerous||s.pain||s.painReported||s.partial||s.fullROM===false||s.incomplete||s.failedAttempt)continue;
         // An unnamed machine is not a verified comparable machine. Never merge its records.
         if((type==='machine_stack'||type==='per_side')&&!equipment)continue;
         const w=D.number(s.w),r=D.performedReps(ex,s),effort=D.effortRpe(s);
         if(!(w>0)||!Number.isInteger(r)||r<1)continue;
         const config=type==='per_side'?[ex.loadedSides??ex.equipmentProfile?.loadedSides??null,ex.implementWeight??ex.equipmentProfile?.implementWeight??null]:type==='per_dumbbell'?[ex.implementCount??reg.resolve(ex)?.implementCount??2]:[];
         const key=JSON.stringify([reg.identity(ex),type,equipment,config,String(s.techniqueId??ex.techniqueId??ex.techniqueVariant??'')]);
         const row=groups.get(key)||{key,base:reg.resolve(ex)?.n||ex.n||'Упражнение',equipmentName:s.equipmentSnapshot?.name||ex.equipmentProfile?.name||(equipment?'Оборудование '+equipment:''),type,unit:typeUnits[type],estimateUnit:type==='per_side'?'кг суммарно':typeUnits[type],example:{ex,s},points:[],best:{weight:null,single:null,test:null,estimate:null},repBest:new Map(),effortBest:new Map(),days:new Set()};
         if(!D.loadComparable(row.example.ex,ex,reg,row.example.s,s))continue;
         const set={w,r,effort,role,sessionId:session.id,date:session.date,stamp:n(session.ended)||0,planId:session.planId,label:D.setLabel(ex,s,reg)};
         const rir=D.number(s.actualRir??s.rir),rpe=D.number(s.actualRpe??s.rpe);
         const effortValid=effort!=null&&!s.effortUncertain&&!s.effortCensored&&!(rpe!=null&&rir!=null&&Math.abs(rpe+rir-10)>.5);
         const explicitTest=role==='test_attempt'||session.testWeek===true||session.weeklyLoadProfile?.test===true;
         set.test=explicitTest&&r===1&&effortValid&&effort===10;
         // Added-load exercises: external-load PRs are valid, but no whole-body strength claim without body mass.
         const estimateWeight=type==='per_side'?D.effectiveLoad(ex,s,session,reg,[]):w;
         const resistance=type==='bodyweight_added'?D.effectiveLoad(ex,s,session,reg,[]):estimateWeight;
         const evidence=effortValid&&resistance>0?D.strengthEvidence(resistance,D.performedReps(ex,s),rpe,rir):null;
         const estimated=evidence?.tier!=='auxiliary'&&evidence?.confidenceWeight>=.3?D.e1rm(ex,s,session,reg,[]):null;
         if(estimated>0&&!s.effortUncertain&&!s.effortCensored){set.e1=estimated;set.evidence={sessionId:session.id,date:session.date,estimate:estimated,confidenceWeight:evidence.confidenceWeight,tier:evidence.tier,confirmedSingle:r===1?estimateWeight:null}}
         set.effortValid=effortValid;
         if(!byGroup.has(key))byGroup.set(key,{row,sets:[]});byGroup.get(key).sets.push(set);groups.set(key,row);
       }
     }
     for(const {row,sets} of byGroup.values()){
       const bestBy=(arr,field,sign=1)=>arr.filter(x=>n(x[field])!=null).reduce((a,b)=>!a||sign*b[field]>sign*a[field]?b:a,null);
       const record=(kind,old,cur,field,label,unit=row.unit)=>{if(!old||!cur)return;const from=old[field],to=cur[field];if(!Number.isFinite(from)||!Number.isFinite(to))return;
         records.push({id:JSON.stringify([session.id,row.key,kind,kind==='reps'||kind==='effort'?cur.w:'',kind==='effort'?cur.r:'']),sessionId:session.id,date:session.date,stamp:cur.stamp,kind,title:title[kind],name:row.base,equipmentName:row.equipmentName,label,from,to,unit,delta:round(to-from),pct:from>0?round((to/from-1)*100):null,capped});
       };
       for(const [kind,candidates,field,unit] of [
         ['weight',sets.filter(x=>x.role==='standard'&&x.r>=2),'w',row.unit],
         ['single',sets.filter(x=>x.r===1),'w',row.unit],
         ['test',sets.filter(x=>x.test),'w',row.unit],
         ['estimate',sets.filter(x=>x.e1>0),'e1',row.estimateUnit]]){
         const cur=bestBy(candidates,field),old=row.best[kind];
         if(cur&&old&&cur[field]>old[field]+1e-6&&old.date!==cur.date)record(kind,old,cur,field,fmt(old[field])+' → '+fmt(cur[field])+' '+unit+(kind==='single'||kind==='test'?' × 1':'') ,unit);
         if(cur&&(!old||cur[field]>old[field]+1e-6))row.best[kind]=cur;
       }
       const weights=[...new Set(sets.filter(x=>x.role==='standard').map(x=>x.w))];
       for(const w of weights){
         const same=sets.filter(x=>x.w===w&&x.role==='standard'),cur=bestBy(same,'r'),old=row.repBest.get(w);
         if(old&&cur.r>old.r&&old.date!==cur.date)record('reps',old,cur,'r',fmt(w)+' '+row.unit+' · '+old.r+' → '+cur.r+' повторений','повт.');
         if(!old||cur.r>old.r)row.repBest.set(w,cur);
         for(const r of [...new Set(same.filter(x=>x.effortValid).map(x=>x.r))]){
           const k=w+'|'+r,now=bestBy(same.filter(x=>x.r===r&&x.effortValid),'effort',-1),previous=row.effortBest.get(k);
           if(previous&&previous.date!==now.date&&previous.effort-now.effort>=1)record('effort',previous,now,'effort',fmt(w)+' '+row.unit+' × '+r+' · RPE '+fmt(previous.effort)+' → '+fmt(now.effort),'RPE');
           if(!previous||now.effort<previous.effort)row.effortBest.set(k,now);
         }
       }
       row.days.add(session.date);row.points.push({date:session.date,planId:session.planId,sessionId:session.id,sets});
     }
   }
   function compare(evidence,cutoff,now,maxAge=30,cycle=false){
     const current=evidence.filter(x=>diff(now,x.date)>=0),past=current.filter(x=>diff(cutoff,x.date)>=0);
     if(new Set(past.map(x=>x.date)).size<2||new Set(current.map(x=>x.date)).size<3||!current.some(x=>diff(x.date,cutoff)>0))return null;
     const before=D.currentStrengthEstimate(past,{nowMs:stamp(cutoff)}),after=D.currentStrengthEstimate(current,{nowMs:stamp(now)});
     if(!(before.estimate>0&&after.estimate>0)||before.provisional||after.provisional||before.stale||after.stale||before.confidence==='низкая'||after.confidence==='низкая'||diff(cutoff,before.lastPerformed)>maxAge||diff(now,after.lastPerformed)>14)return null;
     return {from:round(before.estimate),to:round(after.estimate),pct:round((after.estimate/before.estimate-1)*100),fromDate:before.lastPerformed,toDate:after.lastPerformed,confidence:after.confidence};
   }
   const series=[];
   for(const row of groups.values()){
     const evidence=row.points.flatMap(p=>p.sets.map(s=>s.evidence).filter(Boolean));
     const current=evidence.length?D.currentStrengthEstimate(evidence,{nowMs:stamp(today)}):null,periods={};
     for(const days of [7,30,90])periods[days]=compare(evidence,shift(today,-days),today,days===7?14:days===30?30:45);
     if(assignment?.plan_id&&assignment.assigned_at){
       const cycleDate=date(assignment.assigned_at),cycleEvidence=row.points.filter(p=>String(p.planId)===String(assignment.plan_id)&&diff(p.date,cycleDate)>=0&&p.sets.some(s=>s.stamp>=Date.parse(assignment.assigned_at))).flatMap(p=>p.sets.map(s=>s.evidence).filter(Boolean));
       const dates=[...new Set(cycleEvidence.map(x=>x.date))].sort();
       periods.cycle=dates.length>=3?compare(cycleEvidence,dates[1],today,30,true):null;
     }
     const best={};for(const [k,v] of Object.entries(row.best))if(v)best[k]={value:k==='estimate'?v.e1:v.w,date:v.date,label:v.label};
     series.push({key:row.key,name:row.base,equipmentName:row.equipmentName,unit:row.unit,estimateUnit:row.estimateUnit,lastDate:row.points.at(-1)?.date,days:row.days.size,current:current?.estimate>0?round(current.estimate):null,confidence:current?.confidence??null,latestEvidenceIds:[...new Set(evidence.filter(e=>e.date===current?.lastPerformed).map(e=>e.sessionId))],stale:current?.stale??false,best,periods});
   }
   return {records:records.sort((a,b)=>b.date.localeCompare(a.date)||b.stamp-a.stamp||a.id.localeCompare(b.id)),series:series.sort((a,b)=>b.lastDate.localeCompare(a.lastDate)||a.name.localeCompare(b.name,'ru')),capped};
 }
 function forWorkout(rows,targetId,D,reg){
   const all=normalized(rows),target=all.find(s=>s.id===String(targetId));
   if(!target||D.isRecoveryForAutoweight(target))return [];
   const end=n(target.ended);if(!(end>0))return [];
   // Never award a historical workout a record based on a later result.
   const before=all.filter(s=>s.id===target.id||s.date<target.date||s.date===target.date&&n(s.ended)>0&&n(s.ended)<end);
   const current=scan(before,D,reg,target.date),previous=scan(before.filter(s=>s.id!==target.id),D,reg,target.date);
   const records=current.records.filter(x=>x.sessionId===target.id);
   const previousByKey=new Map(previous.series.map(x=>[x.key,x]));
   for(const x of current.series){
     const p=x.periods['30'],old=previousByKey.get(x.key)?.periods['30'];
     if(!p||!x.latestEvidenceIds.includes(target.id)||p.toDate!==target.date||p.pct<5||Math.floor(p.pct/5)<=Math.floor(Math.max(0,old?.pct??0)/5))continue;
     // A change has to cross a new 5% band; do not congratulate the same
     // monthly increase again every time another workout is saved.
     records.push({id:JSON.stringify([target.id,x.key,'growth30']),sessionId:target.id,date:target.date,kind:'growth',title:'Рост расчётной силы за 30 дней',name:x.name,equipmentName:x.equipmentName,label:'+'+fmt(p.pct)+'% · '+fmt(p.from)+' → '+fmt(p.to)+' '+x.estimateUnit,pct:p.pct});
   }
   const order={test:0,single:1,growth:2,weight:3,reps:4,estimate:5,effort:6};
   return records.sort((a,b)=>(order[a.kind]??9)-(order[b.kind]??9)||a.name.localeCompare(b.name,'ru'));
 }
 return {scan,forWorkout,normalized,fmt,title,shift,diff};
});
