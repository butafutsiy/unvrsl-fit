'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require(process.env.UNVRSL_JSDOM||'jsdom');
const dom=new JSDOM('<div id="sheet"></div>',{runScripts:'dangerously',url:'https://fixture.test/'}),w=dom.window,D=w.document;
w.st={accountOwnerId:'alice'};w.modal=html=>D.getElementById('sheet').innerHTML=html;w.closeModal=()=>D.getElementById('sheet').innerHTML='';w.save=()=>true;
for(const file of ['meal-recipes-data.js','nutrition-foods-data.js','nutrition-labels-data.js','everyday-recipes-data.js','nutrition-state.js','meal-catalog.js','meal-engine.js','recipe-builder.js','meal-planner-ui.js','recipe-builder-ui.js'])w.eval(fs.readFileSync(path.join(__dirname,'..',file),'utf8'));
const click=s=>{const el=D.querySelector(s);assert.ok(el,s);el.click();};
const add=meal=>click('[data-mp="diary-add"][data-value="'+meal+'"]');
const back=()=>click('[data-mp="nutrition-view"][data-value="diary"]');
const set=(id,value)=>{const el=D.getElementById(id);assert.ok(el,id);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));};
const value=id=>D.getElementById(id).value;
try{
 w.openMealPlanner();const day=value('mp-date');add('Завтрак');
 set('mp-food-name','Черновик завтрака');set('mp-food-grams','123,5');back();
 add('Обед');assert.equal(value('mp-food-name'),'');assert.equal(value('mp-food-slot'),'Обед');set('mp-food-name','Черновик обеда');set('mp-food-grams','200');back();
 add('Завтрак');assert.equal(value('mp-food-name'),'Черновик завтрака');assert.equal(value('mp-food-grams'),'123,5');
 click('[data-mp="date-prev"]');assert.notEqual(value('mp-date'),day);assert.equal(value('mp-food-name'),'');
 set('mp-food-name','Вчера');click('[data-mp="date-next"]');assert.equal(value('mp-date'),day);assert.equal(value('mp-food-name'),'Черновик завтрака');
 back();add('Обед');assert.equal(value('mp-food-name'),'Черновик обеда');assert.equal(value('mp-food-grams'),'200');
 assert.ok(Object.values(w.st.mealNutritionV1.days).every(d=>!d.extra?.length),'draft must not create recorded food');
 w.st={accountOwnerId:'bob'};w.openMealPlanner();add('Завтрак');assert.equal(value('mp-food-name'),'');
 console.log('PASS food draft isolation by date, meal and account; no automatic diary recording');
}finally{dom.window.close();}
