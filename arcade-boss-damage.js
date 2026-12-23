(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.UNVRSLBossDamage=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // This is a purely visual projection of the existing weeklyBoss state.
  // Never update the campaign, local ledger, completion count, or health.
  const tiers=['intact','scuffed','worn','battered','critical','defeated'];
  function stage(b){
    const total=Number(b?.total),hp=Number(b?.remaining);
    if(!Number.isFinite(total)||total<=0||!Number.isFinite(hp)||hp<0)return 0;
    if(hp===0)return 5;
    const ratio=hp/total;
    return ratio>=1?0:ratio>=.75?1:ratio>=.5?2:ratio>=.25?3:4;
  }
  const descriptions=['В полной форме','Первые потёртости','Заметно потрёпан','Сильно потрёпан','Еле держится','Побеждён'];
  // Each boss has five individually drawn, cumulative damage layers.
  // All marks are non-gory cracks, dents, creases, scuffs or chipped materials.
  // Contrasting outlines work on the monochrome bodies of every boss.
  const marks={
    inertia:[
      'M121 41l-7 8 4 5-7 7M51 88l4-2',
      'M49 61l7 5-3 7 9 10M127 100l-7 4',
      'M58 107l11-8 7 3M132 55l-8 3-2 8',
      'M56 45l-5 5 7 3 2 7M110 109l7-10 10-2',
      'M59 100l-5 4 8 5m57-63 7 1-3 7'
    ],
    excuses:[
      'M55 56q8-10 15-10M127 68l-6-2',
      'M46 81l9 5-4 7 9 5M115 50l10 5',
      'M112 108l-8-10 8-7M129 94l-9-3',
      'M73 40l-6 10 5 7m55 19 6 8-8 6',
      'M53 105l14 3 3-7M134 56l-10 2 3 8'
    ],
    plateau:[
      'M101 51l7 8-4 5M49 101l8-6',
      'M64 65l5 8-8 9 4 7M130 105l-7-10',
      'M113 70l-7 7 8 9-5 8M58 107l9-2 5 5',
      'M73 46l3 9-6 5 6 8M133 94l-10-4-3 7',
      'M69 114l8-9 5 4M96 112l5-8 8 7'
    ],
    impatience:[
      'M78 47l-7 4-5-2M121 90l-6 7',
      'M64 65l9-7 4 3M112 52l-5 9 5 6',
      'M62 88l10 6-3 5 8 7M117 65l8 3-3 7',
      'M89 46l-6 9 5 6-9 7M116 101l-12-5-5 7',
      'M59 67l7 4-3 9M96 107l-5-9 4-5'
    ],
    monotony:[
      'M55 56l7 4 12-3M123 104l6-3',
      'M49 81l8 4-3 6M111 53l8 6 8-4',
      'M50 106l13 3 7-5M132 77l-8 5 4 8',
      'M62 54l6 8 8-2 5 6M112 107l-6-7-8 3',
      'M52 93l9-4 7 5M126 93l-11 0-5 9'
    ],
    doubt:[
      'M58 56q7-6 14-7M132 66l-5 4',
      'M44 76l10 3-4 6 8 7M115 48l-8 4',
      'M66 110l6-7 9 5M132 96l-10-3-3 7',
      'M77 40l-4 9 7 5M119 60l9 3-5 7',
      'M48 99l11-3 2 9M104 117l-5-10 7-5'
    ],
    barrier:[
      'M63 71l8 4-6 5M121 97l-5 7',
      'M56 88l11 6-7 10M112 69l7 4-5 6',
      'M70 48l-6-9 3-7M116 43l-9-6',
      'M61 106l12-5 5 6M123 69l-10 2-4 7',
      'M108 38l4 9-5 7M114 110l-9-8-7 5'
    ],
    final:[
      'M63 57l7 4-3 5M117 91l-6 7',
      'M55 53l6-9 6 6M69 95l-6 5 7 5',
      'M108 56l6 7-4 7M111 111l-12-3',
      'M87 49l-8 7 3 8M122 82l-10 4 3 8',
      'M88 115l-5-9-8-1M103 35l-5 9 7 5'
    ]
  };
  function face(i){
    const s=' fill="none" stroke="#191a1c" stroke-width="3"';
    if(i===5)return '<path d="M66 75l15 13m0-13-15 13m33-13 15 13m0-13-15 13M82 103q8-4 16 0"'+s+'/>';
    if(i===4)return '<path d="M64 72q8-6 16 0M101 72q7-5 15 1M66 83q7 6 15 0M101 83q8 6 15 0M81 102q7-5 12 0t8-1"'+s+'/><path d="M59 89l4 4m55-4-4 4" stroke="#6b6c6e" stroke-width="2"/>';
    const brows=[
      'M64 68l18 5M100 73l17-6',
      'M64 70l18 3M100 72l17-6',
      'M64 72q9-6 18 0M100 72q7-5 17 1',
      'M64 72q7-7 17 1M100 73l16-3'
    ][i];
    const left=i===3?'<path d="M66 83q7 5 15 0"'+s+'/>':'<ellipse cx="74" cy="81" rx="9" ry="'+[12,11,8][i]+'" fill="#fff"/><ellipse cx="71" cy="82" rx="4" ry="'+[7,6,5][i]+'" fill="#18191b" stroke="none"/>';
    const right='<ellipse cx="107" cy="81" rx="9" ry="'+[12,12,10,7][i]+'" fill="#fff"/><ellipse cx="104" cy="82" rx="4" ry="'+[7,7,5,4][i]+'" fill="#18191b" stroke="none"/>';
    const mouth=[
      '<path d="M81 103q9-7 18 0"'+s+'/>',
      '<path d="M81 101q9-3 18 2"'+s+'/>',
      '<path d="M83 101q7-6 14 1"'+s+'/>',
      '<path d="M81 99q9-4 18 1l-1 6q-8-2-16 0Z" fill="#fff"/><path d="M87 100v5m6-4v4" stroke-width="1.2"/>'
    ][i];
    return '<path d="'+brows+'" fill="none" stroke="#111" stroke-width="3.5"/>'+left+right+mouth;
  }
  function damage(id,i){
    if(!i)return '';
    const paths=marks[id]||marks.inertia;
    // White offset highlights give the cracks depth, while grey scuffs
    // remain distinguishable without adding blood or changing palette.
    let out='<g class="rival-damage" fill="none" stroke-linecap="round" stroke-linejoin="round">';
    for(let n=0;n<i;n++){
      const d=paths[n];
      if(n===0)out+='<path d="'+d+'" stroke="#8c8d8e" stroke-width="2.1"/>';
      else out+='<path d="'+d+'" transform="translate(.8 .9)" stroke="#fff" stroke-width="3.9" opacity=".8"/><path d="'+d+'" stroke="#66686a" stroke-width="2.5"/>';
    }
    return out+'</g>';
  }
  function glove(x,y,turn=0){
    return '<g transform="translate('+x+' '+y+') rotate('+turn+')"><path d="M-10 3q-4-7 2-12q5-7 12-5q9-1 12 7q4 8-2 12q-11 7-24-2Z" fill="#fff"/><path d="M-4-5l2 5m5-7 1 5m5-6 1 5" stroke="#222" stroke-width="1.5" fill="none"/></g>';
  }
  const pose=[
    {arms:[[21,54,-8],[158,54,8]],body:'',legs:'M75 111q-2 22-10 31M103 112q2 21 10 30'},
    {arms:[[19,68,-13],[158,54,8]],body:'rotate(-1 90 108)',legs:'M75 111q-2 22-10 31M103 112q2 21 10 30'},
    {arms:[[22,86,-23],[155,63,17]],body:'translate(0 1) rotate(-2 90 108)',legs:'M75 112q-2 21-10 30M103 112q2 21 10 30'},
    {arms:[[24,104,-33],[151,87,28]],body:'translate(0 3) rotate(-4 90 108)',legs:'M75 115q-11 12-10 27M103 116q12 11 10 26'},
    {arms:[[31,116,-43],[148,112,42]],body:'translate(0 6) rotate(-6 90 108)',legs:'M75 119q-15 6-10 23M103 119q15 6 10 23'},
    {arms:[[30,118,-48],[147,114,48]],body:'translate(0 8) rotate(-8 90 108)',legs:'M75 121q-17 5-10 21M103 120q17 7 10 22'}
  ];
  function arm(left,i){
    const [x,y,a]=pose[i].arms[left?0:1],sx=left?47:133,sign=left?-1:1;
    const d='M'+sx+' '+(80+Math.min(i,4))+'Q'+(sx+sign*(18+Math.min(i,3)*2))+' '+(i<2?79:77+i*5)+' '+x+' '+(y+3);
    return '<g class="rival-arm rival-arm-'+(left?'left':'right')+'"><path d="'+d+'" fill="none" stroke-width="7"/>'+glove(x,y,a)+'</g>';
  }
  function shoes(i){
    return '<g class="rival-leg" fill="none"><path d="'+pose[i].legs+'" stroke-width="7"/><path d="M70 124l-3 7m40-7 4 7" stroke="#fff" stroke-width="1.5"/><path d="M62 137q-12-2-17 10-3 7 6 9h23l6-7-7-12zM110 137q12-2 17 10 3 7-6 9H98l-6-7 7-12z" fill="#fff"/><path d="M46 150h32M96 150h32M58 141l7 4m49-4-7 4" stroke-width="1.6"/>'+(i>=3?'<path d="M51 147l5 1m61-7 5 4M99 152h7" stroke="#6b6c6d" stroke-width="1.7"/>':'')+'</g>';
  }
  function effects(i){
    if(i===5)return '<g class="rival-dizzy" fill="#fff" stroke="#222" stroke-width="1.5"><path d="M31 28l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM147 19l2 6 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z"/></g>';
    if(i===4)return '<g class="rival-fatigue" fill="#fff" stroke="#666" stroke-width="1.8"><path d="M40 43q-2-4 3-11 4 6 2 10-1 3-5 1ZM141 40q-3-4 2-11 5 7 3 10-1 3-5 1Z"/></g>';
    if(i===3)return '<path class="rival-fatigue" d="M143 40q-3-4 2-11 5 7 3 10-1 3-5 1Z" fill="#fff" stroke="#666" stroke-width="1.8"/>';
    return '';
  }
  function render(r,b){
    const i=stage(b),id=Object.hasOwn(marks,r?.id)?r.id:'inertia';
    return '<svg class="arcade-rival-art" data-rival="'+id+'" data-damage-stage="'+tiers[i]+'" viewBox="0 0 180 170" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><ellipse cx="90" cy="155" rx="49" ry="6" fill="#888" opacity=".22"/><g stroke="#191a1c" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">'+shoes(i)+arm(true,i)+arm(false,i)+'<g class="rival-body"'+(pose[i].body?' transform="'+pose[i].body+'"':'')+'>'+(r?.body||'')+damage(id,i)+'<g class="rival-face">'+face(i)+'</g></g></g>'+effects(i)+'</svg>';
  }
  return {stage,render,tiers,descriptions};
});
