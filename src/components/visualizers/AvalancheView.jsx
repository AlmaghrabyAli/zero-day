import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { avalancheCompare, sha256Hex } from '../../crypto/sha256.js';
import { hasWebCrypto } from '../../crypto/helpers/errors.js';
import { Card } from '../ui/Card.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { ProgressBar } from '../ui/ProgressBar.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { cn } from '../../utils/cn.js';

export function AvalancheView() {
  const { t } = useTranslation();
  const [textA, setTextA] = useState('Zero Day');
  const [textB, setTextB] = useState('Zero day');
  const [hashA, setHashA] = useState('');
  const [hashB, setHashB] = useState('');

  useEffect(() => {
    if (!hasWebCrypto()) return undefined;
    let active = true;
    Promise.all([sha256Hex(textA), sha256Hex(textB)])
      .then(([a, b]) => {
        if (active) {
          setHashA(a);
          setHashB(b);
        }
      })
      .catch(() => {
        // Ignore transient errors
      });
    return () => {
      active = false;
    };
  }, [textA, textB]);

  if (!hasWebCrypto()) {
    return <ErrorMessage variant="warning" message={t('errors.common.noWebCrypto')} />;
  }

  const diff = hashA && hashB ? avalancheCompare(hashA, hashB) : { diffBits: 0, totalBits: 256, diffPercent: 0, charDiffs: [] };

  const renderDigest = (hex) => (
    <div className="p-4 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] font-mono text-xs sm:text-sm break-all leading-relaxed ltr-island">
      {hex.split('').map((ch, i) => (
        <span
          key={i}
          className={cn(
            diff.charDiffs[i]
              ? 'text-[var(--color-status-legacy)] bg-[var(--color-status-legacy-bg)] font-semibold rounded-[2px]'
              : 'text-[var(--color-text-muted)]'
          )}
        >
          {ch}
        </span>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-h2 text-[var(--color-text)]">{t('visualizer.avalancheTitle')}</h2>
          <p className="text-sm text-[var(--color-text-muted)]">{t('visualizer.avalancheSubtitle')}</p>
        </div>
        <Button
          variant="secondary"
          icon={RotateCcw}
          onClick={() => {
            setTextA('Zero Day');
            setTextB('Zero day');
          }}
        >
          {t('visualizer.avalancheReset')}
        </Button>
      </div>

      <Card raised className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-[var(--color-text)]">
            {t('visualizer.avalancheDiffSummary', {
              bits: diff.diffBits,
              total: diff.totalBits,
              pct: diff.diffPercent,
            })}
          </span>
          <span className="font-mono text-xs text-[var(--color-primary)] ltr-island">
            {diff.diffBits} / {diff.totalBits} bits
          </span>
        </div>
        <ProgressBar
          value={diff.diffBits}
          max={diff.totalBits}
          label={t('visualizer.avalancheTitle')}
          color="var(--color-status-legacy)"
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <Input
            id="avalanche-a"
            label={t('visualizer.avalancheInputA')}
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            mono
          />
          {renderDigest(hashA)}
        </Card>
        <Card className="space-y-3">
          <Input
            id="avalanche-b"
            label={t('visualizer.avalancheInputB')}
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            mono
          />
          {renderDigest(hashB)}
        </Card>
      </div>
    </div>
  );
}
