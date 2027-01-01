'use strict';
// Living HQ is a cosmetic projection of the earned room level. No storage,
// workout, entitlement, XP, or network writes. Original wardrobe body art;
// rubber-hose limbs are articulated independently at fixed world contacts.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLGymLife=api})(typeof window==='undefined'?null:window, W=>{
 const NS='http://www.w3.org/2000/svg', scale=.135, pivot=[250,235], tau=Math.PI*2;
 // Same coordinates drive the equipment drawing and the rig. The old
 // barbell rack was visually incompatible with the hanging animation.
 const rack={x:80,y:126,grips:[[120,-34],[384,-34]]};
 const project=(x,y,p)=>[x+scale*(p[0]-250),y+scale*(p[1]-460)];
 const rackGrips=()=>rack.grips.map(p=>project(rack.x,rack.y,p));
 // A horizontal beam shares its geometry with the rig and floor contacts.
 function rackGeometry(){
  const [a,b]=rackGrips(),slope=(b[1]-a[1])/(b[0]-a[0]),line=x=>a[1]+(x-a[0])*slope;
  const posts=[a[0]-10,b[0]+10].map(x=>({x,top:line(x),foot:line(x)+63.98}));
  return {a,b,slope,line,posts};
 }
 const equipmentKits={
  'garage-main':['brace','trestle','iron'],
  'iron-main':['power','pedestal','hex'],
  'iron-free':['bolt','rail','iron'],
  'street-main':['tube','concrete','bumper'],
  'box-main':['corner','rail','vinyl'],
  'box-strength':['corner','trestle','hex'],
  'underground-main':['bolt','pedestal','bumper'],
  'underground-tunnel':['rib','concrete','iron'],
  'recovery-main':['tube','wood','vinyl'],
  'recovery-studio':['rib','wood','vinyl'],
  'lab-main':['light','pedestal','collar'],
  'lab-performance':['power','rail','collar'],
  'roof-main':['light','concrete','hex'],
  'beach-main':['tube','wood','bumper'],
  'beach-deck':['rib','trestle','vinyl'],
  'mountain-main':['brace','wood','collar'],
  'mountain-lodge':['bolt','wood','iron'],
  'olympus-main':['rib','pedestal','iron'],
  'olympus-gallery':['tube','rail','collar'],
  'arena-main':['power','trestle','bumper'],
  'arena-warmup':['light','rail','hex'],
  'arena-trophies':['corner','pedestal','hex']
 };
 const kitFor=plan=>equipmentKits[plan?.roomId+'-'+plan?.id]||equipmentKits['garage-main'];
 function pullupArt(plan){
  const {a,b,line,posts}=rackGeometry(),[l,r]=posts,[frame]=kitFor(plan),accent=plan?.accent||'#7d8184',f=n=>Math.round(n*100)/100,xy=(x,y)=>f(x)+' '+f(y);
  const plate=({x,foot:y})=>'<g><ellipse cx="'+f(x+2)+'" cy="'+f(y+2)+'" rx="12" ry="5" fill="#222" opacity=".14"/><path d="M'+xy(x-10,y+1)+'L'+xy(x+3,y-3)+'L'+xy(x+12,y+1)+'L'+xy(x-2,y+5)+'Z" fill="#44484b" stroke="#26292b" stroke-width=".8"/><path d="M'+xy(x-9,y)+'L'+xy(x+3,y-4)+'L'+xy(x+11,y)+'L'+xy(x-2,y+4)+'Z" fill="#777b7e" stroke="#484b4d" stroke-width=".65"/><circle cx="'+f(x-6)+'" cy="'+f(y)+'" r=".8" fill="#d0d1d2"/><circle cx="'+f(x+7)+'" cy="'+f(y)+'" r=".8" fill="#d0d1d2"/></g>';
  const post=({x,top:y,foot})=>{
   const edge=x+(x===l.x?-1:1)*5,span=foot-y;
   const details={
    brace:'<path d="M'+xy(x,foot-19)+'L'+xy(edge,foot)+'" stroke-width="2.4"/>',
    power:'<path d="M'+xy(edge,y+6)+'V'+f(foot)+'M'+xy(edge,foot)+'h'+(edge>x?-5:5)+'" stroke-width="3"/>',
    bolt:'<path d="M'+xy(x,y+8)+'V'+f(foot-6)+'" stroke-width="1.7" stroke-dasharray=".5 3.8"/>',
    tube:'<path d="M'+xy(x,foot-15)+'V'+f(foot)+'" stroke-width="8"/>',
    corner:'<path d="M'+xy(x,y+9)+'V'+f(y+28)+'" stroke-width="8"/>',
    rib:'<path d="M'+xy(edge,foot)+'L'+xy(x,y+span*.46)+'" stroke-width="3.5"/>',
    light:'<path d="M'+xy(x,y+span*.38)+'V'+f(foot-7)+'" stroke-width="2.2"/>'
   };
   return '<path d="M'+xy(x,y)+'V'+f(foot)+'" stroke="#25282a" stroke-width="'+(frame==='tube'?5:6)+'"/><g stroke="'+accent+'" fill="none">'+details[frame]+'</g>';
  };
  const bar=(x1,x2,color,width,offset=0)=>'<path d="M'+xy(x1,line(x1)+offset)+'L'+xy(x2,line(x2)+offset)+'" stroke="'+color+'" stroke-width="'+width+'"/>';
  return '<g data-hq-equipment="pullup-bar" data-hq-depth="'+f(Math.max(l.foot,r.foot))+'" stroke-linecap="round" stroke-linejoin="round">'+plate(r)+post(r)+plate(l)+post(l)+bar(l.x-2,r.x+2,'#242729',5.2)+bar(l.x-1,r.x+1,'#a4a8aa',.9,-1.2)+[a,b].map(([x])=>bar(x-6.5,x+6.5,'#515558',5.4)+[-4,0,4].map(dx=>'<path d="M'+xy(x+dx,line(x+dx)-1.4)+'v2.8" stroke="#a5a8aa" stroke-width=".65"/>').join('')).join('')+'</g>';
 }
 function benchArt(plan){
  const [,stand]=kitFor(plan),accent=plan?.accent||'#777a7b';
  const support={
   trestle:'M129 139l-6 17m47-26 3 16m-55 10 14 4m34-15 12 3',
   pedestal:'M151 139v15m-11 3 10-5 17 1',
   rail:'M123 141l-3 13 10 5 43-12 3-15',
   concrete:'M124 143l-3 12 12 3 4-9m30-13v9l11 3 1-10',
   wood:'M125 142v13m11-9v11m28-25v12m12-15v14m-45 12 40-11'
  };
  return '<g data-hq-equipment="bench" data-hq-depth="155"><ellipse cx="153" cy="155" rx="40" ry="4" fill="#111a1a" opacity=".6"/><path d="'+support[stand]+'" fill="none" stroke="'+(stand==='wood'?'#9b7352':'#8f9e98')+'" stroke-width="'+(stand==='concrete'?6:4)+'" stroke-linejoin="round" stroke-linecap="round"/><rect x="116" y="134" width="72" height="9" rx="3" fill="'+accent+'" stroke="#182123" stroke-width="1.2"/><path d="M121 135H183" stroke="#e9d8b5" opacity=".65"/><path d="M124 140H180" stroke="#242e2d" opacity=".55"/></g>';
 }
 function weightHead(form,fill){
  const stroke=' fill="'+fill+'" stroke="#2a302e"';
  if(form==='hex')return '<path d="M-15-21 11-23 20-10 17 14 5 22-16 15-21-1Z"'+stroke+'/>';
  if(form==='vinyl')return '<rect x="-16" y="-18" width="32" height="36" rx="10"'+stroke+'/>';
  if(form==='bumper')return '<ellipse rx="20" ry="23"'+stroke+'/><ellipse rx="12" ry="15" fill="none" stroke="#e1dbc9" stroke-opacity=".6"/>';
  if(form==='collar')return '<rect x="-13" y="-23" width="26" height="46" rx="4"'+stroke+'/><path d="M-4-20V20M4-20V20" stroke="#e6eae7" stroke-opacity=".5"/>';
  return '<ellipse rx="17" ry="20"'+stroke+'/>';
 }
 function weightRackArt(plan){
  const [frame,,heads]=kitFor(plan),accent=plan?.accent||'#797f7b';
  const brace=frame==='power'||frame==='bolt'?'M222 138 263 120m-41-2 43 28':'M224 137l42 12';
  const weights=[0,1,2,3,4,5].map(i=>{
   const x=228+15*(i%3),y=109+3.8*(i%3)+13*Math.floor(i/3);
   return '<g transform="translate('+x+' '+y+')"><path d="M-5-1l10 3" stroke="#c4cac6" stroke-width="2.2"/><g transform="translate(-5 -1) scale(.17)">'+weightHead(heads,accent)+'</g><g transform="translate(5 2) scale(.17)">'+weightHead(heads,accent)+'</g></g>';
  }).join('');
  return '<g data-hq-equipment="weights" data-hq-depth="146"><ellipse cx="245" cy="143" rx="25" ry="5" fill="#222" opacity=".12"/><path d="M222 106v33m44-21v28'+brace+'" fill="none" stroke="#3d4542" stroke-width="2.5"/><path d="M220 111l49 13v5l-49-13Z M220 124l49 13v5l-49-13Z" fill="'+accent+'" stroke="#37393b" stroke-width=".8"/>'+weights+'</g>';
 }
 const baseStations=Object.freeze([{id:'water-station',level:2,name:'Кулер',x:266,y:137,hit:[267,91,23,42],actions:['water']}]);
 function waterStationArt(){return '<g data-hq-equipment="water-station" data-hq-depth="132" stroke="#5d6062" stroke-width=".9" stroke-linejoin="round"><ellipse cx="278" cy="132" rx="12" ry="4" fill="#777" opacity=".2" stroke="none"/><path d="M270 110l14 3v18l-14-3z" fill="#72777b"/><path d="M284 113l5-3v18l-5 3z" fill="#4a4e51"/><path d="M270 110l5-3 14 3-5 3z" fill="#d5d8da"/><path d="M272 93q5-4 10 2l1 11-2 4-9-2-2-5z" fill="#c6ced0"/><path d="M273 95l8 2m-9 5 10 2" stroke="#fff"/><path d="M273 115l8 2v7l-8-2z" fill="#3b3e40"/><path d="M275 117h3v2" fill="none" stroke="#efefef"/><path d="M273 126l8 2" stroke="#aeb0b2"/></g>'}
 // Seat edge and top contacts in the same scene coordinates as the bench art.
 const benchContact=([x,y])=>[250+(x-157)/scale,460+(y-151)/scale];
 const benchFeet=[[144,134],[158,134]].map(benchContact);
 const seatCenter=152;
 const dipPalms=[[175,133],[183,133]].map(benchContact);
 const inclinePalms=[[168,133],[178,133]].map(benchContact);
 const dipHeels=[[213,153],[225,155]].map(benchContact);
 const dipFootprint=[[194,149],[213,153],[228,155]];

 // The pose is drawn once from the side, then can face toward either open
 // end of the bench. The two heel contacts do not move through the rep.
 function dipSide(plan,station,obstacles){
  const preferred=station.x>=plan.width/2?-1:1;
  return [preferred,-preferred].find(side=>dipFootprint.every(([x,y])=>{
   const point=[station.x+(side<0?2*seatCenter-x:x)-157,station.y+y-151];
   return point[0]>=8&&point[0]<=plan.width-8&&point[1]<=plan.height-8&&obstacles.every(o=>o.id==='bench'||!inside(point,[o.box[0]-2,o.box[1]-2,o.box[2]+4,o.box[3]+4]));
  }));
 }

 const stableContacts=new Set(['squat','pushup','plank','shoulderTap','mountainClimber','lunge','calfRaise','balance','march','jumpingJack','sideBend','pullup','hang','scapPull','kneeRaise','dip','benchIncline','stepUp','benchSit','curl','lateralRaise','overheadPress','frontRaise','gobletSquat','shrug','row','triceps','farmerCarry','water']);
 const mouths={kettlebell:[281,291],plate:[276,277],shaker:[270,287],sneaker:[270,286]};
 const bottleTip=[0,-66];
 // Bottle mouthpiece is attached to the gripping hand and approaches the
 // actual mouth, not the eyes. After the lift it tilts upwards and holds.
 function sip(t,who){
   const u=((t%1)+1)%1,raise=u<.28?ease(u/.28):u>.72?ease((1-u)/.28):1;
   const mouth=mouths[who]||mouths.kettlebell,angle=-105*raise,rad=angle*Math.PI/180;
   const dx=-bottleTip[1]*Math.sin(rad),dy=bottleTip[1]*Math.cos(rad);
   const from=[392,324],at=[mouth[0]-dx,mouth[1]-dy];
   return {hand:[lerp(from[0],at[0],raise),lerp(from[1],at[1],raise)],angle,raise,mouth};
 }

 const stations=Object.freeze([
  {id:'mat',level:1,name:'Коврик',x:169,y:145,hit:[142,126,80,24],actions:['squat','pushup','stretch','plank','lunge','calfRaise','shoulderTap','balance','march','mountainClimber','jumpingJack','sideBend','floorSit']},
  {id:'rack',level:2,name:'Турник',x:rack.x,y:rack.y,hit:[43,38,77,101],actions:['pullup','hang','scapPull','kneeRaise']},
  {id:'bench',level:3,name:'Скамья',x:157,y:151,hit:[112,122,80,30],actions:['dip','benchIncline','stepUp','benchSit']},
  {id:'mirror',level:4,name:'Зеркало',x:249,y:125,hit:[257,63,34,31],actions:['flex','mirrorCheck','boxing','sideBend']},
  {id:'weights',level:5,name:'Стеллаж с весами',x:244,y:143,hit:[220,103,54,38],actions:['curl','lateralRaise','overheadPress','frontRaise','gobletSquat','shrug','row','triceps','farmerCarry']},
  {id:'recovery',level:6,name:'Зона восстановления',x:156,y:166,hit:[135,159,42,14],actions:['stretch','breathe','water','floorSit','nap']},
  {id:'awards',level:7,name:'Витрина наград',x:143,y:121,hit:[115,54,38,31],actions:['polish','celebrate','clap','flex']},
  {id:'sign',level:8,name:'Фирменная вывеска',x:147,y:120,hit:[113,39,41,23],actions:['salute','lookAround','dance','wave']}
 ]);
 // One set takes roughly 18–30 seconds; each repetition 4–6 seconds.
 // Rest/idle actions and walking are separate from repetitions.
 const action=(label,seconds,cycles)=>({label,seconds,cycles});
 const actions=Object.freeze({
  squat:action('Приседания',24,5),pushup:action('Отжимания',24,5),stretch:action('Растяжка',24,3),
  plank:action('Планка',24,3),lunge:action('Выпады',24,4),calfRaise:action('Подъём на носки',24,6),
  shoulderTap:action('Касания плеч',24,4),balance:action('Баланс',20,2),march:action('Шаг на месте',24,6),
  mountainClimber:action('Альпинист',24,6),jumpingJack:action('Джампинг-джек',24,5),sideBend:action('Наклоны',24,3),
  floorSit:action('Сидит',18,2),pullup:action('Подтягивания',24,4),hang:action('Вис',24,3),
  scapPull:action('Лопаточные подтягивания',24,5),kneeRaise:action('Подъёмы коленей',24,5),
  dip:action('Отжимания от скамьи',24,5),benchIncline:action('Отжимания от опоры',24,5),
  stepUp:action('Зашагивания',24,5),benchSit:action('Отдых на скамье',20,2),
  flex:action('Позирует',18,3),mirrorCheck:action('Смотрит в зеркало',18,3),boxing:action('Боксирует',24,6),
  curl:action('Сгибания с гантелями',24,5),lateralRaise:action('Разведения',24,5),overheadPress:action('Жим вверх',24,4),
  frontRaise:action('Подъёмы перед собой',24,5),gobletSquat:action('Присед с гантелью',24,5),shrug:action('Шраги',24,6),
  row:action('Тяга гантелей',24,5),triceps:action('Разгибание руки',24,5),farmerCarry:action('Марш на месте с гантелями',22,4),
  breathe:action('Восстанавливается',14,3),water:action('Пьёт воду',18,3),nap:action('Дремлет',24,4),
  polish:action('Показывает награды',18,4),celebrate:action('Радуется',18,4),clap:action('Аплодирует',16,5),
  salute:action('Любуется залом',16,3),lookAround:action('Осматривается',14,3),dance:action('Танцует',20,5),
  wave:action('Машет',16,4),idle:action('Отдыхает',9,2),skin:action('Характер героя',2.5,1),walk:action('Идёт',1,1)
 });
 const walkSpeed=32,walkCadence=1.25,restSeconds=n=>6+2*(n%3);
 const walkProgress=t=>{const p=Math.max(0,Math.min(1,t)),r=.16;return p<r?p*p/(2*r*(1-r)):p>1-r?1-(1-p)*(1-p)/(2*r*(1-r)):(p-r/2)/(1-r)};

 const anchors={
  kettlebell:{start:16,shoulders:[[157,235],[344,240]],hips:[[193,320],[306,319]]},
  plate:{start:14,shoulders:[[120,226],[368,227]],hips:[[179,335],[305,331]]},
  shaker:{start:14,shoulders:[[154,237],[347,245]],hips:[[199,335],[295,337]]},
  sneaker:{start:14,shoulders:[[154,237],[347,245]],hips:[[199,335],[295,337]]}
 };
 const available=level=>stations.filter(s=>s.level<=Math.max(1,Math.min(8,Number(level)||1))).map(s=>s.id==='mat'&&level>=3?{...s,x:199,y:151,hit:[169,140,63,24]}:s);
 const lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
 function pose(action,t,who='kettlebell',heading=[1,0]){
  const a=anchors[who]||anchors.kettlebell,q=(1-Math.cos(t*tau))/2,s=Math.sin(t*tau),f={dx:0,dy:0,angle:0,arms:[[105,300],[395,300]],feet:[[174,439],[326,439]],armBend:[[-36,-12],[36,-12]],legBend:[[-12,0],[12,0]],prop:false,blink:Math.abs((t%1)-.84)<.017};
  switch(action){
   case 'walk':{
    // A planted foot moves backwards relative to the travelling body at
    // exactly the ground speed. Only the swinging foot gains height.
    const stance=.56,stride=walkSpeed/(walkCadence*scale);
    f.feet=[174,326].map((x,i)=>{
     const phase=((t+i*.5)%1+1)%1,swing=Math.max(0,(phase-stance)/(1-stance));
     const ahead=phase<stance?stride*(stance/2-phase):stride*stance*(ease(swing)-.5);
     return [x+ahead*heading[0],439+ahead*heading[1]-36*Math.sin(Math.PI*swing)];
    });
    f.dy=-7*Math.abs(s);f.angle=2*s*heading[0];
    f.arms=[[104-28*s*heading[0],295-18*s],[396+28*s*heading[0],295+18*s]];break;
   }
   case 'squat':f.dy=61*q;f.angle=4*q;f.arms=[[122,272+23*q],[378,272+23*q]];f.legBend=[[-48*q,-18*q],[48*q,-18*q]];break;
   case 'pushup':{
     f.dx=-8-13*q;f.dy=49+43*q;f.angle=-85;f.profile=true;f.flatHands=true;f.palmFacing=-1;f.arms=[[169,429],[206,444]];f.feet=[[421,419],[461,434]];f.armBend=[[30,0],[40,0]];f.legBend=[[0,0],[0,0]];f.armLengths=[77,98];f.profileFeet=true;
     // In profile the far and near shoulders/hips project close together.
     f.anchors={shoulders:[[234,176],[278,176]],hips:[[218,325],[260,333]]};break;
   }
   case 'plank':return {...pose('pushup',0,who),dy:49+2*q};
   case 'shoulderTap':{
    const p=pose('plank',t,who),amount=ease(Math.abs(s)),moving=s>=0?0:1;
    p.angle=-85+2*s;
    const shoulder=bodyPoint(p.anchors.shoulders[1-moving],p);
    p.arms=p.arms.map((hand,i)=>i===moving?hand.map((v,k)=>lerp(v,shoulder[k],amount)):hand);
    p.flatHandsBySide=[moving!==0||amount<.035,moving!==1||amount<.035];
    p.armBend=[[35,12],[35,12]];
    return p;
   }
   case 'mountainClimber':{
    const p=pose('plank',t,who),amount=ease(Math.abs(s)),moving=s>=0?0:1;
    p.feet=p.feet.map(([x,y],i)=>i===moving?[x-125*amount,y-45*amount]:[x,y]);
    p.legBend=[[-10,-32*Math.max(0,s)],[-10,-32*Math.max(0,-s)]];
    p.frontLegs=[moving===0&&amount>.15,moving===1&&amount>.15];
    return p;
   }
   case 'lunge':{
    const phase=Math.abs(s),step=ease(Math.min(1,phase*2)),lower=ease(Math.max(0,phase*2-1)),lead=s>=0?0:1;
    const reach=Math.sin(Math.PI*step);
    f.dx=-22*step;f.dy=53*lower;f.angle=-6*lower;f.profile=true;f.profileFeet=true;
    f.feet=[[174,439],[326,446]].map(([x,y],j)=>[x+(j===lead?-65:27)*step,y-(j===lead?75*reach:0)]);
    f.legBend=[[-48*lower,-8],[-48*lower,-8]];
    f.arms=[[130,265],[370,265]];break;
   }
   case 'calfRaise':{
    // Rotate around the wide end of each shoe, leaving the toes on the mat.
    const degrees=17*q,angle=degrees*Math.PI/180;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    f.dy=-30*q;f.feet=[[174-27*(1-cos),439-27*sin],[326+27*(1-cos),439-27*sin]];
    f.footTilt=[-degrees,degrees];f.arms=[[130,325],[370,325]];break;
   }
   case 'balance':f.angle=6*s;f.dx=-16*s;f.feet=[[174+35*Math.max(0,s),439-100*Math.max(0,s)],[326-35*Math.max(0,-s),439-100*Math.max(0,-s)]];f.arms=[[62,235],[438,235]];f.legBend=[[-22,10],[22,10]];break;
   case 'march':f.dy=-6*Math.abs(s);f.feet=[[172,439-94*Math.max(0,s)],[328,439-94*Math.max(0,-s)]];f.arms=[[100,285-38*Math.max(0,-s)],[400,285-38*Math.max(0,s)]];break;
   case 'jumpingJack':f.dy=-35*Math.sin(Math.PI*q);f.feet=[[174-55*q,439+f.dy],[326+55*q,439+f.dy]];f.arms=[[105-25*q,300-260*q],[395+25*q,300-260*q]];f.armBend=[[-28,8],[28,8]];break;
   case 'sideBend':f.angle=13*s;f.dx=10*s;f.arms=s>=0?[[110,293],[390-53*Math.abs(s),90]]:[[110+53*Math.abs(s),90],[390,293]];break;
   case 'floorSit':f.dy=74+3*q;f.feet=[[122,440],[378,440]];f.legBend=[[-35,-22],[35,-22]];f.arms=[[139,365],[361,365]];break;
   case 'pullup':f.dy=-62-295*q;f.angle=-8;f.grip=true;f.armLengths=[101,124];f.arms=rack.grips.map(p=>[...p]);f.feet=[[181,429+f.dy],[320,429+f.dy]];f.armBend=[[-80,60],[80,60]];break;
   case 'hang':f.dy=-62+3*q;f.angle=-8;f.grip=true;f.armLengths=[101,124];f.dx=4*s;f.arms=rack.grips.map(p=>[...p]);f.feet=[[184,367],[317,367]];f.armBend=[[-80,60],[80,60]];break;
   case 'scapPull':f.dy=-62-22*q;f.angle=-8;f.grip=true;f.armLengths=[101,124];f.arms=rack.grips.map(p=>[...p]);f.feet=[[181,367-22*q],[320,367-22*q]];f.armBend=[[-80,60],[80,60]];break;
   case 'kneeRaise':f.dy=-62;f.angle=-8;f.grip=true;f.armLengths=[101,124];f.arms=rack.grips.map(p=>[...p]);f.feet=[[184-20*q,367-48*q],[316+20*q,367-48*q]];f.legJoints=[[184-22*q,307-84*q],[316+22*q,307-84*q]];f.frontLegs=[q>.15,q>.15];f.armBend=[[-80,60],[80,60]];f.foreFeet=true;f.footTilt=[-12*q,12*q];break;
   case 'dip':{
    f.dx=283;f.dy=-13+70*q;f.angle=-4;
    f.arms=dipPalms;f.feet=dipHeels;f.profileFeet=true;f.feetFacing=1;
    f.armBend=[[-58,-5],[-49,-3]];f.legBend=[[-18,-15],[-14,-20]];
    f.flatHands=true;f.palmFacing=1;f.profile=true;f.profileForward=true;
    f.anchors={shoulders:[[209,210],[266,211]],hips:[[222,337],[270,341]]};
    f.armLengths=[112,105];
    break;
   }
   case 'benchIncline':{
    const p=pose('pushup',t,who);
    p.angle=-67;p.dx=185-20*q;p.dy=-8+42*q;
    p.arms=inclinePalms;p.feet=dipHeels;p.armLengths=[98,111];
    return p;
   }
   case 'stepUp':{
    const lift=ease(Math.min(1,q*2)),follow=ease(Math.max(0,2*q-1));
    const ground=[[188,460],[320,460]],lead=Math.floor(t)%2;
    f.feet=ground.map(([x,y],j)=>{
     const amt=j===lead?lift:follow,[tx,ty]=benchFeet[j];
     return [lerp(x,tx,amt),lerp(y,ty,amt)-28*Math.sin(Math.PI*amt)];
    });
    f.dx=-32*follow;f.dy=-35*lift-100*follow;
    f.arms=[[120,285-25*lift],[380,285+15*lift]];
    f.legBend=lead?[[22,-12],[-38*(1-follow),-10]]:[[-38*(1-follow),-10],[22,-12]];break;
   }
   case 'benchSit':f.dy=55+3*q;f.dx=10;f.feet=[[159,439],[345,439]];f.legBend=[[18,-20],[-18,-20]];f.arms=[[175,351],[334,351]];break;
   case 'curl':{f.armJoints=a.shoulders.map(([x,y],j)=>[x+(j?13:-13),y+75]);const angle=(15+145*q)*Math.PI/180;f.arms=f.armJoints.map(([x,y],j)=>[x+(j?1:-1)*77*Math.sin(angle),y+77*Math.cos(angle)]);f.prop=true;f.propAngles=[-25*q,25*q];break;}
   case 'lateralRaise':f.arms=a.shoulders.map(([x,y],j)=>[x+(j?1:-1)*145*Math.sin(.22+1.35*q),y+145*Math.cos(.22+1.35*q)]);f.armBend=[[-15,8],[15,8]];f.prop=true;break;
   case 'overheadPress':f.dy=-5*q;f.arms=[[122,194-140*q],[378,194-140*q]];f.armBend=[[-44*(1-q),20],[44*(1-q),20]];f.prop=true;break;
   case 'frontRaise':{
    f.profile=true;
    f.anchors={...a,shoulders:[[229,a.shoulders[0][1]],[268,a.shoulders[1][1]+12]]};
    const raise=.12+1.43*q;
    f.arms=f.anchors.shoulders.map((shoulder,i)=>{
     const [x,y]=bodyPoint(shoulder,f);
     return [x-147*Math.sin(raise),y+147*Math.cos(raise)+i*8];
    });
    f.armBend=[[0,-9],[0,-9]];f.armLengths=[78,78];f.prop=true;break;
   }
   case 'gobletSquat':f.dy=55*q;f.arms=[[215,255+55*q],[285,255+55*q]];f.armBend=[[-68,30],[68,30]];f.legBend=[[-45*q,-18*q],[45*q,-18*q]];f.goblet=true;break;
   case 'shrug':f.dy=-12*q;f.arms=[[103,333-12*q],[397,333-12*q]];f.prop=true;break;
   case 'row':f.angle=-39;f.dx=-14;f.dy=15;f.arms=[[125+25*q,398-96*q],[211+25*q,381-96*q]];f.armBend=[[70,-24],[70,-24]];f.legBend=[[-25,-10],[20,-10]];f.profile=true;f.anchors={shoulders:[[225,190],[275,190]],hips:[[220,326],[270,326]]};f.armLengths=[88,88];f.prop=true;break;
   case 'triceps':{
    f.profile=true;f.anchors={...a,shoulders:[[227,a.shoulders[0][1]],[275,a.shoulders[1][1]]]};
    const [x,y]=bodyPoint(f.anchors.shoulders[1],f),elbow=[x+7,y-96];
    const angle=.50+2.45*q;
    f.arms=[[175,330],[elbow[0]+85*Math.sin(angle),elbow[1]+85*Math.cos(angle)]];
    f.armJoints=[[192,287],elbow];f.prop=[false,true];break;
   }
   case 'farmerCarry':f.dy=-5*Math.abs(s);f.feet=[[174+23*s,439-16*Math.max(0,s)],[326-23*s,439-16*Math.max(0,-s)]];f.arms=[[103,342],[397,342]];f.prop=true;break;
   case 'flex':f.arms=[[77,175-24*q],[423,175-24*q]];f.armBend=[[-39,35],[39,35]];f.angle=2*s;break;
   case 'mirrorCheck':f.dx=10*s;f.angle=6*s;f.arms=[[104,300],[342-85*q,174+15*q]];f.armBend=[[-20,4],[40,20]];break;
   case 'boxing':{
    f.profile=true;f.dx=-16*Math.abs(s);f.angle=-5;
    f.anchors={...a,shoulders:[[225,217],[273,226]]};
    f.arms=[[172-116*Math.max(0,s),210],[196-134*Math.max(0,-s),218]];
    f.armBend=[[-15,35],[-11,41]];f.feet=[[149,439],[351,439]];
    break;
   }
   case 'stretch':f.angle=9*s;f.dy=7*q;f.arms=[[80,84+58*q],[420,84+58*(1-q)]];f.armBend=[[-22,0],[22,0]];break;
   case 'breathe':f.dy=-9*q;f.arms=[[126,322-14*q],[374,322-14*q]];break;
   case 'salute':f.arms=[[101,303],[407,108+22*s]];f.armBend=[[-25,12],[25,25]];break;
   case 'water':{const v=sip(t,who);f.arms=[[118,303],v.hand];f.armBend=[[-22,8],[28+22*v.raise,8+32*v.raise]];f.bottle=true;f.bottleAngle=v.angle;break;}
   case 'nap':f.angle=10;f.dy=76+3*q;f.feet=[[132,438],[372,438]];f.legBend=[[-30,-20],[30,-20]];f.arms=[[123,352],[364,352]];f.sleep=true;break;
   case 'polish':f.angle=3*s;f.arms=[[108,298],[384+39*q,178-50*q]];f.armBend=[[-15,0],[20,18]];f.pointHand=true;break;
   case 'celebrate':f.dy=-35*q;f.arms=[[88,112],[412,112]];f.feet=[[174-12*q,439-28*q],[326+12*q,439-28*q]];break;
   case 'clap':f.arms=[[105+114*q,263],[395-114*q,263]];f.armBend=[[-35,26],[35,26]];break;
   case 'lookAround':f.angle=5*s;f.dx=8*s;f.arms=[[113,308],[387,308]];break;
   case 'dance':f.angle=7*s;f.dx=15*s;f.dy=-8*Math.abs(s);f.arms=[[95,215-35*s],[405,215+35*s]];f.feet=[[174+35*s,439-15*Math.max(0,s)],[326+35*s,439-15*Math.max(0,-s)]];break;
   case 'wave':f.arms=[[121,312],[392+18*s,113+10*q]];f.armBend=[[-18,6],[24,28]];f.waveHand=true;break;
   case 'idle':f.dy=-4*q;f.angle=1.5*s;f.arms=[[126,321],[374,321]];break;
   case 'skin':f.arms=[[110,245],[395,165+22*s]];f.angle=3*s;f.dy=-7*q;break;
  }
  f.anchors=f.anchors||a;
  if(f.grip){
   // A controlled pull: elbows start beneath wrists and track down/out,
   // keeping both forearms visibly connected to the bar. No arm crosses face.
   const pull=action==='pullup'?q:0;
   f.armJoints=f.arms.map(([x,y],j)=>[x+(j?1:-1)*(11+43*pull),y+(j?121:97)-(j?37:30)*pull]);
  }
  return f;
 }
 // Blend only between activities; repetition trajectories remain exact.
 function blendPose(from,to,t){
  if(!from||t>=1)return to;
  const n=ease(Math.max(0,Math.min(1,t))),mix=(a,b)=>a.map((v,i)=>Array.isArray(v)?mix(v,b[i]):lerp(v,b[i],n));
  const f={...(n<.5?from:to),grip:!!to.grip};
  for(const k of ['dx','dy','angle','worldDx'])f[k]=lerp(from[k]||0,to[k]||0,n);
  for(const k of ['arms','feet','armBend','legBend'])f[k]=mix(from[k],to[k]);
  f.anchors={...to.anchors,shoulders:mix(from.anchors.shoulders,to.anchors.shoulders),hips:mix(from.anchors.hips,to.anchors.hips)};
  if(from.armJoints||to.armJoints){const j=p=>p.armJoints||p.arms.map((hand,i)=>jointPoint(bodyPoint(p.anchors.shoulders[i],p),hand,p.armBend[i],p.armLengths?.[i]));f.armJoints=mix(j(from),j(to));}
  return f;
 }
 function bodyPoint(p,f){
  const c=Math.cos(f.angle*Math.PI/180),s=Math.sin(f.angle*Math.PI/180),x=(p[0]-pivot[0])*(f.profile ? .78 : 1),y=p[1]-pivot[1];
  return[pivot[0]+x*c-y*s+f.dx,pivot[1]+x*s+y*c+f.dy];
 }
 function pathBetween(start,end,bend){const mid=[(start[0]+end[0])/2+bend[0],(start[1]+end[1])/2+bend[1]];return 'M'+start.join(' ')+' Q'+mid.join(' ')+' '+end.join(' ')}
 // Two-segment limb solver. Preserve contact and bend in the requested
 // anatomical direction; reaching past the available length straightens the limb.
 function jointPoint(start,end,bend,length){
  const dx=end[0]-start[0],dy=end[1]-start[1],d=Math.hypot(dx,dy),mx=(start[0]+end[0])/2,my=(start[1]+end[1])/2;
  if(d<1e-6)return [mx+bend[0],my+bend[1]];
  const nx=-dy/d,ny=dx/d,sign=nx*bend[0]+ny*bend[1]>=0?1:-1,h=length?Math.sqrt(Math.max(0,length*length-d*d/4)):Math.min(d*.45,Math.abs(nx*bend[0]+ny*bend[1]));
  return [mx+nx*h*sign,my+ny*h*sign];
 }
 function jointPath(start,end,joint){
  const a=joint.map((v,i)=>lerp(v,start[i],.13)),b=joint.map((v,i)=>lerp(v,end[i],.13));
  return 'M'+start.join(' ')+'L'+a.join(' ')+'Q'+joint.join(' ')+' '+b.join(' ')+'L'+end.join(' ');
 }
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
   if(n.getAttribute('data-gear-slot')==='eyes'||cfg.strip(n)||cfg.paths.some(prefix=>d.startsWith(prefix)))n.remove();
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
  const outward=face.cloneNode(true);
  outward.setAttribute('data-hq-profile-face','forward');
  outward.setAttribute('transform','translate('+(500-x)+' '+y+') scale(-1 1)');
  outward.setAttribute('display','none');
  copy.append(outward);
  return copy;
 }
 function rig(svg,source,who,look,plan){
  const doc=svg.ownerDocument,original=source.documentElement.children[0],a=anchors[who];if(!original||!a||original.children.length<a.start+1)return null;
  const outer=el(doc,'g',{'data-hq-rig':who,'pointer-events':'none'},svg);
  const shadow=el(doc,'ellipse',{cx:0,cy:0,rx:25,ry:4,fill:'#000',opacity:'.12'},outer);
  const model=el(doc,'g',{'data-hq-model':'true'},outer);
  const group=el(doc,'g',{stroke:'#161616','stroke-width':8,'stroke-linecap':'round','stroke-linejoin':'round',fill:'#fff'},model);
  const makeLimb=()=>{const base=el(doc,'path',{fill:'none','stroke-width':23},group),inside=el(doc,'path',{fill:'none',stroke:'#fff','stroke-width':10},group);return{base,inside}};
  const legs=[makeLimb(),makeLimb()],arms=[makeLimb(),makeLimb()];
  const shoes=[3,7].map((i,j)=>{const item=doc.importNode(original.children[i],true);item.setAttribute('transform','translate(0 0) scale('+(j?1:-1)+' 1)');const holder=el(doc,'g',{'data-hq-shoe':j},group);holder.append(item);return holder});
  const profileShoes=[0,1].map(j=>{const h=el(doc,'g',{'data-hq-profile-shoe':j,visibility:'hidden'},group);el(doc,'path',{d:'M-32 0Q-39-3-31-13L-20-20L-10-47L18-39L5-12Q1 2-13 7H-29Q-36 6-32 0Z','stroke-width':6},h);el(doc,'path',{d:'M-30 3L-13 2 2-14M-19-24L5-18M-16-33L8-26','stroke-width':3.5,fill:'none'},h);return h});
  const body=doc.importNode(original,true);
  [...body.children].slice(0,a.start).forEach(n=>n.remove());
  // Kettlebell normal pose uses directly drawn hands and two wardrobe fallback
  // wrist overlays. Move these overlays to the replacement gloves instead.
  const wristSource=original.querySelector('[data-gear-slot="wrist"]')||(who==='kettlebell'?[...body.children].find(n=>/^translate\(101 173\)/.test(n.getAttribute('transform')||'')):[...original.children].slice(8,a.start).flatMap(n=>[...n.children]).find(n=>n.getAttribute('transform')==='translate(0 7)'));
  const wrist=wristSource?doc.importNode(wristSource,true):null;
  if(wrist&&who==='kettlebell')[...body.children].filter(n=>/^translate\((101 173|421 174)\)/.test(n.getAttribute('transform')||'')).forEach(n=>n.remove());
  const torso=el(doc,'g',{'data-hq-torso':'true'},group),front=el(doc,'g',{'data-hq-front':'true'},torso),profile=el(doc,'g',{'data-hq-side':'true',display:'none',transform:'translate(250 235) scale(.78 1) translate(-250 -235)'},torso);front.append(body);profile.append(sideBody(doc,body,who,look));
  const outward=profile.querySelector('[data-hq-profile-face="forward"]'),downward=profile.querySelector('[data-hq-profile-face="downward"]');
  const lids=el(doc,'g',{'data-hq-lids':'true',visibility:'hidden',stroke:'#161616','stroke-width':5,'stroke-linecap':'round'},front);
  const eyelids={kettlebell:[[209,241,29,35],[280,241,29,35]],plate:[[195,222,27,32],[285,222,27,32]],shaker:[[210,232,24,31],[271,232,24,31]],sneaker:[[211,246,24,24],[277,246,24,24]]}[who];
  for(const [cx,cy,rx,ry] of eyelids){el(doc,'ellipse',{cx,cy,rx,ry,fill:'#fff',stroke:'none'},lids);el(doc,'path',{d:'M'+(cx-rx*.65)+' '+cy+' Q'+cx+' '+(cy+10)+' '+(cx+rx*.65)+' '+cy,fill:'none'},lids)}
  const foreLegs=[makeLimb(),makeLimb()];
  const foreShoes=shoes.map((shoe,j)=>{const copy=shoe.cloneNode(true);copy.setAttribute('data-hq-fore-shoe',j);copy.setAttribute('visibility','hidden');group.append(copy);return copy});
  const allowsLids=(W.UNVRSLWardrobe?.resolve(look,who)?.eyes||'none')==='none';
  // Occlusion: the middle of the real steel beam must remain in front of
  // the torso but behind the two closed hands. The outer spans stay on the rack.
  const beam=el(doc,'g',{'data-hq-grip-beam':'true',visibility:'hidden','stroke-linecap':'round'},group);
  const [ga,gb]=rack.grips,beamPath='M'+ga.join(' ')+'L'+gb.join(' ');
  el(doc,'path',{d:beamPath,stroke:'#242729','stroke-width':38.52,fill:'none'},beam);
  el(doc,'path',{d:beamPath,transform:'translate(0 -8.89)',stroke:'#a4a8aa','stroke-width':6.67,fill:'none'},beam);
  const gloves=[0,1].map(j=>{
   const holder=el(doc,'g',{'data-hq-glove':j},group),hand=el(doc,'g',{transform:'scale('+(j?-1:1)+' 1)'},holder);
   el(doc,'path',{d:'M-23 13 Q-33 0 -24 -11 Q-19 -18 -11 -15 Q-6 -26 4 -20 Q14 -25 19 -15 Q30 -16 35 -5 Q42 13 27 24 Q11 36 -8 29 Z'},hand);
   el(doc,'path',{d:'M-17 1 Q-7 6 1 -5 M-6 10 L17 13 M-3 21 L19 22','stroke-width':4,fill:'none'},hand);
   
   const palm=el(doc,'g',{'data-hq-palm':j,visibility:'hidden'},holder);
   el(doc,'path',{d:'M-9-13Q5-15 13-6L15 5Q15 12 6 13H-38Q-48 12-48 5Q-48-2-39-3L-19-4Q-24-9-17-12Z','stroke-width':6},palm);
   el(doc,'path',{d:'M-42 5H-24M-40 9H-24M-17-4Q-9-2-7 6',fill:'none','stroke-width':3.5},palm);
   const wave=el(doc,'g',{'data-hq-wave':j,visibility:'hidden'},holder);
   el(doc,'path',{d:'M-16 15Q-27 4-23-8Q-21-14-14-8L-11-3L-12-27Q-12-35-5-35Q2-35 2-27L2-12L10-28Q16-34 21-28L16-10L26-19Q33-24 36-16Q39-10 29-1L22 15Q17 28 1 28Z','stroke-width':6},wave);
   const grip=el(doc,'g',{'data-hq-grip':j,visibility:'hidden'},holder);el(doc,'path',{d:'M-24 4Q-29-12-18-22Q-9-27-4-17Q3-29 11-21Q21-27 26-14L26 10Q19 27 3 26Q-19 25-24 4Z','stroke-width':6},grip);el(doc,'path',{d:'M-13-17V2M-3-19V2M9-20V1M20-15V3M-18 10Q-3 15 10 8',fill:'none','stroke-width':3.5},grip);const cuff=el(doc,'g',{'data-hq-cuff':j},holder);if(wrist){const item=wrist.cloneNode(true);item.setAttribute('transform','translate(0 0)');cuff.append(item)}return {holder,hand,palm,wave,grip,cuff};
  });
  const weightForm=kitFor(plan)[2],weightColor=plan?.accent||'#777';
  const weights=[0,1].map(j=>{const g=el(doc,'g',{'data-hq-weight':j,visibility:'hidden'},group);el(doc,'path',{d:'M-46 0H46',stroke:'#303030','stroke-width':11},g);for(const x of [-37,37])el(doc,'g',{transform:'translate('+x+' 0)','stroke-width':4},g).innerHTML=weightHead(weightForm,weightColor);return g});
  weights.forEach((g,j)=>group.insertBefore(g,gloves[j].holder));
  const goblet=el(doc,'g',{'data-hq-goblet':'true',visibility:'hidden'},group);
  el(doc,'path',{d:'M0-28V34',stroke:'#343b39','stroke-width':15},goblet);
  for(const y of [-33,31])el(doc,'ellipse',{cx:0,cy:y,rx:37,ry:15,fill:weightColor,'stroke-width':5},goblet);
  group.insertBefore(goblet,gloves[0].holder);
  const bottle=el(doc,'g',{'data-hq-bottle':'true',visibility:'hidden'},group);
  el(doc,'path',{d:'M-10 -65H10V-49L22-36V46Q22 57 11 57H-11Q-22 57-22 46V-36L-10-49Z',fill:'#e5e9eb','stroke-width':4.5},bottle);
  el(doc,'path',{d:'M-19 0Q0-8 19 0V46Q19 53 10 54H-10Q-19 53-19 46Z',fill:'#aebbc0',stroke:'none'},bottle);
  el(doc,'ellipse',{cx:0,cy:-65,rx:10,ry:3,fill:'#fff','stroke-width':3},bottle);
  el(doc,'path',{d:'M-14-31V-15M-14 23v17',stroke:'#fff','stroke-width':3,fill:'none'},bottle);
  // Place the bottle behind the gripping glove, not in front of its fingers.
  group.insertBefore(bottle,gloves[1].holder);
  const sleep=el(doc,'g',{'data-hq-sleep':'true',visibility:'hidden',fill:'#555',stroke:'none'},group);el(doc,'text',{x:367,y:96,'font-family':'sans-serif','font-size':36,'font-weight':800},sleep).textContent='z';el(doc,'text',{x:402,y:65,'font-family':'sans-serif','font-size':45,'font-weight':800},sleep).textContent='z';
  const line=(l,d)=>{l.base.setAttribute('d',d);l.inside.setAttribute('d',d)};
  const pet=el(doc,'ellipse',{'data-hq-pet':'true',role:'button',tabindex:'0','aria-label':'Показать позу героя',cx:0,cy:-36,rx:25,ry:28,fill:'transparent',stroke:'transparent','pointer-events':'all'},svg);
  return {outer,shadow,model,torso,shoes,gloves,weights,pet,draw(x,y,f,skinTransform='',side=1){
   const origin=x+(f.worldDx||0),mirror=side<0;
   const reflection=mirror?' translate('+2*(seatCenter-157)+' 0) scale(-1 1)':'';
   outer.setAttribute('transform','translate('+origin+' '+y+')'+reflection);
   const bodyOffset=f.dx*scale;
   pet.setAttribute('transform','translate('+(origin+(mirror?2*(seatCenter-157)-bodyOffset:bodyOffset))+' '+y+')');
   shadow.setAttribute('cx',f.feetFacing&&f.profileForward?bodyOffset+10:0);
   // An SVG child can override inherited visibility. Remove the entire
   // inactive face group so none of its eyes or accessories can show through.
   front.setAttribute('display',f.profile?'none':'inline');
   profile.setAttribute('display',f.profile?'inline':'none');
   outward.setAttribute('display',f.profileForward?'inline':'none');
   downward.setAttribute('display',f.profileForward?'none':'inline');
   model.setAttribute('transform','scale('+scale+') translate(-250 -460)'+skinTransform);
   torso.setAttribute('transform','translate('+f.dx+' '+f.dy+') rotate('+f.angle+' 250 235)');lids.setAttribute('visibility',allowsLids&&!f.profile&&(f.sleep||f.blink)?'visible':'hidden');
   beam.setAttribute('visibility',f.grip?'visible':'hidden');
   for(let j=0;j<2;j++){
    const foot=f.feet[j],hand=f.arms[j],start=bodyPoint(f.anchors.hips[j],f),shoulder=bodyPoint(f.anchors.shoulders[j],f);
    const floorProfile=!!f.profileFeet,ankle=[foot[0],foot[1]-(floorProfile?37:38)];
    const knee=f.legJoints?.[j]||(floorProfile?jointPoint(start,ankle,f.legBend[j],Math.max(64,Math.hypot(ankle[0]-start[0],ankle[1]-start[1])/2)):null);
    const legPath=knee?jointPath(start,ankle,knee):pathBetween(start,ankle,f.legBend[j]);
    line(legs[j],legPath);
    line(foreLegs[j],f.frontLegs?.[j]?legPath:'');
    shoes[j].setAttribute('visibility',floorProfile||f.foreFeet?'hidden':'visible');foreShoes[j].setAttribute('visibility',f.foreFeet?'visible':'hidden');profileShoes[j].setAttribute('visibility',floorProfile?'visible':'hidden');profileShoes[j].setAttribute('transform','translate('+foot.join(' ')+')'+(f.feetFacing?' scale(-1 1)':''));const shoeTransform='translate('+foot.join(' ')+')'+(f.footTilt?' rotate('+f.footTilt[j]+')':'');shoes[j].setAttribute('transform',shoeTransform);foreShoes[j].setAttribute('transform',shoeTransform);
    const elbow=f.armJoints?.[j]||jointPoint(shoulder,hand,f.armBend[j],f.armLengths?.[j]);line(arms[j],jointPath(shoulder,hand,elbow));gloves[j].holder.setAttribute('transform','translate('+hand.join(' ')+')');const flat=f.flatHandsBySide?f.flatHandsBySide[j]:f.flatHands,waving=(f.waveHand||f.pointHand)&&j===1;gloves[j].hand.setAttribute('visibility',flat||waving||f.grip?'hidden':'visible');gloves[j].palm.setAttribute('visibility',flat?'visible':'hidden');gloves[j].palm.setAttribute('transform','scale('+(f.palmFacing===1?-1:1)+' 1)');gloves[j].wave.setAttribute('visibility',waving?'visible':'hidden');gloves[j].grip.setAttribute('visibility',f.grip?'visible':'hidden');const wristAngle=Math.atan2(elbow[1]-hand[1],elbow[0]-hand[0])*180/Math.PI-90;gloves[j].cuff.setAttribute('transform','rotate('+wristAngle+') translate(0 31)');
    weights[j].setAttribute('transform','translate('+hand.join(' ')+') rotate('+(f.propAngles?.[j]||0)+')');weights[j].setAttribute('visibility',(Array.isArray(f.prop)?f.prop[j]:f.prop)?'visible':'hidden');
   }
   goblet.setAttribute('visibility',f.goblet?'visible':'hidden');
   if(f.goblet)goblet.setAttribute('transform','translate('+((f.arms[0][0]+f.arms[1][0])/2)+' '+((f.arms[0][1]+f.arms[1][1])/2)+')');
   bottle.setAttribute('visibility',f.bottle?'visible':'hidden');bottle.setAttribute('transform','translate('+f.arms[1].join(' ')+') rotate('+(f.bottleAngle||0)+')');
   sleep.setAttribute('visibility',f.sleep?'visible':'hidden');
   shadow.setAttribute('rx',f.angle<-45?'33':'25');
  }};
 }
 // The same anchor and translation are used for artwork, hit areas, obstacle footprints and rig.
 const stationKey=id=>id==='water-station'?'water':id;
 function sceneStations(level,plan,extra=[]){
  const base=[...available(level),...(level>=2?baseStations:[])];
  if(!plan)return [...base,...extra];
  return [...base.filter(s=>s.id==='water-station'||plan.equipment.includes(s.id)).map(s=>{
   const key=stationKey(s.id),[x,y]=plan.anchors[key]||[s.x,s.y],dx=x-s.x,dy=y-s.y;
   let hit=[s.hit[0]+dx,s.hit[1]+dy,s.hit[2],s.hit[3]];
   if(key==='water'&&plan.hydration)hit=plan.hydration.hit;
   if(key==='mat')hit=[x-35,y-10,70,19];
   if(plan.wall[key]){const [cx,cy]=plan.wallCenter(plan.wall[key]);hit=[cx-22,cy-16,44,32]}
   return {...s,x,y,dx,dy,hit};
  }),...extra];
 }
 function sceneObstacles(level,plan,decor=[]){
  if(!plan)return groundObstacles(level,decor);
  const list=sceneStations(level,plan);
  return [...groundObstacles(level).flatMap(o=>{const s=list.find(x=>x.id===o.id);return s?[{...o,box:o.id==='water-station'&&plan.hydration?plan.hydration.box:[o.box[0]+s.dx,o.box[1]+s.dy,o.box[2],o.box[3]]}]:[]}),...decor];
 }
 function stationHits(list){return list.map(({id,hit:[x,y,w,h],name})=>'<rect class="arcade-hq-station-hit" data-hq-station="'+id+'" data-hq-name="'+name+'" role="button" tabindex="0" aria-label="'+name+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="transparent" stroke="transparent" pointer-events="all"/>').join('')}
 // Only actual objects are clickable, no visible panels.
 function hitAreas(level,extra=[]){return stationHits([...available(level),...extra])}
 // The floor is convex. A small visibility graph lets the pet route around
 // hard equipment feet, not through them. Endpoints inside their chosen
 // station may enter/leave it; intermediate segments never cut across it.
 const floorValid=([x,y])=>{const side=Math.abs(x-156)*40/144;return x>=42&&x<=270&&y>=99+side&&y<=171-side};
 const inside=(p,b)=>p[0]>b[0]+1e-7&&p[0]<b[0]+b[2]-1e-7&&p[1]>b[1]+1e-7&&p[1]<b[1]+b[3]-1e-7;
 function crosses(a,b,r){
  let lo=0,hi=1;for(let i=0;i<2;i++){const d=b[i]-a[i],min=r[i]+1e-5,max=r[i]+r[i+2]-1e-5;
   if(Math.abs(d)<1e-9){if(a[i]<=min||a[i]>=max)return false;continue}
   const t1=(min-a[i])/d,t2=(max-a[i])/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>=hi)return false}
  return hi>0&&lo<1;
 }
 function groundObstacles(level,decor=[]){
  const blocks=[{id:'water-station',box:[266,125,24,10]}];
  if(level>=2)blocks.push(...rackGeometry().posts.map(p=>({id:'rack',box:[p.x-10,p.foot-4,22,10]})));
  if(level>=3)blocks.push({id:'bench',box:[118,133,61,23]});
  if(level>=5)blocks.push({id:'weights',box:[220,126,49,21]});
  return [...blocks,...decor];
 }
 // Art, interaction and stance are independent: working sets happen in
 // front of the rack, and a wall activity never starts inside a floor prop.
 function stationStance(station,plan,obstacles){
  const {id,x,y}=station;
  if(!plan||!['weights','mirror','awards','sign','recovery'].includes(id))return [x,y];
  const width=id==='weights'?30:22;
  const ahead=id==='weights'?24:12;
  const clear=([px,py])=>plan.floorValid([px,py])&&obstacles.every(({box:b})=>px+width<=b[0]||px-width>=b[0]+b[2]||py+3<=b[1]||py-8>=b[1]+b[3]);
  const target=[x,y+ahead];
  const spots=[target,...plan.grid.slice().sort((a,b)=>Math.hypot(a[0]-target[0],a[1]-target[1])-Math.hypot(b[0]-target[0],b[1]-target[1]))];
  const visible=spots.find(p=>p[1]>=y+ahead-3&&clear(p));
  return visible||spots.find(clear)||[x,y];
 }
 function walkRoute(from,to,obstacles=[],plan=null){
  if(Math.hypot(to[0]-from[0],to[1]-from[1])<.01)return [from,to];
  const rects=obstacles.map(o=>o.box),pts=[from,to];
  const usable=p=>(plan?plan.floorValid(p):floorValid(p))&&!rects.some(r=>inside(p,r));
  for(const [x,y,w,h] of rects)for(const p of [[x-.6,y-.6],[x+w+.6,y-.6],[x-.6,y+h+.6],[x+w+.6,y+h+.6]])if(usable(p))pts.push(p);
  // Additional edge points provide a route even when a rectangle touches a wall.
  if(plan){for(const p of plan.grid)if(usable(p))pts.push(p)}else for(let x=45;x<=270;x+=15){const side=Math.abs(x-156)*40/144;
   for(const y of [100+side,170-side,(270)/2])if(usable([x,y]))pts.push([x,y])}
  const dist=pts.map(()=>Infinity),prev=pts.map(()=>-1),done=new Set();dist[0]=0;
  const clear=(i,j)=>rects.every(r=>!crosses(pts[i],pts[j],r)||((i===0||i===1)&&inside(pts[i],r))||((j===0||j===1)&&inside(pts[j],r)));
  while(done.size<pts.length){
   let i=-1;for(let k=0;k<pts.length;k++)if(!done.has(k)&&(i<0||dist[k]<dist[i]))i=k;
   if(i<0||!Number.isFinite(dist[i])||i===1)break;done.add(i);
   for(let j=0;j<pts.length;j++)if(!done.has(j)&&clear(i,j)){
    const d=dist[i]+Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1]);if(d<dist[j]){dist[j]=d;prev[j]=i}}
  }
  if(!Number.isFinite(dist[1]))return [from];const path=[];for(let i=1;i>=0;i=prev[i]){path.push(pts[i]);if(i===0)break}return path.reverse();
 }
 const routeLength=path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);
 function routePoint(path,progress){let d=routeLength(path)*Math.max(0,Math.min(1,progress));for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l&&l)return [lerp(a[0],b[0],d/l),lerp(a[1],b[1],d/l)];d-=l}return path.at(-1)}
 function skinTransform(skin,t){
  const {frames}=skin,z=Math.max(0,Math.min(100,t*100)),i=frames.findIndex(v=>v[0]>=z);
  const r=frames[Math.max(0,i)]||frames.at(-1),l=frames[Math.max(0,i-1)];
  const k=r[0]===l[0]?0:(z-l[0])/(r[0]-l[0]),v=l.map((x,j)=>lerp(x,r[j],k));
  return ' translate(250 460) translate('+v[1]*5+' '+v[2]*5+') rotate('+v[3]+') scale('+v[4]+' '+v[5]+') translate(-250 -460)';
 }
 function arrangeDepth(svg,actor,y,station,action){
  const nodes=[...svg.querySelectorAll('[data-hq-depth]')].sort((a,b)=>Number(a.getAttribute('data-hq-depth'))-Number(b.getAttribute('data-hq-depth')));
  const hit=svg.querySelector('[data-hq-station]');
  for(const n of nodes)svg.insertBefore(n,hit);
  // During dips the body and hands are on the near side of the bench.
  const bench=['dip','benchIncline','stepUp','benchSit'].includes(action)?nodes.find(n=>n.getAttribute('data-hq-equipment')==='bench'):null;
  const depth=bench?Math.max(y,Number(bench.getAttribute('data-hq-depth'))):y;
  const ahead=nodes.find(n=>Number(n.getAttribute('data-hq-depth'))>depth&&!(station==='rack'&&n.getAttribute('data-hq-equipment')==='pullup-bar'));
  svg.insertBefore(actor,ahead||hit);
 }
 let active=null;
 const listen=(e,n,f,options)=>{e?.addEventListener?.(n,f,options);return()=>e?.removeEventListener?.(n,f,options)};
 function mount(root){
  if(!W)return null;
  active?.dispose();active=null;
  const scene=root?.querySelector('[data-hq-life]');if(!scene)return null;
  const level=Number(scene.dataset.hqLevel)||1,who=scene.dataset.hqWho,look=JSON.parse(scene.dataset.hqLook||'{}'),svg=scene.querySelector('.arcade-gym-scene'),doc=scene.ownerDocument,media=W.matchMedia('(prefers-reduced-motion: reduce)'),world=W.UNVRSLArcadeWorld,plan=world?.spacePlan?.(scene.dataset.hqRoom,scene.dataset.hqZone,JSON.parse(scene.dataset.hqPlacement||'{}')),decor=JSON.parse(scene.dataset.hqDecor||'{}'),furniture=plan?world.spaceFurniture(plan,decor):{stations:world?.stations(decor)||[],obstacles:world?.obstacles(decor)||[]},list=sceneStations(level,plan,furniture.stations);
  const selects=[...scene.querySelectorAll('[data-hq-station]')],counts={},obstacles=sceneObstacles(level,plan,furniture.obstacles);let route=[],depthKey='';
  const bench=list.find(s=>s.id==='bench');
  if(plan&&bench){
   bench.dipSide=dipSide(plan,bench,obstacles);
   if(!bench.dipSide)bench.actions=bench.actions.filter(a=>a!=='dip'&&a!=='benchIncline');
  }
  let disposed=false,visible=false,frame=0,last=0,actor=null,[x,y]=plan?.spawn||[192,151],from=[x,y],dest=null,action='walk',phase='waiting',elapsed=0,duration=1,nextIndex=0,skin=null,completed=0,roamIndex=0,resume=null,lastPose=null,blendFrom=null,blendAge=1;
  const roamSpots=plan?.roam||[[67,137],[236,137],[130,153]],roamActions=['lookAround','idle','wave','breathe','balance','floorSit'];
  const publish=()=>{if(scene.dataset.hqAction!==action&&lastPose){blendFrom=lastPose;blendAge=0}scene.dataset.hqAction=action;scene.dataset.hqPhase=phase;scene.dataset.hqTarget=dest?.id||'';scene.dataset.hqDuration=String(duration);scene.dispatchEvent(new W.CustomEvent('unvrsl:hq-status',{bubbles:true,detail:{label:actions[action]?.label||'Отдыхает',phase,who}}))};
  function draw(t,heading){if(!actor)return;const cycle=action==='walk'?t:Math.max(0,t)*(actions[action]?.cycles||1),target=pose(action,cycle,who,heading),fixed=stableContacts.has(action)||action==='walk',f=!media.matches&&action!=='skin'&&!fixed?blendPose(blendFrom,target,blendAge/.65):target;
    const transform=action==='skin'&&skin?skinTransform(skin,t):'';
    lastPose=f;actor.draw(x,y,f,transform,['dip','benchIncline'].includes(action)?dest?.dipSide:1);const key=[...svg.querySelectorAll('[data-hq-depth]')].map(n=>Number(n.getAttribute('data-hq-depth'))>y?'1':'0').join('')+(phase==='exercise'?action:'');if(key!==depthKey){depthKey=key;arrangeDepth(svg,actor.outer,y,phase==='exercise'?dest?.id:'',action)}
  }
  function perform(){
   if(!dest)return;phase='exercise';action=dest.action;elapsed=0;duration=actions[action].seconds;publish();draw(0);
  }
  function go(s,manual=false,chosen=null){
   resume=null;const n=counts[s.id]||0;counts[s.id]=n+1;dest={...s,action:s.actions.includes(chosen)?chosen:s.actions[n%s.actions.length]};if(list.includes(s))nextIndex=(list.indexOf(s)+1)%list.length;from=[x,y];elapsed=0;
   const [tx,ty]=stationStance(s,plan,obstacles);
   dest.x=tx;dest.y=ty;
   route=walkRoute(from,[tx,ty],obstacles,plan);
   if(route.length<2){dest={id:'roam',x,y,action:'idle'};route=[from,from]}
   duration=Math.max(.65,routeLength(route)/walkSpeed);phase='walk';action='walk';skin=null;
   for(const b of selects){const selected=b.dataset.hqStation===s.id;b.classList.toggle('hq-station-active',selected);if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(selected))}
   if(media.matches||Math.hypot(dest.x-x,dest.y-y)<3){x=dest.x;y=dest.y;perform()}else publish();
   schedule();
  }
  function roam(){
   const n=roamIndex++,[rx,ry]=roamSpots[n%roamSpots.length];dest={id:'roam',x:rx,y:ry,action:roamActions[n%roamActions.length]};from=[x,y];elapsed=0;route=walkRoute(from,[rx,ry],obstacles,plan);if(route.length<2){dest={id:'roam',x,y,action:'idle'};route=[from,from]}duration=Math.max(.65,routeLength(route)/walkSpeed);action='walk';phase='walk';skin=null;publish();
  }
  function replay(){
   const selected=W.UNVRSLSkinMotion?.profile(who,look);if(!selected)return false;
   if(media.matches||phase==='walk'||phase==='exercise'&&stableContacts.has(action))return true;
   if(action!=='skin')resume={phase,action,elapsed,duration,from,dest,route};
   skin=selected;phase='exercise';action='skin';elapsed=0;duration=skin.duration/1000;
   publish();draw(0);schedule();return true;
  }
  function rest(){phase='rest';action='idle';elapsed=0;duration=restSeconds(completed);publish();draw(0)}
  function chooseNext(){go(list[nextIndex])}
  function finish(){if(action==='skin'&&resume){({phase,action,elapsed,duration,from,dest,route}=resume);resume=null;skin=null;publish();return}
   if(dest?.id==='roam'){chooseNext();return}
   if(phase==='rest'){if(completed%3===0||list.length===1)roam();else chooseNext();return}
   completed++;rest();
  }
  function step(now){
   frame=0;if(!running())return;
   const dt=last?Math.min(.08,(now-last)/1000):0;last=now;elapsed+=dt;blendAge+=dt;
   if(phase==='walk'&&dest){
    const p=Math.min(1,elapsed/duration),travel=walkProgress(p),next=routePoint(route,travel);
    const dx=next[0]-x,dy=next[1]-y,length=Math.hypot(dx,dy);
    [x,y]=next;
    draw(routeLength(route)*travel*walkCadence/walkSpeed,length?[dx/length,dy/length]:undefined);
    if(p>=1)perform();
   }
   else if(phase==='exercise'||phase==='rest'){draw(Math.min(1,elapsed/duration));if(elapsed>=duration)finish()}
   else go(list[0]);
   schedule();
  }
  function running(){return !disposed&&scene.isConnected&&actor&&visible&&!doc.hidden&&!media.matches}
  function schedule(){if(!frame&&running())frame=W.requestAnimationFrame(step)}
  function stop(){if(frame)W.cancelAnimationFrame(frame);frame=0;last=0}
  const cleanup=[];
  const onClick=e=>{const pet=e.target.closest?.('[data-hq-pet]');if(pet&&scene.contains(pet)){e.preventDefault();e.stopPropagation();replay();return}const b=e.target.closest?.('[data-hq-station]');if(!b||!scene.contains(b)){
   if(e.type==='click'&&e.target.closest?.('svg.arcade-gym-scene')===svg&&svg.getScreenCTM&&W.UNVRSLArcadeWorld){
     const matrix=svg.getScreenCTM();if(!matrix)return;
     const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(matrix.inverse());
     // Ignore the walls; walk only when the user taps the floor diamond.
     const side=Math.abs(p.x-156)*40/144;if(plan?!plan.floorValid([p.x,p.y],0):p.x<12||p.x>298||p.y<97+side||p.y>175-side)return;
     const [fx,fy]=plan?plan.floorPoint(p.x,p.y):W.UNVRSLArcadeWorld.floorPoint(p.x,p.y);e.preventDefault();e.stopPropagation();go({id:'roam',x:fx,y:fy,actions:['wave']},true,'wave');
   }return}const s=list.find(v=>v.id===b.dataset.hqStation);if(!s)return;e.preventDefault();e.stopPropagation();go(s,true)};
  const onKey=e=>{if(e.key==='Enter'||e.key===' '){if(e.target.matches('[data-hq-station],[data-hq-pet]'))onClick(e)}};
  cleanup.push(listen(scene,'click',onClick),listen(scene,'keydown',onKey));
  cleanup.push(listen(doc,'visibilitychange',()=>{if(doc.hidden)stop();else schedule()}));
  cleanup.push(listen(media,'change',()=>{if(media.matches){stop();if(dest){x=dest.x;y=dest.y;perform()}}else schedule()}));
  const observer=typeof W.IntersectionObserver==='function'?new W.IntersectionObserver(entries=>{visible=!!entries[0]?.isIntersecting;if(visible)schedule();else stop()},{threshold:.03}):null;
  if(observer)observer.observe(scene);else visible=true;
  const controller={scene,replay,dispose(){disposed=true;stop();observer?.disconnect();cleanup.forEach(fn=>fn());actor?.outer.remove();actor?.pet.remove();scene.removeAttribute('data-hq-ready')}};
  active=controller;
  const fallback=()=>{if(!disposed&&scene.isConnected){scene.dataset.hqFallback='true';}};
  Promise.resolve(W.UNVRSLWardrobe?.image(who,'normal',look)).then(url=>{
   if(disposed||!scene.isConnected)return;if(!url)return fallback();
   try{const source=new W.DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',')+1)),'image/svg+xml');actor=rig(svg,source,who,look,plan);if(!actor)return fallback();
    scene.dataset.hqReady='true';actor.draw(x,y,pose('walk',0,who));if(dest){draw(0);schedule()}else go(list[0])
   }catch(_){fallback()}
  }).catch(fallback);
  return controller;
 }
 return {available,sceneStations,sceneObstacles,stationHits,actions,pose,kitFor,pullupArt,benchArt,weightRackArt,waterStationArt,dipSide,stationStance,baseStations,groundObstacles,walkRoute,routeLength,routePoint,skinTransform,crosses,rackGrips,rackGeometry,project,sip,bottleTip,mouths,blendPose,bodyPoint,pathBetween,jointPoint,jointPath,hitAreas,walkSpeed,walkCadence,walkProgress,restSeconds,createRig:rig,mount,replay:()=>active?.replay()||false,stop:()=>{active?.dispose();active=null}};
});

