import { QWERTZ_ROWS } from '../../crypto/enigma/rotors.js';

export function KeyboardPad({ onPress, disabled = false, label }) {
  return (
    <div className="space-y-2" aria-label={label} role="group">
      <div className="flex flex-col items-center gap-2 sm:gap-2.5">
        {QWERTZ_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex items-center justify-center gap-1.5 sm:gap-2.5">
            {row.map((letter) => (
              <button
                key={letter}
                type="button"
                disabled={disabled}
                onClick={() => onPress(letter)}
                aria-label={`Key ${letter}`}
                className="flex items-center justify-center rounded-full border border-[var(--machine-brass)]/50 text-[#F4F0E4] font-mono font-semibold w-8 h-8 text-xs sm:w-11 sm:h-11 sm:text-sm hover:border-[var(--machine-brass)] active:translate-y-[2px] disabled:opacity-45 disabled:active:translate-y-0 transition-[transform,border-color,box-shadow,filter] duration-100 hover:brightness-110"
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #343d4f 0%, #1c222d 70%, #12161e 100%)',
                  boxShadow:
                    '0 3px 0 #0a0d12, 0 5px 10px rgba(0, 0, 0, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.14)',
                }}
              >
                {letter}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
