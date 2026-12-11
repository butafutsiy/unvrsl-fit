'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalize,createClient,searchQuery}=require('../meal-food-search.js');
const product={code:'12345678',product_name:'Snickers',countries_tags:['en:russia'],quantity:'50.5 g',nutriments:{'energy-kcal_100g':500,proteins_100g:7.8,fat_100g:26,carbohydrates_100g:58}};
test('Russian brand aliases and international fallback',async()=>{
 assert.equal(searchQuery('Экспонента'),'Exponenta');
 assert.equal(searchQuery('сникерс'),'Snickers');
 const urls=[],client=createClient(async url=>{urls.push(url);return url.includes('search.openfoodfacts.org')?{ok:false,status:503}:{ok:true,json:async()=>({products:[product],count:1})}});
 const result=await client.search('сникерс');assert.equal(result.foods.length,1);assert.equal(result.foods[0].localMarket,true);assert.equal(result.foods[0].complete,true);assert.equal(result.foods[0].pack,'50.5 g');
 assert.match(urls[0],/q=Snickers/);assert.match(urls[1],/action=process/);assert.match(urls[1],/search_terms=Snickers/);
});
test('modern hits are accepted and a rate limit is not bypassed',async()=>{
 const client=createClient(async()=>({ok:true,json:async()=>({hits:[product],count:1,page_count:1})}));
 assert.equal((await client.search('snickers')).foods[0].raw.k,500);
 let count=0;const limited=createClient(async()=>{count++;return {ok:false,status:429}});
 await assert.rejects(limited.search('snickers'),/минуту/);assert.equal(count,1);
});
