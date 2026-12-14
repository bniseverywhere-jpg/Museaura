// "The eyes.": a pair of sketched eyes, soft and expressive (manga-inspired, human proportions): tapered lash
// lines with a flick at the outer corner, a fine crease, warm brown irises with soft light and two catch-lights,
// a few delicate lashes. When the stage reaches this point the eyes open from closed (the corners stay fixed),
// then the words come in (.is-blinked). On a desktop the irises follow the cursor a little.
// Reduced motion: open eyes and the words at once. Mount: <svg class="eye"> inside .origin__stage.
const stage = document.querySelector('.origin__stage');
const svg = stage?.querySelector('svg.eye');
const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// one eye in its own space (the right one on the page): inner corner A, outer corner B; the lids are cubic curves
const A = [62, 134], B = [352, 112];
const LOW = [[132, 172], [284, 166]];                    // lower lid controls
const OPEN = [[104, 44], [258, 18]];                     // upper lid open: a soft almond, a little lifted at the outer side
const SHUT = [[132, 165], [284, 159]];                   // upper lid closed: resting just above the lower one
const lerp = (a, b, t) => a + (b - a) * t;
const bez = (p0, c1, c2, p1, t) => { const u = 1 - t; return [0, 1].map(k => u*u*u*p0[k] + 3*u*u*t*c1[k] + 3*u*t*t*c2[k] + t*t*t*p1[k]); };
const upper = t => [[lerp(SHUT[0][0], OPEN[0][0], t), lerp(SHUT[0][1], OPEN[0][1], t)], [lerp(SHUT[1][0], OPEN[1][0], t), lerp(SHUT[1][1], OPEN[1][1], t)]];
const f = n => n.toFixed(1);

function eyeMarkup(id) {
  return `
  <defs>
    <radialGradient id="iris${id}" cx="50%" cy="60%" r="58%">
      <stop offset="0" stop-color="#3b2519"/><stop offset=".38" stop-color="#5f3a24"/>
      <stop offset=".75" stop-color="#94643c"/><stop offset=".93" stop-color="#7a5236"/><stop offset="1" stop-color="#4a3226"/>
    </radialGradient>
    <linearGradient id="shade${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a3a4c" stop-opacity=".45"/><stop offset=".45" stop-color="#4a3a4c" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="white${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ddd2dc"/><stop offset=".55" stop-color="#f6f1f2"/><stop offset="1" stop-color="#ebe3e8"/>
    </linearGradient>
    <clipPath id="open${id}"><path class="lidclip"/></clipPath>
  </defs>
  <path class="lidshade" fill="none" stroke="#a28aa6" stroke-width="30" stroke-linecap="round" opacity=".28" filter="url(#soft)"/>
  <path class="undershade" fill="none" stroke="#b39ab0" stroke-width="18" stroke-linecap="round" opacity=".16" filter="url(#soft)"/>
  <g filter="url(#pencil)">
    <path class="crease" fill="none" stroke="#7d6684" stroke-width="1.6" stroke-linecap="round"/>
  </g>
  <g clip-path="url(#open${id})">
    <rect x="40" y="10" width="340" height="190" fill="url(#white${id})"/>
    <path d="M62 134 C 72 126 88 125 100 134 C 88 145 72 143 62 134 Z" fill="#dcaab6" opacity=".55" filter="url(#soft)"/>
    <g class="look" filter="url(#grain)">
      <circle cx="207" cy="122" r="57" fill="url(#iris${id})"/>
      <g stroke-linecap="round">${Array.from({ length: 64 }, (_, i) => {
        const a = i / 64 * 6.283 + (i % 3) * 0.02, r0 = 24 + (i % 4) * 2, r1 = 46 + ((i * 7) % 9);
        const light = i % 2 ? '#d8ad78' : '#2e1c14';
        return `<line x1="${f(207 + Math.cos(a) * r0)}" y1="${f(122 + Math.sin(a) * r0)}" x2="${f(207 + Math.cos(a) * r1)}" y2="${f(122 + Math.sin(a) * r1)}" stroke="${light}" stroke-width="${(0.6 + (i % 3) * 0.3).toFixed(1)}" opacity="${(0.18 + (i % 5) * 0.05).toFixed(2)}"/>`;
      }).join('')}</g>
      <circle cx="207" cy="124" r="24" fill="#22150f" opacity=".95" filter="url(#soft1)"/>
      <ellipse cx="186" cy="103" rx="9" ry="7.5" fill="#fbf8f6" opacity=".9" filter="url(#soft1)"/>
      <circle cx="229" cy="143" r="3.2" fill="#fbf8f6" opacity=".6"/>
    </g>
    <rect x="40" y="10" width="340" height="190" fill="url(#shade${id})"/>
  </g>
  <g filter="url(#pencil)">
    <path class="lower" fill="none" stroke="#8a6f86" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>
    <g class="lowlash" stroke="#6d5670" stroke-width="1" stroke-linecap="round" opacity=".5"></g>
    <path class="lash" fill="#3a2f3f" opacity=".92"/>
    <g class="lashes" fill="#3a2f3f" opacity=".85"></g>
  </g>`;
}

if (stage && svg) {
  svg.setAttribute('viewBox', '0 0 900 240');
  const FILTERS = `<defs>
    <filter id="pencil" x="-10%" y="-30%" width="120%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="1" seed="8" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="5" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 1.1" result="ga"/>
      <feComposite in="SourceGraphic" in2="ga" operator="in"/>
    </filter>
    <filter id="soft" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="soft1"><feGaussianBlur stdDeviation=".8"/></filter>
  </defs>`;
  svg.innerHTML = FILTERS + `<g transform="translate(468 10)">${eyeMarkup('R')}</g><g transform="translate(432 10) scale(-1 1)">${eyeMarkup('L')}</g>`;
  const eyes = [...svg.querySelectorAll(':scope > g')];   // the two eyes (the shared filters sit in the first <defs>)

  const draw = t => {
    const [u1, u2] = upper(t);
    for (const g of eyes) {
      g.querySelector('.lidclip').setAttribute('d', `M${A} C${u1} ${u2} ${B} C${LOW[1]} ${LOW[0]} ${A}Z`);
      // the crease: a fine line above the lid, settling into place as the eye opens
      g.querySelector('.crease').setAttribute('d', `M${f(A[0] + 34)} ${f(A[1] - 26 - 4 * t)} C${f(u1[0] + 10)} ${f(u1[1] - 26)} ${f(u2[0])} ${f(u2[1] - 24)} ${f(B[0] - 22)} ${f(B[1] - 26 * t - 8)}`);
      g.querySelector('.crease').setAttribute('opacity', (0.2 + 0.4 * t).toFixed(2));
      g.querySelector('.lidshade').setAttribute('d', `M${f(A[0] + 20)} ${f(A[1] - 14)} C${f(u1[0])} ${f(u1[1] - 16)} ${f(u2[0])} ${f(u2[1] - 14)} ${f(B[0] - 8)} ${f(B[1] - 14)}`);
      g.querySelector('.undershade').setAttribute('d', `M${f(A[0] + 30)} ${f(A[1] + 18)} C${f(LOW[0][0])} ${f(LOW[0][1] + 16)} ${f(LOW[1][0])} ${f(LOW[1][1] + 14)} ${f(B[0] - 30)} ${f(B[1] + 16)}`);
      g.querySelector('.lower').setAttribute('d', `M${f(A[0] + 10)} ${f(A[1] + 6)} C${LOW[0]} ${LOW[1]} ${f(B[0] - 6)} ${f(B[1] + 6)}`);
      // the lash line: thin at the inner corner, full along the outer half, ending in a lifted flick
      const top = [], bot = [];
      for (let i = 0; i <= 40; i++) {
        const s = i / 40, p = bez(A, u1, u2, B, s), q = bez(A, u1, u2, B, Math.min(1, s + 0.01)), d = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d) || 1;
        const n = [d[1] / L, -d[0] / L], w = 1 + 8 * Math.min(1, Math.max(0, (s - 0.12) / 0.6)) ** 1.2;
        top.push([p[0] + n[0] * w, p[1] + n[1] * w]); bot.push([p[0] - n[0] * 1.2, p[1] - n[1] * 1.2]);
      }
      const flick = [B[0] + 30, B[1] - 20 - 4 * t];
      g.querySelector('.lash').setAttribute('d', `M${top.map(p => p.map(f)).join(' L')} Q${f(B[0] + 14)} ${f(B[1] - 12)} ${flick.map(f)} Q${f(B[0] + 8)} ${f(B[1] - 2)} ${bot.reverse().map(p => p.map(f)).join(' L')}Z`);
      // a few soft lashes along the outer half, curving outwards
      // fine lashes along the lid, longer and fuller towards the outer corner, each curving outwards
      // many fine, uneven pencil lashes along the lid, longer and fuller towards the outer corner
      g.querySelector('.lashes').innerHTML = Array.from({ length: 30 }, (_, k) => {
        const s = 0.22 + 0.76 * (k / 29) + ((k * 37) % 7 - 3) * 0.004;
        const p = bez(A, u1, u2, B, s), q = bez(A, u1, u2, B, Math.min(1, s + 0.01)), d = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d) || 1;
        const n = [d[1] / L, -d[0] / L], tg = [d[0] / L, d[1] / L];
        const len = (8 + 22 * s ** 1.6) * (0.75 + ((k * 53) % 10) / 20) * (0.3 + 0.7 * t), lean = 0.2 + 0.8 * s, w = 0.45 + 0.6 * s;
        const tip = [p[0] + (n[0] + tg[0] * lean) * len, p[1] + (n[1] + tg[1] * lean) * len];
        const c = [p[0] + n[0] * len * 0.75, p[1] + n[1] * len * 0.75];
        return `<path d="M${f(p[0] - tg[0] * w)} ${f(p[1] - tg[1] * w)} Q${c.map(f)} ${tip.map(f)} Q${f(c[0] + tg[0] * w * 1.3)} ${f(c[1] + tg[1] * w * 1.3)} ${f(p[0] + tg[0] * w)} ${f(p[1] + tg[1] * w)}Z"/>`;
      }).join('');
      g.querySelector('.lowlash').innerHTML = t < 0.5 ? '' : [0.5, 0.6, 0.7, 0.79, 0.87, 0.93].map(s => {
        const p = bez([A[0] + 10, A[1] + 6], LOW[0], LOW[1], [B[0] - 6, B[1] + 6], s);
        return `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(p[0] + 3 + 3 * s)}" y2="${f(p[1] + 4 + 6 * s)}"/>`;
      }).join('');
    }
  };

  const look = (x, y) => eyes.forEach((g, i) => g.querySelector('.look').setAttribute('transform', `translate(${f(i ? -x : x)} ${f(y)})`));
  let raf = 0, t0 = 0, opened = false;
  const OPEN_MS = 1500, easeOut = t => 1 - (1 - t) ** 3;
  const run = now => {
    const k = Math.min(1, (now - t0) / OPEN_MS);
    draw(easeOut(k));
    if (k < 1) raf = requestAnimationFrame(run);
    else { raf = 0; opened = true; stage.classList.add('is-blinked'); }
  };
  const sync = () => {
    const on = stage.classList.contains('is-eyes');
    if (on && !raf && !opened) {
      if (reduce) { draw(1); opened = true; stage.classList.add('is-blinked'); }
      else if (getComputedStyle(svg).display === 'none') { opened = true; stage.classList.add('is-blinked'); }
      else { t0 = performance.now() + 250; draw(0); raf = requestAnimationFrame(run); }
    } else if (!on && (opened || raf)) {
      cancelAnimationFrame(raf); raf = 0; opened = false; draw(0); stage.classList.remove('is-blinked');
    }
  };
  new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class'] });
  draw(0); sync();

  if (!reduce && matchMedia('(pointer: fine)').matches) {
    stage.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect();
      look(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2))) * 10, Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height)) * 6);
    }, { passive: true });
    stage.addEventListener('pointerleave', () => look(0, 0));
  }
}
