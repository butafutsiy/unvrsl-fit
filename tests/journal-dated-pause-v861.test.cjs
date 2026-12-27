'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('scheduled pause survives reload, activates by date, cancels without changing balance',()=>{
 const storage=new Map(),W={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},cloud:{user:{id:'u'},client:{}}};
 const box={window:W,document:{},Date,Intl,setTimeout,clearTimeout};vm.runInNewContext(source('journal-local.js'),box);vm.runInNewContext(source('offline-journal-v786.js'),box);
 const J=W.UnvrslJournalLocal,M=W.UnvrslOfflineJournalV786,d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
 const add=(x,n)=>{let a=new Date(x+'T12:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
 const future=add(d,2),prior=add(d,1);
 const doc={trainer_id:'u',revision:1,payload:{weekStart:d,clients:[{id:'a',balance:4,price:8000,block:8}],sessions:[{id:'before',clientId:'a',date:prior,time:'09:00',status:'planned'},{id:'after',clientId:'a',date:future,time:'09:00',status:'planned'}],history:[],payments:[]}};
 J.accept('u',doc);J.enqueue('u',doc,{type:'pause',id:'future-pause-861',clientId:'a',paused:true,pauseFrom:future});
 const p=J.view(J.read('u')).payload;
 assert.equal(p.clients[0].pauseFrom,future);assert.equal(p.clients[0].paused,false);assert.equal(p.clients[0].balance,4);
 assert.equal(M.slotState(p.sessions[0],p.clients[0],p.history,d),'planned');assert.equal(M.slotState(p.sessions[1],p.clients[0],p.history,d),'paused');
 assert.equal(M.pausedAt(p.clients[0],future),true);
 assert.throws(()=>J.enqueue('u',doc,{type:'schedule',id:'new-after-pause',clientId:'a',date:future,time:'12:00'}),/на паузе/);
 J.enqueue('u',doc,{type:'pause',id:'cancel-pause-861',clientId:'a',paused:false});
 const q=J.view(J.read('u')).payload;assert.equal(q.clients[0].pauseFrom,undefined);assert.equal(q.clients[0].balance,4);assert.equal(M.slotState(q.sessions[1],q.clients[0],q.history,d),'planned');
});

test('calendar visit directly records time and deducts once; duplicate or pause cannot charge twice',()=>{
 const storage=new Map(),W={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},cloud:{user:{id:'u'},client:{}}};
 const box={window:W,Date,Intl,setTimeout,clearTimeout};vm.runInNewContext(source('journal-local.js'),box);
 const J=W.UnvrslJournalLocal,d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
 const doc={trainer_id:'u',revision:1,payload:{weekStart:d,clients:[{id:'a',name:'A',balance:4,price:8000,block:8}],sessions:[{id:'planned',clientId:'a',date:d,time:'09:00',status:'planned'}],history:[],payments:[]}};
 J.accept('u',doc);const e={type:'record_visit',id:'actual-visit-861',clientId:'a',sessionId:'planned',date:d,time:'10:00',status:'done'};
 J.enqueue('u',doc,e);J.enqueue('u',doc,e);let p=J.view(J.read('u')).payload;
 assert.equal(p.clients[0].balance,3);assert.equal(p.sessions.length,1);assert.equal(p.sessions[0].scopeOrigin.time,'09:00');
 const extra={type:'record_visit',id:'actual-extra-861',clientId:'a',date:d,time:'11:00',status:'done'};
 J.enqueue('u',doc,extra);assert.throws(()=>J.enqueue('u',doc,{...extra,id:'duplicate-861'}),/уже есть запись/);
 p=J.view(J.read('u')).payload;assert.equal(p.clients[0].balance,2);assert.equal(p.sessions.length,2);
});
test('undo visit and manual decrement are compensated once after reload, exact balance preserved',()=>{
 const storage=new Map(),W={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},cloud:{user:{id:'u'},client:{}}};
 const box={window:W,Date,Intl,setTimeout,clearTimeout};vm.runInNewContext(source('journal-local.js'),box);
 const J=W.UnvrslJournalLocal,d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
 const doc={trainer_id:'u',revision:1,payload:{weekStart:d,clients:[{id:'a',name:'A',balance:4,price:8000,block:8}],sessions:[],history:[],payments:[]}};
 J.accept('u',doc);const e={type:'record_visit',id:'actual-undo-862',clientId:'a',date:d,time:'10:00',status:'done'};
 J.enqueue('u',doc,e);const undo={type:'undo_visit',id:'undo-actual-862',sessionId:e.id};
 J.enqueue('u',doc,undo);J.enqueue('u',doc,undo);let p=J.view(J.read('u')).payload;
 assert.equal(p.clients[0].balance,4);assert.equal(p.sessions[0].status,'cancelled');assert.equal(p.sessions[0].lastReversal.returnedBalance,4);
 assert.throws(()=>J.enqueue('u',doc,{...undo,id:'undo-twice-862'}),/недоступно/);
 J.enqueue('u',doc,{type:'record_visit',id:'restore-actual-862',clientId:'a',sessionId:e.id,date:d,time:'10:00',status:'done'});
 J.enqueue('u',doc,{type:'balance',id:'manual-minus-862',clientId:'a',delta:-1});
 const m={type:'undo_balance',id:'undo-minus-862',clientId:'a',historyId:'balance:manual-minus-862'};J.enqueue('u',doc,m);J.enqueue('u',doc,m);
 p=J.view(J.read('u')).payload;assert.equal(p.clients[0].balance,3);assert.equal(p.payments.length,0);assert.equal(p.sessions[0].balanceAfter,3);
 assert.throws(()=>J.enqueue('u',doc,{...m,id:'undo-minus-twice-862'}),/уже возвращено/);
});
