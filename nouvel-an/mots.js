// Petits mots entre joueurs, puis l'affiche de chacun
const Mots=(()=>{
  const $=q=>document.querySelector(q),MAX=120,box=()=>$('#mots');
  let me=null,E={done:[],wait:[],open:false},sent={},draft={},edit=false,url=null,file=null,key='',busy=false,words=null,view='';
  const store='mots-'+location.hash.slice(1);try{const o=JSON.parse(localStorage.getItem(store));if(o){sent=o.sent||{};draft=o.draft||{};}}catch(e){}
  const keep=()=>{try{localStorage.setItem(store,JSON.stringify({sent,draft}));}catch(e){}};
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
  const send=m=>{if(conn?.open){conn.send(m);return true;}return false;};
  const visible=()=>!box().hidden,others=()=>R.pl.filter(p=>p.id!==me),state=()=>!me||!R?.fini?'non':(!sent[me]||edit)?'form':E.open?'affiche':'attente';
  function who(id){me=id;edit=false;url=null;file=null;key='';words=null;view='';if(E.open)send({t:'affiche',id});dot();}
  function dot(){const b=$('#tabs [data-s=mots]');if(b)b.classList.toggle('dot',!!me&&(!sent[me]||(E.open&&!url&&!visible())));}
  function show(){view='';render();}
  function render(){
    dot();if(!visible())return;const s=state(),v=s+me+(s==='attente'?JSON.stringify(E):'')+(s==='affiche'?key:'')+(s==='form'?E.open:'');if(v===view)return;view=v;const b=box();b.innerHTML='';
    if(s==='non'){b.append(el('h1','','Ton affiche'),el('p','',R?.fini?'Dis-moi d’abord à qui est ce téléphone.':'Elle sera disponible à la fin de la partie.'));if(R?.fini){const q=el('button','big','Choisir mon avatar');q.style.marginTop='18px';q.onclick=()=>see('q');b.append(q);}return;}
    if(s==='form')return form(b);if(s==='attente')return wait(b);poster(b);
  }
  function form(b){
    b.append(el('h1','','Un petit mot pour chacun'),el('p','','Il sera imprimé sur son affiche, dans la bulle de ton avatar. Personne ne le lit avant.'));const D=draft[me]=draft[me]||{};
    others().forEach(p=>{const r=el('div','pm'),c=el('canvas'),l=el('label'),n=el('small'),t=el('textarea');Sprites.paint(c,p);l.htmlFor=t.id='t-'+p.id;l.append(el('span','','Pour '+p.name),n);t.maxLength=MAX;t.style.setProperty('--c',p.color);t.value=D[p.id]||'';t.placeholder='Merci, une blague, un souvenir de la soirée…';const k=()=>n.textContent=`${t.value.length} sur ${MAX}`;k();t.oninput=()=>{D[p.id]=t.value;k();keep();};r.append(c,l,t);b.append(r);});
    const a=el('button','big','Envoyer mes petits mots');a.style.marginTop='22px';a.onclick=()=>{const vide=others().filter(p=>!(D[p.id]||'').trim());if(vide.length&&!a.dataset.ok){a.dataset.ok=1;a.textContent='Envoyer quand même';i.textContent=`Il manque un mot pour ${vide.map(p=>p.name).join(', ')}.`;return;}
      if(!send({t:'mots',from:me,w:D})){i.textContent='Pas de liaison avec l’écran pour l’instant. Tes mots sont gardés ici, réessaie dans quelques secondes.';return;}a.disabled=true;a.textContent='Envoi…';setTimeout(()=>{if(a.isConnected&&a.disabled){a.disabled=false;a.textContent='Envoyer mes petits mots';i.textContent='L’écran n’a pas répondu, réessaie.';}},6000);};
    const i=el('p');i.style.marginTop='12px';i.setAttribute('role','status');b.append(a,i);
    if(sent[me]){const q=el('button','full','Annuler');q.onclick=()=>{edit=false;show();};b.append(q);}
  }
  function wait(b){
    b.append(el('h1','','C’est envoyé !'),el('p','','Ton affiche apparaîtra ici dès que tout le monde aura écrit.'));const g=el('div','att');R.pl.forEach(p=>{const ok=E.done.includes(p.id),w=E.wait.includes(p.id),d=el('div',ok?'ok':''),c=el('canvas');Sprites.paint(c,p,ok?{legs:'stand',arms:'joie',face:'happy'}:w?{legs:'stand',arms:'down'}:{legs:'sit',arms:'down',face:'sleep'});d.append(c,el('span','',p.name),el('small','',ok?'a écrit':w?'écrit encore…':'dort déjà'));g.append(d);});
    const f=el('button','big','Regarder le film en attendant'),m=el('button','full','Modifier mes mots');f.onclick=()=>see('film');m.onclick=()=>{edit=true;show();};b.append(g,f,m);
  }
  function poster(b){
    b.append(el('h1','','Ton affiche'));if(!url){b.append(el('p','',words?'Impression en cours…':'Je rassemble les petits mots…'));make();return;}
    const i=el('img');i.id='aff';i.src=url;i.alt='Affiche de '+R.pl.find(p=>p.id===me).name;const a=el('button','big','Enregistrer ou imprimer'),m=el('button','full','Modifier mes mots');
    a.onclick=async()=>{if(touch&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')save([file]);}}else save([file]);};m.onclick=()=>{edit=true;show();};
    const t=el('p','','Format A4, prête à imprimer. Choisis « Enregistrer l’image » pour la garder.');t.style.marginTop='12px';b.append(i,a,m,t);
  }
  async function make(){
    if(!words){send({t:'affiche',id:me});return;}if(busy)return;busy=true;const id=me,p=R.pl.find(x=>x.id===id);
    try{await Promise.all([document.fonts.load('40px Pix'),document.fonts.load('600 40px Bri'),document.fonts.load('700 40px Bri'),document.fonts.load('500 40px Bri')]);await new Promise(r=>setTimeout(r,60));
      const n=R.pl.length,rank=Recap.rank(id),k=rank===1?0:n>2&&Recap.isLast(id)?5:Math.min(rank-1,4),m=MESSAGES[k],o={...m.o};if(o.arms==='up'||o.arms==='cup')o.arms='joie';
      const c=document.createElement('canvas');Affiche.draw(c,{name:p.name,av:p,rank,last:k===5,n,msg:{...m,d:n===6?m.d:m.d.replace('les cinq autres','les autres')},pose:o,...Recap.poster(id),words:others().map(q=>({av:q,name:q.name,t:words[q.id]||''}))});
      const f=await new Promise(r=>c.toBlob(r,'image/png'));c.width=c.height=1;if(id===me){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);file=new File([f],`affiche-${slug(p.name)}.png`,{type:'image/png'});key=url;}}
    catch(e){console.error(e);}busy=false;dot();render();
  }
  function got(m){
    if(m.t==='motsOk'&&me){sent[me]=true;edit=false;keep();view='';render();if(visible())scrollTo(0,0);}
    if(m.t==='etat'){const was=JSON.stringify(E);E=m;if(m.fini&&m.rev!==Recap.rev())send({t:'recap'});if(me&&m.open&&(JSON.stringify(m)!==was||!words))send({t:'affiche',id:me});render();}
    if(m.t==='affiche'&&m.id===me){if(JSON.stringify(words)!==JSON.stringify(m.w)){words=m.w;url=null;key='';view='';if(sent[me])make();}render();}
    if(m.t==='recap'&&url){url=null;key='';view='';render();}
  }
  return {who,show,got,fini:()=>!!url};
})();
