// The silk surface: a slow, pearlescent fold of the brand's nine colours. Where the pointer passes,
// the silk parts and a layer of glitter shows through, tinted by the silk around it.
// Mount: <canvas class="surface" data-surface="light|dark"></canvas>. Reduced motion: one still frame.
// No WebGL: the canvas stays empty and the CSS background under it shows.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 24; // trail points sent to the shader

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime, uDark; uniform vec3 uPts[${N}];
// the client's palette
const vec3 LAV=vec3(.808,.753,.898), MAUVE=vec3(.596,.486,.6), BLUE=vec3(.796,.875,.941), OLIVE=vec3(.82,.847,.71),
  PINK=vec3(.867,.741,.788), WHITE=vec3(.973,.961,.937), INK=vec3(.204,.188,.224), CHAMP=vec3(.91,.839,.718), DMAUVE=vec3(.318,.263,.353);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 ramp(float t, float dark){ // walks the palette as the silk folds
  vec3 a = dark>.5 ? DMAUVE : WHITE;
  vec3 c = dark>.5
    ? mix(mix(INK,DMAUVE,smoothstep(.0,.3,t)), mix(MAUVE,LAV,smoothstep(.55,.95,t)), smoothstep(.3,.6,t))
    : mix(mix(mix(WHITE,LAV,smoothstep(.1,.35,t)), mix(PINK,CHAMP,smoothstep(.45,.6,t)), smoothstep(.3,.5,t)),
          mix(BLUE,OLIVE,smoothstep(.7,.9,t)), smoothstep(.62,.82,t));
  return mix(a,c,.92);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes, p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  // the pointer's trail: a soft parting that pushes the silk aside
  float m=0.; vec2 push=vec2(0.);
  for(int i=0;i<${N};i++){ vec3 q=uPts[i]; if(q.z<=0.) continue;
    vec2 d=p-(q.xy-.5*uRes)/uRes.y; float k=exp(-dot(d,d)/(.004+.006*q.z))*q.z;
    m+=k; push+=d*k*.6; }
  m=clamp(m,0.,1.);
  float t=uTime*.035;
  vec2 w=p*1.35+push;
  vec2 q=vec2(fbm(w+t),fbm(w+vec2(5.2,1.3)-t));
  vec2 r=vec2(fbm(w+3.*q+vec2(1.7,9.2)+t*.6),fbm(w+3.*q+vec2(8.3,2.8)));
  float f=fbm(w+2.6*r);
  vec3 silk=ramp(clamp(f*1.25-.12,0.,1.),uDark);
  float sheen=pow(abs(sin((f+r.x)*9.)),18.);           // the pearl highlight along each fold
  silk+=sheen*(uDark>.5?vec3(.16,.13,.19):vec3(.07,.06,.05));
  silk*=.94+.08*r.y;
  // the glitter under the surface: a flake per cell, twinkling, coloured by the silk above it
  vec2 g=gl_FragCoord.xy/2.6; vec2 c=floor(g), fc=fract(g)-.5;
  float rnd=h(c), on=step(.74,rnd);
  float tw=.5+.5*sin(uTime*(2.+rnd*4.)+rnd*40.);
  float flake=on*smoothstep(.42,.0,length(fc))*tw;
  float star=on*step(.97,rnd)*(smoothstep(.08,.0,abs(fc.x))+smoothstep(.08,.0,abs(fc.y)))*tw*.6;
  vec3 gold=mix(CHAMP,vec3(1.,.95,.82),.5);
  vec3 tint=mix(gold, min(silk*1.35,vec3(1.)), .55);
  vec3 under=mix(silk*(uDark>.5?.72:.86), uDark>.5?min(tint*1.25,vec3(1.)):tint, clamp(flake+star,0.,1.));
  gl_FragColor=vec4(mix(silk,under,m),1.);
}`;

function mount(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = name => gl.getUniformLocation(prog, name);
  const uRes = U('uRes'), uTime = U('uTime'), uDark = U('uDark'), uPts = U('uPts');
  gl.uniform1f(uDark, canvas.dataset.surface === 'dark' ? 1 : 0);

  const pts = new Float32Array(N * 3), trail = [];
  let dpr = 1, visible = true, raf = 0, last = 0;
  const scale = 0.6; // shortcut: renders at 60% resolution; the silk is soft, raise it if flakes look blurry on large screens
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2) * scale;
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  function draw(now) {
    const s = now / 1000;
    for (let i = 0; i < N; i++) {
      const p = trail[i], life = p ? Math.max(0, 1 - (s - p.t) / 1.6) : 0;
      pts[i * 3] = p ? p.x : 0; pts[i * 3 + 1] = p ? p.y : 0; pts[i * 3 + 2] = life;
    }
    gl.uniform3fv(uPts, pts); gl.uniform1f(uTime, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce && visible) raf = requestAnimationFrame(draw); else raf = 0;
  }
  canvas.closest('section, div')?.addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) * dpr, y = (b.bottom - e.clientY) * dpr, s = performance.now() / 1000;
    const l = trail[0]; if (l && Math.hypot(x - l.x, y - l.y) < 14 * dpr && s - l.t < .05) return;
    trail.unshift({ x, y, t: s }); trail.length = Math.min(trail.length, N);
    if (!raf && visible) raf = requestAnimationFrame(draw);
  }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(draw); }).observe(canvas);
  new ResizeObserver(() => { size(); if (!raf) draw(performance.now()); }).observe(canvas);
  size(); draw(performance.now());
}

document.querySelectorAll('canvas[data-surface]').forEach(c => { try { mount(c); } catch (e) { console.warn('surface', e); } });
