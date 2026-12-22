import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

/**
 * Refined, whisper-quiet 3D-projected cryptographic lattice canvas behind the Hero.
 * Draws slowly rotating vertices and razor-thin hairline key-space edges in
 * brushed silver and calibrated azure/cobalt — zero garish neon.
 * Respects reduced motion (renders one crisp static frame).
 */
export function CryptoCanvasBackdrop() {
  const canvasRef = useRef(null);
  const { reducedMotion } = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    // Deterministic evenly distributed 3D nodes on two subtle orbital shells
    const nodeCount = 38;
    const nodes = Array.from({ length: nodeCount }, (_, i) => {
      const golden = Math.PI * (3 - Math.sqrt(5));
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i * 1.4;
      const shell = i % 3 === 0 ? 1.18 : 0.78 + (i % 5) * 0.08;
      return {
        x: Math.cos(theta) * r * shell,
        y: y * shell * 0.72,
        z: Math.sin(theta) * r * shell,
        accent: i % 4 === 0,
      };
    });

    const readPalette = () => {
      const theme = document.documentElement.dataset.theme;
      if (theme === 'light') {
        return {
          line: '2, 115, 179',
          node: '6, 40, 82',
          accent: '2, 132, 199',
          lineAlpha: 0.14,
          nodeAlpha: 0.22,
        };
      }
      return {
        line: '56, 189, 248',
        node: '203, 224, 248',
        accent: '41, 189, 248',
        lineAlpha: 0.16,
        nodeAlpha: 0.34,
      };
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || 1200;
      height = parent.clientHeight || 540;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (time) => {
      const palette = readPalette();
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const t = time * 0.00018;
      const rotY = t + pointer.x * 0.28;
      const rotX = 0.22 + Math.sin(t * 0.8) * 0.08 + pointer.y * 0.2;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const cx = width * (width >= 1024 ? 0.68 : 0.5);
      const cy = height * 0.48;
      const scale = Math.min(width, 1180) * (width >= 1024 ? 0.34 : 0.52);

      const projected = nodes.map((n) => {
        // Rotate around Y then X
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.z * cosY + n.x * sinY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + n.y * sinX;
        const fov = 2.6;
        const p = fov / (fov + z2 + 1.2);
        return {
          x: cx + x1 * scale * p,
          y: cy + y2 * scale * p,
          z: z2,
          p,
          accent: n.accent,
        };
      });

      // Draw sparse geometric lattice connections
      ctx.lineWidth = 0.85;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          const maxDist = Math.min(185, scale * 0.58);
          if (dist < maxDist) {
            const fade = (1 - dist / maxDist) * Math.min(a.p, b.p);
            const alpha = fade * palette.lineAlpha;
            if (alpha < 0.012) continue;
            ctx.strokeStyle = `rgba(${palette.line}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw depth-scaled vertices
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const radius = Math.max(1, (pt.accent ? 2.4 : 1.5) * pt.p);
        const alpha = Math.min(0.68, palette.nodeAlpha * pt.p);
        ctx.fillStyle = `rgba(${pt.accent ? palette.accent : palette.node}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const handlePointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    resize();
    drawFrame(1800);

    if (!reducedMotion) {
      const loop = (now) => {
        drawFrame(now + 1800);
        raf = window.requestAnimationFrame(loop);
      };
      raf = window.requestAnimationFrame(loop);
      window.addEventListener('pointermove', handlePointer, { passive: true });
    }

    const onResize = () => {
      resize();
      if (reducedMotion) drawFrame(1800);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Re-draw static frame on theme toggle under reduced motion
    const mo = new MutationObserver(() => {
      if (reducedMotion) drawFrame(1800);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('resize', onResize);
      mo.disconnect();
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-6 sm:-inset-x-10 lg:-inset-x-16 -top-10 -bottom-6 w-[calc(100%+3rem)] sm:w-[calc(100%+5rem)] lg:w-[calc(100%+8rem)] h-[calc(100%+4rem)] opacity-90"
    />
  );
}
