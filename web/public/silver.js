// The silver words change with the scroll, both ways: mauve -> a soft silver shine -> bright silver (and back when scrolling up).
// The cream slides' glass cards wobble a little with the scroll.
const clamp = v => Math.max(0, Math.min(1, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const eyes = document.querySelector('.say--reveal'), origin = document.querySelector('#origin');
const heads = [...document.querySelectorAll('#belief h2 em')];
const wob = [...document.querySelectorAll('#noise, #journey')];
let sEyes = 0, sHeads = heads.map(() => 0), raf = 0, wy = 0;
const tick = () => {
  raf = 0;
  const vh = innerHeight;
  let busy = false;
  if (eyes && origin) {
    const r = origin.getBoundingClientRect(), p = -r.top / (r.height - vh);
    const t = clamp((p - 0.64) / 0.3);
    sEyes += (t - sEyes) * 0.045; if (Math.abs(t - sEyes) > .001) busy = true;
    eyes.style.setProperty('--sp', sEyes.toFixed(4));
  }
  heads.forEach((el, i) => {
    const r = el.getBoundingClientRect(), t = clamp((vh * 0.55 - r.top) / (vh * 0.5));
    sHeads[i] += (t - sHeads[i]) * 0.045; if (Math.abs(t - sHeads[i]) > .001) busy = true;
    el.style.setProperty('--sp', sHeads[i].toFixed(4));
  });
  const y = scrollY;
  wob.forEach((s, i) => {
    s.style.setProperty('--wob', (Math.sin(y / 170 + i) * 7).toFixed(2) + 'px');
    s.style.setProperty('--wsc', (1 + Math.sin(y / 230 + i * 2) * 0.008).toFixed(4));
  });
  if (busy) raf = requestAnimationFrame(tick);
};
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
if (!reduce) { addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); }
else { eyes && eyes.style.setProperty('--sp', 1); heads.forEach(e => e.style.setProperty('--sp', 1)); }
kick();
