'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const moduleRoot='../supabase/functions/unvrsl-telegram-notify/';
const counts={morning:[8,11,11],completion:[8,12,11],recovery:[8,11,11],weekly_checkin:[8,11,11],weekly_checkin_missing:[8,11,11],weekly_combined:[8,11,11],weight:[8,11,11],measurement:[8,11,11],record:[8,11,11],strength:[8,11,11],inactivity:[8,11,11],assigned:[8,10,10],updated:[8,10,10],level:[8,10,10],before180:[8,11,11],before:[0,3,3],afterMissing:[3,3,3]};
test('all non-neutral copy pools double, are unique, and preserve exact settings',async()=>{
 const {copy,poolFor,resolveTone,quietTone}=await import(moduleRoot+'notification-copy-v718.mjs');
 const {expandedCopy}=await import(moduleRoot+'notification-copy-v824.mjs');
 const {botHumor}=await import(moduleRoot+'notification-bot-humor-v784.mjs');
 const tones=['friendly','irony','savage'];const all=[];
 assert.equal(Object.values(copy).flat(2).length,360);
 for(const [event,expected] of Object.entries(counts)){
  const groups=tones.map((tone,i)=>{
   const original=[...(copy[event]?.[i]||[]),...(botHumor[event]?.[tone]||[])],extra=expandedCopy[event][i];
   assert.equal(original.length,expected[i],event+' '+tone+' baseline');assert.equal(extra.length,original.length,event+' '+tone+' expansion');
   const actual=[...original,...extra]; if(actual.length)assert.deepEqual(poolFor(event,tone,['neutral'],['legacy']),actual);
   assert.deepEqual(poolFor(event,[tone],['neutral']),actual.length?actual:['neutral']);
   return actual;
  });
  assert.deepEqual(poolFor(event,'mix',[],['legacy']),[...groups.flat(),'legacy']);
  assert.deepEqual(poolFor(event,resolveTone(['irony','savage','irony','unknown']),['plain']),[...groups[1],...groups[2]]);
  assert.deepEqual(poolFor(event,'neutral',['plain']),['plain']);
  assert.deepEqual(poolFor(event,['neutral'],['plain']),['plain']);
  assert.deepEqual(poolFor(event,['neutral','irony'],['plain']),['plain',...groups[1]]);
  all.push(...groups.flat());
 }
 assert.equal(all.length,920);
 for(const [i,t] of tones.entries())assert.deepEqual(poolFor('weight_saved',t),expandedCopy.weight_saved[i]);
 all.push(...expandedCopy.weight_saved.flat());
 assert.equal(all.length,950);assert.equal(new Set(all).size,all.length);
 assert.equal(new Set(all.map(s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim())).size,all.length);
 for(const line of all){assert.ok(line.length>=12&&line.length<=500);assert.ok(!/[\p{Cf}\p{Cc}]/u.test(line));assert.equal(line,line.trim());assert.ok(!/ {2,}/.test(line))}
 assert.ok(poolFor('completion','irony').includes('Тренировка завершена. Аплодирую. Мысленно, рук-то нет.'));
 assert.equal(resolveTone(null,'savage'),'savage');assert.ok(quietTone(['neutral']));
});
test('saved weight uses acknowledgement, not weight reminder; rotation keeps per-recipient history',()=>{
 const source=fs.readFileSync(path.join(__dirname,moduleRoot,'index.ts'),'utf8');
 assert.ok(source.includes('poolFor(phraseKey==="weight"?"weight_saved":phraseKey,tone,neutral,legacy)'));
 assert.ok(source.includes('poolFor("weight",tone,neutralCopy.weeklyWeight'));
 const rotation=fs.readFileSync(path.join(__dirname,'../supabase/sql/telegram-phrase-rotation-v709.sql'),'utf8');
 assert.ok(rotation.includes('order by h.last_used nulls first,random() limit 1'));
 assert.ok(rotation.includes('h.recipient=p_recipient and h.phrase=p.phrase'));
});
test('no half-hour client reminders or unsolicited coach events',()=>{const fs=require('node:fs');const a=fs.readFileSync(require('node:path').join(__dirname,'../supabase/sql/notification-styles-and-offline-schedule-v718.sql'),'utf8'),b=fs.readFileSync(require('node:path').join(__dirname,'../supabase/sql/site-notices-and-trainer-digest-v718.sql'),'utf8');assert.ok(a.includes('before_120'));assert.ok(!a.includes('before_30'));assert.ok(!b.includes('coach:upcoming:'));assert.ok(!b.includes('coach:event:'));assert.ok(b.includes("'coach_workout'"));assert.ok(b.includes('completed_names'))});
