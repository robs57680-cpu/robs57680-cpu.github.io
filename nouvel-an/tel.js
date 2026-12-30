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

// Tant que le doigt est posé, on ne redessine pas : sinon le bouton disparaît sous le doigt et l'appui est perdu
let down=0,late=false,upT;document.addEventListener('pointerdown',()=>{clearTimeout(upT);down=Date.now();},true);
for(const v of ['pointerup','pointercancel'])document.addEventListener(v,()=>upT=setTimeout(()=>{down=0;if(late){late=false;draw();}},120),true);
function draw(force){
  if(!force&&Date.now()-down<2000){late=true;return;}
  if(!force&&document.activeElement?.matches('input[type=text],textarea,select,input[type=range],input[type=number]')&&$('#main').contains(document.activeElement))return;
  $('#nav').innerHTML=TABS.map(([k,t])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${t}</button>`).join('');$('#title').textContent=TABS.find(t=>t[0]===tab)[1];
  const m=$('#main');if(!S){m.innerHTML=id?'<p>Recherche de la télé… Vérifie que l’écran de jeu est ouvert et que ce téléphone est sur le même Wi-Fi.</p>':'<p>Ouvre d’abord l’écran de jeu sur l’ordinateur, puis scanne son QR code avec l’appareil photo de ce téléphone.</p>';return;}
  const open=[...m.querySelectorAll('details[open]')].map(d=>d.id);m.innerHTML=(S.demo?`<div class="row" style="background:var(--red);padding:8px 12px;margin-bottom:14px"><span class="n">Démo : ta vraie partie n’est pas touchée</span>${btn('demo0','Quitter')}</div>${tab==='direct'&&S.phase==='live'?btn('finale','Lancer la finale','big')+'<div style="height:18px"></div>':''}`:'')+(S.old&&tab==='direct'?`<div class="row" style="background:var(--red);padding:12px;margin-bottom:14px;display:block"><p style="color:#fff">Une ancienne partie est encore en mémoire.</p>${btn('reset','Nouvelle soirée','big')}</div>`:'')+V[tab]();open.forEach(i=>{const d=document.getElementById(i);if(d)d.open=true;});paint(m);clock();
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
    if(S.phase==='setup')return `<h2>Combien êtes-vous ?</h2>${counters()}<h2>Les joueurs</h2><p>Touche un joueur pour changer son prénom et créer son avatar. Tu peux passer le téléphone à chacun.</p><div class="who">${S.players.map(p=>pb(p,'edit')).join('')}</div>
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
    return `<p>Chacun lit sa mission en secret sur ce téléphone. Dès qu’elle est réussie ou démasquée, la suivante arrive. 3 missions par personne.</p><div style="height:14px"></div>${btn('acc','Démasquer un joueur','big')}<p style="margin:8px 0 14px">Bien vu : +4 points à la place du joueur démasqué. ${S.set.pen?'Raté : -1 point.':'Raté : aucune conséquence.'}</p>`+S.players.map(p=>{const m=S.m[p.id];return `<div class="row">${av(p.id)}<span class="n">${esc(p.name)}<small>${!S.miss[p.id]?'Missions terminées':(m.read?'En cours':'À lire')+` : mission ${m.done+1} sur ${m.max}`}</small></span>${S.miss[p.id]?btn('mread','Lire',m.read?'':'ok',`data-id="${p.id}"`)+(m.read?btn('mend','Réussie','',`data-id="${p.id}"`):''):''}</div>`;}).join('');},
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
function show(h){modal=true;const m=$('#modal');m.classList.remove('ed');m.innerHTML='<div>'+h+'</div>';m.hidden=false;m.scrollTop=0;paint(m);}
function hide(){modal=null;$('#modal').classList.remove('ed');$('#modal').hidden=true;$('#modal').innerHTML='';}
function ask(t,x,yes,fn,k='ok'){show(`<h2>${t}</h2><p>${x}</p><div class="g2" style="margin-top:20px">${btn('close','Retour')}${btn('yes',yes,k)}</div>`);ask.fn=fn;}
/* ---- création d'avatar ---- */
let edTab='visage',MOD=null,edPick='skin',edZoom=1;
const NAT=['#2a1d1a','#6b4226','#b8743a','#f0c85a','#c9482b','#b9bcc9'],VIF=['#ffffff','#22222e','#77808f','#d6263f','#ff8a5c','#ffd23f','#35d07f','#2f6b4f','#3d8bff','#1f3f7a','#8f6bff','#ff7ac6','#7a4a2b','#d8c7a3'];
const ED={
  visage:['Visage',[['c','skin','Peau',Sprites.SKINS,[5,0,6,1,7,2,8,3,9,4,10]],['o','shape','Forme du visage'],['o','nose','Nez'],['o','lips','Lèvres'],['t',[['freckle','Taches de rousseur'],['mole','Grain de beauté'],['wrinkle','Rides']]]]],
  cheveux:['Cheveux',[['c','hair','Couleur',Sprites.HAIRS,[0,8,1,9,2,10,3,11,4,12,13,5,14,6,15,7,16]],['o','style','Coiffure']]],
  yeux:['Yeux',[['c','eyec','Couleur',Sprites.EYES,[0,1,2,3,4,5,6,7]],['o','eye','Forme'],['o','brow','Sourcils'],['t',[['lash','Cils marqués']]]]],
  barbe:['Barbe',[['o','beard','Barbe et moustache'],['h','beardc','Couleur','Comme les cheveux',NAT]]],
  lunettes:['Lunettes',[['o','glasses','Lunettes'],['h','glc','Monture','Noire',['#6b4226','#d99a10','#b9bcc9','#ffffff','#d6263f','#3d8bff','#ff7ac6','#2f6b4f']]]],
  habits:['Habits',[['c','color','Couleur du joueur (course et affiche)',Sprites.COLORS,null],['o','cloth','Haut'],['h','topc','Couleur du haut','Comme le joueur',VIF],['h','top2','Deuxième couleur','Blanche',VIF.slice(1)],['c','pants','Pantalon',Sprites.PANTS,[0,1,2,3,4,5,6,7]],['c','shoe','Chaussures',Sprites.SHOES,[0,1,2,3,4,5]]]],
  chapeau:['Chapeau',[['o','hat','Sur la tête'],['h','hatc','Couleur','Comme le haut',VIF]]],
  corps:['Silhouette',[['o','size','Taille'],['o','build','Carrure'],['t',[['cape','Cape'],['scarf','Écharpe'],['bow','Nœud papillon'],['earring','Boucle d’oreille']]]]],
};
const HEXA=/^#[0-9a-f]{6}$/i,FULL=['cloth','size','build'];
function editor(){
  show(`<div class="edtop"><div class="edview"><canvas id="edc"></canvas><div id="edw" hidden><div id="edm"><canvas></canvas></div><div class="edov"><button data-c="edzoom" id="edz" aria-label="Agrandir la photo"></button><button data-c="edoff" aria-label="Fermer la photo">✕</button></div></div></div><div id="edk" hidden></div>
    <div class="edname"><input type="text" id="en" maxlength="12" value="${esc(edit.name)}" aria-label="Prénom">${btn('edmod','Photo')}${btn('edrnd','Hasard')}</div><div class="edtabs">${Object.entries(ED).map(([k,v])=>btn('edtab',v[0],'',`data-t="${k}"`)).join('')}</div></div>
    <div id="edp"></div><div class="edend">${btn('close','Annuler')}${btn('eds','Enregistrer','ok')}</div>`);
  $('#modal').classList.add('ed');edPaint();edPanel();edModel();
}
function edPaint(){const c=$('#edc');if(c)Sprites.paint(c,edit,{legs:'stand',arms:'down'});}
function edPanel(){
  const p=$('#edp');if(!p)return;document.querySelectorAll('.edtabs button').forEach(b=>{b.classList.toggle('on',b.dataset.t===edTab);b.setAttribute('aria-pressed',b.dataset.t===edTab);});
  const sw=(k,v,c,on,n)=>`<button aria-label="${n}" data-c="edv" data-k="${k}" data-v="${v}" class="${on?'on':''}" style="background:${c}"></button>`,own=(k,v)=>`<label class="own ${HEXA.test(v)?'on':''}" ${HEXA.test(v)?`style="background:${v}"`:''}>+<input type="color" data-k="${k}" value="${HEXA.test(v)?v:'#b8743a'}" aria-label="Autre couleur"></label>`;
  p.innerHTML=ED[edTab][1].map(r=>{const [t,k,n]=r,v=edit[k];
    if(t==='c')return `<h3>${n}</h3><div class="sw">${(r[4]||r[3].map((_,i)=>i)).map((i,x)=>k==='color'?sw(k,r[3][i],r[3][i],v===r[3][i],n+' '+(x+1)):sw(k,i,r[3][i],!HEXA.test(v)&&(v||0)===i,n+' '+(x+1))).join('')}${k==='color'?'':own(k,v)}</div>`;
    if(t==='h')return `<h3>${n}</h3><div class="sw"><button data-c="edv" data-k="${k}" data-v="" class="t ${v?'':'on'}">${r[3]}</button>${r[4].map((c,x)=>sw(k,c,c,v===c,n+' '+(x+1))).join('')}${own(k,r[4].includes(v)?'':v)}</div>`;
    if(t==='o')return `<h3>${n}</h3><div class="th ${FULL.includes(k)?'thb':''}">${Sprites.NAMES[k].map((x,i)=>`<button data-c="edv" data-k="${k}" data-v="${i}" class="${(+v||0)===i?'on':''}" aria-pressed="${(+v||0)===i}"><canvas data-th="${k}" data-i="${i}"></canvas>${x}</button>`).join('')}</div>`;
    return `<h3>Détails</h3><div class="sw">${k.map(([a,b])=>`<button data-c="edt" data-k="${a}" class="t ${edit[a]?'on':''}" aria-pressed="${!!edit[a]}">${b}</button>`).join('')}</div>`;}).join('')
   +(edTab==='corps'&&S.phase==='setup'?`<h3>Âge</h3><div class="sw"><button data-c="edt" data-k="kid" class="t ${edit.kid?'on':''}">Enfant</button></div><p style="margin-top:8px">« Enfant » donne un petit avantage aux défis et des missions adaptées.</p>${S.players.length>2?btn('edd','Retirer ce joueur','no full','style="margin-top:22px"'):''}`:'');
  p.querySelectorAll('canvas[data-th]').forEach(c=>{const k=c.dataset.th,a={...edit,[k]:+c.dataset.i};if(k!=='hat'&&['style','shape'].includes(k))a.hat=0;FULL.includes(k)?Sprites.paint(c,a):Sprites.head(c,a);});
}
// Photo modèle : reste dans le téléphone, sert à relever les vraies couleurs
function edModel(){
  const b=$('#edw'),k=$('#edk');if(!b)return;b.hidden=k.hidden=!MOD||MOD.id!==edit.id;if(b.hidden)return;
  const c=b.querySelector('canvas');if(c.dataset.n!==String(MOD.n)){c.dataset.n=MOD.n;c.width=MOD.cv.width;c.height=MOD.cv.height;c.getContext('2d').drawImage(MOD.cv,0,0);}
  c.style.width=edZoom*100+'%';c.onclick=e=>{const r=c.getBoundingClientRect(),x=Math.round((e.clientX-r.left)/r.width*c.width),y=Math.round((e.clientY-r.top)/r.height*c.height),s=Math.max(3,Math.round(c.width/r.width*4)),d=MOD.cv.getContext('2d').getImageData(Math.max(0,Math.min(c.width-s,x-(s>>1))),Math.max(0,Math.min(c.height-s,y-(s>>1))),s,s).data;let q=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)q[j]+=d[i+j];edit[edPick]='#'+q.map(v=>Math.round(v/(d.length/4)).toString(16).padStart(2,'0')).join('');edPaint();edPanel();toast('Couleur prise sur la photo');};
  k.innerHTML=`<p>Choisis, puis touche la photo pour en prendre la couleur.</p><div class="sw">${[['skin','Peau'],['hair','Cheveux'],['eyec','Yeux'],['beardc','Barbe'],['topc','Haut']].map(([a,t])=>btn('edpick',t,'t '+(a===edPick?'on':''),`data-k="${a}"`)).join('')}</div>`;$('#edz').textContent='×'+(edZoom===1?2:edZoom===2?4:1);
}
async function model(f){const u=URL.createObjectURL(f),im=new Image();im.src=u;try{await im.decode();}catch(e){URL.revokeObjectURL(u);return toast('Cette image ne peut pas être lue.');}
  const k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);cv.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);if(!edit)return;MOD={cv,id:edit.id,n:Date.now()};edZoom=1;edPick='skin';edModel();}
const keep=()=>{const n=$('#en');if(n)edit.name=n.value;};

/* ---------- actions ---------- */
const go=(c,a)=>{const r=send(c,a);if(r&&navigator.vibrate)navigator.vibrate(20);return r;};
const A={
  demo0(){go('demo',{});toast('Retour à ta partie…');},demo1(){ask('Voir la démo de la fin ?','L’écran passe sur une soirée inventée, avec tes joueurs. Ta vraie partie est gardée et tu la retrouves en quittant la démo.','Lancer la démo',()=>{if(go('demo',{on:1})){tab='direct';toast('L’écran se recharge, quelques secondes…');}});},
  updtv(){go('update');toast('L’écran se recharge…');},updme(){updateApp();},
  close:hide,yes(){const f=ask.fn;hide();f();},
  edit(d){edit={...P(d.id)};edTab='visage';editor();},edv(d){edit[d.k]=d.v===''?0:d.v[0]==='#'?d.v:+d.v;edPaint();edPanel();},edt(d){edit[d.k]=edit[d.k]?0:1;edPaint();edPanel();},edtab(d){edTab=d.t;edPanel();const m=$('#modal');m.scrollTop=0;},
  edoff(){MOD=null;edModel();},edmod(){$('#mod').click();},edpick(d){edPick=d.k;edModel();},edzoom(){edZoom=edZoom===1?2:edZoom===2?4:1;edModel();},
  edrnd(){const n=a=>Math.floor(Math.random()*a),N=Sprites.NAMES;Object.assign(edit,{skin:n(11),shape:n(4),nose:n(3),lips:n(3),hair:[0,8,1,9,2,10,3,4,13,5][n(10)],style:n(N.style.length),eyec:n(8),eye:n(4),brow:n(3),lash:n(2),beard:edit.kid?0:n(3)?0:n(N.beard.length),beardc:0,glasses:n(3)?0:n(N.glasses.length),glc:0,cloth:n(N.cloth.length),topc:0,top2:VIF[n(VIF.length)],pants:n(8),shoe:n(6),hat:n(3)?0:n(N.hat.length),hatc:0,freckle:n(4)?0:1,mole:0,wrinkle:0,earring:n(5)?0:1,cape:0,scarf:0,bow:0,size:n(3),build:n(3)});edPaint();edPanel();},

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
  mend(d){const p=P(d.id),m=S.m[p.id];show(`<h2>${esc(p.name)} a réussi sa mission ?</h2><p>Elle s’affichera sur la télé, ${m.done+1<m.max?`puis ${esc(p.name)} pourra lire la suivante.`:`et c’était la dernière de ${esc(p.name)}.`}</p>${btn('mok',`Oui : +4 pour ${esc(p.name)}`,'big full',`data-id="${p.id}" data-n="${m.done}"`)}${btn('close','Retour','full')}`);},
  mok(d){if(go('mOk',{id:d.id,n:+d.n}))hide();},
  // Démasquer : qui accuse, qui est accusé, puis le verdict
  acc(){show(`<h2>Qui accuse ?</h2><div class="who">${act().map(p=>pb(p,'acc2')).join('')}</div>${btn('close','Retour','full')}`);},
  acc2(d){show(`<h2>${esc(P(d.id).name)} accuse qui ?</h2><div class="who">${act().filter(p=>p.id!==d.id).map(p=>pb(p,'acc3').replace('data-c="acc3"',`data-c="acc3" data-by="${d.id}"`)).join('')}</div>${btn('acc','Retour','full')}`);},
  acc3(d){const a=P(d.by),p=P(d.id),m=S.m[p.id],ok=S.miss[p.id]&&m.read,D=`data-id="${p.id}" data-by="${a.id}" data-n="${m?.done||0}"`;
    show(`<h2>${esc(a.name)} accuse ${esc(p.name)}</h2><p>${esc(a.name)} dit à voix haute quelle est la mission. ${esc(p.name)} répond honnêtement.</p>${ok?btn('mby',`Démasqué : +4 pour ${esc(a.name)}`,'big full',D):`<p>${esc(p.name)} n’a pas de mission en cours${S.miss[p.id]?' : la prochaine n’a pas encore été lue':''}.</p>`}${S.set.pen?btn('mwr',`Raté : -1 pour ${esc(a.name)}`,'no full',D):''}${btn('acc2','Retour','full',`data-id="${a.id}"`)}`);},
  mby(d){if(go('mBy',{id:d.id,by:d.by,n:+d.n}))hide();},mwr(d){if(go('mWrong',{id:d.by,of:d.id}))hide();},
  cam(){$('#cam').click();},file(){$('#file').click();},slides(){go('slides');},skip(){go('skip');},
  mid(){go('mid');},adj(d){go('adjust',{id:d.id,n:+d.n});},sleep(d){go('sleep',{id:d.id});},tog(d){go('toggle',{id:+d.id});},deld(d){go('del',{id:d.id});},
  addd(){const t=$('#nt').value.trim(),x=$('#nd').value.trim();if(!t||!x)return toast('Il faut un titre et une consigne.');if(go('add',{t,d:x,pts:+$('#np').value,secs:+$('#ns').value})){document.activeElement?.blur();$('#nt').value=$('#nd').value='';toast('Défi ajouté !');}},
  finale(){ask('Lancer la finale ?','Le classement disparaît de l’écran et le dernier défi commence. Les missions non terminées ne rapporteront plus rien.','Lancer la finale',()=>go('finale'));},
  reveal(){go('reveal');},resume(){go('resume');},
  reset(){ask('Tout remettre à zéro ?','Les points, les missions et toutes les photos de l’écran seront effacés : récupère l’album avant. Les joueurs et leurs avatars restent. Les missions déjà vues ne ressortiront pas.','Tout effacer',()=>go('reset',{keep:1}),'no');},
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;document.activeElement?.blur();scrollTo(0,0);return draw(true);}const b=e.target.closest('[data-c]');if(b&&A[b.dataset.c])A[b.dataset.c](b.dataset);});
document.addEventListener('input',e=>{if(e.target.id==='gname')gname=e.target.value;if(e.target.id==='theme')theme=e.target.value;if(e.target.type==='color'&&edit){edit[e.target.dataset.k]=e.target.value;edPaint();}});
document.addEventListener('change',e=>{const v=e.target.value;if(e.target.id==='mod'){const f=e.target.files[0];if(f)model(f);e.target.value='';return;}if(e.target.type==='color')return edPanel();if(e.target.id==='rythme'){const[a,b]=v.split(',').map(Number);go('set',{min:a,max:b});e.target.blur();}if(e.target.id==='vol'){go('set',{vol:+v});e.target.blur();}if(e.target.id==='pen'){go('set',{pen:+v});e.target.blur();}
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
