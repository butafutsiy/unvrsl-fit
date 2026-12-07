'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return}if(root){const owner=()=>String(root.cloud?.user?.id||root.st?.accountOwnerId||'local');const sessions=()=>{const id=owner(),state=root.st;if(state?.accountOwnerId&&state.accountOwnerId!==id)return [];return (state?.sessions||[]).filter(s=>!s.userId||String(s.userId)===id)};root.BetaTraining=api.create(root.localStorage,sessions,()=>root.__unvrslDesignPreview?'':owner())}})(typeof window==='object'?window:null,()=>{
 const key='unvrsl-beta-training-v1';
 const norm=s=>String(s??'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ');
 const clone=v=>JSON.parse(JSON.stringify(v));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function create(storage,sessions=()=>[],owner=()=> ''){
  const scopedKey=()=>{const id=String(owner()||'');return id?key+':'+encodeURIComponent(id):key};
  function read(){try{const x=JSON.parse(storage.getItem(scopedKey())||'{}');return {favorites:Array.isArray(x.favorites)?x.favorites:[],recent:Array.isArray(x.recent)?x.recent:[],templates:Array.isArray(x.templates)?x.templates:[]}}catch(_){return {favorites:[],recent:[],templates:[]}}}
  const write=x=>storage.setItem(scopedKey(),JSON.stringify(x));
  const favorite=n=>read().favorites.includes(norm(n));
  const toggle=n=>{const k=norm(n),d=read();if(!k)return false;const i=d.favorites.indexOf(k);if(i<0)d.favorites.push(k);else d.favorites.splice(i,1);write(d);return i<0};
  const remember=n=>{const k=norm(n);if(!k)return;const d=read();d.recent=[k,...d.recent.filter(x=>x!==k)].slice(0,40);write(d)};
  const list=(items,mode,name=x=>x.name)=>{const d=read(),history=d.recent.concat([...sessions()].reverse().slice(0,30).flatMap(s=>(s.ex||[]).filter(e=>e.set?.some(x=>x.ok)).map(e=>norm(e.n))));const recent=[...new Set(history)];if(mode==='favorite')return items.filter(x=>d.favorites.includes(norm(name(x))));if(mode==='recent')return items.filter(x=>recent.includes(norm(name(x)))).sort((a,b)=>recent.indexOf(norm(name(a)))-recent.indexOf(norm(name(b))));return items};
  const templates=()=>clone(read().templates);
  const saveTemplate=(name,items)=>{name=String(name||'').trim().slice(0,60);if(!name||!Array.isArray(items)||!items.length)throw Error('Укажи название и добавь упражнения');const d=read();if(d.templates.length>=30)throw Error('Не больше 30 шаблонов');const entry={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name,items:clone(items)};d.templates.unshift(entry);write(d);return clone(entry)};
  const removeTemplate=id=>{const d=read();d.templates=d.templates.filter(x=>x.id!==id);write(d)};
  const previous=(name)=>{const k=norm(name);for(const s of [...sessions()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(Number(b.ended||b.started)||0)-(Number(a.ended||a.started)||0))){const e=(s.ex||[]).find(x=>norm(x.n)===k&&x.set?.some(y=>y.ok&&!y.skipped&&!y.warmup&&!y.testOmitted));if(e)return {date:s.date,exercise:e,sets:e.set.filter(y=>y.ok&&!y.skipped&&!y.warmup&&!y.testOmitted)}}return null};
  return {favorite,toggle,remember,list,templates,saveTemplate,removeTemplate,previous,esc};
 }
 const tabs=(mode='all')=>[['all','Все'],['recent','Недавние'],['favorite','Избранное']].map(([id,label])=>'<button type="button" class="bt-filter" data-bt-filter="'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('');
 return {create,tabs,esc};
});
