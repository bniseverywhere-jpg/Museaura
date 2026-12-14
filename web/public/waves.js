// On the lavender paper (the eyes slide, "Eyes don't lie"), a moving cursor leaves a trail of soft, pretty smoke:
// whitish wisps (now and then a breath of pink or blue) that curl, rise and thin out, with a few fine glitter specks
// twinkling inside them. Still cursor, still paper. Smoke is drawn at half resolution and blurred by CSS (soft),
// glitter at full resolution (crisp). Reduced motion: off.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const hosts = [document.querySelector('.origin__stage'), document.querySelector('#belief')].filter(Boolean);
  const TINTS = ['255,255,255', '255,255,255', '255,255,255', '246,232,240', '232,241,250'];
  const make = (h, cls, after) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); after ? after.after(c) : h.prepend(c); return c; };
  const all = hosts.map(h => {
    const smoke = make(h, 'smoke', h.querySelector('.origin__tint'));
    const glit = make(h, 'smoke-glitter', smoke);
    return { h, smoke, glit, s: smoke.getContext('2d'), g: glit.getContext('2d'), puffs: [], specks: [] };
  });
  const dpr = Math.min(2, devicePixelRatio || 1);
  const size = W => {
    const r = W.smoke.getBoundingClientRect();
    W.smoke.width = Math.max(1, r.width / 2); W.smoke.height = Math.max(1, r.height / 2);
    W.glit.width = Math.max(1, r.width * dpr); W.glit.height = Math.max(1, r.height * dpr);
  };
  let raf = 0, prev = performance.now();
  const frame = now => {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    for (const W of all) {
      const { s, g } = W;
      s.clearRect(0, 0, W.smoke.width, W.smoke.height);
      g.clearRect(0, 0, W.glit.width, W.glit.height);
      W.puffs = W.puffs.filter(p => (p.age += dt) < p.life);
      for (const p of W.puffs) {
        const k = p.age / p.life;
        p.vx += Math.sin(p.y * 0.035 + now * 0.0012 + p.seed) * 9 * dt;      // a slow curl
        p.vy -= 10 * dt;                                                      // smoke rises
        p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const r = p.r0 + p.grow * (1 - (1 - k) ** 2), a = p.a * Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.08)) * (1 - k);
        const grad = s.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        grad.addColorStop(0, `rgba(${p.tint},${a.toFixed(3)})`); grad.addColorStop(1, `rgba(${p.tint},0)`);
        s.fillStyle = grad; s.beginPath(); s.arc(p.x, p.y, r, 0, 6.283); s.fill();
      }
      W.specks = W.specks.filter(q => (q.age += dt) < q.life);
      for (const q of W.specks) {
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 6 * dt;
        const k = q.age / q.life, tw = 0.55 + 0.45 * Math.sin(q.age * 14 + q.seed), a = (1 - k) * tw;
        g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        g.beginPath(); g.arc(q.x * dpr, q.y * dpr, q.r * dpr, 0, 6.283); g.fill();
        if (q.r > 0.9) { g.fillStyle = `rgba(255,255,255,${(a * 0.25).toFixed(3)})`; g.beginPath(); g.arc(q.x * dpr, q.y * dpr, q.r * 3 * dpr, 0, 6.283); g.fill(); }
      }
      if (W.puffs.length || W.specks.length) raf = raf || requestAnimationFrame(frame);
    }
  };
  for (const W of all) {
    size(W);
    addEventListener('resize', () => size(W));
    let px = null, py = null, pt = 0;
    W.h.addEventListener('pointermove', e => {
      const r = W.smoke.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
      if (px === null) { px = x; py = y; pt = now; return; }
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy), dtm = Math.max(16, now - pt) / 1000;
      if (d < 3) return;
      const steps = Math.min(4, Math.ceil(d / 18));
      for (let i = 1; i <= steps; i++) {                // fill the path so the trail is continuous, not dotted
        const fx = px + dx * i / steps, fy = py + dy * i / steps;
        W.puffs.push({ x: fx / 2, y: fy / 2, vx: dx / dtm * 0.04 + (Math.random() - 0.5) * 8, vy: dy / dtm * 0.04 - 4,
          r0: 6 + Math.random() * 6, grow: 34 + Math.random() * 30, a: 0.16 + Math.min(0.12, d / 400), age: 0,
          life: 2.2 + Math.random() * 1.4, seed: Math.random() * 6.3, tint: TINTS[(Math.random() * TINTS.length) | 0] });
      }
      if (Math.random() < 0.7) W.specks.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10, r: 0.5 + Math.random() * 0.9, age: 0, life: 1.4 + Math.random() * 1.4, seed: Math.random() * 6.3 });
      if (W.puffs.length > 160) W.puffs.splice(0, W.puffs.length - 160);
      px = x; py = y; pt = now;
      if (!raf) { prev = now; raf = requestAnimationFrame(frame); }
    }, { passive: true });
    W.h.addEventListener('pointerleave', () => { px = py = null; });
  }
}
