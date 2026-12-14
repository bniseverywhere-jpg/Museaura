// The lavender paper crumples only while the cursor moves: the folds show in a soft circle around it
// (stronger the faster it moves), then smooth out again.
// Each host (.origin__crumple's stage, #belief) gets a .crumple-live layer; --mx/--my place it, --k is its strength.
// Reduced motion: nothing reacts.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const hosts = [document.querySelector('.origin__stage'), document.querySelector('#belief')].filter(Boolean);
  const live = hosts.map(h => { const d = document.createElement('div'); d.className = 'crumple-live'; d.setAttribute('aria-hidden', 'true'); const t = h.querySelector('.origin__tint'); t ? t.after(d) : h.prepend(d); return { h, d, k: 0, last: null }; });
  let raf = 0;
  const tick = () => {
    raf = 0;
    for (const L of live) {
      L.k *= 0.95;                                       // settle back to smooth paper
      if (L.k < 0.005) L.k = 0;
      L.d.style.setProperty('--k', L.k.toFixed(3));
      if (L.k) raf = raf || requestAnimationFrame(tick);
    }
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  for (const L of live) {
    L.h.addEventListener('pointermove', e => {
      const r = L.h.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      L.d.style.setProperty('--mx', `${x.toFixed(0)}px`); L.d.style.setProperty('--my', `${y.toFixed(0)}px`); L.d.style.setProperty('--rad', '380px');
      if (L.last) L.k = Math.min(1, L.k + Math.hypot(x - L.last[0], y - L.last[1]) * 0.02);
      L.last = [x, y]; wake();
    }, { passive: true });
    L.h.addEventListener('pointerleave', () => { L.last = null; });
  }

}
