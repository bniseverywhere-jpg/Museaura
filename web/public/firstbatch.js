// "Getting ready for our first batch": a lab bench drawn in code, not a photo. Warm window light behind,
// a dark stone bench with soft reflections, a clear glass tray, a beaker of clear gel with slow bubbles and a
// glass rod stirring it (the rod bends where it enters the gel, like real glass), a pipette that lets a drop
// fall, dishes of raw powder and crystals, a spatula. The scene drifts gently, follows the pointer a little,
// and a click lets a drop fall. Captions change like a trailer. Reduced motion: one still frame.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VW = 1600, VH = 900;                       // the scene is drawn in this space and scaled to cover
const rnd = (a, b) => a + Math.random() * (b - a);

export function mount(canvas, lines) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, s = 1, ox = 0, oy = 0, back = null, props = null, raf = 0, visible = false;
  let mx = 0, my = 0, tmx = 0, tmy = 0, t0 = performance.now();

  // the beaker and what is in it, in scene units
  const B = { x: 860, top: 300, bot: 655, r: 150, level: 505 };
  const bubbles = Array.from({ length: 26 }, () => bubble(true));
  function bubble(anywhere) {
    return { x: rnd(-B.r + 18, B.r - 18), y: anywhere ? rnd(B.level + 10, B.bot - 10) : B.bot - rnd(4, 14), r: rnd(1.2, 4.6), v: rnd(3, 9), w: rnd(0, 6.28) };
  }
  const ripples = [];
  const motes = Array.from({ length: 34 }, () => ({ x: rnd(0, VW), y: rnd(40, 460), r: rnd(0.6, 2), v: rnd(2, 7), w: rnd(0, 6.28) }));
  // the pipette: comes down, a drop swells at its tip and falls, it goes back up
  const pip = { y: -260, target: -260, drop: 0, falling: null, hold: 0 };
  const dropNow = () => { pip.target = 0; pip.hold = 2.6; };

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    s = Math.max(W / VW, H / VH) * 1.04; ox = (W - VW * s) / 2; oy = (H - VH * s) / 2;
    back = layer(paintBack); props = layer(paintProps);
  }
  function layer(paint) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d'); g.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr); paint(g); return c;
  }

  // the room: warm wall, a row of bright windows out of focus, a gas pipe, shelves, then the stone bench
  function paintBack(g) {
    const wall = g.createLinearGradient(0, 0, 0, 480); wall.addColorStop(0, '#64525c'); wall.addColorStop(1, '#3d3341');
    g.fillStyle = wall; g.fillRect(-200, -200, VW + 400, 700);
    g.save(); g.filter = 'blur(16px)';
    for (let i = 0; i < 7; i++) {
      const x = -40 + i * 245, w = 205;
      const lg = g.createLinearGradient(0, 30, 0, 330); lg.addColorStop(0, '#f6e7c4'); lg.addColorStop(1, '#d8b98a');
      g.fillStyle = lg; g.globalAlpha = 0.85; g.fillRect(x, 30, w, 300);
      g.globalAlpha = 0.28; g.fillStyle = '#3b3038';                       // window bars
      for (let k = 1; k < 4; k++) g.fillRect(x + (w / 4) * k - 3, 30, 6, 300);
      g.fillRect(x, 160, w, 7);
    }
    g.globalAlpha = 1; g.filter = 'blur(3px)';
    for (let i = 0; i < 46; i++) {                                         // light through leaves, out of focus
      const bx = rnd(-40, VW + 40), by = rnd(40, 320), br = rnd(10, 34);
      const bk = g.createRadialGradient(bx, by, 0, bx, by, br); bk.addColorStop(0, 'rgba(255,246,222,.55)'); bk.addColorStop(0.8, 'rgba(255,240,206,.25)'); bk.addColorStop(1, 'rgba(255,240,206,0)');
      g.fillStyle = bk; g.beginPath(); g.arc(bx, by, br, 0, 6.29); g.fill();
    }
    g.filter = 'blur(5px)';
    g.fillStyle = '#2a232b'; g.fillRect(-200, 330, VW + 400, 120);           // the far bench, in shadow
    g.fillStyle = 'rgba(214,170,74,.9)'; g.fillRect(-200, 392, VW + 400, 14); // the gas pipe
    g.fillStyle = 'rgba(255,236,190,.5)'; g.fillRect(-200, 393, VW + 400, 3);
    for (const [x, h, c] of [[180, 90, '#8a6a4a'], [236, 70, '#c9c3cf'], [1180, 110, '#6b4c3a'], [1236, 80, '#d7d1dc'], [1290, 96, '#a48a6a'], [520, 64, '#cfc9d6']]) {
      g.fillStyle = c; g.globalAlpha = 0.6; g.beginPath(); g.roundRect(x, 392 - h, 38, h, 8); g.fill();   // bottles on the far bench
    }
    g.globalAlpha = 1; g.filter = 'none'; g.restore();
    // the near bench: dark stone, with the windows reflected softly in it
    const bench = g.createLinearGradient(0, 455, 0, VH); bench.addColorStop(0, '#3b3340'); bench.addColorStop(1, '#221d27');
    g.fillStyle = bench; g.fillRect(-200, 455, VW + 400, 700);
    g.save(); g.filter = 'blur(22px)'; g.globalAlpha = 0.22;
    for (let i = 0; i < 7; i++) { g.fillStyle = '#f3dfb6'; g.fillRect(-40 + i * 245 + 30, 480, 150, 260); }
    g.restore();
    g.fillStyle = 'rgba(255,240,215,.18)'; g.fillRect(-200, 455, VW + 400, 2);   // the bench's front edge catching light
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.01, 0.05)})`; g.fillRect(rnd(0, VW), rnd(460, VH), 1.4, 1.4); }   // stone speckle
  }

  // still things on the bench: two dishes of raw texture, a spatula, a notebook, the glass tray
  function paintProps(g) {
    // notebook, back right
    g.save(); g.translate(1230, 478); g.rotate(-0.1);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.filter = 'blur(10px)'; g.fillRect(-6, 10, 330, 170); g.filter = 'none';
    g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 320, 165);
    g.strokeStyle = 'rgba(81,67,90,.35)'; g.lineWidth = 1.2;
    for (let y = 22; y < 160; y += 16) { g.beginPath(); let x = 18; g.moveTo(x, y); while (x < 290 * rnd(0.7, 1)) { x += rnd(6, 14); g.lineTo(x, y + rnd(-2, 2)); } g.stroke(); }
    g.fillStyle = 'rgba(81,67,90,.18)'; g.fillRect(158, 0, 3, 165);
    g.restore();
    dish(g, 1150, 792, 122, 34, 'powder');
    dish(g, 1400, 690, 100, 29, 'crystal');
    // spatula, front right
    g.save(); g.translate(560, 836); g.rotate(0.04);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.filter = 'blur(6px)'; g.fillRect(0, 10, 330, 16); g.filter = 'none';
    const m = g.createLinearGradient(0, -8, 0, 12); m.addColorStop(0, '#f2eff4'); m.addColorStop(0.5, '#9c97a3'); m.addColorStop(1, '#d8d4dc');
    g.fillStyle = m; g.beginPath(); g.roundRect(0, -6, 200, 12, 6); g.fill();
    g.beginPath(); g.ellipse(250, 0, 62, 15, 0, 0, 6.29); g.fill();
    g.restore();
    // the clear glass tray the beaker stands in
    g.save();
    g.fillStyle = 'rgba(0,0,0,.45)'; g.filter = 'blur(18px)'; g.beginPath(); g.ellipse(860, 700, 340, 40, 0, 0, 6.29); g.fill(); g.filter = 'none';
    const tray = [[570, 604], [1150, 604], [1226, 716], [494, 716]];
    g.fillStyle = 'rgba(214,226,240,.06)'; poly(g, tray); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 2; poly(g, tray); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.5; poly(g, [[586, 614], [1136, 614], [1206, 706], [514, 706]]); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(498, 716); g.lineTo(1222, 716); g.stroke();
    g.restore();
  }
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  function dish(g, x, y, rx, ry, kind) {
    g.save();
    g.fillStyle = 'rgba(0,0,0,.4)'; g.filter = 'blur(10px)'; g.beginPath(); g.ellipse(x, y + 12, rx + 8, ry + 6, 0, 0, 6.29); g.fill(); g.filter = 'none';
    g.fillStyle = 'rgba(220,230,240,.07)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill();
    if (kind === 'powder') {                       // a soft mound of fine white powder
      for (let i = 0; i < 2600; i++) {
        const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * 0.8;
        const px = x + Math.cos(a) * rx * d * 0.85, py = y + Math.sin(a) * ry * d * 0.85 - (1 - d) * 16;
        g.fillStyle = `rgba(${248 - d * 30 | 0},${244 - d * 30 | 0},${240 - d * 26 | 0},${rnd(0.5, 0.95)})`; g.fillRect(px, py, rnd(0.8, 2.2), rnd(0.8, 2.2));
      }
    } else {                                       // clear crystals catching the light
      for (let i = 0; i < 120; i++) {
        const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * 0.78, px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d - 4;
        const k = rnd(3, 8); g.fillStyle = `rgba(235,238,245,${rnd(0.35, 0.8)})`;
        g.beginPath(); g.moveTo(px, py - k); g.lineTo(px + k * 0.8, py); g.lineTo(px, py + k * 0.6); g.lineTo(px - k * 0.7, py); g.closePath(); g.fill();
        if (Math.random() < 0.3) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(px - 1, py - k * 0.6, 1.6, 1.6); }
      }
    }
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(x, y - 6, rx - 6, ry - 3, 0, 0, 6.29); g.stroke();
    g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0.3, 1.2); g.stroke();
    g.restore();
  }

  // the beaker, drawn every frame: gel with a moving surface, bubbles, the stirring rod, ripples
  function beaker(g, t) {
    const { x, top, bot, r } = B, e = r * 0.2;
    const L = B.level + Math.sin(t * 1.1) * 1.6;
    // reflection of the beaker in the tray glass
    const rf = g.createLinearGradient(0, bot, 0, bot + 70); rf.addColorStop(0, 'rgba(230,236,245,.10)'); rf.addColorStop(1, 'rgba(230,236,245,0)');
    g.fillStyle = rf; g.fillRect(x - r, bot, r * 2, 70);
    // the back of the rim
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, top, r, e, 0, 3.14, 6.28); g.stroke();
    // the gel: almost clear, a little denser at the walls, so it reads as glass and gel, not water
    g.save(); g.beginPath(); g.moveTo(x - r + 3, L); g.lineTo(x - r + 3, bot); g.ellipse(x, bot, r - 3, e, 0, 3.14, 0, true); g.lineTo(x + r - 3, L); g.closePath(); g.clip();
    const gel = g.createLinearGradient(x - r, 0, x + r, 0);
    gel.addColorStop(0, 'rgba(206,192,229,.26)'); gel.addColorStop(0.25, 'rgba(225,232,245,.08)'); gel.addColorStop(0.75, 'rgba(225,232,245,.08)'); gel.addColorStop(1, 'rgba(203,223,240,.28)');
    g.fillStyle = gel; g.fillRect(x - r, L - e, r * 2, bot - L + e * 2);
    for (const b of bubbles) {                       // slow bubbles held in the gel
      const bx = x + b.x + Math.sin(t * 0.6 + b.w) * 2, by = b.y;
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.9; g.beginPath(); g.arc(bx, by, b.r, 0, 6.29); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(bx - b.r * 0.35, by - b.r * 0.35, b.r * 0.3, 0, 6.29); g.fill();
    }
    g.restore();
    // the gel's surface, with ripples where a drop landed
    g.fillStyle = 'rgba(240,244,250,.10)'; g.beginPath(); g.ellipse(x, L, r - 3, e * 0.9, 0, 0, 6.29); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, L, r - 3, e * 0.9, 0, 0.1, 3.04); g.stroke();
    for (const rp of ripples) { if (rp.r <= 0) continue; g.strokeStyle = `rgba(255,255,255,${(rp.a * 0.6).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(rp.x, L, rp.r, rp.r * 0.2, 0, 0, 6.29); g.stroke(); }
    // the glass rod, turning slowly; under the surface it appears shifted, the way glass in gel does
    const a = t * 0.55, p0 = { x: x + Math.cos(a) * 44, y: bot - 22 + Math.sin(a) * 9 }, p1 = { x: x + 190 + Math.cos(a) * 26, y: top - 130 + Math.sin(a) * 6 };
    const k = (L - p1.y) / (p0.y - p1.y), pc = { x: p1.x + (p0.x - p1.x) * k, y: L };
    rod(g, p1, pc, 1); rod(g, { x: pc.x + 9, y: pc.y }, { x: p0.x + 14, y: p0.y }, 0.7);
    // the glass walls: brighter where the glass is seen edge-on, a long highlight down the left
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(x - r, top); g.lineTo(x - r, bot); g.ellipse(x, bot, r, e, 0, 3.14, 0, true); g.lineTo(x + r, top); g.stroke();
    const hl = g.createLinearGradient(0, top, 0, bot); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.3, 'rgba(255,255,255,.34)'); hl.addColorStop(1, 'rgba(255,255,255,.04)');
    g.fillStyle = hl; g.fillRect(x - r + 13, top + 18, 11, bot - top - 30);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + r - 12, top + 30, 3, bot - top - 60);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(x, top, r, e, 0, 0, 3.14); g.stroke();   // front of the rim
    g.beginPath(); g.moveTo(x - r, top); g.quadraticCurveTo(x - r - 16, top - 6, x - r - 12, top + 8); g.stroke();             // the spout
    // printed graduations
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 13px Archivo, Arial, sans-serif';
    [[250, 360], [200, 430], [150, 500], [100, 570]].forEach(([n, yy]) => {
      g.fillRect(x - r + 34, yy, 26, 1.6); g.fillRect(x - r + 34, yy + 28, 14, 1.2); g.fillText(n, x - r + 66, yy + 5);
    });
  }
  function rod(g, a, b, alpha) {
    g.lineCap = 'round';
    g.strokeStyle = `rgba(230,236,245,${0.22 * alpha})`; g.lineWidth = 11; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${0.8 * alpha})`; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x - 3, a.y); g.lineTo(b.x - 3, b.y); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${0.35 * alpha})`; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x + 4, a.y); g.lineTo(b.x + 4, b.y); g.stroke();
  }
  function pipette(g) {
    if (pip.y < -250 && !pip.falling) return;
    const x = B.x - 30, tip = 250 + pip.y;
    g.save();
    g.fillStyle = 'rgba(225,232,242,.14)'; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x - 3, tip); g.lineTo(x - 8, tip - 60); g.lineTo(x - 8, tip - 120); g.lineTo(x + 8, tip - 120); g.lineTo(x + 8, tip - 60); g.lineTo(x + 3, tip); g.closePath(); g.fill(); g.stroke();
    const bulb = g.createLinearGradient(x - 22, 0, x + 22, 0); bulb.addColorStop(0, '#b597b4'); bulb.addColorStop(0.45, '#987c99'); bulb.addColorStop(1, '#6e5870');
    g.fillStyle = bulb; g.beginPath(); g.roundRect(x - 19, tip - 212, 38, 96, 19); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 11, tip - 200, 5, 64);
    if (pip.drop > 0) { drop(g, x, tip + pip.drop * 6, pip.drop * 6); }
    g.restore();
    if (pip.falling) drop(g, x, pip.falling.y, 6);
  }
  function drop(g, x, y, r) {
    g.fillStyle = 'rgba(235,240,250,.35)'; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y - r * 1.6); g.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); g.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.6); g.fill(); g.stroke();
  }

  function step(dt, t) {
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    for (const b of bubbles) { b.y -= b.v * dt; if (b.y < B.level + 6) Object.assign(b, bubble(false)); }
    for (const m of motes) { m.y -= m.v * dt * 0.3; m.x += Math.sin(t * 0.3 + m.w) * 0.15; if (m.y < 30) { m.y = 460; m.x = rnd(0, VW); } }
    for (const rp of ripples) { rp.r += 34 * dt; rp.a -= 0.45 * dt; }
    while (ripples.length && ripples[0].a <= 0) ripples.shift();
    pip.y += (pip.target - pip.y) * Math.min(1, dt * 2.2);
    if (pip.target === 0 && Math.abs(pip.y) < 4) {
      pip.drop = Math.min(1, pip.drop + dt * 0.8);
      if (pip.drop >= 1 && !pip.falling) { pip.falling = { y: 256, v: 0 }; pip.drop = 0; }
      pip.hold -= dt; if (pip.hold <= 0 && !pip.falling) pip.target = -260;
    }
    if (pip.falling) {
      pip.falling.v += 900 * dt; pip.falling.y += pip.falling.v * dt;
      if (pip.falling.y >= B.level) {
        ripples.push({ x: B.x - 30, r: 4, a: 1 }, { x: B.x - 30, r: -14, a: 1.1 });
        for (let i = 0; i < 5; i++) bubbles.push({ ...bubble(false), x: rnd(-40, -20), y: B.level + rnd(8, 30), v: rnd(2, 5) });
        while (bubbles.length > 40) bubbles.shift();
        pip.falling = null; pip.hold = 0.8;
      }
    }
  }
  function draw(now) {
    const t = (now - t0) / 1000, drift = reduce ? 0 : Math.sin(t * 0.08);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    // the room moves a little less than the bench, so the scene has depth
    ctx.drawImage(back, -mx * 10 * dpr, -my * 6 * dpr);
    ctx.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
    for (const m of motes) { ctx.fillStyle = `rgba(255,236,196,${(0.25 + 0.25 * Math.sin(t + m.w)).toFixed(3)})`; ctx.beginPath(); ctx.arc(m.x - mx * 10, m.y, m.r, 0, 6.29); ctx.fill(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const z = 1 + drift * 0.012;
    ctx.translate(canvas.width / 2 + mx * 8 * dpr, canvas.height / 2 + my * 4 * dpr); ctx.scale(z, z); ctx.translate(-canvas.width / 2, -canvas.height / 2);
    ctx.drawImage(props, 0, 0);
    ctx.transform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
    beaker(ctx, t); pipette(ctx);
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
    step(dt, (now - t0) / 1000); draw(now);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  canvas.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); tmx = (e.clientX - b.left) / b.width - 0.5; tmy = (e.clientY - b.top) / b.height - 0.5; });
  canvas.addEventListener('pointerleave', () => { tmx = tmy = 0; });
  canvas.addEventListener('click', dropNow);

  size(); draw(performance.now());
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas);
  if (reduce) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { frame.last = 0; raf = requestAnimationFrame(frame); } }).observe(canvas);

  // trailer captions; the "drop" beat lets the pipette work
  if (lines) {
    const beats = [...lines.querySelectorAll('[data-beat]')];
    let i = 0;
    const show = () => { beats.forEach((b, n) => b.classList.toggle('is-on', n === i)); if (beats[i].dataset.beat === 'drop') dropNow(); i = (i + 1) % beats.length; };
    show(); setInterval(show, 4200);
  }
}

const c = document.querySelector('canvas.firstbatch');
if (c) mount(c, document.querySelector('.firstbatch__lines'));
