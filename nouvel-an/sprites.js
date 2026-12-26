// Personnages pixel dessinés par le code. Repère de 36 x 40, pieds à y = 37, dessiné au demi-pixel (72 x 80 réels).
const Sprites = (() => {
  const Z = 2, W = 36*Z, H = 40*Z, OUT = '#160f2e', INK = '#1b1433';
  const SKINS = ['#ffdcc0','#f2bd94','#d99a6c','#a86b43','#6e4429','#ffe9d9','#f7cda8','#e6ab7c','#c4825a','#8a5637','#4f2f1d'];
  const HAIRS = ['#2a1d1a','#6b4226','#b8743a','#f0c85a','#c9482b','#b9bcc9','#ff6fb5','#4fc3ff','#46291b','#8c5a34','#d9a45b','#f6e3a6','#8b2f1f','#6f7180','#ececf2','#7d4cc9','#2f9e6b'];
  const EYES = ['#2b1a14','#6b3f1f','#a8712c','#4f8a4a','#7fa65a','#3f86d9','#8fb6cf','#77808f'];
  const PANTS = ['#34406b','#1f2433','#5a78a8','#6b5a45','#d8c7a3','#7a2f3f','#3f5f45','#e9e9f0'];
  const SHOES = ['#ffffff','#22222e','#d6263f','#7a4a2b','#ffd23f','#3d8bff'];
  const COLORS = ['#ff4d4d','#3d8bff','#35d07f','#ffb020','#b06bff','#ff7ac6','#25d0d8','#f4f4f4'];
  const STYLES = ['court','long','chignon','boucles','queue','pics','chauve','rase','raie','degrade','banane','carre','carrefrange','longfrange','ondule','afro','dreads','tresses','couettes','queuehaute','crete','degarni','milong','decoiffe'];
  const HATS = ['aucun','bonnet','casquette','fete','noeud','bandana','noel','chapeau','beret','envers','audio','bandeau','fleur','chat'];
  const NAMES = {
    style:['Courts','Longs','Chignon','Bouclés','Queue de cheval','En pics','Chauve','Rasés','Raie de côté','Dégradé','Banane','Carré','Carré à frange','Longs à frange','Longs ondulés','Afro','Dreadlocks','Tresses','Couettes','Queue haute','Crête','Dégarni','Mi-longs','Décoiffés'],
    hat:['Aucun','Bonnet','Casquette','Fête','Nœud','Bandana','Père Noël','Chapeau','Béret','Casquette à l’envers','Casque audio','Bandeau','Fleur','Oreilles de chat'],
    beard:['Aucune','Pleine','Trois jours','Longue','Bouc','Moustache','Moustache et bouc'],
    glasses:['Aucune','Épaisses','Fines','Rondes','De soleil','Œil de chat'],
    shape:['Ovale','Rond','Carré','Fin'], eye:['Normaux','Grands','Doux','En amande'], brow:['Fins','Épais','Discrets'], nose:['Petit','Moyen','Grand'], lips:['Naturelles','Rosées','Rouges'],
    size:['Moyenne','Petite','Grande'], build:['Moyenne','Fine','Large'],
    cloth:['Uni','Rayé','Chemise','Capuche','Veste','Costume','Robe','Maillot','Salopette','Paillettes'],
  };
  const HEX = /^#[0-9a-f]{6}$/i, pick = (v, list) => HEX.test(v) ? v : list[v] || list[0];
  const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16)), hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2,'0')).join('');
  const shade = (c, k) => hex(rgb(c).map(v => v*k)), mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v,i) => v+(y[i]-v)*t)); };
  const light = c => { const [r,g,b] = rgb(c); return r*.3+g*.59+b*.11; };
  // place à garder au-dessus de la tête selon la coiffure ou le chapeau
  const TALL = {pics:7,chignon:6,boucles:6,afro:8,crete:8,banane:6,decoiffe:6,queuehaute:6,degrade:4,raie:4}, HTALL = {bonnet:8,casquette:4,fete:10,noeud:6,noel:9,chapeau:7,beret:6,envers:5,audio:5,fleur:4,chat:7,couronne:7};
  const cache = new Map();

  function make(av, o) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', {willReadFrequently:true}); g.scale(Z,Z);
    const p = (c,x,y,w=1,h=1) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    const kid = av.kid, f = o.f || 0, legs = o.legs || 'run', arms = o.arms || 'run', face = o.face || 'ok';
    const skin = pick(av.skin,SKINS), sk2 = shade(skin,.82), hair = pick(av.hair,HAIRS), hr2 = shade(hair,.72), hr3 = light(hair)<50 ? mix(hair,'#ffffff',.16) : shade(hair,1.22);
    const top = HEX.test(av.topc) ? av.topc : pick(av.color,COLORS), tp2 = shade(top,.72), tp3 = mix(top,'#ffffff',.25), alt = pick(av.top2||'#ffffff',['#ffffff']), cl = av.cloth||0;
    const pants = pick(av.pants||0,PANTS), pn2 = shade(pants,.72), shoe = pick(av.shoe||0,SHOES);
    const st = STYLES[av.style||0] || 'court', hat = o.crown ? 'couronne' : HATS[av.hat||0] || 'aucun', capped = ['bonnet','casquette','noel','chapeau','beret','envers'].includes(hat);
    const need = Math.max(3, capped ? 0 : TALL[st]||3, HTALL[hat]||0);
    const bodyH = kid ? 7 : av.size===2 ? 10 : 9;
    let legH = kid ? 5 : [8,6,9][av.size||0]; legH = Math.max(5, Math.min(legH, Math.floor(37-bodyH-11-need-1)));
    const ground = 37, bob = legs==='run' ? (f%2 ? -1 : 0) : 0;
    let hip = ground - legH + bob; if (legs==='sit') hip = ground - 3;
    const by = hip - bodyH, hy = by - 11;            // haut du corps, haut de la tête
    const [bx,bw] = [[13,10],[14,8],[11.5,12.5]][av.build||0], sw = legs==='run' ? [0,1,0,-1][f] : 0;
    cv.hy = hy;
    if (av.cape) { const s = legs==='run' ? [0,1,2,1][f] : 0; p('#d6263f',11-s,by+1,4,bodyH); p('#a3182e',8-s,by+4,4,bodyH-1); }

    /* ---- cheveux derrière la tête ---- */
    const back = {
      long(){ p(hair,9,hy,4.5,15); p(hr2,9,hy+5,2,11); p(hr2,11.5,hy+9,.5,6); },
      ondule(){ [[8.5,1],[8,4],[8.5,7],[8,10],[8.5,13]].forEach(([x,y],i)=>{ p(hair,x,hy+y,5,3.5); p(hr2,x,hy+y+2,1.5,1.5); if(i%2) p(hr3,x+2.5,hy+y+.5,1,.5); }); },
      milong(){ p(hair,9.5,hy,4,9.5); p(hr2,9.5,hy+4,1.5,6); p(hair,8.5,hy+7.5,2,2); },
      carre(){ p(hair,9,hy,5,11); p(hr2,9,hy+5,2,6.5); p(hair,10,hy+11,4,.5); },
      afro(){ for(let y=-8;y<9;y+=.5){ const w=Math.sqrt(Math.max(0,81-(y+.25)**2))*1.06; const x0=Math.round((17-w)*2)/2; p(hair,x0,hy+y,Math.round(w*4)/2,.5); } for(let i=0;i<26;i++){ const a=i*2.4, r=5.5+(i%4); const x=Math.round((17+Math.cos(a)*r)*2)/2, y=Math.round((hy-.5+Math.sin(a)*r*.9)*2)/2; p(i%3?hr2:hr3,x,y,1,.5); } },
      dreads(){ [8.5,10,11.5].forEach((x,i)=>{ for(let k=0;k<7-i;k++) p(k%2?hr2:hair,x,hy+1+k*2+i*.5,1.5,2); }); },
      tresses(){ for(let k=0;k<6;k++){ p(hair,8.5+(k%2)*.5,hy+5+k*2,3,2); p(hr2,9+(k%2),hy+6.5+k*2,2,.5); } p(top,8.5,hy+17,3,1); },
      couettes(){ p(hair,5,hy+1+sw,5,3); p(hair,4,hy+3+sw,4.5,6); p(hr2,4,hy+7+sw,3,2.5); p(top,9,hy+1+sw,1.5,3); },
      queue(){ p(hair,6,hy+sw,5,3); p(hair,4,hy+2+sw,4,8); p(hr2,4,hy+7+sw,3,3); p(hr3,5.5,hy+3+sw,.5,4); p(top,9,hy+sw,1,3); },
      queuehaute(){ if(capped) return back.queue(); p(hair,7,hy-5+sw,6,3); p(hair,5,hy-4+sw,4,12); p(hr2,5,hy+3+sw,2.5,5.5); p(top,11.5,hy-4.5+sw,1.5,3); },
      chignon(){ if(capped){ p(hair,7,hy+2,5,5); p(hr2,7,hy+5,4,2); return; } p(hair,8,hy-6,7,5); p(hair,9,hy-6.5,5,.5); p(hr2,8,hy-3,7,1); p(hr3,10,hy-5.5,3,.5); },
    };
    back.longfrange = back.long; back.carrefrange = back.carre; if (back[st]) back[st]();
    if (hat==='audio') p('#2b2b3a',10,hy-3,1,6);

    /* ---- bras arrière ---- */
    if (arms==='run') { const s=[2,0,-2,0][f]; p(tp2,15+s,by+2,3,4); p(sk2,15+s+(s>0?1:0),by+6,3,2); }
    if (arms==='up') { p(tp2,11,by-3,3,6); p(sk2,11,by-6,3,3); }
    if (arms==='joie') { p(tp2,9,by+1,5,3); p(tp2,5,by-4,4,8); p(sk2,5,by-8,4,4); }

    /* ---- jambes ---- */
    const robe = cl===6, lc = robe ? skin : pants, lc2 = robe ? sk2 : pn2;
    const foot = (x,y) => { p(shoe,x,y,5,2); p(shade(shoe,.8),x,y+1.5,5,.5); };
    if (legs==='run') {
      const a=[[3,0],[1,0],[-3,-2],[0,-3]], b=[[-3,-2],[0,-3],[3,0],[1,0]];
      const leg=(q,c)=>{ const [dx,dy]=q; const h=ground-2-hip+dy; p(c,16+Math.round(dx/2),hip,4,Math.max(2,Math.ceil(h/2))); p(c,16+dx,hip+Math.floor(h/2),4,Math.max(1,Math.ceil(h/2))); foot(16+dx,ground-2+dy); };
      leg(b[f],lc2); leg(a[f],lc);
    } else if (legs==='stand') { const l = av.build===2 ? 13 : 14; p(lc2,l,hip,4,legH-2); p(lc,19,hip,4,legH-2); foot(l,ground-2); foot(19,ground-2); }
    else { p(lc,15,hip,11,3); foot(25,ground-3); }

    /* ---- corps et vêtements ---- */
    if (cl===3) { p(tp2,10.5,by-1.5,5,4); p(shade(top,.6),11,by-1,3,2); }
    p(top,bx,by,bw,bodyH); p(tp2,bx,by,2,bodyH); if (av.build===2) p(top,bx+bw-.5,by+3,1,bodyH-4);
    const r = bx+bw;
    if (cl===0) p(tp3,bx+2,by+3,bw-2,1);
    if (cl===1) for (let y=1.5;y<bodyH;y+=3) { p(alt,bx,by+y,bw,1.5); p(shade(alt,.8),bx,by+y,2,1.5); }
    if (cl===2) { p('#ffffff',17,by,5,1); p(tp3,18,by+1,1,1); p(tp2,19.5,by+1,.5,bodyH-1); for(let y=2;y<bodyH;y+=2) p('#ffffff',20.5,by+y,.5,.5); p(tp2,bx+3,by+3,2,.5); }
    if (cl===3) { p(tp2,16,by,6,1); p(alt,18,by+1,.5,2.5); p(alt,20.5,by+1,.5,2.5); p(tp2,bx+3,by+bodyH-3.5,bw-4,.5); p(tp2,bx+3,by+bodyH-3.5,.5,2.5); p(tp2,r-1.5,by+bodyH-3.5,.5,2.5); }
    if (cl===4) { p(alt,18,by,4,bodyH); p(shade(alt,.85),18,by,1,bodyH); p(tp3,17,by,1,4); p(tp2,17.5,by+4,.5,bodyH-4); p(tp2,bx+2.5,by+5,2,.5); }
    if (cl===5) { p('#ffffff',18,by,4,5); p('#ffffff',18.5,by+5,2.5,1); p(alt==='#ffffff'?'#d6263f':alt,19.5,by,1.5,1); p(alt==='#ffffff'?'#d6263f':alt,20,by+1,1,4); p(tp3,17,by,1,4); p(tp3,17.5,by+4,1,1); p(tp2,19.5,by+6.5,.5,bodyH-6.5); }
    if (cl===6 && legs!=='sit') { p(tp3,bx+1,by+4,bw-1,1); [[0,1],[.5,1.5],[1,2],[1.5,2.5]].forEach(([d],i)=>{ p(top,bx-d,hip+i,bw+d*2,1); p(tp2,bx-d,hip+i,2.5,1); }); p(tp3,bx-1.5,hip+3.5,bw+3,.5); } else if (cl===6) p(top,14,hip-1,8,3);
    if (cl===7) { p(alt,bx+1.5,by,1,bodyH); p(alt,18,by+2.5,1.5,.5); p(alt,18.5,by+2.5,1,4); p(alt,17.5,by+6.5,3,.5); p(alt,17,by,5,.5); }
    if (cl===8) { p(pants,bx+2,by+4,bw-2,bodyH-4); p(pn2,bx,by+5,2,bodyH-5); p(pants,bx+2.5,by,1.5,4); p(pants,r-2.5,by,1.5,4); p('#ffd23f',bx+3,by+4,.5,.5); p('#ffd23f',r-2,by+4,.5,.5); p(pn2,17.5,by+5.5,3,.5); }
    if (cl===9) for (let i=0;i<13;i++) p(i%3?'#ffffff':'#ffe36b',bx+.5+(i*3.5)%(bw-1),by+.5+(i*2.5)%(bodyH-1),.5,.5);

    /* ---- tête ---- */
    const INS = [[1.5,1,.5,.5],[1,.5],[.5],[3,2.5,2,1.5,1,1,.5,.5]][av.shape||0] || [1.5,1,.5,.5];
    const ins = y => y<hy-.5 ? 1 : y<hy ? .5 : INS[Math.round((hy+11-y)*2)-1] || 0;
    const hp = (c,x,y,w,h) => { for (let q=y;q<y+h;q+=.5) { const i=ins(q), a=Math.max(x,11+i), b=Math.min(x+w,25-i); if (b>a && q<hy+11) p(c,a,q,b-a,.5); } };   // reste dans le visage
    p(sk2,14,hy+10.5,8,1.5); hp(skin,11,hy-1,14,12); hp(sk2,11,hy-1,2,12);
    if (av.shape===1) hp(mix(skin,'#ffffff',.08),20,hy+7,4,2);
    p(sk2,13,hy+5.5,2,2.5); p(shade(skin,.68),13.5,hy+6,.5,1.5);                    // oreille
    hp(mix(skin,'#ff5a4a',.32),16,hy+8,2,1);
    if (av.wrinkle) { const w=shade(skin,.74); hp(w,16,hy+5,1,.5); hp(w,16,hy+6,1,.5); hp(w,18,hy+1.5,5,.5); hp(w,18,hy+7.5,.5,1.5); }
    if (av.freckle) [[16.5,6.5],[18,7.5],[17,7.5],[22.5,7],[23.5,7.5],[24,6.5],[19,7]].forEach(([x,y])=>hp(mix(skin,'#a2542a',.6),x,hy+y,.5,.5));
    if (av.mole) hp('#4a2a1c',18.5,hy+8.5,.5,.5);
    /* yeux, sourcils */
    const iris = pick(av.eyec||0,EYES), es = av.eye||0, bc = light(hair)>190 ? shade(hair,.75) : hr2, bh = av.brow||0;
    const brow = (x,y) => { if (bh!==2) p(bc,x,hy+y-(bh===1?.5:0),2.5,bh===1?1:.5); };
    if (face==='sleep') { p(INK,18,hy+6,2,.5); p(INK,22,hy+6,2,.5); p(INK,17.5,hy+5.5,.5,.5); p(INK,24,hy+5.5,.5,.5); brow(17.5,3); brow(21.5,3); }
    else if (face==='cry') { p(INK,18,hy+5,2,1); p(INK,22,hy+5,2,1); p('#5cc8ff',18,hy+6,2,5); p('#5cc8ff',22,hy+6,2,5); p('#c8efff',18.5,hy+6.5,.5,3); p('#c8efff',22.5,hy+6.5,.5,3); brow(17.5,3); brow(22,3); }
    else if (face==='silly') { p('#fff',17,hy+3,3,4); p('#fff',22,hy+3,3,4); p(iris,19,hy+4,1,2); p(iris,22,hy+4,1,2); p(INK,19,hy+4.5,1,1); p(INK,22,hy+4.5,1,1); brow(17,2); brow(22,2); }
    else if (face==='grr') { p(INK,18,hy+5,2,2); p(INK,22,hy+5,2,2); p(iris,18.5,hy+6,1,1); p(iris,22.5,hy+6,1,1); const c=bh===2?INK:bc; p(c,17,hy+2.5,1.5,1); p(c,18,hy+3,1.5,1); p(c,19,hy+3.5,1.5,1); p(c,23.5,hy+2.5,1.5,1); p(c,22.5,hy+3,1.5,1); p(c,21.5,hy+3.5,1.5,1); }
    else if (o.blink) { p(INK,18,hy+6,2,.5); p(INK,22,hy+6,2,.5); brow(17.5,2.5); brow(21.5,2.5); }
    else {
      const [ew,eh,ey] = [[2,3,4],[2.5,3.5,3.5],[2,2,5],[2.5,2.5,4.5]][es];
      for (const x of [18,22]) { const a=es===1?x-.5:x; p(INK,a,hy+ey,ew,eh); p(iris,a+.5,hy+ey+eh-1.5,ew-.5,1); p('#fff',a,hy+ey,1,es===2?.5:1); if (es===3) p(INK,x===18?17.5:24.5,hy+ey,.5,.5); if (av.lash) { p(INK,a-.5,hy+ey-.5,.5,.5); p(INK,a+ew,hy+ey-.5,.5,.5); p(INK,a,hy+ey-.5,ew,.5); } }
      brow(17.5,2.5); brow(21.5,2.5);
    }
    /* nez, bouche */
    const nz = av.nose||0, ns = shade(skin,.76); if (nz===0) p(ns,20.5,hy+7,1,.5); if (nz===1) { p(ns,20.5,hy+6.5,1.5,1); p(sk2,20.5,hy+5.5,.5,1); } if (nz===2) { p(sk2,20.5,hy+5,1,2); p(ns,20.5,hy+6.5,2,1.5); }
    const lip = [light(skin)>150?'#b0524a':shade(skin,.55),mix(skin,'#e0507a',.7),'#d1203f'][av.lips||0], thick = av.lips ? 1 : .5;
    const mouth = () => {
      if (face==='happy') { p('#7b1e2e',19,hy+8,4,2); p('#ffffff',19.5,hy+8,3,.5); p('#ff7a8a',20,hy+9.5,2,.5); if (av.lips) { p(lip,19,hy+7.5,4,.5); p(lip,19.5,hy+10,3,.5); } }
      else if (face==='ok'||face==='sleep') { p(lip,19.5,hy+9,3,thick); p(lip,19,hy+8.5,.5,.5); p(lip,22.5,hy+8.5,.5,.5); }
      else if (face==='cry') p('#7b1e2e',20,hy+9,2,1.5);
      else if (face==='grr') { p(INK,19,hy+9,4,.5); p(INK,18.5,hy+9.5,.5,.5); p(INK,23,hy+9.5,.5,.5); }
      else if (face==='silly') { p('#7b1e2e',18,hy+8,6,2); p('#ffffff',18.5,hy+8,5,.5); p('#ff7a8a',21,hy+9,2,3); p('#e05a70',22,hy+9.5,.5,2); }
    };
    /* pilosité */
    const br = HEX.test(av.beardc) ? av.beardc : hair, b2 = shade(br,.78), b3 = light(br)<50 ? mix(br,'#ffffff',.14) : shade(br,1.18), bd = av.beard===true ? 1 : +av.beard||0, mous = () => { p(br,18.5,hy+7.5,5,1); p(br,18,hy+8,1,1); p(br,23,hy+8,1,1); p(b3,19.5,hy+7.5,2,.5); };
    if (bd===1||bd===3) { hp(br,13,hy+6.5,2.5,4.5); hp(br,15,hy+8.5,10,2.5); hp(br,17.5,hy+7.5,7.5,1); hp(b2,13,hy+8,1.5,3); hp(b3,17,hy+10,5,.5); mous(); }
    if (bd===3) { p(br,15.5,hy+11,8,2); p(br,16.5,hy+13,6,1.5); p(br,17.5,hy+14.5,4,1); p(b2,15.5,hy+11,1.5,2); p(b2,18.5,hy+12,.5,2.5); p(b2,20.5,hy+12,.5,2); }
    if (bd===2) { const c=mix(skin,br,.42); hp(c,13,hy+7,2,4); hp(c,15,hy+9,10,2); hp(c,18,hy+7.5,6,1); for(let i=0;i<14;i++) hp(mix(skin,br,.62),14+(i*3.5)%10,hy+8+(i*1.5)%3,.5,.5); }
    if (bd===4||bd===6) { p(br,19,hy+10,4,1.5); p(br,19.5,hy+11.5,3,.5); p(b2,19,hy+10.5,1,1); }
    if (bd===5||bd===6) mous();
    mouth(); if ((bd===5||bd===6||bd===1||bd===3)&&face==='happy') p(br,19,hy+7.5,4,.5);
    if (av.earring) { p('#ffd23f',13.5,hy+8,1,1); p('#fff2a8',13.5,hy+8,.5,.5); }

    /* ---- cheveux devant ---- */
    const base = () => { p(hair,11,hy-3,13,4); p(hair,12,hy-3.5,11,.5); p(hair,10,hy-1,3,6); p(hair,10.5,hy-2,1,1); p(hair,20,hy,5,1.5); p(hair,24,hy-2,.5,2.5); p(hr2,10,hy+2,2,3); p(hr3,15,hy-2.5,5,.5); p(hr3,14,hy-2,2,.5); p(hr2,16,hy+.5,3,.5); };
    const fringe = () => { p(hair,12,hy-.5,12.5,2.5); [13,15.5,18,20.5,23].forEach((x,i)=>{ p(hair,x,hy+2,1.5,.5+(i%2)*.5); p(hr2,x+1.5,hy+.5,.5,1.5); }); };
    const shaved = c => { p(c,11.5,hy-1.5,13,2); p(c,12.5,hy-2,11,.5); p(c,10.5,hy-1,2.5,5.5); p(c,21,hy+.5,3.5,.5); };
    const strand = h => { p(hair,24,hy-1,2,h); p(hr2,25,hy+2,1,h-3); };
    const front = {
      court: base, chignon: base, queue: base, tresses(){ base(); for(let k=0;k<5;k++){ p(hair,24.5+(k%2)*.5,hy+3+k*2,2.5,2); p(hr2,25+(k%2)*.5,hy+4.5+k*2,1.5,.5); } p(top,24.5,hy+13,2.5,1); },
      queuehaute(){ base(); p(hr2,13,hy-1.5,6,.5); p(hr2,14,hy-.5,5,.5); },
      long(){ base(); strand(8); }, ondule(){ base(); [[24,0],[24.5,3],[24,6]].forEach(([x,y])=>{ p(hair,x,hy+y,2.5,3); p(hr2,x+1.5,hy+y+1.5,1,1.5); }); },
      longfrange(){ base(); fringe(); strand(9); }, carre(){ base(); strand(9); p(hair,23.5,hy+7,1.5,1.5); }, carrefrange(){ base(); fringe(); strand(9); p(hair,23.5,hy+7,1.5,1.5); },
      milong(){ base(); strand(5.5); }, afro(){ p(hair,11,hy-3,14,3.5); p(hair,10,hy-1,3,6); for(let i=0;i<7;i++) p(hair,11.5+i*2,hy+.5,1.5,.5+(i%2)*.5); for(let i=0;i<9;i++) p(i%2?hr2:hr3,11+(i*4)%13,hy-3+(i*1.5)%3,1,.5); },
      dreads(){ base(); [13,15.5,18,20.5,23].forEach((x,i)=>{ p(i%2?hair:hr2,x,hy-3,1.5,3.5); p(hr3,x,hy-2,1.5,.5); }); for(let k=0;k<5;k++) p(k%2?hr2:hair,24.5,hy+k*2,1.5,2); },
      couettes(){ base(); p(hr2,17,hy-3,.5,3); p(hair,25,hy+1-sw,3.5,3); p(hair,25.5,hy+3-sw,3.5,5); p(hr2,27,hy+5-sw,2,3); p(top,24.5,hy+1.5-sw,1,2); },
      boucles(){ base(); if(!capped) [[9,-3],[12,-5],[16,-6],[20,-5],[23,-2]].forEach(([x,y])=>{ p(hair,x,hy+y,4,4); p(hair,x+.5,hy+y-.5,3,.5); p(hr3,x+1,hy+y+.5,1.5,.5); p(hr2,x+2.5,hy+y+2,1,1); }); [[8,1],[8,5]].forEach(([x,y])=>{ p(hair,x,hy+y,4,4); p(hr2,x+.5,hy+y+2,1.5,1); }); },
      pics(){ base(); if(!capped) [[11,-6],[15,-7],[19,-6],[22,-4]].forEach(([x,y])=>{ p(hair,x,hy+y,1.5,5); p(hair,x+.5,hy+y+1.5,2,3); p(hair,x+1,hy+y+2.5,3,2); p(hr3,x+.5,hy+y+1,.5,2.5); }); },
      chauve(){ p(mix(skin,'#ffffff',.45),15,hy-.5,3,.5); p(mix(skin,'#ffffff',.45),14.5,hy,1,.5); },
      rase(){ shaved(mix(skin,hair,.6)); }, degarni(){ const c=hair; p(c,10,hy+.5,3,5.5); p(hr2,10,hy+3,1.5,3); p(mix(skin,hair,.35),12,hy-1.5,9,1); p(mix(skin,'#ffffff',.4),16,hy-.5,3,.5); },
      degrade(){ shaved(mix(skin,hair,.5)); p(hair,12.5,hy-(capped?2:4),12,capped?2:4); if(!capped){ p(hair,13.5,hy-4.5,10,.5); p(hr3,15,hy-3.5,6,.5); } p(hr2,12.5,hy-1,1.5,1); p(hair,21,hy,4,1); },
      raie(){ base(); if(!capped){ p(hair,14,hy-4.5,10,2); p(hair,22,hy-4,3.5,4); } p(hair,19,hy-.5,6.5,2); p(hair,23.5,hy+1,2,1.5); p(hr2,14,hy-3,.5,3); p(hr3,16,hy-3.5,6,.5); p(hr3,18,hy-2.5,5,.5); },
      banane(){ shaved(hr2); p(hair,12,hy-3,12.5,3); if(!capped){ p(hair,14,hy-5,11,3); p(hair,18,hy-6,8,3.5); p(hair,24.5,hy-5,2,3); p(hr3,19,hy-5.5,5,.5); p(hr3,16,hy-4,6,.5); p(hr2,20,hy-2.5,6,.5); } },
      crete(){ shaved(mix(skin,hair,.35)); if(!capped) [[12,-5],[14.5,-7],[17.5,-8],[20.5,-7],[23,-4]].forEach(([x,y])=>{ p(hair,x,hy+y,2,-y); p(hair,x+.5,hy+y+1.5,3,-y-1.5); p(hr3,x+.5,hy+y+1,.5,2); }); else p(hair,14,hy-2,9,2); },
      decoiffe(){ base(); if(!capped) [[10,-4,3],[13,-5.5,4],[17,-5,3],[20,-6,4],[23.5,-3.5,2.5]].forEach(([x,y,w],i)=>{ p(hair,x,hy+y,w-1,1.5); p(hair,x+(i%2?.5:0),hy+y+1,w,3); p(i%2?hr3:hr2,x+1,hy+y+2,1.5,.5); }); p(hair,8.5,hy+1,2,1.5); p(hair,18,hy+1,1.5,1.5); p(hair,21.5,hy+1,1.5,1); },
    };
    (front[st]||base)();

    /* ---- lunettes ---- */
    const gl = av.glasses===true ? 1 : +av.glasses||0, gc = HEX.test(av.glc) ? av.glc : '#221b45';
    if (gl) p(gc,12,hy+4.5,5,gl===1?1:.5);
    for (const x of gl?[17,22]:[]) {
      if (gl===1) { p(gc,x,hy+3,4,1); p(gc,x,hy+7,4,1); p(gc,x,hy+3,1,5); p(gc,x+3,hy+3,1,5); p('#ffffff',x+2.5,hy+4,.5,1); }
      if (gl===2) { p(gc,x,hy+3.5,4,.5); p(gc,x,hy+7,4,.5); p(gc,x,hy+3.5,.5,4); p(gc,x+3.5,hy+3.5,.5,4); }
      if (gl===3) { p(gc,x+.5,hy+3,3,.5); p(gc,x+.5,hy+7.5,3,.5); p(gc,x-.5,hy+4,.5,3); p(gc,x+4,hy+4,.5,3); p(gc,x,hy+3.5,.5,.5); p(gc,x+3.5,hy+3.5,.5,.5); p(gc,x,hy+7,.5,.5); p(gc,x+3.5,hy+7,.5,.5); }
      if (gl===4) { p(gc,x-.5,hy+3.5,4.5,.5); p(mix(gc,'#000000',.45),x-.5,hy+4,4.5,2.5); p(mix(gc,'#000000',.45),x,hy+6.5,3.5,.5); p(mix(gc,'#ffffff',.55),x+.5,hy+4.5,1,.5); p(mix(gc,'#ffffff',.35),x+.5,hy+5,.5,.5); }
      if (gl===5) { p(gc,x,hy+3.5,4,1); p(gc,x===17?16.5:x+3.5,hy+3,1,.5); p(gc,x,hy+4,.5,3); p(gc,x+3.5,hy+4,.5,3); p(gc,x+.5,hy+7,3,.5); }
    }
    if (gl) p(gc,21,hy+4.5,1,.5);

    /* ---- chapeaux ---- */
    const hc = HEX.test(av.hatc) ? av.hatc : top, h2 = shade(hc,.72), h3 = mix(hc,'#ffffff',.25);
    if (hat==='bonnet') { p(hc,10,hy-5,15,6); p(hc,11,hy-6,13,1); p(h2,10,hy-1,15,2); for(let x=11;x<25;x+=2) p(shade(hc,.6),x,hy-1,.5,2); p(h3,14,hy-4.5,5,.5); p('#fff',15,hy-8,5,3); p('#d8dcec',15,hy-6,5,1); }
    if (hat==='casquette') { p(hc,10,hy-4,14,5); p(hc,11,hy-4.5,12,.5); p(h2,20,hy,9,2); p(h3,13,hy-3.5,5,.5); p(h2,17,hy-4,.5,4); p(h2,10,hy,10,.5); }
    if (hat==='envers') { p(hc,10.5,hy-4,14,5); p(hc,11.5,hy-4.5,12,.5); p(h2,5,hy,7,2); p(h3,15,hy-3.5,6,.5); p(skin,19,hy-1,3.5,1.5); p(h2,19,hy+.5,3.5,.5); }
    if (hat==='fete') { for(let i=0;i<8;i++) { const w=1+Math.floor(i/1.6); p(i%3===1?'#ffd23f':'#ff5d8f',17.5-w,hy-8+i,w*2,1); } p('#fff',16,hy-9.5,3,2); p('#5cc8ff',15.5,hy-3,1,1); p('#5cc8ff',19,hy-2,1,1); }
    if (hat==='noeud') { const c=HEX.test(av.hatc)?av.hatc:'#ff4f9a'; p(c,10,hy-6,4,4); p(c,16,hy-6,4,4); p(shade(c,.75),14,hy-5,2,2); p(mix(c,'#ffffff',.4),10.5,hy-5.5,1.5,.5); p(mix(c,'#ffffff',.4),16.5,hy-5.5,1.5,.5); }
    if (hat==='bandana') { p(hc,10,hy-1,15,3); p(h2,6,hy,4,2); p(h2,5,hy+2,3,2); for(let x=11;x<24;x+=3) p('#ffffff',x,hy,.5,.5); }
    if (hat==='bandeau') { p(hc,10,hy-.5,15,2); p(h3,10,hy-.5,15,.5); p(alt,17,hy-.5,2,2); }
    if (hat==='noel') { p('#d6263f',11,hy-5,13,5); p('#d6263f',9,hy-7,10,3); p('#d6263f',6.5,hy-6.5,4,4); p('#a3182e',11,hy-2.5,13,1); p('#a3182e',8,hy-4,3,1.5); p('#ffffff',9.5,hy-1.5,16,2.5); p('#d8dcec',9.5,hy+.5,16,.5); p('#ffffff',5,hy-3,3.5,3.5); p('#d8dcec',5,hy-.5,3.5,1); }
    if (hat==='chapeau') { p(hc,11.5,hy-6,12,6); p(hc,12.5,hy-6.5,4,.5); p(hc,18.5,hy-6.5,4,.5); p(h2,11.5,hy-6,2,5); p('#1b1433',11.5,hy-2,12,1.5); p(hc,7.5,hy-.5,20,1.5); p(h2,7.5,hy+.5,20,.5); p(h3,15,hy-5,4,.5); }
    if (hat==='beret') { p(hc,9,hy-4,16,3); p(hc,8,hy-3,3,2.5); p(hc,11,hy-5,12,1); p(h2,10.5,hy-1,14,1); p(h3,13,hy-4.5,6,.5); p(h2,16.5,hy-6,1,1); }
    if (hat==='audio') { p('#2b2b3a',11,hy-5,13,1.5); p('#2b2b3a',10,hy-4,2,3); p('#2b2b3a',23,hy-4,1.5,3); p(hc,12,hy+4,3.5,5); p(h2,12,hy+4,1,5); p(h3,13.5,hy+5,1,2); }
    if (hat==='fleur') { const c=HEX.test(av.hatc)?av.hatc:'#ff7ac6',x=11,y=hy-2; p(c,x+1.5,y-1.5,2,5); p(c,x,y,5,2); p(shade(c,.8),x+1.5,y+2.5,2,1); p('#ffd23f',x+1.5,y,2,2); }
    if (hat==='chat') { for(const [x,d] of [[11,1],[20,-1]]) { p(hc,x,hy-4,4,2); p(hc,x+.5,hy-5.5,3,1.5); p(hc,x+1.5,hy-6.5,1.5,1); p('#ffb3cf',x+1.5,hy-4.5,1.5,1.5); } p(h2,11,hy-2.5,13,.5); }
    if (hat==='couronne') { const y=hy-7; p('#ffd23f',12,y+3,12,3); [12,17,22].forEach(x=>{p('#ffd23f',x,y,2,4);p('#fff2a8',x,y,.5,3);}); p('#fff2a8',12,y+3,12,.5); p('#ff4d6d',14,y+4,1,1); p('#3d8bff',18,y+4,1,1); p('#35d07f',21,y+4,1,1); p('#d99a10',12,y+6,12,1); }

    /* ---- écharpe, bras avant ---- */
    if (av.scarf) { p('#d6263f',12.5,by-1,11,2.5); p('#ffffff',14.5,by-1,1.5,2.5); p('#ffffff',18.5,by-1,1.5,2.5); p('#a3182e',12.5,by+1,11,.5); p('#d6263f',14,by+1.5,3,4.5); p('#ffffff',14,by+3,3,1); }
    if (av.bow) { p(INK,17.5,by-.5,2,2); p(INK,20.5,by-.5,2,2); p('#4a4468',19.5,by,1,1); }
    if (arms==='run') { const s=[-3,0,3,0][f]; p(top,17+Math.round(s/2),by+2,3,3); p(top,17+s,by+4,3,2); p(skin,18+s,by+6,3,2); }
    if (arms==='cup') { p(top,18,by+2,5,3); p(skin,23,by+2,3,3); const y=by-10; p('#ffd23f',24,y,8,6); p('#ffd23f',25,y+6,6,2); p('#ffd23f',27,y+8,2,3); p('#d99a10',25,y+11,6,2); p('#ffd23f',22,y+1,2,1); p('#ffd23f',22,y+1,1,3); p('#ffd23f',32,y+1,2,1); p('#ffd23f',33,y+1,1,3); p('#fff2a8',25,y+1,1,4); }
    if (arms==='bar') { p(top,18,by+2,5,3); p(skin,23,by+2,3,3); }
    if (arms==='down') { const L=Math.min(6,bodyH-3); p(tp2,bx-1.5,by+1.5,2.5,L); p(shade(top,.6),bx+1,by+2.5,.5,L-1); p(sk2,bx-1.5,by+1.5+L,2.5,2); p(top,r-1,by+1.5,2.5,L); p(tp2,r-1.5,by+2.5,.5,L-1); p(skin,r-1,by+1.5+L,2.5,2); }
    if (arms==='up') { p(top,22,by-3,3,6); p(skin,22,by-6,3,3); }
    if (arms==='joie') { p(top,22,by+1,6,3); p(top,27,by-4,4,8); p(skin,27,by-8,4,4); }
    if (arms==='coucou') { p(top,22,by+1,6,3); p(top,27,by-4,4,8); p(skin,27,by-8,4,4); p(tp2,12,by+2,3,5); }
    if (arms==='wave') { p(top,23,by-1,3,4); p(skin,24+(f%2)*2,by-5,3,4); p(tp2,12,by+2,3,5); }
    if (arms==='eyes') { p(top,19,by+1,4,3); p(skin,21,hy+7,3,3); p('#222a55',18,hy+3,9,4); p('#8fe4ff',26,hy+4,2,2); }
    if (arms==='map') { p(top,19,by+2,4,3); p('#f7ecc9',22,by-2,9,8); p('#d2483f',24,by,2,1); p('#3f8f5a',26,by+2,3,1); p('#d2483f',28,by+4,1,1); }

    /* ---- contour, deux demi-pixels d'épaisseur ---- */
    const im=g.getImageData(0,0,W,H), d=im.data, oc=rgb(OUT); let src=new Uint8Array(W*H); for(let i=0;i<W*H;i++) src[i]=d[i*4+3]>0?1:0;
    for(let n=0;n<Z;n++){ const nx=src.slice(); for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x; if(src[i])continue; if((x&&src[i-1])||(x<W-1&&src[i+1])||(y&&src[i-W])||(y<H-1&&src[i+W])){d[i*4]=oc[0];d[i*4+1]=oc[1];d[i*4+2]=oc[2];d[i*4+3]=255;nx[i]=1;}} src=nx; }
    g.putImageData(im,0,0);
    return cv;
  }
  const KEYS = ['kid','skin','hair','style','hat','hatc','glasses','glc','beard','beardc','cape','scarf','bow','color','topc','top2','cloth','pants','shoe','shape','eye','eyec','brow','lash','nose','lips','freckle','mole','wrinkle','earring','size','build'];
  function get(av, o={}) {
    const k = KEYS.map(x=>av[x]||0).join()+'|'+[o.f||0,o.legs,o.arms,o.face,o.crown?1:0,o.blink?1:0].join();
    let c = cache.get(k); if (!c) { if (cache.size>700) cache.clear(); cache.set(k, c = make(av,o)); } return c;
  }
  // portrait entier dans un <canvas>, ou seulement la tête
  function paint(cv, av, o={legs:'stand',arms:'down'}) { cv.width=W; cv.height=H; cv.getContext('2d').drawImage(get(av,o),0,0); }
  function head(cv, av, o={legs:'stand',arms:'down'}) { const s=get(av,o); cv.width=52; cv.height=48; cv.getContext('2d').drawImage(s,8,Math.round((s.hy-9.5)*Z),52,48,0,0,52,48); }
  const defaults = () => [
    {name:'Joueur 1',color:COLORS[0],skin:0,hair:0,style:0,hat:0,beard:1},
    {name:'Joueur 2',color:COLORS[1],skin:1,hair:1,style:1,hat:0},
    {name:'Joueur 3',color:COLORS[2],skin:0,hair:3,style:5,hat:0,glasses:1},
    {name:'Joueur 4',color:COLORS[3],skin:2,hair:4,style:3,hat:0},
    {name:'Joueur 5',color:COLORS[4],skin:0,hair:5,style:0,hat:2},
    {name:'Joueur 6',color:COLORS[5],skin:0,hair:2,style:4,hat:4,kid:1,cape:1},
  ].map((p,i)=>({id:'p'+(i+1),active:true,...p}));
  return {W,H,SKINS,HAIRS,EYES,PANTS,SHOES,STYLES,HATS,COLORS,NAMES,KEYS,get,paint,head,shade,defaults};
})();
