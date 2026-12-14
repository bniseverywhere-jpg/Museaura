// Scroll-scrubbed moments, all eased so they trail the scroll softly (never mechanical):
//  [data-open]  a rounded card opens out from a smaller window as it scrolls into view (--o: 1 closed -> 0 open),
//                and recedes a little as it scrolls away (--r: 0 -> 1)
//  [data-ink]   a paragraph inks in word by word as it is read (each word .18 -> 1 opacity)
// Reduced motion: everything shows finished.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = t => Math.min(1, Math.max(0, t));
const cards = [...document.querySelectorAll('[data-open]')];
const inks = [...document.querySelectorAll('[data-ink]')];

for (const el of inks) {                       // split into words, keeping the text and spaces as they are
  const parts = el.textContent.split(/(\s+)/);
  el.textContent = '';
  for (const part of parts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) el.append(part);
    else { const w = document.createElement('span'); w.className = 'ink'; w.textContent = part; el.append(w); }
  }
}

if (!reduce) {
  document.documentElement.classList.add('award-js');
  // p for an element: 0 when its top reaches `from` (share of the viewport height), 1 when it reaches `to`
  const span = (el, from, to) => { const t = el.getBoundingClientRect().top / innerHeight; return clamp01((from - t) / (from - to)); };
  const state = new Map();
  let raf = 0;
  const frame = () => {
    raf = 0;
    let moving = false;
    const ease = (el, target) => {
      let cur = state.get(el) ?? target;
      cur += (target - cur) * 0.12;
      if (Math.abs(target - cur) < 0.001) cur = target; else moving = true;
      state.set(el, cur);
      return cur;
    };
    for (const el of cards) {
      const p = ease(el, span(el, 1.0, 0.4)), o = 1 - (1 - (1 - p) ** 3);   // ease-out: opens quickly, settles slowly
      el.style.setProperty('--o', o.toFixed(4));
      // and as it leaves, it recedes a little into the page (smaller, softer) while the next part takes over
      const r = ease(el.firstElementChild ?? el, clamp01((0.5 - el.getBoundingClientRect().bottom / innerHeight) / 0.5));
      el.style.setProperty('--r', r.toFixed(4));
    }
    for (const el of inks) {
      const p = ease(el, span(el, 0.88, 0.42)), words = el.querySelectorAll('.ink'), n = words.length;
      words.forEach((w, i) => { w.style.opacity = (0.18 + 0.82 * clamp01(p * (n + 3) - i)).toFixed(3); });   // ~3 words fading at once
    }
    if (moving) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  wake();
}
