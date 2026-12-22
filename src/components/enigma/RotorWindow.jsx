import { ChevronDown, ChevronUp } from 'lucide-react';
import { ALLOWED_ROTORS } from '../../crypto/enigma/rotors.js';

export function RotorWindow({
  label,
  rotorId,
  letter,
  onStep,
  onRotorChange,
  usedRotors = [],
}) {
  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      <span
        dir="auto"
        className="text-[11px] font-semibold uppercase tracking-wider text-[var(--machine-brass)] text-center leading-tight"
      >
        {label}
      </span>

      <select
        aria-label={`${label} selector`}
        value={rotorId}
        onChange={(e) => onRotorChange(e.target.value)}
        className="h-8 w-full max-w-[104px] sm:w-auto px-2 rounded-[6px] border border-[var(--machine-edge)] bg-[var(--machine-key)] text-[11px] sm:text-xs font-semibold text-[#EDF2F8] shadow-inner focus-visible:outline-[var(--machine-brass)]"
      >
        {ALLOWED_ROTORS.map((id) => (
          <option key={id} value={id} disabled={id !== rotorId && usedRotors.includes(id)}>
            Rotor {id}
          </option>
        ))}
      </select>

      {/* Recessed cylindrical brass rotor drum housing */}
      <div
        className="flex flex-col items-center rounded-[12px] border border-[var(--machine-brass)]/55 px-2.5 py-2"
        style={{
          background: 'linear-gradient(180deg, #0b0e14 0%, #171c25 50%, #0b0e14 100%)',
          boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.85), 0 1px 0 rgba(212,175,90,0.2)',
        }}
      >
        <button
          type="button"
          onClick={() => onStep(1)}
          aria-label={`${label} up`}
          className="inline-flex items-center justify-center w-10 h-7 rounded-[6px] text-[var(--machine-brass)] hover:bg-white/10 active:translate-y-px transition-colors duration-150"
        >
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Drum aperture with top/bottom cylindrical curvature shadow */}
        <div
          className="relative flex items-center justify-center w-12 h-14 rounded-[6px] border border-[var(--machine-brass)]/75 font-mono text-2xl sm:text-[1.75rem] font-bold text-[#FBF5E6] select-none overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #0e1218 0%, #2a3140 28%, #353e50 50%, #2a3140 72%, #0e1218 100%)',
            boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.85), inset 0 -4px 10px rgba(0,0,0,0.85)',
          }}
          aria-live="polite"
        >
          <span
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-black/25"
            aria-hidden="true"
          />
          <span className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">{letter}</span>
        </div>

        <button
          type="button"
          onClick={() => onStep(-1)}
          aria-label={`${label} down`}
          className="inline-flex items-center justify-center w-10 h-7 rounded-[6px] text-[var(--machine-brass)] hover:bg-white/10 active:translate-y-px transition-colors duration-150"
        >
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
