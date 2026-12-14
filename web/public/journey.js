// The journey: a pinned column of words beside the photographs of the first batch. The photographs stand
// one under another in a strip; the strip slides up with the scroll and rests on each photograph in turn,
// moving only around each change, always tied to the scroll (so a fast scroll is simply a faster slide).
// An eased copy of the scroll smooths every wheel step. A small pill in the corner says what it is.
// Reduced motion: the first photograph and the chapters stacked (.is-static).
const section = document.querySelector('#journey');
const chapters = [...(section?.querySelectorAll('.chapter') ?? [])];
const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));

// where each next photograph slides in (scroll progress through the section):
// gloves → apparatus → beakers → ingredients → the gel → the tubes
const CUTS = [0.135, 0.27, 0.40, 0.58, 0.76];
const MOVE = 0.09;   // how much scroll one slide takes; the rest of each stretch rests on a whole photograph

if (section) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) section.classList.add('is-static');
  else {
    section.classList.add('is-live');
    const view = section.querySelector('.journey__view'), track = section.querySelector('.journey__track'), imgs = [...track.querySelectorAll('img')];
    const p01 = () => { const r = section.getBoundingClientRect(); return clamp01(-r.top / Math.max(1, r.height - innerHeight)); };
    const at = p => CUTS.reduce((n, c) => n + ease(clamp01((p - (c - MOVE / 2)) / MOVE)), 0);   // 0..5, whole at rest

    let shown = p01(), raf = 0;
    const paint = p => {
      for (const c of chapters) {
        const a = +c.dataset.from, b = +c.dataset.to;
        const o = ease(clamp01((p - a) / 0.07)) * (b >= 1 ? 1 : 1 - ease(clamp01((p - (b - 0.07)) / 0.07)));
        c.style.opacity = o.toFixed(3);
        c.style.transform = `translateY(${((1 - o) * 18).toFixed(1)}px)`;
        c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      }
      const n = at(p), pitch = view.offsetHeight + 12;      // one photograph plus the gap
      track.style.transform = `translate3d(0, ${(-n * pitch).toFixed(1)}px, 0)`;
      // slow parallax: inside its frame, each photograph drifts a little against the scroll, so it feels deeper
      // (each photograph is on screen between two cuts; across that stretch it drifts from +5% to -5%)
      imgs.forEach((im, i) => {
        const a = i ? CUTS[i - 1] : 0, b = CUTS[i] ?? 1, t = Math.max(-1, Math.min(1, (p - (a + b) / 2) / ((b - a) / 2)));
        im.style.translate = `0 ${(-t * 5).toFixed(2)}%`;
      });
    };
    const glide = () => {
      const p = p01();
      shown += (p - shown) * 0.14;
      if (Math.abs(p - shown) < 0.0002) shown = p;
      paint(shown);
      raf = shown === p ? 0 : requestAnimationFrame(glide);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(glide); }, { passive: true });
    addEventListener('resize', () => paint(shown));
    paint(shown);
  }
}
