'use strict';
const $=q=>document.querySelector(q), rand=n=>Math.floor(Math.random()*n), pick=a=>a[rand(a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const DEMO=new URLSearchParams(location.search).has('demo'),REAL='course-nouvel-an',KEY=REAL+(DEMO?'-demo':''), SIREN=4200;
const fresh=()=>({id:'cna-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''),phase:'setup',players:Sprites.defaults(),log:[],m:{},used:[],off:[],custom:[],nomat:[],matok:[],set:{min:10,max:20,vol:.7,pen:1,r:2},photoAt:0,paused:false,left:0,nextAt:0,cur:null,lastCat:'',ny:false,won:{},gages:{},since:0,shoots:0,ev:[],words:{},wdone:[],wopen:false,alb:'cna-a'+Array.from(crypto.getRandomValues(new Uint8Array(14)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''),albOn:false,albShow:false});
let S; try{S=DEMO?null:JSON.parse(localStorage.getItem(KEY))}catch(e){} S=Object.assign(fresh(),S||{});if(!S.set.r)Object.assign(S.set,{min:10,max:20,r:1});if(S.set.r<2)Object.assign(S.set,{pen:1,r:2}); // une fausse accusation coûte 1 point
if(DEMO){let r=null;try{r=JSON.parse(localStorage.getItem(REAL));}catch(e){}Demo.fill(S,r);}
let awake=false, mock=0, photos=[], splashQ=[], splashing=null, spinT=0;
const scene=new Scene($('#race'),$('#tags'));

/* ---------- état dérivé ---------- */
const P=id=>S.players.find(p=>p.id===id), act=()=>S.players.filter(p=>p.active);
const score=id=>Math.max(0,S.log.reduce((s,l)=>s+(l.d[id]||0),0));
const hidden=()=>S.phase==='finale';
function ranks(){const sc={};S.players.forEach(p=>sc[p.id]=score(p.id));return S.players.map(p=>({id:p.id,av:p,active:p.active,score:sc[p.id],rank:1+S.players.filter(q=>sc[q.id]>sc[p.id]).length}));}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function changed(anim=true){save();scene.set({players:ranks(),hidden:hidden()},anim);ui();push();}
// k = famille (jeu, defi, mission, corr) et x = détails, pour le film de la soirée et les statistiques
function addLog(label,d,k,x){S.log.push({id:Date.now()+'-'+rand(999),t:Date.now(),label,d,k,...(x?{x}:{})});}
const addEv=(label,k)=>S.ev.push({t:Date.now(),label,k,at:S.cur?.at||0});
const recap=()=>({t:'recap',fini:S.phase==='podium',pl:S.players,log:S.log,ev:S.ev,gages:S.gages});

const nb=h=>h.replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* ---------- sons ---------- */
let AC,master; function audio(){try{AC=AC||new (window.AudioContext||webkitAudioContext)();AC.resume();if(!master){master=AC.createGain();master.connect(AC.destination);}}catch(e){}}
function tone(f,t=0,d=.15,type='square',v=.18,f2){if(!AC||!master||AC.state!=='running')return;master.gain.value=S.set.vol;const o=AC.createOscillator(),g=AC.createGain(),a=AC.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.linearRampToValueAtTime(f2,a+d);g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.001,a+d);o.connect(g);g.connect(master);o.start(a);o.stop(a+d+.02);}
const snd={siren(){for(let i=0;i<4;i++){tone(520,i*.9,.45,'sawtooth',.2,980);tone(980,i*.9+.45,.45,'sawtooth',.2,520);}},win(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i*.12,.22));},bad(){[330,277,220].forEach((f,i)=>tone(f,i*.2,.3,'sawtooth'));},tick(){tone(900,0,.06);},beep(){tone(660,0,.14);},snap(){tone(2200,0,.03,'square',.3);tone(700,.07,.06,'square',.25);},gong(){tone(180,0,1.6,'triangle',.5);tone(271,0,1.2,'sine',.3);},pop(){tone(400,0,.12,'square',.15,900);},drum(){for(let i=0;i<22;i++)tone(110+rand(20),i*.09,.07,'triangle',.35);},fan(){[392,392,392,523,659,784,659,784,1047].forEach((f,i)=>{tone(f,i*.16,.3);tone(f/2,i*.16,.3,'triangle',.25);});}};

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
const isNy=()=>S.ny&&Date.now()-(S.nyAt||0)<12*3600000; // seulement la nuit du passage à la nouvelle année
const after=()=>isNy()||(new Date().getHours()<12);
const quiet=()=>{const m=mday();return m>=1420||m<15;};
function schedule(min){const a=S.set.min,b=Math.max(a,S.set.max);S.nextAt=Date.now()+(min??(a+Math.random()*(b-a)))*60000;S.left=0;}
const inWin=d=>{const m=mday();return d.win.some(([a,b])=>m>=a&&m<b);};
const hasMat=d=>!Object.keys(d.m||{}).some(k=>S.nomat.includes(k));
function eligible(){const n=act().length,ad=act().filter(p=>!p.kid).length;return all().filter(d=>!S.off.includes(d.id)&&!(Date.now()-(S.later?.[d.id]||0)<25*60000)&&hasMat(d)&&!d.newyear&&(!d.win||inWin(d))&&(!after()||d.calm!==false)&&(d.cat!=='duel'||(ad>=2&&(!d.judge||n>=3)))&&((!d.team&&!d.sides)||n>=4));}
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
    if(isNy()&&!S.used.includes(ny.id)&&!S.off.includes(ny.id))d=ny;
    // séance photo : le 4e rendez-vous, soit environ toutes les heures
    else if((S.since>=3||(S.since>=2&&Date.now()-S.photoAt>=50*60000))&&(d=chooseDefi('photo'))){}
    else if(d=eligible().find(x=>x.win&&!S.used.includes(x.id))){}
    else{
      if(Math.random()<.15&&S.lastCat!=='roue')return wheel();
      d=d||chooseDefi();}
  }
  if(d)d.cat==='photo'?shoot3(d):open_(d);
}
// Séance photo : 3 thèmes à la suite
function shoot3(d){
  const L=[d];for(let k=0;k<2;k++){const o=eligible().filter(x=>x.cat==='photo'&&!L.includes(x));const u=o.filter(x=>!S.used.includes(x.id)),n=pick(u.length?u:o);if(n)L.push(n);}
  S.cur={kind:'photo',id:d.id,cat:'photo',pts:0,who:[],themes:L.map(x=>x.id),i:0,title:d.t,txt:d.d,at:Date.now()};S.used.push(...S.cur.themes);S.lastCat='photo';addEv('Séance photo : '+L.map(x=>x.t).join(', '),'photo');S.since=0;S.photoAt=Date.now();S.shoots++;S.albShow=false;
  splash({cls:'siren',html:'<h2>PHOTOS !</h2>',ms:SIREN-200,snd:'siren'});changed(false);
}
function nextTheme(){const c=S.cur;if(c?.kind!=='photo')return;c.i++;const d=DEFIS.find(x=>x.id===c.themes[c.i]);if(!d)return closeCur();c.title=d.t;c.txt=d.d;}
function open_(d){S.since++;S.albShow=false;
  const ids=shuffle(act().map(p=>p.id)),kids=act().filter(p=>p.kid),kid=kids[0],nm=id=>P(id)?.name||'?';let who=[],teams=null,judge=null;
  if(d.cat==='duel')who=ids.filter(i=>!P(i).kid).slice(0,2);
  if(d.judge){const o=ids.filter(i=>!who.includes(i)),k=o.find(i=>P(i).kid);judge=k&&Math.random()<.4?k:o[0];}
  if(d.team||d.sides){const k=d.sides||Math.max(2,Math.floor(ids.length/d.team));teams=Array.from({length:k},()=>[]);[...ids].sort((a,b)=>(P(b).kid?1:0)-(P(a).kid?1:0)).forEach((x,i)=>teams[i%k].push(x));teams=shuffle(teams);}
  const txt=d.d.replace('{couleur}',pick(COULEURS)).replace('{lettre}',pick(LETTRES)).replace(/\{A\}/g,nm(who[0])).replace(/\{B\}/g,nm(who[1])).replace(/\{J\}/g,nm(judge));
  const c=S.cur={kind:d.cat==='photo'?'photo':'defi',id:d.id,cat:d.cat,title:d.t,txt,pts:d.pts,who,teams,judge,secs:d.secs||0,sp:d.sp||'',q:d.q||'',at:Date.now()};if(d.auto)c.start=c.at+SIREN;if(d.cam)c.cam=1;
  if(d.m)c.mat=Object.keys(d.m).map(k=>MATERIEL[k]).join(', ');if(d.cat==='duel')c.bets={};
  const KN=kids.map(k=>k.name).join(' et '),many=kids.length>1;
  if(kid&&!judge&&d.cat==='vitesse'&&d.id!==8&&!d.q)c.adv=`${KN} ${many?'partent':'part'} avec 5 secondes d'avance !`;
  if(kid&&(d.cat==='adresse'||(d.cat==='beat'&&!judge)))c.adv=`${KN} ${many?'ont':'a'} droit à un essai de plus !`;
  if(d.sp==='seq')c.seq=Array.from({length:6},()=>rand(SEQ.length)).map((x,i,a)=>i&&x===a[i-1]?(x+1)%SEQ.length:x);
  if(d.sp==='minute')c.stops={};
  if(d.sp==='mime')c.words=shuffle(MIMES);if(d.sp==='chanson')c.words=shuffle(CHANSONS);
  S.used.push(d.id);S.lastCat=d.cat;
  splash({cls:'siren',html:`<h2>${d.cat==='photo'?'PHOTO !':d.cat==='finale'?'FINALE !':'DÉFI SURPRISE !'}</h2>`,ms:SIREN-200,snd:'siren'});changed(false);
}
function closeCur(){S.cur=null;schedule();}
function wheel(){
  if(!act().length)return;const i=rand(GAGES.length),v=shuffle(act()).slice(0,GAGES[i][1]||99).map(p=>p.id);S.since++;S.albShow=false;S.lastCat='roue';S.cur={kind:'roue',title:'Roue du chaos',who:v,g:i,at:Date.now(),spin:SIREN,txt:GAGES[i][2],gage:GAGES[i][0]};
  v.forEach(id=>S.gages[id]=(S.gages[id]||0)+1);addEv(`Roue du chaos, « ${GAGES[i][0]} » : ${v.map(id=>P(id).name).join(', ')}`,'roue');splash({cls:'siren',html:'<h2>ROUE DU CHAOS !</h2>',ms:SIREN-200,snd:'siren'});changed(false);
}
function drawWheel(now){
  const c=S.cur,cv=$('#wheel>canvas'),g=cv.getContext('2d'),n=GAGES.length,a=Math.PI*2/n,e=Math.max(0,(now-c.at-c.spin)/1000),D=5.5,q=Math.min(1,e/D),end=Math.PI*2*6-(c.g+.5)*a-Math.PI/2,rot=end*(1-Math.pow(1-q,3));
  g.clearRect(0,0,900,900);const cols=['#ff5d6c','#ffb020','#ffd23f','#3ee6a8','#5cc8ff','#c792ff'];
  g.save();g.translate(450,460);g.rotate(rot);for(let i=0;i<n;i++){g.fillStyle=cols[i%6];g.beginPath();g.moveTo(0,0);g.arc(0,0,420,i*a,(i+1)*a);g.fill();g.save();g.rotate((i+.5)*a);g.fillStyle='#160f2e';g.font='500 32px Pix';g.textAlign='right';g.textBaseline='middle';g.fillText(GAGES[i][0],402,0,270);g.restore();}g.fillStyle='#160f2e';g.beginPath();g.arc(0,0,60,0,7);g.fill();g.restore();
  g.fillStyle='#fff';g.beginPath();g.moveTo(420,2);g.lineTo(480,2);g.lineTo(450,74);g.fill();
  const seg=Math.floor(rot/a);if(q<1&&seg!==spinT){spinT=seg;snd.tick();}
  const w=$('#wtxt'),st=q>=1?'done':'spin';if(w.dataset.k!==c.at+st){w.dataset.k=c.at+st;const W=o=>`<div class="wh ${c.who.length>3?'many':''}">${c.who.map(i=>pl(i,o)).join('')}</div>`;w.innerHTML=q>=1?`${W({legs:'stand',arms:'up',face:'grr'})}<h2>${esc(c.gage)}</h2>${nb(esc(c.txt))}`:`${W()}<h2>Le sort va parler…</h2>`;paintAll(w);if(q>=1)snd.gong();}
}
let cardKey='',lastSec=-1;
function renderCur(){
  const c=S.cur,now=Date.now(),card=$('#card'),wh=$('#wheel'),show=c&&now-c.at>=SIREN-300;
  if(S.phase==='podium')$('#podium').hidden=c?.kind==='final';
  wh.hidden=!(show&&c.kind==='roue');card.hidden=!(show&&c.kind!=='roue');if(!show){cardKey='';return;}
  if(c.kind==='roue')return drawWheel(now);
  const el=now-(c.start||now),step=c.sp==='seq'&&c.start?Math.floor(el/1100):-1,playing=step>=0&&step<c.seq?.length;
  const key=c.at+'|'+!!c.start+'|'+step+'|'+(c.stops?Object.keys(c.stops).length:'')+JSON.stringify(c.bets||'')+(c.i??'')+!!c.camKo+!!c.snap;
  if(c.kind==='final'){if(key!==cardKey){cardKey=key;card.classList.remove('duel');card.style.setProperty('--k','#ffd23f');card.innerHTML=`<div class="cat">Photo finale</div><h2>À vos places !</h2><p>Du premier au dernier, chacun joue son rôle.</p>${rolesHtml()}<div class="timer"></div>`;paintAll(card);}return;}
  if(key!==cardKey){cardKey=key;const [cn,ck]=CATS[c.cat]||CATS.perso;card.style.setProperty('--k',ck);card.classList.toggle('duel',!!c.bets);
    let ex='';
    if(c.teams)ex='<div class="who">'+c.teams.map(t=>'<div class="team">'+t.map(i=>pl(i)).join('')+'</div>').join('<div class="vs">/</div>')+'</div>';
    else if(c.who.length===2){const bt=w=>{const l=Object.keys(c.bets||{}).filter(i=>c.bets[i]===w);return `<div class="side">${pl(w)}<div class="bets">${l.map(i=>pl(i)).join('')}</div></div>`;};ex=`<div class="who">${bt(c.who[0])}<div class="vs">VS</div>${bt(c.who[1])}</div><p class="pari">Bon pari : +${plur(c.pts)} aussi !${c.judge?` Juge : ${esc(P(c.judge)?.name)}, +1 point d’office.`:''}</p>`;}
    else if(c.judge)ex=`<div class="who">${pl(c.judge,{legs:'stand',arms:'wave',face:'happy'})}</div>`;
    if(c.sp==='seq'&&c.start){ex=playing?`<div class="seq" style="background:${SEQ[c.seq[step]][1]}">${SEQ[c.seq[step]][0]}</div>`:'<h2>À vous ! Récitez.</h2>';if(playing)tone(330+c.seq[step]*90,0,.3);}
    if(c.stops&&c.start){const done=act().every(p=>c.stops[p.id]);ex='<div class="who">'+Object.entries(c.stops).sort((a,b)=>Math.abs(a[1]-60)-Math.abs(b[1]-60)).map(([i,s])=>pl(i).replace('</div>',`<br>${done?s.toFixed(1).replace('.',',')+' s':'stop !'}</div>`)).join('')+'</div>'+(done?'':'<p>Le chrono tourne, et il est secret…</p>');}
    card.innerHTML=`<div class="cat">${cn}${c.themes?`, thème ${c.i+1} sur ${c.themes.length}`:''}</div>${c.pts?`<div class="pts">+${plur(c.pts)}</div>`:''}<h2>${nb(esc(c.title))}</h2><p>${nb(esc(c.txt))}</p>${c.mat?`<div class="mat">Matériel : ${esc(c.mat)}</div>`:''}${c.adv?`<div class="adv">${nb(esc(c.adv))}</div>`:''}${ex}<div class="timer"></div>`;paintAll(card);}
  const t=card.querySelector('.timer');if(c.secs){const r=c.start?Math.min(c.secs,Math.max(0,Math.ceil(c.secs-el/1000))):c.secs;t.textContent=r;t.classList.toggle('low',r<=5);if(c.start&&r!==lastSec){lastSec=r;if(r===0&&!c.over){c.over=true;snd.gong();if(c.cam)huntShot();save();push();}else if(r<=5&&r>0)snd.beep();}}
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
const keepSeen=()=>{if(!DEMO)try{localStorage.setItem(SK,JSON.stringify([...seen]));}catch(e){}};
const see=id=>{const m=S.m[id];if(m&&mission(id)){seen.add(m.q[m.i]);keepSeen();}};
const mission=id=>{const m=S.m[id];return m&&(m.done||0)<MAXM&&m.i<m.q.length?(m.k?POOL.k:POOL.a).get(m.q[m.i])||null:null;};
const live=a=>S.phase==='live'&&!!S.m[a.id]?.read&&a.n===(S.m[a.id].done||0); // mission lue, et bien celle que la télécommande montrait
function missionEnd(id,by){const t=mission(id);if(!t)return;see(id);const m=S.m[id],w=by||id;m.i++;m.done=(m.done||0)+1;m.read=false;S.won[w]=S.won[w]||{};const k=by?'det':'mis';S.won[w][k]=(S.won[w][k]||0)+1;
  addLog(by?`${P(by).name} démasque ${P(id).name}`:`${P(id).name} réussit sa mission secrète`,{[w]:4},'mission',{by:by||null,of:id});
  splash({cls:by?'bad':'',snd:by?'bad':'win',ms:9500,html:`<h2>${by?'Démasqué !':'Mission réussie !'}</h2><div class="who">${by?pl(id,{legs:'stand',arms:'up',face:'grr'})+pl(by,HAPPY):pl(id,HAPPY)}</div><p class="q">${esc(t)}</p><p>+4 points pour ${esc(P(w).name)}</p>`});scene.spot(by?id:w);changed();}

/* ---------- minuit ---------- */
const nextMid=()=>{if(mock)return mock;const d=new Date();d.setHours(24,0,0,0);return +d;};
let mid=0,fired={},partyTill=0;
function midnight(now){
  const el=$('#mid');if(partyTill){if(now<partyTill)return;partyTill=0;mock=0;mid=0;el.hidden=true;scene.fireworks(false);snd.pop();}
  if(!mid||mock)mid=nextMid();const d=(mid-now)/1000;
  if(d<=0){const was=mid,test=!!mock;mid=0;mock=0;fired={};if(now-was<120000){partyTill=now+30000;const y=new Date(was+3600000).getFullYear();scene.fireworks(true);el.hidden=false;el.innerHTML=`<div class="by">BONNE ANNÉE<br>${test?'(test)':new Date(was+3600000).getMonth()===0?y:'!'}</div>`;snd.fan();setTimeout(()=>snd.fan(),1800);S.players.forEach(p=>scene.cheer(p.id));}
    if(!test&&S.phase!=='setup'){const y=new Date(was+3600000);if(y.getMonth()===0&&y.getDate()===1){S.ny=true;S.nyAt=now;}addEv('Minuit : bonne année !','minuit');if(S.phase==='live')S.nextAt=Math.max(S.nextAt,now+15*60000);changed(false);}return;}
  if(d<=60||mock){const n=Math.ceil(d);el.hidden=false;if(el.dataset.n!==''+n){el.dataset.n=n;el.innerHTML=`<small>${n>10?'Tous ensemble devant l’écran !':''}</small><div class="n">${n}</div>`;n<=10?snd.beep():snd.tick();}return;}
  el.hidden=true;
  for(const [k,lim,low] of [['10',600,330],['5',300,90]])if(d<=lim&&d>low&&!fired[k]){fired[k]=1;midAlert(k);}
}
function midAlert(k){splash({first:true,cls:'',ms:10000,snd:'gong',html:`<h2>Minuit dans ${k} minutes !</h2><p>${k==='10'?'Terminez votre tour : tout le monde au salon.':'On pose les cartes, on se rassemble !'}</p>`});if(splashing&&splashQ[0]&&splashQ[0].html.includes('Minuit dans'))nextSplash();setTimeout(()=>snd.gong(),900);}

/* ---------- finale ---------- */
function trophies(r){
  const W={},plus=(i,k)=>{(W[i]=W[i]||{})[k]=(W[i][k]||0)+1;};   // recompté sur l’historique, donc juste après une annulation
  S.log.forEach(l=>{const x=l.x||{};if(l.k==='mission')plus(x.by||x.of,x.by?'det':'mis');for(const i in l.d){if(l.k==='jeu'&&l.d[i]===6)plus(i,'jeu');if(l.k==='defi'&&l.d[i]>0&&i!==x.J)plus(i,x.good?.includes(i)?'pari':'defi');}});
  const T={},left=new Set(r.map(x=>x.id)),give=(id,t)=>{if(left.has(id)){T[id]=t;left.delete(id);}},best=(k)=>{const a=[...left].map(i=>[i,(W[i]||{})[k]||0]).sort((a,b)=>b[1]-a[1])[0];return a&&a[1]>0?a[0]:null;};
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

/* ---------- photo finale : un rôle par place ---------- */
function roles(){const r=ranks().filter(x=>x.active).sort((a,b)=>b.score-a.score),n=r.length;return r.map((x,i)=>({id:x.id,k:x.rank===1?0:i===n-1&&n>2?5:Math.min(i,4)}));}
const rolesHtml=()=>`<div class="roles">${roles().map((x,i)=>`<div class="role">${pl(x.id,ROLES[x.k][2])}<b>${esc(ROLES[x.k][0])}</b><small>${esc(ROLES[x.k][1])}</small></div>`).join('')}</div>`;

/* ---------- caméra de face de l'écran ---------- */
let stream=null,camState='',camFor=0,pose=null,SNAP=null,camSec=-1;const vid=$('#cam video');
// Toujours la caméra avant : l'écran est posé contre un appui, la caméra arrière est cachée. Jamais de repli sur l'arrière.
async function front(){
  const md=navigator.mediaDevices,big={width:{ideal:3840},height:{ideal:2160}},ask=v=>md.getUserMedia({audio:false,video:v});
  const rear=s=>{const t=s.getVideoTracks()[0];return t.getSettings?.().facingMode==='environment'||/\b(back|rear|arri[èe]re|dorsale?)\b/i.test(t.label);},ok=s=>{if(!rear(s))return s;s.getTracks().forEach(t=>t.stop());return null;};
  let s=null;try{s=ok(await ask({facingMode:{exact:'user'},...big}));}catch(e){if(e.name==='NotAllowedError')throw e;}
  if(!s)s=ok(await ask({facingMode:'user'}));
  if(!s){const d=(await md.enumerateDevices()).find(d=>d.kind==='videoinput'&&/front|avant|facetime|frontale/i.test(d.label));if(d)s=ok(await ask({deviceId:{exact:d.deviceId},...big}));}
  if(!s)throw Error('caméra avant introuvable');return s;
}
async function camOn(){
  if(stream?.active)return true;
  try{const s=await front();if(stream?.active){s.getTracks().forEach(t=>t.stop());return true;}
    stream=s;vid.srcObject=s;await vid.play().catch(()=>{});camState='ok';audio();return true;}
  catch(e){camState='ko';return false;}
}
function camOff(){stream?.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;if(awake)audio();}
function grab(){
  if(!stream?.active||!vid.videoWidth)return null;const c=document.createElement('canvas');c.width=vid.videoWidth;c.height=vid.videoHeight;c.getContext('2d').drawImage(vid,0,0,c.width,c.height);
  snd.snap();const f=$('#cam .flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');return c.toDataURL('image/jpeg',.95);
}
const tell=m=>{conns.forEach(c=>c.open&&c.send(m));bc?.postMessage(m);};
function setSnap(src){const c=S.cur;if(!c?.cam)return;if(!src){c.camKo=true;return changed(false);}SNAP={at:c.at,src};c.snap=true;c.camKo=false;store({id:'s'+Date.now(),blob:toBlob(src),theme:c.title});camOff();tell({t:'snap',at:c.at,src});changed(false);}
const huntShot=()=>setSnap(grab());
function camTick(now){
  const c=S.cur,el=$('#cam'),hunt=c?.cam&&now-c.at>=SIREN-300;
  if(hunt&&!c.over&&camFor!==c.at){camFor=c.at;camOn().then(ok=>{if(!ok&&S.cur===c){c.camKo=true;changed(false);}});}
  const frozen=hunt&&!pose&&c.snap&&SNAP?.at===c.at,live=stream?.active&&(pose||(hunt&&!c.over));
  if(!frozen&&!live){if(!el.hidden)el.hidden=true;if(stream&&!pose&&!hunt)camOff();return;}
  el.hidden=false;const im=el.querySelector('img');im.hidden=!frozen;vid.hidden=!!frozen;if(frozen&&im.dataset.k!==''+SNAP.src.length+c.at){im.dataset.k=''+SNAP.src.length+c.at;im.src=SNAP.src;}
  let head='',num='',strip='';
  if(pose){const n=pose.end?Math.max(0,Math.ceil((pose.end-now)/1000)):'';num=n;head=`<h2>${esc(pose.theme)}</h2>`;if(c?.kind==='final')strip=rolesHtml();if(n!==''&&n!==camSec){camSec=n;if(n<=5&&n>0)snd.beep();}
    if(pose.end&&now>=pose.end){const p=pose,src=grab();pose=null;camSec=-1;
      if(p.what==='snap')setSnap(src);else{camOff();if(!src)tell({t:'msg',m:'La photo n’a pas pu être prise, réessaie.'});else if(p.what==='test')showPhoto({src,theme:'Test réussi ! Cette photo n’est pas gardée.'},6000);else photo({id:'c'+Date.now(),blob:toBlob(src),theme:p.theme});}return;}}
  else if(frozen)head='<h2>Qui a son objet ?</h2><p>Seuls ceux qui sont sur la photo avec leur objet gagnent 1 point.</p>';
  else{const r=Math.min(c.secs,Math.max(0,Math.ceil(c.secs-(now-c.start)/1000)));num=r;head=`<h2>${esc(c.title)}</h2><p>${r<=10?'Tous devant l’écran, objet bien visible !':nb(esc(c.txt))}</p>`;}
  const set=(q,h)=>{const e=el.querySelector(q);if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;paintAll(e);}};
  set('.top',head);set('.num',''+num);set('.strip',strip);el.querySelector('.num').classList.toggle('low',num!==''&&num<=5);
}

/* ---------- album : les invités récupèrent les photos par QR code ---------- */
let albPeer=null;
const albConns=new Set();
// Petits mots : on attend les joueurs présents ; ceux qui dorment ou sont partis n'ont pas à écrire
const waitW=()=>S.players.filter(p=>p.active&&!S.wdone.includes(p.id)).map(p=>p.id),openW=()=>S.wopen||(S.wdone.length>0&&!waitW().length);
const etat=()=>({t:'etat',done:S.wdone,wait:waitW(),open:openW(),rev:S.log.length+S.ev.length,fini:S.phase==='podium'});
function tellAlb(){const m=etat();albConns.forEach(c=>c.open&&c.send(m));}
function albMsg(m,c){
  if(m?.t==='etat')c.send(etat());
  if(m?.t==='mots'&&P(m.from)&&m.w&&typeof m.w==='object'){const w={};S.players.forEach(p=>{const t=m.w[p.id];if(p.id!==m.from&&typeof t==='string'){const x=[...t.replace(/\s+/g,' ').trim()].slice(0,120).join('');if(x)w[p.id]=x;}});S.words[m.from]={...S.words[m.from],...w};if(!S.wdone.includes(m.from))S.wdone.push(m.from);c.send({t:'motsOk'});changed(false);tellAlb();}
  if(m?.t==='affiche'&&P(m.id)&&openW())c.send({t:'affiche',id:m.id,w:Object.fromEntries(S.players.filter(p=>p.id!==m.id).map(p=>[p.id,S.words[p.id]?.[m.id]||'']))});
}
function albumServe(){
  if(!window.Peer||albPeer)return;const p=albPeer=new Peer(S.alb,{...PO,debug:0});
  p.on('connection',c=>{c.on('open',()=>albConns.add(c));c.on('close',()=>albConns.delete(c));c.on('error',()=>albConns.delete(c));c.on('data',m=>{albMsg(m,c);if((m?.t==='list'||m?.t==='recap')&&S.phase!=='finale')c.send(recap());if(m?.t==='list')c.send({t:'list',items:photos.map(x=>({id:x.id,theme:x.theme||'',type:x.blob.type,size:x.blob.size,n:Math.max(1,Math.ceil(x.blob.size/PART))}))});if(m?.t==='get'){const x=photos.find(y=>y.id===m.id);if(x&&m.i>=0)x.blob.slice(m.i*PART,(m.i+1)*PART).arrayBuffer().then(buf=>c.open&&c.send({t:'part',id:m.id,i:m.i,buf}));}});});
  p.on('disconnected',()=>setTimeout(()=>{if(albPeer===p&&!p.destroyed&&p.disconnected)try{p.reconnect();}catch(e){}},3000));
  p.on('error',e=>{if(e.type==='peer-unavailable'||p.open)return;setTimeout(()=>{if(albPeer===p){try{p.destroy();}catch(e){}albPeer=null;albumServe();}},6000);});
}
function qrSvg(page,hash){const u=new URL(page,location.href);u.search=location.search;u.searchParams.delete('r');u.hash=hash;const q=qrcode(0,'M');q.addData(u.href);q.make();return [q.createSvgTag({cellSize:4,margin:12,scalable:true}),u.href];}
let albKey='';
function albumUi(){const el=$('#album');el.hidden=!S.albShow;if(!S.albShow){albKey='';return;}const wl=waitW(),st=!S.wdone.length?'Tu pourras écrire un petit mot à chacun et récupérer ton affiche.':openW()?'Les affiches sont prêtes sur vos téléphones !':`Petits mots : on attend ${wl.map(i=>P(i).name).join(', ')}.`,k=S.alb+photos.length+'.'+S.players.length+st;if(k===albKey)return;albKey=k;const [svg,h]=qrSvg('album.html',S.alb+'.'+S.players.length);window.ALBUM=h;
  el.innerHTML=`<div class="box"><div><h2>Les photos<br>de la soirée</h2><p>Scanne ce code pour récupérer ${photos.length>1?`les ${photos.length} photos`:'la photo'} sur ton téléphone.</p><p>Reste sur le même Wi-Fi, et garde cette page ouverte pendant le téléchargement.</p><p style="color:var(--mint)">${esc(st)}</p></div><div class="q">${svg}</div></div>`;}
$('#album').addEventListener('click',()=>CMD.album({on:false}));

/* ---------- photos ---------- */
const idb=fn=>new Promise(res=>{const r=indexedDB.open('course-photos'+(DEMO?'-demo':''),1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{autoIncrement:true});r.onerror=()=>res(null);r.onsuccess=()=>{const tx=r.result.transaction('p','readwrite'),q=fn(tx.objectStore('p'));tx.oncomplete=()=>{r.result.close();res(q&&q.result);};tx.onerror=()=>res(null);};});
navigator.storage?.persist?.().catch(()=>{});
(DEMO?idb(s=>s.clear()).then(()=>Demo.photos(S,store)).then(()=>[]):idb(s=>s.getAllKeys())).then(async a=>{for(const k of a||[]){const x=await idb(s=>s.get(k));if(!x||photos.some(p=>p.id===x.id))continue;const blob=x.buf?new Blob([x.buf],{type:x.type}):toBlob(x.src),q={id:x.id,theme:x.theme,blob,src:''};photos.push(q);q.src=x.th?URL.createObjectURL(new Blob([x.th],{type:'image/jpeg'})):await small(blob);}push();}).catch(e=>console.error(e));
let polaI=-1;setInterval(()=>{const el=$('#pola');if(!photos.some(p=>p.src)||hidden()){el.hidden=true;return;}do polaI=(polaI+1)%photos.length;while(!photos[polaI].src);el.hidden=false;el.querySelector('img').src=photos[polaI].src;el.querySelector('figcaption').textContent=photos[polaI].theme||'Souvenir';},11000);
// L'original reste intact (blob) ; src est une copie réduite, seulement pour l'affichage à l'écran.
const toBlob=u=>{const [h,b]=u.split(','),bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:(h.match(/data:([^;]+)/)||[])[1]||'image/jpeg'});};
async function small(blob){const u=URL.createObjectURL(blob),im=new Image();im.src=u;try{await im.decode();const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));if(k===1)return u;
  const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!b)return u;URL.revokeObjectURL(u);return URL.createObjectURL(b);}catch(e){return u;}}
async function store(p){if(photos.some(x=>x.id===p.id))return null;const q={id:p.id,theme:String(p.theme||'').slice(0,60),blob:p.blob,src:''};photos.push(q);q.src=await small(p.blob);Promise.all([p.blob.arrayBuffer(),fetch(q.src).then(r=>r.arrayBuffer()).catch(()=>null)]).then(([buf,th])=>idb(s=>s.add({id:q.id,theme:q.theme,type:q.blob.type,buf,th})));return q;}
async function photo(a){const p=await store(a);if(!p)return;const k=S.cur?.kind;showPhoto(p,k==='photo'?7000:12000,'pop');if(k==='photo')nextTheme();if(k==='final'){S.cur=null;S.albOn=S.albShow=true;albumServe();}changed(false);}
// Réception d'un fichier par morceaux
const PART=196608,ups=new Map();
function upload(m,reply){
  if(photos.some(p=>p.id===m.id))return reply({t:'photoOk',id:m.id});
  if(!(m.n>0&&m.n<2000&&m.i>=0&&m.i<m.n)||!/^image\//.test(m.type))return;
  let u=ups.get(m.id);if(!u||u.n!==m.n)ups.set(m.id,u={n:m.n,parts:[],got:0});if(!u.parts[m.i]){u.parts[m.i]=m.buf;u.got++;}reply({t:'upOk',id:m.id,i:m.i});
  if(u.got===u.n){ups.delete(m.id);photo({id:m.id,theme:m.theme,blob:new Blob(u.parts,{type:m.type})});reply({t:'photoOk',id:m.id});}
}
const showPhoto=(p,ms,s)=>splash({cls:'photo',ms,snd:s,html:`<img src="${esc(p.src)}" alt=""><p>${esc(p.theme)}</p>`});

/* ---------- commandes de la télécommande ---------- */
const CMD={
  players(a){if(S.phase==='setup'){S.players=a.list.slice(0,8);}else a.list.forEach(n=>{const p=P(n.id);if(p)Object.assign(p,n,{active:p.active,kid:p.kid,id:p.id});});changed(false);line();},
  start(){begin();},
  launch(a){launch(a.what);},
  postpone(a){if(S.cur&&S.phase==='live'){if(S.cur.id)S.later={...S.later,[S.cur.id]:Date.now()}; // repoussé : un autre défi viendra d'abord
    S.used=S.used.filter(i=>i!==S.cur.id&&!S.cur.themes?.includes(i));if(S.cur.kind==='photo'){S.shoots--;S.since=3;}if(S.cur.kind==='roue')S.cur.who.forEach(i=>S.gages[i]--);S.ev=S.ev.filter(e=>!e.at||e.at!==S.cur.at);pose=null;S.cur=null;splashQ=[];nextSplash();}S.nextAt=Date.now()+5*60000;S.left=0;changed(false);},
  cancel(){if(!S.cur)return;pose=null;if(S.phase!=='live'){S.cur=null;}else closeCur();splashQ=[];nextSplash();changed(false);},
  pause(){if(S.paused){S.paused=false;S.nextAt=Date.now()+Math.max(60000,S.left);}else{S.paused=true;S.left=Math.max(0,S.nextAt-Date.now());}changed(false);},
  timer(){const c=S.cur;if(!c)return;if(splashing?.cls==='siren'){splashQ=[];nextSplash();}c.at=Math.min(c.at,Date.now()-SIREN);c.start=Date.now();c.over=false;if(c.stops)c.stops={};c.snap=false;c.camKo=false;camFor=0;cardKey='';lastSec=-1;snd.gong();changed(false);},
  stop(a){const c=S.cur;if(c?.stops&&c.start&&!c.stops[a.id]){c.stops[a.id]=Math.round((Date.now()-c.start)/100)/10;snd.pop();changed(false);}},
  bet(a){const c=S.cur;if(!c?.bets||c.who.includes(a.id)||!P(a.id)||c.judge===a.id)return;if(c.bets[a.id]===a.on)delete c.bets[a.id];else if(c.who.includes(a.on))c.bets[a.id]=a.on;snd.tick();changed(false);},
  nomat(a){if(!MATERIEL[a.k])return;S.nomat=S.nomat.includes(a.k)?S.nomat.filter(k=>k!==a.k):[...S.nomat,a.k];S.matok=S.matok.filter(k=>k!==a.k);changed(false);},
  matok(a){if(!MATERIEL[a.k])return;S.matok=S.matok.includes(a.k)?S.matok.filter(k=>k!==a.k):[...S.matok,a.k];S.nomat=S.nomat.filter(k=>k!==a.k);changed(false);},
  mSeen(a){see(a.id);if(S.m[a.id])S.m[a.id].read=true;save();push();},unsee(){seen.clear();keepSeen();push();},
  theme(){if(S.cur?.kind==='photo'){nextTheme();changed(false);}},
  selfie(a){if(pose)return;const c=S.cur;splashQ=[];nextSplash();pose={what:a.test?'test':c?.cam?'snap':'photo',theme:a.test?'Test de la caméra':c?.kind==='photo'?c.title:c?.kind==='final'?'Le classement final':c?.cam?c.title:String(a.theme||'Souvenir').slice(0,60),end:0};const p=pose;S.albShow=false;changed(false);
    camOn().then(ok=>{if(pose!==p){return;}if(!ok){pose=null;tell({t:'msg',m:'Caméra de l’écran indisponible : prends la photo avec ton téléphone.'});}else p.end=Date.now()+Math.min(30,Math.max(3,+a.s||10))*1000;push();});},
  mots(){S.wopen=true;changed(false);tellAlb();},
  album(a){S.albShow=!!a.on;if(a.on){S.albOn=true;albumServe();}changed(false);},
  final(){if(S.phase!=='podium')return;S.albShow=false;S.cur={kind:'final',title:'Photo finale',txt:'',who:[],at:Date.now()-SIREN};cardKey='';splashQ=[];nextSplash();changed(false);},
  resolve(a){const c=S.cur;if(!c||c.kind!=='defi')return;let w=(a.ids||[]).filter(P);const d={};if(c.bets)w=w.filter(i=>c.who.includes(i)).slice(0,1);w.forEach(i=>{d[i]=c.pts;(S.won[i]=S.won[i]||{}).defi=(S.won[i].defi||0)+1;});splashQ=[];
    const good=c.bets&&w.length?Object.keys(c.bets).filter(i=>P(i)&&c.bets[i]===w[0]):[];good.forEach(i=>{d[i]=c.pts;(S.won[i]=S.won[i]||{}).pari=(S.won[i].pari||0)+1;});
    const J=c.bets&&P(c.judge)?c.judge:null;if(J)d[J]=1;
    if(w.length||J)addLog(`${c.title} : ${w.map(i=>P(i).name).join(', ')||'pas de gagnant'}${good.length?` (bons paris : ${good.map(i=>P(i).name).join(', ')})`:''}${J?`, juge : ${P(J).name}`:''}`,d,'defi',{good,J});else addEv(`${c.title} : personne ne gagne`,'defi');
    if(w.length){splash({snd:'win',ms:6500,html:`<h2>${hidden()?'Quelle finale !':'Bravo !'}</h2><div class="who">${w.map(i=>pl(i,HAPPY)).join('')}</div>${good.length?`<p>Bien parié !</p><div class="who mini">${good.map(i=>pl(i,HAPPY)).join('')}</div>`:''}<p>+${plur(c.pts)}${w.length+good.length>1?' chacun':''}${J?`, et +1 point pour ${esc(P(J).name)}, juge`:''}</p>`});}
    else splash({snd:'bad',ms:4000,cls:'bad',html:`<h2>Personne ne gagne !</h2>${J?`<p>+1 point pour ${esc(P(J).name)}, juge</p>`:''}`});if(splashing?.cls==='siren')nextSplash();
    if(S.phase==='finale')S.cur=null;else closeCur();changed();w.forEach(i=>scene.cheer(i));},
  game(a){const d={};let place=1;(a.groups||[]).forEach(g=>{g.forEach(i=>{if(P(i))d[i]=Math.max(0,7-place);});place+=g.length;});if(!Object.keys(d).length)return;const n=String(a.name||'').trim().slice(0,40)||'Jeu de société',w=a.groups[0].filter(P);w.forEach(i=>{(S.won[i]=S.won[i]||{}).jeu=(S.won[i].jeu||0)+1;});
    addLog(`${n} : victoire de ${w.map(i=>P(i).name).join(' et ')}`,d,'jeu');splash({snd:'win',ms:7000,html:`<p>${esc(n)}</p><h2>${w.map(i=>esc(P(i).name)).join(' et ')} !</h2><div class="who">${Object.keys(d).sort((x,y)=>d[y]-d[x]).map(i=>pl(i,d[i]===6?HAPPY:undefined).replace('</div>','<br>+'+d[i]+'</div>')).join('')}</div>`});changed();w.forEach(i=>scene.cheer(i));},
  mOk(a){if(live(a))missionEnd(a.id);},mBy(a){if(a.by!==a.id&&P(a.by)&&live(a))missionEnd(a.id,a.by);},
  mSkip(a){if(S.m[a.id]&&mission(a.id)){see(a.id);S.m[a.id].i++;S.m[a.id].read=false;changed(false);}},
  mRead(a){if(S.m[a.id]){see(a.id);S.m[a.id].read=true;changed(false);}},
  mWrong(a){if(!S.set.pen||!P(a.id)||S.phase!=='live')return;const of=a.of!==a.id&&P(a.of);addLog(`Fausse accusation de ${P(a.id).name}${of?' contre '+of.name:''}`,{[a.id]:-1},'corr',of?{of:a.of}:undefined);splash({cls:'bad',snd:'bad',ms:5500,html:`<h2>Fausse accusation !</h2><div class="who">${pl(a.id,{legs:'stand',arms:'down',face:'cry'})}${of?pl(a.of,{legs:'stand',arms:'joie',face:'silly'}):''}</div><p>${esc(P(a.id).name)} perd 1 point</p>`});changed();},
  adjust(a){if(P(a.id)&&(a.n>0||score(a.id)>0)){addLog(`Correction pour ${P(a.id).name}`,{[a.id]:a.n>0?1:-1},'corr');changed();}},
  undo(a){const l=S.log.find(l=>l.id===a.id);if(l?.k==='mission'&&l.x?.of){const m=S.m[l.x.of],w=S.won[l.x.by||l.x.of],k=l.x.by?'det':'mis';if(m)m.done=Math.max(0,(m.done||0)-1);if(w?.[k])w[k]--;}S.log=S.log.filter(l=>l.id!==a.id);changed();},
  sleep(a){const p=P(a.id);if(!p)return;p.active=!p.active;if(!p.active)splash({snd:'win',ms:9000,html:`<h2>${p.kid?'Bonne nuit':'À bientôt'} ${esc(p.name)} !</h2><div class="who">${pl(p.id,{...HAPPY,crown:1})}</div><p>Trophée spécial : ${pick(['Étoile de la soirée','Plus beau sourire','Grande énergie du réveillon'])}</p>`});changed(false);},
  toggle(a){S.off=S.off.includes(a.id)?S.off.filter(i=>i!==a.id):[...S.off,a.id];changed(false);},
  add(a){if(a.t&&a.d){S.custom.push({id:'c'+Date.now(),cat:'perso',pts:a.pts===2?2:1,secs:Math.min(600,Math.max(0,+a.secs||0)),t:String(a.t).slice(0,40),d:String(a.d).slice(0,220)});changed(false);}},
  del(a){S.custom=S.custom.filter(c=>c.id!==a.id);changed(false);},
  set(a){for(const k of ['min','max','vol','pen'])if(typeof a[k]==='number')S.set[k]=a[k];if(S.set.max<S.set.min)S.set.max=S.set.min;if((a.min||a.max)&&S.phase==='live'&&!S.paused)schedule();changed(false);if('vol'in a)snd.pop();},
  slides(){shuffle(photos).slice(0,25).forEach(p=>showPhoto(p,5000));},skip(){nextSplash();},
  update(){updateApp();},
  demo(a){try{save();peer?.destroy();albPeer?.destroy();}catch(e){}const u=new URL(location.href);if(a.on)u.searchParams.set('demo','1');else u.searchParams.delete('demo');u.searchParams.delete('r');leave().then(()=>location.replace(u.href));},
  mid(){if(partyTill)return;midAlert('10');setTimeout(()=>{splashQ=[];nextSplash();mock=Date.now()+12000;},6000);},
  finale(){if(S.phase!=='live')return;S.cur=null;S.phase='finale';splashQ=[];nextSplash();open_(FINALE);changed(false);},
  reveal(){if(S.phase!=='finale')return;S.cur=null;S.phase='podium';splashQ=[];nextSplash();changed(false);podium();},
  resume(){S.cur=null;pose=null;S.albShow=false;$('#podium').hidden=true;scene.fireworks(false);S.phase='live';schedule();changed(false);},
  reset(a){if(DEMO)return CMD.demo({});pose=null;try{albPeer?.destroy();}catch(e){}albPeer=null;const o=S;S=fresh();S.id=o.id;S.custom=o.custom;S.off=o.off;S.nomat=o.nomat;S.matok=o.matok;S.set=o.set;if(a.keep)S.players=o.players.map(p=>({...p,active:true}));photos=[];idb(s=>s.clear());$('#podium').hidden=true;$('#pola').hidden=true;scene.fireworks(false);splashQ=[];nextSplash();$('#start').hidden=false;changed(false);line();},
};
function run(m){if(m&&m.t==='cmd'&&Object.hasOwn(CMD,m.c)){try{CMD[m.c](m.a||{});}catch(e){console.error(e);}}}

/* ---------- liaisons ---------- */
let peer,conns=new Set(),bc;
const shot=()=>({t:'state',now:Date.now(),s:{...S,words:undefined,wait:waitW(),wready:openW(),scores:Object.fromEntries(ranks().map(r=>[r.id,hidden()?null:r.score])),ranks:Object.fromEntries(ranks().map(r=>[r.id,r.rank])),miss:Object.fromEntries(S.players.map(p=>[p.id,mission(p.id)])),m:Object.fromEntries(Object.entries(S.m).map(([k,m])=>[k,{read:m.read,done:m.done||0,max:MAXM}])),id:0,used:S.used,seen:[...seen],stock:[...POOL.a.keys(),...POOL.k.keys()].filter(k=>!seen.has(k)).length,ver:VERSION,newv:NEWV,demo:DEMO,old:old(),photos:photos.length,cam:camState,pose:!!pose,quiet:quiet(),splash:!!splashing}});
function push(){const m=shot();conns.forEach(c=>{if(c.open)c.send(m);});bc?.postMessage(m);}
const ME=Math.random();
function asleep(){for(let i=1;i<20000;i++){clearInterval(i);clearTimeout(i);}try{peer?.destroy();albPeer?.destroy();}catch(e){}bc.close();camOff();const d=document.createElement('div');d.id='autre';d.innerHTML='<h2>La partie est ouverte dans un autre onglet</h2><p>Continue là-bas et ferme celui-ci, pour ne pas mélanger les points.</p><button>Reprendre ici</button>';d.querySelector('button').onclick=()=>location.reload();document.body.append(d);}
function got(m,reply){if(!m)return;if(m.t==='tv'){if(m.k!==ME)asleep();return;}if(m.t==='hello'){reply(shot());if(SNAP&&S.cur?.at===SNAP.at)reply({t:'snap',...SNAP});}else if(m.t==='ping')reply({t:'pong'});else if(m.t==='toutes'){if(openW()&&S.phase==='podium')reply({t:'toutes',recap:recap(),words:S.words});}else if(m.t==='up')upload(m,reply);else run(m);}
if('BroadcastChannel'in window){bc=new BroadcastChannel('course-nouvel-an');bc.onmessage=e=>got(e.data,x=>bc.postMessage(x));bc.postMessage({t:'tv',k:ME});}
const qs=new URLSearchParams(location.search),dev=qs.get('peer');
const PO=dev?{host:dev.split(':')[0],port:+dev.split(':')[1],path:'/'}:{};
function link(t,c){const e=$('#link');e.textContent=t;e.className=c;}
function linkState(){if(conns.size)link('Téléphone connecté !','ok');else if(peer?.open)link('En attente du téléphone…','wait');}
function connect(){
  clearTimeout(connect.t);if(!window.Peer)return link('Téléphone indisponible : ouvre la télécommande sur cet appareil.','err');
  peer=new Peer(S.id,{...PO,debug:0});
  peer.on('open',()=>{linkState();ui();});
  peer.on('connection',c=>{c.on('open',()=>{conns.add(c);c.send(shot());linkState();ui();if(!$('#start').hidden)snd.pop();});c.on('data',d=>{c.seen=Date.now();got(d,x=>c.open&&c.send(x));});const bye=()=>{conns.delete(c);linkState();ui();};c.on('close',bye);c.on('error',bye);c.seen=Date.now();});
  peer.on('disconnected',()=>{setTimeout(()=>{if(peer&&!peer.destroyed&&peer.disconnected)try{peer.reconnect();}catch(e){}},3000);});
  peer.on('error',e=>{if(e.type==='peer-unavailable')return;if(!conns.size)link(e.type==='unavailable-id'?'Reconnexion en cours, encore quelques secondes…':'Pas de connexion pour l’instant, nouvel essai…','err');if(['unavailable-id','network','server-error','socket-error','socket-closed'].includes(e.type)&&(peer.destroyed||!peer.open)&&!conns.size){clearTimeout(connect.t);connect.t=setTimeout(()=>{try{peer.destroy();}catch(e){}connect();},6000);}});
}
setInterval(()=>{conns.forEach(c=>{if(Date.now()-c.seen>25000){conns.delete(c);try{c.close();}catch(e){}linkState();ui();}});},5000);
// Si le serveur de rencontre a lâché, on se réinscrit jusqu'à ce que ça marche, sans toucher aux liaisons en cours
function guard(){if(!peer||!window.Peer)return;if(peer.destroyed){if(!conns.size)connect();}else if(peer.disconnected)try{peer.reconnect();}catch(e){}}
setInterval(guard,9000);
addEventListener('online',()=>{try{if(peer?.open)peer.disconnect();}catch(e){}setTimeout(guard,1500);});
function qr(){const [svg,h]=qrSvg('telecommande.html',S.id);$('#qr').innerHTML=svg;window.REMOTE=h;}

/* ---------- interface ---------- */
function line(){const e=$('#line');e.innerHTML=S.players.map(p=>pl(p.id)).join('');paintAll(e);}
// QR de secours : à la fin de partie, si la télécommande n'est plus reliée depuis quelques secondes
let lostAt=0;
function rescue(){if(conns.size)lostAt=0;else lostAt=lostAt||Date.now();const on=S.phase==='podium'&&!conns.size&&Date.now()-lostAt>4000&&$('#start').hidden,e=$('#rq');if(on&&e.dataset.id!==S.id){e.dataset.id=S.id;e.querySelector('.q').innerHTML=qrSvg('telecommande.html',S.id)[0].replace(/fill="white"/,'fill="#ffd23f"').replace(/fill="black"/,'fill="#160f2e"');}e.hidden=!on;if(!on)unfold(false);}
// Bandeau replié : le code ne se montre qu'au toucher, et le QR des photos s'efface pendant ce temps
function unfold(o){$('#rq').classList.toggle('open',o);$('#stage').classList.toggle('rq',o);$('#rq button').setAttribute('aria-expanded',o);clearTimeout(unfold.t);if(o)unfold.t=setTimeout(()=>unfold(false),45000);}
$('#rq button').onclick=()=>unfold(!$('#rq').classList.contains('open'));
const lastAt=()=>Math.max(S.photoAt||0,S.log.at(-1)?.t||0,S.ev.at(-1)?.t||0),old=()=>!DEMO&&S.phase!=='setup'&&Date.now()-lastAt()>8*3600000;
function ui(){
  if(old()&&!$('#start').hidden){const x=`Une ancienne partie (${new Date(lastAt()).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}) est en mémoire. Pour repartir de zéro, touche «\u00a0Nouvelle soirée\u00a0» sur ton téléphone.`;if($('#hint').textContent!==x)$('#hint').textContent=x;$('#hint').classList.add('old');}else if($('#hint').classList.contains('old')){$('#hint').classList.remove('old');$('#hint').textContent='Scanne ce code avec ton téléphone : il devient la télécommande. Garde les deux appareils sur le même Wi-Fi.';}
  rescue();
  albumUi();if($('#quit'))$('#quit').hidden=S.phase==='podium'&&!S.cur&&!S.albShow;
  const live=S.phase!=='setup',c=[];
  if(live&&!conns.size)c.push('<span class="chip hot">Télécommande déconnectée : touche ici pour le QR code</span>');
  if(live&&(!AC||AC.state!=='running'))c.push('<span class="chip sun">Touche l’écran pour le son</span>');
  if(S.phase==='finale')c.push('<span class="chip sun">Classement secret !</span>');
  else if(live){const left=nextMid()-Date.now();if(left<600000)c.push(`<span class="chip hot">Minuit dans ${Math.ceil(left/60000)} min</span>`);else if(S.paused)c.push('<span class="chip">Défis en pause</span>');else if(!S.cur){const m=S.nextAt-Date.now();c.push(`<span class="chip${m<120000&&!quiet()?' hot':''}">${quiet()?'Place à la fête':m<120000?'Un défi approche…':'Prochain défi : ???'}</span>`);}}
  const h=c.join('');if($('#chips').innerHTML!==h)$('#chips').innerHTML=h;
  const f=hidden()?'':S.log.slice(-3).reverse().map(l=>`<div>${esc(l.label)}</div>`).join('');if($('#feed').innerHTML!==f)$('#feed').innerHTML=f;
  const d=new Date();$('#clock').textContent=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  $('#go').textContent=DEMO?'Voir la démo':live?'Reprendre la soirée':'Commencer la soirée';
}
function begin(){if(S.phase==='setup'){S.phase='live';S.photoAt=Date.now();deal();schedule();splash({snd:'fan',ms:5000,html:'<h2>À vos marques…</h2><p>Que la course commence !</p>'});}$('#start').hidden=true;changed(false);}
let lock;async function wake(){try{lock=await navigator.wakeLock.request('screen');}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&awake)wake();});
for(const ev of ['pointerdown','click'])document.addEventListener(ev,()=>{awake=true;audio();if(!lock||lock.released)wake();setTimeout(ui,300);});
const toggleQR=()=>{$('#start').hidden=S.phase==='setup'?false:!$('#start').hidden;};
$('header').addEventListener('click',toggleQR);
$('#go').onclick=()=>{try{const r=document.documentElement;(r.requestFullscreen||r.webkitRequestFullscreen)?.call(r)?.catch?.(()=>{});}catch(e){}audio();setTimeout(begin,200);};
// Télécommande de secours, dans la page : marche même sans Internet, et sans mettre l'écran de jeu en veille
const here=()=>{const o=$('#loc');if(o)return o.remove();const d=document.createElement('div');d.id='loc';d.innerHTML='<button>Fermer</button><iframe title="Télécommande"></iframe>';d.querySelector('iframe').src='telecommande.html'+location.search+'#local';d.querySelector('button').onclick=()=>d.remove();document.body.append(d);};
$('#here').onclick=here;
document.addEventListener('keydown',e=>{if(e.key==='q'||e.key==='Q')toggleQR();});
$('#camok').onclick=async e=>{const b=e.currentTarget;b.textContent='Demande en cours…';const ok=await camOn();setTimeout(()=>{if(!pose&&!S.cur?.cam)camOff();},1200);b.textContent=ok?'Caméra avant prête !':'Caméra refusée : vérifie les réglages';push();};
if(S.albOn)albumServe();
async function verUi(){await checkVersion();const old=NEWV>VERSION;$('#ver span').textContent=`Version ${VERSION}`+(old?` : la version ${NEWV} est disponible`:NEWV?' : à jour':'');$('#ver').classList.toggle('old',old);$('#ver button').hidden=!old;push();}
$('#ver button').onclick=updateApp;verUi();setInterval(verUi,120000);
setInterval(()=>{const now=Date.now();midnight(now);renderCur();camTick(now);
  if(S.phase==='live'&&!S.paused&&!S.cur&&!splashing&&!pose&&!partyTill&&!mock&&now>=S.nextAt&&!quiet()&&$('#start').hidden)launch();},100);
setInterval(ui,1000);setInterval(push,8000);
if(S.phase==='live'&&S.nextAt<Date.now())schedule(2);
if(S.phase==='podium')podium();
if(S.phase==='live'&&Object.values(S.m).some(m=>typeof m.q[0]==='number'))deal(); // ancienne version
if(qs.get('decor'))scene.force=qs.get('decor');
if(DEMO){$('#hint').textContent='Démo de la fin de partie, avec une soirée inventée. Touche « Voir la démo », puis « Lancer la finale » sur ton téléphone.';const b=document.createElement('button');b.id='quit';b.textContent='Quitter la démo';b.onclick=()=>CMD.demo({});$('#stage').append(b);}
qr();line();changed(false);window.READY=true;connect();
