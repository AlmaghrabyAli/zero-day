import { useState } from 'react';
import { Binary } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { factorRsaSmall } from '../crypto/attackLab.js';
import { Breadcrumbs } from '../components/layout/Breadcrumbs.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorMessage } from '../components/ui/ErrorMessage.jsx';
import { ExampleButton } from '../components/cipher/ExampleButton.jsx';

export default function RsaFactoring() {
  const { t } = useTranslation();

  const [nVal, setNVal] = useState('3233');
  const [eVal, setEVal] = useState('17');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFactor = (e) => {
    if (e) e.preventDefault();
    setError(null);
    const res = factorRsaSmall(nVal, eVal);
    if (res.ok) {
      setResult(res);
    } else {
      setResult(null);
      setError(t(res.errorKey));
    }
  };

  const handleExample = () => {
    setNVal('3233');
    setEVal('17');
    setError(null);
    setResult(null);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: t('nav.attackLab'), to: '/attack-lab' },
          { label: t('attackLab.tools.rsaFactoring.title') },
        ]}
      />

      <PageHeader
        title={t('attackLab.tools.rsaFactoring.title')}
        subtitle={t('attackLab.tools.rsaFactoring.description')}
      />

      <Card>
        <form onSubmit={handleFactor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="attack-rsa-n"
              label={t('attackLab.rsa.nLabel')}
              helper={t('attackLab.rsa.nHelper')}
              value={nVal}
              onChange={(e) => {
                setNVal(e.target.value);
                if (error) setError(null);
              }}
              mono
              dir="ltr"
              inputMode="numeric"
            />
            <Input
              id="attack-rsa-e"
              label={t('attackLab.rsa.eLabel')}
              helper={t('attackLab.rsa.eHelper')}
              value={eVal}
              onChange={(e) => {
                setEVal(e.target.value);
                if (error) setError(null);
              }}
              mono
              dir="ltr"
              inputMode="numeric"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button type="submit" variant="primary" icon={Binary}>
              {t('attackLab.rsa.factor')}
            </Button>
            <ExampleButton onClick={handleExample} />
          </div>
        </form>
      </Card>

      {error ? <ErrorMessage variant="warning" message={error} /> : null}

      {result ? (
        <Card raised className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3 text-[var(--color-text)]">{t('attackLab.rsa.resultTitle')}</h2>
            <span className="text-xs font-mono text-[var(--color-text-muted)] ltr-island">
              {t('attackLab.rsa.timeTaken', { ms: result.elapsedMs })}
            </span>
          </div>

          {/* Recessed single grid instead of nested Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border-subtle)] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] overflow-hidden font-mono ltr-island">
            <div className="p-4 space-y-1">
              <span className="block text-xs text-[var(--color-text-muted)]">p</span>
              <span className="text-xl font-bold text-[var(--color-text)] break-all">{result.p}</span>
            </div>
            <div className="p-4 space-y-1">
              <span className="block text-xs text-[var(--color-text-muted)]">q</span>
              <span className="text-xl font-bold text-[var(--color-text)] break-all">{result.q}</span>
            </div>
            <div className="p-4 space-y-1">
              <span className="block text-xs text-[var(--color-text-muted)]">φ(n)</span>
              <span className="text-xl font-bold text-[var(--color-text)] break-all">{result.phi}</span>
            </div>
            <div className="p-4 space-y-1 bg-[var(--color-primary-tint)]/60">
              <span className="block text-xs text-[var(--color-primary)]">d</span>
              <span className="text-xl font-bold text-[var(--color-primary)] break-all">
                {result.d ?? '—'}
              </span>
            </div>
          </div>

          {!result.isSemiprime ? (
            <ErrorMessage variant="warning" message={t('attackLab.rsa.notSemiprime')} />
          ) : null}
          {result.eWarning ? <ErrorMessage variant="warning" message={t(result.eWarning)} /> : null}
        </Card>
      ) : null}

      <ErrorMessage variant="info" message={t('attackLab.rsa.tooLargeTeaching')} />
    </div>
  );
}
