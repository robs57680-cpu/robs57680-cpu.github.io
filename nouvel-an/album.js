'use strict';
const $=q=>document.querySelector(q),id=location.hash.slice(1),dev=new URLSearchParams(location.search).get('peer'),PO=dev?{host:dev.split(':')[0],port:+dev.split(':')[1],path:'/'}:{};
let items=null,files=new Map(),peer,conn,last=0,tries=0;
const msg=t=>$('#msg').textContent=t;
const slug=s=>(s||'photo').normalize('NFD').replace(/[^\w ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'photo';
function toFile(src,theme,n){const [h,b]=src.split(','),bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new File([u],`nouvel-an-${String(n).padStart(2,'0')}-${slug(theme)}.jpg`,{type:(h.match(/data:([^;]+)/)||[])[1]||'image/jpeg'});}
function next(){const x=items.find(i=>!files.has(i.id));$('#bar i').style.width=(items.length?files.size/items.length*100:0)+'%';
  if(x)return conn.send({t:'get',id:x.id});
  msg(items.length?`${items.length} photo${items.length>1?'s':''} prête${items.length>1?'s':''} !`:'Pas encore de photo dans l’album.');$('#all').disabled=!items.length;}
function got(m){last=Date.now();
  if(m.t==='list'){items=m.items;if(items.some(i=>!files.has(i.id)))msg('Réception des photos… garde cette page ouverte.');next();}
  if(m.t==='ph'&&items){const n=items.findIndex(i=>i.id===m.id);if(n<0||files.has(m.id))return next();
    if(!m.src.startsWith('data:image/')){items.splice(n,1);return next();}
    const f=toFile(m.src,items[n].theme,n+1);files.set(m.id,f);const e=document.createElement('figure'),i=document.createElement('img'),c=document.createElement('figcaption');i.src=URL.createObjectURL(f);i.alt=items[n].theme;c.textContent=items[n].theme||'Souvenir';e.append(i,c);$('#g').append(e);next();}}
const done=()=>items&&items.every(i=>files.has(i.id));
function dial(){if(done())return;tries++;last=Date.now();try{peer?.destroy();}catch(e){}const p=peer=new Peer({...PO,debug:0}),again=()=>{if(p!==peer||done())return;msg(tries>3?'L’écran de la soirée ne répond pas. Vérifie qu’il est allumé et que tu es sur le même Wi-Fi.':'Connexion à l’écran de la soirée…');clearTimeout(dial.t);dial.t=setTimeout(dial,3000);};
  p.on('open',()=>{conn=p.connect(id,{reliable:true});conn.on('open',()=>conn.send({t:'list'}));conn.on('data',got);conn.on('close',again);conn.on('error',again);});p.on('error',again);}
setInterval(()=>{if(!done()&&Date.now()-last>15000)dial();},3000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!done()&&Date.now()-last>5000)dial();});
$('#all').onclick=async()=>{const L=items.map(i=>files.get(i.id)).filter(Boolean);
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:L})){try{await navigator.share({files:L});return;}catch(e){if(e.name==='AbortError')return;}}
  for(const f of L){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();await new Promise(r=>setTimeout(r,350));}};
if(!id)msg('Scanne le QR code affiché sur l’écran de la soirée.');else if(!window.Peer)msg('Recharge la page.');else dial();
