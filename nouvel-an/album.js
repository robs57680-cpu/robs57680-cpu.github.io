'use strict';
const $=q=>document.querySelector(q),[id]=location.hash.slice(1).split('.'),dev=new URLSearchParams(location.search).get('peer'),PO=dev?{host:dev.split(':')[0],port:+dev.split(':')[1],path:'/'}:{};
let items=null,files=new Map(),peer,conn,last=0,tries=0;
const msg=t=>$('#msg').textContent=t;
const slug=s=>(s||'photo').normalize('NFD').replace(/[^\w ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'photo';
const EXT={'image/jpeg':'jpg','image/png':'png','image/heic':'heic','image/heif':'heif','image/webp':'webp'};
// Chaque photo arrive par morceaux et garde ses octets d'origine
let cur=null;
const total=()=>items.reduce((s,x)=>s+x.size,0),have=()=>items.reduce((s,x)=>s+(files.get(x.id)?.size||0),0)+(cur?cur.parts.reduce((s,b)=>s+(b?b.byteLength:0),0):0);
function ask(){while(cur&&cur.next<cur.x.n&&cur.next-cur.got<4)conn.send({t:'get',id:cur.x.id,i:cur.next++});}
function next(){const x=items.find(i=>!files.has(i.id));
  if(x){cur={x,parts:[],got:0,next:0};return ask();}
  cur=null;$('#bar i').style.width=items.length?'100%':'0';msg(items.length?`${items.length} photo${items.length>1?'s':''} prête${items.length>1?'s':''}, en qualité d’origine !`:'Pas encore de photo dans l’album.');label();}
function got(m){last=Date.now();if(m.t==='recap'){const n=Recap.rev();Recap.load(m);people(m);if(n===Recap.rev())return;}Mots.got(m);
  if(m.t==='list'){items=m.items;if(items.some(i=>!files.has(i.id)))msg(`Réception de ${items.length} photo${items.length>1?'s':''} (${Math.ceil(total()/1048576)} Mo)… garde cette page ouverte.`);next();}
  if(m.t==='part'&&cur&&m.id===cur.x.id&&!cur.parts[m.i]){cur.parts[m.i]=m.buf;cur.got++;$('#bar i').style.width=have()/total()*100+'%';if(cur.got<cur.x.n)return ask();
    const x=cur.x,n=items.indexOf(x)+1,f=new File(cur.parts,`nouvel-an-${String(n).padStart(2,'0')}-${slug(x.theme)}.${EXT[x.type]||'jpg'}`,{type:x.type});files.set(x.id,f);
    const e=document.createElement('figure'),i=document.createElement('img'),c=document.createElement('figcaption');i.loading='lazy';i.src=URL.createObjectURL(f);i.alt=x.theme;c.textContent=x.theme||'Souvenir';e.append(i,c);$('#g').append(e);next();}}
// Enregistrement : par lots, car un téléphone refuse de partager trop de gros fichiers d'un coup
let lots=[],lot=0;const touch=matchMedia('(pointer:coarse)').matches;
function label(){const L=items.map(i=>files.get(i.id)).filter(Boolean);lots=[];lot=0;let w=0;for(const f of L){let q=lots[lots.length-1];if(!q||(touch&&(q.length>=10||w+f.size>50e6))){lots.push(q=[]);w=0;}q.push(f);w+=f.size;}name();}
function name(){const b=$('#all');b.disabled=!lots.length;if(lots.length<2){b.textContent='Tout enregistrer';return;}const a=lots.slice(0,lot).reduce((s,l)=>s+l.length,0);b.textContent=`Enregistrer les photos ${a+1} à ${a+lots[lot].length}`;}
const done=()=>items&&items.every(i=>files.has(i.id));
const fini=()=>done()&&(tries>25||Mots.fini());
function dial(){if(fini())return;tries++;last=Date.now();try{peer?.destroy();}catch(e){}const p=peer=new Peer({...PO,debug:0}),again=()=>{if(p!==peer||fini())return;if(!done())msg(tries>3?'L’écran de la soirée ne répond pas. Vérifie qu’il est allumé et que tu es sur le même Wi-Fi.':'Connexion à l’écran de la soirée…');clearTimeout(dial.t);dial.t=setTimeout(dial,done()?6000:3000);};
  p.on('open',()=>{conn=p.connect(id,{reliable:true});conn.on('open',()=>conn.send({t:'list'}));conn.on('data',got);conn.on('close',again);conn.on('error',again);});p.on('error',again);}
setInterval(()=>{if(conn?.open)conn.send({t:'etat'});if(!fini()&&Date.now()-last>15000)dial();},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!fini()&&Date.now()-last>5000)dial();});
$('#all').onclick=async()=>{const L=lots[lot];if(!L)return;
  if(touch&&navigator.canShare?.({files:L})){try{await navigator.share({files:L});}catch(e){if(e.name==='AbortError')return;return save(L);}}else await save(L);
  if(lots.length>1){lot=(lot+1)%lots.length;name();}};
async function save(L){for(const f of L){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();await new Promise(r=>setTimeout(r,350));}}
/* ---------- question, message, puis photos ---------- */
const nbsp=s=>s.replace(/ ([!?:;»])/g,'\u00a0$1');let mine=null;
const see=k=>{for(const s of ['q','mot','film','stats','mots','photos'])$('#'+s).hidden=s!==k;$('#tabs').hidden=k==='q';document.querySelectorAll('#tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.s===k);b.setAttribute('aria-pressed',b.dataset.s===k);});Recap.show(k);Mots.show();scrollTo(0,0);};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>see(b.dataset.s==='mot'&&!mine?'q':b.dataset.s));
document.addEventListener('click',()=>{if(!see.l)navigator.wakeLock?.request('screen').then(l=>{see.l=l;l.addEventListener('release',()=>see.l=null);}).catch(()=>{});});
// Les joueurs et le classement viennent de l'écran : chacun touche son avatar et reçoit le message de sa place.
let R=null,grid='';
function people(m){R=m;$('#direct').hidden=!!m.fini;$('#places').hidden=!m.fini;$('#att').textContent=m.fini?'Touche ton avatar, un message t’attend.':'La partie n’est pas terminée. Ton message arrivera ici à la fin !';
  const k=JSON.stringify(m.pl);if(k===grid)return;grid=k;$('#places').innerHTML='';
  m.pl.forEach((p,i)=>{const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span');Sprites.paint(c,p);s.textContent=p.name;b.append(c,s);b.style.setProperty('--c',p.color);if(i===m.pl.length-1&&m.pl.length%2)b.className='last';b.onclick=()=>answer(p.id);$('#places').append(b);});}
function answer(id){mine=id;Recap.me(id);Mots.who(id);const r=Recap.rank(id),n=R.pl.length,k=r===1?0:n>2&&Recap.isLast(id)?5:Math.min(r-1,4),m=MESSAGES[k],pl=R.pl.find(p=>p.id===id),e=$('#mot');
  e.innerHTML='<canvas></canvas><p class="rg"></p><h1></h1><p class="tx"></p><button class="big" style="margin-top:24px">Écrire un petit mot aux autres</button><button class="full">Revivre la soirée</button><button class="full">Ce n’est pas moi</button>';
  Sprites.paint(e.querySelector('canvas'),pl,m.o);e.querySelector('.rg').textContent=`${pl.name}, ${r===1?'1re place':k===5?'dernière place':r+'e place'}`;e.querySelector('h1').textContent=nbsp(m.t);e.querySelector('.tx').textContent=nbsp(n===6?m.d:m.d.replace('les cinq autres','les autres'));
  if(m.ps){const p=document.createElement('p');p.className='ps';p.textContent=nbsp(m.ps);e.querySelector('.tx').after(p);}
  const [w,a,b]=e.querySelectorAll('button');w.onclick=()=>see('mots');a.onclick=()=>see('film');b.onclick=()=>see('q');see('mot');}
$('#direct').onclick=()=>see('photos');
setInterval(()=>{if(!R?.fini&&conn?.open)conn.send({t:'recap'});},4000);
$('#back').onclick=()=>see(mine?'mot':'q');
if(!id)msg('Scanne le QR code affiché sur l’écran de la soirée.');else if(!window.Peer)msg('Recharge la page.');else dial();
