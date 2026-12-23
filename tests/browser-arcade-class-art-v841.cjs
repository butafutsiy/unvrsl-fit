'use strict';
const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try{const page=await browser.newPage({viewport:{width:520,height:1000},serviceWorkers:'block'}),base=process.env.UNVRSL_AUDIT_URL||'http://127.0.0.1:8806/';
await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
await page.goto(new URL('tests/qa-arcade-class-v841.html',base).href);
await page.waitForFunction(()=>window.allReady&&[...document.images].every(x=>x.complete&&x.naturalWidth>0),null,{timeout:30000});
if(process.env.RPG_SCREENSHOT)await page.screenshot({path:process.env.RPG_SCREENSHOT+'-classes.png',fullPage:true});
const result=await page.evaluate(async()=>{
 const W=UNVRSLWardrobe,pack=await(await fetch('assets/arcade/vector.json?v=840')).json(),seen=new Set(),clipped=[];
 let checked=0;
 for(const who of W.HEROES){
  for(const pose of Object.keys(pack[who]))for(const skin of W.skins(who).filter(x=>x.exclusive)){
   const src=await W.image(who,pose,{...W.defaultLook(),skin:skin.id});if(!src)throw Error('Missing '+who+pose+skin.id);seen.add(src);
   const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=c.height=250;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,250,250);const d=ctx.getImageData(0,0,250,250).data;let edge=0;
   for(let i=0;i<250;i++)for(const [x,y] of [[i,0],[i,249],[0,i],[249,i]])if(d[(y*250+x)*4+3]>16)edge++;if(edge>0)clipped.push([who,pose,skin.id,edge]);checked++;
  }
 }
 return {checked,unique:seen.size,clipped};
});assert.equal(result.checked,168);assert.equal(result.unique,168);assert.deepEqual(result.clipped,[]);console.log('PASS 168 unique signature pose/costume renders, no clipping');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
