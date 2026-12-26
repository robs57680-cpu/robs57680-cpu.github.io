// Le film de la soirée (classement étape par étape) et les statistiques
const Recap=(()=>{
  const $=q=>document.querySelector(q),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),nb=s=>E(s).replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
  const KIND={jeu:['Jeu de société','var(--jeu)'],defi:['Mini-jeu','var(--defi)'],mission:['Mission secrète','var(--mission)'],corr:['Correction','#8f96bd'],photo:['Photos','#fff'],roue:['Roue du chaos','#c792ff'],minuit:['Minuit','#ffd23f']};
  const ord=n=>n===1?'1er':n+'e',pts=n=>n+(Math.abs(n)>1?' points':' point'),hm=t=>{const d=new Date(t);return d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0');};
  let D=null,sel=null,place=null,at=0,play=false,speed=1,timer,alt='tot',open='',started=false;
  const guess=l=>l.k||(/ : victoire de /.test(l.label)?'jeu':/mission secrète$| démasque /.test(l.label)?'mission':/^(Correction|Fausse accusation)/.test(l.label)?'corr':'defi');
  function load(m){
    const pl=m.pl,ev=[...m.log.map(l=>({t:l.t,label:l.label,d:l.d||{},k:guess(l),x:l.x||{}})),...(m.ev||[]).map(e=>({t:e.t,label:e.label,k:e.k,d:{},x:{}}))].sort((a,b)=>a.t-b.t);
    const same=D&&D.ev.length===ev.length;const raw=Object.fromEntries(pl.map(p=>[p.id,0])),steps=[{sc:{...raw},rk:Object.fromEntries(pl.map(p=>[p.id,1]))}];
    const rank=sc=>Object.fromEntries(pl.map(p=>[p.id,1+pl.filter(q=>sc[q.id]>sc[p.id]).length]));
    ev.forEach(e=>{for(const i in e.d)if(i in raw)raw[i]+=e.d[i];const sc=Object.fromEntries(pl.map(p=>[p.id,Math.max(0,raw[p.id])]));steps.push({sc,rk:rank(sc)});});
    const st={};pl.forEach(p=>{const s=st[p.id]={jeu:0,defi:0,mission:0,corr:0,pari:0,ok:0,det:0,caught:0,wins:0,mini:0,paris:0,best:null,lead:0,hi:99,lo:0,gages:m.gages?.[p.id]||0};
      ev.forEach((e,n)=>{const v=e.d[p.id]||0,r=steps[n+1].rk[p.id];s[e.k]!==undefined&&(s[e.k]+=v);if(e.k==='jeu'&&v===6)s.wins++;if(e.k==='defi'&&v>0){if(e.x.good?.includes(p.id)||e.x.J===p.id){s.pari+=v;if(e.x.good?.includes(p.id))s.paris++;}else s.mini++;}
        if(e.k==='mission'){if(e.x.by===p.id||(!e.x.of&&v&&/ démasque /.test(e.label)))s.det++;else if(v)s.ok++;if(e.x.by&&e.x.of===p.id)s.caught++;}
        if(v>0&&(!s.best||v>s.best.v))s.best={v,e};if(Object.values(steps[n+1].sc).some(x=>x>0)){s.hi=Math.min(s.hi,r);s.lo=Math.max(s.lo,r);if(r===1&&ev[n+1])s.lead+=ev[n+1].t-e.t;}});});
    D={pl,ev,steps,st,fin:steps[steps.length-1]};if(place!==null)me(place);else if(!sel)sel=pl[0].id;if(!same){at=0;started=false;}if(open)show(open,!same);
  }
  const P=i=>D.pl.find(p=>p.id===i),order=s=>[...D.pl].sort((a,b)=>s.sc[b.id]-s.sc[a.id]);
  function me(i){place=i;if(D&&P(i))sel=i;}
  const rank=i=>D.fin.rk[i],isLast=i=>!D.pl.some(p=>D.fin.rk[p.id]>D.fin.rk[i]);
  const pose=(e,p,o)=>Sprites.paint(e,p,o);
  /* ---------- film ---------- */
  function film(){
    const el=$('#film');if(!D){el.innerHTML='<p class="wait">Le film de la soirée arrive…</p>';return;}
    if(!D.ev.length){el.innerHTML='<p class="wait">Rien à raconter pour l’instant.</p>';return;}
    el.innerHTML=`<h1>Le film de la soirée</h1><div class="evt" aria-live="off"></div><div class="board" style="height:${D.pl.length*62}px">${D.pl.map(p=>`<div class="rk" data-i="${p.id}" style="--c:${p.color}"><b></b><canvas></canvas><div><span class="nm">${E(p.name)}</span><div class="tr"><i></i></div></div><span class="sc"></span><span class="up"></span></div>`).join('')}</div>
      <div class="end"></div><input type="range" min="0" max="${D.ev.length}" value="0" aria-label="Moment de la soirée"><div class="ctl"><button data-a="prev" aria-label="Étape précédente">&lt;</button><button data-a="play" class="ok"></button><button data-a="next" aria-label="Étape suivante">&gt;</button><button data-a="speed"></button></div>`;
    el.querySelector('input').oninput=e=>{stop();go(+e.target.value);};
    el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>({prev(){stop();go(at-1);},next(){stop();go(at+1);},speed(){speed=speed===1?2:speed===2?4:1;btns();if(play)tick();},play(){if(play)return stop();if(at>=D.ev.length)go(0);play=true;btns();tick(400);}})[b.dataset.a]());
    go(at,true);if(!started){started=true;play=true;tick(1200);}btns();
  }
  const btns=()=>{const a=$('#film [data-a=play]');if(a){a.textContent=play?'Pause':at>=D.ev.length?'Revoir':'Lecture';$('#film [data-a=speed]').textContent='×'+speed;}};
  const stop=()=>{play=false;clearTimeout(timer);btns();};
  function tick(ms){clearTimeout(timer);const e=D.ev[at-1];timer=setTimeout(()=>{if(!play||open!=='film')return;if(at>=D.ev.length)return stop();go(at+1);tick();},ms??((e&&!Object.keys(e.d).length?1700:2300)/speed));}
  function go(n,quick){
    n=Math.max(0,Math.min(D.ev.length,n));const fwd=n===at+1&&!quick;at=n;const s=D.steps[n],b=D.steps[Math.max(0,n-1)],e=D.ev[n-1],top=Math.max(1,...Object.values(D.fin.sc)),el=$('#film'),c=el.querySelector('.evt'),any=Object.values(s.sc).some(v=>v>0);
    const k=e?KIND[e.k]:['Départ','#ffd23f'];c.style.setProperty('--k',k[1]);c.innerHTML=e?`<small>${hm(e.t)}, ${k[0].toLowerCase()} (${n} sur ${D.ev.length})</small><p>${nb(e.label)}</p>`:'<small>Départ</small><p>Tout le monde à zéro, tout est encore possible.</p>';
    order(s).forEach((p,i)=>{const r=el.querySelector(`.rk[data-i="${p.id}"]`),v=s.sc[p.id]-b.sc[p.id],rk=s.rk[p.id];r.style.transform=`translateY(${i*62}px)`;r.querySelector('b').textContent=any?rk:'';r.querySelector('.tr i').style.width=s.sc[p.id]/top*100+'%';r.querySelector('.sc').textContent=s.sc[p.id];
      const end=n===D.ev.length,cr=any&&rk===1?1:0;pose(r.querySelector('canvas'),p,end&&cr?{legs:'stand',arms:'cup',face:'happy',crown:1}:v>0&&n?{legs:'stand',arms:'up',face:'happy',crown:cr}:rk>b.rk[p.id]&&n?{legs:'stand',arms:'down',face:'grr',crown:cr}:{legs:'stand',arms:'down',crown:cr});
      const u=r.querySelector('.up');u.classList.remove('on');if(fwd&&v){void u.offsetWidth;u.textContent=(v>0?'+':'')+v;u.classList.toggle('neg',v<0);u.classList.add('on');}});
    const w=D.pl.filter(p=>D.fin.rk[p.id]===1).map(p=>p.name);el.querySelector('.end').innerHTML=n===D.ev.length?`<div class="win">${nb((w.length>1?'Victoire partagée : ':'Victoire : ')+w.join(' et ')+' !')}</div>`:'';el.querySelector('input').value=n;btns();
  }
  /* ---------- statistiques ---------- */
  const ALT={tot:['Réel','#ffd23f',p=>D.fin.sc[p.id]],jeu:['Que les jeux de société','var(--jeu)',p=>D.st[p.id].jeu],defi:['Que les mini-jeux','var(--defi)',p=>D.st[p.id].defi]};
  const rankBy=(f,p)=>1+D.pl.filter(q=>f(q)>f(p)).length;
  function dur(ms){const m=Math.round(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0');}
  function stats(){
    const el=$('#stats');if(!D){el.innerHTML='<p class="wait">Les statistiques arrivent…</p>';return;}
    const p=P(sel)||D.pl[0],s=D.st[p.id],f=ALT[alt][2],mx=Math.max(1,...D.pl.map(f)),tile=(k,n,v,r)=>`<div class="tile" style="--k:var(--${k})"><b>${v}</b><span>${n}</span><small>${ord(r)} sur ${D.pl.length}</small></div>`,by=k=>rankBy(q=>D.st[q.id][k],p),sorted=order(D.fin);
    el.innerHTML=`<h1>Les statistiques</h1><div class="chips">${sorted.map(q=>`<button data-p="${q.id}" class="${q.id===p.id?'on':''}" aria-pressed="${q.id===p.id}" style="--c:${q.color}"><canvas></canvas>${E(q.name)}</button>`).join('')}</div>
      <div class="hero"><canvas></canvas><div><b>${E(p.name)}</b><span>${ord(D.fin.rk[p.id])}, ${pts(D.fin.sc[p.id])}</span></div></div>
      <div class="tiles">${tile('jeu','Jeux de société',s.jeu,by('jeu'))}${tile('defi','Mini-jeux',s.defi,by('defi'))}${tile('mission','Missions',s.mission,by('mission'))}</div>
      <dl class="facts"><dt>Jeux gagnés</dt><dd>${s.wins}</dd><dt>Mini-jeux gagnés</dt><dd>${s.mini}${s.pari?`, plus ${pts(s.pari)} en pariant ou comme juge`:''}</dd><dt>Missions</dt><dd>${s.ok} réussie${s.ok>1?'s':''}, ${s.caught} grillée${s.caught>1?'s':''}, ${s.det} démasquée${s.det>1?'s':''} chez les autres</dd><dt>Meilleur coup</dt><dd>${s.best?`+${s.best.v} à ${hm(s.best.e.t)}, ${nb(s.best.e.label.split(' : ')[0])}`:'Aucun, mais quel style'}</dd><dt>Temps en tête</dt><dd>${dur(s.lead)}</dd><dt>Places occupées</dt><dd>${s.hi===99?'-':s.hi===s.lo?ord(s.hi)+' toute la soirée':`de la ${s.hi===1?'1re':s.hi+'e'} à la ${s.lo}e`}</dd><dt>Gages reçus</dt><dd>${s.gages}</dd>${s.corr?`<dt>Corrections</dt><dd>${s.corr>0?'+':''}${s.corr}</dd>`:''}</dl>
      <h2>La course aux points</h2><div class="curve"></div><p style="font-size:14px;margin-top:6px">${E(p.name)} en gras, dans sa couleur. Touche la courbe pour voir les scores.</p>
      <h2>Et si on n’avait compté que…</h2><div class="seg">${Object.entries(ALT).map(([k,a])=>`<button data-alt="${k}" class="${k===alt?'on':''}" aria-pressed="${k===alt}">${a[0]}</button>`).join('')}</div>
      ${[...D.pl].sort((a,b)=>f(b)-f(a)).map(q=>{const r=rankBy(f,q),d=D.fin.rk[q.id]-r;return `<div class="alt ${q.id===p.id?'me':''}" style="--k:${ALT[alt][1]}"><span>${r}</span><span class="n">${E(q.name)}</span><div class="tr"><i style="width:${f(q)/mx*100}%"></i></div><span>${f(q)}</span><em>${alt==='tot'?'':d>0?`+${d} place${d>1?'s':''}`:d<0?`${d} place${d<-1?'s':''}`:'pareil'}</em></div>`;}).join('')}
      <h2>Tout le monde</h2><table><thead><tr><th>Joueur</th><th>Jeux</th><th>Mini-jeux</th><th>Missions</th><th>Total</th></tr></thead><tbody>${sorted.map(q=>{const t=D.st[q.id];return `<tr class="${q.id===p.id?'me':''}"><td>${E(q.name)}</td><td>${t.jeu}</td><td>${t.defi}</td><td>${t.mission}</td><td>${D.fin.sc[q.id]}</td></tr>`;}).join('')}</tbody></table>${D.pl.some(q=>D.st[q.id].corr)?'<p style="font-size:14px;margin-top:6px">Le total comprend aussi les corrections.</p>':''}`;
    el.querySelectorAll('.chips button').forEach(b=>{pose(b.querySelector('canvas'),P(b.dataset.p),{legs:'stand',arms:'down'});b.onclick=()=>{sel=b.dataset.p;const x=el.querySelector('.chips').scrollLeft;stats();$('#stats .chips').scrollLeft=x;};});
    pose(el.querySelector('.hero canvas'),p,D.fin.rk[p.id]===1?{legs:'stand',arms:'cup',face:'happy',crown:1}:{legs:'stand',arms:'wave',face:'happy'});
    el.querySelectorAll('[data-alt]').forEach(b=>b.onclick=()=>{alt=b.dataset.alt;const y=scrollY;stats();scrollTo(0,y);});curve(el.querySelector('.curve'),p);
  }
  function curve(box,me){
    const W=360,H=210,l=30,r=12,t=14,b=26,ev=D.ev;if(ev.length<2){box.innerHTML='<p style="padding:14px">Pas encore assez de points pour tracer la course.</p>';return;}
    const t0=ev[0].t,t1=Math.max(t0+1,ev[ev.length-1].t),mx=Math.max(5,...Object.values(D.fin.sc)),stepY=mx>60?20:mx>25?10:5,X=x=>l+(x-t0)/(t1-t0)*(W-l-r),Y=v=>H-b-v/mx*(H-t-b);
    const path=p=>{let d=`M${l},${Y(0)}`;ev.forEach((e,n)=>{d+=`H${X(e.t).toFixed(1)}V${Y(D.steps[n+1].sc[p.id]).toFixed(1)}`;});return d;};let g='';for(let v=0;v<=mx;v+=stepY)g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#352c78"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
    [0,.5,1].forEach(q=>{g+=`<text x="${X(t0+(t1-t0)*q)}" y="${H-7}" text-anchor="${q?q===1?'end':'middle':'start'}">${hm(t0+(t1-t0)*q)}</text>`;});
    const line=(p,w,o)=>`<path d="${path(p)}" fill="none" stroke="${p.color}" stroke-width="${w}" opacity="${o}" stroke-linejoin="round"/>`;
    box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution des scores pendant la soirée">${g}${D.pl.filter(p=>p.id!==me.id).map(p=>line(p,2,.5)).join('')}<path d="${path(me)}" fill="none" stroke="#1d1748" stroke-width="7"/>${line(me,3.5,1)}<circle cx="${X(t1)}" cy="${Y(D.fin.sc[me.id])}" r="5" fill="${me.color}" stroke="#1d1748" stroke-width="2"/><line class="x" y1="${t}" y2="${H-b}" stroke="#fff" opacity="0"/></svg><div class="tip" hidden></div>`;
    const x=box.querySelector('.x'),tip=box.querySelector('.tip'),mv=e=>{const q=box.getBoundingClientRect(),px=(e.clientX-q.left)/q.width*W,tt=t0+(px-l)/(W-l-r)*(t1-t0);let n=0;ev.forEach((v,i)=>{if(Math.abs(v.t-tt)<Math.abs(ev[n].t-tt))n=i;});const s=D.steps[n+1];x.setAttribute('x1',X(ev[n].t));x.setAttribute('x2',X(ev[n].t));x.setAttribute('opacity',.7);tip.hidden=false;tip.style.left=px>W/2?'8px':'auto';tip.style.right=px>W/2?'auto':'8px';tip.innerHTML=`<b>${hm(ev[n].t)}</b><br>`+order(s).map(p=>`${E(p.name)} : ${s.sc[p.id]}`).join('<br>');};
    box.onpointerdown=mv;box.onpointermove=mv;box.onpointerleave=()=>{tip.hidden=true;x.setAttribute('opacity',0);};
  }
  function show(k,fresh){const was=open;open=k;if(k!=='film')clearTimeout(timer);if(k==='film'&&(was!=='film'||fresh!==false)){film();if(play)tick(700);}if(k==='stats')stats();}
  // Données de l'affiche d'un joueur
  function poster(i){const s=D.st[i],pl=(n,a,b)=>`${n} ${n>1?b:a}`,b=s.best,l=b&&b.e.label.split(' : ')[0];
    const best=!b?'Meilleur coup : l’an prochain':b.e.k==='jeu'?`Meilleur coup : +${b.v} à ${l==='Jeu de société'?'un jeu':l}`:b.e.k==='mission'?`Meilleur coup : +${b.v} en mission`:`Meilleur coup : +${b.v}, ${l}`;
    const x=s.det?pl(s.det,'mission démasquée','missions démasquées'):s.ok?pl(s.ok,'mission réussie','missions réussies'):s.paris?pl(s.paris,'bon pari','bons paris'):pl(s.mini,'mini-jeu gagné','mini-jeux gagnés');
    return {tot:D.fin.sc[i],jeu:s.jeu,defi:s.defi,mis:s.mission,facts:[pl(s.wins,'jeu gagné','jeux gagnés'),best,dur(s.lead)+' en tête',x,pl(s.gages,'gage reçu','gages reçus')]};}
  const rev=()=>D?D.ev.length:-1;
  return {load,show,me,rank,isLast,poster,rev};
})();
