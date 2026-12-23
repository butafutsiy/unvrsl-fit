'use strict';
// Cosmetic, entirely local behavioral controller. No LLM, account data,
// workout/XP changes, persistence or network; a small utility-based agent.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLPetBrain=api})(typeof window==='undefined'?null:window,()=>{
 const effort=Object.freeze({
  squat:9,pushup:10,plank:7,lunge:9,calfRaise:5,shoulderTap:8,balance:4,march:5,mountainClimber:10,jumpingJack:8,sideBend:2,
  pullup:12,hang:6,scapPull:8,kneeRaise:9,dip:10,benchIncline:8,stepUp:8,boxing:8,
  curl:8,lateralRaise:7,overheadPress:10,frontRaise:7,gobletSquat:10,shrug:6,row:8,triceps:7,farmerCarry:8,
  stretch:-4,floorSit:-9,benchSit:-11,breathe:-10,water:-12,nap:-21,idle:-6,
  flex:2,mirrorCheck:1,polish:1,celebrate:4,clap:2,salute:1,lookAround:0,dance:5,wave:1
 });
 const preferences=Object.freeze({
  kettlebell:['squat','pullup','gobletSquat','overheadPress','row','dip','farmerCarry','flex'],
  plate:['balance','plank','sideBend','mirrorCheck','scapPull','shrug','polish','lookAround'],
  shaker:['stretch','water','floorSit','nap','breathe','benchSit','clap','wave'],
  sneaker:['march','jumpingJack','stepUp','mountainClimber','boxing','dance','calfRaise','celebrate']
 });
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function seedFor(who,seed=1){let n=Number(seed)||1;for(const c of String(who))n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;return n||1}
 function create(who,seed=1){return{who,energy:82,curiosity:50,history:[],visits:Object.create(null),stationVisits:Object.create(null),turn:0,seed:seedFor(who,seed)}}
 function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
 function record(s,action,station){
   if(!s||!Object.hasOwn(effort,action))return;
   s.energy=clamp(s.energy-effort[action],0,100);s.curiosity=clamp(s.curiosity+(s.visits[action]?0:5)-1,0,100);s.turn++;
   s.visits[action]=(s.visits[action]||0)+1;s.stationVisits[station]=(s.stationVisits[station]||0)+1;
   s.history.push({action,station});if(s.history.length>8)s.history.shift();
 }
 function rest(s,seconds){if(s)s.energy=clamp(s.energy+clamp(Number(seconds)||0,0,12)*.55,0,100)}
 function touch(s){if(s)s.curiosity=clamp(s.curiosity+12,0,100)}
 function choose(s,stations,position=[156,145]){
   if(!s||!stations?.length)return null;
   const recent=s.history||[],last=recent.at(-1),favorites=preferences[s.who]||[];
   let pool=stations.flatMap(station=>station.actions.filter(a=>Object.hasOwn(effort,a)).map(action=>({station,action,cost:effort[action]})));
   if(s.energy<=34&&pool.some(x=>x.cost<0))pool=pool.filter(x=>x.cost<0);
   if(pool.length>1&&pool.some(x=>x.action!==last?.action))pool=pool.filter(x=>x.action!==last?.action);
   let best=null,high=-Infinity;
   for(const c of pool){
     const n=s.visits[c.action]||0,ns=s.stationVisits[c.station.id]||0;
     const recentCount=recent.filter(h=>h.action===c.action).length,stationRecent=recent.slice(-3).filter(h=>h.station===c.station.id).length;
     const affinity=favorites.includes(c.action)?8:0,novelty=24/Math.sqrt(1+n)+8/Math.sqrt(1+ns);
     const fatigue=s.energy<56?(-c.cost)*(56-s.energy)/12:c.cost>0?Math.min(6,c.cost/2):0;
     const distance=Math.hypot(c.station.x-position[0],c.station.y-position[1]);
     const variety=(s.curiosity/100)*(n===0?8:0)-recentCount*15-stationRecent*6;
     const score=affinity+novelty+fatigue+variety-distance*.035+random(s)*7;
     if(score>high){high=score;best=c}
   }
   return best?{station:best.station,action:best.action}:null;
 }
 function snapshot(s){return {who:s.who,energy:Math.round(s.energy),curiosity:Math.round(s.curiosity),lastAction:s.history.at(-1)?.action||null,turn:s.turn}}
 return {create,choose,record,rest,touch,snapshot,effort,preferences};
});
