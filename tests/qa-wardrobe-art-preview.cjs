const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:1000,height:1400},deviceScaleFactor:1});
page.on('pageerror',e=>console.log('pageerror',e.message));
await page.goto('http://127.0.0.1:8806/tests/qa-wardrobe-art-preview.html');
await page.waitForFunction(()=>window.allReady&&[...document.images].every(x=>x.complete&&x.naturalWidth>0),null,{timeout:30000});
console.log('all unique preview sources',await page.evaluate(()=>new Set([...document.images].map(x=>x.src)).size));
await page.screenshot({path:'/tmp/v833-monochrome-sheet.png',fullPage:true});
const result=await page.evaluate(async()=>{const W=UNVRSLWardrobe,pack=await (await fetch('assets/arcade/vector.json?v=833')).json();let checked=0,clipped=[];
for(const who of W.HEROES)for(const pose of Object.keys(pack[who])){
 const src=await W.image(who,pose,{skin:'s11',head:'crown',eyes:'sport',neck:'sash',wrist:'watch',back:'cape',badge:'medal'});
 const img=new Image();img.src=src;await img.decode();let c=document.createElement('canvas');c.width=c.height=500;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,500,500);let d=ctx.getImageData(0,0,500,500).data;let edge=0;for(let i=0;i<500;i++)for(const [x,y] of [[i,0],[i,499],[0,i],[499,i]])if(d[(y*500+x)*4+3]>16)edge++;if(edge>0)clipped.push([who,pose,edge]);checked++;
}return {checked,clipped}})
console.log('full outfit vector audit',result);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
