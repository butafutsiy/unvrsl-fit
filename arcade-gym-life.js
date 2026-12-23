'use strict';
// Living HQ is a cosmetic projection of the earned room level. No storage,
// workout, entitlement, XP, or network writes. Original wardrobe body art;
// rubber-hose limbs are articulated independently at fixed world contacts.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLGymLife=api})(typeof window==='undefined'?null:window, W=>{
 const NS='http://www.w3.org/2000/svg', scale=.172, pivot=[250,235], tau=Math.PI*2;
 const stations=Object.freeze([
  {id:'mat',level:1,name:'Коврик',x:151,y:158,hit:[75,123,128,45],actions:['squat','pushup','stretch']},
  {id:'rack',level:2,name:'Стойка',x:79,y:126,hit:[35,37,85,80],actions:['pullup']},
  {id:'bench',level:3,name:'Скамья',x:157,y:151,hit:[112,122,80,30],actions:['dip']},
  {id:'mirror',level:4,name:'Зеркало',x:226,y:122,hit:[172,35,89,61],actions:['flex']},
  {id:'weights',level:5,name:'Стеллаж с весами',x:244,y:143,hit:[220,103,54,38],actions:['curl']},
  {id:'recovery',level:6,name:'Зона восстановления',x:62,y:148,hit:[31,127,65,28],actions:['stretch','breathe']},
  {id:'awards',level:7,name:'Витрина наград',x:126,y:113,hit:[109,26,45,34],actions:['flex','salute']},
  {id:'sign',level:8,name:'Фирменная вывеска',x:142,y:117,hit:[103,3,56,23],actions:['salute']}
 ]);
 const actions=Object.freeze({
  squat:{label:'Приседания',seconds:5.4,cycles:3},pushup:{label:'Отжимания',seconds:5.4,cycles:3},
  pullup:{label:'Подтягивания',seconds:5.7,cycles:3},dip:{label:'Отжимания от скамьи',seconds:5.4,cycles:3},
  flex:{label:'Позирует',seconds:4.2,cycles:2},curl:{label:'Сгибания с гантелями',seconds:5.4,cycles:3},
  stretch:{label:'Растяжка',seconds:4.6,cycles:2},breathe:{label:'Восстанавливается',seconds:4.6,cycles:2},
  salute:{label:'Любуется залом',seconds:3.3,cycles:2},skin:{label:'Характер героя',seconds:2.5,cycles:1},walk:{label:'Идёт',seconds:1,cycles:1}
 });
 const anchors={
  kettlebell:{start:16,shoulders:[[157,235],[344,240]],hips:[[193,320],[306,319]]},
  plate:{start:14,shoulders:[[120,226],[368,227]],hips:[[179,335],[305,331]]},
  shaker:{start:14,shoulders:[[154,237],[347,245]],hips:[[199,335],[295,337]]},
  sneaker:{start:14,shoulders:[[154,237],[347,245]],hips:[[199,335],[295,337]]}
 };
 const available=level=>stations.filter(s=>s.level<=Math.max(1,Math.min(8,Number(level)||1)));
 const lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
 function pose(action,t,who='kettlebell'){
  const a=anchors[who]||anchors.kettlebell,q=(1-Math.cos(t*tau))/2,s=Math.sin(t*tau),f={dx:0,dy:0,angle:0,arms:[[105,300],[395,300]],feet:[[174,439],[326,439]],armBend:[[-36,-12],[36,-12]],legBend:[[-12,0],[12,0]],prop:false};
  switch(action){
   case 'walk':f.dy=-8*Math.abs(s);f.angle=2*s;f.arms=[[104+31*s,295-18*s],[396-31*s,295+18*s]];f.feet=[[174+30*s,439-25*Math.max(0,s)],[326-30*s,439-25*Math.max(0,-s)]];break;
   case 'squat':f.dy=61*q;f.angle=4*q;f.arms=[[122,272+23*q],[378,272+23*q]];f.legBend=[[-48*q,-18*q],[48*q,-18*q]];break;
   case 'pushup':{
     f.dx=-8;f.dy=40+42*q;f.angle=-85;f.profile=true;f.flatHands=true;f.arms=[[101,439],[158,439]];f.feet=[[432,415],[477,420]];f.armBend=[[-43*q,12],[39*q,10]];f.legBend=[[0,-16],[0,-9]];
     // In profile the far and near shoulders/hips project close together.
     f.anchors={shoulders:[[234,176],[278,176]],hips:[[218,325],[260,333]]};break;
   }
   case 'pullup':f.dy=-65*q;f.arms=[[148,7],[355,7]];f.feet=[[181,435-65*q],[320,435-65*q]];f.armBend=[[-53*q,12],[53*q,12]];break;
   case 'dip':f.dy=38+48*q;f.dx=22;f.angle=-8*q;f.arms=[[74,326],[165,326]];f.feet=[[305,440],[391,439]];f.armBend=[[-39*q,-20],[24*q,-20]];f.legBend=[[16,-25],[20,-25]];break;
   case 'curl':f.arms=[[103+12*q,333-150*q],[398-12*q,333-150*q]];f.armBend=[[-31,28],[31,28]];f.prop=true;break;
   case 'flex':f.arms=[[77,175-24*q],[423,175-24*q]];f.armBend=[[-39,35],[39,35]];f.angle=2*s;break;
   case 'stretch':f.angle=9*s;f.dy=7*q;f.arms=[[80,84+58*q],[420,84+58*(1-q)]];f.armBend=[[-22,0],[22,0]];break;
   case 'breathe':f.dy=-9*q;f.arms=[[126,322-14*q],[374,322-14*q]];break;
   case 'salute':f.arms=[[101,303],[407,108+22*s]];f.armBend=[[-25,12],[25,25]];break;
   case 'skin':f.arms=[[110,245],[395,165+22*s]];f.angle=3*s;f.dy=-7*q;break;
  }
  return {...f,anchors:f.anchors||a};
 }
 function bodyPoint(p,f){
  const c=Math.cos(f.angle*Math.PI/180),s=Math.sin(f.angle*Math.PI/180),x=(p[0]-pivot[0])*(f.profile ? .78 : 1),y=p[1]-pivot[1];
  return[pivot[0]+x*c-y*s+f.dx,pivot[1]+x*s+y*c+f.dy];
 }
 function pathBetween(start,end,bend){const mid=[(start[0]+end[0])/2+bend[0],(start[1]+end[1])/2+bend[1]];return 'M'+start.join(' ')+' Q'+mid.join(' ')+' '+end.join(' ')}
 function el(doc,tag,attrs={},parent){const e=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(parent)parent.append(e);return e}
 // The original composed mascot is retained, but its frontal face is
 // replaced with a single-eye side profile facing toward the floor.
 function sideBody(doc,body,who,look){
  const copy=body.cloneNode(true),cfg={
    kettlebell:{eye:[160,234],paths:['M185 216','M236 258','M201 285','M209 285','M241 315','M195 282'],strip:n=>['ellipse','circle'].includes(n.localName)},
    plate:{eye:[161,218],paths:['M171 202','M184 265','M193 268','M231 296','M178 266'],strip:n=>n.localName==='ellipse'||n.localName==='circle'&&Number(n.getAttribute('r'))<35},
    shaker:{eye:[194,230],paths:['M189 212','M230 255','M194 276','M203 279','M232 307','M189 277'],strip:n=>['ellipse','circle'].includes(n.localName)},
    sneaker:{eye:[158,236],paths:[],strip:n=>/^translate\(244 246\) scale/.test(n.getAttribute('transform')||'')}
  }[who];
  for(const n of [...copy.children]){
   const d=n.getAttribute('d')||'',t=n.getAttribute('transform')||'';
   if(cfg.strip(n)||cfg.paths.some(prefix=>d.startsWith(prefix)))n.remove();
   else if(who!=='sneaker'&&n.localName==='g'&&/^translate\((245 241|240 222|240 232)\)/.test(t))n.remove();
  }
  const [x,y]=cfg.eye;
  const face=el(doc,'g',{'data-hq-profile-face':'downward',transform:'translate('+x+' '+y+')',stroke:'#161616','stroke-width':5.5,'stroke-linecap':'round','stroke-linejoin':'round',fill:'#fff'},copy);
  el(doc,'path',{d:'M-16 -23Q-6 -36 12 -23',fill:'none'},face);
  el(doc,'ellipse',{cx:0,cy:0,rx:16,ry:23},face);
  el(doc,'ellipse',{cx:-7,cy:3,rx:6.5,ry:12,fill:'#161616',stroke:'none'},face);
  el(doc,'circle',{cx:-9,cy:-2,r:3.2,fill:'#fff',stroke:'none'},face);
  el(doc,'path',{d:'M-15 17Q-24 23 -28 30Q-19 35 -10 28 M-13 43Q0 49 12 41',fill:'none'},face);
  const eyes=W.UNVRSLWardrobe?.resolve(look,who)?.eyes||'none';
  if(eyes!=='none'){el(doc,'rect',{x:-21,y:-18,width:39,height:33,rx:7,fill:eyes==='round'?'none':'#888','fill-opacity':.23,'stroke-width':5},face);el(doc,'path',{d:'M18 -11L40 -16',fill:'none','stroke-width':5},face)}
  return copy;
 }
 function rig(svg,source,who,look){
  const doc=svg.ownerDocument,original=source.documentElement.children[0],a=anchors[who];if(!original||!a||original.children.length<a.start+1)return null;
  const outer=el(doc,'g',{'data-hq-rig':who,'pointer-events':'none'},svg);
  const shadow=el(doc,'ellipse',{cx:0,cy:0,rx:25,ry:4,fill:'#000',opacity:'.12'},outer);
  const model=el(doc,'g',{'data-hq-model':'true'},outer);
  const group=el(doc,'g',{stroke:'#161616','stroke-width':8,'stroke-linecap':'round','stroke-linejoin':'round',fill:'#fff'},model);
  const makeLimb=()=>{const base=el(doc,'path',{fill:'none','stroke-width':23},group),inside=el(doc,'path',{fill:'none',stroke:'#fff','stroke-width':10},group);return{base,inside}};
  const legs=[makeLimb(),makeLimb()],arms=[makeLimb(),makeLimb()];
  const shoes=[3,7].map((i,j)=>{const item=doc.importNode(original.children[i],true);item.setAttribute('transform','translate(0 0) scale('+(j?1:-1)+' 1)');const holder=el(doc,'g',{'data-hq-shoe':j},group);holder.append(item);return holder});
  const body=doc.importNode(original,true);
  [...body.children].slice(0,a.start).forEach(n=>n.remove());
  // Kettlebell normal pose uses directly drawn hands and two wardrobe fallback
  // wrist overlays. Move these overlays to the replacement gloves instead.
  const wristSource=who==='kettlebell'?[...body.children].find(n=>/^translate\(101 173\)/.test(n.getAttribute('transform')||'')):[...original.children].slice(8,a.start).flatMap(n=>[...n.children]).find(n=>n.getAttribute('transform')==='translate(0 7)');
  const wrist=wristSource?doc.importNode(wristSource,true):null;
  if(wrist&&who==='kettlebell')[...body.children].filter(n=>/^translate\((101 173|421 174)\)/.test(n.getAttribute('transform')||'')).forEach(n=>n.remove());
  const torso=el(doc,'g',{'data-hq-torso':'true'},group),front=el(doc,'g',{'data-hq-front':'true'},torso),profile=el(doc,'g',{'data-hq-side':'true',visibility:'hidden',transform:'translate(250 235) scale(.78 1) translate(-250 -235)'},torso);front.append(body);profile.append(sideBody(doc,body,who,look));
  const gloves=[0,1].map(j=>{
   const holder=el(doc,'g',{'data-hq-glove':j},group),hand=el(doc,'g',{transform:'scale('+(j?-1:1)+' 1)'},holder);
   el(doc,'path',{d:'M-23 13 Q-33 0 -24 -11 Q-19 -18 -11 -15 Q-6 -26 4 -20 Q14 -25 19 -15 Q30 -16 35 -5 Q42 13 27 24 Q11 36 -8 29 Z'},hand);
   el(doc,'path',{d:'M-17 1 Q-7 6 1 -5 M-6 10 L17 13 M-3 21 L19 22','stroke-width':4,fill:'none'},hand);
   if(wrist){const item=wrist.cloneNode(true);item.setAttribute('transform','translate(0 7)');hand.append(item)}
   const palm=el(doc,'g',{'data-hq-palm':j,visibility:'hidden'},holder);
   el(doc,'path',{d:'M-17 1Q-22-9 -12-15 Q-2-19 8-7 L29-3Q37-1 35 6 Q32 12 20 12H-17Q-24 8-17 1Z','stroke-width':6},palm);
   el(doc,'path',{d:'M6 4L24 5M-6 0L-2 7',fill:'none','stroke-width':3.5},palm);
   return {holder,hand,palm};
  });
  const weights=[0,1].map(j=>{const g=el(doc,'g',{'data-hq-weight':j,visibility:'hidden'},group);el(doc,'path',{d:'M-46 0H46',stroke:'#303030','stroke-width':11},g);for(const x of [-43,28])el(doc,'rect',{x,y:-20,width:15,height:40,rx:3,fill:'#777','stroke-width':5},g);return g});
  const line=(l,d)=>{l.base.setAttribute('d',d);l.inside.setAttribute('d',d)};
  const pet=el(doc,'ellipse',{'data-hq-pet':'true',role:'button',tabindex:'0','aria-label':'Позвать героя',cx:0,cy:-36,rx:25,ry:28,fill:'transparent',stroke:'transparent','pointer-events':'all'},outer);
  return {outer,shadow,model,torso,shoes,gloves,weights,pet,draw(x,y,f,skinTransform=''){
   outer.setAttribute('transform','translate('+x+' '+y+')');
   model.setAttribute('transform','scale('+scale+') translate(-250 -460)'+skinTransform);
   torso.setAttribute('transform','translate('+f.dx+' '+f.dy+') rotate('+f.angle+' 250 235)');front.setAttribute('visibility',f.profile?'hidden':'visible');profile.setAttribute('visibility',f.profile?'visible':'hidden');
   for(let j=0;j<2;j++){
    const foot=f.feet[j],hand=f.arms[j],start=bodyPoint(f.anchors.hips[j],f),shoulder=bodyPoint(f.anchors.shoulders[j],f);
    line(legs[j],pathBetween(start,[foot[0]-(f.profile?20:0),foot[1]-(f.profile?32:38)],f.legBend[j]));shoes[j].setAttribute('transform','translate('+foot.join(' ')+')'+(f.profile?' rotate(-32)'+(!j?' scale(-1 1)':''):''));
    line(arms[j],pathBetween(shoulder,hand,f.armBend[j]));gloves[j].holder.setAttribute('transform','translate('+hand.join(' ')+')');gloves[j].hand.setAttribute('visibility',f.flatHands?'hidden':'visible');gloves[j].palm.setAttribute('visibility',f.flatHands?'visible':'hidden');
    weights[j].setAttribute('transform','translate('+hand.join(' ')+')');weights[j].setAttribute('visibility',f.prop?'visible':'hidden');
   }
   shadow.setAttribute('rx',f.angle<-45?'33':'25');
  }};
 }
 // Only actual objects are clickable, no visible panels.
 function hitAreas(level){return available(level).map(({id,hit:[x,y,w,h],name})=>'<rect class="arcade-hq-station-hit" data-hq-station="'+id+'" data-hq-name="'+name+'" role="button" tabindex="0" aria-label="'+name+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="transparent" stroke="transparent" pointer-events="all"/>').join('')}
 let active=null;
 const listen=(e,n,f,options)=>{e?.addEventListener?.(n,f,options);return()=>e?.removeEventListener?.(n,f,options)};
 function mount(root){
  if(!W)return null;
  active?.dispose();active=null;
  const scene=root?.querySelector('[data-hq-life]');if(!scene)return null;
  const level=Number(scene.dataset.hqLevel)||1,who=scene.dataset.hqWho,look=JSON.parse(scene.dataset.hqLook||'{}'),svg=scene.querySelector('.arcade-gym-scene'),list=available(level),doc=scene.ownerDocument,media=W.matchMedia('(prefers-reduced-motion: reduce)');
  const selects=[...scene.querySelectorAll('[data-hq-station]')],counts={}; 
  let disposed=false,visible=false,frame=0,last=0,actor=null,x=192,y=151,from=[x,y],dest=null,action='walk',phase='waiting',elapsed=0,duration=1,nextIndex=0,skin=null,completed=0,roamIndex=0;
  const roamSpots=[[67,137],[236,137],[130,153]];
  const publish=()=>{scene.dataset.hqAction=action;scene.dataset.hqPhase=phase};
  function draw(t){if(!actor)return;const cycle=action==='walk'?t:Math.max(0,t)*(actions[action]?.cycles||1),f=pose(action,cycle,who);let transform='';
    if(action==='skin'&&skin){const frames=skin.frames,z=t*100,i=Math.max(0,frames.findIndex(v=>v[0]>=z)),r=frames[i]||frames.at(-1),l=frames[Math.max(0,i-1)],k=r[0]===l[0]?0:(z-l[0])/(r[0]-l[0]),v=l.map((val,j)=>lerp(val,r[j],Math.max(0,Math.min(1,k))));transform=' translate(250 460) translate('+v[1]*5+' '+v[2]*5+') rotate('+v[3]+') scale('+v[4]+' '+v[5]+') translate(-250 -460)'}
    actor.draw(x,y,f,transform)
  }
  function perform(){
   if(!dest)return;phase='exercise';action=dest.action;elapsed=0;duration=actions[action].seconds;publish();draw(media.matches ? .5 : 0);
  }
  function go(s,manual=false){
   const n=counts[s.id]||0;counts[s.id]=n+1;dest={...s,action:s.actions[n%s.actions.length]};nextIndex=(list.indexOf(s)+1)%list.length;from=[x,y];elapsed=0;
   duration=Math.max(.65,Math.hypot(s.x-x,s.y-y)/42);phase='walk';action='walk';skin=null;
   for(const b of selects){const selected=b.dataset.hqStation===s.id;b.classList.toggle('hq-station-active',selected);if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(selected))}
   if(media.matches){x=s.x;y=s.y;perform();draw(.5)}else publish();
   schedule();
  }
  function roam(){
   const [rx,ry]=roamSpots[roamIndex++%roamSpots.length];dest={id:'roam',x:rx,y:ry,action:'breathe'};from=[x,y];elapsed=0;duration=Math.max(.65,Math.hypot(rx-x,ry-y)/40);action='walk';phase='walk';skin=null;publish();
  }
  function replay(){skin=W.UNVRSLSkinMotion?.profile(who,look);if(!skin)return false;phase='exercise';action='skin';elapsed=0;duration=skin.duration/1000;publish();draw(media.matches ? .5 : 0);schedule();return true}
  function step(now){
   frame=0;if(!running())return;
   const dt=last?Math.min(.08,(now-last)/1000):0;last=now;elapsed+=dt;
   if(phase==='walk'&&dest){const p=Math.min(1,elapsed/duration);x=lerp(from[0],dest.x,ease(p));y=lerp(from[1],dest.y,ease(p));draw(elapsed*1.65);if(p>=1)perform()}
   else if(phase==='exercise'){draw(Math.min(1,elapsed/duration));if(elapsed>=duration){if(dest?.id==='roam'||action==='skin')go(list[nextIndex]);else if(++completed%2===0||list.length===1)roam();else go(list[nextIndex])}}
   else go(list[0]);
   schedule();
  }
  function running(){return !disposed&&scene.isConnected&&actor&&visible&&!doc.hidden&&!media.matches}
  function schedule(){if(!frame&&running())frame=W.requestAnimationFrame(step)}
  function stop(){if(frame)W.cancelAnimationFrame(frame);frame=0;last=0}
  const cleanup=[];
  const onClick=e=>{const pet=e.target.closest?.('[data-hq-pet]');if(pet&&scene.contains(pet)){e.preventDefault();e.stopPropagation();replay();return}const b=e.target.closest?.('[data-hq-station]');if(!b||!scene.contains(b))return;const s=list.find(v=>v.id===b.dataset.hqStation);if(!s)return;e.preventDefault();e.stopPropagation();go(s,true)};
  const onKey=e=>{if(e.key==='Enter'||e.key===' '){if(e.target.matches('[data-hq-station],[data-hq-pet]'))onClick(e)}};
  cleanup.push(listen(scene,'click',onClick),listen(scene,'keydown',onKey));
  cleanup.push(listen(doc,'visibilitychange',()=>{if(doc.hidden)stop();else schedule()}));
  cleanup.push(listen(media,'change',()=>{if(media.matches){stop();if(dest){x=dest.x;y=dest.y;perform();draw(.5)}}else schedule()}));
  const observer=typeof W.IntersectionObserver==='function'?new W.IntersectionObserver(entries=>{visible=!!entries[0]?.isIntersecting;if(visible)schedule();else stop()},{threshold:.03}):null;
  if(observer)observer.observe(scene);else visible=true;
  const controller={scene,replay,dispose(){disposed=true;stop();observer?.disconnect();cleanup.forEach(fn=>fn());actor?.outer.remove();scene.removeAttribute('data-hq-ready')}};
  active=controller;
  const fallback=()=>{if(!disposed&&scene.isConnected){scene.dataset.hqFallback='true';}};
  Promise.resolve(W.UNVRSLWardrobe?.image(who,'normal',look)).then(url=>{
   if(disposed||!scene.isConnected)return;if(!url)return fallback();
   try{const source=new W.DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',')+1)),'image/svg+xml');actor=rig(svg,source,who,look);if(!actor)return fallback();
    scene.dataset.hqReady='true';actor.draw(x,y,pose('walk',0,who));if(dest){draw(media.matches ? .5 : 0);schedule()}else go(list[0])
   }catch(_){fallback()}
  }).catch(fallback);
  return controller;
 }
 return {available,actions,pose,bodyPoint,pathBetween,hitAreas,mount,replay:()=>active?.replay()||false,stop:()=>{active?.dispose();active=null}};
});
