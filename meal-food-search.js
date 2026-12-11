'use strict';
(function(root){
  const fields='code,product_name,product_name_ru,brands,nutriments,nutrition_data_per,serving_size,quantity,categories_tags,countries_tags';
  const aliases=[[/экспонент[ауы]?/giu,'Exponenta'],[/сникерс(?:а|ом)?/giu,'Snickers'],[/бомб\s*бар/giu,'Bombbar'],[/кока[ -]?кола/giu,'Coca-Cola'],[/нутелла/giu,'Nutella'],[/орео/giu,'Oreo'],[/твикс/giu,'Twix'],[/марс(?=\s|$)/giu,'Mars'],[/баунти/giu,'Bounty'],[/киндер/giu,'Kinder'],[/данон/giu,'Danone'],[/активиа/giu,'Activia']];
  const searchQuery=q=>aliases.reduce((s,[re,to])=>s.replace(re,to),String(q).trim());
  const numeric=v=>v!==undefined&&v!==null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
  function normalize(p){
    if(!p||!/^\d{4,24}$/.test(String(p.code||'')))return null;
    const n=p.nutriments||{},raw={k:numeric(n['energy-kcal_100g']),p:numeric(n.proteins_100g),f:numeric(n.fat_100g),c:numeric(n.carbohydrates_100g)};
    if(raw.k===null&&numeric(n['energy-kj_100g'])!==null)raw.k=Math.round(Number(n['energy-kj_100g'])/4.184*10)/10;
    const complete=Object.values(raw).every(v=>v!==null)&&raw.k<=1000&&raw.p+raw.f+raw.c<=100.5;
    const volume=/(?:^|[\s\d])(?:ml|cl|мл|l|л)(?:$|\s)/i.test(String(p.quantity||'')+' '+String(p.serving_size||''))||String(p.nutrition_data_per||'').includes('ml')||(p.categories_tags||[]).some(t=>['en:beverages','en:milks'].includes(t));
    const code=String(p.code),brand=Array.isArray(p.brands)?p.brands.join(', '):String(p.brands||''),title=String(p.product_name_ru||(typeof p.product_name==='object'?(p.product_name.ru||p.product_name.en||p.product_name.main||Object.values(p.product_name).find(x=>typeof x==='string')):p.product_name)||'Продукт '+code).slice(0,100);
    return {key:'off:'+code,id:'off-'+code,name:(title+(brand?' · '+brand:'' )).slice(0,120),raw,complete,pack:String(p.quantity||'').slice(0,60),localMarket:(p.countries_tags||[]).some(t=>['en:russia','en:belarus','en:kazakhstan'].includes(t)),unit:volume?'ml':'g',source:'Open Food Facts',sourceInfo:{provider:'openfoodfacts',code,url:'https://world.openfoodfacts.org/product/'+code,license:'ODbL',unitEstimated:volume&&!String(p.nutrition_data_per||'').includes('ml'),fetchedAt:new Date().toISOString()}};
  }
  function createClient(fetcher=root.fetch?.bind(root),clock=()=>Date.now()){
    const cache=new Map(),requests=[];
    // Only the UNVRSL endpoint receives session proof; OFF receives product terms alone.
    async function proxy(query,page,signal){
      let context=root;try{if(root.parent&&root.parent!==root&&root.parent.location.origin===root.location.origin)context=root.parent}catch(_){}
      let token='',initData='';try{token=(await context.cloud?.client?.auth?.getSession())?.data?.session?.access_token||''}catch(_){}try{initData=root.Telegram?.WebApp?.initData||''}catch(_){}
      if(!token&&!initData)return null;if(signal?.aborted)return null;
      const ctrl=new AbortController(),abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,16000);
      try{const response=await fetcher('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-food-search',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({query,page,...(!token&&initData?{initData}:{})})});if(response.status===429){const e=Error('База ограничила запросы. Повтори через минуту.');e.status=429;throw e;}if(!response.ok)return null;const data=await response.json();return Array.isArray(data.products)?data:null;}catch(e){if(signal?.aborted||e.status===429)throw e;return null;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
    }
    async function get(url,kind,signal){
      const saved=cache.get(url);if(saved&&clock()-saved.at<3600000)return saved.data;
      const now=clock();while(requests.length&&now-requests[0].at>=60000)requests.shift();
      if(requests.filter(r=>r.kind===kind).length>=(kind==='search'?8:12))throw Error('Слишком много запросов. Подожди минуту и повтори.');
      if(!fetcher)throw Error('Онлайн-поиск недоступен в этом браузере');
      requests.push({at:now,kind});
      const controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
      const timer=setTimeout(abort,15000);
      try{const response=await fetcher(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok){const e=Error(response.status===429?'База ограничила запросы. Повтори через минуту.':'База продуктов временно недоступна. Попробуй позже.');e.status=response.status;throw e;}const data=await response.json();cache.set(url,{at:clock(),data});if(cache.size>60)cache.delete(cache.keys().next().value);return data;}
      catch(err){if(signal?.aborted)throw err;if(err.name==='AbortError')throw Error('База долго отвечает. Попробуй ещё раз.');throw err;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
    }
    return {
      async search(query,page=1,signal){query=String(query||'').trim();if(query.length<2||query.length>100)throw Error('Введи от 2 до 100 символов');if(!Number.isInteger(page)||page<1||page>20)throw Error('Некорректная страница');
        if(/^\d{8,14}$/.test(query)){const food=await this.product(query,signal);return {foods:food?[food]:[],more:false};}
        const term=searchQuery(query),params=new URLSearchParams({search_terms:term,action:'process',json:'1',page_size:'20',page:String(page),fields,lc:'ru',app_name:'UNVRSLFIT',app_version:'729'});
        const proxied=await proxy(term,page,signal);
        if(proxied){const foods=proxied.products.map(normalize).filter(Boolean);return {foods:foods.sort((a,b)=>Number(b.localMarket)-Number(a.localMarket)||Number(b.complete)-Number(a.complete)),more:page<20&&Number(proxied.count)>page*20};}
        if(signal?.aborted)throw Error('Поиск отменён');
        const modern=new URLSearchParams({q:term.replace(/[+!(){}\[\]^"~*?:\\/]/g,' '),page_size:'20',page:String(page),fields,langs:'ru,en'});
        const urls=['https://search.openfoodfacts.org/search?'+modern,'https://world.openfoodfacts.org/cgi/search.pl?'+params];
        let last;
        for(const url of urls){try{
          const d=await get(url,'search',signal),items=d.hits??d.products;
          if(!Array.isArray(items))throw Error('База вернула неожиданный ответ');
          const foods=items.map(x=>normalize(x._source||x)).filter(Boolean);
          if((!foods.length||!foods.some(f=>f.complete))&&url.includes('search.openfoodfacts.org')&&page===1)continue;
          return {foods:foods.sort((a,b)=>Number(b.localMarket)-Number(a.localMarket)||Number(b.complete)-Number(a.complete)),more:page<20&&(Number(d.count)>page*20||Number(d.page_count)>page&&Array.isArray(d.hits))};
        }catch(e){if(signal?.aborted||e.status===429||/Слишком много/.test(e.message))throw e;last=e;}}
        if(last)throw last;return {foods:[],more:false};
      },
      async product(code,signal){if(!/^\d{4,24}$/.test(String(code)))throw Error('Проверь штрихкод');const proxied=await proxy(String(code),1,signal);if(proxied)return normalize(proxied.products[0]);if(signal?.aborted)throw Error('Поиск отменён');const d=await get('https://world.openfoodfacts.org/api/v2/product/'+code+'?'+new URLSearchParams({fields,app_name:'UNVRSLFIT',app_version:'498'}),'product',signal);return d.status===0?null:normalize(d.product);}
    };
  }
  const api={normalize,createClient,searchQuery};if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLFoodSearch=api;
})(typeof window==='object'?window:globalThis);
