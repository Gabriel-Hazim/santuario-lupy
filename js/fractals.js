/* Motor Visual 6/5: 2 Shaders WebGL GLSL + 4 Geometrias Sagradas Canvas2D + Particulas + FFT */
(function (window) {
  'use strict';

  const TAU = Math.PI * 2;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const LUTFIA_CODES = [12, 21, 20, 6, 9, 1]; // L, U, T, F, I, A

  let glCanvas = null;
  let geoCanvas = null;
  let gl = null;
  let geoCtx = null;
  let webglAvailable = false;
  let webglLost = false;

  let programs = {};
  let quadBuffer = null;
  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;
  let width = 1280;
  let height = 720;
  let dpr = 1;

  let currentMode = 'shader_kaleido';
  let palette = {
    rgbA: [0.91, 0.76, 0.42],
    rgbB: [0.24, 0.56, 0.78],
    rgbC: [0.97, 0.90, 0.69]
  };
  let targetPalette = {
    rgbA: palette.rgbA.slice(),
    rgbB: palette.rgbB.slice(),
    rgbC: palette.rgbC.slice()
  };

  let pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let breathState = { active: false, phase: 'idle', scale: 1.0, progress: 0 };
  let particles = [];
  let ripples = [];
  let floats = [];
  let stars = [];
  let destroyed = false;
  let getPetalNoteFn = null;

  /* --- Shaders GLSL --- */
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  // Shader #1: Julia / Orbit-Trap Caleidoscopico de 8 Pliegues
  const FRAG_KALEIDO = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_pointer;
    uniform float u_bass;
    uniform float u_mid;
    uniform float u_high;
    uniform float u_breath;
    uniform vec3 u_colorA;
    uniform vec3 u_colorB;
    uniform vec3 u_colorC;

    vec3 blendPalette(float t, vec3 a, vec3 b, vec3 c) {
      float w = 0.5 + 0.5 * sin(t * 6.28318);
      vec3 ab = mix(a, b, w);
      return mix(ab, c, 0.5 + 0.5 * cos(t * 6.28318 + 1.9));
    }

    void main() {
      vec2 res = max(u_resolution, vec2(1.0));
      vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
      p /= (0.86 + u_breath * 0.22 + u_bass * 0.08);

      float r0 = length(p);
      float ang = atan(p.y, p.x) + u_time * 0.075;
      // Simetria caleidoscopica de 8 petalos
      float seg = 6.2831853 / 8.0;
      ang = mod(ang, seg);
      ang = abs(ang - seg * 0.5);
      vec2 z = vec2(cos(ang), sin(ang)) * r0;
      z *= 1.48;

      vec2 ptr = (u_pointer - 0.5) * 0.42;
      vec2 c = vec2(
        -0.72 + 0.14 * sin(u_time * 0.19) + ptr.x,
         0.26 + 0.12 * cos(u_time * 0.15) + ptr.y + u_mid * 0.05
      );

      float trap = 1e5;
      float ringTrap = 1e5;
      float iterSum = 0.0;
      for (int i = 0; i < 34; i++) {
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        float m2 = dot(z, z);
        trap = min(trap, length(z - vec2(0.0, 0.0)));
        ringTrap = min(ringTrap, abs(length(z) - 0.85));
        iterSum += exp(-0.75 * sqrt(m2));
        if (m2 > 24.0) break;
      }

      float glow = clamp(exp(-trap * 2.4) * 0.85 + exp(-ringTrap * 6.8) * 0.68, 0.0, 1.5);
      float fil = clamp(iterSum * 0.085, 0.0, 1.05);

      vec3 bg = vec3(0.022, 0.036, 0.084);
      vec3 pal = blendPalette(fil * 0.62 + r0 * 0.36 - u_time * 0.05, u_colorA, u_colorB, u_colorC);
      vec3 col = bg + pal * (pow(fil, 1.25) * 0.48 + glow * (0.44 + u_high * 0.38));

      // Halo sagrado central
      float halo = exp(-pow(r0 - (0.34 + u_breath * 0.08), 2.0) * 18.0);
      col += u_colorC * halo * (0.12 + u_bass * 0.22);

      // Vineta elegante para legibilidad de tarjetas y joyas profundas
      float vig = smoothstep(1.38, 0.20, r0);
      col *= mix(0.40, 0.94, vig);

      // Tonemap suave con saturacion conservada
      col = col / (1.0 + col * 0.62);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  // Shader #2: Nebulosa Aurea Domain-Warped FBM + Espiral Dorada
  const FRAG_NEBULA = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_pointer;
    uniform float u_bass;
    uniform float u_mid;
    uniform float u_high;
    uniform float u_breath;
    uniform vec3 u_colorA;
    uniform vec3 u_colorB;
    uniform vec3 u_colorC;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.54;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.48;
      }
      return v;
    }

    float fbm3(vec2 p) {
      float v = 0.0;
      float a = 0.56;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 3; i++) {
        v += a * noise(p);
        p = rot * p * 2.03;
        a *= 0.48;
      }
      return v;
    }

    void main() {
      vec2 res = max(u_resolution, vec2(1.0));
      vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
      p /= (0.9 + u_breath * 0.2 + u_bass * 0.06);
      vec2 ptr = (u_pointer - 0.5) * 0.6;
      float t = u_time * 0.14;

      vec2 q = vec2(fbm3(p * 1.9 + ptr + t), fbm3(p * 1.9 + vec2(5.2, 1.3) - t * 0.7));
      vec2 r = vec2(
        fbm3(p * 2.1 + 2.4 * q + vec2(1.7, 9.2) + 0.15 * u_time),
        fbm3(p * 2.1 + 2.4 * q + vec2(8.3, 2.8) - 0.12 * u_time)
      );
      float f = fbm(p * 1.6 + r * (1.2 + u_mid * 0.5));

      float dist = length(p);
      float ang = atan(p.y, p.x);
      float spiral = pow(max(0.0, cos(ang * 3.0 - log(max(dist, 0.02)) * 4.5 + u_time * 0.45)), 8.0);
      spiral *= exp(-dist * 1.45);

      vec3 bg = vec3(0.024, 0.036, 0.085);
      vec3 col = mix(bg, u_colorB * 0.65, clamp(f * f * 1.8, 0.0, 1.0));
      col = mix(col, u_colorA * 0.92, clamp(length(q) * 0.62, 0.0, 1.0));
      col += u_colorC * spiral * (0.42 + u_high * 0.45);

      // Luz de estrella central + campos sutiles
      float core = exp(-dist * 5.2);
      col += u_colorC * core * (0.38 + u_bass * 0.28);

      float vig = smoothstep(1.35, 0.16, dist);
      col *= mix(0.36, 1.0, vig);
      col = col / (1.0 + col * 0.35);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(fragSrc) {
    const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return {
      program: prog,
      a_pos: gl.getAttribLocation(prog, 'a_pos'),
      u_resolution: gl.getUniformLocation(prog, 'u_resolution'),
      u_time: gl.getUniformLocation(prog, 'u_time'),
      u_pointer: gl.getUniformLocation(prog, 'u_pointer'),
      u_bass: gl.getUniformLocation(prog, 'u_bass'),
      u_mid: gl.getUniformLocation(prog, 'u_mid'),
      u_high: gl.getUniformLocation(prog, 'u_high'),
      u_breath: gl.getUniformLocation(prog, 'u_breath'),
      u_colorA: gl.getUniformLocation(prog, 'u_colorA'),
      u_colorB: gl.getUniformLocation(prog, 'u_colorB'),
      u_colorC: gl.getUniformLocation(prog, 'u_colorC')
    };
  }

  function initWebGL() {
    if (!glCanvas) return false;
    try {
      gl = glCanvas.getContext('webgl', {
        preserveDrawingBuffer: true,
        antialias: false,
        alpha: false,
        powerPreference: 'default'
      }) || glCanvas.getContext('experimental-webgl', { preserveDrawingBuffer: true });
      if (!gl) return false;

      quadBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      programs.shader_kaleido = createProgram(FRAG_KALEIDO);
      programs.shader_nebula = createProgram(FRAG_NEBULA);
      if (!programs.shader_kaleido || !programs.shader_nebula) return false;

      webglAvailable = true;
      webglLost = false;
      return true;
    } catch (_err) {
      webglAvailable = false;
      return false;
    }
  }

  function initStars() {
    stars = [];
    for (let i = 0; i < 85; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.7,
        phase: Math.random() * TAU,
        speed: 0.4 + Math.random() * 1.3
      });
    }
  }

  function rgbCss(arr, alpha) {
    const r = Math.round(Math.max(0, Math.min(1, arr[0])) * 255);
    const g = Math.round(Math.max(0, Math.min(1, arr[1])) * 255);
    const b = Math.round(Math.max(0, Math.min(1, arr[2])) * 255);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function lerpColor(cur, dst, f) {
    cur[0] += (dst[0] - cur[0]) * f;
    cur[1] += (dst[1] - cur[1]) * f;
    cur[2] += (dst[2] - cur[2]) * f;
  }

  function resize() {
    width = window.innerWidth || 1280;
    height = window.innerHeight || 720;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (glCanvas) {
      const glScale = width < 768 ? 0.58 : 0.72;
      glCanvas.width = Math.max(1, Math.floor(width * dpr * glScale));
      glCanvas.height = Math.max(1, Math.floor(height * dpr * glScale));
      glCanvas.style.width = `${width}px`;
      glCanvas.style.height = `${height}px`;
    }
    if (geoCanvas) {
      geoCanvas.width = Math.max(1, Math.floor(width * dpr));
      geoCanvas.height = Math.max(1, Math.floor(height * dpr));
      geoCanvas.style.width = `${width}px`;
      geoCanvas.style.height = `${height}px`;
      if (geoCtx) {
        geoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  function drawBackdrop2D(ctx, audio) {
    const grad = ctx.createRadialGradient(
      width * 0.5, height * 0.44, 20,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.78
    );
    grad.addColorStop(0, rgbCss(palette.rgbB, 0.30 + audio.bass * 0.14));
    grad.addColorStop(0.45, 'rgba(13, 21, 46, 0.96)');
    grad.addColorStop(1, '#070B18');
    ctx.fillStyle = '#070B18';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Estrellas suaves
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
      ctx.fillStyle = i % 3 === 0 ? rgbCss(palette.rgbC, tw * 0.65) : `rgba(248,244,234,${tw * 0.42})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r * (1 + audio.high * 0.25), 0, TAU);
      ctx.fill();
    }
  }

  function drawFftRing(ctx, cx, cy, baseR, audio) {
    const bins = audio.bins;
    const count = 64;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU - Math.PI / 2 + elapsed * 0.08;
      const val = bins[i % bins.length] || 0;
      const len = 6 + val * Math.min(width, height) * 0.11;
      const x1 = cx + Math.cos(ang) * baseR;
      const y1 = cy + Math.sin(ang) * baseR;
      const x2 = cx + Math.cos(ang) * (baseR + len);
      const y2 = cy + Math.sin(ang) * (baseR + len);
      ctx.strokeStyle = i % 2 === 0 ? rgbCss(palette.rgbA, 0.25 + val * 0.58) : rgbCss(palette.rgbC, 0.16 + val * 0.44);
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFlowerOfLife(ctx, cx, cy, scaleR, audio) {
    const r = scaleR * 0.28 * (1 + audio.bass * 0.06);
    const rot = elapsed * 0.09;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Anillos exteriores sagrados
    ctx.strokeStyle = rgbCss(palette.rgbA, 0.34);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 3.05, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = rgbCss(palette.rgbB, 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, r * 3.22, 0, TAU);
    ctx.stroke();

    const centers = [{ x: 0, y: 0 }];
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      centers.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      centers.push({ x: Math.cos(a) * r * 2, y: Math.sin(a) * r * 2 });
      const m = a + Math.PI / 6;
      centers.push({ x: Math.cos(m) * r * Math.sqrt(3), y: Math.sin(m) * r * Math.sqrt(3) });
    }

    // Cubo de Metatron sutil
    ctx.strokeStyle = rgbCss(palette.rgbC, 0.14 + audio.high * 0.22);
    ctx.lineWidth = 1.0;
    for (let i = 1; i < 7; i++) {
      for (let j = i + 1; j < 7; j++) {
        ctx.beginPath();
        ctx.moveTo(centers[i].x, centers[i].y);
        ctx.lineTo(centers[j].x, centers[j].y);
        ctx.stroke();
      }
    }

    // 19 circulos de la Flor de la Vida
    for (let i = 0; i < centers.length; i++) {
      const c = centers[i];
      ctx.strokeStyle = i === 0 ? rgbCss(palette.rgbC, 0.72) : rgbCss(palette.rgbA, 0.36 + audio.mid * 0.28);
      ctx.lineWidth = i === 0 ? 1.8 : 1.25;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    drawFftRing(ctx, cx, cy, r * 3.25, audio);
  }

  function drawFractalTree(ctx, cx, cy, scaleR, audio) {
    const startY = Math.min(height * 0.88, cy + scaleR * 1.15);
    const trunkLen = scaleR * 0.56 * (0.94 + breathState.scale * 0.08 + audio.bass * 0.05);
    const maxDepth = width < 700 ? 8 : 9;
    const sway = Math.sin(elapsed * 0.7) * 0.05 + (pointer.x - 0.5) * 0.28;
    const spread = 0.44 + audio.mid * 0.12 + (pointer.y - 0.5) * 0.16;

    function branch(x, y, len, angle, depth) {
      const x2 = x + Math.sin(angle) * len;
      const y2 = y - Math.cos(angle) * len;
      const frac = depth / maxDepth;

      ctx.strokeStyle = depth <= 2
        ? rgbCss(palette.rgbC, 0.55 + audio.high * 0.35)
        : rgbCss(palette.rgbA, 0.28 + (1 - frac) * 0.46);
      ctx.lineWidth = Math.max(0.8, depth * 0.92);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (depth <= 1) {
        const bloom = 2.6 + audio.high * 4.5 + Math.sin(elapsed * 2 + x * 0.02) * 0.8;
        ctx.fillStyle = rgbCss(palette.rgbC, 0.65);
        ctx.beginPath();
        ctx.arc(x2, y2, Math.max(1.6, bloom), 0, TAU);
        ctx.fill();
        return;
      }

      const nextLen = len * 0.72;
      branch(x2, y2, nextLen, angle - spread + sway * 0.5, depth - 1);
      branch(x2, y2, nextLen, angle + spread + sway * 0.5, depth - 1);
    }

    // Resplandor base
    const g = ctx.createRadialGradient(cx, startY, 10, cx, startY, scaleR * 0.9);
    g.addColorStop(0, rgbCss(palette.rgbA, 0.25 + audio.bass * 0.2));
    g.addColorStop(1, 'rgba(7,11,24,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, startY, scaleR * 0.9, 0, TAU);
    ctx.fill();

    branch(cx, startY, trunkLen, 0, maxDepth);
  }

  function drawGoldenSpiral(ctx, cx, cy, scaleR, audio) {
    const count = width < 700 ? 185 : 260;
    const rot = elapsed * 0.08;

    // Espiral logaritmica doble
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot * 0.55);
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i < 160; i++) {
        const t = i / 159;
        const a = t * TAU * 2.5 + s * Math.PI;
        const rad = scaleR * (0.04 + 0.98 * Math.pow(t, 1.38));
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = s === 0 ? rgbCss(palette.rgbA, 0.34 + audio.mid * 0.28) : rgbCss(palette.rgbB, 0.30);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Semillas Fibonacci (137.5077°)
    for (let n = 1; n <= count; n++) {
      const frac = n / count;
      const rad = scaleR * 0.98 * Math.sqrt(frac) * (1 + audio.bass * 0.06);
      const a = n * GOLDEN_ANGLE + rot;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      const dotR = 1.4 + (1 - frac) * 2.5 + audio.bins[n % 64] * 3.0;
      ctx.fillStyle = n % 3 === 0 ? rgbCss(palette.rgbC, 0.78) : (n % 5 === 0 ? rgbCss(palette.rgbB, 0.72) : rgbCss(palette.rgbA, 0.70));
      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, TAU);
      ctx.fill();
    }

    // Constelacion unica de las 6 letras de LUTFIA
    const pts = LUTFIA_CODES.map((code, idx) => {
      const a = -Math.PI / 2 + idx * (TAU / 6) - rot * 0.35;
      const rad = scaleR * (0.34 + 0.44 * ((code % 13) / 13));
      return { x: Math.cos(a) * rad, y: Math.sin(a) * rad };
    });
    ctx.strokeStyle = rgbCss(palette.rgbC, 0.48 + audio.high * 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.stroke();
    pts.forEach((pt) => {
      ctx.fillStyle = rgbCss(palette.rgbC, 0.95);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5 + audio.bass * 3, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSacredRose(ctx, cx, cy, scaleR, audio) {
    const rot = elapsed * 0.09;
    const n = 6 + Math.round(audio.mid * 2);
    const d = 71;
    const rMax = scaleR * 0.92 * (1 + audio.bass * 0.07);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Rosa de Maurer
    ctx.beginPath();
    for (let k = 0; k <= 360; k++) {
      const th = (k * d * Math.PI) / 180;
      const rad = rMax * Math.sin(n * th);
      const x = rad * Math.cos(th);
      const y = rad * Math.sin(th);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgbCss(palette.rgbB, 0.32 + audio.mid * 0.25);
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Armonografo principal luminoso
    ctx.beginPath();
    for (let i = 0; i <= 540; i++) {
      const th = (i / 540) * TAU;
      const rad = rMax * (0.58 + 0.32 * Math.cos(n * th + elapsed * 0.5) + 0.08 * Math.sin(12 * th - elapsed));
      const x = rad * Math.cos(th);
      const y = rad * Math.sin(th);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgbCss(palette.rgbA, 0.78);
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Segundo lazo Lissajous
    ctx.beginPath();
    for (let i = 0; i <= 360; i++) {
      const t = (i / 360) * TAU;
      const x = rMax * 0.70 * Math.sin(3 * t + elapsed * 0.3);
      const y = rMax * 0.70 * Math.sin(4 * t - elapsed * 0.2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgbCss(palette.rgbC, 0.28 + audio.high * 0.3);
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    drawFftRing(ctx, cx, cy, rMax * 1.05, audio);
  }

  function drawBreathingGuide(ctx, cx, cy, scaleR) {
    if (!breathState.active) return;
    const base = scaleR * (0.48 + (breathState.scale - 1.0) * 1.6);
    ctx.save();
    ctx.strokeStyle = rgbCss(palette.rgbC, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(24, base), 0, TAU);
    ctx.stroke();

    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(28, base * 1.2));
    g.addColorStop(0, rgbCss(palette.rgbA, 0.22));
    g.addColorStop(1, 'rgba(231,194,107,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(28, base * 1.2), 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function updateAndDrawInteractive(ctx, dt) {
    // Ondas
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += dt * rp.speed;
      rp.alpha -= dt * 0.85;
      if (rp.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = rgbCss(palette.rgbC, rp.alpha * 0.65);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, TAU);
      ctx.stroke();
    }

    // Particulas doradas
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      const a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.gold ? rgbCss(palette.rgbC, a) : rgbCss(palette.rgbA, a * 0.85);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.8, 0, TAU);
      ctx.fill();
    }

    // Bendiciones flotantes
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      f.y -= dt * 28;
      if (f.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      const prog = 1 - f.life / f.maxLife;
      const a = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      ctx.font = 'italic 600 18px Georgia, serif';
      ctx.fillStyle = `rgba(7, 11, 24, ${a * 0.65})`;
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = `rgba(248, 232, 184, ${a})`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function renderWebGL(mode, audio) {
    const progInfo = programs[mode];
    if (!gl || !progInfo || !webglAvailable || webglLost) return false;
    try {
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.useProgram(progInfo.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(progInfo.a_pos);
      gl.vertexAttribPointer(progInfo.a_pos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(progInfo.u_resolution, glCanvas.width, glCanvas.height);
      gl.uniform1f(progInfo.u_time, elapsed);
      gl.uniform2f(progInfo.u_pointer, pointer.x, 1.0 - pointer.y);
      gl.uniform1f(progInfo.u_bass, audio.bass);
      gl.uniform1f(progInfo.u_mid, audio.mid);
      gl.uniform1f(progInfo.u_high, audio.high);
      gl.uniform1f(progInfo.u_breath, breathState.scale - 1.0);
      gl.uniform3f(progInfo.u_colorA, palette.rgbA[0], palette.rgbA[1], palette.rgbA[2]);
      gl.uniform3f(progInfo.u_colorB, palette.rgbB[0], palette.rgbB[1], palette.rgbB[2]);
      gl.uniform3f(progInfo.u_colorC, palette.rgbC[0], palette.rgbC[1], palette.rgbC[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function frame(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(frame);
    if (document.hidden) {
      lastTime = ts;
      return;
    }

    const dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
    lastTime = ts;
    elapsed += dt;

    // Suavizar puntero y paleta
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4.5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4.5);
    lerpColor(palette.rgbA, targetPalette.rgbA, Math.min(1, dt * 2.2));
    lerpColor(palette.rgbB, targetPalette.rgbB, Math.min(1, dt * 2.2));
    lerpColor(palette.rgbC, targetPalette.rgbC, Math.min(1, dt * 2.2));

    const audio = window.LupyAudio ? window.LupyAudio.getAudioData() : {
      bass: 0.14, mid: 0.12, high: 0.08, energy: 0.12, bins: new Float32Array(64), isPlaying: false
    };

    const isShader = currentMode === 'shader_kaleido' || currentMode === 'shader_nebula';
    let renderedGL = false;
    if (isShader) {
      renderedGL = renderWebGL(currentMode, audio);
    }

    if (glCanvas) {
      glCanvas.style.opacity = renderedGL ? '1' : '0';
    }

    if (!geoCtx) return;
    geoCtx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.44;
    const scaleR = Math.min(width, height) * 0.36 * (0.94 + breathState.scale * 0.08);

    if (!renderedGL) {
      drawBackdrop2D(geoCtx, audio);
      if (currentMode === 'flower_of_life') {
        drawFlowerOfLife(geoCtx, cx, cy, scaleR, audio);
      } else if (currentMode === 'fractal_tree') {
        drawFractalTree(geoCtx, cx, cy, scaleR, audio);
      } else if (currentMode === 'golden_spiral') {
        drawGoldenSpiral(geoCtx, cx, cy, scaleR, audio);
      } else if (currentMode === 'sacred_rose') {
        drawSacredRose(geoCtx, cx, cy, scaleR, audio);
      } else {
        // Fallback elegante de los shaders WebGL cuando el dispositivo no tiene WebGL
        drawSacredRose(geoCtx, cx, cy, scaleR * 0.98, audio);
        drawGoldenSpiral(geoCtx, cx, cy, scaleR * 0.72, audio);
      }
    } else if (audio.isPlaying) {
      // Sutil anillo FFT alrededor de los shaders WebGL cuando suena musica
      drawFftRing(geoCtx, cx, cy, Math.min(width, height) * 0.31, audio);
    }

    drawBreathingGuide(geoCtx, cx, cy, scaleR);
    updateAndDrawInteractive(geoCtx, dt);
  }

  function burstAt(x, y, count, withNote) {
    const safeCount = Math.min(36, count || 16);
    ripples.push({ x, y, r: 10, speed: 125 + Math.random() * 60, alpha: 0.9 });
    for (let i = 0; i < safeCount; i++) {
      const a = Math.random() * TAU;
      const spd = 45 + Math.random() * 165;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.8 + Math.random() * 3.0,
        life: 0.8 + Math.random() * 1.1,
        maxLife: 1.9,
        gold: Math.random() > 0.35
      });
    }
    if (particles.length > 260) {
      particles = particles.slice(-220);
    }
    if (withNote && typeof getPetalNoteFn === 'function') {
      const text = getPetalNoteFn();
      if (text) {
        floats.push({ x: Math.max(90, Math.min(width - 90, x)), y: Math.max(90, y - 16), text, life: 2.5, maxLife: 2.5 });
        if (floats.length > 4) floats.shift();
      }
    }
  }

  function celebrate() {
    for (let i = 0; i < 4; i++) {
      window.setTimeout(() => {
        burstAt(width * (0.25 + Math.random() * 0.5), height * (0.25 + Math.random() * 0.35), 26, i === 0);
      }, i * 160);
    }
  }

  function handlePointerDown(e) {
    const x = e.clientX;
    const y = e.clientY;
    pointer.tx = Math.max(0, Math.min(1, x / Math.max(1, width)));
    pointer.ty = Math.max(0, Math.min(1, y / Math.max(1, height)));
    burstAt(x, y, 18, true);
    if (window.LupyAudio) {
      window.LupyAudio.playChime(pointer.tx, pointer.ty);
    }
  }

  function handlePointerMove(e) {
    pointer.tx = Math.max(0, Math.min(1, e.clientX / Math.max(1, width)));
    pointer.ty = Math.max(0, Math.min(1, e.clientY / Math.max(1, height)));
    if (e.buttons === 1 || e.pointerType === 'touch') {
      if (Math.random() > 0.45) {
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          size: 2.0,
          life: 0.7,
          maxLife: 0.7,
          gold: true
        });
        if (particles.length > 260) {
          particles = particles.slice(-220);
        }
      }
    }
  }

  function init(glEl, geoEl, noteProvider) {
    glCanvas = glEl;
    geoCanvas = geoEl;
    geoCtx = geoCanvas ? geoCanvas.getContext('2d') : null;
    getPetalNoteFn = noteProvider || null;

    initStars();
    initWebGL();
    resize();

    if (glCanvas) {
      glCanvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        webglLost = true;
      }, false);
      glCanvas.addEventListener('webglcontextrestored', () => {
        initWebGL();
      }, false);
    }

    window.addEventListener('resize', resize);
    if (geoCanvas) {
      geoCanvas.addEventListener('pointerdown', handlePointerDown);
      geoCanvas.addEventListener('pointermove', handlePointerMove);
    }

    destroyed = false;
    lastTime = 0;
    rafId = window.requestAnimationFrame(frame);
  }

  function setMode(modeId) {
    currentMode = modeId || 'shader_kaleido';
  }

  function setPalette(mood) {
    if (!mood) return;
    targetPalette.rgbA = mood.rgbA ? mood.rgbA.slice() : targetPalette.rgbA;
    targetPalette.rgbB = mood.rgbB ? mood.rgbB.slice() : targetPalette.rgbB;
    targetPalette.rgbC = mood.rgbC ? mood.rgbC.slice() : targetPalette.rgbC;
  }

  function setBreathingState(state) {
    breathState = Object.assign({ active: false, phase: 'idle', scale: 1.0, progress: 0 }, state || {});
  }

  function getExportSnapshot() {
    const isShader = (currentMode === 'shader_kaleido' || currentMode === 'shader_nebula') && webglAvailable && !webglLost;
    return {
      glCanvas: isShader ? glCanvas : null,
      geoCanvas,
      mode: currentMode,
      palette: {
        rgbA: palette.rgbA.slice(),
        rgbB: palette.rgbB.slice(),
        rgbC: palette.rgbC.slice()
      }
    };
  }

  function pauseLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function resumeLoop() {
    if (!destroyed && !rafId) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function destroy() {
    destroyed = true;
    pauseLoop();
    window.removeEventListener('resize', resize);
    if (geoCanvas) {
      geoCanvas.removeEventListener('pointerdown', handlePointerDown);
      geoCanvas.removeEventListener('pointermove', handlePointerMove);
    }
  }

  window.addEventListener('pagehide', (e) => {
    if (e && e.persisted) pauseLoop();
    else destroy();
  });
  window.addEventListener('pageshow', (e) => {
    if (e && e.persisted) {
      destroyed = false;
      resumeLoop();
    }
  });

  window.LupyFractals = {
    init,
    setMode,
    setPalette,
    setBreathingState,
    burstAt,
    celebrate,
    getExportSnapshot,
    getFrameCount: () => Math.round(elapsed * 60),
    getParticleCount: () => particles.length,
    isWebGLActive: () => webglAvailable && !webglLost,
    getMode: () => currentMode,
    destroy
  };
})(window);
