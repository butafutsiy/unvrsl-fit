const {chromium}=require(process.env.UNVRSL_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const output=process.env.UNVRSL_AUDIT_OUTPUT||'/tmp/unvrsl-pause-outline-proof';
fs.mkdirSync(output,{recursive:true});
const base=process.env.PAUSE_OUTLINE_BASELINE==='1';
const styles=Array.from(html.split('</head>')[0].matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|<link\s+rel="stylesheet"\s+href="([^"?]+)(?:\?[^"]*)?"[^>]*>/g),m=>m[1]!==undefined?{content:m[1]}:{path:path.join(root,m[2])});
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),headless:true,args:['--no-sandbox']});
 try{for(const width of [320,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{if(r.request().url()==='https://journal.test/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html data-ui-studio="v646" class="unvrsl-shell-ready-v316" data-accent-mode="mono"><meta name="viewport" content="width=device-width,initial-scale=1"><body class="unvrsl-shell-ready-v316"><div class="app"><main id="clients" class="page active"><div id="offlineClientsPane"><div id="journalRoot"></div></div></main></div></body></html>'});external.push(r.request().url());return r.abort()});
  await page.goto('https://journal.test/');
  await page.evaluate(theme=>{const el=document.documentElement;el.dataset.theme=theme;el.style.colorScheme=theme;for(const token of ['--accent','--green','--green2','--action'])el.style.setProperty(token,theme==='light'?'#27272a':'#ffffff');el.style.setProperty('--action-text',theme==='dark'?'#111113':'#ffffff')},theme);
  for(const style of styles)await page.addStyleTag(style);
  await page.addStyleTag({path:process.env.PAUSE_OUTLINE_CSS||path.join(root,'offline-journal-v786.css')});
  for(const name of ['journal-local.js','offline-journal-v786.js'])await page.addScriptTag({path:path.join(root,name)});
  await page.evaluate(()=>{
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date()),d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const week=d.toISOString().slice(0,10);
   const mk=(id,name,balance,paused=false)=>({id,name,balance,price:7000,block:8,debt:0,...(paused?{paused:true,pauseFrom:today}:{})});
   window.doc={trainer_id:'synthetic-owner',revision:1,payload:{weekStart:week,clients:[mk('one','Тест Активный',0),mk('two','Тест Пауза',6,true),mk('three','Тест Следующий',5),mk('four','Тест Второй',7)],sessions:[{id:'done-old',date:today,time:'09:00',clientId:'four',status:'done',recordedAt:new Date().toISOString(),accruedCents:87500},{id:'one-slot',date:today,time:'16:00',clientId:'one',status:'skip'},{id:'two-slot',date:today,time:'16:00',clientId:'two',status:'planned'},{id:'three-slot',date:today,time:'17:00',clientId:'three',status:'skip'},{id:'four-slot',date:today,time:'18:00',clientId:'four',status:'planned'}],history:[],payments:[]}};
   window.cloud={user:{id:'synthetic-owner'},client:{from:()=>{throw Error('network fixture must not read')},rpc:async()=>{throw Error('network fixture must not write')}}};
   const saved=window.UnvrslJournalLocal.accept('synthetic-owner',window.doc);window.UnvrslOfflineJournalV786.render({root:document.querySelector('#journalRoot'),cloud:window.cloud,doc:saved});window.initial=JSON.stringify(window.doc);
  });
  const metrics=async node=>node.evaluate(n=>{
   const s=getComputedStyle(n),r=n.getBoundingClientRect(),rect=x=>({left:x.left,right:x.right,top:x.top,bottom:x.bottom});
   const rgb=css=>{const c=document.createElement('canvas');c.width=c.height=1;const k=c.getContext('2d');k.fillStyle=css;k.fillRect(0,0,1,1);return Array.from(k.getImageData(0,0,1,1).data).slice(0,3)};
   const lum=css=>rgb(css).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
   const bg=lum(s.backgroundColor),contrast=css=>{const fg=lum(css);return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)};
   const labels=[...n.querySelectorAll('strong,small')].filter(x=>getComputedStyle(x).display!=='none').map(x=>({text:x.textContent,ratio:contrast(getComputedStyle(x).color)}));
   const children=[...n.children].filter(x=>getComputedStyle(x).display!=='none').map(c=>({cls:c.className?.baseVal??c.className,rect:rect(c.getBoundingClientRect()),text:c.textContent}));
   return {styles:[s.borderTopStyle,s.borderRightStyle,s.borderBottomStyle,s.borderLeftStyle],widths:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],radius:s.borderTopLeftRadius,opacity:s.opacity,paddingLeft:s.paddingLeft,paddingRight:s.paddingRight,ink:s.color,background:s.backgroundColor,rect:rect(r),children,labels}
  });
  const weekly=page.locator('.journal786-slot.paused');assert.equal(await weekly.count(),1);assert.match(await weekly.innerText(),/Пауза/);assert.equal(await page.locator('.journal786-slot.skip').count(),2);
  await page.locator('.journal786-scroll').scrollIntoViewIfNeeded();
  const grid=await metrics(weekly);
  await page.locator('.journal786-scroll').screenshot({path:path.join(output,`${base?'before':'after'}-week-${theme}-${width}.png`)});
  await page.locator('[data-journal-tab=day]').click();
  const daily=page.locator('.journal787-visit.paused');assert.equal(await daily.count(),1);assert.match(await daily.innerText(),/На паузе · не списано/);assert.match(await daily.locator('.journal-visit-balance').innerText(),/6/);assert.equal(await daily.locator('button.journal787-round').count(),0);
  const day=await metrics(daily);
  await daily.locator('..').screenshot({path:path.join(output,`${base?'before':'after'}-day-${theme}-${width}.png`)});
  if(base){assert.ok(grid.widths.some(w=>w!=='1px'));assert.ok(day.widths.some(w=>w!=='1px'))}
  else{
   for(const v of [grid,day]){
    assert.deepEqual(v.styles,['dashed','dashed','dashed','dashed']);assert.deepEqual(v.widths,['1px','1px','1px','1px']);assert.ok(parseFloat(v.radius)>=4);assert.equal(v.opacity,'1');
    assert.ok(parseFloat(v.paddingLeft)>=2&&parseFloat(v.paddingRight)>=2);
    assert.ok(v.labels.every(l=>l.ratio>=4.5),JSON.stringify({width,theme,labels:v.labels}));
    for(const c of v.children){assert.ok(c.rect.left>=v.rect.left+1&&c.rect.right<=v.rect.right-1+0.5,JSON.stringify({width,theme,c,v}));assert.ok(c.rect.top>=v.rect.top+1&&c.rect.bottom<=v.rect.bottom-1+0.5);}
   }
   assert.ok(parseFloat(day.radius)>=8);
   assert.equal(await daily.locator('.journal787-visit-actions .btn').isEnabled(),true);
   assert.equal(await page.evaluate(()=>window.initial===JSON.stringify(window.doc)),true);
   assert.equal(await page.evaluate(()=>window.UnvrslJournalLocal.read('synthetic-owner').queue.length),0);
   assert.deepEqual(errors,[]);
   assert.deepEqual(external.filter(u=>!u.startsWith('https://journal.test/')),[]);
  }
  console.log(JSON.stringify({width,theme,grid,day,external,errors}));await page.close();
 }}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

