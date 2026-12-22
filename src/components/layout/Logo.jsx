/**
 * Official Zero Day brand lockup built from the extracted logo emblem
 * (/assets/zero-day-emblem-sm.png) paired with the crisp matching "Zero Day"
 * wordmark featuring a precision vector superellipse "o" with a real evenodd
 * transparent keyhole cutout matching the original brand artwork.
 * Never mirrored in RTL.
 */
export function Logo({ className = '', showText = true }) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`} dir="ltr">
      <span className="zd-logo-frame relative inline-flex items-center justify-center w-9 h-9 rounded-[9px] shrink-0 overflow-hidden">
        <img
          src="/assets/zero-day-emblem-sm.png"
          alt=""
          width={34}
          height={34}
          aria-hidden="true"
          className="w-[34px] h-[34px] object-contain select-none"
          draggable={false}
        />
      </span>
      {showText ? (
        <span className="inline-flex items-center gap-[0.28em] text-[1.1875rem] leading-none font-bold tracking-[-0.03em] whitespace-nowrap">
          <span className="inline-flex items-center text-[var(--color-text)]">
            <span className="leading-none">Zer</span>
            <svg
              viewBox="0 0 28 24"
              aria-hidden="true"
              className="inline-block w-[0.76em] h-[0.66em] ms-[0.025em] shrink-0"
              style={{ verticalAlign: 'baseline', transform: 'translateY(0.02em)' }}
            >
              {/* True evenodd cutout: background shows straight through the keyhole */}
              <path
                fill="currentColor"
                fillRule="evenodd"
                clipRule="evenodd"
                d="M14 0.5C6.2 0.5 1 4.6 1 12C1 19.4 6.2 23.5 14 23.5C21.8 23.5 27 19.4 27 12C27 4.6 21.8 0.5 14 0.5ZM14 6.1C16.25 6.1 18.05 7.85 18.05 10.05C18.05 11.45 17.3 12.68 16.18 13.38L17.25 18.95H10.75L11.82 13.38C10.7 12.68 9.95 11.45 9.95 10.05C9.95 7.85 11.75 6.1 14 6.1Z"
              />
            </svg>
            <span className="sr-only">o</span>
          </span>
          <span className="zd-wordmark-day leading-none">Day</span>
        </span>
      ) : null}
    </span>
  );
}
