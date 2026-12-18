// Interactive WebGL2 drifting alpine contour lines shader with mouse-responsive elevation warping

export interface HeroCanvasController {
  setAccentColor: (hex: string) => void;
  dispose: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.24, 0.34, 0.25];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.24,
    Number.isFinite(g) ? g : 0.34,
    Number.isFinite(b) ? b : 0.25,
  ];
}

export function initHeroCanvas(
  canvas: HTMLCanvasElement | null,
  initialAccentHex = '#3D5740'
): HeroCanvasController {
  const noop: HeroCanvasController = {
    setAccentColor: () => {},
    dispose: () => {},
  };
  if (!canvas) return noop;

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'default',
  });
  if (!gl) return noop;

  const vsSource = `#version 300 es
  in vec2 a_pos;
  out vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }`;

  const fsSource = `#version 300 es
  precision highp float;

  in vec2 v_uv;
  out vec4 outColor;

  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_vel;
  uniform vec2 u_res;
  uniform float u_isDark;
  uniform vec3 u_accent;

  // Smooth value noise + 4-octave fBM for organic alpine ridge topography
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 2.02 + vec2(17.1, 31.7);
      amp *= 0.48;
    }
    return val;
  }

  // Screen-space anti-aliased contour line helper
  float contourLine(float field, float freq, float thickness) {
    float scaled = field * freq;
    float dist = abs(fract(scaled - 0.5) - 0.5);
    float fw = max(fwidth(scaled), 0.0025);
    return 1.0 - smoothstep(thickness * fw * 0.5, thickness * fw * 1.45, dist);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Smooth parallax shift & radial cursor swell
    vec2 mPos = (u_mouse - 0.5) * vec2(aspect, 1.0);
    vec2 toCursor = p - mPos;
    float dist = length(toCursor);
    float cursorMask = exp(-dist * dist * 4.2);
    float broadGlow = exp(-dist * dist * 1.65);

    // Subtle wind drift across alpine contours
    vec2 drift = vec2(u_time * 0.032, -u_time * 0.018);

    // Parallax offset responds delicately to mouse position
    vec2 parallax = (u_mouse - 0.5) * 0.14;
    vec2 sampleP = p * 1.55 + drift - parallax;

    // Warp coordinates gently along cursor motion vector
    vec2 warp = toCursor * cursorMask * 0.16 - u_vel * cursorMask * 0.45;
    float elev = fbm(sampleP + warp);

    // Subtle domain-warped secondary ridge detail
    float detail = fbm(sampleP * 1.85 - drift * 0.6 + vec2(elev * 0.9, -elev * 0.6));
    float terrain = elev * 0.72 + detail * 0.28 + cursorMask * 0.055;

    // Crisp minor lines + bolder index contours every 4th interval
    float minorLine = contourLine(terrain, 20.0, 1.15);
    float majorLine = contourLine(terrain, 5.0, 1.75);

    // Soft elevation shading bands for subtle depth
    float ridgeTint = smoothstep(0.32, 0.78, terrain);

    // Base mineral canvases matched to CSS light / dark theme tokens
    vec3 lightBg = vec3(0.953, 0.965, 0.957); // #f3f6f4
    vec3 darkBg  = vec3(0.047, 0.063, 0.055); // #0c100e
    vec3 baseCol = mix(lightBg, darkBg, u_isDark);

    // Adaptive contour ink mixes theme contrast with active headphone finish accent
    vec3 inkLight = mix(vec3(0.09, 0.13, 0.11), u_accent, 0.55);
    vec3 inkDark  = mix(vec3(0.84, 0.89, 0.86), u_accent, 0.42);
    vec3 lineInk  = mix(inkLight, inkDark, u_isDark);

    // Fade contours subtly behind left copy so typography stays razor-legible
    float copyClearance = smoothstep(0.05, 0.58, uv.x);
    float verticalFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.84, uv.y);
    float mask = mix(0.42, 1.0, copyClearance) * mix(0.55, 1.0, verticalFade);

    vec3 col = baseCol;

    // Subtle topographic wash
    col = mix(col, mix(baseCol, u_accent, u_isDark > 0.5 ? 0.14 : 0.055), ridgeTint * 0.55);

    // Soft cursor topographic illumination
    col = mix(col, mix(baseCol, u_accent, u_isDark > 0.5 ? 0.24 : 0.11), broadGlow * 0.72);

    // Layer minor and major contour strokes
    float minorAlpha = mix(0.085, 0.12, u_isDark) * mask + cursorMask * 0.065;
    float majorAlpha = mix(0.18, 0.24, u_isDark) * mask + cursorMask * 0.11;

    col = mix(col, lineInk, clamp(minorLine * minorAlpha, 0.0, 1.0));
    col = mix(col, lineInk, clamp(majorLine * majorAlpha, 0.0, 1.0));

    // Tiny subtle crosshair pulse contour ring near cursor
    float rippleRing = smoothstep(0.012, 0.0, abs(dist - (0.11 + 0.025 * sin(u_time * 0.9)))) * cursorMask;
    col = mix(col, u_accent, rippleRing * mix(0.12, 0.22, u_isDark));

    outColor = vec4(col, 1.0);
  }`;

  const compile = (type: number, src: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const prog = gl.createProgram();
  if (!prog) return noop;

  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return noop;
  }

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return noop;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(prog, 'a_pos');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');
  const uVel = gl.getUniformLocation(prog, 'u_vel');
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uIsDark = gl.getUniformLocation(prog, 'u_isDark');
  const uAccent = gl.getUniformLocation(prog, 'u_accent');

  let mouseX = 0.72;
  let mouseY = 0.52;
  let targetX = 0.72;
  let targetY = 0.52;
  let velX = 0;
  let velY = 0;

  let curAccent = hexToRgb(initialAccentHex);
  let targetAccent = [...curAccent] as [number, number, number];

  let rafId = 0;
  let disposed = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    targetY = Math.max(
      0,
      Math.min(1, 1.0 - (e.clientY - rect.top) / rect.height)
    );
  };

  const onPointerLeave = () => {
    targetX = 0.72;
    targetY = 0.52;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const start = performance.now();

  const renderFrame = (now: number) => {
    if (disposed) return;
    resize();

    const prevX = mouseX;
    const prevY = mouseY;
    mouseX += (targetX - mouseX) * 0.065;
    mouseY += (targetY - mouseY) * 0.065;
    velX = velX * 0.85 + (mouseX - prevX) * 2.2;
    velY = velY * 0.85 + (mouseY - prevY) * 2.2;

    // Smoothly interpolate accent tint when user changes finish
    curAccent = [
      curAccent[0] + (targetAccent[0] - curAccent[0]) * 0.07,
      curAccent[1] + (targetAccent[1] - curAccent[1]) * 0.07,
      curAccent[2] + (targetAccent[2] - curAccent[2]) * 0.07,
    ];

    const isDark =
      document.documentElement.getAttribute('data-theme') !== 'light'
        ? 1.0
        : 0.0;
    const t = prefersReduced ? 0.0 : (now - start) * 0.001;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform2f(uVel, velX, velY);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uIsDark, isDark);
    gl.uniform3f(uAccent, curAccent[0], curAccent[1], curAccent[2]);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!prefersReduced) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    setAccentColor: (hex: string) => {
      targetAccent = hexToRgb(hex);
      if (prefersReduced) {
        curAccent = [...targetAccent] as [number, number, number];
        renderFrame(performance.now());
      }
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    },
  };
}
