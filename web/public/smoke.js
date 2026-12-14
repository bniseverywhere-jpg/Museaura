// Pretty smoke on the lavender paper (the eyes slide, "Eyes don't lie"):
//  - always there: large, soft, irregular wisps drifting and curling slowly across the sheet (domain-warped noise)
//  - more when the cursor moves: it pours fresh smoke that billows, rises and breaks into wisps as it fades
//  - fine crisp glitter twinkles in it (a separate 2D layer, so the sparkle stays sharp)
// WebGL at half resolution, drawn only while the page is on screen. Reduced motion or no WebGL: nothing.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const N = 28;                                         // cursor puffs remembered at once
  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  const FS = `precision mediump float;
uniform vec2 res; uniform float t; uniform float sc; uniform float yo; uniform vec3 pts[${N}]; uniform vec4 var[${N}]; 
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 3; i++){ v += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / res.y;
  vec2 uvf = (gl_FragCoord.xy + vec2(0., yo)) / sc;     // the ambient smoke is one continuous field across both lavender slides
  vec2 q = vec2(fbm(uvf * 1.1 + vec2(0., t * .035)), fbm(uvf * 1.1 + vec2(5.2, -t * .03)));
  vec2 r = vec2(fbm(uvf * 1.5 + 2.2 * q + vec2(1.7, 9.2) + t * .025), fbm(uvf * 1.5 + 2.2 * q + vec2(8.3, 2.8) - t * .02));
  float f = fbm(uvf * 1.3 + 2.4 * r + vec2(0., -t * .02));
  float patch = .55 + .45 * smoothstep(.3, .65, fbm(uvf * .45 + vec2(t * .012, -t * .009) + 3.1));   // comes and goes in places, not everywhere
  float amb = (.04 + .96 * smoothstep(.38, .68, f)) * patch * 1.0;   // always a visible, slowly moving veil      // the smoke that is always there, in wisps
  float c = 0.;
  for (int i = 0; i < ${N}; i++){
    vec3 s = pts[i];
    if (s.z < 0.) continue;
    vec4 v = var[i];                                     // each puff its own drift, size, life and strength
    float age = s.z, rad = (.05 + age * .14) * v.z * 1.4;
    vec2 d = uv - (s.xy + v.xy * age + vec2((r.x - .5) * age * .3, (q.y - .5) * age * .2));
    float w = exp(-dot(d, d) / (rad * rad)) * max(0., 1. - age / (2.2 + v.w)) * (1. - .55 * min(1., age)) * (.5 + .5 * fract(v.w * 7.13));
    c += w;
  }
  c *= smoothstep(-.2, .9, f + .3); // fresh smoke breaks into wisps
  float ct = 1. - exp(-c * 1.2);                       // overlapping puffs soften together, never pile into a bright spot
  float a = clamp(amb * 1.3 + ct * 1.3, 0., .96);
  vec3 col = vec3(.94, .92, .98);                     // soft white only; the glitter carries the sparkle
  gl_FragColor = vec4(col * a, a);
}`;
  const hosts = [document.querySelector('.origin__stage'), document.querySelector('#belief'), document.querySelector('#limits')].filter(Boolean);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const add = (h, cls, after) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); after ? after.after(c) : h.prepend(c); return c; };

  const layers = hosts.map(h => {
    const cv = add(h, 'smoke', h.querySelector('.origin__tint')), gc = add(h, 'smoke-glitter', cv);
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) { cv.remove(); gc.remove(); return null; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); gc.remove(); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const L = { h, cv, gc, gl, g: gc.getContext('2d'), u: { res: gl.getUniformLocation(pr, 'res'), t: gl.getUniformLocation(pr, 't'), sc: gl.getUniformLocation(pr, 'sc'), yo: gl.getUniformLocation(pr, 'yo'), pts: gl.getUniformLocation(pr, 'pts'), var: gl.getUniformLocation(pr, 'var') },
      puffs: [], specks: [], on: false, lost: false, last: null };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L.lost = true; });
    return L;
  }).filter(Boolean);

  const size = L => {
    const r = L.cv.getBoundingClientRect();
    L.cv.width = Math.max(1, Math.round(r.width / 2)); L.cv.height = Math.max(1, Math.round(r.height / 2));
    L.gc.width = Math.max(1, Math.round(r.width * dpr)); L.gc.height = Math.max(1, Math.round(r.height * dpr));
    L.gl.viewport(0, 0, L.cv.width, L.cv.height);
  };
  const buf = new Float32Array(N * 3), vbuf = new Float32Array(N * 4);
  let raf = 0, prev = performance.now();
  const frame = now => {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    let any = false;
    for (const L of layers) {
      if (!L.on || L.lost || !L.cv.offsetParent) continue;
      any = true;
      const { gl, cv } = L, H = cv.height, refH = layers[0].cv.height || H;
      L.puffs = L.puffs.filter(p => (p.age += dt) < 2.2 + p.v[3]);
      buf.fill(-1);
      L.puffs.slice(-N).forEach((p, i) => { buf[i * 3] = p.x / H; buf[i * 3 + 1] = (H - p.y) / H; buf[i * 3 + 2] = p.age; vbuf.set(p.v, i * 4); });
      gl.uniform2f(L.u.res, cv.width, H); gl.uniform1f(L.u.t, now / 1000 * 1.8); gl.uniform1f(L.u.sc, refH); gl.uniform1f(L.u.yo, L.h.id === 'belief' ? -H : 0); gl.uniform3fv(L.u.pts, buf); gl.uniform4fv(L.u.var, vbuf); 
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // glitter: a few always, more along the cursor's trail
      const g = L.g, W = L.gc.width, GH = L.gc.height, vh = Math.min(innerHeight, L.h.getBoundingClientRect().bottom);
      if (Math.random() < dt * 14) { const top = Math.max(0, -L.h.getBoundingClientRect().top); L.specks.push({ x: Math.random() * W / dpr, y: top + Math.random() * vh, vx: (Math.random() - .5) * 8, vy: -4 - Math.random() * 6, r: 1 + Math.random() * 1.2, age: 0, life: 2 + Math.random() * 2, seed: Math.random() * 6.3 }); }
      g.clearRect(0, 0, W, GH);
      L.specks = L.specks.filter(q => (q.age += dt) < q.life);
      for (const q of L.specks) {
        q.x += q.vx * dt; q.y += q.vy * dt;
        const k = q.age / q.life, a = Math.sin(Math.PI * k) * (0.55 + 0.45 * Math.sin(q.age * 12 + q.seed));
        if (q.ring) { const x = q.x * dpr, y = q.y * dpr, r = q.r * dpr; g.strokeStyle = `rgba(255,255,255,${(a * .9).toFixed(3)})`; g.lineWidth = dpr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke();
        g.fillStyle = `rgba(255,255,255,${(a * .7).toFixed(3)})`; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .2, 0, 6.283); g.fill(); continue; }
      if (q.star) { const x = q.x * dpr, y = q.y * dpr, r = q.r * dpr * 3; g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.lineWidth = dpr; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); continue; }
      g.fillStyle = `rgba(255,255,255,${(a * .6).toFixed(3)})`; g.beginPath(); g.arc(q.x * dpr, q.y * dpr, q.r * 2.2 * dpr, 0, 6.283); g.fill();
        g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.beginPath(); g.arc(q.x * dpr, q.y * dpr, q.r * dpr, 0, 6.283); g.fill();   // pure white point sparkle, like the first slide
        if (q.r > .9) { g.fillStyle = `rgba(255,255,255,${(a * .22).toFixed(3)})`; g.beginPath(); g.arc(q.x * dpr, q.y * dpr, q.r * 3.2 * dpr, 0, 6.283); g.fill(); }
      }
    }
    if (any) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); } };

  const io = new IntersectionObserver(es => { for (const e of es) { const L = layers.find(l => l.h === e.target); if (L) L.on = e.isIntersecting; } wake(); });
  for (const L of layers) {
    size(L); addEventListener('resize', () => size(L)); io.observe(L.h);
    const stir = e => {
      const r = L.cv.getBoundingClientRect(), x = (e.clientX - r.left) / 2, y = (e.clientY - r.top) / 2;
      if (L.last && Math.hypot(x - L.last[0], y - L.last[1]) < 3 + Math.random() * 9) return;   // puffs at uneven spacing
      L.last = [x, y];
      const R = () => Math.random() - .5;
      L.puffs.push({ x: x + R() * 24, y: y + R() * 24, age: 0, v: [R() * .12, .02 + Math.random() * .08, .5 + Math.random() * 1.1, Math.random() * 1.8] });
      if (Math.random() < .8) L.specks.push({ x: x * 2 + (Math.random() - .5) * 40, y: y * 2 + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 16, vy: -8 - Math.random() * 10, r: 1 + Math.random() * 1.4, age: 0, life: 1.5 + Math.random() * 1.5, seed: Math.random() * 6.3 });
      wake();
    };
    L.h.addEventListener('pointermove', stir, { passive: true });
    // touch: a finger sliding (even while scrolling, when pointer events are cancelled) stirs the smoke too
    L.h.addEventListener('touchstart', () => { L.last = null; }, { passive: true });
    L.h.addEventListener('touchmove', e => { for (const t of e.touches) stir(t); }, { passive: true });
    L.h.addEventListener('pointerleave', () => { L.last = null; });
  }
  // the eyes slide keeps its smoke hidden until the page has turned lavender (CSS); start drawing when it does
  const stage = document.querySelector('.origin__stage');
  if (stage) new MutationObserver(wake).observe(stage, { attributes: true, attributeFilter: ['class'] });
}
