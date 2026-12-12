'use strict';
(()=>{
  const fmt=n=>Number(n).toFixed(1).replace(/\.0$/,'').replace('.',',');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function plot(rows,goal,key){
    const values=rows.map(r=>r.value);
    if(goal!=null)values.push(goal);
    const low=Math.min(...values),high=Math.max(...values),pad=Math.max(1,(high-low)*.25);
    const top=high+pad,span=high-low+2*pad,y=v=>+(18+(top-v)*130/span).toFixed(2);
    const x=i=>rows.length===1?184:+(38+288*i/(rows.length-1)).toFixed(2);
    const xy=rows.map((r,i)=>x(i)+','+y(r.value)).join(' ');
    const grid=[0,1,2,3].map(i=>{
      const v=top-span*i/3,h=y(v);
      return '<path d="M38 '+h+'H326" stroke="currentColor" opacity=".42" stroke-dasharray="2 5"/><text x="32" y="'+(h+3)+'" text-anchor="end">'+fmt(v)+'</text>';
    }).join('');
    const ticks=[...new Set([0,Math.floor((rows.length-1)/2),rows.length-1])].map(i=>{
      const date=new Date(String(rows[i].date).slice(0,10)+'T12:00:00');
      return '<text x="'+x(i)+'" y="170" text-anchor="middle">'+date.getDate()+' '+['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'][date.getMonth()]+'</text>';
    }).join('');
    const target=goal==null?'':'<g class="cw-target"><path d="M38 '+y(goal)+'H326" stroke="currentColor" stroke-width="2" stroke-dasharray="7 5"/><text x="326" y="'+(y(goal)-5)+'" text-anchor="end">'+fmt(goal)+'</text></g>';
    const dots=rows.map((r,i)=>`<g role="button" tabindex="0" data-cw-index="${i}" data-${key}-point="${i}" aria-pressed="${i===rows.length-1}" aria-label="${esc(r.label)}, ${fmt(r.value)} кг" transform="translate(${x(i)} ${y(r.value)})"><circle r="12" fill="transparent"/><circle class="cw-dot" r="3" fill="currentColor"/></g>`).join('');
    return `<svg class="cw-plot" viewBox="0 0 360 180" aria-label="Динамика веса, кг">${grid}${rows.length>1?`<polygon points="38,148 ${xy} 326,148" fill="currentColor" opacity=".09"/>`:''}${target}<polyline points="${xy}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${ticks}${dots}</svg>`;
  }
  window.clientWeightCard=({trainer,all,points,goal,journal,tabs,add,day,sourceName})=>{
    const key=trainer?'ofp':'pp701',last=all.at(-1),rows=points.map(r=>({...r,label:day(r.date)})),chosen=rows.at(-1);
    const gap=last&&goal!=null?+(goal-last.value).toFixed(1):null;
    const goalText=gap==null?'Нет замеров':gap===0?'Достигнута':fmt(Math.abs(gap))+' кг '+(gap>0?'набрать':'снизить');
    const delta=rows.length>1?+(chosen.value-rows[0].value).toFixed(1):null;
    const chips=rows.map((r,i)=>`<button type="button" data-cw-index="${i}" data-${key}-chip="${i}" data-value="${fmt(r.value)} кг" data-date="${esc(r.label)}" data-source="${esc(sourceName(r.source))}" data-note="${esc(r.note)}" data-entry="${esc(r.id)}" aria-pressed="${r===chosen}"><b>${fmt(r.value)} кг</b><span>${esc(r.label)}</span></button>`).join('');
    return `<section class="${trainer?'ofp-panel ofp-weight-home':'pp-panel pp-weight-home'} cw" id="${trainer?'ofpWeightPanel':'publicWeightPanel'}">
      <div class="cw-head"><span>Вес тела</span>${add}</div>
      <div class="cw-total"><b>${last?fmt(last.value)+' <small>кг</small>':'Нет записей'}</b><span>${last?esc(day(last.date)):''}</span></div>
      ${goal==null?'':`<div class="cw-goal pp-weight-goal"><span>◎ Цель</span> <b>${fmt(goal)} кг</b> · <small>${goalText}</small></div>`}
      <div class="cw-history"><span>История веса</span>${journal.replace(/Все записи · (\d+)/,'Все записи')}</div>
      <div class="cw-list" ${trainer?'data-ofp-end':'data-pp-scroll-end'}>${chips}</div>
      ${chosen?`<div class="cw-selected"><div aria-live="polite"><b>${fmt(chosen.value)} кг</b><span>${esc(chosen.label)} · ${esc(sourceName(chosen.source))}</span></div>${trainer?'<button type="button" data-cw-edit>Изменить</button>':''}</div><div class="cw-note" ${chosen.note?'':'hidden'}>${esc(chosen.note)}</div>`:''}
      ${tabs}
      ${chosen?plot(rows,goal,key):'<div class="pp701-chart-empty">Пока нет данных за этот период</div>'}
      ${delta===null?'':`<div class="cw-delta">За период <b>${delta>0?'+':''}${fmt(delta)} кг</b></div>`}
    </section>`;
  };
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.cw-plot [data-cw-index]')){
      e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('[data-cw-index],[data-cw-edit]'),card=el?.closest('.cw');
    if(!card)return;
    const list=card.querySelector('.cw-list');
    if(el.hasAttribute('data-cw-edit')){
      const id=list.querySelector('[aria-pressed=true]')?.dataset.entry;
      if(id&&card.id==='ofpWeightPanel')window.offlineProgressEditEntry('measurement',window.offlineProgressCurrentIdV321(),id);
      return;
    }
    const index=Number(el.dataset.cwIndex),chip=list.children[index];
    if(!chip)return;
    card.querySelectorAll('[data-cw-index][aria-pressed=true]').forEach(n=>n.setAttribute('aria-pressed','false'));
    chip.setAttribute('aria-pressed','true');
    card.querySelector('.cw-plot [data-cw-index="'+index+'"]').setAttribute('aria-pressed','true');
    card.querySelector('.cw-selected b').textContent=chip.dataset.value;
    card.querySelector('.cw-selected span').textContent=chip.dataset.date+' · '+chip.dataset.source;
    const note=card.querySelector('.cw-note');
    note.textContent=chip.dataset.note;note.hidden=!chip.dataset.note;
    list.scrollLeft=chip.offsetLeft-(list.clientWidth-chip.offsetWidth)/2;
  });
})();
