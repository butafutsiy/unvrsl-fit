'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','offline-progress.js'),'utf8');
const fold=vm.runInNewContext('('+src.slice(src.indexOf('  function progressFold('),src.indexOf('  function progressOverview(')).trim()+')',{E:String});
test('empty measurements use one direct action without an accordion',()=>{
  const html=fold('measure','Замеры тела','Добавить первый замер','');
  assert.match(html,/^<button type="button" class="ofp-progress-fold ofp-measure-add"/);
  assert.match(html,/onclick="offlineMeasurementSheet\(offlineProgressCurrentIdV321\(\)\)"/);
  assert.doesNotMatch(html,/<details|<summary|ofp-fold-chevron/);
  assert.equal((html.match(/<button\b/g)||[]).length,1);
});
test('existing measurements and other progress rows retain the accordion',()=>{
  assert.match(fold('measure','Замеры тела','Показателей: 1','<section>chart</section>'),/^<details/);
  assert.match(fold('weight','Вес тела','Нет записей',''),/^<details/);
  assert.match(src,/if\(!available\.length\)return'';/);
  assert.match(src,/measures\?'Показателей: '\+measures:'Добавить первый замер'/);
});
