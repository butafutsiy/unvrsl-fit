'use strict';
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.UNVRSLMeasureContours=api})(typeof window==='undefined'?null:window,function(W){
 const Z=[['chest','Грудь'],['arm','Рука'],['waist','Талия'],['abdomen','Живот'],['hips','Ягодицы'],['thigh','Бедро'],['calf','Икра']];
 const marks={chest:[115,130],arm:[164,145],waist:[115,163],abdomen:[115,189],hips:[115,217],thigh:[135,261],calf:[135,328]};
 const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const num=v=>v==null||v===''?null:(Number.isFinite(Number(String(v).replace(',','.')))&&Number(String(v).replace(',','.'))>0?Number(String(v).replace(',','.')):null);
 const fmt=v=>v==null?'—':Number(v).toLocaleString('ru-RU',{maximumFractionDigits:1});
 const date=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
 const short=d=>d.slice(8,10)+'.'+d.slice(5,7);
 const delta=d=>d==null?'—':(d>0?'+':d<0?'−':'')+fmt(Math.abs(d))+' см';
 const colors=['#7298b1','#4f829d','#284f6a'],styles=['7 4','3 3','none'];
 // Date grouping keeps only actually recorded positive values; a later partial entry does not erase the other measurements.
 function normalize(rows){const by=new Map();
  for(const row of Array.isArray(rows)?rows:[]){const d=String(row.date||row.measure_date||row.checkin_date||'').slice(0,10);
   if(!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d+'T12:00:00Z').toISOString().slice(0,10)!==d)continue;
   const values=by.get(d)||{};for(const [k] of Z){const n=num(row.measurements?.[k]);if(n!=null)values[k]=n}if(Object.keys(values).length)by.set(d,values);
  }
  return [...by].sort(([a],[b])=>a.localeCompare(b)).map(([date,measurements])=>({date,measurements}));
 }
 function fromSeries(points){return normalize(Z.flatMap(([k])=>(points?.[k]||[]).map(p=>({date:p.date,measurements:{[k]:p.value}}))))}
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 // Circumference is not body width. Fixed, neutral template with bounded relative
 // change for each measured zone; no pose, depth, BMI, or body-shape inference.
 function factors(r,base){return Object.fromEntries(Z.map(([k])=>{const a=num(base?.measurements?.[k]),b=num(r?.measurements?.[k]);return [k,a!=null&&b!=null?clamp(1+(b/a-1)*1.45,.72,1.28):1]}))}
 // Original continuous schematic silhouette, hand-curved from standard front-view
 // anatomical proportions (not a photograph or a reconstruction of a person).
 // Both sides are a mirror template. Each region has independent anchors.
 function side(sex,f={}){
  const female=sex==='female',neutral=sex==='neutral',shoulder=female?43:neutral?46:49,waist=female?25:neutral?28:29,hips=female?39:neutral?37:35;
  const F=k=>Number.isFinite(f[k])?f[k]:1,arm=F('arm'),thigh=F('thigh'),calf=F('calf');
  return [[0,12],[13,13],[22,22],[25,39],[23,54],[18,68],[12,76],[12,86],[23,90],[shoulder-8,96],[shoulder,107],
   [55+(arm-1)*10,122],[60+(arm-1)*13,143],[62+(arm-1)*12,163],[66,182],[71,207],[72,223],[77,235],[75,245],[70,246],[67,236],[64,241],[60,232],[60,215],[55,194],[48,171],
   [45-(arm-1)*11,150],[41-(arm-1)*12,131],[37,117],
   [(female?35:38)*F('chest'),127],[(female?32:34)*F('chest'),144],[waist*F('waist'),163],[(waist+1)*F('waist'),175],
   [(waist+4)*F('abdomen'),190],[(hips-3)*F('abdomen'),201],[hips*F('hips'),215],[(hips-1)*F('hips'),228],
   [19+(hips-19)*thigh,241],[19+(hips-21)*thigh,257],[19+11*thigh,279],[23,299],[19+12*calf,317],[19+11*calf,339],[23,359],[19,378],[21,389],[31,395],[32,403],[20,408],[9,406],[7,399],[9,386],[10,364],
   [19-10*calf,341],[19-11*calf,319],[12,299],[19-11*thigh,279],[19-13*thigh,257],[19-14*thigh,242],[0,231]];
 }
 const mirror=p=>[-p[0],p[1]];
 const point=(p,sign=1)=>[115+sign*p[0],p[1]];
 const coord=p=>p.map(x=>Math.round(x*100)/100).join(' ');
 // Catmull–Rom cubic spline, identical command structure across dates for smooth morph.
 function stroke(points,first=0,last=points.length-1,sign=1){const p=i=>point(points[clamp(i,0,points.length-1)],sign);let d='M '+coord(p(first));
  for(let i=first;i<last;i++){const a=p(i-1),b=p(i),c=p(i+1),e=p(i+2);const u=[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],v=[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6];d+=' C '+coord(u)+' '+coord(v)+' '+coord(c)}
  return d;
 }
 function body(sex){const a=side(sex),p=[...a,...a.slice(1,-1).reverse().map(mirror),a[0]];return stroke(p)+' Z'}
 const segments={chest:[[28,31]],waist:[[31,33]],abdomen:[[33,35]],hips:[[35,37]],thigh:[[37,40],[56,59]],arm:[[10,14],[25,28]],calf:[[40,44],[51,55]]};
 function zone(sex,k,f){const p=side(sex,f);return (segments[k]||[]).flatMap(([a,b])=>[stroke(p,a,b,1),stroke(p,a,b,-1)]).join(' ')}
 function sexType(v){return ['male','female','neutral'].includes(v)?v:'neutral'}
 function choose(rows,selected,sex){const map=new Map(rows.map(r=>[r.date,r])),r=selected.map(d=>map.get(d)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));const layers=r.map((row,i)=>({row,index:i,color:colors[i===r.length-1?2:i],dash:styles[i===r.length-1?2:i],paths:Object.fromEntries(Z.filter(([k])=>row.measurements[k]!=null&&r.filter(x=>x.measurements[k]!=null).length>=2).map(([k])=>{const b=r.find(x=>x.measurements[k]!=null);return [k,zone(sex,k,{[k]:factors(row,b)[k]})]}))}));return {rows:r,layers}}
 let serial=0;const stateCache=new Map(),scopeById=new Map(),idByScope=new Map();function remember(host,state){const scope=scopeById.get(host.dataset.mbId);if(scope){stateCache.delete(scope);stateCache.set(scope,state);if(stateCache.size>12)stateCache.delete(stateCache.keys().next().value)}}
 function silhouette(sex,comparison,id){const base=body(sex),layer= comparison.layers.map((l,i)=>Object.entries(l.paths).map(([k,d])=>'<path data-mb-path="'+i+'-'+k+'" class="mb-contour" d="'+d+'" stroke="'+l.color+'" stroke-dasharray="'+l.dash+'"/>').join('')).join('');const labels=Z.map(([k],i)=>{if(!comparison.rows.some(r=>r.measurements[k]!=null))return '';const [x,y]=marks[k];return '<g class="mb-zone-mark" aria-hidden="true"><circle cx="'+x+'" cy="'+y+'" r="7.2"/><text x="'+x+'" y="'+(y+.6)+'" dominant-baseline="central" text-anchor="middle">'+(i+1)+'</text></g>'}).join('');
  return '<svg class="mb-body-svg" viewBox="32 2 166 418" role="img" aria-label="Схематический манекен; цветные линии сравнивают только измеренные зоны"><defs><linearGradient id="'+id+'-fill"><stop stop-color="#8597a5"/><stop offset=".48" stop-color="#cad4dc"/><stop offset="1" stop-color="#8499a8"/></linearGradient><radialGradient id="'+id+'-light" cx=".49" cy=".35" r=".72"><stop stop-color="#edf4f8" stop-opacity=".78"/><stop offset="1" stop-color="#4f6473" stop-opacity=".12"/></radialGradient><clipPath id="'+id+'-clip"><path d="'+base+'"/></clipPath></defs><path d="'+base+'" fill="url(#'+id+'-fill)" stroke="#8193a1" stroke-width=".85"/><g clip-path="url(#'+id+'-clip)" fill="#506776" opacity=".14"><path d="M92 26 Q99 15 115 16 Q132 15 139 28 Q131 24 115 24 Q99 23 92 26Z M92 43 Q96 60 108 70 L112 87 L105 92 Q99 79 99 68 Q91 55 92 43Z M138 43 Q134 60 122 70 L118 87 L125 92 Q131 79 131 68 Q139 55 138 43Z M74 104 Q89 96 107 109 L111 129 Q92 142 78 132 Q82 116 74 104Z M156 104 Q141 96 123 109 L119 129 Q138 142 152 132 Q148 116 156 104Z M84 149 Q92 159 88 177 L80 200 Q92 194 99 174 Q101 161 97 151Z M146 149 Q138 159 142 177 L150 200 Q138 194 131 174 Q129 161 133 151Z M73 123 Q64 137 63 158 L58 177 Q69 161 71 143Z M157 123 Q166 137 167 158 L172 177 Q161 161 159 143Z M78 224 Q86 245 92 265 L95 291 Q101 268 96 239Z M152 224 Q144 245 138 265 L135 291 Q129 268 134 239Z M86 310 Q92 324 93 349 L98 367 Q85 354 84 332Z M144 310 Q138 324 137 349 L132 367 Q145 354 146 332Z"/></g><g clip-path="url(#'+id+'-clip)" fill="none" stroke="#607787" stroke-width=".8" opacity=".35"><path d="M92 55 Q115 76 138 55 M115 77 L115 92 M81 102 Q98 91 115 102 Q132 91 149 102 M115 111 L115 147 M90 143 Q115 153 140 143 M91 171 Q115 178 139 171 M88 209 Q115 225 142 209 M77 239 Q85 268 95 299 M153 239 Q145 268 135 299 M87 316 Q95 340 96 367 M143 316 Q135 340 134 367 M68 128 Q58 162 47 200 M162 128 Q172 162 183 200"/><path d="M32 2 H198 V420 H32 Z" fill="url(#'+id+'-light)" stroke="none"/></g>'+layer+labels+'</svg>';
 }
 function content(rows,state,id){const comp=choose(rows,state.dates,state.sex),selected=comp.rows,first=selected[0],last=selected.at(-1),entries=Z.map(([k,name])=>({k,name,a:first?.measurements[k],b:last?.measurements[k],d:selected.length>1&&first?.measurements[k]!=null&&last?.measurements[k]!=null?last.measurements[k]-first.measurements[k]:null})).filter(x=>selected.some(r=>r.measurements[x.k]!=null));const range=rows.map(r=>'<button type="button" class="mb-date" data-mb-date="'+r.date+'" aria-pressed="'+state.dates.includes(r.date)+'"><span>'+short(r.date)+'</span><small>'+r.date.slice(0,4)+'</small></button>').join('');
  const legend=selected.map((r,i)=>'<span><i style="--mb-line:'+colors[i===selected.length-1?2:i]+';--mb-type:'+(i===selected.length-1?'solid':'dashed')+'"></i>'+date(r.date)+'</span>').join('');
  const values=entries.map(x=>'<div class="mb-value"><span><i class="mb-zone-number">'+(Z.findIndex(([k])=>k===x.k)+1)+'</i> '+esc(x.name)+'</span><b>'+selected.map(r=>fmt(r.measurements[x.k])).join(' <i>→</i> ')+' <small>см</small></b><small class="mb-delta">'+(x.d!=null?delta(x.d):'нет сравнения')+'</small></div>').join('');
  const noCompare=selected.length<2||!comp.layers.some(l=>Object.keys(l.paths).length);
  return '<div class="mb-controls"><div class="mb-date-list" aria-label="Выбор двух или трёх дат">'+range+'</div><label class="mb-template"><span>Шаблон</span><select data-mb-sex aria-label="Шаблон манекена"><option value="neutral"'+(state.sex==='neutral'?' selected':'')+'>Нейтральный</option><option value="male"'+(state.sex==='male'?' selected':'')+'>Мужской</option><option value="female"'+(state.sex==='female'?' selected':'')+'>Женский</option></select></label></div><div class="mb-legend">'+legend+'</div><div class="mb-comparison">'+silhouette(state.sex,comp,id)+'<div class="mb-values">'+values+'</div></div>'+(noCompare?'<p class="mb-info">Для сравнения обхвата нужны записи этой зоны минимум за две даты.</p>':'')+'<p class="mb-info">Схема относительных изменений. Не реконструкция тела; ширина условно усилена для читаемости. Пропущенные значения не дорисовываются.</p>';
 }
 function initial(rows,sex){return {dates:rows.slice(-Math.min(2,rows.length)).map(r=>r.date),sex:sexType(sex),tab:'contours'}}
 function graphs(rows){return Z.map(([k,name])=>{const a=rows.filter(r=>r.measurements[k]!=null);if(!a.length)return '';const vals=a.map(r=>r.measurements[k]),lo=Math.min(...vals),span=Math.max(1,Math.max(...vals)-lo),path=vals.map((v,i)=>(i?'L':'M')+' '+(a.length===1?150:12+i*276/(a.length-1)).toFixed(2)+' '+(83-(v-lo)*65/span).toFixed(2)).join(' ');return '<details class="mb-stat-chart"><summary>'+esc(name)+' · '+fmt(vals.at(-1))+' см</summary><svg viewBox="0 0 300 94" role="img" aria-label="Динамика '+esc(name)+'"><path d="M12 83 H288 M12 18 H288" stroke="var(--line)" fill="none"/><path d="'+path+'" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg><p class="mb-info">'+date(a[0].date)+' – '+date(a.at(-1).date)+'</p></details>'}).join('')}
 function history(rows){return '<div class="mb-history">'+rows.slice().reverse().map(r=>'<div><strong>'+date(r.date)+'</strong><p>'+Z.filter(([k])=>r.measurements[k]!=null).map(([k,name])=>esc(name)+' '+fmt(r.measurements[k])+' см').join(' · ')+'</p></div>').join('')+'</div>'}
 function html(input,{sex,graphs='',historyHtml='',scope=''}={}){const rows=normalize(input);if(!rows.length)return graphs||historyHtml||'<p class="mb-info">Нет записанных обхватов.</p>';const state=initial(rows,sex),saved=scope&&stateCache.get(scope),id=(scope&&idByScope.get(scope))||'mb'+(++serial);if(saved){state.sex=sexType(saved.sex);state.tab=['contours','graphs','history'].includes(saved.tab)?saved.tab:'contours';const kept=saved.dates.filter(d=>rows.some(r=>r.date===d));if(kept.length>=Math.min(2,rows.length))state.dates=kept}if(scope){scopeById.set(id,scope);idByScope.set(scope,id);if(scopeById.size>64){const old=scopeById.keys().next().value;idByScope.delete(scopeById.get(old));scopeById.delete(old)}}if(W)W.requestAnimationFrame?.(()=>{const list=W.document.querySelector('[data-mb-id="'+id+'"] .mb-date-list'),b=list?.querySelector('[data-mb-date="'+state.dates.at(-1)+'"]');if(list&&b&&!list.scrollLeft)list.scrollLeft=Math.max(0,b.offsetLeft-list.offsetLeft-list.clientWidth+b.offsetWidth)});
  return '<section class="mb-widget" data-mb-id="'+id+'" data-mb-rows="'+esc(JSON.stringify(rows))+'" data-mb-state="'+esc(JSON.stringify(state))+'"><div class="mb-tabs" role="group" aria-label="Вид замеров"><button type="button" data-mb-tab="contours" aria-pressed="'+(state.tab==='contours')+'">Контуры</button><button type="button" data-mb-tab="graphs" aria-pressed="'+(state.tab==='graphs')+'">Графики</button><button type="button" data-mb-tab="history" aria-pressed="'+(state.tab==='history')+'">История</button></div><div data-mb-panel="contours"'+(state.tab==='contours'?'':' hidden')+'>'+content(rows,state,id)+'</div><div data-mb-panel="graphs"'+(state.tab==='graphs'?'':' hidden')+'>'+graphs+'</div><div data-mb-panel="history"'+(state.tab==='history'?'':' hidden')+'>'+ (historyHtml||history(rows))+'</div><span class="mb-sr" role="status" aria-live="polite"></span></section>';
 }
 function redraw(host,state){const old=host.querySelector('[data-mb-panel="contours"]'),paths=new Map([...old.querySelectorAll('[data-mb-path]')].map(e=>[e.dataset.mbPath,e.getAttribute('d')])),scroll=old.querySelector('.mb-date-list')?.scrollLeft||0,rows=JSON.parse(host.dataset.mbRows);host.dataset.mbState=JSON.stringify(state);remember(host,state);old.innerHTML=content(rows,state,host.dataset.mbId);old.querySelector('.mb-date-list').scrollLeft=scroll;
  if(!W.matchMedia?.('(prefers-reduced-motion: reduce)').matches)for(const p of old.querySelectorAll('[data-mb-path]')){const from=paths.get(p.dataset.mbPath),to=p.getAttribute('d');if(!from||from===to)continue;const a=W.document.createElementNS('http://www.w3.org/2000/svg','animate');a.setAttribute('attributeName','d');a.setAttribute('from',from);a.setAttribute('to',to);a.setAttribute('dur','0.26s');p.append(a);try{a.beginElement()}catch(_){}}
 }
 if(W){
  W.document.addEventListener('click',e=>{const b=e.target.closest?.('[data-mb-tab],[data-mb-date]'),host=b?.closest('.mb-widget');if(!host)return;
   if(b.dataset.mbTab){const tab=b.dataset.mbTab,state=JSON.parse(host.dataset.mbState);state.tab=tab;host.dataset.mbState=JSON.stringify(state);remember(host,state);host.querySelectorAll('[data-mb-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mbTab===tab)));host.querySelectorAll('[data-mb-panel]').forEach(x=>x.hidden=x.dataset.mbPanel!==tab);return}
   const state=JSON.parse(host.dataset.mbState),rows=JSON.parse(host.dataset.mbRows),d=b.dataset.mbDate;
   if(state.dates.includes(d)){if(state.dates.length<=Math.min(2,rows.length)){host.querySelector('.mb-sr').textContent='Выбери другую дату, минимум две.';return}state.dates=state.dates.filter(x=>x!==d)}
   else{if(state.dates.length===3)state.dates.shift();state.dates.push(d)}
   state.dates.sort();redraw(host,state);host.querySelector('[data-mb-date="'+d+'"]')?.focus({preventScroll:true});
  });
  W.document.addEventListener('change',e=>{if(!e.target.matches?.('[data-mb-sex]'))return;const host=e.target.closest('.mb-widget'),state=JSON.parse(host.dataset.mbState);state.sex=sexType(e.target.value);redraw(host,state);host.querySelector('[data-mb-sex]')?.focus({preventScroll:true})});
 }
 return {normalize,fromSeries,factors,side,zone,body,choose,html,initial,graphs};
});
