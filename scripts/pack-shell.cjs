'use strict';
// Classic scripts share globals. Only combine contiguous isolated initializers
// with identical strictness. Preserve the boundaries of boot gates and loaders.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const hash=text=>require('node:crypto').createHash('sha256').update(text).digest('hex').slice(0,16);
module.exports=function pack(shell,dist){
  const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
  const excluded=new Set(['app','startup-orchestrator','ui-stability','frequent-patch','studio-ui','cloud','app-refresh']);
  const tag=/<script src="([a-z0-9-]+)\.js\?v=\d+"><\/script>/g;
  const changes=[];
  let group=[],last=0,size=0,mode;
  function flush(){
    if(group.length>1){
      const code=group.map(x=>x.code).join('\n;\n');
      new vm.Script(code);
      const file='shell-'+hash(code)+'.js';
      fs.writeFileSync(path.join(dist,file),code);
      changes.push([group[0].start,last,'<script src="'+file+'" data-packed="'+group.map(x=>x.name).join(' ')+'"></script>']);
    }
    group=[];size=0;
  }
  for(const match of shell.matchAll(tag)){
    const name=match[1],code=read(name+'.js');
    const body=code.replace(/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)+/,'');
    const strict=/^['"]use strict['"];/.test(body);
    const isolated=/^(?:['"]use strict['"];)?(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*\((?:function\b|\(\s*\)\s*=>)/.test(body);
    if(!isolated&&!/^plan-w[1-8]$/.test(name)||excluded.has(name)){flush();continue}
    if(mode!==strict||shell.slice(last,match.index).trim()||size+code.length>240000)flush();
    group.push({start:match.index,name,code});
    mode=strict;last=match.index+match[0].length;size+=code.length;
  }
  flush();
  for(const [a,b,tag] of changes.reverse())shell=shell.slice(0,a)+tag+shell.slice(b);
  // Only compact the JSON literal, preserving every field and all later JS.
  const source=read('exercise-catalog.js');
  const start=source.indexOf('window.UNVRSL_EXERCISES=')+'window.UNVRSL_EXERCISES='.length;
  const end=source.indexOf('\n];',start)+2;
  const compact=source.slice(0,start)+JSON.stringify(JSON.parse(source.slice(start,end)))+source.slice(end);
  const asset='catalog-'+hash(compact)+'.js';
  fs.writeFileSync(path.join(dist,asset),compact);
  return shell.replace(/exercise-catalog\.js\?v=\d+/,asset);
};
