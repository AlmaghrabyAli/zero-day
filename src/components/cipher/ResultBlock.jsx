import { useState } from 'react';
import { ArrowUp, Check, Copy, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { copyToClipboard } from '../../utils/clipboard.js';
import { useToast } from '../../hooks/useToast.js';
import { SegmentedControl } from '../ui/SegmentedControl.jsx';
import { Button } from '../ui/Button.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { bytesToBase64, bytesToHex, utf8Encode } from '../../crypto/helpers/bytes.js';
import { cn } from '../../utils/cn.js';

export function ResultBlock({
  output = '',
  meta = null,
  error = null,
  onUseAsInput,
  showFormatSwitch = false,
  className = '',
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [format, setFormat] = useState('default');
  const [copied, setCopied] = useState(false);

  const getFormattedOutput = () => {
    if (!output) return '';
    if (format === 'default' || !showFormatSwitch) return output;
    if (meta?.formats && meta.formats[format]) {
      return meta.formats[format];
    }
    try {
      const bytes = utf8Encode(output);
      if (format === 'hex') return bytesToHex(bytes);
      if (format === 'base64') return bytesToBase64(bytes);
    } catch {
      return output;
    }
    return output;
  };

  const displayText = getFormattedOutput();

  const handleCopy = async () => {
    if (!displayText) return;
    const ok = await copyToClipboard(displayText);
    if (ok) {
      setCopied(true);
      showToast(t('common.copied'), 'success');
      setTimeout(() => setCopied(false), 1800);
    } else {
      showToast(t('common.copyFailed'), 'error');
    }
  };

  const formatOptions = showFormatSwitch
    ? [
        { value: 'default', label: meta?.formats ? t('formats.base64') : t('formats.text') },
        { value: 'hex', label: t('formats.hex') },
        ...(meta?.formats ? [] : [{ value: 'base64', label: t('formats.base64') }]),
      ]
    : [];

  return (
    <div className={cn('space-y-3', className)} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--color-text)]">{t('tryPanel.outputLabel')}</span>
        <div className="flex flex-wrap items-center gap-2">
          {showFormatSwitch && output && formatOptions.length > 1 ? (
            <div className="w-36 sm:w-44">
              <SegmentedControl
                size="sm"
                ariaLabel={t('tryPanel.formatLabel')}
                options={formatOptions}
                value={format}
                onChange={setFormat}
              />
            </div>
          ) : null}
          {onUseAsInput && output ? (
            <Button variant="secondary" icon={ArrowUp} onClick={() => onUseAsInput(displayText)}>
              {t('common.useAsInput')}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            icon={copied ? Check : Copy}
            onClick={handleCopy}
            disabled={!displayText}
          >
            {t('common.copy')}
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorMessage variant="error" message={error} />
      ) : (
        <div
          className={cn(
            'min-h-[88px] rounded-[var(--radius-control)] border bg-[var(--color-surface-inset)] p-4 font-mono text-sm sm:text-base break-all whitespace-pre-wrap ltr-island',
            displayText
              ? 'border-[var(--color-primary)]/40 text-[var(--color-text)]'
              : 'border-[var(--color-border)] text-[var(--color-text-muted)]'
          )}
        >
          {displayText || t('tryPanel.outputEmpty')}
        </div>
      )}

      {meta?.noteKey && !error ? (
        <ErrorMessage
          variant={meta.noteKey.includes('Warning') || meta.noteKey.includes('Legacy') || meta.noteKey.includes('NeverReuse') ? 'warning' : 'info'}
          message={t(meta.noteKey)}
        />
      ) : null}

      <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        <ShieldCheck className="w-4 h-4 text-[var(--color-status-secure)] shrink-0" aria-hidden="true" />
        <span>{t('app.processedLocally')}</span>
      </div>
    </div>
  );
}
