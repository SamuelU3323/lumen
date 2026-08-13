/* ============================================================
   Luces de escenario en WebGL2

   Cinco cañones de luz volumétrica barriendo un salón con humo.
   Todo se calcula en el fragment shader: no hay geometría, solo un
   triángulo que cubre la pantalla.

   Se degrada solo: si no hay WebGL2, si el equipo es lento o si el
   usuario pidió menos movimiento, no se monta y quedan las luces CSS.
   ============================================================ */

const VERT = `#version 300 es
void main(){
  // Triángulo que cubre toda la pantalla, sin buffers.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uPointer;   // -1..1, suavizado
uniform float uFade;      // 0..1, entrada
out vec4 outColor;

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i),            hash21(i + vec2(1,0)), f.x),
             mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}

/* Humo: tres octavas bastan y ahorran GPU en equipos modestos */
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++){
    v += a * vnoise(p);
    p = p * 2.07 + 11.3;
    a *= 0.5;
  }
  return v;
}

/* Un cañón de luz: cono que se abre y se apaga con la distancia */
float beam(vec2 uv, vec2 o, float ang, float w, float reach){
  vec2  d = vec2(sin(ang), -cos(ang));
  vec2  r = uv - o;
  float t = dot(r, d);
  if (t <= 0.0) return 0.0;
  float perp   = dot(r, vec2(d.y, -d.x));
  float spread = w * (0.18 + t * 1.05);
  return exp(-(perp * perp) / (spread * spread)) * exp(-t * reach);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p  = uv;
  p.x = (p.x - 0.5) * (uRes.x / uRes.y) + 0.5;   // corregir aspecto

  float t  = uTime * 0.12;
  float px = uPointer.x * 0.07;

  /* Humo en movimiento: dos capas a distinta velocidad */
  float haze = fbm(p * 2.6 + vec2(t * 0.7, -t * 0.35))
             * fbm(p * 5.1 - vec2(t * 0.4,  t * 0.22));
  haze = 0.55 + haze * 1.5;

  vec3 col = vec3(0.0);

  /* Tres cañones, no cinco. Y desaturados.

     La versión anterior tenía cinco haces a máxima saturación —cian, violeta,
     magenta, azul y ámbar— barriendo rápido. Eso es una discoteca. Lo que
     queremos es una sala grande a media luz después del montaje: sobre todo
     atmósfera, el color como insinuación.

     Menos haces, más lentos, más anchos y con el croma muy bajado. */
  vec2  org[3];
  float base[3], sway[3], spd[3], wid[3], rch[3];
  vec3  tint[3];

  org[0] = vec2(0.20, 1.20); base[0] =  0.30; sway[0] = 0.085; spd[0] = 0.17; wid[0] = 0.052; rch[0] = 1.15;
  org[1] = vec2(0.54, 1.16); base[1] = -0.03; sway[1] = 0.105; spd[1] = 0.12; wid[1] = 0.060; rch[1] = 1.00;
  org[2] = vec2(0.85, 1.20); base[2] = -0.32; sway[2] = 0.075; spd[2] = 0.21; wid[2] = 0.046; rch[2] = 1.22;

  tint[0] = vec3(0.42, 0.40, 0.68);   // violeta apagado
  tint[1] = vec3(0.58, 0.50, 0.60);   // neutro cálido, el haz principal
  tint[2] = vec3(0.62, 0.44, 0.48);   // rosa empolvado, apenas insinuado

  for (int i = 0; i < 3; i++){
    float fi  = float(i);
    float ang = base[i] + sin(uTime * spd[i] + fi * 2.1) * sway[i] + px;

    /* Dimmer muy suave: respira, no parpadea */
    float puls = 0.80 + 0.20 * sin(uTime * (0.22 + fi * 0.05) + fi * 1.7);

    float b = beam(p, org[i], ang, wid[i], rch[i]) * haze * puls;
    col += tint[i] * b * 1.05;
  }

  /* Rebote en el piso, muy contenido y sin cambiar de color */
  float floorGlow = smoothstep(0.34, 0.0, uv.y) * 0.10;
  col += vec3(0.30, 0.26, 0.40) * floorGlow * haze;

  /* Bruma general para que el negro no quede plano */
  col += vec3(0.045, 0.043, 0.058) * haze * 0.42;

  /* Viñeta */
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.85;

  /* Curva suave: evita que los núcleos se quemen a blanco puro */
  col = col / (col + vec3(0.72));
  col = pow(col, vec3(0.88));

  /* Grano fino, animado */
  float grain = hash21(gl_FragCoord.xy + fract(uTime) * 137.0);
  col += (grain - 0.5) * 0.035;

  outColor = vec4(max(col, 0.0) * uFade, 1.0);
}`;

function compile(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('[stage-lights] shader:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function initStageLights(host, { reduce }) {
  if (reduce || !host) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'stage-gl';
  canvas.setAttribute('aria-hidden', 'true');

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[stage-lights] link:', gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const uRes     = gl.getUniformLocation(prog, 'uRes');
  const uTime    = gl.getUniformLocation(prog, 'uTime');
  const uPointer = gl.getUniformLocation(prog, 'uPointer');
  const uFade    = gl.getUniformLocation(prog, 'uFade');

  host.prepend(canvas);
  host.classList.add('gl-on');

  /* ---- estado ---- */
  const DPR_CAP = 1.5;
  let visible = true, running = true, fade = 0, start = performance.now();
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let frames = 0, slow = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const w = Math.round(host.clientWidth  * dpr);
    const h = Math.round(host.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  window.addEventListener('pointermove', e => {
    ptr.tx = (e.clientX / innerWidth)  * 2 - 1;
    ptr.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  /* No gastar GPU cuando el hero no está a la vista */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 })
      .observe(host);
  }
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });

  let last = performance.now();
  function frame(now) {
    if (!running) { requestAnimationFrame(frame); return; }

    const dt = now - last;
    last = now;

    /* Cortafuegos de rendimiento: si el equipo no sostiene ~30fps
       durante un segundo seguido, nos retiramos y dejan las luces CSS. */
    if (++frames > 45) {
      if (dt > 34) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 30) { destroy(); return; }
    }

    if (visible) {
      resize();
      ptr.x += (ptr.tx - ptr.x) * 0.045;
      ptr.y += (ptr.ty - ptr.y) * 0.045;
      fade += (1 - fade) * 0.02;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uPointer, ptr.x, ptr.y);
      gl.uniform1f(uFade, fade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  function destroy() {
    host.classList.remove('gl-on');
    canvas.classList.remove('ready');
    setTimeout(() => canvas.remove(), 1600);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  requestAnimationFrame(frame);
  requestAnimationFrame(() => canvas.classList.add('ready'));

  return { destroy };
}
