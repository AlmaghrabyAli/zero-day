/**
 * Expressive vector character illustrations supporting reactive moods:
 *  - idle (default)
 *  - laugh (Eve taunting after wrong answer or timeout)
 *  - shock (Eve stunned after player cracks the cipher)
 *  - cheer (Chief / Pixel celebrating victory)
 *  - smug (playful smirk)
 */
export function CharacterAvatar({ speaker = 'chief', mood = 'idle', size = 64, className = '' }) {
  if (speaker === 'pixel') {
    const isCheer = mood === 'cheer';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        {isCheer ? <circle cx="32" cy="32" r="30" fill="#22C55E" opacity="0.16" /> : null}
        <circle
          cx="32"
          cy="34"
          r="22"
          fill="#0B192C"
          stroke={isCheer ? '#22C55E' : '#29BDF8'}
          strokeWidth="2.5"
        />
        <line
          x1="32"
          y1="6"
          x2="32"
          y2="12"
          stroke={isCheer ? '#22C55E' : '#29BDF8'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="32" cy="6" r="3.2" fill={isCheer ? '#22C55E' : '#29BDF8'} />
        <rect x="16" y="25" width="32" height="16" rx="8" fill="#050B14" stroke="#1D314D" strokeWidth="1.5" />
        {isCheer ? (
          <>
            <path d="M22 34 Q26 28 30 34" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M34 34 Q38 28 42 34" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M22 46 Q32 54 42 46" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <circle cx="32" cy="33" r="5" fill="#29BDF8" />
            <circle cx="34" cy="31" r="1.5" fill="#EDF4FC" />
            <path d="M22 48 Q32 52 42 48" stroke="#29BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          </>
        )}
      </svg>
    );
  }

  if (speaker === 'eve') {
    const isLaugh = mood === 'laugh';
    const isShock = mood === 'shock';
    const ringColor = isLaugh ? '#F43F5E' : isShock ? '#38BDF8' : '#A78BFA';
    const fillBg = isLaugh ? '#311022' : isShock ? '#112238' : '#241942';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        {isLaugh ? (
          <>
            <circle cx="32" cy="32" r="30" fill="#F43F5E" opacity="0.18" />
            <path d="M10 14 L6 8 M54 14 L58 8 M8 30 L2 30 M56 30 L62 30" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          </>
        ) : null}
        <circle
          cx="32"
          cy="32"
          r="26"
          fill={fillBg}
          stroke={ringColor}
          strokeWidth={isLaugh ? 2.6 : 2}
          strokeDasharray={isLaugh ? undefined : '4 3'}
        />
        {/* Shoulders / hood */}
        <path d="M15 52 C15 39, 49 39, 49 52" fill={isLaugh ? '#BE123C' : '#7C3AED'} opacity="0.78" />
        {/* Head */}
        <circle cx="32" cy="25" r="11.5" fill={isLaugh ? '#FDA4AF' : isShock ? '#CBD5E1' : '#C4B5FD'} />
        {/* Visor / mask */}
        {isLaugh ? (
          <>
            {/* Mischievous angled eyebrows */}
            <path d="M22 19 L29 22" stroke="#1E1B2E" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M42 19 L35 22" stroke="#1E1B2E" strokeWidth="2.2" strokeLinecap="round" />
            {/* Squinting laughing eyes */}
            <path d="M23 25 Q26 22 29 25" stroke="#1E1B2E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M35 25 Q38 22 41 25" stroke="#1E1B2E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            {/* Wide taunting grin */}
            <path d="M23 29 Q32 37 41 29 Z" fill="#1E1B2E" />
            <path d="M26 30 L38 30" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          </>
        ) : isShock ? (
          <>
            {/* Raised shocked eyebrows */}
            <path d="M22 19 Q26 16 29 19" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <path d="M35 19 Q38 16 42 19" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" fill="none" />
            {/* Wide stunned eyes */}
            <circle cx="26.5" cy="24" r="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <circle cx="37.5" cy="24" r="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <circle cx="26.5" cy="24" r="1.2" fill="#0F172A" />
            <circle cx="37.5" cy="24" r="1.2" fill="#0F172A" />
            {/* Open O mouth */}
            <ellipse cx="32" cy="31.5" rx="3.5" ry="4" fill="#0F172A" />
            {/* Sweat drop */}
            <path d="M46 18 C48 21, 48 24, 46 25 C44 24, 44 21, 46 18 Z" fill="#38BDF8" />
          </>
        ) : (
          <>
            <rect x="21" y="21" width="22" height="5.5" rx="2.75" fill="#111F35" />
            <circle cx="27" cy="23.8" r="1.6" fill="#EDF4FC" />
            <circle cx="37" cy="23.8" r="1.6" fill="#EDF4FC" />
            <path d="M27 30.5 Q33 33.5 38 29.5" stroke="#1E1B2E" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          </>
        )}
      </svg>
    );
  }

  if (speaker === 'caesar') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <circle cx="32" cy="32" r="26" fill="#231D15" stroke="#FBBF24" strokeWidth="2" />
        <circle cx="32" cy="28" r="11" fill="#E2B98B" />
        <path d="M18 52 C18 40, 46 40, 46 52" fill="#29BDF8" opacity="0.85" />
        <path d="M19 25 Q24 14 32 16 Q40 14 45 25" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" fill="none" />
        <circle cx="28" cy="28" r="1.6" fill="#0B111C" />
        <circle cx="36" cy="28" r="1.6" fill="#0B111C" />
        <path
          d={mood === 'cheer' ? 'M26 32 Q32 39 38 32' : 'M28 33 Q32 36 36 33'}
          stroke="#0B111C"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }

  // Default: Chief (mentor)
  const isCheer = mood === 'cheer';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {isCheer ? <circle cx="32" cy="32" r="30" fill="#22C55E" opacity="0.14" /> : null}
      <circle
        cx="32"
        cy="32"
        r="26"
        fill="#0D192B"
        stroke={isCheer ? '#22C55E' : '#29BDF8'}
        strokeWidth="2.2"
      />
      <circle cx="32" cy="26" r="10.5" fill="#9EB4CE" />
      <path d="M16 52 C16 40, 48 40, 48 52" fill="#1D314D" stroke={isCheer ? '#22C55E' : '#29BDF8'} strokeWidth="1.5" />
      <rect x="23" y="22.5" width="18" height="5.2" rx="2.4" fill="#050B14" />
      <circle cx="28" cy="25.1" r="1.5" fill={isCheer ? '#22C55E' : '#29BDF8'} />
      <circle cx="36" cy="25.1" r="1.5" fill={isCheer ? '#22C55E' : '#29BDF8'} />
      {isCheer ? (
        <path d="M27 31.5 Q32 36 37 31.5" stroke="#050B14" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      ) : null}
      <path d="M32 38 L29 46 L32 49 L35 46 Z" fill={isCheer ? '#22C55E' : '#29BDF8'} />
    </svg>
  );
}
