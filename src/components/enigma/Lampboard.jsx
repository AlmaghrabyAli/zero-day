import { QWERTZ_ROWS } from '../../crypto/enigma/rotors.js';
import { cn } from '../../utils/cn.js';

export function Lampboard({ litLetter = null, label }) {
  return (
    <div className="space-y-2" aria-label={label} role="group">
      <div className="flex flex-col items-center gap-2 sm:gap-2.5">
        {QWERTZ_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex items-center justify-center gap-1.5 sm:gap-2.5">
            {row.map((letter) => {
              const isLit = litLetter === letter;
              return (
                <div
                  key={letter}
                  aria-label={isLit ? `${label}: ${letter} lit` : undefined}
                  className={cn(
                    'flex items-center justify-center rounded-full font-mono font-bold select-none transition-[background-color,color,box-shadow,border-color] duration-150',
                    'w-7 h-7 text-[11px] sm:w-10 sm:h-10 sm:text-sm border'
                  )}
                  style={{
                    background: isLit
                      ? 'radial-gradient(circle at 38% 35%, #FFF4CC 0%, #FFBE55 52%, #C97D16 100%)'
                      : 'radial-gradient(circle at 38% 35%, #262e3d 0%, #171c26 78%)',
                    color: isLit ? '#161108' : '#8596b0',
                    borderColor: isLit ? '#FFE099' : '#313a4a',
                    boxShadow: isLit
                      ? '0 0 18px 2px rgba(255, 190, 85, 0.55), 0 0 4px rgba(255, 240, 190, 0.9), inset 0 -2px 4px rgba(120, 62, 0, 0.45)'
                      : 'inset 0 2px 5px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.05)',
                  }}
                >
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
