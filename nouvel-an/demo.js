// Démo de la fin de partie : une soirée inventée, dans un stockage à part. Aucune vraie mission n'est utilisée.
const Demo={
  fill(S,real){
    if(real?.players?.length)S.players=real.players.map(p=>({...p,active:true}));if(real?.id)S.id=real.id;if(real?.set)S.set=real.set;
    S.phase='live';S.paused=true;S.left=600000;
    const ids=S.players.map(p=>p.id),N=i=>S.players.find(p=>p.id===i).name,R=n=>Math.floor(Math.random()*n),mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;},won=(i,k)=>{(S.won[i]=S.won[i]||{})[k]=(S.won[i][k]||0)+1;};
    const games=['Skyjo','Dixit','6 qui prend','Uno','Time’s Up'],minis=mix(DEFIS.filter(d=>d.pts&&!d.judge&&d.cat!=='duel'&&!d.win)),ad=S.players.filter(p=>!p.kid).map(p=>p.id),out=[];
    const plan=['J','D','D','P','J','M','D','R','D','J','D','V','P','D','B','J','D','R','M','D','P','J','D','D'];
    plan.forEach((c,n)=>{
      if(c==='J'){const o=mix(ids),d={};o.forEach((i,k)=>d[i]=Math.max(0,6-k));won(o[0],'jeu');out.push({label:`${games.shift()} : victoire de ${N(o[0])}`,d,k:'jeu'});}
      if(c==='D'){const m=minis.pop(),w=m.team||m.sides?mix(ids).slice(0,Math.ceil(ids.length/2)):[ids[R(ids.length)]],d={};w.forEach(i=>{d[i]=m.pts;won(i,'defi');});out.push({label:`${m.t} : ${w.map(N).join(', ')}`,d,k:'defi',x:{good:[],J:null}});}
      if(c==='V'&&ad.length>1){const [a]=mix(ad),good=mix(ids.filter(i=>i!==a)).slice(0,2),d={[a]:2};good.forEach(i=>{d[i]=2;won(i,'pari');});won(a,'defi');out.push({label:`Bataille de regards : ${N(a)} (bons paris : ${good.map(N).join(', ')})`,d,k:'defi',x:{good,J:null}});}
      if(c==='M'){const i=ids[R(ids.length)];won(i,'mis');out.push({label:`${N(i)} réussit sa mission secrète`,d:{[i]:4},k:'mission',x:{by:null,of:i}});}
      if(c==='B'){const [a,b]=mix(ids);won(b,'det');out.push({label:`${N(b)} démasque ${N(a)}`,d:{[b]:4},k:'mission',x:{by:b,of:a}});}
      if(c==='R'){const g=GAGES[R(GAGES.length)],w=mix(ids).slice(0,g[1]||99);w.forEach(i=>S.gages[i]=(S.gages[i]||0)+1);out.push({ev:1,label:`Roue du chaos, « ${g[0]} » : ${w.map(N).join(', ')}`,k:'roue'});}
      if(c==='P')out.push({ev:1,label:'Séance photo : '+mix(DEFIS.filter(d=>d.cat==='photo'&&!d.newyear)).slice(0,3).map(d=>d.t).join(', '),k:'photo'});
    });
    const T=['Merci pour cette soirée, on a ri du début à la fin !','Je retiens une chose : ne plus jamais te laisser mélanger les cartes.','Belle année 2027 ! On remet ça très vite.','Ta danse inventée restera dans l’histoire.','Promis, l’an prochain je démasque ta mission.','Revanche à Pâques ?','Tu m’as doublé dans la dernière ligne droite, je ne m’en remets pas.'];const muet=S.players.find(p=>p.kid)?.id||ids[ids.length-1];
    ids.filter(i=>i!==muet).forEach((i,a)=>{S.words[i]={};ids.filter(j=>j!==i).forEach((j,b)=>S.words[i][j]=T[(a*2+b)%T.length]);S.wdone.push(i);});
    const b=Date.now()-120000,a=b-4.6*3600000;out.forEach((e,i)=>{const t=Math.round(a+(b-a)*i/(out.length-1));if(e.ev)S.ev.push({t,label:e.label,k:e.k,at:0});else S.log.push({id:'demo-'+i,t,label:e.label,d:e.d,k:e.k,...(e.x?{x:e.x}:{})});});
  },
  // photos d'exemple dessinées avec les avatars
  async photos(S,store){
    const T=DEFIS.filter(d=>d.cat==='photo'&&!d.newyear).slice(0,9),P=[['#7a3b52','#8f4a5f'],['#23506b','#2d6283'],['#5b3f8a','#6d4da3'],['#2f6b4f','#3a8161'],['#8a4a26','#a35a30']],F=['happy','silly','grr','ok','cry'],A=['up','wave','eyes','map','down','bar'];
    for(let n=0;n<T.length;n++){const c=document.createElement('canvas');c.width=320;c.height=240;const g=c.getContext('2d'),[p,q]=P[n%P.length];g.fillStyle=p;g.fillRect(0,0,320,240);g.fillStyle=q;for(let x=0;x<320;x+=24)g.fillRect(x,0,11,168);g.fillStyle='#4a2c22';g.fillRect(0,168,320,72);g.fillStyle='#ffd23f';for(let x=6;x<320;x+=20)g.fillRect(x,14+Math.round(Math.sin(x/28+n)*6),4,6);
      g.imageSmoothingEnabled=false;const w=Math.min(48,300/S.players.length);S.players.forEach((s,i)=>{const o={legs:(i+n)%5===4?'sit':'stand',arms:A[(i*2+n)%6],face:F[(i+n)%5]};g.save();g.translate(160+(i-(S.players.length-1)/2)*w,196+((i+n)%2)*12);if((i+n)%3===1)g.scale(-1,1);g.drawImage(Sprites.get(s,o),-36,-76,72,80);g.restore();});
      const d=document.createElement('canvas');d.width=1600;d.height=1200;const h=d.getContext('2d');h.imageSmoothingEnabled=false;h.drawImage(c,0,0,1600,1200);const blob=await new Promise(r=>d.toBlob(r,'image/jpeg',.92));await store({id:'demo'+n,theme:T[n].t+' (exemple)',blob});}
  },
};
