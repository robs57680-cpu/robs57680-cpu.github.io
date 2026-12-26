'use strict';
const $=q=>document.querySelector(q), rand=n=>Math.floor(Math.random()*n), pick=a=>a[rand(a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const KEY='course-nouvel-an', SIREN=4200;
const fresh=()=>({id:'cna-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''),phase:'setup',players:Sprites.defaults(),log:[],m:{},used:[],off:[],custom:[],nomat:[],matok:[],set:{min:15,max:30,vol:.7,pen:0},paused:false,left:0,nextAt:0,cur:null,lastCat:'',ny:false,won:{},gages:{},themes:[]});
let S; try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){} S=Object.assign(fresh(),S||{});
let awake=false, mock=0, photos=[], splashQ=[], splashing=null, spinT=0;
const scene=new Scene($('#race'),$('#tags'));

/* ---------- état dérivé ---------- */
const P=id=>S.players.find(p=>p.id===id), act=()=>S.players.filter(p=>p.active);
const score=id=>Math.max(0,S.log.reduce((s,l)=>s+(l.d[id]||0),0));
const hidden=()=>S.phase==='finale';
function ranks(){const sc={};S.players.forEach(p=>sc[p.id]=score(p.id));return S.players.map(p=>({id:p.id,av:p,active:p.active,score:sc[p.id],rank:1+S.players.filter(q=>sc[q.id]>sc[p.id]).length}));}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function changed(anim=true){save();scene.set({players:ranks(),hidden:hidden()},anim);ui();push();}
function addLog(label,d){S.log.push({id:Date.now()+'-'+rand(999),t:Date.now(),label,d});}

const nb=h=>h.replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* ---------- sons ---------- */
let AC,master; function audio(){try{AC=AC||new (window.AudioContext||webkitAudioContext)();AC.resume();if(!master){master=AC.createGain();master.connect(AC.destination);}}catch(e){}}
function tone(f,t=0,d=.15,type='square',v=.18,f2){if(!AC||!master||AC.state!=='running')return;master.gain.value=S.set.vol;const o=AC.createOscillator(),g=AC.createGain(),a=AC.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.linearRampToValueAtTime(f2,a+d);g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.001,a+d);o.connect(g);g.connect(master);o.start(a);o.stop(a+d+.02);}
const snd={siren(){for(let i=0;i<4;i++){tone(520,i*.9,.45,'sawtooth',.2,980);tone(980,i*.9+.45,.45,'sawtooth',.2,520);}},win(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i*.12,.22));},bad(){[330,277,220].forEach((f,i)=>tone(f,i*.2,.3,'sawtooth'));},tick(){tone(900,0,.06);},beep(){tone(660,0,.14);},gong(){tone(180,0,1.6,'triangle',.5);tone(271,0,1.2,'sine',.3);},pop(){tone(400,0,.12,'square',.15,900);},drum(){for(let i=0;i<22;i++)tone(110+rand(20),i*.09,.07,'triangle',.35);},fan(){[392,392,392,523,659,784,659,784,1047].forEach((f,i)=>{tone(f,i*.16,.3);tone(f/2,i*.16,.3,'triangle',.25);});}};

/* ---------- écrans brefs, l'un après l'autre ---------- */
function splash(o){if(o.first)splashQ.unshift(o);else splashQ.push(o);if(!splashing)nextSplash();}
function nextSplash(){const o=splashQ.shift(),el=$('#splash');splashing=o||null;if(!o){el.hidden=true;el.className='';return;}el.className=o.cls||'';el.innerHTML=nb(o.html);el.querySelectorAll('.who').forEach(w=>w.classList.toggle('many',w.children.length>3));el.hidden=false;paintAll(el);if(o.snd)snd[o.snd]();clearTimeout(nextSplash.t);nextSplash.t=setTimeout(nextSplash,o.ms||6000);}
const pl=(id,o)=>P(id)?`<div class="pl"><canvas data-av="${id}" data-o='${JSON.stringify(o||{legs:'stand',arms:'down'})}'></canvas>${esc(P(id).name)}</div>`:'';
function paintAll(el){el.querySelectorAll('canvas[data-av]').forEach(c=>P(c.dataset.av)&&Sprites.paint(c,P(c.dataset.av),JSON.parse(c.dataset.o)));}
const HAPPY={legs:'stand',arms:'up',face:'happy'};
const plur=n=>n+(Math.abs(n)>1?' points':' point');

/* ---------- défis ---------- */
const all=()=>[...DEFIS,...S.custom];
const mday=()=>{const d=new Date();return d.getHours()*60+d.getMinutes();};
const after=()=>S.ny||(new Date().getHours()<12);
const quiet=()=>{const m=mday();return m>=1420||m<15;};
function schedule(min){const a=S.set.min,b=Math.max(a,S.set.max);S.nextAt=Date.now()+(min??(a+Math.random()*(b-a)))*60000;S.left=0;}
const inWin=d=>{const m=mday();return d.win.some(([a,b])=>m>=a&&m<b);};
const hasMat=d=>!Object.keys(d.m||{}).some(k=>S.nomat.includes(k));
function eligible(){const n=act().length,ad=act().filter(p=>!p.kid).length;return all().filter(d=>!S.off.includes(d.id)&&hasMat(d)&&!d.newyear&&(!d.win||inWin(d))&&(!after()||d.calm!==false)&&(d.cat!=='duel'||(ad>=2&&(!d.judge||n>=3)))&&((!d.team&&!d.sides)||n>=4));}
function chooseDefi(kind){
  let e=eligible().filter(d=>kind?d.cat===kind:d.cat!=='photo'); if(!e.length)return null;
  let u=e.filter(d=>!S.used.includes(d.id)); if(!u.length){S.used=S.used.filter(id=>!e.find(d=>d.id===id));u=e;}
  const cats=[...new Set(u.map(d=>d.cat))],o=cats.filter(c=>c!==S.lastCat),c=pick(o.length?o:cats); return pick(u.filter(d=>d.cat===c));
}
function launch(what){
  if(S.phase!=='live'||S.cur)return;
  if(what==='roue')return wheel();
  let d=typeof what==='object'&&what?what:what?(all().find(x=>x.id===what)||chooseDefi(what)):null;
  if(!d){
    const ny=DEFIS.find(x=>x.newyear);
    if(S.ny&&!S.used.includes(ny.id)&&!S.off.includes(ny.id))d=ny;
    else if(d=eligible().find(x=>x.win&&!S.used.includes(x.id))){}
    else{const r=Math.random();if(r<.14&&S.lastCat!=='roue')return wheel();if(r<.28&&S.lastCat!=='photo')d=chooseDefi('photo');d=d||chooseDefi();}
  }
  if(d)open_(d);
}
function open_(d){
  const ids=shuffle(act().map(p=>p.id)),kids=act().filter(p=>p.kid),kid=kids[0],nm=id=>P(id)?.name||'?';let who=[],teams=null,judge=null;
  if(d.cat==='duel')who=ids.filter(i=>!P(i).kid).slice(0,2);
  if(d.judge){const o=ids.filter(i=>!who.includes(i)),k=o.find(i=>P(i).kid);judge=k&&Math.random()<.4?k:o[0];}
  if(d.team||d.sides){const k=d.sides||Math.max(2,Math.floor(ids.length/d.team));teams=Array.from({length:k},()=>[]);[...ids].sort((a,b)=>(P(b).kid?1:0)-(P(a).kid?1:0)).forEach((x,i)=>teams[i%k].push(x));teams=shuffle(teams);}
  const txt=d.d.replace('{couleur}',pick(COULEURS)).replace('{lettre}',pick(LETTRES)).replace(/\{A\}/g,nm(who[0])).replace(/\{B\}/g,nm(who[1])).replace(/\{J\}/g,nm(judge));
  const c=S.cur={kind:d.cat==='photo'?'photo':'defi',id:d.id,cat:d.cat,title:d.t,txt,pts:d.pts,who,teams,judge,secs:d.secs||0,sp:d.sp||'',q:d.q||'',at:Date.now()};if(d.auto)c.start=c.at+SIREN;
  if(d.m)c.mat=Object.keys(d.m).map(k=>MATERIEL[k]).join(', ');if(d.cat==='duel')c.bets={};
  const KN=kids.map(k=>k.name).join(' et '),many=kids.length>1;
  if(kid&&!judge&&d.cat==='vitesse'&&d.id!==8&&!d.q)c.adv=`${KN} ${many?'partent':'part'} avec 5 secondes d'avance !`;
  if(kid&&d.cat==='adresse')c.adv=`${KN} ${many?'ont':'a'} droit à un essai de plus !`;
  if(d.sp==='seq')c.seq=Array.from({length:6},()=>rand(SEQ.length)).map((x,i,a)=>i&&x===a[i-1]?(x+1)%SEQ.length:x);
  if(d.sp==='minute')c.stops={};
  if(d.sp==='mime')c.words=shuffle(MIMES);if(d.sp==='chanson')c.words=shuffle(CHANSONS);
  S.used.push(d.id);S.lastCat=d.cat;
  splash({cls:'siren',html:`<h2>${d.cat==='photo'?'PHOTO !':d.cat==='finale'?'FINALE !':'DÉFI SURPRISE !'}</h2>`,ms:SIREN-200,snd:'siren'});changed(false);
}
function closeCur(){S.cur=null;schedule();}
function wheel(){
  const v=pick(act());if(!v)return;const i=rand(GAGES.length);S.lastCat='roue';S.cur={kind:'roue',title:'Roue du chaos',who:[v.id],g:i,at:Date.now(),spin:SIREN,txt:GAGES[i][1],gage:GAGES[i][0]};
  S.gages[v.id]=(S.gages[v.id]||0)+1;splash({cls:'siren',html:'<h2>ROUE DU CHAOS !</h2>',ms:SIREN-200,snd:'siren'});changed(false);
}
function drawWheel(now){
  const c=S.cur,cv=$('#wheel>canvas'),g=cv.getContext('2d'),n=GAGES.length,a=Math.PI*2/n,e=Math.max(0,(now-c.at-c.spin)/1000),D=5.5,q=Math.min(1,e/D),end=Math.PI*2*6-(c.g+.5)*a-Math.PI/2,rot=end*(1-Math.pow(1-q,3));
  g.clearRect(0,0,900,900);const cols=['#ff5d6c','#ffb020','#ffd23f','#3ee6a8','#5cc8ff','#c792ff'];
  g.save();g.translate(450,460);g.rotate(rot);for(let i=0;i<n;i++){g.fillStyle=cols[i%6];g.beginPath();g.moveTo(0,0);g.arc(0,0,420,i*a,(i+1)*a);g.fill();g.save();g.rotate((i+.5)*a);g.fillStyle='#160f2e';g.font='500 32px Pix';g.textAlign='right';g.textBaseline='middle';g.fillText(GAGES[i][0],402,0,270);g.restore();}g.fillStyle='#160f2e';g.beginPath();g.arc(0,0,60,0,7);g.fill();g.restore();
  g.fillStyle='#fff';g.beginPath();g.moveTo(420,2);g.lineTo(480,2);g.lineTo(450,74);g.fill();
  const seg=Math.floor(rot/a);if(q<1&&seg!==spinT){spinT=seg;snd.tick();}
  const w=$('#wtxt'),st=q>=1?'done':'spin';if(w.dataset.k!==c.at+st){w.dataset.k=c.at+st;w.innerHTML=q>=1?`${pl(c.who[0],{legs:'stand',arms:'up',face:'grr'})}<h2>${esc(c.gage)}</h2>${esc(c.txt)}`:`${pl(c.who[0])}<h2>${esc(P(c.who[0])?.name)}, le sort va parler…</h2>`;paintAll(w);if(q>=1)snd.gong();}
}
let cardKey='',lastSec=-1;
function renderCur(){
  const c=S.cur,now=Date.now(),card=$('#card'),wh=$('#wheel'),show=c&&now-c.at>=SIREN-300;
  wh.hidden=!(show&&c.kind==='roue');card.hidden=!(show&&c.kind!=='roue');if(!show){cardKey='';return;}
  if(c.kind==='roue')return drawWheel(now);
  const el=now-(c.start||now),step=c.sp==='seq'&&c.start?Math.floor(el/1100):-1,playing=step>=0&&step<c.seq?.length;
  const key=c.at+'|'+!!c.start+'|'+step+'|'+(c.stops?Object.keys(c.stops).length:'')+JSON.stringify(c.bets||'');
  if(key!==cardKey){cardKey=key;const [cn,ck]=CATS[c.cat]||CATS.perso;card.style.setProperty('--k',ck);
    let ex='';
    if(c.teams)ex='<div class="who">'+c.teams.map(t=>'<div class="team">'+t.map(i=>pl(i)).join('')+'</div>').join('<div class="vs">/</div>')+'</div>';
    else if(c.who.length===2){const bt=w=>{const l=Object.keys(c.bets||{}).filter(i=>c.bets[i]===w);return `<div class="side">${pl(w)}<div class="bets">${l.map(i=>pl(i)).join('')}</div></div>`;};ex=`<div class="who">${bt(c.who[0])}<div class="vs">VS</div>${bt(c.who[1])}</div><p class="pari">Les autres parient : bon gagnant, +${plur(c.pts)} aussi !</p>`;}
    else if(c.judge)ex=`<div class="who">${pl(c.judge,{legs:'stand',arms:'wave',face:'happy'})}</div>`;
    if(c.sp==='seq'&&c.start){ex=playing?`<div class="seq" style="background:${SEQ[c.seq[step]][1]}">${SEQ[c.seq[step]][0]}</div>`:'<h2>À vous ! Récitez.</h2>';if(playing)tone(330+c.seq[step]*90,0,.3);}
    if(c.stops&&c.start){const done=act().every(p=>c.stops[p.id]);ex='<div class="who">'+Object.entries(c.stops).sort((a,b)=>Math.abs(a[1]-60)-Math.abs(b[1]-60)).map(([i,s])=>pl(i).replace('</div>',`<br>${done?s.toFixed(1).replace('.',',')+' s':'stop !'}</div>`)).join('')+'</div>'+(done?'':'<p>Le chrono tourne, et il est secret…</p>');}
    card.innerHTML=`<div class="cat">${cn}</div>${c.pts?`<div class="pts">+${plur(c.pts)}</div>`:''}<h2>${nb(esc(c.title))}</h2><p>${nb(esc(c.txt))}</p>${c.mat?`<div class="mat">Matériel : ${esc(c.mat)}</div>`:''}${c.adv?`<div class="adv">${nb(esc(c.adv))}</div>`:''}${ex}<div class="timer"></div>`;paintAll(card);}
  const t=card.querySelector('.timer');if(c.secs){const r=c.start?Math.min(c.secs,Math.max(0,Math.ceil(c.secs-el/1000))):c.secs;t.textContent=r;t.classList.toggle('low',r<=5);if(c.start&&r!==lastSec){lastSec=r;if(r===0&&!c.over){c.over=true;snd.gong();save();push();}else if(r<=5&&r>0)snd.beep();}}
}

/* ---------- missions secrètes : une file par joueur ---------- */
function deal(){
  S.m={};for(const [k,list,pool] of [[0,S.players.filter(p=>!p.kid),POOL.a],[1,S.players.filter(p=>p.kid),POOL.k]]){
    const all=[...pool.keys()],q=[...shuffle(all.filter(x=>!seen.has(x))),...shuffle(all.filter(x=>seen.has(x)))]; // les déjà vues en dernier recours
    list.forEach((p,i)=>S.m[p.id]={k,q:q.filter((_,n)=>n%list.length===i),i:0,done:0,read:false});}
}
const MAXM=3; // missions par personne
// Chaque mission a un code tiré de son texte. Celles déjà vues ne ressortent plus, même après une remise à zéro.
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.codePointAt(0))>>>0;return h.toString(36).slice(-5).toUpperCase();};
const POOL={a:new Map(SECRET.a.map(t=>['A'+hash(t),t])),k:new Map(SECRET.k.map(t=>['E'+hash(t),t]))},SK='course-missions-vues';
let seen=new Set();try{seen=new Set(JSON.parse(localStorage.getItem(SK))||[]);}catch(e){}
const keepSeen=()=>{try{localStorage.setItem(SK,JSON.stringify([...seen]));}catch(e){}};
const see=id=>{const m=S.m[id];if(m&&mission(id)){seen.add(m.q[m.i]);keepSeen();}};
const mission=id=>{const m=S.m[id];return m&&(m.done||0)<MAXM&&m.i<m.q.length?(m.k?POOL.k:POOL.a).get(m.q[m.i])||null:null;};
function missionEnd(id,by){const t=mission(id);if(!t)return;see(id);const m=S.m[id],w=by||id;m.i++;m.done=(m.done||0)+1;m.read=false;S.won[w]=S.won[w]||{};const k=by?'det':'mis';S.won[w][k]=(S.won[w][k]||0)+1;
  addLog(by?`${P(by).name} démasque ${P(id).name}`:`${P(id).name} réussit sa mission secrète`,{[w]:4});
  splash({cls:by?'bad':'',snd:by?'bad':'win',ms:9500,html:`<h2>${by?'Démasqué !':'Mission réussie !'}</h2><div class="who">${by?pl(id,{legs:'stand',arms:'up',face:'grr'})+pl(by,HAPPY):pl(id,HAPPY)}</div><p class="q">${esc(t)}</p><p>+4 points pour ${esc(P(w).name)}</p>`});scene.spot(by?id:w);changed();}

/* ---------- minuit ---------- */
const nextMid=()=>{if(mock)return mock;const d=new Date();d.setHours(24,0,0,0);return +d;};
let mid=0,fired={},partyTill=0;
function midnight(now){
  const el=$('#mid');if(partyTill){if(now<partyTill)return;partyTill=0;mock=0;mid=0;el.hidden=true;scene.fireworks(false);snd.pop();}
  if(!mid||mock)mid=nextMid();const d=(mid-now)/1000;
  if(d<=0){const was=mid,test=!!mock;mid=0;mock=0;fired={};if(now-was<120000){partyTill=now+30000;const y=new Date(was+3600000).getFullYear();scene.fireworks(true);el.hidden=false;el.innerHTML=`<div class="by">BONNE ANNÉE<br>${test?'(test)':new Date(was+3600000).getMonth()===0?y:'!'}</div>`;snd.fan();setTimeout(()=>snd.fan(),1800);S.players.forEach(p=>scene.cheer(p.id));}
    if(!test){S.ny=true;if(S.phase==='live')S.nextAt=Math.max(S.nextAt,now+15*60000);changed(false);}return;}
  if(d<=60||mock){const n=Math.ceil(d);el.hidden=false;if(el.dataset.n!==''+n){el.dataset.n=n;el.innerHTML=`<small>${n>10?'Tous ensemble devant l’écran !':''}</small><div class="n">${n}</div>`;n<=10?snd.beep():snd.tick();}return;}
  el.hidden=true;
  for(const [k,lim,low] of [['10',600,330],['5',300,90]])if(d<=lim&&d>low&&!fired[k]){fired[k]=1;midAlert(k);}
}
function midAlert(k){splash({first:true,cls:'',ms:10000,snd:'gong',html:`<h2>Minuit dans ${k} minutes !</h2><p>${k==='10'?'Terminez votre tour : tout le monde au salon.':'On pose les cartes, on se rassemble !'}</p>`});if(splashing&&splashQ[0]&&splashQ[0].html.includes('Minuit dans'))nextSplash();setTimeout(()=>snd.gong(),900);}

/* ---------- finale ---------- */
function trophies(r){
  const T={},left=new Set(r.map(x=>x.id)),give=(id,t)=>{if(left.has(id)){T[id]=t;left.delete(id);}},best=(k)=>{const a=[...left].map(i=>[i,(S.won[i]||{})[k]||0]).sort((a,b)=>b[1]-a[1])[0];return a&&a[1]>0?a[0]:null;};
  r.filter(x=>x.rank===1).forEach(x=>give(x.id,'Légende de la soirée'));
  [['det','Détective en chef'],['mis','Agent secret'],['defi','Machine à défis'],['pari','Nez creux des paris'],['jeu','Cerveau des plateaux']].forEach(([k,t])=>{const b=best(k);if(b)give(b,t);});
  const g=[...left].sort((a,b)=>(S.gages[b]||0)-(S.gages[a]||0))[0];if(g&&S.gages[g])give(g,'Chouchou du chaos');
  const L=shuffle(['Meilleure ambiance','Fair-play en or','Roi ou reine du suspense','Remontée… l’an prochain','Sourire de la soirée','Palme de la patience','Star des photos']);[...left].forEach((i,k)=>give(i,L[k%L.length]));return T;
}
function podium(){
  const r=ranks().sort((a,b)=>b.score-a.score),T=trophies(r),n=r.length,order=[...r];const arr=[];order.forEach((x,i)=>i%2?arr.unshift(x):arr.push(x));
  const el=$('#podium');el.innerHTML='<h2>Et le classement final est…</h2><div class="steps">'+arr.map(x=>`<div class="step" data-r="${x.rank}" style="--c:${x.av.color}"><div class="nm">${esc(x.av.name)}</div><div class="tr">${esc(T[x.id])}</div><canvas data-av="${x.id}" data-o='${JSON.stringify(x.rank===1?{...HAPPY,crown:1}:HAPPY)}'></canvas><div class="bl" style="height:calc(var(--u)*${Math.max(7,24-(x.rank-1)*3.6)})">${x.rank}<small>${plur(x.score)}</small></div></div>`).join('')+'</div>';paintAll(el);el.hidden=false;
  const rs=[...new Set(r.map(x=>x.rank))].sort((a,b)=>b-a);let t=1200;rs.forEach(k=>{if(k===1){setTimeout(()=>snd.drum(),t);t+=2200;}setTimeout(()=>{el.querySelectorAll(`[data-r="${k}"]`).forEach(e=>e.classList.add('on'));if(k===1){snd.fan();scene.fireworks(true);const w=r.filter(x=>x.rank===1).map(x=>x.av.name);el.querySelector('h2').textContent=(w.length>1?'Victoire partagée : ':/^[aeiouyhàâéèêëîïôù]/i.test(w[0])?'Victoire d’':'Victoire de ')+w.join(' et ')+' !';}else snd.pop();},t);t+=1900;});
}

/* ---------- photos ---------- */
const idb=fn=>new Promise(res=>{const r=indexedDB.open('course-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{autoIncrement:true});r.onerror=()=>res(null);r.onsuccess=()=>{const tx=r.result.transaction('p','readwrite'),q=fn(tx.objectStore('p'));tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>res(null);};});
idb(s=>s.getAll()).then(a=>{if(a)photos=[...a,...photos];push();});
let polaI=-1;setInterval(()=>{const el=$('#pola');if(!photos.length||hidden()){el.hidden=true;return;}polaI=(polaI+1)%photos.length;el.hidden=false;el.querySelector('img').src=photos[polaI].src;el.querySelector('figcaption').textContent=photos[polaI].theme||'Souvenir';},11000);
function photo(a){if(typeof a.src!=='string'||!a.src.startsWith('data:image/'))return;if(photos.some(p=>p.id===a.id))return;const p={id:a.id,src:a.src,theme:String(a.theme||'').slice(0,60)};photos.push(p);idb(s=>s.add(p));showPhoto(p,14000,'pop');if(S.cur?.kind==='photo'){closeCur();}changed(false);}
const showPhoto=(p,ms,s)=>splash({cls:'photo',ms,snd:s,html:`<img src="${esc(p.src)}" alt=""><p>${esc(p.theme)}</p>`});

/* ---------- commandes de la télécommande ---------- */
const CMD={
  players(a){if(S.phase==='setup'){S.players=a.list.slice(0,8);}else a.list.forEach(n=>{const p=P(n.id);if(p)Object.assign(p,n,{active:p.active,kid:p.kid,id:p.id});});changed(false);line();},
  start(){begin();},
  launch(a){launch(a.what);},
  postpone(a){if(S.cur&&S.phase==='live'){S.used=S.used.filter(i=>i!==S.cur.id);if(S.cur.kind==='roue')S.gages[S.cur.who[0]]--;S.cur=null;splashQ=[];nextSplash();}S.nextAt=Date.now()+5*60000;S.left=0;changed(false);},
  cancel(){if(!S.cur)return;if(S.phase==='finale'){S.cur=null;}else closeCur();splashQ=[];nextSplash();changed(false);},
  pause(){if(S.paused){S.paused=false;S.nextAt=Date.now()+Math.max(60000,S.left);}else{S.paused=true;S.left=Math.max(0,S.nextAt-Date.now());}changed(false);},
  timer(){const c=S.cur;if(!c)return;if(splashing?.cls==='siren'){splashQ=[];nextSplash();}c.at=Math.min(c.at,Date.now()-SIREN);c.start=Date.now();c.over=false;if(c.stops)c.stops={};cardKey='';lastSec=-1;snd.gong();changed(false);},
  stop(a){const c=S.cur;if(c?.stops&&c.start&&!c.stops[a.id]){c.stops[a.id]=Math.round((Date.now()-c.start)/100)/10;snd.pop();changed(false);}},
  bet(a){const c=S.cur;if(!c?.bets||c.who.includes(a.id)||!P(a.id)||c.judge===a.id)return;if(c.bets[a.id]===a.on)delete c.bets[a.id];else if(c.who.includes(a.on))c.bets[a.id]=a.on;snd.tick();changed(false);},
  nomat(a){if(!MATERIEL[a.k])return;S.nomat=S.nomat.includes(a.k)?S.nomat.filter(k=>k!==a.k):[...S.nomat,a.k];S.matok=S.matok.filter(k=>k!==a.k);changed(false);},
  matok(a){if(!MATERIEL[a.k])return;S.matok=S.matok.includes(a.k)?S.matok.filter(k=>k!==a.k):[...S.matok,a.k];S.nomat=S.nomat.filter(k=>k!==a.k);changed(false);},
  mSeen(a){see(a.id);push();},unsee(){seen.clear();keepSeen();push();},
  resolve(a){const c=S.cur;if(!c||c.kind!=='defi')return;let w=(a.ids||[]).filter(P);const d={};if(c.bets)w=w.filter(i=>c.who.includes(i)).slice(0,1);w.forEach(i=>{d[i]=c.pts;(S.won[i]=S.won[i]||{}).defi=(S.won[i].defi||0)+1;});splashQ=[];
    const good=c.bets&&w.length?Object.keys(c.bets).filter(i=>P(i)&&c.bets[i]===w[0]):[];good.forEach(i=>{d[i]=c.pts;(S.won[i]=S.won[i]||{}).pari=(S.won[i].pari||0)+1;});
    if(w.length){addLog(`${c.title} : ${w.map(i=>P(i).name).join(', ')}${good.length?` (bons paris : ${good.map(i=>P(i).name).join(', ')})`:''}`,d);splash({snd:'win',ms:6500,html:`<h2>${hidden()?'Quelle finale !':'Bravo !'}</h2><div class="who">${w.map(i=>pl(i,HAPPY)).join('')}</div>${good.length?`<p>Bien parié !</p><div class="who mini">${good.map(i=>pl(i,HAPPY)).join('')}</div>`:''}<p>+${plur(c.pts)}${w.length+good.length>1?' chacun':''}</p>`});}
    else splash({snd:'bad',ms:4000,cls:'bad',html:'<h2>Personne ne gagne !</h2>'});if(splashing?.cls==='siren')nextSplash();
    if(S.phase==='finale')S.cur=null;else closeCur();changed();w.forEach(i=>scene.cheer(i));},
  game(a){const d={};let place=1;(a.groups||[]).forEach(g=>{g.forEach(i=>{if(P(i))d[i]=Math.max(0,7-place);});place+=g.length;});if(!Object.keys(d).length)return;const n=String(a.name||'').trim().slice(0,40)||'Jeu de société',w=a.groups[0].filter(P);w.forEach(i=>{(S.won[i]=S.won[i]||{}).jeu=(S.won[i].jeu||0)+1;});
    addLog(`${n} : victoire de ${w.map(i=>P(i).name).join(' et ')}`,d);splash({snd:'win',ms:7000,html:`<p>${esc(n)}</p><h2>${w.map(i=>esc(P(i).name)).join(' et ')} !</h2><div class="who">${Object.keys(d).sort((x,y)=>d[y]-d[x]).map(i=>pl(i,d[i]===6?HAPPY:undefined).replace('</div>','<br>+'+d[i]+'</div>')).join('')}</div>`});changed();w.forEach(i=>scene.cheer(i));},
  mOk(a){missionEnd(a.id);},mBy(a){if(a.by!==a.id&&P(a.by))missionEnd(a.id,a.by);},
  mSkip(a){if(S.m[a.id]&&mission(a.id)){see(a.id);S.m[a.id].i++;S.m[a.id].read=false;changed(false);}},
  mRead(a){if(S.m[a.id]){see(a.id);S.m[a.id].read=true;changed(false);}},
  mWrong(a){if(!S.set.pen||!P(a.id))return;addLog(`Fausse accusation de ${P(a.id).name}`,{[a.id]:-1});splash({cls:'bad',snd:'bad',ms:5500,html:`<h2>Fausse accusation !</h2><div class="who">${pl(a.id,{legs:'stand',arms:'down',face:'grr'})}</div><p>${esc(P(a.id).name)} perd 1 point</p>`});changed();},
  adjust(a){if(P(a.id)&&(a.n>0||score(a.id)>0)){addLog(`Correction pour ${P(a.id).name}`,{[a.id]:a.n>0?1:-1});changed();}},
  undo(a){S.log=S.log.filter(l=>l.id!==a.id);changed();},
  sleep(a){const p=P(a.id);if(!p)return;p.active=!p.active;if(!p.active)splash({snd:'win',ms:9000,html:`<h2>${p.kid?'Bonne nuit':'À bientôt'} ${esc(p.name)} !</h2><div class="who">${pl(p.id,{...HAPPY,crown:1})}</div><p>Trophée spécial : ${pick(['Étoile de la soirée','Plus beau sourire','Grande énergie du réveillon'])}</p>`});changed(false);},
  toggle(a){S.off=S.off.includes(a.id)?S.off.filter(i=>i!==a.id):[...S.off,a.id];changed(false);},
  add(a){if(a.t&&a.d){S.custom.push({id:'c'+Date.now(),cat:'perso',pts:a.pts===2?2:1,secs:Math.min(600,Math.max(0,+a.secs||0)),t:String(a.t).slice(0,40),d:String(a.d).slice(0,220)});changed(false);}},
  del(a){S.custom=S.custom.filter(c=>c.id!==a.id);changed(false);},
  set(a){for(const k of ['min','max','vol','pen'])if(typeof a[k]==='number')S.set[k]=a[k];if(S.set.max<S.set.min)S.set.max=S.set.min;if((a.min||a.max)&&S.phase==='live'&&!S.paused)schedule();changed(false);if('vol'in a)snd.pop();},
  photo,slides(){shuffle(photos).slice(0,25).forEach(p=>showPhoto(p,5000));},skip(){nextSplash();},
  mid(){if(partyTill)return;midAlert('10');setTimeout(()=>{splashQ=[];nextSplash();mock=Date.now()+12000;},6000);},
  finale(){if(S.phase!=='live')return;S.cur=null;S.phase='finale';splashQ=[];nextSplash();open_(FINALE);changed(false);},
  reveal(){if(S.phase!=='finale')return;S.cur=null;S.phase='podium';splashQ=[];nextSplash();changed(false);podium();},
  resume(){$('#podium').hidden=true;scene.fireworks(false);S.phase='live';schedule();changed(false);},
  reset(a){const o=S;S=fresh();S.id=o.id;S.custom=o.custom;S.off=o.off;S.nomat=o.nomat;S.matok=o.matok;S.set=o.set;if(a.keep)S.players=o.players.map(p=>({...p,active:true}));photos=[];idb(s=>s.clear());$('#podium').hidden=true;$('#pola').hidden=true;scene.fireworks(false);splashQ=[];nextSplash();$('#start').hidden=false;changed(false);line();},
};
function run(m){if(m&&m.t==='cmd'&&Object.hasOwn(CMD,m.c)){try{CMD[m.c](m.a||{});}catch(e){console.error(e);}}}

/* ---------- liaisons ---------- */
let peer,conns=new Set(),bc;
const shot=()=>({t:'state',now:Date.now(),s:{...S,scores:Object.fromEntries(ranks().map(r=>[r.id,hidden()?null:r.score])),ranks:Object.fromEntries(ranks().map(r=>[r.id,r.rank])),miss:Object.fromEntries(S.players.map(p=>[p.id,mission(p.id)])),m:Object.fromEntries(Object.entries(S.m).map(([k,m])=>[k,{read:m.read,done:m.done||0,max:MAXM}])),id:0,used:S.used,seen:[...seen],stock:[...POOL.a.keys(),...POOL.k.keys()].filter(k=>!seen.has(k)).length,photos:photos.length,quiet:quiet(),splash:!!splashing}});
function push(){const m=shot();conns.forEach(c=>{if(c.open)c.send(m);});bc?.postMessage(m);}
function got(m,reply){if(!m)return;if(m.t==='hello')reply(shot());else if(m.t==='ping')reply({t:'pong'});else{run(m);if(m.c==='photo')reply({t:'photoOk',id:m.a?.id});}}
if('BroadcastChannel'in window){bc=new BroadcastChannel('course-nouvel-an');bc.onmessage=e=>got(e.data,x=>bc.postMessage(x));}
const qs=new URLSearchParams(location.search),dev=qs.get('peer');
const PO=dev?{host:dev.split(':')[0],port:+dev.split(':')[1],path:'/'}:{};
function link(t,c){const e=$('#link');e.textContent=t;e.className=c;}
function linkState(){if(conns.size)link('Téléphone connecté !','ok');else if(peer?.open)link('En attente du téléphone…','wait');}
function connect(){
  if(!window.Peer)return link('La télécommande par téléphone est indisponible : recharge la page.','err');
  peer=new Peer(S.id,{...PO,debug:0});
  peer.on('open',()=>{linkState();ui();});
  peer.on('connection',c=>{c.on('open',()=>{conns.add(c);c.send(shot());linkState();ui();if(!$('#start').hidden)snd.pop();});c.on('data',d=>{c.seen=Date.now();got(d,x=>c.open&&c.send(x));});const bye=()=>{conns.delete(c);linkState();ui();};c.on('close',bye);c.on('error',bye);c.seen=Date.now();});
  peer.on('disconnected',()=>{setTimeout(()=>{if(peer&&!peer.destroyed&&peer.disconnected)try{peer.reconnect();}catch(e){}},3000);});
  peer.on('error',e=>{if(e.type==='peer-unavailable')return;if(!conns.size)link(e.type==='unavailable-id'?'Reconnexion en cours, encore quelques secondes…':'Pas de connexion pour l’instant, nouvel essai…','err');if(['unavailable-id','network','server-error','socket-error','socket-closed'].includes(e.type)&&(peer.destroyed||!peer.open)&&!conns.size){clearTimeout(connect.t);connect.t=setTimeout(()=>{try{peer.destroy();}catch(e){}connect();},6000);}});
}
setInterval(()=>{conns.forEach(c=>{if(Date.now()-c.seen>25000){conns.delete(c);try{c.close();}catch(e){}linkState();ui();}});},5000);
function qr(){const u=new URL('telecommande.html',location.href);u.search=location.search;u.hash=S.id;const q=qrcode(0,'M');q.addData(u.href);q.make();$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:12,scalable:true});window.REMOTE=u.href;}

/* ---------- interface ---------- */
function line(){const e=$('#line');e.innerHTML=S.players.map(p=>pl(p.id)).join('');paintAll(e);}
function ui(){
  const live=S.phase!=='setup',c=[];
  if(live&&!conns.size)c.push('<span class="chip hot">Télécommande déconnectée : touche ici pour le QR code</span>');
  if(live&&(!AC||AC.state!=='running'))c.push('<span class="chip sun">Touche l’écran pour le son</span>');
  if(S.phase==='finale')c.push('<span class="chip sun">Classement secret !</span>');
  else if(live){const left=nextMid()-Date.now();if(left<600000)c.push(`<span class="chip hot">Minuit dans ${Math.ceil(left/60000)} min</span>`);else if(S.paused)c.push('<span class="chip">Défis en pause</span>');else if(!S.cur){const m=S.nextAt-Date.now();c.push(`<span class="chip${m<120000&&!quiet()?' hot':''}">${quiet()?'Place à la fête':m<120000?'Un défi approche…':'Prochain défi : ???'}</span>`);}}
  const h=c.join('');if($('#chips').innerHTML!==h)$('#chips').innerHTML=h;
  const f=hidden()?'':S.log.slice(-3).reverse().map(l=>`<div>${esc(l.label)}</div>`).join('');if($('#feed').innerHTML!==f)$('#feed').innerHTML=f;
  const d=new Date();$('#clock').textContent=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  $('#go').textContent=live?'Reprendre la soirée':'Commencer la soirée';
}
function begin(){if(S.phase==='setup'){S.phase='live';deal();schedule();splash({snd:'fan',ms:5000,html:'<h2>À vos marques…</h2><p>Que la course commence !</p>'});}$('#start').hidden=true;changed(false);}
let lock;async function wake(){try{lock=await navigator.wakeLock.request('screen');}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&awake)wake();});
for(const ev of ['pointerdown','click'])document.addEventListener(ev,()=>{awake=true;audio();if(!lock||lock.released)wake();setTimeout(ui,300);});
const toggleQR=()=>{$('#start').hidden=S.phase==='setup'?false:!$('#start').hidden;};
$('header').addEventListener('click',toggleQR);
$('#go').onclick=()=>{try{const r=document.documentElement;(r.requestFullscreen||r.webkitRequestFullscreen)?.call(r)?.catch?.(()=>{});}catch(e){}audio();setTimeout(begin,200);};
$('#here').onclick=()=>window.open('telecommande.html'+location.search+'#local','telecommande','width=440,height=860');
document.addEventListener('keydown',e=>{if(e.key==='q'||e.key==='Q')toggleQR();});
setInterval(()=>{const now=Date.now();midnight(now);renderCur();
  if(S.phase==='live'&&!S.paused&&!S.cur&&!splashing&&!partyTill&&!mock&&now>=S.nextAt&&!quiet()&&$('#start').hidden)launch();},100);
setInterval(ui,1000);setInterval(push,8000);
if(S.phase==='live'&&S.nextAt<Date.now())schedule(2);
if(S.phase==='podium')podium();
if(S.phase==='live'&&Object.values(S.m).some(m=>typeof m.q[0]==='number'))deal(); // ancienne version
if(qs.get('decor'))scene.force=qs.get('decor');
qr();line();changed(false);connect();
