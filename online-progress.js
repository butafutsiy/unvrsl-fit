'use strict';
(()=>{
  if(window.__unvrslOnlineProgress)return;
  window.__unvrslOnlineProgress=true;

  const MEASURES=[
    ['chest','Грудь'],['waist','Талия'],['abdomen','Живот'],['hips','Ягодицы'],
    ['thigh','Бедро'],['arm','Рука'],['calf','Икра']
  ];

  const css=document.createElement('style');
  css.textContent=`
    .online-measure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}
    .online-measure-grid .field{margin:0;min-width:0}.online-measure-grid input{width:100%;min-width:0}
    .body-progress-list{display:grid;gap:8px}.body-progress-row{background:#1a1b1e;border:1px solid #2d2f34;border-radius:17px;padding:12px 13px;min-width:0}
    .body-progress-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start}.body-progress-name{font-weight:760}.body-progress-value{font-weight:850;font-size:18px;white-space:nowrap;text-align:right}.body-progress-meta{font-size:11px;color:#85878e;margin-top:3px}.body-progress-delta{color:var(--green);font-weight:760}
    .body-progress-chart{display:block;width:100%;height:42px;margin-top:7px;overflow:visible}.body-progress-chart .grid{stroke:#34363b;stroke-width:1;stroke-dasharray:3 5}.body-progress-chart .line{fill:none;stroke:var(--green);stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}.body-progress-chart .dot{fill:#e9eef5;stroke:var(--green);stroke-width:1.7}
    .body-progress-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 12px}.body-progress-summary .metric{min-width:0}
    @media(max-width:380px){.online-measure-grid{grid-template-columns:1fr}.body-progress-value{font-size:17px}}
  `;
  document.head.appendChild(css);

  const num=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?x:null};
  const fmt=(v,d=1)=>v==null?'—':Number(v).toFixed(d).replace('.0','');
  function shortDate(v){if(!v)return'';const d=new Date(v+'T12:00:00');return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(d).replace('.','')}

  function readMeasurements(){
    const value={};
    for(const [key] of MEASURES){
      const el=document.getElementById('ciM_'+key);if(!el)continue;
      const raw=String(el.value||'').trim().replace(',','.');if(!raw)continue;
      const v=Number(raw);if(!Number.isFinite(v)||v<10||v>300)return{error:'Проверь замеры тела'};
      value[key]=+v.toFixed(1);
    }
    return{value};
  }

  // Check-in form and measurements now save together in checkin.js.
  function spark(points){
    if(!points||!points.length)return'';
    const a=points.slice(-12),W=260,H=42,L=2,R=2,T=4,B=4;
    const vals=a.map(p=>p.v),mn=Math.min(...vals),mx=Math.max(...vals),rg=Math.max(.5,mx-mn);
    const x=i=>L+(a.length===1?(W-L-R)/2:i*(W-L-R)/(a.length-1));
    const y=v=>T+(mx-v)/rg*(H-T-B);
    const pts=a.map((p,i)=>x(i).toFixed(1)+','+y(p.v).toFixed(1)).join(' ');
    const poly=a.length>1?'<polyline class="line" points="'+pts+'"/>':'';
    const dots=a.map((p,i)=>'<circle class="dot" cx="'+x(i)+'" cy="'+y(p.v)+'" r="2.6"/>').join('');
    return '<svg class="body-progress-chart" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><line class="grid" x1="0" x2="'+W+'" y1="'+(H-5)+'" y2="'+(H-5)+'"/>'+poly+dots+'</svg>';
  }

  function metricRow(label,unit,points){
    if(!points||!points.length)return'';
    const first=points[0],last=points[points.length-1];
    const delta=+(last.v-first.v).toFixed(1);
    const prev=points.length>1?points[points.length-2]:null;
    const step=prev?+(last.v-prev.v).toFixed(1):null;
    let meta=points.length+' замеров · с '+shortDate(first.d);
    if(step!=null)meta+=' · последний шаг <span class="body-progress-delta">'+(step>0?'+':'')+fmt(step)+' '+unit+'</span>';
    let total='';if(points.length>1)total='<div class="body-progress-meta">всего '+(delta>0?'+':'')+fmt(delta)+' '+unit+'</div>';
    return '<div class="body-progress-row"><div class="body-progress-top"><div><div class="body-progress-name">'+label+'</div><div class="body-progress-meta">'+meta+'</div></div><div class="body-progress-value">'+fmt(last.v)+' '+unit+total+'</div></div>'+spark(points)+'</div>';
  }

  async function fetchProgress(userId){
    if(!cloud||!cloud.client||!userId)return null;
    const bwPromise=cloud.client.from('bodyweights').select('measure_date,weight_kg').eq('user_id',userId).order('measure_date',{ascending:true}).limit(80);
    const ciPromise=cloud.client.from('checkins').select('checkin_date,measurements').eq('user_id',userId).order('checkin_date',{ascending:true}).limit(80);
    const result=await Promise.all([bwPromise,ciPromise]);
    const bw=result[0],ci=result[1];if(bw.error||ci.error)return null;
    const metrics={};
    metrics.weight=(bw.data||[]).map(x=>({d:x.measure_date,v:num(x.weight_kg)})).filter(x=>x.v!=null);
    for(const [key] of MEASURES)metrics[key]=(ci.data||[]).map(x=>({d:x.checkin_date,v:num(x.measurements?x.measurements[key]:null)})).filter(x=>x.v!=null);
    return metrics;
  }

  function progressHtml(metrics,title){
    if(!metrics)return'';
    const weight=metrics.weight||[];
    const filled=MEASURES.filter(([key])=>metrics[key]&&metrics[key].length);
    if(!weight.length&&!filled.length)return '<div class="section">'+title.toUpperCase()+'</div><div class="card muted">Пока нет замеров. Они появятся после чек-ина клиента.</div>';
    const rows=[];if(weight.length)rows.push(metricRow('Вес','кг',weight));
    for(const [key,label] of MEASURES){if(metrics[key]&&metrics[key].length)rows.push(metricRow(label,'см',metrics[key]))}
    return '<div class="section">'+title.toUpperCase()+'</div><div class="body-progress-summary"><div class="metric"><span>Записей веса</span><b>'+weight.length+'</b></div><div class="metric"><span>Обхватов отслеживается</span><b>'+filled.length+'</b></div></div><div class="body-progress-list">'+rows.join('')+'</div>';
  }

  const baseClientDetail=window.trainerClientDetail;
  if(typeof baseClientDetail==='function'){
    window.trainerClientDetail=async function(id){
      const r=await baseClientDetail.apply(this,arguments);if(!cloud||!cloud.user)return r;
      const metrics=await fetchProgress(id),sheet=document.getElementById('sheet');
      if(sheet&&!sheet.querySelector('.online-client-body-progress')){const box=document.createElement('div');box.className='online-client-body-progress';box.innerHTML=progressHtml(metrics,'Прогресс веса и обхватов');sheet.appendChild(box)}
      return r;
    };
    try{trainerClientDetail=window.trainerClientDetail}catch(e){}
  }

  // Personal weight progress belongs to Home. This module only augments the
  // trainer's client detail and must not append another renderer to #stats.
})();
