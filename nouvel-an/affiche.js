// Affiche A4 (2480 x 3508, 300 dpi). d = {name, av, rank, last, n, msg, pose, tot, jeu, defi, mis, facts:[[k,v]], words:[{av,name,t}]}
const Affiche=(()=>{
  const W=2480,H=3508,INK='#1b1236',PAPER='#fff3d9',PIX='Pix',TXT='Bri';
  const METAL=[['#fff3a6','#ffd23f','#e09a12','#a8640a'],['#ffffff','#dfe5f2','#a3aec8','#6d7896'],['#ffd9ae','#e8955a','#b8622f','#7d3c1a'],['#c98a5e','#8a4f2d','#64351c','#3f1f10'],['#cbb8ff','#8f6bff','#6541cf','#40258f'],['#b5ffe0','#3ee6a8','#1fae7b','#107350']];
  const DIG={1:['00100','01100','00100','00100','00100','00100','01110'],2:['01110','10001','00001','00110','01000','10000','11111'],3:['11110','00001','00001','01110','00001','00001','11110'],4:['00010','00110','01010','10010','11111','00010','00010'],5:['11111','10000','11110','00001','00001','10001','01110'],6:['01110','10000','10000','11110','10001','10001','01110'],7:['11111','00001','00010','00100','01000','01000','01000'],8:['01110','10001','10001','01110','10001','10001','01110']};
  const nb=s=>s.replace(/ ([!?:;»])/g,'\u00a0$1');
  let s0=11;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647;
  function lines(g,t,w){const o=[];let l='';for(const m of t.split(' ')){const k=l?l+' '+m:m;if(l&&g.measureText(k).width>w){o.push(l);l=m;}else l=k;}if(l)o.push(l);return o;}
  function outline(c){const w=c.width,h=c.height,g=c.getContext('2d'),im=g.getImageData(0,0,w,h),a=im.data,s=[];for(let i=0;i<w*h;i++)s[i]=a[i*4+3]>0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!s[i]&&((x&&s[i-1])||(x<w-1&&s[i+1])||(y&&s[i-w])||(y<h-1&&s[i+w]))){a[i*4]=27;a[i*4+1]=18;a[i*4+2]=54;a[i*4+3]=255;}}g.putImageData(im,0,0);return c;}
  function cup(rank,kind){
    const c=document.createElement('canvas');c.width=38;c.height=40;const g=c.getContext('2d'),[L,M,D,X]=METAL[kind],p=(k,x,y,w=1,h=1)=>{g.fillStyle=k;g.fillRect(x+1,y,w,h);};
    // anses
    for(const m of [0,1]){const q=(k,x,y,w,h)=>p(k,m?36-x-w:x,y,w,h);q(M,1,5,5,3);q(M,0,7,3,7);q(D,1,13,3,3);q(D,3,15,4,3);q(D,6,17,4,2);q(m?D:L,1,5,4,1);}
    // vasque
    const half=[14,14,13,13,13,13,13,13,13,12,12,12,11,11,10,9,8,7,5,3];half.forEach((w,i)=>{const y=1+i;p(M,18-w,y,w*2);p(L,18-w,y,Math.max(2,Math.round(w*.24)));p(D,18+Math.round(w*.66),y,w-Math.round(w*.66));});
    p(L,4,1,28,1);p(D,5,3,26,1);p('#fff',7,5,2,6);p('#fff',7,12,2,2);
    // pied
    p(M,16,21,4,3);p(D,18,21,2,3);p(L,16,21,1,3);p(M,13,24,10,2);p(D,19,24,4,2);p(L,13,24,4,1);
    // socle
    p('#3b2a78',9,26,18,2);p('#2b1d5c',6,28,24,10);p('#4d3a94',6,28,24,1);p(M,8,30,20,6);p(L,8,30,20,1);p(D,8,35,20,1);
    // numéro
    for(const [k,o] of [[X,0]])DIG[rank].forEach((r,y)=>[...r].forEach((v,x)=>{if(v==='1')p(k,13+x*2+o,5+y*2+o,2,2);}));
    return outline(c);
  }
  // rectangle à coins en escalier, avec contour
  function step(g,x,y,w,h,u,fill,bd){const b=(c,i)=>{g.fillStyle=c;g.fillRect(x+i+2*u,y+i,w-2*i-4*u,h-2*i);g.fillRect(x+i+u,y+i+u,w-2*i-2*u,h-2*i-2*u);g.fillRect(x+i,y+i+2*u,w-2*i,h-2*i-4*u);};if(bd){b(bd,0);b(fill,u);}else b(fill,0);}
  // feu d'artifice sur une grille de pixels : 8 longs rayons, 8 courts
  function burst(g,x,y,r,u,c1,c2){const D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],K=[[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]];x=Math.round(x/u)*u;y=Math.round(y/u)*u;const q=(c,a,b)=>{g.fillStyle=c;g.fillRect(x+a*u,y+b*u,u,u);};
    D.forEach(([a,b])=>{const m=a&&b?Math.round(r*.72):r;for(let k=2;k<=m;k++)if(k!==m-1)q(k>m-3?c2:c1,a*k,b*k);});K.forEach(([a,b])=>{const m=Math.round(r*.42);for(let k=2;k<=m;k++)q(k===m?c1:c2,a*k,b*k);});}
  function draw(cv,d){
    cv.width=W;cv.height=H;const g=cv.getContext('2d');s0=11;const col=d.av.color,F=(z,f=PIX,w=400)=>g.font=`${w} ${z}px ${f}`;g.textBaseline='alphabetic';
    /* ---- décor ---- */
    const SK=['#241a5c','#33236f','#4b2c85','#6b3a94','#94448f','#bf5184','#e2676f','#f98a5c','#ffb05e','#ffd07a'],G=1610,U=20,bh=Math.ceil(G/SK.length/U)*U;
    SK.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*bh,W,bh+U);if(i)for(let x=0;x<W;x+=U*2){g.fillRect(x+(i%2?0:U),i*bh-U,U,U);if((x/U/2)%2===i%2)g.fillRect(x+U,i*bh-U*2,U,U);}});
    g.fillStyle='#fff';for(let i=0;i<60;i++){const x=Math.round(rnd()*W/10)*10,y=Math.round(rnd()*700/10)*10;if(y>90&&y<240)continue;g.globalAlpha=.35+rnd()*.6;g.fillRect(x,y,rnd()>.8?20:10,10);}g.globalAlpha=1;
    const SX=840,SY=1080,SR=560;g.fillStyle='#ffe9a3';for(let y=-SR;y<SR;y+=U){const w=Math.round(Math.sqrt(SR*SR-(y+U/2)**2)/U)*U;g.fillRect(SX-w,SY+y,w*2,U);}g.fillStyle='#fff6d2';const R2=SR-90;for(let y=-R2;y<R2;y+=U){const w=Math.round(Math.sqrt(R2*R2-(y+U/2)**2)/U)*U;g.fillRect(SX-w,SY+y,w*2,U);}
    burst(g,200,900,9,20,'#ff8ad4','#ffe3f4');burst(g,1400,800,6,20,'#7ee0ff','#ffffff');burst(g,2330,870,7,20,'#3ee6a8','#d5fff0');
    // ville
    const city=(c,mn,mx,win)=>{let x=0;while(x<W){const w=(5+Math.floor(rnd()*8))*U,h=(mn+Math.floor(rnd()*(mx-mn)))*U;g.fillStyle=c;g.fillRect(x,G-h,w,h);if(rnd()>.55)g.fillRect(x+Math.floor(w/U/2)*U,G-h-5*U,U,5*U);if(win){g.fillStyle='#ffcf6b';for(let yy=G-h+2*U;yy<G-2*U;yy+=2*U)for(let xx=x+U;xx<x+w-U;xx+=2*U)if(rnd()>.55)g.fillRect(xx,yy,U,U);}x+=w;}};
    city('#a3487f',9,22);city('#4a2468',5,15,true);
    /* ---- nom ---- */
    F(92);g.fillStyle='#fff';g.fillText('La Course du Nouvel An',130,196);g.textAlign='right';g.fillText('31 décembre 2026',W-130,196);g.textAlign='left';
    let z=760;F(z);const nw=g.measureText(d.name).width;z=Math.min(610,z*(W-250)/nw);F(z);const m=g.measureText(d.name),by=250+m.actualBoundingBoxAscent,nx=130;
    const free=W-nx-m.width;if(free>700){burst(g,W-free*.5+40,470,Math.min(13,Math.round(free/90)),20,'#ffd23f','#fff3a6');if(free>1100)burst(g,W-free+260,600,6,20,'#ff8ad4','#ffe3f4');}
    g.fillStyle=INK;for(let k=1;k<=5;k++)g.fillText(d.name,nx+k*6,by+k*6);g.fillStyle=col;g.fillText(d.name,nx,by);
    /* ---- avatar et coupe ---- */
    g.imageSmoothingEnabled=false;const C=23,sp=Sprites.get(d.av,d.pose),px=sp.getContext('2d').getImageData(0,0,sp.width,sp.height).data;let hi=0;while(hi<sp.height-1&&!px.subarray(hi*sp.width*4,(hi+1)*sp.width*4).some(Boolean))hi++;
    const lim=d.pose.crown?1:4,A=Math.min(28,2*Math.floor(14*(37-lim)/(37-hi/2)));   // cheveux ou chapeau très hauts : avatar réduit pour laisser lire le prénom
    const sh=(x,w)=>{g.fillStyle='rgba(27,18,54,.45)';g.fillRect(x-w/2,G-18,w,36);};sh(SX+10,700);sh(1830,680);
    g.drawImage(sp,SX-18*A,G-37*A-A+4,36*A,40*A);
    g.drawImage(cup(d.rank,d.last?5:Math.min(d.rank-1,4)),1830-19*C,G-38.7*C,38*C,40*C);
    F(108);g.textAlign='center';g.fillStyle=INK;g.fillText((d.rank===1?'1re':d.rank+'e')+' place',1830,G-38.7*C+34.2*C);g.textAlign='left';
    // étincelles autour de la coupe
    [[2290,1270,3],[1450,1330,2]].forEach(([x,y,k])=>{g.fillStyle='#fff';const u=14;g.fillRect(x-u/2,y-k*u-u/2,u,(2*k+1)*u);g.fillRect(x-k*u-u/2,y-u/2,(2*k+1)*u,u);});
    /* ---- ligne d'arrivée ---- */
    const Q=40;for(let y=0;y<2;y++)for(let x=0;x<W/Q;x++){g.fillStyle=(x+y)%2?'#fff':INK;g.fillRect(x*Q,G+y*Q,Q,Q);}
    /* ---- statistiques ---- */
    let y=G+2*Q;const SH=384;g.fillStyle=col;g.fillRect(0,y,W,SH);g.fillStyle=INK;
    const big=[[d.tot,d.tot>1?'points':'point',250],[d.jeu,'en jeux de société',190],[d.defi,'en mini-jeux',190],[d.mis,'en missions secrètes',190]],xs=[130,0,0,0];
    {F(250);const a=130+g.measureText(String(d.tot)).width;F(92);const end=a+22+g.measureText('points').width+110;F(50,TXT,700);const ws=big.slice(1).map(b=>g.measureText(b[1]).width),gp=(W-130-end-ws.reduce((x,y)=>x+y,0))/2;xs[1]=end;xs[2]=end+ws[0]+gp;xs[3]=xs[2]+ws[1]+gp;}
    big.forEach(([v,l,s],i)=>{F(s);g.fillText(v,xs[i],y+208);const w=g.measureText(String(v)).width;if(i){F(50,TXT,700);g.fillText(l,xs[i],y+270);}else{F(92);g.fillText(l,xs[i]+w+22,y+208);F(50,TXT,700);g.fillText(`${d.rank===1?'1re':d.rank+'e'} place sur ${d.n}`,xs[0],y+270);}});
    g.fillRect(130,y+298,W-260,6);
    let sz=43;F(sz,TXT,600);while(sz>28&&d.facts.reduce((s,f)=>s+g.measureText(f).width,0)>W-260-40*(d.facts.length-1))F(--sz,TXT,600);let tw=d.facts.reduce((s,f)=>s+g.measureText(f).width,0),gap=(W-260-tw)/(d.facts.length-1),fx=130;d.facts.forEach(f=>{g.fillText(f,fx,y+356);fx+=g.measureText(f).width+gap;});
    y+=SH;
    /* ---- message ---- */
    g.fillStyle=PAPER;g.fillRect(0,y,W,H-y);const MW=930,TX=1130,TWD=W-130-TX;
    let hz=240,hl;for(;;){F(hz);hl=lines(g,nb(d.msg.t),MW);if((hl.length*hz<=500&&hl.every(l=>g.measureText(l).width<=MW))||hz<=100)break;hz-=6;}g.fillStyle=INK;hl.forEach((l,i)=>g.fillText(l,124,y+70+hz*.62+i*hz*.84));
    const mz=d.msg.ps?45:54;F(mz,TXT,500);let ty=y+66+mz*.75;lines(g,nb(d.msg.d),TWD).forEach(l=>{g.fillText(l,TX,ty);ty+=mz*1.34;});
    if(d.msg.ps){F(41,TXT,700);const L=lines(g,nb(d.msg.ps),TWD-88),ph=L.length*52+48;ty-=22;g.fillStyle=INK;step(g,TX,ty,TWD,ph,12,INK);g.fillStyle='#fff';L.forEach((l,i)=>g.fillText(l,TX+44,ty+59+i*52));ty+=ph;}
    /* ---- les autres joueurs et leurs petits mots ---- */
    ty=Math.max(ty,y+70+hz*.62+(hl.length-1)*hz*.84+40);const GY=H-165,n=d.words.length,cw=(W-220)/n,AV=n>5?6.5:7.5,top=GY-37*AV;
    g.fillStyle='#ffd9a0';g.fillRect(0,GY-60,W,H-GY+60);for(let x=0;x<W;x+=80){g.fillStyle='#ffc97f';g.fillRect(x,GY-60,40,20);}
    let fz=n>5?38:46;const maxH=top-ty-80;let all;for(;;){F(fz,TXT,600);all=d.words.map(o=>o.t?lines(g,nb(o.t),cw-72):[]);if(Math.max(...all.map(a=>a.length))*fz*1.3+92<=maxH||fz<26)break;fz-=1;}
    d.words.forEach((o,i)=>{const cx=110+cw*(i+.5),L=all[i],h=L.length?L.length*fz*1.3+88:210,bx=cx-cw/2+10,bw=cw-20,yb=top-46;
      step(g,bx,yb-h,bw,h,10,'#fff',INK);g.fillStyle=INK;g.fillRect(cx-40,yb-10,60,20);g.fillRect(cx-30,yb+10,40,20);g.fillRect(cx-20,yb+30,20,10);g.fillStyle='#fff';g.fillRect(cx-30,yb-10,40,20);g.fillRect(cx-20,yb+10,20,20);g.fillStyle=o.av.color;g.fillRect(bx+20,yb-h+10,bw-40,14);
      F(fz,TXT,600);g.fillStyle=INK;L.forEach((l,k)=>g.fillText(l,bx+30,yb-h+50+fz*.82+k*fz*1.3));
      if(!L.length){let e=112;const E='👑😴💤';F(e,'"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif');e=Math.min(e,e*(bw-60)/g.measureText(E).width);F(e,'"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif');g.textAlign='center';g.textBaseline='middle';g.fillText(E,cx,yb-h/2+12);g.textAlign='left';g.textBaseline='alphabetic';}
      g.fillStyle='rgba(27,18,54,.25)';g.fillRect(cx-90,GY-9,180,18);g.imageSmoothingEnabled=false;g.save();g.translate(cx,0);if(i>=n/2)g.scale(-1,1);g.drawImage(Sprites.get(o.av,{legs:'stand',arms:['coucou','joie','coucou','joie','coucou'][i%5],face:'happy'}),-18*AV,GY-38*AV,36*AV,40*AV);g.restore();
      F(80);F(Math.min(80,80*(cw-34)/g.measureText(o.name).width));g.textAlign='center';g.fillStyle=INK;g.fillText(o.name,cx,GY+92);g.textAlign='left';});
    return cv;
  }
  // Fichier PNG de l'affiche d'un joueur : pl = joueurs, words = {auteur: texte}. Recap doit être chargé.
  const slug=s=>s.normalize('NFD').replace(/[^\w ]/g,'').trim().replace(/ +/g,'-').toLowerCase()||'joueur';
  async function file(id,pl,words){
    await Promise.all(['40px Pix','500 40px Bri','600 40px Bri','700 40px Bri'].map(f=>document.fonts.load(f)));
    const n=pl.length,p=pl.find(x=>x.id===id),rank=Recap.rank(id),k=rank===1?0:n>2&&Recap.isLast(id)?5:Math.min(rank-1,4),m=MESSAGES[k],o={...m.o};if(o.arms==='up'||o.arms==='cup')o.arms='joie';
    const c=document.createElement('canvas');draw(c,{name:p.name,av:p,rank,last:k===5,n,msg:{...m,d:n===6?m.d:m.d.replace('les cinq autres','les autres')},pose:o,...Recap.poster(id),words:pl.filter(q=>q.id!==id).map(q=>({av:q,name:q.name,t:words[q.id]||''}))});
    const b=await new Promise(r=>c.toBlob(r,'image/png'));c.width=c.height=1;return new File([b],`affiche-${slug(p.name)}.png`,{type:'image/png'});
  }
  return {draw,file};
})();
