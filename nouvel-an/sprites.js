// Personnages pixel dessinés par le code (grille 36 x 40, pieds à y = 37)
const Sprites = (() => {
  const W = 36, H = 40, OUT = '#160f2e';
  const SKINS = ['#ffdcc0','#f2bd94','#d99a6c','#a86b43','#6e4429'];
  const HAIRS = ['#2a1d1a','#6b4226','#b8743a','#f0c85a','#c9482b','#b9bcc9','#ff6fb5','#4fc3ff'];
  const STYLES = ['court','long','chignon','boucles','queue','pics','chauve'];
  const HATS = ['aucun','bonnet','casquette','fete','noeud','bandana'];
  const COLORS = ['#ff4d4d','#3d8bff','#35d07f','#ffb020','#b06bff','#ff7ac6','#25d0d8','#f4f4f4'];
  const shade = (c, k) => '#' + [1,3,5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
  const cache = new Map();

  function make(av, o) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', {willReadFrequently:true});
    const p = (c,x,y,w=1,h=1) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    const kid = av.kid, f = o.f || 0, legs = o.legs || 'run', arms = o.arms || 'run', face = o.face || 'ok';
    const skin = SKINS[av.skin||0], sk2 = shade(skin,.82), hair = HAIRS[av.hair||0], hr2 = shade(hair,.72), top = av.color, tp2 = shade(top,.72);
    const pants = '#34406b', pn2 = '#252e52', shoe = '#ffffff';
    const legH = kid ? 5 : 8, bodyH = kid ? 7 : 9;
    let ground = 37, bob = legs==='run' ? (f%2 ? -1 : 0) : 0;
    let hip = ground - legH + bob; if (legs==='sit') hip = ground - 3;
    const by = hip - bodyH, hy = by - 11;            // haut du corps, haut de la tête
    // cape
    if (av.cape) { const s = legs==='run' ? [0,1,2,1][f] : 0; p('#d6263f',11-s,by+1,4,bodyH); p('#a3182e',8-s,by+4,4,bodyH-1); }
    // bras arrière
    const arm = (x,y,w,h,c=tp2) => p(c,x,y,w,h);
    if (arms==='run') { const s=[2,0,-2,0][f]; arm(15+s,by+2,3,4); p(sk2,15+s+(s>0?1:0),by+6,3,2); }
    if (arms==='up') { arm(11,by-3,3,6); p(sk2,11,by-6,3,3); }
    if (arms==='joie') { p(tp2,9,by+1,5,3); p(tp2,5,by-4,4,8); p(sk2,5,by-8,4,4); }
    // jambes
    const foot = (x,y) => { p(shoe,x,y,5,2); };
    if (legs==='run') {
      const a=[[3,0],[1,0],[-3,-2],[0,-3]], b=[[-3,-2],[0,-3],[3,0],[1,0]];
      const leg=(q,c)=>{ const [dx,dy]=q; const h=ground-2-hip+dy; p(c,16+Math.round(dx/2),hip,4,Math.max(2,Math.ceil(h/2))); p(c,16+dx,hip+Math.floor(h/2),4,Math.max(1,Math.ceil(h/2))); foot(16+dx,ground-2+dy); };
      leg(b[f],pn2); leg(a[f],pants);
    } else if (legs==='stand') { p(pn2,14,hip,4,legH-2); p(pants,19,hip,4,legH-2); foot(14,ground-2); foot(19,ground-2); }
    else { p(pants,15,hip,11,3); foot(25,ground-3); }
    // corps
    p(top,13,by,10,bodyH); p(tp2,13,by,2,bodyH); p(shade(top,1.25),15,by+3,8,1);
    // tête
    p(skin,11,hy,14,11); p(sk2,11,hy,2,11); p(skin,12,hy-1,12,1); p(sk2,13,hy+11,8,1);
    p(sk2,13,hy+6,2,2);                                // oreille
    const eye = '#1b1433';
    if (face==='sleep') { p(eye,18,hy+6,2,1); p(eye,22,hy+6,2,1); }
    else if (face==='cry') { p(eye,18,hy+5,2,1); p(eye,22,hy+5,2,1); p('#5cc8ff',18,hy+6,2,5); p('#5cc8ff',22,hy+6,2,5); p('#7b1e2e',20,hy+9,2,2); }
    else if (face==='silly') { p('#fff',17,hy+3,3,4); p('#fff',22,hy+3,3,4); p(eye,19,hy+4,1,2); p(eye,22,hy+4,1,2); p('#7b1e2e',18,hy+8,6,2); p('#ff7a8a',21,hy+9,2,3); }
    else if (face==='grr') { p(eye,18,hy+5,2,2); p(eye,22,hy+5,2,2); p(eye,17,hy+3,3,1); p(eye,22,hy+3,3,1); p(eye,19,hy+9,4,1); }
    else { const bl = o.blink; p(eye,18,hy+(bl?6:4),2,bl?1:3); p(eye,22,hy+(bl?6:4),2,bl?1:3); if(!bl){p('#fff',18,hy+4);p('#fff',22,hy+4);} }
    if (face==='happy') { p('#7b1e2e',19,hy+8,4,2); } else if (face==='ok') p('#b0524a',20,hy+9,3,1);
    p('#ff9a8f',16,hy+8,2,1);
    // barbe
    if (av.beard) { p(hair,13,hy+7,3,4); p(hair,14,hy+10,11,2); p(hair,17,hy+7,8,1); p('#7b1e2e',20,hy+9,3,1); }
    // cheveux
    const st = STYLES[av.style||0];
    if (st!=='chauve') { p(hair,11,hy-3,13,4); p(hair,10,hy-1,3,6); p(hair,20,hy,5,2); p(hr2,10,hy+2,2,3); p(shade(hair,1.3),15,hy-2,5,1); }
    if (st==='long') { p(hair,9,hy,4,15); p(hr2,9,hy+5,2,11); }
    if (st==='chignon') { p(hair,8,hy-6,7,5); p(hr2,8,hy-3,7,1); }
    if (st==='boucles') { [[9,-3],[12,-5],[16,-6],[20,-5],[23,-2],[8,1],[8,5]].forEach(([x,y])=>p(hair,x,hy+y,4,4)); [[10,-1],[14,-4],[19,-4],[9,4]].forEach(([x,y])=>p(hr2,x,hy+y,1,1)); }
    if (st==='queue') { const s=legs==='run'?[0,1,0,-1][f]:0; p(hair,6,hy+s,5,3); p(hair,4,hy+2+s,4,8); p(hr2,4,hy+7+s,3,3); p(top,9,hy+s,1,3); }
    if (st==='pics') { [[11,-6],[15,-7],[19,-6],[22,-4]].forEach(([x,y])=>{p(hair,x,hy+y,2,5);p(hair,x+1,hy+y+2,2,3);}); }
    // lunettes
    if (av.glasses) { const c='#221b45'; [17,22].forEach(x=>{p(c,x,hy+3,4,1);p(c,x,hy+7,4,1);p(c,x,hy+3,1,5);p(c,x+3,hy+3,1,5);}); p(c,12,hy+4,5,1); }
    // chapeaux
    const hat = o.crown ? 'couronne' : HATS[av.hat||0];
    if (hat==='bonnet') { p(top,10,hy-5,15,6); p(tp2,10,hy-1,15,2); p('#fff',15,hy-8,5,3); }
    if (hat==='casquette') { p(top,10,hy-4,14,5); p(tp2,20,hy,9,2); }
    if (hat==='fete') { for(let i=0;i<8;i++) p(i%3===1?'#ffd23f':'#ff5d8f',17-Math.floor(i/1.6),hy-10+i,1+2*Math.floor(i/1.6),1); p('#fff',16,hy-12,3,2); }
    if (hat==='noeud') { p('#ff4f9a',10,hy-6,4,4); p('#ff4f9a',16,hy-6,4,4); p('#c92a70',14,hy-5,2,2); }
    if (hat==='bandana') { p(top,10,hy-1,15,3); p(tp2,6,hy,4,2); p(tp2,5,hy+2,3,2); }
    if (hat==='couronne') { const y=hy-7; p('#ffd23f',12,y+3,12,3); [12,17,22].forEach(x=>p('#ffd23f',x,y,2,4)); p('#ff4d6d',14,y+4,1,1); p('#3d8bff',18,y+4,1,1); p('#35d07f',21,y+4,1,1); p('#d99a10',12,y+6,12,1); }
    // bras avant
    if (arms==='run') { const s=[-3,0,3,0][f]; p(top,17+Math.round(s/2),by+2,3,3); p(top,17+s,by+4,3,2); p(skin,18+s,by+6,3,2); }
    if (arms==='cup') { p(top,18,by+2,5,3); p(skin,23,by+2,3,3); const y=by-10; p('#ffd23f',24,y,8,6); p('#ffd23f',25,y+6,6,2); p('#ffd23f',27,y+8,2,3); p('#d99a10',25,y+11,6,2); p('#ffd23f',22,y+1,2,1); p('#ffd23f',22,y+1,1,3); p('#ffd23f',32,y+1,2,1); p('#ffd23f',33,y+1,1,3); p('#fff2a8',25,y+1,1,4); }
    if (arms==='bar') { p(top,18,by+2,5,3); p(skin,23,by+2,3,3); }
    if (arms==='down') { p(top,17,by+2,3,5); p(skin,17,by+7,3,2); }
    if (arms==='up') { p(top,22,by-3,3,6); p(skin,22,by-6,3,3); }
    if (arms==='joie') { p(top,22,by+1,6,3); p(top,27,by-4,4,8); p(skin,27,by-8,4,4); }
    if (arms==='coucou') { p(top,22,by+1,6,3); p(top,27,by-4,4,8); p(skin,27,by-8,4,4); p(tp2,12,by+2,3,5); }
    if (arms==='wave') { p(top,23,by-1,3,4); p(skin,24+(f%2)*2,by-5,3,4); p(tp2,12,by+2,3,5); }
    if (arms==='eyes') { p(top,19,by+1,4,3); p(skin,21,hy+7,3,3); p('#222a55',18,hy+3,9,4); p('#8fe4ff',26,hy+4,2,2); }
    if (arms==='map') { p(top,19,by+2,4,3); p('#f7ecc9',22,by-2,9,8); p('#d2483f',24,by,2,1); p('#3f8f5a',26,by+2,3,1); p('#d2483f',28,by+4,1,1); }
    // contour
    const im=g.getImageData(0,0,W,H), d=im.data, src=new Uint8Array(W*H);
    for(let i=0;i<W*H;i++) src[i]=d[i*4+3]>0?1:0;
    const oc=[1,3,5].map(i=>parseInt(OUT.slice(i,i+2),16));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x; if(src[i])continue; if((x&&src[i-1])||(x<W-1&&src[i+1])||(y&&src[i-W])||(y<H-1&&src[i+W])){d[i*4]=oc[0];d[i*4+1]=oc[1];d[i*4+2]=oc[2];d[i*4+3]=255;}}
    g.putImageData(im,0,0);
    return cv;
  }
  function get(av, o={}) {
    const k = [av.kid?1:0,av.skin,av.hair,av.style,av.hat,av.glasses?1:0,av.beard?1:0,av.cape?1:0,av.color,o.f||0,o.legs,o.arms,o.face,o.crown?1:0,o.blink?1:0].join();
    let c = cache.get(k); if (!c) { if (cache.size>900) cache.clear(); cache.set(k, c = make(av,o)); } return c;
  }
  // portrait dans un <canvas data-av>
  function paint(cv, av, o={legs:'stand',arms:'down'}) { cv.width=W; cv.height=H; cv.getContext('2d').drawImage(get(av,o),0,0); }
  const defaults = () => [
    {name:'Joueur 1',color:COLORS[0],skin:0,hair:0,style:0,hat:0,beard:1},
    {name:'Joueur 2',color:COLORS[1],skin:1,hair:1,style:1,hat:0},
    {name:'Joueur 3',color:COLORS[2],skin:0,hair:3,style:5,hat:0,glasses:1},
    {name:'Joueur 4',color:COLORS[3],skin:2,hair:4,style:3,hat:0},
    {name:'Joueur 5',color:COLORS[4],skin:0,hair:5,style:0,hat:2},
    {name:'Joueur 6',color:COLORS[5],skin:0,hair:2,style:4,hat:4,kid:1,cape:1},
  ].map((p,i)=>({id:'p'+(i+1),active:true,...p}));
  return {W,H,SKINS,HAIRS,STYLES,HATS,COLORS,get,paint,shade,defaults};
})();
