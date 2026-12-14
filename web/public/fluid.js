// The marble: a pour of the brand's nine colours, mostly milky white with soft tints carrying the
// flow and rare deep accents, each band brushed with fine fibres and parted from the next by a thin
// vein (milk on the light surface, champagne gold on the dark). A small fluid simulation keeps the
// whole pour moving on a slow current; the pointer drags it into swirls and leaves a little colour
// and a trail of glitter in the ink. The pour heals slowly back toward its bands, so it never muddies.
// Mount: <canvas class="surface" data-surface="light|dark">. Reduced motion: the still pour.
// No half-float textures (old or low-end GPUs): falls back to surface.js.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VERT = `attribute vec2 p; varying vec2 uv, L, R, T, B; uniform vec2 tx;
void main(){ uv=p*.5+.5; L=uv-vec2(tx.x,0.); R=uv+vec2(tx.x,0.); T=uv+vec2(0.,tx.y); B=uv-vec2(0.,tx.y); gl_Position=vec4(p,0.,1.); }`;
const HEAD = 'precision highp float; varying vec2 uv, L, R, T, B;\n';
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.1,-1.1,1.6)*p+vec2(3.1,7.7);a*=.5;}return s;}\n`;
// the client's nine colours (MILK is faded white lifted a step, for the brightest veins of the pour)
const PAL = `const vec3 LAV=vec3(.808,.753,.898), MAUVE=vec3(.596,.486,.6), BLUE=vec3(.796,.875,.941), OLIVE=vec3(.82,.847,.71),
 PINK=vec3(.867,.741,.788), WHITE=vec3(.973,.961,.937), INK=vec3(.204,.188,.224), CHAMP=vec3(.91,.839,.718), DMAUVE=vec3(.318,.263,.353),
 MILK=vec3(.99,.984,.978);\n`;
// the cursor's paint, cycled one colour per stroke
const STROKES = {
  light: [[.808, .753, .898], [.867, .741, .788], [.796, .875, .941], [.596, .486, .6]], // no champagne or olive: they build up into a yellow wash
  dark: [[.808, .753, .898], [.867, .741, .788], [.91, .839, .718], [.596, .486, .6]],
};

const FS = {
  pour: HEAD + NOISE + PAL + `uniform float dark, aspect;
// weighted: on light, whites ~44%, tints carry the flow, mauves are rare accents; on dark, the reverse
vec3 inkAt(float k){
  if(dark<.5) return k<.30?WHITE: k<.45?MILK: k<.61?LAV: k<.73?BLUE: k<.85?PINK: k<.87?OLIVE: k<.9?CHAMP: k<.97?MAUVE: DMAUVE; // olive and champagne only as rare veins
  return k<.30?INK: k<.50?DMAUVE: k<.63?MAUVE*.88: k<.73?LAV*.6: k<.81?PINK*.55: k<.88?BLUE*.42: k<.95?CHAMP*.5: WHITE*.7;
}
void main(){
  vec2 p=(uv-.5)*vec2(aspect,1.)*2.2;
  vec2 dir=normalize(vec2(.26,.97)), perp=vec2(-dir.y,dir.x);
  float al=dot(p,dir), ac=dot(p,perp);
  // bands follow a broad sway along their length, with a finer warp on top
  vec2 w=vec2(fbm(vec2(al*.35,ac*.7)), fbm(vec2(al*.35,ac*.7)+vec2(4.1,2.7)));
  float x=ac*1.6+(w.x-.5)*1.9+(fbm(vec2(al*.8,ac*2.)+w*2.)-.5)*.8;
  float k=x*5.2, id=floor(k), s=fract(k);
  vec3 a=inkAt(h(vec2(id,2.3))), b=inkAt(h(vec2(id+1.,2.3)));
  float fib=n(vec2(k*9.,al*.9));                                     // a soft brush unevenness along the band
  vec3 c=a*(.975+.045*fib);
  c=mix(c,b,smoothstep(.55,1.,s)*.45);                              // each band bleeds into the next
  float wv=.014+.03*n(vec2(id*2.7,al*2.2));                           // the vein between bands, uneven
  float vein=1.-smoothstep(0.,wv*1.6,s)*smoothstep(1.,1.-wv,s);
  vec3 veinCol = dark<.5 ? MILK : mix(CHAMP, vec3(.78,.62,.36), .5)*.85;
  c=mix(c, dark<.5?WHITE:INK, .14);                                   // a milky veil keeps the inks quiet
  gl_FragColor=vec4(mix(c, veinCol, vein*(dark<.5?.6:.7)), 0.);
}`,
  advect: HEAD + `uniform sampler2D vel, src; uniform vec2 vtx; uniform float dt, keep;
void main(){ vec2 c=uv-dt*texture2D(vel,uv).xy*vtx; gl_FragColor=vec4(keep*texture2D(src,c).xy,0.,1.); }`,
  advectDye: HEAD + `uniform sampler2D vel, src, base; uniform vec2 vtx; uniform float dt, heal, fade;
void main(){ vec2 c=uv-dt*texture2D(vel,uv).xy*vtx; vec4 d=texture2D(src,c);
  gl_FragColor=vec4(mix(d.rgb, texture2D(base,uv).rgb, heal), d.a*fade); }`,
  splatVel: HEAD + `uniform sampler2D t; uniform vec2 pt, f; uniform float r, aspect;
void main(){ vec2 d=uv-pt; d.x*=aspect; gl_FragColor=vec4(texture2D(t,uv).xy+exp(-dot(d,d)/r)*f,0.,1.); }`,
  // the cursor tints the ink a little and lifts glitter into it
  splatDye: HEAD + `uniform sampler2D t; uniform vec2 pt; uniform vec3 col; uniform float r, aspect, amt, lift;
void main(){ vec2 d=uv-pt; d.x*=aspect; float k=exp(-dot(d,d)/r); vec4 o=texture2D(t,uv);
  gl_FragColor=vec4(mix(o.rgb,col,k*amt), o.a+k*lift); }`,
  curl: HEAD + `uniform sampler2D v;
void main(){ gl_FragColor=vec4(.5*(texture2D(v,R).y-texture2D(v,L).y-texture2D(v,T).x+texture2D(v,B).x),0.,0.,1.); }`,
  // vorticity keeps the swirls; a slow current everywhere keeps the whole pour alive
  vort: HEAD + `uniform sampler2D v, c; uniform float k, dt, time, amb;
void main(){ float l=texture2D(c,L).x, r=texture2D(c,R).x, t=texture2D(c,T).x, b=texture2D(c,B).x, m=texture2D(c,uv).x;
  vec2 f=.5*vec2(abs(t)-abs(b), abs(r)-abs(l)); f/=length(f)+1e-4; f*=k*m; f.y*=-1.;
  vec2 a=vec2(sin(uv.y*5.3+time*.19)+.55*sin(uv.x*3.1-time*.11), cos(uv.x*4.7+time*.16)+.55*cos(uv.y*3.9-time*.23));
  gl_FragColor=vec4(clamp(texture2D(v,uv).xy+(f+a*amb)*dt, -800., 800.),0.,1.); }`,
  div: HEAD + `uniform sampler2D v;
void main(){ vec2 C=texture2D(v,uv).xy; float l=texture2D(v,L).x, r=texture2D(v,R).x, t=texture2D(v,T).y, b=texture2D(v,B).y;
  if(L.x<0.) l=-C.x; if(R.x>1.) r=-C.x; if(T.y>1.) t=-C.y; if(B.y<0.) b=-C.y;     // walls at the edges
  gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.); }`,
  scale: HEAD + `uniform sampler2D t; uniform float k; void main(){ gl_FragColor=k*texture2D(t,uv); }`,
  press: HEAD + `uniform sampler2D p, d;
void main(){ gl_FragColor=vec4((texture2D(p,L).x+texture2D(p,R).x+texture2D(p,B).x+texture2D(p,T).x-texture2D(d,uv).x)*.25,0.,0.,1.); }`,
  grad: HEAD + `uniform sampler2D p, v;
void main(){ vec2 g=.5*vec2(texture2D(p,R).x-texture2D(p,L).x, texture2D(p,T).x-texture2D(p,B).x); gl_FragColor=vec4(texture2D(v,uv).xy-g,0.,1.); }`,
  // satin light across the folds, paper (or film) grain, and the glitter the cursor lifted
  show: HEAD + NOISE + `uniform sampler2D dye; uniform float dark, time, px; uniform vec2 dtx, ptr;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float hq(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } // no sine: no diagonal rows at large coordinates
void main(){
  vec4 d=texture2D(dye,uv); vec3 c=d.rgb;
  float lx=lum(texture2D(dye,uv+vec2(dtx.x,0.)).rgb)-lum(texture2D(dye,uv-vec2(dtx.x,0.)).rgb);
  float ly=lum(texture2D(dye,uv+vec2(0.,dtx.y)).rgb)-lum(texture2D(dye,uv-vec2(0.,dtx.y)).rgb);
  vec3 nrm=normalize(vec3(-lx*2.6,-ly*2.6,1.));
  float lit=dot(nrm, normalize(vec3(-.45,.6,.66)));
  c*=.955+.07*lit;                                                   // soft satin, no gloss
  c+=(hq(floor(gl_FragCoord.xy/px))-.5)*(dark<.5?.028:.05);          // grain, one CSS pixel
  // glitter: each flake is a tiny mirror at its own tilt, so it flashes when the light (the pointer) lines up
  // with it; moving the pointer sweeps the flashes across the flakes. Silver on light, champagne gold on dark.
  // fine dust: a flake is about one pixel
  vec2 g=gl_FragCoord.xy/(3.*px), cell=floor(g), f=fract(g)-.5-(vec2(hq(cell+7.7),hq(cell+3.1))-.5)*.5; float rnd=hq(cell), ln=length(f); // scattered, never a grid
  float tilt=hq(cell+31.7);
  float facing=pow(.5+.5*cos(6.2832*(tilt+dot(uv-ptr,vec2(2.3,1.7))+time*.04)), 16.);
  float tw=pow(.5+.5*sin(time*(1.5+2.5*hq(cell+2.2))+rnd*60.), 8.);           // each flake twinkles on its own beat
  // a light dusting everywhere that twinkles by itself, and more where the cursor has stirred the ink
  float on=max(step(.972,rnd)*.75, step(.93,rnd)*min(d.a,1.));
  float core=smoothstep(.3,.12,ln);                                             // a hard, pin-point flake
  float spark=max(facing, tw*.7);
  float cross_=(smoothstep(.07,0.,abs(f.x))+smoothstep(.07,0.,abs(f.y)))*smoothstep(.5,.1,ln)*step(.55,spark)*step(.9,hq(cell+5.3));
  float rest=0.;                                                   // off-angle a flake nearly vanishes, as real foil does
  vec3 hue=.5+.5*cos(6.2832*(tilt+vec3(0.,.33,.67)));
  vec3 glint = dark<.5 ? mix(vec3(.96,.97,1.), hue, .1) : mix(vec3(1.,.85,.52), hue, .08);   // silver on light, gold on dark
  float a_=clamp(on*(core*(rest+spark*2.)+cross_*spark), 0., 1.);
  c+=on*core*spark*(dark<.5?.18:.14);
  c=mix(c, c*(dark<.5?.8:.7), clamp(on*(smoothstep(.45,.3,ln)-core)*spark*.8,0.,1.));   // a shadowed rim, so silver reads on cream
  c=mix(c, glint, a_);
  gl_FragColor=vec4(c,1.);
}`,
};

function mount(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, depth: false, stencil: false, antialias: false });
  if (!gl) throw new Error('no webgl');
  const hf = gl.getExtension('OES_texture_half_float');
  if (!hf || !gl.getExtension('OES_texture_half_float_linear')) throw new Error('no half float');
  const TYPE = hf.HALF_FLOAT_OES, mode = canvas.dataset.surface === 'dark' ? 'dark' : 'light', dark = mode === 'dark' ? 1 : 0;

  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const P = {};
  for (const [name, src] of Object.entries(FS)) {
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, src));
    gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const u = {}; const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) { const nm = gl.getActiveUniform(prog, i).name; u[nm] = gl.getUniformLocation(prog, nm); }
    P[name] = { prog, u };
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function target(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, TYPE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('half float not renderable');
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  const pair = (w, h) => { let a = target(w, h), b = target(w, h); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; } }; };

  // run one program into a target; tex: { uniformName: target } bound to units 0..n
  function run(name, out, tex = {}, set = {}) {
    const { prog, u } = P[name]; gl.useProgram(prog);
    let unit = 0;
    for (const [k, t] of Object.entries(tex)) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u[k], unit++); }
    for (const [k, v] of Object.entries(set)) { if (!u[k]) continue; Array.isArray(v) ? gl[`uniform${v.length}f`](u[k], ...v) : gl.uniform1f(u[k], v); }
    const w = out ? out.w : canvas.width, h = out ? out.h : canvas.height;
    if (u.tx) gl.uniform2f(u.tx, 1 / w, 1 / h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let vel, dye, base, pres, divT, curlT, aspect = 1, simW = 0, simH = 0, dpr = 1;
  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2); // the simulation keeps its own size; only the final pass is drawn at full resolution, so the glitter is sharp
    canvas.width = Math.max(2, canvas.clientWidth * dpr | 0); canvas.height = Math.max(2, canvas.clientHeight * dpr | 0);
    aspect = canvas.width / canvas.height;
    const sim = innerWidth < 700 ? 96 : 128, dyeMin = innerWidth < 700 ? 384 : 512;
    [simW, simH] = aspect >= 1 ? [Math.round(sim * aspect), sim] : [sim, Math.round(sim / aspect)];
    const [dw, dh] = aspect >= 1 ? [Math.round(dyeMin * aspect), dyeMin] : [dyeMin, Math.round(dyeMin / aspect)];
    vel = pair(simW, simH); pres = pair(simW, simH); divT = target(simW, simH); curlT = target(simW, simH);
    dye = pair(dw, dh); base = target(dw, dh);
    run('pour', base, {}, { dark, aspect }); run('pour', dye.r, {}, { dark, aspect });
  }

  let stroke = 0;
  function splat(x, y, dx, dy) {
    const k = dark ? 0.35 : 1;   // on the large dark panel the cursor touches a much smaller area
    run('splatVel', vel.w, { t: vel.r }, { pt: [x, y], f: [dx * (dark ? 0.6 : 1), dy * (dark ? 0.6 : 1)], r: 0.004 * k, aspect }); vel.swap();
    run('splatDye', dye.w, { t: dye.r }, { pt: [x, y], col: STROKES[mode][stroke % STROKES[mode].length], r: 0.0016 * k, aspect, amt: 0.035, lift: 0.8 }); dye.swap();
  }

  // other scripts can stir the ink (journey.js: the tube's tip as it moves); x, y and the move in 0..1 of the canvas
  canvas.inkSplat = (x, y, dx, dy) => splat(x, y, dx * simW * 40, dy * simH * 40);

  function step(dt, time) {
    const vtx = [1 / simW, 1 / simH];
    run('curl', curlT, { v: vel.r });
    run('vort', vel.w, { v: vel.r, c: curlT }, { k: 1.5, dt, time, amb: 1.2 }); vel.swap();
    run('div', divT, { v: vel.r });
    run('scale', pres.w, { t: pres.r }, { k: 0.8 }); pres.swap();
    for (let i = 0; i < 10; i++) { run('press', pres.w, { p: pres.r, d: divT }); pres.swap(); }
    run('grad', vel.w, { p: pres.r, v: vel.r }); vel.swap();
    run('advect', vel.w, { vel: vel.r, src: vel.r }, { vtx, dt, keep: Math.pow(0.975, dt * 60) }); vel.swap();
    run('advectDye', dye.w, { vel: vel.r, src: dye.r, base }, { vtx, dt, heal: (dark ? 0.003 : 0.008) * dt * 60, fade: Math.pow(dark ? 0.995 : 0.988, dt * 60) }); dye.swap();
  }

  let raf = 0, visible = true, last = performance.now(), pointer = null, idle = 0;
  let ptr = [0.5, 0.5];
  const show = now => run('show', null, { dye: dye.r }, { dark, time: now / 1000, dtx: [1 / dye.r.w, 1 / dye.r.h], ptr, px: dpr });
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    step(dt, now / 1000); show(now);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  const host = canvas.parentElement;
  function move(cx, cy) {
    if (reduce) return;
    const b = canvas.getBoundingClientRect(), x = (cx - b.left) / b.width, y = 1 - (cy - b.top) / b.height;
    const now = performance.now();
    if (now - idle > 700) stroke++;        // a new stroke after a pause picks the next colour
    idle = now;
    if (pointer) {
      const dx = (x - pointer.x) * simW, dy = (y - pointer.y) * simH; // sim texels moved since the last event
      if (Math.abs(dx) + Math.abs(dy) > 0.01) splat(x, y, dx * 40, dy * 40);
    }
    pointer = { x, y }; ptr = [x, y];
  }
  host.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); }, { passive: true });
  host.addEventListener('pointerleave', () => { pointer = null; });
  // touch screens: follow the finger too (touch events keep arriving while the page scrolls)
  const touch = e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
  host.addEventListener('touchstart', e => { pointer = null; touch(e); }, { passive: true });
  host.addEventListener('touchmove', touch, { passive: true });
  host.addEventListener('touchend', () => { pointer = null; }, { passive: true });

  build();
  if (reduce) { show(0); new ResizeObserver(() => { build(); show(0); }).observe(canvas); return; }
  let size = [canvas.clientWidth, canvas.clientHeight];
  new ResizeObserver(() => { // rebuild only when the box really changes, so a scrollbar flicker keeps the swirls
    if (Math.abs(canvas.clientWidth - size[0]) < 2 && Math.abs(canvas.clientHeight - size[1]) < 2) return;
    size = [canvas.clientWidth, canvas.clientHeight]; build(); show(performance.now()); // a resized canvas is blank until drawn
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(canvas);
}

let failed = false;
document.querySelectorAll('canvas[data-surface]').forEach(c => { try { mount(c); } catch (e) { failed = true; console.warn('ink surface:', e.message); } });
if (failed) import('./surface.js'); // the silk shader needs no float textures
