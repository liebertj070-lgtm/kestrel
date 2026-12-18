// Interactive 3D Rotating Acoustic Driver Wireframe for Kestrel H1 (40 mm beryllium diaphragm + voice coil)

export interface SpecsCanvasController {
  setAccentColor: (hex: string) => void;
  dispose: () => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(61, 87, 64, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function initSpecsCanvas(
  canvas: HTMLCanvasElement | null,
  initialAccentHex = '#3D5740'
): SpecsCanvasController {
  const noop: SpecsCanvasController = {
    setAccentColor: () => {},
    dispose: () => {},
  };
  if (!canvas) return noop;
  const ctx = canvas.getContext('2d');
  if (!ctx) return noop;

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let accentHex = initialAccentHex;
  let angleY = -0.35;
  let tiltX = 0.42;
  let phase = 0;
  let hoverBoost = 0;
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

  const onEnter = () => {
    hoverBoost = 0.015;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Concentric transducer geometry (z depth, radius, accent flag)
  const rings = [
    { z: -0.26, r: 0.94, accent: false }, // Anodized outer chamber back
    { z: -0.14, r: 0.96, accent: false }, // Housing perimeter
    { z: -0.02, r: 0.88, accent: false }, // Acoustic baffle rim
    { z: 0.08, r: 0.68, accent: true }, // Beryllium diaphragm surround
    { z: 0.16, r: 0.46, accent: true }, // Voice coil ring
    { z: 0.24, r: 0.24, accent: false }, // Center phase dome
    { z: 0.02, r: 0.98, accent: false }, // Outer flange
  ];

  const project = (
    x: number,
    y: number,
    z: number,
    cx: number,
    cy: number,
    scale: number
  ): [number, number] => {
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const persp = 3.2 / (3.2 - z2 * 0.65);
    return [cx + x1 * scale * persp, cy + y2 * scale * persp];
  };

  const draw = () => {
    if (disposed) return;
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDark =
      document.documentElement.getAttribute('data-theme') !== 'light';
    const strokeMain = isDark
      ? 'rgba(239, 243, 241, 0.24)'
      : 'rgba(17, 22, 20, 0.19)';
    const strokeAccent = hexToRgba(accentHex, isDark ? 0.92 : 0.82);

    const cx = w * 0.66;
    const cy = h * 0.44;
    const scale = Math.min(w, h) * 0.4;

    if (!prefersReduced) {
      angleY += 0.0065 + hoverBoost;
      phase += 0.04 + hoverBoost * 2.5;
    }

    const pulse = prefersReduced ? 0 : Math.sin(phase) * 0.032;
    const segments = 48;

    ctx.lineWidth = Math.max(1.1, w / 460);

    // Draw concentric acoustic driver rings
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      const zOffset =
        ring.accent || i === 5 ? ring.z + pulse * (i === 5 ? 1.4 : 0.85) : ring.z;
      ctx.beginPath();
      ctx.strokeStyle = ring.accent ? strokeAccent : strokeMain;
      for (let s = 0; s <= segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const [px, py] = project(
          Math.cos(theta) * ring.r,
          Math.sin(theta) * ring.r,
          zOffset,
          cx,
          cy,
          scale
        );
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Radial ribs connecting outer baffle to voice coil dome
    const spokes = 12;
    for (let m = 0; m < spokes; m++) {
      const theta = (m / spokes) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      ctx.beginPath();
      ctx.strokeStyle = m % 3 === 0 ? strokeAccent : strokeMain;
      for (let i = 1; i <= 5; i++) {
        const ring = rings[i];
        const zOffset = ring.accent || i === 5 ? ring.z + pulse : ring.z;
        const [px, py] = project(
          cosT * ring.r,
          sinT * ring.r,
          zOffset,
          cx,
          cy,
          scale
        );
        if (i === 1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return {
    setAccentColor: (hex: string) => {
      accentHex = hex;
      if (prefersReduced) draw();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      parent?.removeEventListener('pointerenter', onEnter);
      parent?.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', resize);
    },
  };
}
