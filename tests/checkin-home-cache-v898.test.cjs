'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('checkin.js','utf8').split('\n');
function fixture(){
 const calls=[],pending=[];const ctx={cloud:{user:{id:'a'},client:{from:()=>({select(){return this},eq(k,id){calls.push(id);return this},order(){return this},limit(){return this},maybeSingle(){return new Promise(resolve=>pending.push(resolve))}})}},Date};
 vm.createContext(ctx);
 vm.runInContext(source.filter(l=>l.startsWith('let unvrslCheckinCache=')||l.startsWith('function freshCheckinCache(')||l.startsWith('async function loadMyCheckin(')).join('\n'),ctx);
 return {ctx,calls,pending,load:force=>ctx.loadMyCheckin(force)};
}
test('fresh check-in renders from same owner cache; late previous owner response does not replace new account data',async()=>{
 const f=fixture(),first=f.load();f.pending.shift()({data:{checkin_date:'2026-12-30'}});assert.equal((await first).checkin_date,'2026-12-30');
 assert.equal(f.ctx.freshCheckinCache('a'),true);assert.equal((await f.load()).checkin_date,'2026-12-30');assert.deepEqual(f.calls,['a']);
 const late=f.load(true);const resolveLate=f.pending.shift();f.ctx.cloud.user.id='b';assert.equal(f.ctx.freshCheckinCache('b'),false);
 const next=f.load();f.pending.shift()({data:{checkin_date:'2026-12-31'}});assert.equal((await next).checkin_date,'2026-12-31');
 resolveLate({data:{checkin_date:'2026-12-29'}});assert.equal(await late,null);assert.equal((await f.load()).checkin_date,'2026-12-31');assert.equal(f.ctx.freshCheckinCache('b'),true);
});
test('a delayed check-in cannot append a second card or survive an account change',()=>{const line=source.find(l=>l.startsWith('async function renderClientCheckinCard'));assert.ok(line.includes("if(cloud?.user?.id!==owner||$('#home')!==root||root.querySelector('.weekly-checkin-card'))return;"));assert.ok(line.includes('freshCheckinCache(owner)?unvrslCheckinCache.data:await loadMyCheckin()'));});
