'use strict';
// Keep the application's existing script paths; package only public assets.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist');
const publicFile=/\.(?:html|css|js|png|svg|webmanifest|json|ico)$/;
const directories=['assets','data','gif-source','programs'];
for(const file of fs.readdirSync(root).filter(file=>file.endsWith('.js'))){
 const check=cp.spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});
 if(check.status!==0)throw Error(check.stderr);
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
// A stale page release makes the update button offer the same release forever.
const pageRelease=html.match(/__unvrslRelease\s*=\s*['"](v\d+)['"]/)?.[1];
const workerRelease=fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/SW_RELEASE\s*=\s*['"](v\d+)['"]/)?.[1];
const registeredRelease=html.match(/serviceWorker\.register\('\.\/sw\.js\?v=(\d+)'/)?.[1];
if(!pageRelease||pageRelease!==workerRelease||pageRelease!=='v'+registeredRelease)
 throw Error('Page, service worker and registration releases must match');
// The trainer preview handshake requires the client cabinet to report the same release.
const clientPage=fs.readFileSync(path.join(root,'progress.html'),'utf8');
const clientRelease=fs.readFileSync(path.join(root,'public-progress.js'),'utf8').match(/PUBLIC_RELEASE\s*=\s*['"](v\d+)['"]/)?.[1];
const clientScripts=[...clientPage.matchAll(/public-progress\.js\?v=(\d+)/g)].map(m=>'v'+m[1]);
if(clientRelease!==pageRelease||clientScripts.length<2||clientScripts.some(v=>v!==pageRelease))
 throw Error('Client cabinet release, preload and script must match the app release');
for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
 const file=match[1].split('?')[0];if(/^(https?:|data:)/.test(file))continue;
 if(!fs.existsSync(path.join(root,file)))throw Error('Missing public asset: '+file);
}
fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist);
for(const file of fs.readdirSync(root))if(publicFile.test(file)&&fs.statSync(path.join(root,file)).isFile())fs.copyFileSync(path.join(root,file),path.join(dist,file));
for(const directory of directories)if(fs.existsSync(path.join(root,directory)))fs.cpSync(path.join(root,directory),path.join(dist,directory),{recursive:true});
console.log('Production static build ready: '+dist);


// Build one independently cached catalog. The public cabinet keeps its synchronous scripts.
const dataFiles=['meal-recipes-data','nutrition-foods-data','nutrition-labels-data','everyday-recipes-data','meal-catalog'];
let shell=html;
const bundle=dataFiles.map(name=>{
  const tag=new RegExp('<script src="'+name+'\\.js\\?v=\\d+"></script>');
  if(!tag.test(shell))throw Error('Missing meal script: '+name);
  shell=shell.replace(tag,'');
  return fs.readFileSync(path.join(root,name+'.js'),'utf8');
}).join('\n;\n');
new (require('node:vm').Script)(bundle);
const hash=require('node:crypto').createHash('sha256').update(bundle).digest('hex').slice(0,16);
const asset='meal-reference-'+hash+'.js';
fs.writeFileSync(path.join(dist,asset),bundle);
// The service worker discovers local hrefs during install, including this offline asset.
fs.writeFileSync(path.join(dist,'index.html'),shell.replace('</head>','<link rel="unvrsl-catalog" href="'+asset+'"></head>'));
