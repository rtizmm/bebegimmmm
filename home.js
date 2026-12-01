(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = $('#motion-toggle');
  const letter = $('#month-letter');
  const letterTrigger = $('#open-month-letter');
  const notes = [
    'askimm bazen sadece yanında oturmak istiyorum. konuşmasak da olur, sen ol yeter.',
    'iki ay geçti diye az seviyorum sanma bebegimmm. daha beraber yapacağımız bir sürü şey var.',
    'şu an yanında olsam telefonu bırakıp sana sarılırdım. baya da bırakmazdım.',
    'nazlimm sen gülünce benim de durduk yere gülesim geliyor. hep böyle gül olur mu.',
    'bugünün nasıl geçti bilmiyorum ama şunu bil: seni cok seviyorum hayatimmm.',
    'iyi ki seninle biz olmuşuz. 2. ayımız da bu sayfa da sana, bebegimmm ♡'
  ];
  let noteIndex = 0;
  $('#next-note').addEventListener('click', () => {
    noteIndex = (noteIndex + 1) % notes.length;
    $('#daily-note').textContent = notes[noteIndex];
  });
  const startDate = new Date('2026-09-20T00:00:00+03:00').getTime();
  function updateCounter() {
    const daysEl = $('#cnt-days');
    if (!daysEl) return;
    const diff = Math.max(0, Date.now() - startDate);
    const totalSecs = Math.floor(diff / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    daysEl.textContent = String(days);
    $('#cnt-hours').textContent = String(hours).padStart(2, '0');
    $('#cnt-mins').textContent = String(mins).padStart(2, '0');
    $('#cnt-secs').textContent = String(secs).padStart(2, '0');
  }
  updateCounter();
  setInterval(updateCounter, 1000);
  letterTrigger.addEventListener('click', () => { letter.showModal(); sync(); });
  $('.close-letter').addEventListener('click', () => letter.close());
  letter.addEventListener('click', event => {
    const b = letter.getBoundingClientRect();
    if (event.target === letter && (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom)) letter.close();
  });
  letter.addEventListener('close', () => { letterTrigger.focus({preventScroll:true}); sync(); });
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let count = 0;
    $$('[data-category]').forEach(card => {
      card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
      if (!card.hidden) count++;
    });
    $('#filter-status').textContent = count + ' sürpriz gösteriliyor.';
  }));

  // One small, shared renderer. No background timers, WebGL or downloaded assets.
  const TAU = Math.PI * 2;
  const seed = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function outline(shape, t) {
    if (shape === 'heart') return {x:16*Math.sin(t)**3/18, y:-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/18-.16};
    if (shape === 'infinity') { const d=1+Math.sin(t)**2; return {x:1.18*Math.cos(t)/d,y:.95*Math.sin(t)*Math.cos(t)/d}; }
    if (shape === 'butterfly') {
      const r=(Math.exp(Math.cos(t))-2*Math.cos(4*t)-Math.sin(t/12)**5)/3.5;
      return {x:Math.sin(t)*r,y:-Math.cos(t)*r*.9+.12};
    }
    const r=.64+.30*Math.cos(5*t);
    return {x:Math.cos(t)*r,y:Math.sin(t)*r};
  }
  const count = innerWidth < 700 ? 760 : 1250;
  function pointsFor(shape) {
    return Array.from({length:count}, (_,i) => {
      const p = outline(shape, i/count*TAU*9);
      const r = .35 + .65*Math.pow(seed(i+2),.25);
      return {x:p.x*r, y:p.y*r, z:(seed(i+70)-.5)*.22, glow:seed(i+700), phase:seed(i+34)*TAU};
    });
  }
  const palettes = {rose:[239,152,183], gold:[245,196,116], blue:[160,184,255]};
  const shapeNames = {heart:'Kalp', infinity:'Sonsuzluk', butterfly:'Kelebek', flower:'Çiçek'};
  const captions = {heart:'ne şekle girse de, hep sana.', infinity:'sonunu bulamadım, sana olan sevgim gibi.', butterfly:'hani sen yazınca içim kıpır kıpır oluyor ya.', flower:'bütün çiçeklerim sana açsın.'};
  const scenes = [$('#hero-canvas'), $('#universe-canvas')].filter(Boolean).map((canvas, i) => ({
    canvas, ctx:canvas.getContext('2d'), points:pointsFor('heart'), target:pointsFor('heart'),
    palette:'rose', shape:'heart', visible:false, width:1, height:1, hero:canvas.id==='hero-canvas'
  }));
  const workshop = scenes.find(s => !s.hero) || null;
  let paused = reduced.matches, raf = null, last = 0, clock = 0;
  function render(scene) {
    const {ctx,width:w,height:h,points} = scene;
    if (!ctx) return;
    ctx.clearRect(0,0,w,h);
    const color = palettes[scene.palette];
    const rgb = color.join(',');
    const scale = Math.min(w*.405,h*.39);
    const cx=w/2,cy=h*.49;
    const pulse = reduced.matches ? 1 : 1 + .018*Math.sin(clock*1.7);
    const tilt = reduced.matches ? .1 : .13*Math.sin(clock*.32);
    const halo=ctx.createRadialGradient(cx,cy,5,cx,cy,scale*1.4);
    halo.addColorStop(0,`rgba(${rgb},.035)`);halo.addColorStop(1,`rgba(${rgb},0)`);
    ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
    // Faint orbital lines and a handful of distant stars keep the silhouette legible.
    ctx.save();ctx.translate(cx,cy);ctx.rotate(-.32);
    ctx.strokeStyle=`rgba(${rgb},.12)`;ctx.lineWidth=.6;
    ctx.beginPath();ctx.ellipse(0,0,scale*1.25,scale*.54,0,0,TAU);ctx.stroke();
    ctx.strokeStyle=`rgba(${rgb},.055)`;ctx.beginPath();ctx.ellipse(0,0,scale*1.36,scale*.72,.8,0,TAU);ctx.stroke();ctx.restore();
    for(let i=0;i<40;i++){
      const x=seed(i+150)*w,y=(.1+seed(i+650)*.8)*h;
      ctx.fillStyle=`rgba(${rgb},${.13+seed(i+91)*.22})`;ctx.beginPath();ctx.arc(x,y,seed(i+320)*.8+.3,0,TAU);ctx.fill();
    }
    for(let i=0;i<points.length;i++){
      const p=points[i];
      const wave=reduced.matches?0:Math.sin(clock*.65+p.phase)*.007;
      const x=cx+(p.x*Math.cos(tilt)+p.z*Math.sin(tilt)+wave)*scale*pulse;
      const y=cy+(p.y+wave)*scale*pulse;
      const alpha=.24+p.glow*.65;
      ctx.fillStyle=`rgba(${rgb},${alpha})`;
      ctx.beginPath();ctx.arc(x,y,.45+p.glow*1.15,0,TAU);ctx.fill();
      if(p.glow>.96){ctx.fillStyle=`rgba(255,231,234,.8)`;ctx.fillRect(x-.7,y-.7,1.4,1.4);ctx.fillStyle=`rgba(${rgb},.06)`;ctx.beginPath();ctx.arc(x,y,4,0,TAU);ctx.fill();}
    }
  }
  function resize(scene) {
    const box=scene.canvas.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,1.75);
    scene.width=box.width;scene.height=box.height;
    scene.canvas.width=Math.round(box.width*dpr);scene.canvas.height=Math.round(box.height*dpr);
    if(scene.ctx)scene.ctx.setTransform(dpr,0,0,dpr,0,0);
    render(scene);
  }
  function canAnimate() { return !paused && !document.hidden && !letter.open && scenes.some(s=>s.visible&&s.ctx); }
  function tick(now) {
    raf=null;
    if(!canAnimate()){last=0;return;}
    if(last&&now-last<32){raf=requestAnimationFrame(tick);return;}
    const dt=last?Math.min((now-last)/1000,.08):.032;last=now;clock+=dt;
    scenes.forEach(scene=>{
      if(!scene.visible||!scene.ctx)return;
      const blend=1-Math.exp(-7*dt);
      scene.points.forEach((p,i)=>{p.x+=(scene.target[i].x-p.x)*blend;p.y+=(scene.target[i].y-p.y)*blend;});
      render(scene);
    });
    raf=requestAnimationFrame(tick);
  }
  function sync() {
    if(raf!==null)cancelAnimationFrame(raf);
    raf=null;last=0;
    if(motion){
      motion.setAttribute('aria-pressed',String(paused));
      motion.setAttribute('aria-label',paused?'Animasyonu oynat':'Animasyonu durdur');
      motion.firstElementChild.textContent=paused?'▷':'Ⅱ';
    }
    if(canAnimate())raf=requestAnimationFrame(tick);
  }
  if(motion)motion.addEventListener('click',()=>{paused=!paused;sync();});
  reduced.addEventListener('change',()=>{paused=reduced.matches;scenes.forEach(s=>{s.points=s.target.map(p=>({...p}));render(s);});sync();});
  document.addEventListener('visibilitychange',sync);
  if(workshop){
    $$('[data-shape]').forEach(button=>button.addEventListener('click',()=>{
      workshop.shape=button.dataset.shape;
      workshop.target=pointsFor(workshop.shape);
      $$('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      workshop.canvas.setAttribute('aria-label',shapeNames[workshop.shape]+' şeklinde ışık parçacıkları');
      $('#shape-caption').textContent=captions[workshop.shape];
      if(paused||reduced.matches){workshop.points=workshop.target.map(p=>({...p}));render(workshop);}
      sync();
    }));
    $$('[data-palette]').forEach(button=>button.addEventListener('click',()=>{
      workshop.palette=button.dataset.palette;
      $$('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      render(workshop);
    }));
  }
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{const scene=scenes.find(s=>s.canvas===entry.target);if(scene)scene.visible=entry.isIntersecting;});sync();
  });
  const resizeObserver=new ResizeObserver(entries=>entries.forEach(entry=>{const s=scenes.find(x=>x.canvas===entry.target);if(s)resize(s);}));
  scenes.forEach(scene=>{resize(scene);observer.observe(scene.canvas);resizeObserver.observe(scene.canvas);});
  if(workshop&&!workshop.ctx&&motion){motion.disabled=true;$('.canvas-caption').textContent='Bu tarayıcı çizimi desteklemiyor; aşağıdaki sürprizlere göz atabilirsin.';}
  sync();

  // Small, static SVG previews: the nine full animations only run on their own pages.
  const ns='http://www.w3.org/2000/svg';
  function svgNode(tag,attrs,text){const node=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));if(text)node.textContent=text;return node;}
  function previewPath(svg,points,color,width=.65){svg.append(svgNode('path',{d:points.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+','+p.y.toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':width}));}
  $$('[data-preview]').forEach(svg=>{
    const type=svg.dataset.preview;
    if(type==='words'){
      const defs=svgNode('defs',{}),clip=svgNode('clipPath',{id:'preview-word-heart'});
      const points=Array.from({length:160},(_,i)=>{const p=outline('heart',i/160*TAU);return (160+p.x*80).toFixed(2)+','+(91+p.y*80).toFixed(2);});
      clip.append(svgNode('polygon',{points:points.join(' ')}));defs.append(clip);svg.append(defs);
      const group=svgNode('g',{'clip-path':'url(#preview-word-heart)'});
      for(let row=0;row<30;row++)group.append(svgNode('text',{x:76,y:22+row*5.2,fill:['#da788f','#dba1ac','#d75072'][row%3],'font-size':4.1,'font-family':'Arial'},'seni seviyorum · I love you · te amo · je t’aime · seni seviyorum'));
      svg.append(group);
    }else if(type==='beads'||type==='stars'){
      for(let ring=0;ring<5;ring++)for(let i=0;i<65;i++){
        const p=outline('heart',i/65*TAU),r=78-ring*5;
        svg.append(svgNode('circle',{cx:160+p.x*r,cy:90+p.y*r,r:type==='beads'?1.2:.8,fill:type==='beads'?['#e493a6','#9f455b','#f7ced3'][i%3]:['#e7c9ff','#a78ab7','#d3bcdf'][i%3],opacity:.3+seed(i+ring)*.6}));
      }
      if(type==='stars')for(let i=0;i<28;i++)svg.append(svgNode('circle',{cx:seed(i+50)*310+5,cy:seed(i+200)*170+10,r:seed(i+72)+.3,fill:'#e7d8fc',opacity:.5}));
    }else if(type==='flower'||type==='rose'){
      if(type==='rose')previewPath(svg,[{x:160,y:80},{x:166,y:130},{x:163,y:170}],'#749f7b',1);
      for(let j=0;j<16;j++){
        const points=Array.from({length:181},(_,i)=>{const t=i/180*TAU,r=(type==='flower'?50+22*Math.cos(8*t):40+14*Math.cos(5*t))*(.42+j*.035);return{x:160+Math.cos(t+j*.035)*r,y:(type==='rose'?77:97)+Math.sin(t+j*.035)*r};});
        previewPath(svg,points,type==='flower'?`rgba(232,195,110,${.15+j*.025})`:`rgba(232,139,172,${.18+j*.025})`);
      }
    }else if(type==='spiral'){
      for(let j=0;j<12;j++){
        const points=Array.from({length:100},(_,i)=>{const t=i/99*TAU*2.3,r=4+i*.72;return{x:160+Math.cos(t+j*.25)*r,y:95+Math.sin(t+j*.25)*r};});previewPath(svg,points,`rgba(225,117,146,${.14+j*.025})`,.7);
      }
    }else if(type==='rings'){
      for(let i=0;i<13;i++)svg.append(svgNode('ellipse',{cx:160,cy:95,rx:20+i*4.1,ry:20+i*4.1,transform:`translate(${Math.cos(i*.55)*12} ${Math.sin(i*.55)*9})`,fill:'none',stroke:`rgba(229,154,181,${.18+i*.025})`,'stroke-width':.7}));
    }else if(type==='lilies'){
      const stems=[[160,174,132,126,118,86],[160,174,148,118,142,56],[160,174,164,116,166,46],[160,174,180,122,196,68],[160,174,192,136,210,104]];
      stems.forEach(([x0,y0,cx,cy,x1,y1])=>{
        svg.append(svgNode('path',{d:`M${x0},${y0} Q${cx},${cy} ${x1},${y1}`,fill:'none',stroke:'#69ab3a','stroke-width':1.5,'stroke-dasharray':'2 2'}));
        svg.append(svgNode('path',{d:`M${(x0+cx)/2},${(y0+cy)/2} Q${cx-14},${cy+8} ${cx-20},${cy-4}`,fill:'none',stroke:'#558e2f','stroke-width':1.2,'stroke-dasharray':'2 1.5'}));
        svg.append(svgNode('path',{d:`M${(x0+cx)/2},${(y0+cy)/2} Q${cx+14},${cy+6} ${cx+20},${cy-6}`,fill:'none',stroke:'#7fc247','stroke-width':1.2,'stroke-dasharray':'2 1.5'}));
      });
      [[118,86,18,-.3],[142,56,21,-.1],[166,46,20,.1],[196,68,21,.35],[210,104,17,.5],[158,92,22,.05]].forEach(([fx,fy,r,rot])=>{
        for(let p=0;p<6;p++){
          const a=rot+p*TAU/6,px=fx+Math.cos(a)*r,py=fy+Math.sin(a)*r,nx=-Math.sin(a)*r*.34,ny=Math.cos(a)*r*.34;
          svg.append(svgNode('path',{d:`M${fx},${fy} Q${(fx+px)/2+nx},${(fy+py)/2+ny} ${px},${py} Q${(fx+px)/2-nx},${(fy+py)/2-ny} ${fx},${fy}`,fill:'rgba(242,115,168,.24)',stroke:'#f89ac2','stroke-width':.75,'stroke-dasharray':'2 1.4'}));
        }
        svg.append(svgNode('circle',{cx:fx,cy:fy,r:2.3,fill:'#f5d07a'}));
      });
      svg.append(svgNode('text',{x:102,y:62,fill:'#ffd65c','font-size':7,'font-family':'monospace'},'=%'));
    }else if(type==='ring'){
      svg.append(svgNode('polygon',{points:'106,102 214,102 204,158 116,158',fill:'rgba(140,34,76,.35)',stroke:'#d49580','stroke-width':1,'stroke-dasharray':'3 2'}));
      svg.append(svgNode('polygon',{points:'114,40 206,40 214,102 106,102',fill:'rgba(98,20,52,.25)',stroke:'#c78772','stroke-width':.9,'stroke-dasharray':'2 2'}));
      svg.append(svgNode('circle',{cx:160,cy:103,r:24,fill:'none',stroke:'#f0b999','stroke-width':3.4}));
      svg.append(svgNode('polygon',{points:'160,60 176,72 169,84 151,84 144,72',fill:'rgba(210,242,255,.38)',stroke:'#f7e8ff','stroke-width':1.1}));
      svg.append(svgNode('text',{x:156,y:54,fill:'#ffdbf2','font-size':11,'font-family':'monospace'},'✦'));
      svg.append(svgNode('text',{x:184,y:74,fill:'#b8f0ff','font-size':9,'font-family':'monospace'},'+'));
    }else if(type==='bouquet'){
      for(let i=0;i<18;i++)svg.append(svgNode('circle',{cx:seed(i+40)*300+10,cy:seed(i+180)*165+10,r:.7,fill:'#ece6ff',opacity:.55}));
      [[160,174,132,126,118,86,'#f26d44'],[160,174,148,118,142,56,'#e0243c'],[160,174,164,116,166,46,'#f2b705'],[160,174,180,122,196,68,'#bf5ae0'],[160,174,192,136,210,104,'#e33b9c'],[160,174,158,128,158,92,'#f7d0df']].forEach(([x0,y0,cx,cy,x1,y1,col])=>{
        svg.append(svgNode('path',{d:`M${x0},${y0} Q${cx},${cy} ${x1},${y1}`,fill:'none',stroke:'#62aa36','stroke-width':1.4,'stroke-dasharray':'2 2'}));
        for(let p=0;p<6;p++){
          const a=p*TAU/6,px=x1+Math.cos(a)*18,py=y1+Math.sin(a)*18,nx=-Math.sin(a)*6,ny=Math.cos(a)*6;
          svg.append(svgNode('path',{d:`M${x1},${y1} Q${(x1+px)/2+nx},${(y1+py)/2+ny} ${px},${py} Q${(x1+px)/2-nx},${(y1+py)/2-ny} ${x1},${y1}`,fill:col+'40',stroke:col,'stroke-width':.8,'stroke-dasharray':'2 1.4'}));
        }
        svg.append(svgNode('circle',{cx:x1,cy:y1,r:2.1,fill:'#ffdf78'}));
      });
    }else if(type==='lilium'){
      svg.append(svgNode('path',{d:'M160,174 L160,44',fill:'none',stroke:'#4ea654','stroke-width':2}));
      for(let i=0;i<5;i++){
        const y=154-i*18,s=i%2?1:-1;
        svg.append(svgNode('path',{d:`M160,${y} Q${160+s*22},${y-9} ${160+s*36},${y+3}`,fill:'none',stroke:'#62bf68','stroke-width':1.3}));
      }
      [[138,76,22,-.25],[180,92,26,.18],[144,120,21,-.12]].forEach(([fx,fy,r,rot])=>{
        for(let p=0;p<6;p++){
          const a=rot+p*TAU/6,px=fx+Math.cos(a)*r,py=fy+Math.sin(a)*r,nx=-Math.sin(a)*r*.36,ny=Math.cos(a)*r*.36;
          svg.append(svgNode('path',{d:`M${fx},${fy} Q${(fx+px)/2+nx},${(fy+py)/2+ny} ${px},${py} Q${(fx+px)/2-nx},${(fy+py)/2-ny} ${fx},${fy}`,fill:'rgba(255,235,244,.32)',stroke:'#f7a6ca','stroke-width':.85}));
        }
        svg.append(svgNode('circle',{cx:fx,cy:fy,r:4.5,fill:'#df3f84',opacity:.75}));
        svg.append(svgNode('circle',{cx:fx,cy:fy,r:1.8,fill:'#e8964e'}));
      });
      svg.append(svgNode('ellipse',{cx:160,cy:38,rx:4.5,ry:9,fill:'rgba(235,112,164,.55)',stroke:'#a4de88','stroke-width':.8}));
    }else{
      for(let i=0;i<42;i++){
        const points=Array.from({length:6},(_,j)=>{const t=j*4*Math.PI/5+i*.03,r=18+i*1.4;return{x:160+Math.cos(t)*r,y:95+Math.sin(t)*r};});previewPath(svg,points,`hsla(${i*7+10},65%,70%,.5)`,.55);
      }
    }
  });
})();
