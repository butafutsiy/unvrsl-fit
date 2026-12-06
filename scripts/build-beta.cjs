'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist'),beta=path.join(dist,'beta');
const vendor=process.argv[2];if(!vendor||!fs.statSync(vendor).size)throw Error('Basecoat CSS is required');
if(!fs.existsSync(path.join(dist,'index.html')))throw Error('Build stable dist first');
fs.rmSync(beta,{recursive:true,force:true});fs.mkdirSync(beta);
for(const name of fs.readdirSync(dist))if(name!=='beta')fs.cpSync(path.join(dist,name),path.join(beta,name),{recursive:true});
const read=name=>fs.readFileSync(path.join(beta,name),'utf8'),write=(name,c)=>fs.writeFileSync(path.join(beta,name),c);
function replace(name,a,b){const s=read(name);if(!s.includes(a))throw Error('Beta adapter missing: '+name+' '+a);write(name,s.replace(a,b))}
fs.copyFileSync(vendor,path.join(beta,'basecoat-vendor.css'));
fs.copyFileSync(path.join(root,'beta-basecoat.css'),path.join(beta,'basecoat-beta.css'));
fs.copyFileSync(path.join(root,'scripts/beta-storage.js'),path.join(beta,'beta-storage.js'));
fs.copyFileSync(path.join(root,'scripts/beta-studio.js'),path.join(beta,'beta-studio.js'));
// Preview starts monochrome; stable defaults and existing chosen colors stay intact.
replace('app.js',"week:1,accent:'#bf5af2',body:","week:1,accent:'#ffffff',body:");
// First beta launch after redesign: migrate the old unchosen default, not an explicit user choice.
replace('app.js',"const choice=savedAppearance(ownerId);if","const choice=savedAppearance(ownerId);if(!choice?.accent&&st.accent==='#bf5af2')st.accent='#ffffff';if");
// Do not allow any account authentication or sync in the same-origin preview.
write('cloud-config.js',"'use strict';window.UNVRSL_CLOUD={url:'',anonKey:''};");
replace('cloud.js',"function cloudConfig(){let local={};try{local=JSON.parse(localStorage.getItem(CLOUD_KEY)||'{}')}catch(e){}const base=window.UNVRSL_CLOUD||{};return{url:local.url||base.url||'',anonKey:local.anonKey||base.anonKey||''}}","function cloudConfig(){return {url:'',anonKey:''}}");
replace('frequent-patch.js',"if(!window.supabase)await loadExternalScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');","// UI beta: no cloud SDK or authentication.");
// All app scripts, including inline ones, are inserted only after isolation succeeds.
let html=read('index.html');
html=html.replace(/^[\s\S]*?<head>/i,'').replace(/<\/html>\s*$/i,'');
html=html.replace('<title>UNVRSL FIT</title>','<title>UNVRSL FIT · Beta</title>')
 .replace(/<link rel="manifest"[^>]*>/,'')
 .replace('</head>','<link rel="stylesheet" href="basecoat-beta.css?v=617"></head>')
 .replace(/<script>if\('serviceWorker'in navigator\)[\s\S]*?<\/script>/,'')
 .replace('</body>','<script src="beta-studio.js?v=617"></script></body>')
 .replace("window.__unvrslShellBootV316=true;","window.__unvrslShellBootV316=true;window.__unvrslDesignPreview=true;")
 .replace('<div class="brand">UNVRSL FIT</div>','<div class="brand">UNVRSL FIT</div><div style="font-size:11px;color:var(--muted)">Демо · отдельные данные</div>');
if(html.includes("serviceWorker.register("))throw Error('Beta service worker registration survived');
const payload=JSON.stringify(html).replace(/</g,'\\u003c');
write('index.html','<!doctype html><html lang="ru" data-ui-beta="basecoat"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="connect-src \'self\' https://raw.githubusercontent.com; script-src \'self\' \'unsafe-inline\'; form-action \'none\'; object-src \'none\'"><meta name="robots" content="noindex,nofollow"><script src="beta-storage.js?v=1"></script><script>if(window.__unvrslBetaStorageReady){document.write('+payload+')}else{document.write("<title>UNVRSL FIT Beta</title></head><body>Бета недоступна: браузер не разрешил изолировать данные. <a href=../>Основная версия</a></body>")}</script></head></html>');
// No beta service worker, manifest, or direct entry points that bypass isolation.
for(const name of fs.readdirSync(beta))if((name.endsWith('.html')&&name!=='index.html')||name==='sw.js'||name.endsWith('.webmanifest'))fs.rmSync(path.join(beta,name));
console.log('Basecoat beta ready: '+beta);
