const VERSION=14;
// Compare avec la version en ligne, sans passer par le cache
let NEWV=0;async function checkVersion(){try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(r.ok)NEWV=(await r.json()).v||0;}catch(e){}return NEWV;}
async function updateApp(){try{const f=[location.pathname,...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.src||e.href)];await Promise.all(f.map(u=>fetch(u,{cache:'reload'}).catch(()=>{})));}catch(e){}location.reload();}
