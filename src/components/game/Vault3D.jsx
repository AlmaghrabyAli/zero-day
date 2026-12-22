import { useMemo, useState } from 'react';
import { Lock, LockOpen, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buildPlayfairGrid } from '../../crypto/playfair.js';
import { mod, modInverse } from '../../crypto/helpers/math.js';
import { parseHillMatrixInput } from './puzzleGenerator.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function CaesarVault3D({ shiftGuess, status }) {
  const angle = -(shiftGuess * (360 / 26));
  const targetLetter = ALPHABET[mod(shiftGuess, 26)];

  return (
    <div className="relative flex flex-col items-center justify-center py-4 gap-3">
      <div
        className="relative w-52 h-52 sm:w-56 sm:h-56 transition-transform duration-500 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: status === 'unlocked'
            ? 'rotateX(12deg) scale(1.06)'
            : status === 'shaking'
              ? 'rotateX(18deg) rotateY(-8deg)'
              : 'rotateX(18deg)',
        }}
      >
        {/* Outer static bevel ring */}
        <div
          className="absolute inset-0 rounded-full border-2 border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)]"
          style={{ transform: 'translateZ(-12px)' }}
        />

        {/* Rotating alphabet ring */}
        <div
          className="absolute inset-2 rounded-full border border-[var(--color-primary)]/45 bg-[var(--color-surface-inset)] transition-transform duration-500 ease-out"
          style={{ transform: `translateZ(6px) rotateZ(${angle}deg)` }}
        >
          {ALPHABET.split('').map((ch, idx) => {
            const deg = (idx * 360) / 26;
            const isTarget = idx === mod(shiftGuess, 26);
            return (
              <span
                key={ch}
                className="absolute left-1/2 top-1/2 font-mono text-[10px] font-bold"
                style={{
                  transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-82px) rotate(${-deg - angle}deg)`,
                  color: isTarget ? 'var(--color-primary)' : 'var(--color-text-muted)',
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* Inner floating vault core */}
        <div
          className={`absolute inset-14 rounded-full border-2 flex flex-col items-center justify-center transition-colors duration-300 shadow-inner ${
            status === 'unlocked'
              ? 'border-[#22C55E] bg-[#0B2A1E]'
              : status === 'shaking'
                ? 'border-[#F43F5E] bg-[#2B0F1E]'
                : 'border-[var(--color-primary)]/60 bg-[var(--color-surface)]'
          }`}
          style={{ transform: 'translateZ(26px)' }}
        >
          <span className="font-mono text-2xl font-bold text-[var(--color-text)] ltr-island">
            +{shiftGuess}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[var(--color-primary)] ltr-island">
            A → {targetLetter}
          </span>
        </div>
      </div>
    </div>
  );
}

function RailFenceVault3D({ ciphertext, railsGuess, status }) {
  const rails = Math.max(2, Math.min(6, Number(railsGuess) || 2));
  const previewText = (ciphertext || 'ZERO DAY').slice(0, 18);

  const grid = useMemo(() => {
    const rows = Array.from({ length: rails }, () => Array(previewText.length).fill(''));
    let r = 0;
    let dir = 1;
    for (let c = 0; c < previewText.length; c += 1) {
      rows[r][c] = previewText[c];
      if (r === 0) dir = 1;
      else if (r === rails - 1) dir = -1;
      r += dir;
    }
    return rows;
  }, [previewText, rails]);

  return (
    <div className="py-4 px-2 overflow-x-auto">
      <div
        className="mx-auto min-w-[300px] max-w-lg space-y-2 transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: status === 'unlocked' ? 'rotateX(6deg) scale(1.02)' : 'rotateX(16deg) rotateY(-4deg)',
        }}
      >
        {grid.map((row, ri) => (
          <div
            key={ri}
            className="flex items-center gap-1 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-inset)]/90 px-2.5 py-2 shadow-md"
            style={{ transform: `translateZ(${(rails - ri) * 8}px)` }}
          >
            <span className="font-mono text-[10px] font-bold text-[var(--color-primary)] w-6 shrink-0 ltr-island">
              R{ri + 1}
            </span>
            <div className="flex flex-1 justify-between gap-0.5 font-mono text-xs ltr-island">
              {row.map((ch, ci) => (
                <span
                  key={ci}
                  className={`w-4 text-center rounded ${
                    ch
                      ? 'font-bold text-[var(--color-text)] bg-[var(--color-primary)]/15'
                      : 'text-[var(--color-border)]'
                  }`}
                >
                  {ch || '·'}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function VigenereVault3D({ keyGuess, expectedLength, status }) {
  const clean = String(keyGuess || '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  const slots = Math.max(expectedLength || 3, clean.length, 3);
  const chars = Array.from({ length: Math.min(slots, 6) }, (_, i) => clean[i] || '?');

  return (
    <div className="py-6 flex items-center justify-center gap-2.5 sm:gap-3.5" style={{ transformStyle: 'preserve-3d' }}>
      {chars.map((ch, i) => {
        const shift = ch === '?' ? null : ch.charCodeAt(0) - 65;
        return (
          <div
            key={i}
            className={`relative w-12 h-24 sm:w-14 sm:h-28 rounded-[12px] border-2 flex flex-col items-center justify-between py-2.5 transition-all duration-300 shadow-[0_16px_28px_-12px_rgba(0,0,0,0.65)] ${
              status === 'unlocked'
                ? 'border-[#22C55E] bg-gradient-to-b from-[#0E3324] via-[#0B2219] to-[#0E3324]'
                : status === 'shaking'
                  ? 'border-[#F43F5E] bg-gradient-to-b from-[#301220] via-[#1C0C15] to-[#301220]'
                  : 'border-[var(--color-primary)]/50 bg-gradient-to-b from-[var(--color-surface-raised)] via-[var(--color-surface-inset)] to-[var(--color-surface-raised)]'
            }`}
            style={{
              transform: `rotateX(10deg) translateZ(${ch === '?' ? 0 : 16}px)`,
            }}
          >
            <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
              {shift === null ? '·' : ALPHABET[mod(shift - 1, 26)]}
            </span>
            <span className="font-mono text-2xl font-bold text-[var(--color-primary)] ltr-island">
              {ch}
            </span>
            <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
              {shift === null ? '·' : `+${shift}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PlayfairVault3D({ keyGuess, status }) {
  const cleanKey = String(keyGuess || 'ZERO').toUpperCase().replace(/[^A-Z]/g, '') || 'ZERO';
  const keySet = new Set(cleanKey.replace(/J/g, 'I').split(''));
  const { grid } = useMemo(() => buildPlayfairGrid(cleanKey), [cleanKey]);

  return (
    <div className="py-4 flex items-center justify-center">
      <div
        dir="ltr"
        className="grid grid-cols-5 gap-1.5 p-3 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-inset)] shadow-[0_18px_36px_-14px_rgba(0,0,0,0.65)] transition-transform duration-500 ltr-island"
        style={{
          transformStyle: 'preserve-3d',
          transform: status === 'unlocked' ? 'rotateX(6deg) scale(1.04)' : 'rotateX(18deg) rotateY(8deg)',
        }}
      >
        {grid.flat().map((ch, i) => {
          const isKeyChar = keySet.has(ch);
          return (
            <div
              key={`${ch}-${i}`}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-[7px] flex items-center justify-center font-mono text-sm font-bold transition-all duration-300 border ltr-island ${
                status === 'unlocked'
                  ? 'border-[#22C55E]/60 bg-[#0B2A1E] text-[#86EFAC]'
                  : isKeyChar
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/20 text-[var(--color-primary)] shadow-[0_8px_16px_-6px_var(--color-glow-primary)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
              }`}
              style={{ transform: isKeyChar ? 'translateZ(14px)' : 'translateZ(0)' }}
            >
              {ch}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HillVault3D({ matrixText, status }) {
  const parsed = parseHillMatrixInput(matrixText);
  const det = parsed ? mod(parsed[0][0] * parsed[1][1] - parsed[0][1] * parsed[1][0], 26) : null;
  const invertible = det !== null && modInverse(BigInt(det), 26n) !== null;

  return (
    <div className="py-5 flex flex-col items-center gap-3">
      <div
        dir="ltr"
        className="grid grid-cols-2 gap-2.5 p-4 rounded-[16px] border-2 border-[var(--color-primary)]/45 bg-[var(--color-surface-inset)] shadow-[0_20px_40px_-14px_rgba(0,0,0,0.7)] transition-transform duration-500 ltr-island"
        style={{
          transformStyle: 'preserve-3d',
          transform: status === 'unlocked' ? 'rotateX(4deg) scale(1.05)' : 'rotateX(14deg) rotateY(-12deg)',
        }}
      >
        {(parsed ? parsed.flat() : ['a', 'b', 'c', 'd']).map((val, idx) => (
          <div
            key={idx}
            className="w-16 h-16 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center font-mono text-2xl font-bold text-[var(--color-text)] ltr-island"
            style={{ transform: 'translateZ(12px)' }}
          >
            {val}
          </div>
        ))}
      </div>
      <p className={`text-xs font-mono ltr-island ${invertible ? 'text-[#22C55E]' : 'text-[var(--color-text-muted)]'}`}>
        {det === null ? 'det(K) mod 26 = ?' : `det(K) mod 26 = ${det} ${invertible ? '✓ invertible' : '✗ not invertible'}`}
      </p>
    </div>
  );
}

function RsaVault3D({ round, rsaD, status }) {
  const n = round?.params?.n || '?';
  const e = round?.params?.e || '?';

  return (
    <div className="py-5 flex flex-col items-center justify-center gap-3">
      <div
        className="relative w-48 h-48 flex items-center justify-center transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: status === 'unlocked' ? 'rotateX(8deg) scale(1.08)' : 'rotateX(18deg)',
        }}
      >
        <div
          className={`absolute inset-0 rounded-full border-2 border-dashed ${
            status === 'unlocked' ? 'border-[#22C55E]' : 'border-[var(--color-primary)]/45'
          } zd-gyro-ring-1`}
        />
        <div
          className={`absolute inset-5 rounded-full border ${
            status === 'shaking' ? 'border-[#F43F5E]' : 'border-[var(--color-accent)]/55'
          } zd-gyro-ring-2`}
        />
        <div
          className="relative z-10 w-28 h-28 rounded-full border-2 border-[var(--color-primary)]/60 bg-[var(--color-surface-inset)] flex flex-col items-center justify-center text-center shadow-2xl"
          style={{ transform: 'translateZ(20px)' }}
        >
          <span className="font-mono text-[10px] text-[var(--color-text-muted)]">n = p × q</span>
          <span className="font-mono text-xl font-bold text-[var(--color-primary)] ltr-island">{n}</span>
          <span className="font-mono text-[10px] text-[var(--color-text-muted)] ltr-island">
            e={e} · d={rsaD || '?'}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Unified 3D interactive vault stage wrapping each cipher's physical 3D mechanism.
 */
export function Vault3D({
  round,
  status = 'locked',
  shiftGuess = 1,
  railsGuess = 2,
  keyGuess = '',
  matrixText = '',
  rsaD = '',
}) {
  const { t } = useTranslation();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -6, y: px * 8 });
  };

  const handleLeave = () => setTilt({ x: 0, y: 0 });

  const borderClass =
    status === 'unlocked'
      ? 'border-[#22C55E]/65 shadow-[0_24px_60px_-24px_rgba(34,197,94,0.45)]'
      : status === 'shaking'
        ? 'border-[#F43F5E]/65 shadow-[0_24px_60px_-24px_rgba(244,63,94,0.42)] zd-vault-shake'
        : 'border-[var(--color-border)]';

  const StatusIcon = status === 'unlocked' ? LockOpen : status === 'shaking' ? ShieldAlert : Lock;
  const statusColor =
    status === 'unlocked'
      ? 'text-[#22C55E]'
      : status === 'shaking'
        ? 'text-[#F43F5E]'
        : 'text-[var(--color-primary)]';

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative rounded-[var(--radius-card)] border-2 bg-[radial-gradient(circle_at_50%_0%,var(--color-surface-raised),var(--color-surface-inset)_72%)] overflow-hidden transition-colors duration-300 ${borderClass}`}
      style={{ perspective: '1100px' }}
    >
      {/* Top vault telemetry bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)]/75">
        <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${statusColor}`}>
          <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t(`game.vaultStatus.${status}`)}</span>
        </div>
        {round?.clue ? (
          <span className="text-[11px] font-mono text-[var(--color-text-muted)]">
            {t('game.keyClueLabel')}:{' '}
            <strong className="text-[var(--color-text)] ltr-island inline-block">
              {round.clue[document.documentElement.lang === 'ar' ? 'ar' : 'en']}
            </strong>
          </span>
        ) : null}
      </div>

      {/* Interactive 3D mechanism stage */}
      <div
        className="px-4 py-2 transition-transform duration-300 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {round?.cipherId === 'caesar' ? <CaesarVault3D shiftGuess={shiftGuess} status={status} /> : null}
        {round?.cipherId === 'rail-fence' ? (
          <RailFenceVault3D ciphertext={round.ciphertext} railsGuess={railsGuess} status={status} />
        ) : null}
        {round?.cipherId === 'vigenere' ? (
          <VigenereVault3D keyGuess={keyGuess} expectedLength={round.params?.key?.length} status={status} />
        ) : null}
        {round?.cipherId === 'playfair' ? <PlayfairVault3D keyGuess={keyGuess} status={status} /> : null}
        {round?.cipherId === 'hill' ? <HillVault3D matrixText={matrixText} status={status} /> : null}
        {round?.cipherId === 'rsa' ? <RsaVault3D round={round} rsaD={rsaD} status={status} /> : null}
      </div>
    </div>
  );
}
