(() => {
  'use strict';
  const studio = document.getElementById('hero-studio');
  if (!studio) return;
  const root = document.documentElement;
  const stage = studio.querySelector('.scene-viewport');
  const world = studio.querySelector('.scene-world');
  const canvas = studio.querySelector('.scene-canvas');
  const avatar = document.getElementById('scene-avatar');
  const plate = document.getElementById('scene-plate');
  const controls = document.getElementById('scene-controls');
  const motionButton = document.getElementById('scene-motion');
  const orbitButton = document.getElementById('scene-orbit');
  const hint = document.getElementById('scene-hint');
  const poseButtons = [...controls.querySelectorAll('[data-scene-pose]')];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'dev-studio-motion';
  let paused = false;
  try { paused = localStorage.getItem(storageKey) === 'paused'; } catch { /* No persistence. */ }
  let sessionChoice = null;
  let motion = !paused && !preference.matches;
  let ctx;
  try { ctx = canvas.getContext('2d', { alpha: true }); } catch { /* CSS scene is the fallback. */ }
  if (ctx) {
    canvas.hidden = false;
    stage.classList.add('has-orbits');
  }

  const tau = Math.PI * 2;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const cos = Math.cos, sin = Math.sin;
  const orbitSpecs = [
    { radius: 1.19, ax: 0.66, ay: 0.54, az: -0.4, node: 0.29, speed: 0.61 },
    { radius: 1.12, ax: -0.53, ay: 0.84, az: 0.64, node: 2.08, speed: -0.45 },
    { radius: 1.03, ax: 1.11, ay: -0.33, az: 0.2, node: 4.22, speed: 0.35 },
  ];
  function rotate(point, ax, ay, az) {
    let [x, y, z] = point;
    [y, z] = [y * cos(ax) - z * sin(ax), y * sin(ax) + z * cos(ax)];
    [x, z] = [x * cos(ay) + z * sin(ay), -x * sin(ay) + z * cos(ay)];
    return [x * cos(az) - y * sin(az), x * sin(az) + y * cos(az), z];
  }
  const ringSamples = 62;
  function orbitPoint(o, angle) {
    return rotate([o.radius * cos(angle), o.radius * sin(angle) * .79, 0], o.ax, o.ay, o.az);
  }
  const orbits = orbitSpecs.map((o) => ({ ...o, samples: Array.from({ length: ringSamples + 1 }, (_, i) => orbitPoint(o, tau * i / ringSamples)) }));
  const satelliteVertices = [[-.06,-.07,-.06],[.06,-.07,-.06],[.06,.07,-.06],[-.06,.07,-.06],[-.06,-.07,.06],[.06,-.07,.06],[.06,.07,.06],[-.06,.07,.06],[-.2,-.045,0],[-.08,-.045,0],[-.08,.045,0],[-.2,.045,0],[.08,-.045,0],[.2,-.045,0],[.2,.045,0],[.08,.045,0],[0,-.14,.015]];
  const satelliteEdges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],[8,9],[9,10],[10,11],[11,8],[12,13],[13,14],[14,15],[15,12],[9,0],[12,1],[5,16]];
  const stars = Array.from({length: 35}, (_, i) => {
    const x = ((i * 79 + 31) % 127) / 63 - 1;
    const y = ((i * 43 + 19) % 113) / 55 - 1;
    const z = ((i * 13 + 9) % 31) / 26 - .96;
    return [x * 1.29, y * 1.09, z];
  });
  let width = 0, height = 0, dpr = 1;
  let ink = '67,104,28', hot = '101,136,39';
  let tx = 0, ty = 0, px = 0, py = 0, spin = 0, frame = 0, last = 0, time = .26;
  let visible = true, drag = null, pose = 'desk';
  let poseTimer = 0, changeToken = 0;
  const rgba = (color, alpha) => `rgba(${color},${clamp(alpha,0,1)})`;
  function project([px, py, pz], cx, sx, cy, sy) {
    const y = py * cx - pz * sx;
    const zz = py * sx + pz * cx;
    const x = px * cy + zz * sy, z = -px * sy + zz * cy;
    const fl = 3.1, lens = fl / (fl - z);
    const span = Math.min(width * .35, height * .43);
    return [width * .50 + x * span * lens, height * .47 + y * span * lens, z, lens];
  }
  function readPalette() {
    const style = getComputedStyle(stage);
    ink = style.getPropertyValue('--orb-ink').trim() || ink;
    hot = style.getPropertyValue('--orb-hot').trim() || hot;
  }
  function measure() {
    if (!ctx) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    readPalette();
    paint();
  }
  function paint() {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0,0,width,height);
    const viewX = -.12 + py*.30, viewY = .32 + spin + px*.43;
    const cx=cos(viewX), sx=sin(viewX), cy=cos(viewY), sy=sin(viewY);
    const orbitProjection=(point) => project(point,cx,sx,cy,sy);
    ctx.lineCap = 'round';
    for (let i=0;i<stars.length;i++) {
      const [x,y,z,lens] = orbitProjection(stars[i]);
      ctx.beginPath();
      ctx.arc(x,y,Math.max(.5,(i%9===0?1.28:.72)*lens),0,tau);
      ctx.fillStyle = rgba(ink,.25+(z+.9)*.11);
      ctx.fill();
    }
    const nodes = [];
    for (const [i, orbit] of orbits.entries()) {
      const pts = orbit.samples.map(orbitProjection);
      // Draw the far and near portions as separate strokes so the orbits read in depth.
      for (const near of [false,true]) {
        ctx.beginPath();
        for(let j=1;j<pts.length;j++) {
          const a=pts[j-1], b=pts[j];
          if ((a[2]+b[2]>0)!==near) continue;
          ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
        }
        ctx.setLineDash(near ? [] : [3,5]);
        ctx.lineWidth = near ? 1.24 : .86;
        ctx.strokeStyle = rgba(ink, near ? .7 : .32);
        ctx.stroke();
      }
      const phase = orbit.node + time*orbit.speed;
      const v = orbitPoint(orbit,phase);
      const [x,y,z,lens] = orbitProjection(v);
      nodes.push({x,y,z,lens,v,i});
    }
    ctx.setLineDash([]);
    nodes.sort((a,b) => a.z-b.z);
    for (const node of nodes) {
      const {x,y,z,lens,v,i} = node;
      if (i===0) {
        const pts=satelliteVertices.map((vertex) => {
          const r=rotate(vertex, time*.27 + .27, time*.49 - .46, .3);
          return orbitProjection([r[0]+v[0],r[1]+v[1],r[2]+v[2]]);
        });
        ctx.beginPath();
        for (const [a,b] of satelliteEdges) {
          ctx.moveTo(pts[a][0],pts[a][1]); ctx.lineTo(pts[b][0],pts[b][1]);
        }
        ctx.lineWidth = z>0 ? 1.6 : 1.10;
        ctx.strokeStyle = rgba(ink,z>0?.94:.65);
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x,y,5.9*lens,0,tau);
        ctx.fillStyle = rgba(hot,.25); ctx.fill();
        ctx.beginPath();ctx.arc(x,y,2.65*lens,0,tau);
        ctx.fillStyle = rgba(ink,z>0?.98:.78);ctx.fill();
      }
    }
  }
  function transformScene() {
    world.style.setProperty('--lean-x', `${(-py*9).toFixed(2)}deg`);
    world.style.setProperty('--lean-y', `${(px*9).toFixed(2)}deg`);
    world.style.setProperty('--avatar-x', `${(px*12).toFixed(2)}px`);
    world.style.setProperty('--avatar-y', `${(py*8).toFixed(2)}px`);
  }
  function active() { return motion && visible && !document.hidden; }
  function loop(now) {
    frame=0;
    if (!active()) {last=0;return;}
    if (!last) last=now-33;
    if (now-last>=30) {
      const delta=Math.min((now-last)/1000,.058);
      last=now;
      time=(time+delta)%720;
      px+=(tx-px)*.19;
      py+=(ty-py)*.19;
      transformScene();
      paint();
    }
    frame=requestAnimationFrame(loop);
  }
  function syncLoop() {
    if (active() && !frame) frame=requestAnimationFrame(loop);
    if (!active() && frame) {cancelAnimationFrame(frame);frame=0;last=0;}
  }
  function cleanupTilt() {
    clearTimeout(poseTimer);
    stage.classList.remove('scene-changing');
    document.querySelectorAll('.scene-depth').forEach((card) => card.classList.remove('scene-depth'));
    document.querySelectorAll('.studio-contact').forEach((card) => card.classList.remove('studio-contact'));
    px=0;py=0;tx=0;ty=0;drag=null;transformScene();
    stage.classList.remove('is-dragging');
  }
  function syncState() {
    motion = sessionChoice ?? (!paused && !preference.matches);
    root.dataset.studioMotion = motion ? 'on' : 'off';
    motionButton.setAttribute('aria-pressed',String(motion));
    motionButton.querySelector('[data-motion-label]').textContent = motion ? 'on' : 'off';
    stage.classList.toggle('is-live',motion);
    hint.textContent=motion?'DRAG TO ORBIT':'ORBIT STUDY';
    if (!motion) cleanupTilt();
    paint(); syncLoop();
  }
  function setSpin(angle) {
    spin=angle%tau;
    stage.style.setProperty('--orbit-turn',`${(spin*180/Math.PI).toFixed(2)}deg`);
  }
  orbitButton.addEventListener('click', () => {setSpin(spin+Math.PI*.25);paint();});
  motionButton.addEventListener('click', () => {
    sessionChoice=!motion;
    paused=!sessionChoice;
    try {
      if (paused) localStorage.setItem(storageKey,'paused');
      else localStorage.removeItem(storageKey);
    } catch { /* Still works this visit. */ }
    syncState();
  });
  preference.addEventListener('change', () => { sessionChoice=null;syncState(); });
  document.addEventListener('visibilitychange', syncLoop);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;syncLoop();},{rootMargin:'20px'}).observe(studio);
  }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
  else window.addEventListener('resize',measure,{passive:true});
  new MutationObserver(() => {readPalette();paint();}).observe(root,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {readPalette();paint();});

  function setTarget(event) {
    const r=stage.getBoundingClientRect();
    tx=clamp((event.clientX-r.left)/r.width*2-1,-1,1);
    ty=clamp((event.clientY-r.top)/r.height*2-1,-1,1);
  }
  stage.addEventListener('pointermove', (e) => {
    if (!motion) return;
    if (drag && drag.id===e.pointerId) {
      setSpin(drag.angle+(e.clientX-drag.start)*.014);
      setTarget(e);
    } else if(e.pointerType==='mouse' || e.pointerType==='pen') setTarget(e);
  }, {passive:true});
  stage.addEventListener('pointerdown', (e) => {
    if(!motion||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||drag) return;
    drag={id:e.pointerId,start:e.clientX,angle:spin};
    stage.classList.add('is-dragging');
    try{stage.setPointerCapture(e.pointerId);}catch{/* Some pointers already ended. */}
  });
  const endDrag = (e) => {
    if (drag && drag.id===e.pointerId) drag=null;
    stage.classList.remove('is-dragging');
    tx=0;ty=0;
  };
  stage.addEventListener('pointerup',endDrag,{passive:true});
  stage.addEventListener('pointercancel',endDrag,{passive:true});
  stage.addEventListener('lostpointercapture',endDrag);
  stage.addEventListener('pointerleave', (e) => { if(!drag)endDrag(e); }, {passive:true});

  let waveReady;
  function warmWave() {
    if (waveReady) return waveReady;
    waveReady = new Promise((resolve) => {
      const image=new Image();
      image.onload=() => resolve(true);
      image.onerror=() => {waveReady=null;resolve(false);};
      image.src=avatar.dataset.wave;
    });
    return waveReady;
  }
  for (const button of poseButtons) {
    if (button.dataset.scenePose==='wave') {
      button.addEventListener('pointerenter',warmWave,{once:true});
      button.addEventListener('focus',warmWave,{once:true});
    }
    button.addEventListener('click', async () => {
      const next=button.dataset.scenePose;
      const token=++changeToken;
      if (next===pose) return;
      if (next==='wave' && !(await warmWave())) return;
      if (token!==changeToken) return;
      pose=next;
      avatar.src=avatar.dataset[pose];
      plate.textContent=pose==='desk'?'DESK MODE':'WAVE MODE';
      for (const b of poseButtons) b.setAttribute('aria-pressed',String(b===button));
      clearTimeout(poseTimer);
      stage.classList.remove('scene-changing');
      if (motion) {
        void avatar.offsetWidth;
        stage.classList.add('scene-changing');
        poseTimer=setTimeout(() => stage.classList.remove('scene-changing'),390);
      }
    });
  }
  for (const card of document.querySelectorAll('.feature-card')) {
    card.addEventListener('pointermove', (e) => {
      if (!motion||e.pointerType==='touch') return;
      const r=card.getBoundingClientRect();
      const x=clamp((e.clientX-r.left)/r.width,0,1), y=clamp((e.clientY-r.top)/r.height,0,1);
      card.style.setProperty('--card-rx',`${((.5-y)*11).toFixed(2)}deg`);
      card.style.setProperty('--card-ry',`${((x-.5)*14).toFixed(2)}deg`);
      card.style.setProperty('--card-x',`${x*100}%`);
      card.style.setProperty('--card-y',`${y*100}%`);
      card.style.setProperty('--art-x',`${((x-.5)*7).toFixed(2)}px`);
      card.style.setProperty('--art-y',`${((y-.5)*5).toFixed(2)}px`);
      card.classList.add('scene-depth');
    },{passive:true});
    card.addEventListener('pointerleave',() => card.classList.remove('scene-depth'),{passive:true});
    card.addEventListener('focusin',() => card.classList.remove('scene-depth'));
  }
  const contact = document.querySelector('.contact-art');
  if(contact) {
    contact.addEventListener('pointermove',(e) => {
      if (!motion||e.pointerType==='touch') return;
      const r=contact.getBoundingClientRect();
      contact.style.setProperty('--contact-x',`${((e.clientX-r.left)/r.width-.5)*13}px`);
      contact.style.setProperty('--contact-y',`${((e.clientY-r.top)/r.height-.5)*11}px`);
      contact.classList.add('studio-contact');
    },{passive:true});
    contact.addEventListener('pointerleave',() => contact.classList.remove('studio-contact'),{passive:true});
  }
  controls.hidden=false;
  measure();
  syncState();
})();
