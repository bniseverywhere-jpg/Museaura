// Story moments, all driven by the scroll:
//  [data-words]  a statement is split into words; with [data-reveal] they are spoken in, one after another, at an unhurried pace
//  #noise        the cards of "too much noise" pile up one by one, then the closing line arrives
//  [data-reveal] an element (a list, a struck promise) plays each time it comes into view
// Reduced motion: everything shows at once, nothing moves.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = t => Math.min(1, Math.max(0, t));
const progress = el => { const r = el.getBoundingClientRect(); return clamp01(-r.top / Math.max(1, r.height - innerHeight)); };

// split each statement into word spans, keeping its text and spaces as they are
const statements = [...document.querySelectorAll('[data-words]')];
for (const el of statements) {
  let i = 0;
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const part of n.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) frag.append(part);
        else { const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = part; frag.append(w); }
      }
      n.replaceWith(frag);
    } else walk(n);
  });
  walk(el);
}

// headings rise line by line from behind their own baseline (a mask per word, staggered by the line it sits on)
const masked = [...document.querySelectorAll('h2[data-reveal], .can')];
for (const el of masked) {
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const part of n.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        const m = document.createElement('span'), i = document.createElement('span');
        m.className = 'wm'; i.className = 'wi'; i.textContent = part; m.append(i); frag.append(m);
      }
      n.replaceWith(frag);
    } else walk(n);
  });
  walk(el);
}
const lineUp = () => masked.forEach(el => {             // number the lines as laid out now
  let top = null, line = -1;
  el.querySelectorAll('.wm').forEach(m => { const t = m.offsetTop; if (top === null || t > top + 4) { line++; top = t; } m.style.setProperty('--l', line); });
});
lineUp(); addEventListener('resize', lineUp);
document.fonts?.ready.then(lineUp);

const noise = document.querySelector('#noise');
const cards = [...(noise?.querySelectorAll('.noise__card') ?? [])];
const noiseEnd = noise?.querySelector('.noise__end');

if (!reduce) {
  document.documentElement.classList.add('story-js'); // the hidden starting states apply only when this script runs
  const words = statements.length ? statements[0].closest('section') : null;
  let eased = words ? progress(words) : 0, easing = 0;
  const glide = () => {                                     // the eye scene follows the scroll softly, never jumps
    const p = progress(words);
    eased += (p - eased) * 0.07;
    if (Math.abs(p - eased) < 0.0005) eased = p;
    paintEyes(eased);
    easing = eased === p ? 0 : requestAnimationFrame(glide);
  };
  const paintEyes = p => {
      // past this point the sentence melts away and "The eyes." surfaces on its own time (CSS), never dragged by the wheel;
      // a small gap between on and off so it never flickers at the edge

  };
  const update = () => {
    if (words && !easing) easing = requestAnimationFrame(glide);
    if (words) {
      const p = progress(words), stage = words.querySelector('.origin__stage'), shown = stage.classList.contains('is-eyes');
      if (!shown && p > 0.42) stage.classList.add('is-eyes');
      else if (shown && p < 0.34) stage.classList.remove('is-eyes');
    }
    if (noise) {
      const p = progress(noise);
      cards.forEach((c, i) => {
        const t = clamp01((p - 0.06 - i * 0.16) / 0.12), e = 1 - (1 - t) ** 3;
        c.style.opacity = t.toFixed(3);
        c.style.transform = `translateY(${((1 - e) * 48).toFixed(1)}px)`; // each card rises into its place in the column
      });
      const t = clamp01((p - 0.76) / 0.1);
      noiseEnd.style.opacity = t.toFixed(3);
      noiseEnd.style.transform = `translateY(${((1 - t) * 24).toFixed(1)}px)`;
    }
  };
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  addEventListener('resize', update);
  update();

  // more of the page arrives as it comes into view (the same soft rise as the headings)
  document.querySelectorAll('#texture .skin__copy > p, #texture .skin__facts li, #formula .answers li, #say .saybox > div > p, #say .asks label, #say .field, #join .join p, #join .form')
    .forEach(el => { el.classList.add('rise'); el.dataset.reveal = ''; el.style.setProperty('--d', `${[...el.parentNode.children].indexOf(el) * 0.08}s`); });
  // every arrival plays again whenever it comes back: in as it enters, out once it has fully left
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.intersectionRatio >= 0.3) e.target.classList.add('is-in');
      else if (!e.isIntersecting) e.target.classList.remove('is-in');
    }
  }, { threshold: [0, 0.3] });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
}
