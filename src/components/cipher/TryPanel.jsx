import { useMemo, useState } from 'react';
import { CheckCircle2, Copy, KeyRound, Lock, RefreshCw, Unlock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCipher } from '../../hooks/useCipher.js';
import { useToast } from '../../hooks/useToast.js';
import { copyToClipboard } from '../../utils/clipboard.js';
import { getErrorMessage } from '../../utils/errors.js';
import { CRYPTO_CONFIG } from '../../crypto/config.js';
import { generateStrongPassword } from '../../crypto/aes.js';
import { generateRealRsaKeyPair } from '../../crypto/rsa.js';
import {
  STANDARD_ALPHABET,
  generateRandomAlphabet,
  resolveSubstitutionAlphabet,
} from '../../crypto/monoalphabetic.js';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { SegmentedControl } from '../ui/SegmentedControl.jsx';
import { Textarea } from '../ui/Textarea.jsx';
import { Accordion } from '../ui/Accordion.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { FieldRenderer } from './FieldRenderer.jsx';
import { ResultBlock } from './ResultBlock.jsx';
import { ExampleButton } from './ExampleButton.jsx';
import { EducationalNotice } from './EducationalNotice.jsx';

function buildDefaults(fields) {
  const obj = {};
  for (const f of fields || []) {
    obj[f.id] = Array.isArray(f.default)
      ? f.default.map((item) => (Array.isArray(item) ? [...item] : item))
      : f.default;
  }
  return obj;
}

export function TryPanel({ algorithm }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { cipher, loadingModule, running, run } = useCipher(algorithm.id);

  const [operation, setOperation] = useState('encrypt');
  const [text, setText] = useState('');
  const [paramOverrides, setParamOverrides] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [runError, setRunError] = useState(null);

  // Real RSA-OAEP in-memory key pair state (never saved to localStorage)
  const [rsaKeys, setRsaKeys] = useState(null);
  const [generatingRsa, setGeneratingRsa] = useState(false);

  const defaultParams = useMemo(() => buildDefaults(cipher?.fields), [cipher]);
  const params = paramOverrides ?? defaultParams;

  const mode = algorithm.mode; // 'crypt' | 'hash' | 'agreement'
  const isRsaReal = algorithm.id === 'rsa' && params.rsaMode === 'real';
  const isAes = algorithm.id === 'aes';
  const isMono = algorithm.id === 'monoalphabetic';
  const isByteAlgorithm = ['des', 'aes', 'sha256'].includes(algorithm.id) || isRsaReal;
  const monoMapping = useMemo(() => {
    if (!isMono) return null;
    const res = resolveSubstitutionAlphabet({
      keyword: params.keyword,
      customAlphabet: params.customAlphabet,
    });
    return res.ok ? res : null;
  }, [isMono, params.keyword, params.customAlphabet]);

  const visibleFields = useMemo(() => {
    if (!cipher?.fields) return [];
    return cipher.fields.filter((f) => {
      if (algorithm.id === 'rsa' && params.rsaMode === 'real') {
        return f.id === 'rsaMode';
      }
      return true;
    });
  }, [cipher, algorithm.id, params.rsaMode]);

  const basicFields = visibleFields.filter((f) => !f.advanced);
  const advancedFields = visibleFields.filter((f) => f.advanced);

  const updateParam = (id, val) => {
    setParamOverrides((prev) => {
      const next = { ...(prev ?? defaultParams), [id]: val };
      // If Hill matrix size switches between 2 and 3, reset matrix to a valid default
      if (algorithm.id === 'hill' && id === 'size') {
        next.matrix =
          String(val) === '3'
            ? [
                [6, 24, 1],
                [13, 16, 10],
                [20, 17, 15],
              ]
            : [
                [3, 3],
                [2, 5],
              ];
      }
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[id] && !(isMono && id === 'customAlphabet' && prev.keyword)) return prev;
      const copy = { ...prev };
      delete copy[id];
      if (isMono && id === 'customAlphabet') delete copy.keyword;
      return copy;
    });
  };

  const validateField = (field, value, allValues) => {
    if (typeof field.validate !== 'function') return null;
    return field.validate(value, allValues);
  };

  const handleFieldBlur = (field) => {
    const err = validateField(field, params[field.id], { ...params, text, operation });
    setFieldErrors((prev) => ({ ...prev, [field.id]: err || undefined }));
  };

  const handleTryExample = () => {
    if (!cipher?.examples?.length) return;
    const ex = cipher.examples[0];
    setOperation('encrypt');
    setText(ex.text ?? '');
    setParamOverrides((prev) => ({ ...(prev ?? defaultParams), ...(ex.params || {}) }));
    setFieldErrors({});
    setRunError(null);
    setResult(null);
  };

  const handleClear = () => {
    setText('');
    setResult(null);
    setRunError(null);
    setFieldErrors({});
  };

  const handleSwap = () => {
    if (!result?.output) return;
    setText(result.output);
    setResult(null);
    setRunError(null);
    if (mode === 'crypt') {
      setOperation((op) => (op === 'encrypt' ? 'decrypt' : 'encrypt'));
    }
  };

  const handleGeneratePassword = () => {
    const pw = generateStrongPassword(20);
    updateParam('password', pw);
    showToast(t('tryPanel.generatePassword'), 'info');
  };

  const handleGenerateMonoAlphabet = () => {
    const alpha = generateRandomAlphabet();
    updateParam('customAlphabet', alpha);
  };

  const handleGenerateRsaKeys = async () => {
    setGeneratingRsa(true);
    try {
      const res = await generateRealRsaKeyPair();
      if (res.ok) {
        setRsaKeys(res.meta);
        setRunError(null);
      } else {
        setRunError(getErrorMessage(t, res));
      }
    } finally {
      setGeneratingRsa(false);
    }
  };

  const handleCopyText = async (val) => {
    const ok = await copyToClipboard(val);
    showToast(ok ? t('common.copied') : t('common.copyFailed'), ok ? 'success' : 'error');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cipher) return;
    setRunError(null);

    const allValues = { ...params, text, operation };
    const nextErrors = {};
    for (const field of visibleFields) {
      const err = validateField(field, params[field.id], allValues);
      if (err) nextErrors[field.id] = err;
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const runParams = { ...params };
    if (isRsaReal) {
      if (!rsaKeys) {
        setRunError(t('errors.rsa.missingKey'));
        return;
      }
      runParams.publicKeyObj = rsaKeys.keyPair.publicKey;
      runParams.privateKeyObj = rsaKeys.keyPair.privateKey;
    }

    const res = await run(mode === 'crypt' ? operation : 'encrypt', text, runParams);
    if (res.ok) {
      setResult(res);
      setRunError(null);
    } else {
      setResult(null);
      setRunError(getErrorMessage(t, res));
    }
  };

  if (loadingModule) {
    return (
      <Card className="space-y-4">
        <Skeleton height="h-11" width="w-64" />
        <Skeleton height="h-32" width="w-full" />
        <Skeleton height="h-11" width="w-40" />
      </Card>
    );
  }

  const primaryLabel =
    mode === 'hash'
      ? t('common.hash')
      : mode === 'agreement'
      ? t('common.calculate')
      : operation === 'decrypt'
      ? t('common.decrypt')
      : t('common.encrypt');

  const PrimaryIcon = mode === 'crypt' && operation === 'decrypt' ? Unlock : Lock;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <Card className="lg:col-span-8">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {mode === 'crypt' ? (
            <SegmentedControl
              ariaLabel={t('tryPanel.operationLabel')}
              value={operation}
              onChange={(op) => {
                setOperation(op);
                setRunError(null);
              }}
              options={[
                { value: 'encrypt', label: t('common.encrypt') },
                { value: 'decrypt', label: t('common.decrypt') },
              ]}
            />
          ) : null}

          {mode !== 'agreement' ? (
            <Textarea
              id="try-input-text"
              label={
                mode === 'crypt' && operation === 'decrypt'
                  ? t('tryPanel.cipherInputLabel')
                  : t('tryPanel.inputLabel')
              }
              placeholder={t('tryPanel.inputPlaceholder')}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (runError) setRunError(null);
              }}
              maxLength={CRYPTO_CONFIG.MAX_INPUT_LENGTH}
              helper={isRsaReal ? t('tryPanel.byteLimitHint') : undefined}
              onCopy={() => handleCopyText(text)}
              onClear={handleClear}
              onSwap={result?.output && mode === 'crypt' ? handleSwap : undefined}
            />
          ) : null}

          {basicFields.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {basicFields.map((field) => (
                <div
                  key={field.id}
                  className={
                    field.type === 'matrix' || field.type === 'password' || (isMono && field.id === 'keyword')
                      ? 'sm:col-span-2'
                      : ''
                  }
                  onBlur={() => handleFieldBlur(field)}
                >
                  <FieldRenderer
                    field={field}
                    value={params[field.id]}
                    onChange={(v) => updateParam(field.id, v)}
                    error={fieldErrors[field.id]}
                    allValues={{ ...params, text, operation }}
                  />
                  {isAes && field.id === 'password' ? (
                    <div className="mt-2">
                      <Button variant="ghost" icon={KeyRound} onClick={handleGeneratePassword}>
                        {t('tryPanel.generatePassword')}
                      </Button>
                    </div>
                  ) : null}
                  {isMono && field.id === 'keyword' && monoMapping ? (
                    <div className="mt-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-inset)] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-text)]">
                          {t('tryPanel.monoMappingTitle')}
                        </span>
                        <span className="text-[11px] text-[var(--color-text-muted)]">
                          {monoMapping.source === 'custom'
                            ? t('tryPanel.monoMappingCustomNote')
                            : t('tryPanel.monoMappingKeywordNote')}
                        </span>
                      </div>
                      <div className="overflow-x-auto ltr-island">
                        <table className="border-collapse w-max min-w-full text-center font-mono text-xs">
                          <tbody>
                            <tr>
                              <th className="pe-2 py-1 text-start font-sans text-[11px] font-medium text-[var(--color-text-muted)]">
                                {t('tryPanel.monoMappingPlain')}
                              </th>
                              {STANDARD_ALPHABET.split('').map((ch) => (
                                <td key={`mp-${ch}`} className="px-1 py-1 text-[var(--color-text-muted)]">
                                  {ch}
                                </td>
                              ))}
                            </tr>
                            <tr className="border-t border-[var(--color-border-subtle)]">
                              <th className="pe-2 py-1 text-start font-sans text-[11px] font-medium text-[var(--color-primary)]">
                                {t('tryPanel.monoMappingCipher')}
                              </th>
                              {monoMapping.alphabet.split('').map((ch, idx) => (
                                <td key={`mc-${idx}`} className="px-1 py-1 font-semibold text-[var(--color-text)]">
                                  {ch}
                                </td>
                              ))}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {isRsaReal ? (
            <Card raised className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--color-text)]">{t('tryPanel.rsaKeysTitle')}</h3>
                <Button
                  variant="secondary"
                  icon={RefreshCw}
                  loading={generatingRsa}
                  onClick={handleGenerateRsaKeys}
                >
                  {generatingRsa ? t('tryPanel.rsaGenerating') : t('tryPanel.rsaGenerate')}
                </Button>
              </div>
              <ErrorMessage variant="warning" message={t('tryPanel.rsaPrivateWarning')} />
              {rsaKeys ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        {t('tryPanel.rsaPublicKey')}
                      </span>
                      <Button
                        variant="ghost"
                        icon={Copy}
                        onClick={() => handleCopyText(JSON.stringify(rsaKeys.publicJwk))}
                      >
                        {t('common.copy')}
                      </Button>
                    </div>
                    <pre className="p-3 rounded-[var(--radius-control)] bg-[var(--color-input-bg)] border border-[var(--color-border)] text-xs font-mono overflow-x-auto max-h-24 ltr-island">
                      {JSON.stringify(rsaKeys.publicJwk, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        {t('tryPanel.rsaPrivateKey')}
                      </span>
                      <Button
                        variant="ghost"
                        icon={Copy}
                        onClick={() => handleCopyText(JSON.stringify(rsaKeys.privateJwk))}
                      >
                        {t('common.copy')}
                      </Button>
                    </div>
                    <pre className="p-3 rounded-[var(--radius-control)] bg-[var(--color-input-bg)] border border-[var(--color-border)] text-xs font-mono overflow-x-auto max-h-24 ltr-island">
                      {JSON.stringify(rsaKeys.privateJwk, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : null}
            </Card>
          ) : null}

          {advancedFields.length > 0 ? (
            <Accordion title={t('common.advanced')}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {advancedFields.map((field) => (
                  <div
                    key={field.id}
                    className={isMono && field.id === 'customAlphabet' ? 'sm:col-span-2' : ''}
                    onBlur={() => handleFieldBlur(field)}
                  >
                    <FieldRenderer
                      field={field}
                      value={params[field.id]}
                      onChange={(v) => updateParam(field.id, v)}
                      error={fieldErrors[field.id]}
                      allValues={{ ...params, text, operation }}
                    />
                    {isMono && field.id === 'customAlphabet' ? (
                      <div className="mt-2">
                        <Button variant="secondary" icon={RefreshCw} onClick={handleGenerateMonoAlphabet}>
                          {t('tryPanel.monoRandomAlphabet')}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
              {isAes && params.aesMode === 'CBC' ? (
                <div className="mt-4">
                  <ErrorMessage variant="warning" message={t('notices.aesCbcWarning')} />
                </div>
              ) : null}
            </Accordion>
          ) : null}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <Button type="submit" variant="primary" icon={PrimaryIcon} loading={running} className="sm:min-w-[160px]">
              {primaryLabel}
            </Button>
            {cipher?.examples?.length > 0 ? <ExampleButton onClick={handleTryExample} /> : null}
            <Button variant="ghost" onClick={handleClear}>
              {t('common.clear')}
            </Button>
          </div>
        </form>

        <div className="mt-6 pt-6 border-t border-[var(--color-border)] space-y-4">
          <ResultBlock
            output={result?.output || ''}
            meta={result?.meta || null}
            error={runError}
            showFormatSwitch={isByteAlgorithm}
            onUseAsInput={mode === 'crypt' ? handleSwap : undefined}
          />

          {/* One-Time Pad generated key readout */}
          {algorithm.id === 'one-time-pad' && result?.meta?.key ? (
            <Card raised className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  {t('tryPanel.generatedOtpKey')}
                </span>
                <Button variant="secondary" icon={Copy} onClick={() => handleCopyText(result.meta.key)}>
                  {t('common.copy')}
                </Button>
              </div>
              <p className="font-mono text-sm break-all text-[var(--color-primary)] ltr-island">
                {result.meta.key}
              </p>
            </Card>
          ) : null}

          {/* Diffie-Hellman side-by-side breakdown */}
          {algorithm.id === 'diffie-hellman' && result?.meta ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Card raised className="space-y-1">
                  <p className="text-xs font-medium text-[var(--color-text-muted)]">{t('tryPanel.dhAlicePublic')}</p>
                  <p className="font-mono text-lg font-bold text-[var(--color-text)] ltr-island">A = {result.meta.A}</p>
                  <p className="text-xs font-mono text-[var(--color-primary)] ltr-island">
                    {t('tryPanel.dhAliceSecret')}: {result.meta.sharedAlice}
                  </p>
                </Card>
                <Card raised className="space-y-1">
                  <p className="text-xs font-medium text-[var(--color-text-muted)]">{t('tryPanel.dhBobPublic')}</p>
                  <p className="font-mono text-lg font-bold text-[var(--color-text)] ltr-island">B = {result.meta.B}</p>
                  <p className="text-xs font-mono text-[var(--color-primary)] ltr-island">
                    {t('tryPanel.dhBobSecret')}: {result.meta.sharedBob}
                  </p>
                </Card>
              </div>
              {result.meta.match ? (
                <ErrorMessage variant="success" icon={CheckCircle2} message={t('tryPanel.dhSharedMatch')} />
              ) : null}
            </div>
          ) : null}

          {/* RSA learn mode derived keys */}
          {algorithm.id === 'rsa' && result?.meta?.mode === 'learn' ? (
            <Card raised className="space-y-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">{t('tryPanel.rsaLearnKeys')}</h3>
              <div className="grid grid-cols-3 gap-3 text-sm font-mono ltr-island">
                <div>
                  <span className="block text-xs text-[var(--color-text-muted)]">n</span>
                  <span className="font-semibold text-[var(--color-text)]">{result.meta.n}</span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--color-text-muted)]">φ(n)</span>
                  <span className="font-semibold text-[var(--color-text)]">{result.meta.phi}</span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--color-text-muted)]">d</span>
                  <span className="font-semibold text-[var(--color-primary)]">{result.meta.d}</span>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </Card>

      <aside className="lg:col-span-4 space-y-5">
        <EducationalNotice status={algorithm.status} />
        <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-2.5">
          <h2 className="text-h3 text-[var(--color-text)]">{t(algorithm.nameKey)}</h2>
          <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{t(algorithm.descriptionKey)}</p>
          {algorithm.id === 'aes' ? (
            <p className="text-xs text-[var(--color-text-muted)] pt-2">
              PBKDF2-SHA-256 · <span className="font-mono ltr-island">{CRYPTO_CONFIG.PBKDF2_ITERATIONS.toLocaleString('en-US')}</span> iterations · random 16-byte salt &amp; fresh IV.
            </p>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
