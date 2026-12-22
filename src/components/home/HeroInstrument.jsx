import { useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

const OUTER_TICKS = Array.from({ length: 64 }, (_, i) => i);

/**
 * Multi-plane CSS-3D cryptographic gyroscope centerpiece for the Zero Day hero.
 * Layers real tilted 3D orbital rings, precision degree bezel, abyssal core dial,
 * extracted metallic Z emblem floating at Z=+48px, and pointer-driven specular
 * sheen reflection. Pure visual centerpiece (aria-hidden), zero fake telemetry,
 * fully reduced-motion compliant.
 */
export function HeroInstrument() {
  const { reducedMotion } = useReducedMotion();
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, gx: 50, gy: 50 });

  const handlePointerMove = (e) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      x: -((py - 0.5) * 18),
      y: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      ref={stageRef}
      className="relative flex items-center justify-center w-full max-w-[460px] mx-auto aspect-square select-none"
      style={{ perspective: '1200px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      dir="ltr"
    >
      {/* Volumetric ambient glow anchored cleanly behind the 3D gyroscope */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 52% 48%, var(--color-glow-primary) 0%, var(--color-glow-accent) 36%, transparent 68%)',
        }}
      />

      {/* Full multi-plane 3D assembly */}
      <div
        className="relative w-full h-full flex items-center justify-center transition-transform duration-300 ease-[var(--ease-out-quart)]"
        style={{
          transformStyle: 'preserve-3d',
          transform: reducedMotion
            ? 'none'
            : `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* Back architectural plane (Z = -40px) */}
        <svg
          viewBox="0 0 420 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          style={{ transform: 'translateZ(-40px)' }}
        >
          <path d="M8 94 H48 L72 70" stroke="var(--color-primary)" strokeWidth="1" opacity="0.4" />
          <circle cx="8" cy="94" r="2.75" fill="var(--color-primary)" opacity="0.75" />
          <path d="M412 326 H372 L348 350" stroke="var(--color-accent)" strokeWidth="1" opacity="0.45" />
          <circle cx="412" cy="326" r="2.75" fill="var(--color-accent)" opacity="0.8" />
          <circle
            cx="210"
            cy="210"
            r="198"
            stroke="var(--color-border)"
            strokeWidth="1"
            strokeDasharray="2 7"
            opacity="0.7"
          />
        </svg>

        {/* True 3D tilted gyroscope ring 1 (primary sky-cyan orbital trajectory) */}
        <div
          className="zd-gyro-ring-1 absolute w-[92%] h-[92%] rounded-full border border-[var(--color-primary)]/45 pointer-events-none"
          style={{
            boxShadow:
              '0 0 24px -6px var(--color-glow-primary), inset 0 0 18px -6px var(--color-glow-primary)',
          }}
        >
          <span
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[var(--color-primary)]"
            style={{ boxShadow: '0 0 14px 2px var(--color-primary)' }}
          />
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#e0f2fe]"
            style={{ boxShadow: '0 0 10px 1px var(--color-primary)' }}
          />
        </div>

        {/* True 3D tilted gyroscope ring 2 (royal cobalt counter-orbit) */}
        <div
          className="zd-gyro-ring-2 absolute w-[86%] h-[86%] rounded-full border border-dashed border-[var(--color-accent)]/55 pointer-events-none"
        >
          <span
            className="absolute top-1/2 -end-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[var(--color-accent)]"
            style={{ boxShadow: '0 0 12px 2px var(--color-accent)' }}
          />
        </div>

        {/* Precision calibrated azimuth dial & tick bezel (Z = +8px) */}
        <svg
          viewBox="0 0 420 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          style={{ transform: 'translateZ(8px)' }}
        >
          <defs>
            <linearGradient id="zdDialRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#1e3a8a" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.85" />
            </linearGradient>
            <radialGradient id="zdDialFill" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#0f2342" />
              <stop offset="55%" stopColor="#071121" />
              <stop offset="100%" stopColor="#040811" />
            </radialGradient>
          </defs>

          <g className="zd-orbit-slow" style={{ transformOrigin: '210px 210px' }}>
            <circle cx="210" cy="210" r="176" stroke="var(--color-border)" strokeWidth="1" opacity="0.65" />
            {OUTER_TICKS.map((idx) => {
              const angle = (idx * 360) / OUTER_TICKS.length;
              const isMajor = idx % 8 === 0;
              return (
                <line
                  key={`tick-${idx}`}
                  x1="210"
                  y1={isMajor ? 38 : 42}
                  x2="210"
                  y2={isMajor ? 51 : 48}
                  stroke={isMajor ? 'var(--color-primary)' : 'var(--color-border)'}
                  strokeWidth={isMajor ? 1.5 : 1}
                  opacity={isMajor ? 0.92 : 0.72}
                  transform={`rotate(${angle} 210 210)`}
                />
              );
            })}
            <path
              d="M210 34 A176 176 0 0 1 364 126"
              stroke="var(--color-primary)"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M210 386 A176 176 0 0 1 58 294"
              stroke="var(--color-accent)"
              strokeWidth="1.75"
              strokeLinecap="round"
              opacity="0.72"
            />
          </g>

          <g className="zd-orbit-reverse" style={{ transformOrigin: '210px 210px' }}>
            <circle
              cx="210"
              cy="210"
              r="152"
              stroke="var(--color-primary)"
              strokeWidth="1"
              strokeDasharray="16 14 4 14"
              opacity="0.4"
            />
          </g>

          {/* Abyssal navy anodized dial face */}
          <circle
            cx="210"
            cy="210"
            r="138"
            fill="url(#zdDialFill)"
            stroke="url(#zdDialRim)"
            strokeWidth="1.5"
          />
          <circle
            cx="210"
            cy="210"
            r="128"
            fill="none"
            stroke="rgba(186, 230, 253, 0.14)"
            strokeWidth="1"
          />
        </svg>

        {/* Subtle soft shadow cast by floating emblem onto the dial plane (Z = +20px) */}
        <div
          className="absolute w-[48%] h-[42%] rounded-full pointer-events-none opacity-65"
          style={{
            transform: 'translateZ(20px) translateY(12px)',
            background: 'radial-gradient(ellipse, rgba(0, 0, 0, 0.65) 0%, transparent 70%)',
          }}
        />

        {/* Dynamic cursor-driven specular glass sheen over the dial face (Z = +26px) */}
        <div
          className="absolute w-[64%] h-[64%] rounded-full pointer-events-none opacity-55 transition-opacity duration-300"
          style={{
            transform: 'translateZ(26px)',
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(186, 230, 253, 0.2), transparent 58%)`,
          }}
        />

        {/* Floating extracted metallic Zero Day Z emblem (Z = +48px, gentle levitation) */}
        <div className="zd-float-slow relative z-10 w-[64%] h-[64%] flex items-center justify-center pointer-events-none">
          <img
            src="/assets/zero-day-emblem.png"
            alt=""
            width={290}
            height={290}
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_18px_32px_rgba(14,165,233,0.42)]"
          />
        </div>
      </div>
    </div>
  );
}
