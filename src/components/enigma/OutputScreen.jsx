import { Check, Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatGroups } from '../../utils/format.js';
import { copyToClipboard } from '../../utils/clipboard.js';
import { useToast } from '../../hooks/useToast.js';

export function OutputScreen({ output = '', onClear, label }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const grouped = formatGroups(output.replace(/[^A-Za-z]/g, '').toUpperCase(), 5);
  const display = output && !/^[A-Za-z\s]*$/.test(output) ? output : grouped;

  const handleCopy = async () => {
    if (!display) return;
    const ok = await copyToClipboard(display);
    if (ok) {
      setCopied(true);
      showToast(t('common.copied'), 'success');
      setTimeout(() => setCopied(false), 1600);
    } else {
      showToast(t('common.copyFailed'), 'error');
    }
  };

  return (
    <div
      className="rounded-[10px] border border-[var(--machine-edge)] p-3.5 sm:p-4 space-y-2"
      style={{
        backgroundColor: '#090c11',
        boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.8), 0 1px 0 rgba(255, 255, 255, 0.04)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span dir="auto" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--machine-brass)]">
          {label}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!display}
            onClick={handleCopy}
            aria-label={t('common.copy')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[6px] text-xs font-medium text-[#94A6C0] hover:text-[#EDF2F8] hover:bg-white/10 disabled:opacity-40 transition-colors duration-150"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{t('common.copy')}</span>
          </button>
          <button
            type="button"
            disabled={!display}
            onClick={onClear}
            aria-label={t('common.clear')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[6px] text-xs font-medium text-[#94A6C0] hover:text-[#F87171] hover:bg-white/10 disabled:opacity-40 transition-colors duration-150"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('common.clear')}</span>
          </button>
        </div>
      </div>
      <div
        aria-live="polite"
        className="min-h-[44px] font-mono text-base sm:text-lg tracking-[0.14em] break-words text-[var(--machine-lamp-on)] drop-shadow-[0_0_8px_rgba(255,190,85,0.22)]"
      >
        {display || <span className="text-[#94A6C0]/40">-----</span>}
      </div>
    </div>
  );
}
