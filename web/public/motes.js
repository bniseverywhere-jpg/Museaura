// Tiny things in the air: a field of small specks in the palette (pearl, lavender, blue, blush, champagne)
// drifting slowly over a section. The pointer or a finger pushes them aside; the nearest ones glint;
// they drift back to where they were. At rest the whole field rises slowly, like bubbles; moving the pointer
// over it brings out more specks around it, which fade away again. Moving swirls them gently around the pointer; a click or tap sends a soft
// ring through them; scrolling stirs the field a little. Mount: <canvas class="motes"> as a child of the section's stage.
// Reduced motion: the specks are drawn once and stay still.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// pearly: mostly white and pale tints, so the specks read as light, never as dust
const COLOURS = ['255,255,255', '255,253,248', '255,255,255', '226,216,242', '222,236,248', '242,222,230', '246,236,214'];

function mount(canvas) {
  const ctx = canvas.getContext('2d'), host = canvas.parentElement;
  let w = 0, h = 0, dpr = 1, motes = [], pointer = null, raf = 0, visible = false, rings = [], stir = 0, lastY = scrollY;

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const count = Math.round(Math.min(220, (w * h) / 6500));
    motes = Array.from({ length: count }, () => {
      const x = Math.random() * w, y = Math.random() * h;
      return { x, y, hx: x, hy: y, vx: 0, vy: 0, r: 0.8 + Math.random() ** 2 * 2.6, c: COLOURS[(Math.random() * COLOURS.length) | 0],
        a: 0.55 + Math.random() * 0.45, ph: Math.random() * 6.28, sp: 0.2 + Math.random() * 0.5, glint: 0, life: -1 };
    });
  }
  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      if (!reduce) {
        // each speck sways around its home, is pushed by the pointer, and springs back
        m.hy -= 0.12 * m.sp; if (m.hy < -10) { m.hy += h + 20; m.y += h + 20; }   // a slow rise, wrapping round
        const tx = m.hx + Math.sin(time * 0.0003 * m.sp + m.ph) * 14, ty = m.hy + Math.cos(time * 0.00024 * m.sp + m.ph) * 10;
        m.vx += (tx - m.x) * 0.004; m.vy += (ty - m.y) * 0.004;
        if (pointer) {
          const dx = m.x - pointer.x, dy = m.y - pointer.y, d2 = dx * dx + dy * dy;
          if (d2 < 150 * 150) {
            const d = Math.sqrt(d2) || 1, f = (1 - d / 150);
            m.vx += (dx / d) * f * 1.2 - (dy / d) * f * 0.9;    // pushed aside and turned, so they swirl around the pointer
            m.vy += (dy / d) * f * 1.2 + (dx / d) * f * 0.9;
            m.glint = Math.max(m.glint, f * 1.2);
          }
        }
        for (const ring of rings) {                               // a soft ring passing through nudges and lights them
          const dx = m.x - ring.x, dy = m.y - ring.y, d = Math.hypot(dx, dy) || 1, off = Math.abs(d - ring.r);
          if (off < 26) { const f = (1 - off / 26) * ring.s * 2.2; m.vx += (dx / d) * f; m.vy += (dy / d) * f; m.glint = Math.max(m.glint, ring.s); }
        }
        m.vy += stir * m.sp * 0.06;
        m.vx *= 0.9; m.vy *= 0.9; m.x += m.vx; m.y += m.vy;
        m.glint *= 0.96;
        if (m.life > 0) m.life -= 0.006;
      }
      if (m.life > -1 && m.life <= 0) continue;   // a speck the pointer brought out has faded
      const tw = (0.75 + 0.25 * Math.sin(time * 0.002 * m.sp + m.ph)) * (m.life > -1 ? Math.min(1, m.life * 3) : 1);
      const r = m.r * (1 + m.glint * 0.8);
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 2.6);
      g.addColorStop(0, `rgba(${m.c},${Math.min(1, m.a * tw + m.glint * 0.5)})`);
      g.addColorStop(0.4, `rgba(${m.c},${(m.a * tw * 0.7).toFixed(3)})`);
      g.addColorStop(0.62, `rgba(152,124,153,${(0.16 * tw).toFixed(3)})`);   // a faint mauve edge, so a pearl shows on pale ground
      g.addColorStop(1, 'rgba(152,124,153,0)');
      ctx.fillStyle = g; ctx.fillRect(m.x - r * 2.6, m.y - r * 2.6, r * 5.2, r * 5.2);
      if (m.glint > 0.3) { ctx.fillStyle = `rgba(255,255,255,${(m.glint * 0.8).toFixed(3)})`; ctx.beginPath(); ctx.arc(m.x, m.y, r * 0.6, 0, 6.29); ctx.fill(); }
    }
  }
  function frame(time) {
    const y = scrollY; stir = stir * 0.9 + Math.max(-30, Math.min(30, y - lastY)) * 0.1; lastY = y;   // scrolling stirs them
    for (const ring of rings) { ring.r += 7; ring.s *= 0.965; }
    rings = rings.filter(ring => ring.s > 0.05);
    motes = motes.filter(m => m.life === -1 || m.life > 0);
    draw(time);
    for (const ring of rings) {                                  // the ring itself, barely there
      ctx.strokeStyle = `rgba(255,255,255,${(ring.s * 0.35).toFixed(3)})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, 6.29); ctx.stroke();
    }
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  const at = (cx, cy) => {
    const b = canvas.getBoundingClientRect(), p = { x: cx - b.left, y: cy - b.top };
    const moved = pointer ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : 0;
    pointer = p;
    if (reduce || moved < 4 || motes.length > 320 || Math.random() > 0.5) return;
    const a = Math.random() * 6.28, d = 20 + Math.random() * 60, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    motes.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r: 0.8 + Math.random() ** 2 * 2.2, c: COLOURS[(Math.random() * COLOURS.length) | 0],
      a: 0.6 + Math.random() * 0.4, ph: Math.random() * 6.28, sp: 0.3 + Math.random() * 0.5, glint: 0.6, life: 1 });
  };
  host.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') at(e.clientX, e.clientY); }, { passive: true });
  host.addEventListener('pointerleave', () => { pointer = null; });
  host.addEventListener('pointerdown', e => {
    if (reduce || e.target.closest('a, button, input, textarea, label')) return;
    const b = canvas.getBoundingClientRect(); rings.push({ x: e.clientX - b.left, y: e.clientY - b.top, r: 4, s: 1 });
  }, { passive: true });
  host.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) at(t.clientX, t.clientY); }, { passive: true });
  host.addEventListener('touchend', () => { pointer = null; }, { passive: true });

  build(); draw(0);
  new ResizeObserver(() => { build(); draw(performance.now()); }).observe(canvas);
  if (reduce) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
}

document.querySelectorAll('canvas.motes').forEach(mount);
