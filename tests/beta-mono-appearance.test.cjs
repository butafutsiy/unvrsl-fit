'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8'),fn=app.match(/function applyAccent\(\)\{[^\n]+/)[0];
const A=require('../theme-contrast.js');
function get(accent,theme,systemLight=false){
 const vars={},root={dataset:{},style:{setProperty:(k,v)=>vars[k]=v}};
 const c={COLORS:['#ffffff','#bf5af2'],st:{accent,theme},document:{documentElement:root},window:{UNVRSLThemeContrast:A,matchMedia:()=>({matches:systemLight})}};
 vm.runInNewContext(fn+';applyAccent()',c);return {vars,mode:root.dataset.accentMode};
}
test('white accent is selectable and readable in dark, light and system modes',()=>{
 assert.match(app,/'#ffd60a','#ffffff'/);assert.match(app,/'жёлтый','белый'/);
 for(const [theme,system] of [['dark',false],['light',false],['system',true],['system',false]]){
  const {vars,mode}=get('#ffffff',theme,system);assert.equal(mode,'mono');
  assert.equal(vars['--accent'],theme==='light'||system?'#27272a':'#ffffff');
  assert.ok(A.contrast(vars['--action'],vars['--action-text'])>=4.5);
 }
 const c=get('#bf5af2','dark');assert.equal(c.vars['--accent'],'#bf5af2');assert.equal(c.mode,'color');
});
test('shared Studio design preserves preview white default',()=>{
 const css=fs.readFileSync('beta-basecoat.css','utf8'),builder=fs.readFileSync('scripts/build-beta.cjs','utf8');
 assert.match(css,/data-ui-studio="v646"/);
 assert.match(css,/--beta-radius:26px/);
 assert.match(app,/week:1,accent:'#ffffff',body:'male',theme:'light'/);assert.doesNotMatch(builder,/replace\('app\.js'/);
 assert.match(fs.readFileSync('index.html','utf8'),/<html lang="ru" data-ui-studio="v646">/);
});
