'use strict';
const $=q=>document.querySelector(q),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null,off=0,tab='direct',online=false,sel=[],order=[],tie=false,gname='',theme='',lastT='',SNAP=null,pend=[],edit=null,modal=null;
const local=location.hash==='#local';let id=location.hash.slice(1);
try{if(!local){if(id)localStorage.setItem('cna-id',id);else id=localStorage.getItem('cna-id')||'';}}catch(e){}

/* ---------- liaison avec la télé ---------- */
let peer,conn,bc,last=0,timer;
const dev=new URLSearchParams(location.search).get('peer'),PO=dev?{host:dev.split(':')[0],port:+dev.split(':')[1],path:'/'}:{};
function net(on,t){online=on;const e=$('#net');e.textContent=t||(on?'Télé connectée':'Reconnexion…');e.className=on?'ok':'wait';}
function raw(m){if(local)bc.postMessage(m);else if(conn?.open)conn.send(m);}
function got(m){last=Date.now();if(!online){net(true);flush();}if(m.t==='state'){S=m.s;off=m.now-Date.now();draw();}if(m.t==='snap'){SNAP=m;draw();}if(m.t==='msg')toast(m.m);if(m.t==='toutes')posters(m);if(m.t==='photoOk'){const n=pend.length;pend=pend.filter(p=>p.id!==m.id);if(n!==pend.length){$('#net').textContent='Télé connectée';toast('Photo affichée sur la télé !');flush();draw();}}if(m.t==='upOk')acked(m);}
function send(c,a){if(!online){toast('Pas de liaison avec la télé, réessaie dans un instant.');return false;}raw({t:'cmd',c,a});return true;}
// Envoi par morceaux, une photo à la fois, 4 morceaux d'avance ; reprise complète après une coupure
const PART=196608;let run=0;
function flush(){const p=pend[0];if(!p)return;run++;p.run=run;p.ok=0;p.next=0;for(let k=0;k<4;k++)part(p);}
async function part(p){if(p.next>=p.n)return;const i=p.next++,r=p.run;try{const buf=await p.file.slice(i*PART,(i+1)*PART).arrayBuffer();if(p.run===r&&pend.includes(p))raw({t:'up',id:p.id,i,n:p.n,type:p.type,theme:p.theme,buf});}catch(e){pend=pend.filter(x=>x!==p);toast('Cette photo ne peut pas être lue.');flush();}}
function acked(m){const p=pend[0];if(p?.id!==m.id)return;p.ok++;$('#net').textContent=`Photo ${Math.min(99,Math.round(p.ok/p.n*100))} %`;part(p);}
function dial(){
  clearTimeout(timer);if(!window.Peer)return net(false,'Recharge la page');
  try{peer?.destroy();}catch(e){}conn=null;const p=peer=new Peer({...PO,debug:0});
  const retry=ms=>{if(p!==peer)return;net(false);clearTimeout(timer);timer=setTimeout(dial,ms||2500);};
  p.on('open',()=>{const c=conn=p.connect(id,{reliable:true});c.on('open',()=>c.send({t:'hello'}));c.on('data',got);c.on('close',()=>retry());c.on('error',()=>retry());clearTimeout(timer);timer=setTimeout(()=>{if(p===peer&&!online)dial();},12000);});
  p.on('error',e=>{if(!(e.type==='network'&&conn?.open))retry(e.type==='peer-unavailable'?4000:3000);});
}
if(local){bc=new BroadcastChannel('course-nouvel-an');bc.onmessage=e=>{if(e.data.t==='state'||e.data.t==='pong'||['photoOk','snap','msg','upOk','toutes'].includes(e.data.t))got(e.data);};raw({t:'hello'});}
else if(id)dial();
setInterval(()=>{raw({t:'ping'});if(online&&Date.now()-last>13000){net(false);if(!local)dial();else raw({t:'hello'});}},4000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;wake();if(!local&&id&&(Date.now()-last>6000||!conn?.open)){net(false);dial();}});
async function wake(){try{await navigator.wakeLock.request('screen');}catch(e){}}document.addEventListener('pointerdown',wake,{once:true});

/* ---------- outils d'affichage ---------- */
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2600);}
const P=i=>S.players.find(p=>p.id===i),act=()=>S.players.filter(p=>p.active),av=(i,o)=>`<canvas data-av="${i}"${o?` data-o='${JSON.stringify(o)}'`:''}></canvas>`;
function paint(r){r.querySelectorAll('canvas[data-av]').forEach(c=>{const p=c.dataset.av==='edit'?edit:P(c.dataset.av);if(p)Sprites.paint(c,p,c.dataset.o?JSON.parse(c.dataset.o):undefined);});}
const btn=(c,t,k='',d='')=>`<button data-c="${c}" class="${k}" ${d}>${t}</button>`;
const pb=(p,k,o={})=>`<button class="pb ${o.sel?'sel':''} ${p.active?'':'off'}" data-c="${k}" data-id="${p.id}" style="--c:${p.color}" ${o.dis?'disabled':''}>${o.r?`<span class="r">${o.r}</span>`:''}${av(p.id)}<span>${esc(p.name)}</span></button>`;
const TABS=[['direct','En direct'],['jeux','Jeux'],['missions','Missions'],['photo','Photo'],['reglages','Réglages']];

function draw(force){
  if(!force&&document.activeElement?.matches('input[type=text],textarea,select,input[type=range],input[type=number]')&&$('#main').contains(document.activeElement))return;
  $('#nav').innerHTML=TABS.map(([k,t])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${t}</button>`).join('');$('#title').textContent=TABS.find(t=>t[0]===tab)[1];
  const m=$('#main');if(!S){m.innerHTML=id?'<p>Recherche de la télé… Vérifie que l’écran de jeu est ouvert et que ce téléphone est sur le même Wi-Fi.</p>':'<p>Ouvre d’abord l’écran de jeu sur l’ordinateur, puis scanne son QR code avec l’appareil photo de ce téléphone.</p>';return;}
  const open=[...m.querySelectorAll('details[open]')].map(d=>d.id);m.innerHTML=(S.demo?`<div class="row" style="background:var(--red);padding:8px 12px;margin-bottom:14px"><span class="n">Démo : ta vraie partie n’est pas touchée</span>${btn('demo0','Quitter')}</div>${tab==='direct'&&S.phase==='live'?btn('finale','Lancer la finale','big')+'<div style="height:18px"></div>':''}`:'')+V[tab]();open.forEach(i=>{const d=document.getElementById(i);if(d)d.open=true;});paint(m);clock();
}
const stepper=(k,t,n,lo,hi)=>`<div class="row"><span class="n">${t}</span>${btn('cnt','−','',`data-k="${k}" data-n="-1" aria-label="moins" ${lo?'disabled':''}`)}<span class="sc">${n}</span>${btn('cnt','+','',`data-k="${k}" data-n="1" aria-label="plus" ${hi?'disabled':''}`)}</div>`;
const counters=()=>{const k=S.players.filter(p=>p.kid).length,a=S.players.length-k,t=a+k;return stepper('a','Adultes',a,!a||t<=2,t>=8)+stepper('k','Enfants',k,!k||t<=2,t>=8)+'<p style="margin-top:8px">8 joueurs au maximum. Un enfant a des missions adaptées, un petit avantage aux défis, et n’est jamais tiré au sort pour un duel.</p>';};
const miss=d=>Object.keys(d.m||{}).filter(k=>S.nomat.includes(k)),on=d=>!S.off.includes(d.id)&&!miss(d).length;
function materiel(){const need={};DEFIS.filter(d=>d.m&&!S.off.includes(d.id)).forEach(d=>Object.entries(d.m).forEach(([k,q])=>{const n=q==='j'?S.players.length:q,x=need[k]=need[k]||{n:0,l:[]};x.n=Math.max(x.n,n);x.l.push(d.t);}));
  need.coupe={n:1,l:['Photo finale']};
  const ks=Object.keys(MATERIEL).filter(k=>need[k]);if(!ks.length)return '<p>Aucun matériel nécessaire pour les défis actifs.</p>';
  return `<p>Pour les défis actifs, à ${S.players.length} joueurs. « Je n’ai pas » retire les défis concernés.</p>`+ks.map(k=>{const no=S.nomat.includes(k),ok=S.matok.includes(k);return `<div class="row mt ${no?'out':''}"><span class="n">${need[k].n>1?need[k].n+' × ':''}${esc(MATERIEL[k])}<small>${need[k].l.map(esc).join(', ')}</small></span>${btn('mk','Prêt',ok?'ok':'',`data-k="${k}"`)}${btn('mn','Je n’ai pas',no?'no':'',`data-k="${k}"`)}</div>`;}).join('');}
const selfie=s=>btn('selfie',S.pose?'Regardez l’écran !':`Photo avec l’écran (${s} s)`,'big full',`data-s="${s}" ${S.pose?'disabled':''}`);
const motsUi=()=>{if(!S.wdone?.length)return '';const n=S.wdone.length,w=S.wait.map(i=>esc(P(i)?.name)).join(', ');return `<h2>Petits mots et affiches</h2><p>${S.wready?'Les affiches sont prêtes sur les téléphones.':`${n} joueur${n>1?'s ont':' a'} écrit. On attend ${w}.`}</p>${S.wready?btn('toutes','Récupérer toutes les affiches','big'):btn('mots','Débloquer les affiches sans attendre','full')}`;};
const albumBtn=()=>S.albShow?btn('alb','Masquer le QR code des photos','full','data-on=""'):btn('alb','Afficher le QR code des photos','full',`data-on="1" ${S.photos?'':'disabled'}`);
const V={
  direct(){
    if(S.phase==='setup')return `<h2>Combien êtes-vous ?</h2>${counters()}<h2>Les joueurs</h2><p>Touche un joueur pour changer son prénom et son avatar.</p><div class="who">${S.players.map(p=>pb(p,'edit')).join('')}</div>
      ${btn('gomat','Voir le matériel à préparer','full')}${btn('go','Commencer la soirée','big full')}<p style="margin-top:12px">Clique aussi une fois sur l’ordinateur pour activer le son. Le nombre de joueurs se fixe avant de commencer.</p>`;
    if(S.phase==='finale'&&!S.cur)return `<h2>La finale est jouée</h2><p>Rassemble tout le monde devant la télé, puis révèle le classement.</p>${btn('reveal','Révéler le vainqueur','big')}`;
    if(S.phase==='podium'&&S.cur?.kind==='final')return `<h2>Photo finale</h2><p>Les rôles sont affichés à l’écran, du premier au dernier. Donne la coupe au gagnant !</p>${selfie(15)}${btn('phone','Photo avec mon téléphone','full')}${btn('cancel','Annuler','full')}`;
    if(S.phase==='podium')return `<h2>Le podium est à l’écran</h2>${btn('final','Photo finale du classement','big')}${albumBtn()}${motsUi()}${btn('slides','Lancer le diaporama photos','full',S.photos?'':'disabled')}${btn('resume','Continuer à jouer','full')}`;
    const c=S.cur;let h='';
    if(c){const k=(CATS[c.cat]||CATS.perso)[1];h=`<div class="cur" style="--k:${k}"><h2>${esc(c.title)}</h2><p>${esc(c.kind==='roue'?(spun(c)?c.who.map(i=>P(i)?.name).join(', ')+' : '+c.txt:'La roue tourne sur la télé…'):c.txt)}</p>${c.adv?`<p>${esc(c.adv)}</p>`:''}${c.mat?`<p>Matériel : ${esc(c.mat)}</p>`:''}`;
      if(c.kind==='roue')h+=btn('cancel','C’est vu, on continue','big full');
      else if(c.kind==='photo')h+=`<p style="margin-top:8px">Thème ${c.i+1} sur ${c.themes.length}</p>`+selfie(10)+btn('phone','Photo avec mon téléphone','full')+`<div class="g2">${btn('theme',c.i+1<c.themes.length?'Thème suivant':'Passer ce thème')}${btn('cancel','Arrêter les photos')}</div>`;
      else{
        if(c.secs)h+=`<div class="time" id="tm">${c.secs}</div>`;
        if(c.secs||c.seq||c.stops)h+=btn('timer',c.seq?(c.start?'Rejouer la suite':'Montrer la suite'):c.start?'Relancer le chrono':'Lancer le chrono','big full');
        if(c.cam&&c.snap&&SNAP?.at===c.at)h+=`<img class="prev" style="margin-top:10px" src="${SNAP.src}" alt="Photo de la chasse">${btn('selfie','Refaire la photo (5 s)','full','data-s="5"')}`;
        else if(c.cam)h+=`<p style="margin-top:8px">${c.camKo?'La caméra de l’écran n’a pas marché : prends la photo avec ton téléphone à la fin du chrono.':'L’écran prendra la photo tout seul à la fin du chrono.'}</p>${c.camKo?btn('phone','Photo avec mon téléphone','full'):''}`;
        if(c.seq&&c.start)h+=`<p style="margin-top:8px">Réponse : <b>${c.seq.map(i=>SEQ[i][0]).join(', ')}</b></p>`;
        if(c.words)h+=`<div class="wl" data-wl>${esc(c.words.slice(wi*5,wi*5+5).join(' · '))}</div>${btn('words','Mots suivants','full')}`;
        if(c.bets)h+=`<p style="margin-top:12px">Les paris, avant de commencer :</p>`+act().filter(p=>!c.who.includes(p.id)&&p.id!==c.judge).map(p=>`<div class="row">${av(p.id)}<span class="n">${esc(p.name)}</span>${c.who.map(w=>btn('bet',esc(P(w)?.name),c.bets[p.id]===w?'ok':'',`data-id="${p.id}" data-on="${w}"`)).join('')}</div>`).join('');
        const running=c.stops&&c.start&&!act().every(p=>c.stops[p.id]);
        if(running)h+=`<p style="margin-top:10px">Touche chaque joueur quand il dit « stop ».</p><div class="who">${act().map(p=>pb(p,'stop',{dis:c.stops[p.id]})).join('')}</div>`;
        else{if(c.stops&&c.start){const b=Math.min(...Object.values(c.stops).map(x=>Math.abs(x-60)));if(!sel.length&&!c.seen){sel=Object.keys(c.stops).filter(i=>Math.abs(Math.abs(c.stops[i]-60)-b)<.05);}}
          h+=`<p style="margin-top:12px">${c.q?esc(c.q)+` (+${c.pts} chacun)`:c.bets?`Qui gagne le duel ? +${c.pts} pour lui et pour les bons paris.${c.judge?` ${esc(P(c.judge)?.name)}, juge, prend 1 point d’office.`:''}`:`Qui gagne ${c.pts} point${c.pts>1?'s':''} ?`}</p>`+(c.teams?`<div class="g2">${c.teams.map((t,i)=>btn('team','Équipe '+(i+1)+'<br><small>'+t.map(x=>esc(P(x)?.name)).join(', ')+'</small>',t.every(x=>sel.includes(x))?'ok':'',`data-i="${i}"`)).join('')}</div>`:`<div class="who">${act().filter(p=>(c.who.length!==2||c.who.includes(p.id))&&p.id!==c.judge).map(p=>pb(p,'pick',{sel:sel.includes(p.id)})).join('')}</div>`)
          +`<div class="g2">${btn('win',sel.length?'Valider':'Personne ne gagne','ok')}${c.bets?'':btn('everyone','Tout le monde')}</div>`;}
        if(S.phase==='live')h+=`<div class="g2">${btn('postpone','Pas maintenant (+5 min)')}${btn('cancel','Annuler ce défi')}</div>`;
      }h+='</div>';}
    else h=`<h2>${S.paused?'Défis en pause':S.quiet?'Pause de minuit':'Prochain défi'}</h2>${S.quiet?'<p>Pas de défi automatique de 23 h 40 à 0 h 15. Tu peux en lancer un toi-même.</p>':S.paused?'':'<div class="time" id="next"></div>'}
      ${btn('launch','Lancer un défi maintenant','big')}<div class="g2">${btn('postpone','Dans 5 min')}${btn('pause',S.paused?'Reprendre':'Mettre en pause')}</div>
      <details id="d1"><summary>Choisir le type de défi</summary><div class="g2">${Object.entries(CATS).filter(([k])=>k!=='finale'&&(k!=='perso'||S.custom.length)).map(([k,v])=>btn('launch',v[0],'',`data-w="${k}"`)).join('')}${btn('launch','Roue du chaos','','data-w="roue"')}${btn('launch','Just Dance','','data-w="48"')}</div></details>`;
    h+=`<h2>Classement</h2>`+[...S.players].sort((a,b)=>S.phase==='finale'?0:S.ranks[a.id]-S.ranks[b.id]).map(p=>`<div class="row">${av(p.id)}<span class="n">${esc(p.name)}${p.active?'':'<small>au repos</small>'}</span><span class="sc">${S.scores[p.id]??'?'}</span></div>`).join('');
    if(S.phase==='live')h+=btn('finale','Lancer la finale','big full','style="margin-top:20px"');
    return h+(S.splash?btn('skip','Passer l’annonce à l’écran','full'):'');},
  jeux(){if(S.phase!=='live')return '<p>Commence la soirée pour entrer des résultats.</p>';
    const flat=order.flat();let n=1;const pl={};order.forEach(g=>{g.forEach(i=>pl[i]=n);n+=g.length;});
    return `<h2>Résultat d’un jeu</h2><input type="text" id="gname" placeholder="Nom du jeu" maxlength="40" value="${esc(gname)}"><p style="margin-top:12px">Touche les joueurs dans l’ordre d’arrivée, le vainqueur en premier.</p>
      <div class="who">${act().map(p=>pb(p,'place',{sel:pl[p.id],r:pl[p.id]?'+'+Math.max(0,7-pl[p.id]):''})).join('')}</div>
      ${btn('tie',tie?'Ex æquo activé : même place que le précédent':'Ex æquo ou même équipe','full'+(tie?' ok':''),order.length?'':'disabled')}
      <div class="g2">${btn('gclear','Recommencer')}${btn('gok','Valider','ok',flat.length?'':'disabled')}</div>
      <h2>Historique</h2>${S.log.length?[...S.log].reverse().slice(0,40).map(l=>`<div class="row"><span class="n">${esc(l.label)}<small>${Object.entries(l.d).map(([i,d])=>esc(P(i)?.name)+' '+(d>0?'+':'')+d).join(', ')}</small></span>${btn('undo','Annuler','',`data-id="${l.id}"`)}</div>`).join(''):'<p>Aucun point marqué pour l’instant.</p>'}`;},
  missions(){if(S.phase==='setup')return '<p>Les missions sont distribuées quand la soirée commence.</p>';if(S.phase!=='live')return '<p>Les missions sont terminées.</p>';
    return `<p>Chacun lit sa mission en secret sur ce téléphone. Dès qu’elle est réussie ou démasquée, la suivante arrive. 3 missions par personne.</p>`+S.players.map(p=>{const m=S.m[p.id];return `<div class="row">${av(p.id)}<span class="n">${esc(p.name)}<small>${!S.miss[p.id]?'Missions terminées':(m.read?'En cours':'À lire')+` : mission ${m.done+1} sur ${m.max}`}</small></span>${S.miss[p.id]?btn('mread','Lire',m.read?'':'ok',`data-id="${p.id}"`)+btn('mend','Valider','',`data-id="${p.id}"`):''}</div>`;}).join('')+(S.set.pen?btn('wrong','Fausse accusation (-1 point)','full'):'');},
  photo(){const t=S.cur?.kind==='photo'?S.cur.title:S.cur?.kind==='final'?'Le classement final':S.cur?.cam?S.cur.title:'';if(t!==lastT){theme=t;lastT=t;}
    return `<h2>Envoyer une photo</h2>${pend.length?`<p>Envoi en cours : ${pend.length}</p>`:''}<input type="text" id="theme" maxlength="60" placeholder="Légende (facultatif)" value="${esc(theme)}">${btn('cam','Prendre une photo','big full')}${btn('file','Choisir dans mes photos','full')}${btn('selfie',S.pose?'Photo en cours…':'Photo avec la caméra de l’écran (10 s)','full',`data-s="10" ${S.pose?'disabled':''}`)}<p style="margin-top:12px">Elle est envoyée et gardée en qualité d’origine. Elle s’affiche en grand sur la télé, puis tourne dans un coin de l’écran. ${S.photos} photo${S.photos>1?'s':''} pour l’instant.</p>${btn('slides','Lancer le diaporama','full',S.photos?'':'disabled')}${albumBtn()}`;},
  reglages(){const s=S.set,nv=Math.max(NEWV,S.newv||0),lv=(n,v,c)=>`<div class="row"><span class="n">${n}<small>Version ${v||'ancienne'}${nv?(v>=nv?', à jour':`, la ${nv} est disponible`):''}</small></span>${v>=nv?'':btn(c,'Mettre à jour','ok')}</div>`;return `<h2>Version de l’appli</h2>${lv('Écran',S.ver||0,'updtv')}${lv('Ce téléphone',VERSION,'updme')}<h2>Rythme et son</h2><label>Un défi toutes les… <select id="rythme">${[[5,10],[8,15],[10,20],[15,30],[20,30],[30,45]].map(([a,b])=>`<option value="${a},${b}" ${s.min===a&&s.max===b?'selected':''}>${a} à ${b} min</option>`).join('')}</select></label>
      <label>Volume <input type="range" id="vol" min="0" max="1" step=".1" value="${s.vol}"></label>
      <label>Fausse accusation <select id="pen"><option value="0">Sans conséquence</option><option value="1" ${s.pen?'selected':''}>Fait perdre 1 point</option></select></label>
      ${btn('mid','Tester l’alerte de minuit','full')}${S.demo?'':btn('demo1','Voir une démo de la fin de partie','full')}${btn('selfie','Tester la caméra de l’écran','full','data-s="5" data-test="1"')}
      <h2>Matériel à préparer</h2><details id="d5"><summary>Voir la liste</summary>${materiel()}</details>
      <h2>Joueurs</h2>${S.phase==='setup'?counters():'<p>Le nombre de joueurs est fixé pendant la soirée. Un joueur qui s’en va : « Parti », plus bas.</p>'}${S.players.map(p=>`<div class="row">${av(p.id)}<span class="n">${esc(p.name)}</span>${btn('edit','Modifier','',`data-id="${p.id}"`)}</div>`).join('')}
      ${S.phase==='live'?'<details id="d2"><summary>Au lit, départs et corrections</summary>'+S.players.map(p=>`<div class="row"><span class="n">${esc(p.name)}</span>${btn('adj','-1','',`data-id="${p.id}" data-n="-1"`)}${btn('adj','+1','',`data-id="${p.id}" data-n="1"`)}${btn('sleep',p.active?(p.kid?'Au lit':'Parti'):'De retour','',`data-id="${p.id}"`)}</div>`).join('')+'</details>':''}
      <details id="d3"><summary>Ajouter un défi</summary><label>Titre<input type="text" id="nt" maxlength="40"></label><label>Consigne<textarea id="nd" maxlength="220"></textarea></label><label>Points<select id="np"><option>1</option><option>2</option></select></label><label>Chrono en secondes (0 = sans)<input type="number" id="ns" value="0" min="0" max="600" inputmode="numeric"></label>${btn('addd','Ajouter','ok full')}</details>
      <details id="d4"><summary>Défis actifs (${[...DEFIS,...S.custom].filter(on).length})</summary>${[...S.custom,...DEFIS].map(d=>`<div class="row"><span class="n">${esc(d.t)}<small>${(CATS[d.cat]||CATS.perso)[0]}${S.used.includes(d.id)?', déjà joué':''}${miss(d).length?', matériel manquant':''}</small></span>${d.cat==='perso'?btn('deld','Supprimer','no',`data-id="${d.id}"`):btn('tog',S.off.includes(d.id)?'Désactivé':'Actif',S.off.includes(d.id)?'':'ok',`data-id="${d.id}"`)}</div>`).join('')}</details>
      <details id="d6"><summary>Missions déjà vues (${S.seen.length})</summary><p>Elles ne ressortiront plus, même après une remise à zéro. Il en reste ${S.stock} en réserve. Copie les codes et envoie-les à Claude pour les supprimer de l’appli : les codes ne révèlent rien.</p>${btn('codes','Copier les codes','full',S.seen.length?'':'disabled')}${btn('unsee','Tout réautoriser','full',S.seen.length?'':'disabled')}</details>
      ${btn('reset','Tout remettre à zéro','no full','style="margin-top:22px"')}`;},
};
const spun=c=>Date.now()+off-c.at>9800;let wi=0,curAt=0,spunAt=0;
function clock(){if(!S)return;const now=Date.now()+off,c=S.cur;if((c?.at||0)!==curAt&&(!c||!curAt||Math.abs((c.at||0)-curAt)>9000)){curAt=c?.at||0;sel=[];wi=0;}
  if(c?.kind==='roue'&&spunAt!==c.at&&spun(c)){spunAt=c.at;draw();}
  const t=$('#tm');if(t&&c)t.textContent=c.start?Math.min(c.secs,Math.max(0,Math.ceil(c.secs-(now-c.start)/1000))):c.secs;
  const n=$('#next');if(n){const s=Math.max(0,Math.round((S.nextAt-now)/1000));n.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}}
setInterval(clock,250);

/* ---------- fenêtres ---------- */
function show(h){modal=true;const m=$('#modal');m.innerHTML='<div>'+h+'</div>';m.hidden=false;m.scrollTop=0;paint(m);}
function hide(){modal=null;$('#modal').hidden=true;$('#modal').innerHTML='';}
function ask(t,x,yes,fn,k='ok'){show(`<h2>${t}</h2><p>${x}</p><div class="g2" style="margin-top:20px">${btn('close','Retour')}${btn('yes',yes,k)}</div>`);ask.fn=fn;}
function editor(){const e=edit,sw=(k,a,f)=>`<div class="sw">${a.map((v,i)=>f(v,i,(e[k]||0)===i)).join('')}</div>`,col=(k,a)=>sw(k,a,(v,i,on)=>`<button aria-label="${k} ${i+1}" data-c="ed" data-k="${k}" data-v="${i}" class="${on?'on':''}" style="background:${v}"></button>`),tx=(k,a)=>sw(k,a,(v,i,on)=>`<button data-c="ed" data-k="${k}" data-v="${i}" class="t ${on?'on':''}">${v}</button>`);
  show(`<div class="pv">${av('edit',{legs:'stand',arms:'wave',face:'happy'})}</div><input type="text" id="en" maxlength="12" value="${esc(e.name)}" aria-label="Prénom">
  <label>Couleur</label><div class="sw">${Sprites.COLORS.map(c=>`<button aria-label="couleur" data-c="edc" data-v="${c}" class="${e.color===c?'on':''}" style="background:${c}"></button>`).join('')}</div>
  <label>Peau</label>${col('skin',Sprites.SKINS)}<label>Cheveux</label>${col('hair',Sprites.HAIRS)}<label>Coiffure</label>${tx('style',['Courts','Longs','Chignon','Bouclés','Queue','Pics','Chauve'])}<label>Chapeau</label>${tx('hat',['Aucun','Bonnet','Casquette','Fête','Nœud','Bandana'])}
  <label>Signes distinctifs</label><div class="sw">${[['glasses','Lunettes'],['beard','Barbe'],['cape','Cape'],...(S.phase==='setup'?[['kid','Enfant']]:[])].map(([k,t])=>`<button data-c="edt" data-k="${k}" class="t ${e[k]?'on':''}">${t}</button>`).join('')}</div>
  ${S.phase==='setup'?'<p style="margin-top:10px">« Enfant » donne un petit avantage aux défis et des missions adaptées.</p>':''}
  <div class="g2" style="margin-top:22px">${btn('close','Annuler')}${btn('eds','Enregistrer','ok')}</div>${S.phase==='setup'&&S.players.length>2?btn('edd','Retirer ce joueur','no full'):''}`);}
const keep=()=>{const n=$('#en');if(n)edit.name=n.value;};

/* ---------- actions ---------- */
const go=(c,a)=>{const r=send(c,a);if(r&&navigator.vibrate)navigator.vibrate(20);return r;};
const A={
  demo0(){go('demo',{});toast('Retour à ta partie…');},demo1(){ask('Voir la démo de la fin ?','L’écran passe sur une soirée inventée, avec tes joueurs. Ta vraie partie est gardée et tu la retrouves en quittant la démo.','Lancer la démo',()=>{if(go('demo',{on:1})){tab='direct';toast('L’écran se recharge, quelques secondes…');}});},
  updtv(){go('update');toast('L’écran se recharge…');},updme(){updateApp();},
  close:hide,yes(){const f=ask.fn;hide();f();},
  edit(d){edit={...P(d.id)};editor();},ed(d){keep();edit[d.k]=+d.v;editor();},edc(d){keep();edit.color=d.v;editor();},edt(d){keep();edit[d.k]=edit[d.k]?0:1;editor();},
  eds(){keep();edit.name=edit.name.trim()||'Joueur';if(go('players',{list:S.players.map(p=>p.id===edit.id?edit:p)}))hide();},edd(){if(go('players',{list:S.players.filter(p=>p.id!==edit.id)}))hide();},
  addp(){let n=1;while(P('p'+n))n++;const u=S.players.map(p=>p.color);go('players',{list:[...S.players,{id:'p'+n,active:true,name:'Joueur '+n,color:Sprites.COLORS.find(c=>!u.includes(c))||'#25d0d8',skin:0,hair:n%8,style:n%7,hat:0}]});},
  go(){go('start');},launch(d){go('launch',{what:/^\d+$/.test(d.w)?+d.w:d.w||null});},postpone(){go('postpone');},cancel(){go('cancel');},pause(){go('pause');},timer(){sel=[];go('timer');},stop(d){go('stop',{id:d.id});},
  phone(){theme=S.cur?.kind==='final'?'Le classement final':S.cur?.title||'';lastT=theme;$('#cam').click();},selfie(d){go('selfie',{s:+d.s,test:!!d.test,theme:theme||'Souvenir'});},theme(){go('theme');},final(){go('final');},toutes(){if(!online)return toast('Pas de liaison avec la télé, réessaie dans un instant.');show('<h2>Toutes les affiches</h2><p>Je rassemble les petits mots…</p>'+btn('close','Retour','full'));raw({t:'toutes'});},garder(){garder();},mots(){ask('Débloquer les affiches ?',`${S.wait.map(i=>esc(P(i)?.name)).join(', ')} n’${S.wait.length>1?'ont':'a'} pas encore écrit : 👑😴💤 prendra la place du texte.`,'Débloquer',()=>go('mots'));},alb(d){go('album',{on:!!d.on});},words(){wi=(wi+1)%Math.floor(S.cur.words.length/5);draw(true);},
  bet(d){go('bet',{id:d.id,on:d.on});},mk(d){go('matok',{k:d.k});},mn(d){go('nomat',{k:d.k});},gomat(){tab='reglages';draw(true);$('#d5').open=true;$('#d5').scrollIntoView();},
  cnt(d){const kid=d.k==='k';let l=[...S.players];if(+d.n>0){let n=1;while(P('p'+n))n++;const u=l.map(p=>p.color);l.push({id:'p'+n,active:true,name:(kid?'Enfant ':'Joueur ')+n,color:Sprites.COLORS.find(c=>!u.includes(c))||'#25d0d8',skin:0,hair:n%8,style:n%6,hat:kid?4:0,...(kid?{kid:1}:{})});}else{const i=l.findLastIndex?.(p=>!!p.kid===kid)??l.map(p=>!!p.kid).lastIndexOf(kid);if(i>=0)l.splice(i,1);}go('players',{list:l});},
  async codes(){const t='Missions à supprimer : '+S.seen.join(' ');try{await navigator.clipboard.writeText(t);toast('Codes copiés !');}catch(e){show(`<h2>Codes des missions</h2><textarea readonly>${esc(t)}</textarea>${btn('close','Retour','full')}`);}},
  unsee(){ask('Réautoriser les missions vues ?','Elles pourront de nouveau être tirées au sort.','Réautoriser',()=>go('unsee'));},
  pick(d){if(S.cur.bets){sel=sel.includes(d.id)?[]:[d.id];return draw(true);}sel=sel.includes(d.id)?sel.filter(i=>i!==d.id):[...sel,d.id];draw(true);},team(d){const t=S.cur.teams[+d.i];sel=t.every(x=>sel.includes(x))?sel.filter(x=>!t.includes(x)):[...new Set([...sel,...t])];draw(true);},
  everyone(){const c=S.cur;sel=c.who.length===2?[...c.who]:act().map(p=>p.id).filter(i=>i!==c.judge);draw(true);},win(){if(go('resolve',{ids:sel}))sel=[];},
  place(d){const i=order.findIndex(g=>g.includes(d.id));if(i>=0){order[i]=order[i].filter(x=>x!==d.id);order=order.filter(g=>g.length);}else if(tie&&order.length)order[order.length-1].push(d.id);else order.push([d.id]);if(!order.length)tie=false;draw(true);},
  tie(){tie=!tie;draw(true);},gclear(){order=[];tie=false;draw(true);},gok(){if(go('game',{name:gname,groups:order})){order=[];tie=false;gname='';toast('Résultat envoyé !');draw(true);}},
  undo(d){ask('Annuler ces points ?','La ligne sera retirée de l’historique et la course sera mise à jour.','Annuler les points',()=>go('undo',{id:d.id}),'no');},
  mread(d){const p=P(d.id),t=S.miss[p.id];show(`<div class="pv">${av(p.id)}</div><h2>Passe le téléphone à ${esc(p.name)}</h2><p>${esc(p.name)}, vérifie que personne ne regarde, puis garde le doigt appuyé.</p><button class="hold" id="hold">Appuie et maintiens<br>pour lire</button>${btn('mdone','J’ai lu ma mission','ok full',`data-id="${p.id}"`)}${btn('mchg','Impossible à faire : en changer','full',`data-id="${p.id}"`)}${btn('close','Retour','full')}`);let told=0;const h=$('#hold'),on=e=>{e.preventDefault();if(!told){told=1;send('mSeen',{id:p.id});}h.textContent=t;h.classList.add('show');},no=()=>{h.innerHTML='Appuie et maintiens<br>pour lire';h.classList.remove('show');};h.onpointerdown=on;h.onpointerup=h.onpointerleave=h.onpointercancel=no;h.oncontextmenu=e=>e.preventDefault();},
  mdone(d){go('mRead',{id:d.id});hide();},mchg(d){if(go('mSkip',{id:d.id})){hide();toast('Nouvelle mission prête à lire.');}},
  mend(d){const p=P(d.id);show(`<h2>Mission de ${esc(p.name)}</h2><p>La mission s’affichera sur la télé, ${S.m[p.id].done+1<S.m[p.id].max?`puis ${esc(p.name)} pourra lire la suivante.`:`et c’était la dernière de ${esc(p.name)}.`}</p>${btn('mok',`Réussie : +4 pour ${esc(p.name)}`,'big full',`data-id="${p.id}"`)}<h2>Démasquée par… (+4)</h2><div class="who">${act().filter(q=>q.id!==p.id).map(q=>pb(q,'mby').replace('data-c="mby"',`data-c="mby" data-p="${p.id}"`)).join('')}</div>${btn('close','Retour','full')}`);},
  mok(d){if(go('mOk',{id:d.id}))hide();},mby(d){if(go('mBy',{id:d.p,by:d.id}))hide();},
  wrong(){show(`<h2>Qui s’est trompé ?</h2><div class="who">${act().map(p=>pb(p,'mwr')).join('')}</div>${btn('close','Retour','full')}`);},mwr(d){if(go('mWrong',{id:d.id}))hide();},
  cam(){$('#cam').click();},file(){$('#file').click();},slides(){go('slides');},skip(){go('skip');},
  mid(){go('mid');},adj(d){go('adjust',{id:d.id,n:+d.n});},sleep(d){go('sleep',{id:d.id});},tog(d){go('toggle',{id:+d.id});},deld(d){go('del',{id:d.id});},
  addd(){const t=$('#nt').value.trim(),x=$('#nd').value.trim();if(!t||!x)return toast('Il faut un titre et une consigne.');if(go('add',{t,d:x,pts:+$('#np').value,secs:+$('#ns').value})){document.activeElement?.blur();$('#nt').value=$('#nd').value='';toast('Défi ajouté !');}},
  finale(){ask('Lancer la finale ?','Le classement disparaît de l’écran et le dernier défi commence. Les missions non terminées ne rapporteront plus rien.','Lancer la finale',()=>go('finale'));},
  reveal(){go('reveal');},resume(){go('resume');},
  reset(){ask('Tout remettre à zéro ?','Les points, les missions et toutes les photos de l’écran seront effacés : récupère l’album avant. Les joueurs et leurs avatars restent. Les missions déjà vues ne ressortiront pas.','Tout effacer',()=>go('reset',{keep:1}),'no');},
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;document.activeElement?.blur();scrollTo(0,0);return draw(true);}const b=e.target.closest('[data-c]');if(b&&A[b.dataset.c])A[b.dataset.c](b.dataset);});
document.addEventListener('input',e=>{if(e.target.id==='gname')gname=e.target.value;if(e.target.id==='theme')theme=e.target.value;});
document.addEventListener('change',e=>{const v=e.target.value;if(e.target.id==='rythme'){const[a,b]=v.split(',').map(Number);go('set',{min:a,max:b});e.target.blur();}if(e.target.id==='vol'){go('set',{vol:+v});e.target.blur();}if(e.target.id==='pen'){go('set',{pen:+v});e.target.blur();}
  if(e.target.type==='file'){const f=e.target.files[0];if(f)shrink(new File([f],f.name,{type:f.type}));e.target.value='';}});
// Le fichier d'origine part tel quel, sans recompression
function shrink(f){const u=URL.createObjectURL(f),mo=(f.size/1048576).toFixed(1).replace('.',',');
  show(`<h2>Envoyer cette photo ?</h2><img class="prev" src="${u}" alt="Aperçu"><p style="margin-top:8px">${esc(theme)}</p><p>Qualité d’origine, ${mo} Mo</p><div class="g2">${btn('close','Annuler')}${btn('yes','Envoyer','ok')}</div>`);
  ask.fn=()=>{setTimeout(()=>URL.revokeObjectURL(u),1000);pend.push({id:Date.now()+'-'+Math.random().toString(36).slice(2),file:f,theme,type:f.type||'image/jpeg',n:Math.max(1,Math.ceil(f.size/PART)),ok:0,next:0,run:0});theme='';if(online)flush();else toast('Elle partira dès que la télé sera reconnectée.');draw(true);};}

draw();
checkVersion().then(()=>draw());setInterval(()=>checkVersion(),120000);
/* ---------- toutes les affiches, pour celui qui tient la télécommande ---------- */
let AFF=[];
async function posters(m){
  if(!modal)return;AFF=[];Recap.load(m.recap);const L=m.recap.pl;show('<h2>Toutes les affiches</h2><p id="affp">Préparation…</p><div class="g2" id="affg"></div>'+btn('garder','Enregistrer les affiches','big full','disabled')+btn('close','Retour','full'));
  try{for(const p of L){const t=$('#affp');if(!t)return;t.textContent=`Affiche ${AFF.length+1} sur ${L.length} : ${p.name}`;await new Promise(r=>setTimeout(r,60));const w=Object.fromEntries(L.filter(q=>q.id!==p.id).map(q=>[q.id,m.words[q.id]?.[p.id]||'']));AFF.push(await Affiche.file(p.id,L,w));const g=$('#affg');if(!g)return;const i=new Image();i.src=URL.createObjectURL(AFF[AFF.length-1]);i.alt='Affiche de '+p.name;i.style.width='100%';g.append(i);}
    $('#affp').textContent=`${AFF.length} affiches prêtes, au format A4.`;const b=$('[data-c=garder]');b.disabled=false;b.textContent=`Enregistrer les ${AFF.length} affiches`;}
  catch(e){console.error(e);const t=$('#affp');if(t)t.textContent='Une affiche n’a pas pu être créée. Ferme et réessaie.';}
}
async function garder(){
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:AFF})){try{return await navigator.share({files:AFF});}catch(e){if(e.name==='AbortError')return;}}
  for(const f of AFF){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();await new Promise(r=>setTimeout(r,350));}
}
