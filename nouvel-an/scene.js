// La course : décor défilant + avatars animés selon leur classement
class Scene {
  constructor(cv, tags) {
    this.cv=cv; this.g=cv.getContext('2d'); this.W=480; this.H=270; cv.width=480; cv.height=270; this.tags=tags;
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
    const by=Math.round(Math.sin(t/500)*2)+top-26;g.fillStyle='#ffd23f';g.fillRect(456,by,16,10);g.fillRect(459,by+10,10,3);g.fillRect(462,by+13,4,4);g.fillRect(458,by+17,12,3);g.fillRect(452,by+1,4,2);g.fillRect(452,by+1,2,6);g.fillRect(472,by+1,4,2);g.fillRect(474,by+1,2,6);g.fillStyle='#fff2a8';g.fillRect(458,by+1,2,7);
    const act=this.view.players.filter(p=>p.active).length,spread=new Set(this.view.players.map(p=>p.score)).size>1;
    this.view.players.forEach((p,i)=>{
      const r=this.R[p.id],yb=Math.round(top+(i+1)*lh)-2; if(!r)return;
      r.x+=(r.tx-r.x)*Math.min(1,dt*(r.boost>t?1.1:.8)); this.runner(g,p,r,yb,t,act,spread);
      const el=this.tagEl[p.id]; if(el){el.style.right=(100-(r.x*W-19)/W*100)+'%';el.style.top=((yb-lh/2+1)/H*100)+'%';}
    });
  }
  pickAct(rank,n){
    const L=rank===1?['wave','moon','nap']:rank<=3?['bino','dash','bino']:rank<n?['sweat','lace','trip']:['snail','map','rocket'];
    return L[Math.random()*L.length|0];
  }
  runner(g,p,r,yb,t,n,spread){
    let o={f:Math.floor(t/130+r.phase)%4,legs:'run',arms:'run',blink:(t/1000+r.phase)%4<.15},x=Math.round(r.x*this.W),y=yb,rot=0,flip=false; const c=(k,a,b,w=1,h=1)=>{g.fillStyle=k;g.fillRect(Math.round(a),Math.round(b),w,h);};
    const F=Math.floor(t/260)%4, first=spread&&p.rank===1&&!this.view.hidden; o.crown=first;
    if(!p.active){o={legs:'sit',arms:'down',face:'sleep'};this.zz(g,x,y,t);}
    else if(this.view.hidden){}
    else {
      if(r.act&&t>r.end){r.act=null;r.next=t+30000+Math.random()*30000;}
      if(!r.act&&spread&&t>r.next&&!(r.boost>t)){r.act=this.demo||this.pickAct(p.rank,n);r.start=t;r.end=t+({nap:8000,snail:9000,map:6000,trip:3000,rocket:6500}[r.act]||5000);}
      const e=(t-r.start)/1000;
      if(r.cheer>t){o={...o,arms:'up',face:'happy',legs:'stand'};y-=Math.abs(Math.sin(t/140))*5|0;}
      else if(r.grr>t){o.face='grr';c('#fff',x+11,y-34,5,8);c('#ff4d4d',x+13,y-33,1,4);c('#ff4d4d',x+13,y-28,1,1);}
      else if(r.act==='wave'){o.arms='wave';o.face='happy';o.f=o.f;}
      else if(r.act==='moon'){flip=true;x+=Math.sin(e*1.2)*8;c('#fff',x+14,y-28,1,5);c('#fff',x+12,y-24,2,2);}
      else if(r.act==='nap'){o={legs:'sit',arms:'down',face:'sleep',crown:first};this.zz(g,x,y,t);}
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
    if(r.spot>t){g.globalAlpha=.32;g.fillStyle='#fff7c2';g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(x+22,y+1);g.lineTo(x-22,y+1);g.fill();g.globalAlpha=1;if(p.active)o={legs:'stand',arms:'up',face:'happy'};}
    g.globalAlpha=.35;c('#0a0620',x-9,y-1,19,2);g.globalAlpha=1;
    const s=Sprites.get(p.av,o);g.save();g.translate(Math.round(x),Math.round(y)-(rot?Math.round(9*rot/1.57):0));if(rot)g.rotate(rot);if(flip)g.scale(-1,1);g.drawImage(s,-18,-38);g.restore();
  }
  lines(g,x,y,t){for(let k=0;k<5;k++){const q=(t/220+k*.21)%1;g.fillStyle='#ffffff';g.globalAlpha=1-q;g.fillRect(Math.round(x-14-q*22),y-5-k*5,9,1);}g.globalAlpha=1;}
  zz(g,x,y,t){for(let k=0;k<3;k++){const q=(t/2400+k/3)%1,a=Math.round(x+9+q*8),b=Math.round(y-24-q*14),s=k%2?3:4;g.globalAlpha=1-q;g.fillStyle='#fff';g.fillRect(a,b,s,1);g.fillRect(a,b+s-1,s,1);for(let i=1;i<s-1;i++)g.fillRect(a+s-1-i,b+i,1,1);}g.globalAlpha=1;}
  fw(g,dt){
    if(Math.random()<dt*2.6){const x=20+Math.random()*440,y=10+Math.random()*38,c=['#ff5d8f','#ffd23f','#5cc8ff','#3ee6a8','#fff','#c792ff'][Math.random()*6|0];for(let i=0;i<38;i++){const a=i/38*6.283,v=14+Math.random()*26;this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.5,c});}}
    this.parts=this.parts.filter(p=>(p.l-=dt)>0);this.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=14*dt;p.vx*=.98;g.globalAlpha=Math.min(1,p.l);g.fillStyle=p.c;g.fillRect(p.x|0,p.y|0,2,2);});g.globalAlpha=1;
  }
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
