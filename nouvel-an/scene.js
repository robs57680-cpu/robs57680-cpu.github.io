// La course : décor défilant + avatars animés selon leur classement
class Scene {
  constructor(cv, tags) {
    this.cv=cv; this.g=cv.getContext('2d'); this.W=480; this.H=270; cv.width=960; cv.height=540; this.g.scale(2,2); this.g.imageSmoothingEnabled=false; // avatars deux fois plus fins que le décor
    this.tags=tags;
    this.R={}; this.scroll=0; this.last=0; this.parts=[]; this.fire=false; this.view={players:[],hidden:false}; this.skies={};
    this.top=67; requestAnimationFrame(t=>this.loop(t));
  }
  theme(){ if(this.force) return this.force; const h=new Date().getHours(); return h<12?'after':h<20?'sunset':'night'; }
  // v = {players:[{id,av,score,active,rank}], hidden}
  set(v, animate){
    const old=this.view, now=performance.now(); this.view=v;
    const act=v.players.filter(p=>p.active), sc=act.map(p=>p.score), hi=Math.max(0,...v.players.map(p=>p.score)), lo=Math.min(hi,...sc);
    const lead=hi?.6+.25*(1-Math.exp(-hi/18)):.32, gap=Math.max(6,hi-lo);
    const lv=[...new Set(sc.concat(hi))].sort((a,b)=>b-a), wr=lv.length>1?.4*Math.min(1,(hi-lo)/5):0; // part du rang : garde un écart visible entre deux places
    v.players.forEach(p=>{
      const r=this.R[p.id]||(this.R[p.id]={x:.3,phase:Math.random()*9,next:now+4000+Math.random()*25000});
      r.tx=v.hidden?.5:Math.max(.23,lead-((1-wr)*(hi-p.score)/gap+wr*Math.max(0,lv.findIndex(x=>x<=p.score))/Math.max(1,lv.length-1))*(lead-.23));
      const o=old.players.find(q=>q.id===p.id);
      if(animate&&o&&!v.hidden&&!old.hidden&&p.active){
        const up=o.rank-p.rank;
        if(p.score>o.score){r.boost=now+4500;}
        if(up>=2) r.fire=now+180000;
        if(up<0&&old.players.some(q=>q.score>0)){r.grr=now+6000;}
        const eq=v.players.find(q=>q.id!==p.id&&q.active&&q.score===p.score&&p.score>0);
        if(eq&&p.score!==o.score){r.bump=now+7000;this.R[eq.id]&&(this.R[eq.id].bump=now+7000);}
      }
    });
    Object.keys(this.R).forEach(k=>{if(!v.players.find(p=>p.id===k))delete this.R[k];});
    this.buildTags();
  }
  buildTags(){
    this.tags.innerHTML=this.view.players.map(p=>`<div class="tag${p.active?'':' off'}" data-id="${p.id}" style="--c:${p.av.color}"><b>${this.view.hidden?'?':p.rank}</b><span>${esc(p.av.name)}</span><i>${this.view.hidden?'??':p.score}</i></div>`).join('');
    this.tagEl={}; this.tags.querySelectorAll('.tag').forEach(e=>this.tagEl[e.dataset.id]=e);
  }
  spot(id){ if(this.R[id]) this.R[id].spot=performance.now()+9000; }
  cheer(id){ if(this.R[id]) this.R[id].cheer=performance.now()+7000; }
  fireworks(on){ this.fire=on; }
  sky(th){
    if(this.skies[th]) return this.skies[th];
    const P={sunset:{s:['#3a2a78','#6b3a94','#a8478f','#e0607a','#ff8a62','#ffc06a'],f:'#6a3a80',n:'#40245f',w:'#ffcf6b',l:['#8a4a86','#7d4180'],k:'#ffd9a0'},
      night:{s:['#0d0b2b','#141040','#1d1757','#29206e','#3a2c86','#50399a'],f:'#2a2269',n:'#17123f',w:'#ffd966',l:['#35307a','#2e296c'],k:'#cfc8ff'},
      after:{s:['#09061c','#160a38','#2b0d55','#4b1073','#7a158a','#b81f95'],f:'#3c1170',n:'#1a0a3a',w:'#37f0e0',l:['#2a1458','#23104c'],k:'#37f0e0'}}[th];
    const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));return c;};
    let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    const bg=mk(480,270,g=>{
      P.s.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*13,480,14);if(i){for(let x=0;x<480;x+=2){g.fillRect(x,i*13-1,1,1);}}});
      if(th==='sunset'){g.fillStyle='#ffe39a';for(let y=-15;y<=15;y++){const w=Math.floor(Math.sqrt(225-y*y));if(y>2&&y%4===0)continue;g.fillRect(258-w,58+y,w*2,1);}}
      else{g.fillStyle='#fff';for(let i=0;i<90;i++)g.fillRect(rnd()*480|0,rnd()*55|0,1,1);g.fillStyle='#fdf3cf';for(let y=-9;y<=9;y++){const w=Math.floor(Math.sqrt(81-y*y));g.fillRect(262-w,24+y,w*2,1);}g.fillStyle=P.s[1];for(let y=-8;y<=8;y++){const w=Math.floor(Math.sqrt(64-y*y));g.fillRect(266-w,22+y,w*2,1);}}
    });
    const city=(c,hmin,hmax,win)=>mk(512,60,g=>{let x=0;while(x<512){const w=Math.min(512-x,12+(rnd()*20|0)),h=hmin+(rnd()*(hmax-hmin)|0);g.fillStyle=c;g.fillRect(x,60-h,w,h);if(rnd()>.6)g.fillRect(x+(w>>1),60-h-6,1,6);if(win){g.fillStyle=P.w;for(let yy=60-h+4;yy<56;yy+=5)for(let xx=x+3;xx<x+w-3;xx+=4)if(rnd()>.62)g.fillRect(xx,yy,2,2);}x+=w;}});
    return this.skies[th]={P,bg,far:city(P.f,14,38,false),near:city(P.n,8,28,true)};
  }
  loop(t){
    requestAnimationFrame(q=>this.loop(q));
    if(t-this.last<30) return; const dt=Math.min(.1,(t-this.last)/1000); this.last=t; this.scroll+=dt*34; this.draw(t,dt);
  }
  draw(t,dt){
    const g=this.g,{W,H,top}=this,S=this.sky(this.theme()),P=S.P;
    g.drawImage(S.bg,0,0);
    if(this.fire) this.fw(g,dt);
    const tile=(c,sp,y)=>{const o=-((this.scroll*sp)%512)|0;g.drawImage(c,o,y);g.drawImage(c,o+512,y);};
    tile(S.far,.08,top-60);tile(S.near,.22,top-60);
    const n=Math.max(1,this.view.players.length),lh=(H-top)/n;
    g.fillStyle=P.k;g.fillRect(0,top-1,W,1);
    for(let i=0;i<n;i++){g.fillStyle=P.l[i%2];const y=Math.round(top+i*lh);g.fillRect(0,y,W,Math.ceil(lh));
      g.fillStyle=P.k;g.globalAlpha=.35;for(let x=-((this.scroll*1)%32);x<W;x+=32)g.fillRect(x|0,y+Math.ceil(lh)-1,14,1);g.globalAlpha=1;}
    // arrivée + trophée
    for(let y=top;y<H;y+=4)for(let k=0;k<2;k++){g.fillStyle=((y/4|0)+k)%2?'#fff':'#1a1433';g.fillRect(460+k*4,y,4,4);}
    this.duoStep(t);
    const by=Math.round(Math.sin(t/500)*2)+top-26;g.fillStyle='#ffd23f';g.fillRect(456,by,16,10);g.fillRect(459,by+10,10,3);g.fillRect(462,by+13,4,4);g.fillRect(458,by+17,12,3);g.fillRect(452,by+1,4,2);g.fillRect(452,by+1,2,6);g.fillRect(472,by+1,4,2);g.fillRect(474,by+1,2,6);g.fillStyle='#fff2a8';g.fillRect(458,by+1,2,7);
    const act=this.view.players.filter(p=>p.active).length,spread=new Set(this.view.players.map(p=>p.score)).size>1;
    this.view.players.forEach((p,i)=>{
      const r=this.R[p.id],yb=Math.round(top+(i+1)*lh)-2; if(!r)return;
      r.x+=(r.tx-r.x)*Math.min(1,dt*(r.boost>t?1.1:.8)); r.yb=yb;this.runner(g,p,r,yb,t,act,spread);const pad=r.act==='auto'?12:r.act==='velo'?6:r.padd||0;r.pad=(r.pad||0)+(pad-(r.pad||0))*.15;
      if(i===this.view.players.length-1&&this.fx)this.fx(g,(k,a,b,w=1,h=1)=>{g.fillStyle=k;g.fillRect(Math.round(a),Math.round(b),w,h);});
      const el=this.tagEl[p.id]; if(el){el.style.right=(100-(r.x*W-19-r.pad)/W*100)+'%';el.style.top=((yb-lh/2+1)/H*100)+'%';}
    });
  }
  // ---- interactions à deux : a agit, b subit ----
  startDuo(type,a,b){const t=performance.now();this.duo={type,a,b,s:t};[a,b].forEach(id=>{const r=this.R[id];r.act=null;r.duo=true;r.grr=r.boost=r.bump=0;});}
  endDuo(t){const d=this.duo;this.duo=null;[d.a,d.b].forEach(id=>{const r=this.R[id];if(r){r.duo=false;r.ox=r.oy=r.padd=0;r.pose=null;r.next=t+12000+Math.random()*20000;}});this.nextDuo=t+18000+Math.random()*22000;}
  duoStep(t){
    const L=this.view.players.filter(p=>p.active).sort((x,y)=>y.score-x.score),d=this.duo;this.fx=null;
    if(!d){
      this.nextDuo=this.nextDuo||t+15000;const bad=this.view.hidden||L.length<2||L[0].score===L[L.length-1].score;
      if(bad||t<this.nextDuo||L.some(p=>this.R[p.id]?.boost>t))return;
      const y=['banane','cape','neige','lasso'].filter(k=>k!==this.lastDuo),k=y[Math.random()*y.length|0],n=L.length;this.lastDuo=k;
      let i=0,j=1;if(k==='banane'){i=Math.random()*(n-1)|0;j=i+1;}if(k==='cape'){i=1;j=0;}if(k==='neige'){i=1+Math.random()*(n-1)|0;j=Math.random()*i|0;}if(k==='lasso'){i=n-1;j=n>2?Math.random()*(n-1)|0:0;}
      return this.startDuo(k,L[i].id,L[j].id);
    }
    const A=this.R[d.a],B=this.R[d.b];if(!A||!B||this.view.hidden||!L.find(p=>p.id===d.a)||!L.find(p=>p.id===d.b))return this.endDuo(t);
    const e=(t-d.s)/1000,W=this.W,S=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q);},ax=A.x*W,bx=B.x*W,ay=A.yb||0,by=B.yb||0;
    const slip=(r)=>{if(!d.hit){d.hit=1;r.act='trip';r.start=t;r.end=t+3000;}};
    const arc=(q,x0,y0,x1,y1,h)=>[x0+(x1-x0)*q,y0+(y1-y0)*q-Math.sin(q*Math.PI)*h];
    A.ox=A.oy=B.ox=B.oy=0;A.pose=B.pose=null;
    if(d.type==='banane'){
      if(e<.7)A.pose={arms:'eat'};else if(e<1.1)A.pose={arms:'up',face:'happy'};else A.pose={face:'happy'};
      if(e>=2&&e<5)slip(B);
      this.fx=(g,c)=>{const peel=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(k%2){c('#160f2e',x-5,y-5,11,6);c('#ffd23f',x-4,y-2,9,2);c('#ffd23f',x-1,y-4,3,3);c('#fff2a8',x,y-4,1,3);c('#ffd23f',x-5,y,2,1);c('#ffd23f',x+4,y,2,1);}else{c('#160f2e',x-3,y-7,7,8);c('#ffd23f',x-2,y-6,2,6);c('#ffd23f',x+1,y-6,2,6);c('#fff2a8',x-1,y-3,3,3);}};
        if(e<.7){const X=ax+9,Y2=ay-34;[[6,0,4,4],[6,3,5,6],[4,7,6,5],[0,10,8,4]].forEach(q=>c('#160f2e',X+q[0]-1,Y2+q[1]-1,q[2]+1,q[3]+1));c('#7a4a1e',X+7,Y2,2,2);c('#ffd23f',X+7,Y2+2,3,6);c('#ffd23f',X+5,Y2+7,4,4);c('#ffd23f',X+1,Y2+10,6,3);c('#d9a01e',X+9,Y2+4,1,4);c('#7a4a1e',X,Y2+11,1,2);}
        else if(e<1.7){const q=(e-.7)/1,[x,y]=arc(q,ax,ay-30,bx+22,by,34);peel(x,y,Math.floor(e*9));}
        else if(e<2)peel(bx+22-(e-1.7)/.3*16,by,1);
        else if(e<3.2){const q=(e-2)/1.2,[x,y]=arc(q,bx+6,by,bx-28,by+1,30);peel(x,y,Math.floor(e*9));}
        if(e>2.1&&e<4.6)this.haha(c,ax+12,ay-37,t);};
      if(e>5.4)this.endDuo(t);
    }
    if(d.type==='cape'){
      const go=S(e/1.6),back=S((e-5)/1.6),k=go*(1-back),hold=e>1.6&&e<4.8,tug=hold?Math.abs(Math.sin(t/170))*7:0;
      A.ox=(bx-34-ax)*k-tug*.6;A.oy=(by-ay)*k;B.ox=-tug;B.padd=e<5.6?40:0;
      A.pose=hold?{arms:'bar',face:'happy'}:null;B.pose=hold?{face:'grr'}:null;
      if(e>=4.8)slip(A);
      this.fx=(g,c)=>{const x1=bx+B.ox-6,y1=by-20;if(e<4.8){const x0=hold?ax+A.ox+9:x1-9,n=Math.max(3,Math.round(x1-x0));for(let i=0;i<=n;i++){const w=Math.sin(i/3+t/90)*(hold?.6:1.6);c('#160f2e',x1-i,y1-2+w,1,hold?9:14);c(i%5<3?'#e02a45':'#b01a34',x1-i,y1-1+w,1,hold?7:12);}}
        else if(e<6.4){const q=(e-4.8)/1.6,x=x1-12-q*60,y=y1-Math.sin(q*3)*18+q*16;c('#160f2e',x-1,y-1,16,8);c('#e02a45',x,y,14,6);c('#b01a34',x+4,y+3,8,3);}
        if(hold)for(let i=0;i<3;i++)c('#d8d0ff',bx+6-((t/40+i*7)%18),by-1-i%2*2,2,2);};
      if(e>7.4)this.endDuo(t);
    }
    if(d.type==='neige'){
      if(e<.8)A.pose={arms:'up',face:'happy'};else if(e<1.2)A.pose={arms:'bar',face:'happy'};else if(e>1.9)A.pose={face:'happy',arms:'up'};
      const s=e>=1.9&&e<5;if(s){B.pose=e<3.6?{legs:'stand',arms:'down',face:'grr'}:{face:'grr'};B.ox=e<2.2?4:0;}
      this.fx=(g,c)=>{const ball=(x,y,r)=>{x=Math.round(x);y=Math.round(y);for(const [R,k] of [[r+1,'#160f2e'],[r,'#fff']])for(let q=-R;q<=R;q++){const w=Math.round(Math.sqrt(R*R+.8*R-q*q));c(k,x-w,y+q,2*w+1,1);}c('#bfe4ff',x-r+2,y+r-1,2*r-3,1);};
        if(e<.8)ball(ax,ay-39,2+Math.floor(e*3));else if(e<1.9){const [x,y]=arc((e-.8)/1.1,ax+6,ay-34,bx-6,by-26,40);for(let k=1;k<4;k++)c('#e6f5ff',x-(bx>ax?1:-1)*k*5,y+k%2*3,2,2);ball(x,y,4);}
        if(s){const f=Math.max(0,1-(e-1.9)/3.1),bX=bx+B.ox;c('#fff',bX-7,by-34,14,4);if(f>.35){c('#fff',bX+1,by-30,7,5);c('#d3ecff',bX-7,by-31,14,1);c('#fff',bX-4,by-19,8,3);}if(e<2.7)for(let k=0;k<10;k++){const a=k*.63,v=(e-1.9)*34;c('#fff',bX+Math.cos(a)*v,by-28+Math.sin(a)*v+(e-1.9)*18,2,2);}for(let k=0;k<3;k++){const q=(t/900+k/3)%1;c('#e6f5ff',bX-6+k*6,by-30+q*26,1,2);}}
        if(e>2.2&&e<4.6)this.haha(c,ax+12,ay-37,t);};
      if(e>5.6)this.endDuo(t);
    }
    if(d.type==='lasso'){
      const h=S((e-2.1)/.7)*(1-S((e-5)/1.1)),hold=e>2.1&&e<5,j=hold?Math.sin(t/60):0;B.ox=-16*h+j;B.padd=e<5.6&&e>1.9?20:0;A.ox=Math.max(0,Math.min(70,(bx-ax)*.35))*h;
      A.pose=e<2.1?{arms:'up',face:'happy'}:hold?{legs:'sit',arms:'bar',face:'happy'}:null;B.pose=hold?{face:'grr',f:Math.floor(t/55)%4}:null;
      this.fx=(g,c)=>{const rope=(x0,y0,x1,y1,w)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))|0;for(let k=0;k<=n;k++){const q=k/n;c('#160f2e',x0+(x1-x0)*q,y0+(y1-y0)*q+Math.sin(q*3.14)*w-1,2,3);}for(let k=0;k<=n;k++){const q=k/n;c(k%6<4?'#f0c878':'#b98638',x0+(x1-x0)*q,y0+(y1-y0)*q+Math.sin(q*3.14)*w,1,1);}},ring=(x,y,rx,ry)=>{for(let k=0;k<30;k++){const a=k*.2094;c('#160f2e',x+Math.cos(a)*rx-.5,y+Math.sin(a)*ry-.5,2,2);}for(let k=0;k<40;k++){const a=k*.157;c('#f0c878',x+Math.cos(a)*rx,y+Math.sin(a)*ry,1,1);}};
        const hx=ax+A.ox+10,hy=ay-15;
        if(e<1.2){const s=Math.sin(t/70)*3;ring(ax+4+s,ay-44,12,3);rope(ax+6,ay-34,ax+4+s,ay-42,0);}
        else if(e<2.1){const q=(e-1.2)/.9,[x,y]=arc(q,ax+4,ay-44,bx,by-34,24);ring(x,y,11,3);rope(ax+7,ay-32,x-8,y,6);}
        else if(e<5){ring(bx+B.ox,by-15,8,2);rope(hx,hy,bx+B.ox-7,by-15,hold?1:6);for(let k=0;k<4;k++)c('#d8d0ff',ax+A.ox+6-((t/30+k*8)%26),ay-1-k%2*2,2,2);}
        else if(e<5.8){const q=(e-5)/.8;rope(hx,hy,hx+(bx-hx)*(1-q)*.6,hy+10*q,8);}};
      if(e>6.6)this.endDuo(t);
    }
  }
  haha(c,x,y,t){const b=Math.floor(t/180)%2;y-=b;c('#160f2e',x-1,y-1,25,11);c('#fff',x,y,23,9);c('#fff',x+1,y+9,3,2);const H=(a)=>{c('#160f2e',a,y+2,1,5);c('#160f2e',a+2,y+2,1,5);c('#160f2e',a+1,y+4,1,1);},A=(a)=>{c('#160f2e',a,y+3,1,4);c('#160f2e',a+2,y+3,1,4);c('#160f2e',a+1,y+2,1,1);c('#160f2e',a+1,y+5,1,1);};H(x+2);A(x+6);H(x+12);A(x+16);c('#160f2e',x+20,y+2,1,3);c('#160f2e',x+20,y+6,1,1);}
  wheel(c,x,y,r,t){for(let k=0;k<44;k++){const a=k*.1428;c('#160f2e',x+Math.cos(a)*r-.5,y+Math.sin(a)*r-.5,2,2);}for(let k=0;k<32;k++){const a=k*.1963;c('#d9dcef',x+Math.cos(a)*(r-1),y+Math.sin(a)*(r-1),1,1);}for(let k=-r+2;k<r-1;k++){const a=t/90;c('#8f96bd',x+Math.cos(a)*k,y+Math.sin(a)*k,1,1);}}
  pickAct(rank,n){
    const L=rank===1?['velo','auto','velo','auto','wave','moon','nap']:rank<=3?['bino','dash','skate']:rank<n?['sweat','lace','trip','trot']:['snail','map','rocket'];
    return L[Math.random()*L.length|0];
  }
  runner(g,p,r,yb,t,n,spread){
    let o={f:Math.floor(t/130+r.phase)%4,legs:'run',arms:'run',blink:(t/1000+r.phase)%4<.15},x=Math.round(r.x*this.W+(r.ox||0)),y=yb+(r.oy||0),rot=0,flip=false,front=null; const c=(k,a,b,w=1,h=1)=>{g.fillStyle=k;g.fillRect(Math.round(a),Math.round(b),w,h);};
    const F=Math.floor(t/260)%4, first=spread&&p.rank===1&&!this.view.hidden; o.crown=first;
    if(!p.active){o={legs:'sit',arms:'down',face:'sleep'};this.zz(g,x,y,t);}
    else if(this.view.hidden){}
    else {
      if(r.act&&t>r.end){r.act=null;r.next=t+30000+Math.random()*30000;}
      if(!r.act&&!r.duo&&spread&&t>r.next&&!(r.boost>t)){r.act=this.demo||this.pickAct(p.rank,n);r.start=t;r.end=t+({velo:14000,auto:14000,skate:9000,trot:9000,nap:8000,snail:9000,map:6000,trip:3000,rocket:6500}[r.act]||5000);}
      const e=(t-r.start)/1000;
      if(r.cheer>t){o={...o,arms:'up',face:'happy',legs:'stand'};y-=Math.abs(Math.sin(t/140))*5|0;}
      else if(r.grr>t){o.face='grr';c('#fff',x+11,y-34,5,8);c('#ff4d4d',x+13,y-33,1,4);c('#ff4d4d',x+13,y-28,1,1);}
      else if(r.act==='wave'){o.arms='wave';o.face='happy';o.f=o.f;}
      else if(r.act==='moon'){flip=true;x+=Math.sin(e*1.2)*8;c('#fff',x+14,y-28,1,5);c('#fff',x+12,y-24,2,2);}
      else if(r.act==='nap'){o={legs:'sit',arms:'down',face:'sleep',crown:first};this.zz(g,x,y,t);}
      else if(r.act==='velo'){o={f:Math.floor(t/110)%4,legs:'run',arms:'bar',face:'happy'};const w=y-6,q=(a,b,d,e2)=>{const n=Math.max(Math.abs(d-a),Math.abs(e2-b));for(let k=0;k<=n;k++)c('#160f2e',a+(d-a)*k/n-.5,b+(e2-b)*k/n-.5,3,3);for(let k=0;k<=n;k++)c('#ff5d6c',a+(d-a)*k/n,b+(e2-b)*k/n,2,2);};this.wheel(c,x-11,w,6,t);this.wheel(c,x+13,w,6,t);q(x-11,w,x-3,w-9);q(x-3,w-9,x+9,w-10);q(x+9,w-10,x+13,w);q(x-3,w-9,x+2,w);q(x+2,w,x+9,w-10);c('#160f2e',x-6,w-12,7,3);c('#160f2e',x+8,w-15,2,6);c('#160f2e',x+8,w-16,6,2);y-=8+(F%2);this.lines(g,x-6,y,t);}
      else if(r.act==='auto'){o={legs:'sit',arms:'bar',face:'happy'};const k=p.av.color,dk=Sprites.shade(k,.7),lt=Sprites.shade(k,1.3),b=Math.floor(t/120)%2,Y=y-b,G=y;for(let i=0;i<4;i++){const q=(t/600+i/4)%1;g.globalAlpha=1-q;c('#c9c4e6',x-26-q*18,y-8-q*9,3+q*4|0,3+q*4|0);g.globalAlpha=1;}
        front=()=>{c('#160f2e',x-24,Y-17,50,14);c('#160f2e',x+8,Y-26,3,10);c('#aee9ff',x+9,Y-25,2,8);c(k,x-23,Y-16,48,12);c(lt,x-23,Y-16,48,2);c(dk,x-23,Y-7,48,3);c('#160f2e',x-9,Y-17,17,2);c('#fff',x-3,Y-13,7,7);c('#160f2e',x,Y-12,2,5);c('#160f2e',x-1,Y-11,1,1);c('#fff2a8',x+22,Y-14,3,4);c('#ff3b52',x-23,Y-14,2,3);[-13,15].forEach(q=>{c('#160f2e',x+q-5,G-8,11,7);c('#160f2e',x+q-4,G-9,9,9);c('#d9dcef',x+q-2,G-7,5,5);c('#160f2e',x+q+(Math.floor(t/80)%2?-1:1),G-5,1,1);});};y-=9+b;}
      else if(r.act==='skate'){const j=Math.max(0,Math.sin(e*1.7))**6*13;o={legs:'stand',arms:j>2?'up':'down',face:'happy'};y-=j;c('#160f2e',x-14,y-6,29,4);c('#3ee6a8',x-13,y-5,27,2);c('#160f2e',x-10,y-3,4,3);c('#160f2e',x+7,y-3,4,3);c('#fff',x-9,y-2,2,1);c('#fff',x+8,y-2,2,1);y-=5;this.lines(g,x,y,t);}
      else if(r.act==='trot'){o={legs:'stand',arms:'bar',face:'happy'};c('#160f2e',x-12,y-6,28,4);c('#ffd23f',x-11,y-5,26,2);c('#160f2e',x+12,y-26,3,22);c('#5cc8ff',x+13,y-25,1,20);c('#160f2e',x+8,y-27,9,3);[-10,14].forEach(q=>{c('#160f2e',x+q-2,y-4,5,4);c('#d9dcef',x+q,y-3,1,2);});y-=5+(F%2?1:0);}
      else if(r.act==='bino'){o.arms='eyes';}
      else if(r.act==='dash'){o.f=Math.floor(t/60)%4;o.face='grr';x+=Math.sin(Math.min(1,e/5)*Math.PI)*9;this.lines(g,x,y,t);}
      else if(r.act==='sweat'){for(let k=0;k<3;k++){const q=(t/500+k/3)%1;c('#8fe4ff',x-6-q*8,y-26+k*5-Math.sin(q*3)*4,2,2);}o.face='happy';}
      else if(r.act==='lace'){o={legs:'sit',arms:'down',blink:false};}
      else if(r.act==='trip'){if(e<1.4){rot=Math.min(1,e/.25)*Math.PI/2;o.f=1;o.face='sleep';if(e<.6)for(let k=0;k<4;k++)c('#d8d0ff',x+8+k*4,y-2-(k%2)*3,2,2);}else{o={legs:'stand',arms:'down',face:'grr'};for(let k=0;k<3;k++){const a=t/200+k*2.1;c('#ffd23f',x+Math.cos(a)*10,y-34+Math.sin(a)*3,2,2);}}}
      else if(r.act==='snail'){o={legs:'sit',arms:'wave',f:F,face:'happy'};const s=F%2;c('#160f2e',x-15,y-5,36+s,6);c('#160f2e',x-13,y-13,20,10);c('#160f2e',x+14+s,y-13,7,12);c('#e8a56b',x-14,y-4,34+s,4);c('#c2703d',x-12,y-12,18,8);c('#8d4a26',x-9,y-10,12,5);c('#e39a5c',x-6,y-9,6,3);c('#8d4a26',x-4,y-8,2,1);c('#e8a56b',x+15+s,y-12,5,9);c('#e8a56b',x+15+s,y-16,1,4);c('#e8a56b',x+19+s,y-16,1,4);c('#fff',x+14+s,y-18,2,2);c('#fff',x+19+s,y-18,2,2);c('#160f2e',x+18+s,y-9,1,1);y-=11;}
      else if(r.act==='map'){o.arms='map';o.legs='stand';c('#fff',x+16,y-36,1,1);c('#ffd23f',x+13,y-38,4,1);c('#ffd23f',x+16,y-37,1,3);c('#ffd23f',x+14,y-34,2,1);c('#ffd23f',x+14,y-31,2,2);}
      else if(r.act==='rocket'){const l=e>2.5;const k=l?Math.sin(Math.min(1,(e-2.5)/4)*Math.PI)*26:0;x+=k;if(!l)o.legs='stand';else o.f=0;const rx=x-15,ry=y-18;c('#160f2e',rx-3,ry-1,13,8);c('#f4f4f4',rx-2,ry,9,6);c('#ff4d4d',rx+7,ry+1,2,4);c('#3d8bff',rx+1,ry+2,2,2);if(l){for(let q=0;q<6;q++)c(q%2?'#ffb020':'#ff5d3a',rx-5-q*2-Math.random()*3,ry+1+Math.random()*4,3,2);}else if(F%2)c('#ffb020',rx-4,ry+3,1,1);}
      if(r.boost>t){o.f=Math.floor(t/60)%4;this.lines(g,x,y,t);}
      if(r.bump>t){const s=Math.sin(t/110)>0?1:0;x+=s*2;if(s)c('#fff',x+13,y-14,3,1),c('#fff',x+14,y-15,1,3);}
      if(r.fire>t){for(let k=0;k<9;k++){const q=(t/400+k*.37)%1;c(q<.4?'#ffe36b':q<.7?'#ff9a2e':'#ff4d2e',x-14-q*7+Math.sin(k*9+t/90)*2,y-4-(k*3)%24-q*4,3,3);}}
    }
    if(r.pose&&p.active&&!r.act)o={...o,...r.pose,arms:r.pose.arms==='eat'?'wave':r.pose.arms||o.arms};
    if(first)o.crown=true;
    if(r.spot>t){g.globalAlpha=.32;g.fillStyle='#fff7c2';g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(x+22,y+1);g.lineTo(x-22,y+1);g.fill();g.globalAlpha=1;if(p.active)o={legs:'stand',arms:'up',face:'happy'};}
    g.globalAlpha=.35;c('#0a0620',x-9,y-1,19,2);g.globalAlpha=1;
    const s=Sprites.get(p.av,o);g.save();g.translate(Math.round(x),Math.round(y)-(rot?Math.round(9*rot/1.57):0));if(rot)g.rotate(rot);if(flip)g.scale(-1,1);g.drawImage(s,-18,-38,36,40);g.restore();if(front)front();
  }
  lines(g,x,y,t){for(let k=0;k<5;k++){const q=(t/220+k*.21)%1;g.fillStyle='#ffffff';g.globalAlpha=1-q;g.fillRect(Math.round(x-14-q*22),y-5-k*5,9,1);}g.globalAlpha=1;}
  zz(g,x,y,t){for(let k=0;k<3;k++){const q=(t/2400+k/3)%1,a=Math.round(x+9+q*8),b=Math.round(y-24-q*14),s=k%2?3:4;g.globalAlpha=1-q;g.fillStyle='#fff';g.fillRect(a,b,s,1);g.fillRect(a,b+s-1,s,1);for(let i=1;i<s-1;i++)g.fillRect(a+s-1-i,b+i,1,1);}g.globalAlpha=1;}
  fw(g,dt){
    if(Math.random()<dt*2.6){const x=20+Math.random()*440,y=10+Math.random()*38,c=['#ff5d8f','#ffd23f','#5cc8ff','#3ee6a8','#fff','#c792ff'][Math.random()*6|0];for(let i=0;i<38;i++){const a=i/38*6.283,v=14+Math.random()*26;this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.5,c});}}
    this.parts=this.parts.filter(p=>(p.l-=dt)>0);this.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=14*dt;p.vx*=.98;g.globalAlpha=Math.min(1,p.l);g.fillStyle=p.c;g.fillRect(p.x|0,p.y|0,2,2);});g.globalAlpha=1;
  }
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
