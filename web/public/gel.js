// Gel on skin: a macro view of skin (tone, pores, fine relief) with a clear gel on it, kept as a height
// field. Dragging pushes the gel along like a fingertip and thins it out; it settles slowly. The gel
// bends the skin under it, catches the light along its slopes and darkens a touch at its edge.
// Mount: <canvas class="skin__gel"> inside .skin. Reduced motion: the still drop, no settling.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const HEAD = 'precision highp float; varying vec2 uv;\n';
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(3.1,7.7);a*=.5;}return s;}\n`;

const FS = {
  // the first drop, squeezed from the tip: a soft dome with a little tail
  // the opening scene: a swatch swept across the skin with a fingertip (fine grooves along it), the main
  // drop where it was squeezed out, and a few small droplets around it, all on the right of the frame
  drop: HEAD + `uniform float aspect;
float dome(vec2 c, float r, float k){ vec2 d=(uv-c)*vec2(aspect,1.); float a=1.-smoothstep(0.,r,length(d*vec2(1.,1.12))); return a*a*(3.-2.*a)*k; }
void main(){
  float x0=.4, x1=.95, t=clamp((uv.x-x0)/(x1-x0),0.,1.);
  float cy=.33+.07*sin(t*5.2)-.05*t, w=.055*sin(3.1416*t)*(1.-.35*t);
  float dy=abs(uv.y-cy), inside=step(x0,uv.x)*step(uv.x,x1);
  float swatch=inside*smoothstep(w,w*.35,dy)*(.85+.15*sin(dy/max(w,1e-3)*14.))*.36*(.55+.45*sin(3.1416*t));
  float h=max(swatch, dome(vec2(.68,.63),.21,.95));
  h=max(h, dome(vec2(.82,.58),.075,.7));
  h=max(h, dome(vec2(.91,.24),.045,.55));
  h=max(h, dome(vec2(.53,.8),.035,.5));
  h=max(h, dome(vec2(.6,.14),.028,.45));
  gl_FragColor=vec4(h,0.,0.,1.); }`,
  // the push: gel near the pointer is carried along the stroke and thinned under it
  push: HEAD + `uniform sampler2D H; uniform vec2 pt, mv; uniform float aspect, r;
void main(){ vec2 d=(uv-pt)*vec2(aspect,1.); float k=exp(-dot(d,d)/r);
  float g=texture2D(H, uv-mv*k).x; gl_FragColor=vec4(g*(1.-.06*k),0.,0.,1.); }`,
  // a fresh drop, placed where the visitor taps (or by the scene now and then)
  addDrop: HEAD + `uniform sampler2D H; uniform vec2 pt; uniform float aspect, r, k;
void main(){ vec2 d=(uv-pt)*vec2(aspect,1.); float a=1.-smoothstep(0.,r,length(d*vec2(1.,1.12)));
  gl_FragColor=vec4(max(texture2D(H,uv).x, a*a*(3.-2.*a)*k),0.,0.,1.); }`,
  // settling: the gel levels out slowly and sinks into the skin (absorb), leaving no film
  settle: HEAD + `uniform sampler2D H; uniform vec2 tx; uniform float rate, absorb;
void main(){ float c=texture2D(H,uv).x, s=texture2D(H,uv+vec2(tx.x,0.)).x+texture2D(H,uv-vec2(tx.x,0.)).x+texture2D(H,uv+vec2(0.,tx.y)).x+texture2D(H,uv-vec2(0.,tx.y)).x;
  gl_FragColor=vec4(mix(c, s*.25, rate)*absorb,0.,0.,1.); }`,
  show: HEAD + NOISE + `uniform sampler2D H; uniform vec2 tx, res; uniform float aspect, time;
vec2 cellPt(vec2 c){ return vec2(h(c), h(c+17.3)); }
vec3 skin(vec2 q){
  vec2 p=q*vec2(aspect,1.);
  vec3 c=mix(vec3(.95,.86,.81), vec3(.975,.91,.87), fbm(p*2.2));       // fair, light tone, gently uneven
  c=mix(c, vec3(.94,.8,.77), smoothstep(.55,.85,fbm(p*5.+4.))*.22);      // faint warmth, a little rose
  // pores: a dot in some cells of a fine grid, darker at the centre
  vec2 g=p*70., ci=floor(g), f=fract(g); float pore=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 pp=o+cellPt(ci+o)-f;
    float on=step(.72,h(ci+o+3.))*(.5+.5*h(ci+o+8.)); pore=max(pore, on*smoothstep(.13,.0,length(pp))); }
  c*=1.-.065*pore*(.6+.8*fbm(p*9.));                                   // pores, fine and uneven like real skin
  float lines=fbm(vec2(p.x*24.+fbm(p*3.)*4., p.y*6.));                  // fine skin texture lines
  c*=.975+.04*lines;
  return c;
}
void main(){
  float hc=texture2D(H,uv).x;
  float hx=texture2D(H,uv+vec2(tx.x,0.)).x-texture2D(H,uv-vec2(tx.x,0.)).x;
  float hy=texture2D(H,uv+vec2(0.,tx.y)).x-texture2D(H,uv-vec2(0.,tx.y)).x;
  vec3 nrm=normalize(vec3(-hx*9., -hy*9., 1.));
  // soft daylight from the upper left on the skin itself
  vec3 sk=skin(uv)*(.92+.1*(1.-uv.x)*uv.y);
  float m=smoothstep(.004,.05,hc);
  float lit=.92+.1*(1.-uv.x)*uv.y;
  vec2 o=nrm.xy*hc*.05;                                                   // the skin seen through the gel, each colour bent a touch differently
  vec3 under=vec3(skin(uv-o*1.07).r, skin(uv-o).g, skin(uv-o*.93).b)*lit;
  vec3 gel=under*vec3(.985,.99,1.)+.025;                                  // clear, a hair cool
  vec3 L=normalize(vec3(-.55,.6,.6)), V=vec3(0.,0.,1.), Hh=normalize(L+V);
  float spec=pow(max(dot(nrm,Hh),0.),140.)*1.6+pow(max(dot(nrm,Hh),0.),18.)*.1;
  float fres=pow(1.-nrm.z,2.)*.5;
  float rim=smoothstep(.0,.05,hc)*(1.-smoothstep(.05,.16,hc));             // the edge where it meets the skin
  // a few fine bubbles held in the thicker gel
  vec2 bc=floor(gl_FragCoord.xy/22.), bf=fract(gl_FragCoord.xy/22.)-.5; float br=h(bc);
  float bub=step(.975,br)*step(.3,hc)*(smoothstep(.16,.11,length(bf))-smoothstep(.11,.06,length(bf)));
  gel=gel*(1.-.07*rim)+vec3(1.)*(spec+fres*.35+bub*.14);
  float rimShine=smoothstep(.0,.04,hc)*(1.-smoothstep(.04,.12,hc));
  gel+=mix(vec3(.81,.75,.9), vec3(.8,.88,.94), .5+.5*nrm.x)*rimShine*.07;   // the palette's lavender and blue at the gel's edge
  vec3 c=mix(sk, gel, m);
  // window light: soft panes and bars of shade drifting slowly, the shade tinted lavender
  vec2 q=mat2(.85,-.53,.53,.85)*(uv*vec2(aspect,1.))+vec2(time*.006,0.);
  float bars=max(1.-smoothstep(.025,.1,abs(fract(q.x*1.5)-.5)), 1.-smoothstep(.025,.1,abs(fract(q.y*1.05+.2)-.5)));
  float win=smoothstep(1.15,.25,length((uv-vec2(.62,.58))*vec2(aspect*.7,1.)));
  c*=mix(vec3(1.), vec3(.88,.85,.93), bars*win*.5);
  c+=vec3(1.,.97,.93)*(1.-bars)*win*.022;
  c+=(h(floor(gl_FragCoord.xy)+fract(time)*7.)-.5)*.012;                  // a breath of film grain
  float v=1.-.1*pow(length((uv-.5)*vec2(1.,.8))*1.25,2.2);                 // a soft lens falloff
  gl_FragColor=vec4(c*v,1.);
}`,
};

function mount(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, depth: false, stencil: false, antialias: false });
  if (!gl) throw new Error('no webgl');
  const hf = gl.getExtension('OES_texture_half_float'), lin = gl.getExtension('OES_texture_half_float_linear');
  const TYPE = hf && lin ? hf.HALF_FLOAT_OES : gl.UNSIGNED_BYTE; // shortcut: 8-bit height on old GPUs shows faint steps in the highlights

  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const vs = compile(gl.VERTEX_SHADER, VERT), P = {};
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
    return { t, f, w, h };
  }
  function run(name, out, tex = {}, set = {}) {
    const { prog, u } = P[name]; gl.useProgram(prog); let unit = 0;
    for (const [k, t] of Object.entries(tex)) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u[k], unit++); }
    for (const [k, v] of Object.entries(set)) { if (!u[k]) continue; Array.isArray(v) ? gl[`uniform${v.length}f`](u[k], ...v) : gl.uniform1f(u[k], v); }
    const w = out ? out.w : canvas.width, h = out ? out.h : canvas.height;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let A, B, aspect = 1;
  const swap = () => { [A, B] = [B, A]; };
  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(2, canvas.clientWidth * dpr | 0); canvas.height = Math.max(2, canvas.clientHeight * dpr | 0);
    aspect = canvas.width / canvas.height;
    const hh = 320, hw = Math.round(hh * aspect);
    A = target(hw, hh); B = target(hw, hh);
    run('drop', A, {}, { aspect });
  }
  const show = now => run('show', null, { H: A }, { tx: [1.5 / A.w, 1.5 / A.h], aspect, time: now / 1000 });

  let raf = 0, visible = false, pointer = null, nextDrop = performance.now() + 7000, spot = 0;
  const SPOTS = [[0.7, 0.6], [0.82, 0.35], [0.58, 0.3], [0.76, 0.76]];
  const drop = (x, y, r, k) => { run('addDrop', B, { H: A }, { pt: [x, y], aspect, r, k }); swap(); };
  function frame(now) {
    run('settle', B, { H: A }, { tx: [1 / A.w, 1 / A.h], rate: 0.12, absorb: 0.9988 }); swap(); // a drop sinks in over about ten seconds
    if (now > nextDrop) { const [x, y] = SPOTS[spot++ % SPOTS.length]; drop(x, y, 0.16, 0.85); nextDrop = now + 9000; }
    show(now);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  const host = canvas.parentElement;
  function move(cx, cy) {
    const b = canvas.getBoundingClientRect(), x = (cx - b.left) / b.width, y = 1 - (cy - b.top) / b.height;
    if (pointer) { // moving over the skin is enough; no click needed
      const mv = [x - pointer.x, y - pointer.y];
      if (Math.hypot(mv[0], mv[1]) > 0.0005) { run('push', B, { H: A }, { pt: [x, y], mv, aspect, r: 0.004 }); swap(); if (reduce) show(performance.now()); }
    }
    pointer = { x, y };
  }
  host.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); }, { passive: true });
  host.addEventListener('pointerleave', () => { pointer = null; });
  host.addEventListener('pointerdown', e => {                               // a tap or click places a fresh drop
    const b = canvas.getBoundingClientRect();
    drop((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height, 0.13, 0.8);
    nextDrop = performance.now() + 9000;
    if (reduce) show(performance.now());
  });
  // touch screens: follow the finger too (touch events keep arriving while the page scrolls)
  const touch = e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
  host.addEventListener('touchstart', e => { pointer = null; touch(e); }, { passive: true });
  host.addEventListener('touchmove', touch, { passive: true });
  host.addEventListener('touchend', () => { pointer = null; }, { passive: true });

  build(); show(0);
  let size = [canvas.clientWidth, canvas.clientHeight];
  new ResizeObserver(() => {
    if (Math.abs(canvas.clientWidth - size[0]) < 2 && Math.abs(canvas.clientHeight - size[1]) < 2) return;
    size = [canvas.clientWidth, canvas.clientHeight]; build(); show(performance.now());
  }).observe(canvas);
  if (reduce) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
}

document.querySelectorAll('canvas.skin__gel').forEach(c => { try { mount(c); } catch (e) { console.warn('gel:', e.message); } });
