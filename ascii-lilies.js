(() => {
  'use strict';

  const canvas = document.getElementById('art');
  const ctx = canvas && canvas.getContext('2d');
  const motionBtn = document.getElementById('motion');
  const replayBtn = document.getElementById('replay');
  if (!canvas || !ctx) {
    if (motionBtn) motionBtn.disabled = true;
    return;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const RAMP = ' .,:;+*?%#&@';

  const off = document.createElement('canvas');
  const octx = off.getContext('2d', { willReadFrequently: true });

  let width = 1;
  let height = 1;
  let cols = 80;
  let rows = 70;
  let cellW = 6;
  let cellH = 8;
  let fontSize = 8;
  let offsetX = 0;
  let offsetY = 0;

  let time = reduced.matches ? 9.5 : 0;
  let paused = reduced.matches;
  let last = 0;
  let frame = null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Bouquet architecture: stems, leaves, open lilies, and buds (normalized 0..1 coordinates).
  const stems = [
    // Main blooming stems
    { bx: 0.49, by: 0.94, cx: 0.34, cy: 0.66, tx: 0.25, ty: 0.44, growAt: 0.0, bloom: 'lily', bloomAt: 2.7, size: 0.145, rot: -0.35, tilt: 0.86, hue: 0, phase: 0.4 },
    { bx: 0.50, by: 0.94, cx: 0.43, cy: 0.58, tx: 0.38, ty: 0.27, growAt: 0.15, bloom: 'lily', bloomAt: 2.9, size: 0.155, rot: -0.15, tilt: 0.92, hue: 1, phase: 1.2 },
    { bx: 0.50, by: 0.94, cx: 0.51, cy: 0.52, tx: 0.51, ty: 0.20, growAt: 0.1, bloom: 'lily', bloomAt: 3.1, size: 0.15, rot: 0.1, tilt: 0.9, hue: 2, phase: 2.0 },
    { bx: 0.51, by: 0.94, cx: 0.61, cy: 0.56, tx: 0.68, ty: 0.32, growAt: 0.2, bloom: 'lily', bloomAt: 3.25, size: 0.155, rot: 0.38, tilt: 0.88, hue: 0, phase: 2.9 },
    { bx: 0.52, by: 0.94, cx: 0.66, cy: 0.68, tx: 0.76, ty: 0.50, growAt: 0.25, bloom: 'lily', bloomAt: 3.5, size: 0.148, rot: 0.55, tilt: 0.85, hue: 1, phase: 3.7 },
    { bx: 0.49, by: 0.94, cx: 0.47, cy: 0.68, tx: 0.47, ty: 0.47, growAt: 0.18, bloom: 'lily', bloomAt: 3.35, size: 0.165, rot: 0.05, tilt: 0.96, hue: 2, phase: 4.5 },
    { bx: 0.51, by: 0.94, cx: 0.58, cy: 0.72, tx: 0.61, ty: 0.56, growAt: 0.3, bloom: 'lily', bloomAt: 3.7, size: 0.145, rot: 0.28, tilt: 0.9, hue: 0, phase: 5.2 },
    { bx: 0.48, by: 0.94, cx: 0.38, cy: 0.75, tx: 0.34, ty: 0.60, growAt: 0.32, bloom: 'lily', bloomAt: 3.85, size: 0.135, rot: -0.42, tilt: 0.88, hue: 1, phase: 0.9 },

    // Buds and secondary shoots for lush fullness
    { bx: 0.50, by: 0.94, cx: 0.45, cy: 0.48, tx: 0.43, ty: 0.15, growAt: 0.35, bloom: 'bud', bloomAt: 2.5, size: 0.055, rot: -0.25, tilt: 1, hue: 0, phase: 1.7 },
    { bx: 0.51, by: 0.94, cx: 0.57, cy: 0.48, tx: 0.61, ty: 0.18, growAt: 0.4, bloom: 'bud', bloomAt: 2.6, size: 0.058, rot: 0.32, tilt: 1, hue: 1, phase: 2.5 },
    { bx: 0.48, by: 0.94, cx: 0.32, cy: 0.60, tx: 0.23, ty: 0.33, growAt: 0.42, bloom: 'bud', bloomAt: 2.8, size: 0.052, rot: -0.58, tilt: 1, hue: 2, phase: 3.3 },
    { bx: 0.52, by: 0.94, cx: 0.70, cy: 0.60, tx: 0.80, ty: 0.39, growAt: 0.45, bloom: 'bud', bloomAt: 2.9, size: 0.054, rot: 0.62, tilt: 1, hue: 0, phase: 4.1 },
    { bx: 0.50, by: 0.94, cx: 0.54, cy: 0.62, tx: 0.56, ty: 0.36, growAt: 0.28, bloom: 'bud', bloomAt: 2.7, size: 0.05, rot: 0.18, tilt: 1, hue: 1, phase: 5.0 }
  ];

  // Generate leaves attached along each stem.
  const leaves = [];
  stems.forEach((s, si) => {
    const count = s.bloom === 'lily' ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const u = 0.22 + (i / count) * 0.55 + hash(si * 13 + i) * 0.08;
      const side = (si + i) % 2 === 0 ? 1 : -1;
      leaves.push({
        stem: s,
        u: clamp(u, 0.18, 0.82),
        side,
        len: 0.11 + hash(si * 31 + i * 7) * 0.09,
        wid: 0.022 + hash(si * 19 + i * 5) * 0.014,
        angleOff: side * (0.45 + hash(si * 23 + i * 11) * 0.55),
        growAt: s.growAt + u * 1.15,
        shade: hash(si * 7 + i * 3)
      });
    }
  });

  // Floating pollen sparkles
  const motes = Array.from({ length: 22 }, (_, i) => ({
    x: 0.16 + hash(i * 17 + 1) * 0.68,
    y: 0.14 + hash(i * 29 + 3) * 0.66,
    phase: hash(i * 41 + 7) * TAU,
    speed: 0.6 + hash(i * 53 + 9) * 0.9
  }));

  function quadPoint(s, u, sway) {
    const inv = 1 - u;
    const x = inv * inv * s.bx + 2 * inv * u * (s.cx + sway * 0.4) + u * u * (s.tx + sway);
    const y = inv * inv * s.by + 2 * inv * u * s.cy + u * u * (s.ty + Math.abs(sway) * 0.15);
    return { x, y };
  }

  function quadTangent(s, u, sway) {
    const dx = 2 * (1 - u) * ((s.cx + sway * 0.4) - s.bx) + 2 * u * ((s.tx + sway) - (s.cx + sway * 0.4));
    const dy = 2 * (1 - u) * (s.cy - s.by) + 2 * u * ((s.ty + Math.abs(sway) * 0.15) - s.cy);
    return Math.atan2(dy, dx);
  }

  function drawStem(s, progress, sway) {
    if (progress <= 0.01) return;
    const steps = 18;
    const maxU = progress;
    octx.lineCap = 'round';
    octx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * maxU;
      const p = quadPoint(s, u, sway);
      if (i === 0) octx.moveTo(p.x * cols, p.y * rows);
      else octx.lineTo(p.x * cols, p.y * rows);
    }
    const grad = octx.createLinearGradient(s.bx * cols, s.by * rows, (s.tx + sway) * cols, s.ty * rows);
    grad.addColorStop(0, '#2e5d1e');
    grad.addColorStop(0.55, '#599b2e');
    grad.addColorStop(1, '#8fd149');
    octx.strokeStyle = grad;
    octx.lineWidth = Math.max(1.3, cols * 0.014);
    octx.stroke();
  }

  function drawLeaf(lf, grow, sway) {
    if (grow <= 0.02) return;
    const p = quadPoint(lf.stem, lf.u, sway);
    const tang = quadTangent(lf.stem, lf.u, sway);
    const ang = tang + lf.angleOff;
    const len = lf.len * grow * Math.min(cols, rows);
    const wid = lf.wid * grow * Math.min(cols, rows);

    octx.save();
    octx.translate(p.x * cols, p.y * rows);
    octx.rotate(ang);

    const g = octx.createLinearGradient(0, 0, len, 0);
    if (lf.shade > 0.5) {
      g.addColorStop(0, '#3a6e22');
      g.addColorStop(0.5, '#6eb634');
      g.addColorStop(1, '#a7e457');
    } else {
      g.addColorStop(0, '#2a5519');
      g.addColorStop(0.5, '#55962a');
      g.addColorStop(1, '#87cc42');
    }

    octx.fillStyle = g;
    octx.beginPath();
    octx.moveTo(0, 0);
    octx.quadraticCurveTo(len * 0.45, -wid, len, 0);
    octx.quadraticCurveTo(len * 0.45, wid, 0, 0);
    octx.fill();
    octx.restore();
  }

  function drawBud(x, y, size, rot, openAmt) {
    if (openAmt <= 0.02) return;
    const r = size * openAmt * Math.min(cols, rows);
    octx.save();
    octx.translate(x, y);
    octx.rotate(rot);

    const g = octx.createLinearGradient(0, r * 0.4, 0, -r * 1.1);
    g.addColorStop(0, '#88c448');
    g.addColorStop(0.45, '#f2d9da');
    g.addColorStop(1, '#f489b4');

    octx.fillStyle = g;
    octx.beginPath();
    octx.moveTo(0, r * 0.3);
    octx.bezierCurveTo(-r * 0.52, -r * 0.1, -r * 0.35, -r * 0.9, 0, -r * 1.15);
    octx.bezierCurveTo(r * 0.35, -r * 0.9, r * 0.52, -r * 0.1, 0, r * 0.3);
    octx.fill();
    octx.restore();
  }

  function drawLily(x, y, size, rot, tilt, hueShift, openAmt) {
    if (openAmt <= 0.01) return;

    // Early bud phase before opening
    if (openAmt < 0.25) {
      drawBud(x, y, size * 0.6, rot, openAmt / 0.25);
      return;
    }

    const bloom = smooth(0.18, 1.0, openAmt);
    const R = size * (0.4 + 0.6 * bloom) * Math.min(cols, rows);

    octx.save();
    octx.translate(x, y);
    octx.rotate(rot);
    octx.scale(1, tilt);

    // Subtle soft glow behind the lily
    const glow = octx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.15);
    glow.addColorStop(0, 'rgba(255, 130, 180, 0.28)');
    glow.addColorStop(1, 'rgba(255, 130, 180, 0)');
    octx.fillStyle = glow;
    octx.beginPath();
    octx.arc(0, 0, R * 1.15, 0, TAU);
    octx.fill();

    // Two rings of 3 petals (6 total)
    const palettes = [
      { deep: '#b81f62', mid: '#f265a0', edge: '#ffe6f0' },
      { deep: '#c72a6e', mid: '#ff7fb5', edge: '#fff0f6' },
      { deep: '#a81c58', mid: '#ea5996', edge: '#ffdbe9' }
    ];
    const pal = palettes[hueShift % palettes.length];

    for (let layer = 0; layer < 2; layer++) {
      const layerScale = layer === 0 ? 0.96 : 1.02;
      const offset = layer === 0 ? Math.PI / 6 : Math.PI / 6 + Math.PI / 3;

      for (let i = 0; i < 3; i++) {
        const ang = offset + (i * TAU) / 3;
        const pLen = R * layerScale * (0.72 + 0.28 * bloom);
        const pWid = R * (0.28 + 0.12 * bloom);

        octx.save();
        octx.rotate(ang);

        const grad = octx.createLinearGradient(0, 0, pLen, 0);
        grad.addColorStop(0, layer === 0 ? '#8c174a' : pal.deep);
        grad.addColorStop(0.28, pal.mid);
        grad.addColorStop(0.75, '#ffa6ca');
        grad.addColorStop(1, pal.edge);

        octx.fillStyle = grad;
        octx.beginPath();
        octx.moveTo(0, 0);
        octx.bezierCurveTo(pLen * 0.32, -pWid, pLen * 0.78, -pWid * 0.55, pLen, 0);
        octx.bezierCurveTo(pLen * 0.78, pWid * 0.55, pLen * 0.32, pWid, 0, 0);
        octx.fill();

        // Bright midrib vein
        octx.strokeStyle = 'rgba(255, 225, 240, 0.55)';
        octx.lineWidth = Math.max(0.7, R * 0.055);
        octx.beginPath();
        octx.moveTo(pLen * 0.12, 0);
        octx.lineTo(pLen * 0.85, 0);
        octx.stroke();

        // Deep stargazer speckles near throat
        if (bloom > 0.45) {
          octx.fillStyle = '#750d39';
          for (let d = 0; d < 4; d++) {
            const dx = pLen * (0.22 + d * 0.11);
            const dy = (d % 2 === 0 ? 1 : -1) * pWid * 0.16;
            octx.beginPath();
            octx.arc(dx, dy, Math.max(0.55, R * 0.045), 0, TAU);
            octx.fill();
          }
        }
        octx.restore();
      }
    }

    // Center throat + stamens with golden-amber anthers
    if (bloom > 0.35) {
      const stScale = smooth(0.35, 0.9, bloom);
      octx.fillStyle = '#d5f296';
      octx.beginPath();
      octx.arc(0, 0, Math.max(0.9, R * 0.11 * stScale), 0, TAU);
      octx.fill();

      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.25;
        const sl = R * 0.42 * stScale;
        const sx = Math.cos(a) * sl;
        const sy = Math.sin(a) * sl;

        octx.strokeStyle = '#f5f0c8';
        octx.lineWidth = Math.max(0.6, R * 0.04);
        octx.beginPath();
        octx.moveTo(0, 0);
        octx.lineTo(sx, sy);
        octx.stroke();

        octx.fillStyle = '#d97b29';
        octx.beginPath();
        octx.ellipse(sx, sy, Math.max(0.9, R * 0.085), Math.max(0.6, R * 0.045), a + 0.8, 0, TAU);
        octx.fill();
      }
    }

    octx.restore();
  }

  function drawBee(t) {
    // Bee appears after flowers bloom (~5.4s)
    const appear = smooth(5.2, 6.1, t);
    if (appear <= 0.01) return;

    const bt = t - 5.2;
    // Graceful wandering path visiting the pink lilies
    const bx = (0.50 + Math.sin(bt * 0.62) * 0.28 + Math.cos(bt * 1.25) * 0.06) * cols;
    const by = (0.38 + Math.sin(bt * 1.15) * 0.14 + Math.cos(bt * 0.55) * 0.08) * rows;
    const vx = Math.cos(bt * 0.62) * 0.28 * 0.62 - Math.sin(bt * 1.25) * 0.06 * 1.25;
    const facing = vx >= 0 ? 1 : -1;

    const r = Math.max(2.2, Math.min(cols, rows) * 0.036) * appear;
    const flap = Math.sin(t * 36) * 0.35;

    octx.save();
    octx.translate(bx, by);
    octx.scale(facing, 1);

    // Translucent fluttering wings
    octx.fillStyle = 'rgba(235, 245, 255, 0.82)';
    octx.save();
    octx.translate(-r * 0.15, -r * 0.65);
    octx.rotate(-0.45 + flap);
    octx.beginPath();
    octx.ellipse(0, 0, r * 0.72, r * 0.34, 0, 0, TAU);
    octx.fill();
    octx.restore();

    octx.save();
    octx.translate(r * 0.22, -r * 0.55);
    octx.rotate(0.25 - flap);
    octx.beginPath();
    octx.ellipse(0, 0, r * 0.58, r * 0.28, 0, 0, TAU);
    octx.fill();
    octx.restore();

    // Fuzzy yellow & dark striped body
    octx.fillStyle = '#ffd447';
    octx.beginPath();
    octx.ellipse(0, 0, r * 0.95, r * 0.56, 0, 0, TAU);
    octx.fill();

    octx.fillStyle = '#261a14';
    octx.fillRect(-r * 0.45, -r * 0.52, r * 0.28, r * 1.04);
    octx.fillRect(r * 0.05, -r * 0.52, r * 0.26, r * 1.04);

    // Head
    octx.fillStyle = '#2b1e16';
    octx.beginPath();
    octx.arc(r * 0.85, -r * 0.04, r * 0.36, 0, TAU);
    octx.fill();

    octx.restore();
  }

  function render() {
    octx.clearRect(0, 0, cols, rows);

    const swayAmp = reduced.matches ? 0 : 0.016;

    // 1. Draw stems
    for (const s of stems) {
      const grow = smooth(s.growAt, s.growAt + 1.9, time);
      const sway = Math.sin(time * 1.05 + s.phase) * swayAmp * grow;
      drawStem(s, grow, sway);
    }

    // 2. Draw leaves
    for (const lf of leaves) {
      const stemGrow = smooth(lf.stem.growAt, lf.stem.growAt + 1.9, time);
      if (stemGrow < lf.u) continue;
      const leafGrow = smooth(lf.growAt, lf.growAt + 1.1, time);
      const sway = Math.sin(time * 1.05 + lf.stem.phase) * swayAmp * stemGrow;
      drawLeaf(lf, leafGrow, sway);
    }

    // 3. Draw buds first, then open lilies on top
    for (const s of stems) {
      if (s.bloom !== 'bud') continue;
      const stemGrow = smooth(s.growAt, s.growAt + 1.9, time);
      if (stemGrow < 0.85) continue;
      const openAmt = smooth(s.bloomAt, s.bloomAt + 1.3, time);
      const sway = Math.sin(time * 1.05 + s.phase) * swayAmp * stemGrow;
      const tip = quadPoint(s, 1, sway);
      drawBud(tip.x * cols, tip.y * rows, s.size, s.rot + sway * 3, openAmt);
    }

    for (const s of stems) {
      if (s.bloom !== 'lily') continue;
      const stemGrow = smooth(s.growAt, s.growAt + 1.9, time);
      if (stemGrow < 0.82) continue;
      const openAmt = smooth(s.bloomAt, s.bloomAt + 2.2, time);
      const sway = Math.sin(time * 1.05 + s.phase) * swayAmp * stemGrow;
      const tip = quadPoint(s, 1, sway);
      drawLily(tip.x * cols, tip.y * rows, s.size, s.rot + sway * 2.5, s.tilt, s.hue, openAmt);
    }

    // 4. Draw bumblebee
    drawBee(time);

    // 5. Convert offscreen bouquet into crisp colored ASCII grid
    const data = octx.getImageData(0, 0, cols, rows).data;
    ctx.clearRect(0, 0, width, height);
    ctx.font = `bold ${fontSize}px Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const rampMax = RAMP.length - 1;
    for (let y = 0; y < rows; y++) {
      const py = offsetY + y * cellH;
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        const a = data[idx + 3];
        if (a < 22) continue;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = ((0.299 * r + 0.587 * g + 0.114 * b) / 255) * (a / 255);

        // Subtle organic shimmer
        const jitter = (hash(x * 37 + y * 91) - 0.5) * 0.12;
        const ci = clamp(Math.round((lum + jitter) * rampMax), 1, rampMax);
        const ch = RAMP[ci];

        // Lift brightness slightly so dark foliage reads crisply on #090509
        const br = Math.min(255, Math.round(r * 1.12 + 10));
        const bg = Math.min(255, Math.round(g * 1.12 + 10));
        const bb = Math.min(255, Math.round(b * 1.12 + 10));

        ctx.fillStyle = `rgb(${br},${bg},${bb})`;
        ctx.fillText(ch, offsetX + x * cellW, py);
      }
    }

    // 6. Soft twinkling pollen motes around the bouquet
    if (time > 2.2) {
      const moteAlpha = smooth(2.2, 4.0, time);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const tw = (Math.sin(time * m.speed * 2 + m.phase) + 1) * 0.5;
        if (tw < 0.35) continue;
        const mx = offsetX + (m.x + Math.sin(time * 0.4 + m.phase) * 0.02) * cols * cellW;
        const my = offsetY + (m.y + Math.cos(time * 0.35 + m.phase) * 0.02) * rows * cellH;
        ctx.fillStyle = i % 3 === 0
          ? `rgba(255, 210, 232, ${(tw * 0.65 * moteAlpha).toFixed(2)})`
          : `rgba(218, 245, 162, ${(tw * 0.5 * moteAlpha).toFixed(2)})`;
        ctx.fillText(tw > 0.78 ? '*' : '·', mx, my);
      }
    }
  }

  function tick(now) {
    frame = null;
    if (paused || document.hidden) {
      last = 0;
      return;
    }
    if (last) {
      time += Math.min((now - last) / 1000, 0.05);
    }
    last = now;
    render();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    last = 0;
    if (motionBtn) {
      motionBtn.textContent = paused ? '♡ Devam et' : '♡ Durdur';
      motionBtn.setAttribute('aria-pressed', String(paused));
    }
    if (!paused && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fontSize = clamp(Math.floor(Math.min(width / 76, height / 68)), 6, 11);
    ctx.font = `bold ${fontSize}px Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    cellW = ctx.measureText('M').width || fontSize * 0.6;
    cellH = fontSize;

    cols = Math.max(44, Math.floor(width / cellW));
    rows = Math.max(44, Math.floor(height / cellH));
    offsetX = (width - cols * cellW) * 0.5;
    offsetY = (height - rows * cellH) * 0.5;

    off.width = cols;
    off.height = rows;
    render();
  }

  if (motionBtn) {
    motionBtn.onclick = () => {
      paused = !paused;
      sync();
    };
  }
  if (replayBtn) {
    replayBtn.onclick = () => {
      time = reduced.matches ? 9.5 : 0;
      paused = reduced.matches;
      render();
      sync();
    };
  }

  reduced.addEventListener('change', (e) => {
    paused = e.matches;
    if (e.matches && time < 6) time = 9.5;
    render();
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(canvas);
  resize();
  sync();
})();
