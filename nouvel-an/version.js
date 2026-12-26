const VERSION=19;
// Compare avec la version en ligne, sans passer par le cache
let NEWV=0;async function checkVersion(){try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(r.ok)NEWV=(await r.json()).v||0;}catch(e){}return NEWV;}
async function updateApp(){try{const f=[location.pathname,...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.src||e.href)];await Promise.all(f.map(u=>fetch(u,{cache:'reload'}).catch(()=>{})));}catch(e){}await leave();location.reload();}
// Safari sur iPad peut rester figé si la page change en plein écran
async function leave(){try{const d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);await new Promise(r=>setTimeout(r,700));}}catch(e){}}
