/* Personal progress links always use light monochrome, independently of app preferences. */
(function(W,D){
 'use strict';
 function apply(){const root=D.documentElement;root.dataset.theme='light';root.dataset.accentMode='mono';root.style.colorScheme='light';const ink='#27272a';for(const name of ['--accent','--green','--green2','--purple','--action'])root.style.setProperty(name,ink);root.style.setProperty('--action-text','#ffffff');const palette=D.querySelector('meta[name="theme-color"]'),scheme=D.querySelector('meta[name="color-scheme"]');if(palette)palette.content='#f4f5f8';if(scheme)scheme.content='light';}
 apply();D.addEventListener('DOMContentLoaded',apply,{once:true});
})(window,document);
