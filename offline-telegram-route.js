'use strict';
(function(W){
 const p=new URLSearchParams(W.location.search),h=new URLSearchParams(W.location.hash.replace(/^#/,'')),raw=new URLSearchParams(h.get('tgWebAppData')||p.get('tgWebAppData')||'');
 if(p.get('full')==='1')return;
 const launch=[raw.get('start_param'),p.get('tgWebAppStartParam'),h.get('tgWebAppStartParam')].find(x=>/^(?:ufp_[A-Za-z0-9_-]{43}|ufpv_[a-f0-9]{32}|ufb_[a-f0-9]{32})$/.test(x||''));
 if(!launch)return;
 const u=new URL(launch.startsWith('ufb_')?'booking.html':'progress.html',W.location.href);u.search=W.location.search;u.searchParams.set('view','telegram');u.hash=W.location.hash;W.location.replace(u.href);
})(window);
