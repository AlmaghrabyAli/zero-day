import { useEffect, useState } from 'react';
import { ArrowRight, Eye, Lock, Send, ShieldAlert, ShieldCheck, Unlock, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { base64ToBytes, bytesToBase64, utf8Decode, utf8Encode } from '../crypto/helpers/bytes.js';
import { randomBytes } from '../crypto/helpers/random.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Toggle } from '../components/ui/Toggle.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorMessage } from '../components/ui/ErrorMessage.jsx';
import { cn } from '../utils/cn.js';

function isSubtleAvailable() {
  return typeof globalThis !== 'undefined' && Boolean(globalThis.crypto?.subtle);
}

function tamperPlaintext(text) {
  const clean = String(text || '');
  if (!clean) return '[Modified message]';
  if (clean.includes('4')) return clean.replace('4', '9');
  if (clean.includes('09:00')) return clean.replace('09:00', '23:00');
  return `${clean} (altered by Eve)`;
}

export default function SecretChat() {
  const { t } = useTranslation();

  const [encryptionOn, setEncryptionOn] = useState(false);
  const [tamperOn, setTamperOn] = useState(false);
  const [message, setMessage] = useState('Meet at Gate 4 at 09:00');
  const [cryptoKey, setCryptoKey] = useState(null);
  const [subtleReady, setSubtleReady] = useState(isSubtleAvailable);
  const [sending, setSending] = useState(false);

  const [packet, setPacket] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isSubtleAvailable()) {
      return undefined;
    }
    globalThis.crypto.subtle
      .generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
      .then((key) => {
        if (active) {
          setCryptoKey(key);
          setSubtleReady(true);
        }
      })
      .catch(() => {
        if (active) setSubtleReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeStep = !encryptionOn ? 1 : tamperOn ? 3 : 2;

  const selectStep = (step) => {
    if (step === 1) {
      setEncryptionOn(false);
      setTamperOn(false);
    } else if (step === 2) {
      setEncryptionOn(true);
      setTamperOn(false);
    } else {
      setEncryptionOn(true);
      setTamperOn(true);
    }
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const raw = message.trim() ? message : t('secretChat.defaultMessage');
    setSending(true);

    try {
      if (!encryptionOn) {
        const delivered = tamperOn ? tamperPlaintext(raw) : raw;
        setPacket({
          encrypted: false,
          tampered: tamperOn,
          aliceText: raw,
          eveView: delivered,
          bobText: delivered,
          bobRejected: false,
          captionKey: tamperOn ? 'secretChat.captions.plainTampered' : 'secretChat.captions.plainClean',
        });
        return;
      }

      if (!subtleReady || !cryptoKey) {
        setPacket({
          encrypted: true,
          tampered: false,
          aliceText: raw,
          eveView: '',
          bobText: '',
          bobRejected: true,
          captionKey: 'secretChat.cryptoMissing',
        });
        return;
      }

      const iv = randomBytes(12);
      const plainBytes = utf8Encode(raw);
      const encryptedBuf = await globalThis.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        plainBytes
      );
      const cipherBytes = new Uint8Array(encryptedBuf);
      const wireBytes = new Uint8Array(cipherBytes);

      if (tamperOn && wireBytes.length > 0) {
        wireBytes[Math.floor(wireBytes.length / 2)] ^= 0xff;
      }

      const wireB64 = bytesToBase64(wireBytes);

      let bobText = '';
      let bobRejected = false;
      try {
        const decodedWire = base64ToBytes(wireB64);
        const decryptedBuf = await globalThis.crypto.subtle.decrypt(
          { name: 'AES-GCM', iv },
          cryptoKey,
          decodedWire
        );
        bobText = utf8Decode(new Uint8Array(decryptedBuf));
      } catch {
        bobRejected = true;
      }

      setPacket({
        encrypted: true,
        tampered: tamperOn,
        aliceText: raw,
        eveView: wireB64,
        bobText,
        bobRejected,
        captionKey: bobRejected ? 'secretChat.captions.encTampered' : 'secretChat.captions.encClean',
      });
    } finally {
      setSending(false);
    }
  };

  const steps = [
    { id: 1, num: '01', label: t('secretChat.steps.s1') },
    { id: 2, num: '02', label: t('secretChat.steps.s2') },
    { id: 3, num: '03', label: t('secretChat.steps.s3') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('nav.secretChat')} subtitle={t('secretChat.subtitle')} />

      {!subtleReady ? <ErrorMessage variant="warning" message={t('secretChat.cryptoMissing')} /> : null}

      {/* Guided 3-step scenario stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="group" aria-label={t('nav.secretChat')}>
        {steps.map((s) => {
          const isCurrent = activeStep === s.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => selectStep(s.id)}
              className={cn(
                'flex items-center gap-3 min-h-12 px-4 py-2.5 rounded-[var(--radius-control)] border text-sm font-semibold transition-colors duration-150 text-start',
                isCurrent
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-tint)] text-[var(--color-text)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-primary-border-hover)]'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'font-mono text-xs shrink-0 ltr-island',
                  isCurrent ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
                )}
              >
                {s.num}
              </span>
              <span className="min-w-0">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <Card>
        <form onSubmit={handleSend} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--color-border-subtle)] rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]">
            <div className="p-4">
              <Toggle
                id="secret-chat-encryption"
                checked={encryptionOn}
                onChange={setEncryptionOn}
                label={t('secretChat.encryptionToggle')}
                description={t('secretChat.encryptionDesc')}
              />
            </div>
            <div className="p-4">
              <Toggle
                id="secret-chat-tamper"
                checked={tamperOn}
                onChange={setTamperOn}
                label={t('secretChat.tamperToggle')}
                description={t('secretChat.tamperDesc')}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <Input
                id="secret-chat-message"
                label={t('secretChat.messageLabel')}
                placeholder={t('secretChat.messagePlaceholder')}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={240}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              icon={Send}
              loading={sending}
              disabled={!subtleReady && encryptionOn}
              className="sm:shrink-0"
            >
              {t('secretChat.send')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Network barrier label connector */}
      <div className="flex items-center gap-3 text-xs font-semibold tracking-wider text-[var(--color-text-muted)]">
        <span className="h-px flex-1 border-t border-dashed border-[var(--color-border)]" aria-hidden="true" />
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface-inset)] whitespace-nowrap">
          {encryptionOn ? (
            <Lock className="w-3.5 h-3.5 text-[var(--color-status-secure)]" aria-hidden="true" />
          ) : (
            <Unlock className="w-3.5 h-3.5 text-[var(--color-status-legacy)]" aria-hidden="true" />
          )}
          {t('secretChat.networkLabel')}
        </span>
        <span className="h-px flex-1 border-t border-dashed border-[var(--color-border)]" aria-hidden="true" />
      </div>

      {/* Three transmission stage panels: Alice — Eve (cobalt intercept) — Bob */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
        {/* Alice */}
        <Card className="lg:col-span-3 flex flex-col gap-4 border-[var(--color-primary)]/35">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center justify-center w-9 h-9 rounded-[var(--radius-control)] bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/30 text-[var(--color-primary)]">
              <User className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--color-text)]">{t('secretChat.alice')}</h2>
              <p className="text-xs text-[var(--color-text-muted)]">{t('secretChat.aliceRole')}</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {packet ? (
              <div className="p-3.5 rounded-[12px] rounded-ee-[4px] bg-[var(--color-primary-tint)] border border-[var(--color-primary)]/30 text-sm text-[var(--color-text)] break-words">
                {packet.aliceText}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">{t('secretChat.idlePanel')}</p>
            )}
          </div>
        </Card>

        {/* Animated transmission conduit Alice -> Eve */}
        <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-[var(--color-text-muted)]">
          <span className="w-full h-px border-t border-dashed border-[var(--color-primary)]/45 relative flex items-center justify-center overflow-visible">
            {packet ? (
              <span
                className="zd-packet-pulse absolute w-2 h-2 rounded-full bg-[var(--color-primary)]"
                style={{ boxShadow: '0 0 10px 2px var(--color-primary)' }}
                aria-hidden="true"
              />
            ) : null}
            <ArrowRight className="w-4 h-4 bg-[var(--color-bg)] px-0.5 text-[var(--color-primary)] relative z-10 rtl:rotate-180" aria-hidden="true" />
          </span>
        </div>

        {/* Eve (accent cobalt intercept bay) */}
        <Card
          className="lg:col-span-3 flex flex-col gap-4 border-[var(--color-accent)]/50"
          style={{ backgroundColor: 'color-mix(in srgb, var(--color-accent) 8%, var(--color-surface))' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="inline-flex shrink-0 items-center justify-center w-9 h-9 rounded-[var(--radius-control)] border border-[var(--color-accent)]/40 text-[var(--color-accent)]"
                style={{ backgroundColor: 'color-mix(in srgb, var(--color-accent) 16%, transparent)' }}
              >
                <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--color-text)]">{t('secretChat.eve')}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">{t('secretChat.eveRole')}</p>
              </div>
            </div>
            {packet ? (
              <span className="whitespace-nowrap shrink-0 px-2 py-0.5 rounded-[6px] text-[11px] font-semibold border border-[var(--color-accent)]/45 text-[var(--color-accent)] bg-[var(--color-surface)]">
                {packet.encrypted ? t('secretChat.encryptedBadge') : t('secretChat.readableBadge')}
              </span>
            ) : null}
          </div>

          <div className="flex-1 flex flex-col justify-center gap-2">
            {packet ? (
              <>
                <div
                  className={cn(
                    'p-3.5 rounded-[12px] border border-[var(--color-accent)]/40 bg-[var(--color-surface-inset)] text-sm break-all',
                    packet.encrypted ? 'font-mono text-xs text-[var(--color-accent)] ltr-island' : 'text-[var(--color-text)]'
                  )}
                >
                  {packet.eveView}
                </div>
                {packet.tampered ? (
                  <p className="text-xs font-medium text-[var(--color-accent)]">
                    {packet.encrypted ? t('secretChat.eveFlippedNote') : t('secretChat.eveModifiedNote')}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">{t('secretChat.idlePanel')}</p>
            )}
          </div>
        </Card>

        {/* Animated transmission conduit Eve -> Bob */}
        <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-[var(--color-text-muted)]">
          <span className={cn(
            'w-full h-px border-t border-dashed relative flex items-center justify-center overflow-visible',
            packet?.bobRejected ? 'border-[var(--color-status-broken)]/55' : 'border-[var(--color-primary)]/45'
          )}>
            {packet ? (
              <span
                className={cn(
                  'zd-packet-pulse absolute w-2 h-2 rounded-full',
                  packet.bobRejected ? 'bg-[var(--color-status-broken)]' : 'bg-[var(--color-primary)]'
                )}
                style={{
                  boxShadow: packet.bobRejected
                    ? '0 0 10px 2px var(--color-status-broken)'
                    : '0 0 10px 2px var(--color-primary)',
                  animationDelay: '0.55s',
                }}
                aria-hidden="true"
              />
            ) : null}
            <ArrowRight
              className={cn(
                'w-4 h-4 bg-[var(--color-bg)] px-0.5 relative z-10 rtl:rotate-180',
                packet?.bobRejected ? 'text-[var(--color-status-broken)]' : 'text-[var(--color-primary)]'
              )}
              aria-hidden="true"
            />
          </span>
        </div>

        {/* Bob */}
        <Card
          className={cn(
            'lg:col-span-3 flex flex-col gap-4',
            packet?.bobRejected
              ? 'border-[var(--color-status-broken-border)]'
              : packet?.encrypted
              ? 'border-[var(--color-status-secure-border)]'
              : ''
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  'inline-flex shrink-0 items-center justify-center w-9 h-9 rounded-[var(--radius-control)] border',
                  packet?.bobRejected
                    ? 'bg-[var(--color-status-broken-bg)] border-[var(--color-status-broken-border)] text-[var(--color-status-broken)]'
                    : packet?.encrypted
                    ? 'bg-[var(--color-status-secure-bg)] border-[var(--color-status-secure-border)] text-[var(--color-status-secure)]'
                    : 'bg-[var(--color-surface-inset)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                )}
              >
                {packet?.bobRejected ? (
                  <ShieldAlert className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--color-text)]">{t('secretChat.bob')}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">{t('secretChat.bobRole')}</p>
              </div>
            </div>
            {packet && !packet.encrypted && packet.tampered ? (
              <span className="whitespace-nowrap shrink-0 px-2 py-0.5 rounded-[6px] text-[11px] font-semibold border border-[var(--color-status-legacy-border)] text-[var(--color-status-legacy)] bg-[var(--color-status-legacy-bg)]">
                {t('secretChat.tamperedBadge')}
              </span>
            ) : null}
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {packet ? (
              packet.bobRejected ? (
                <ErrorMessage variant="error" message={t('secretChat.bobRejected')} />
              ) : (
                <div className="p-3.5 rounded-[12px] rounded-es-[4px] bg-[var(--color-surface-inset)] border border-[var(--color-border)] text-sm text-[var(--color-text)] break-words">
                  {packet.bobText}
                </div>
              )
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">{t('secretChat.idlePanel')}</p>
            )}
          </div>
        </Card>
      </div>

      {/* Single-sentence teaching caption */}
      <div aria-live="polite">
        <ErrorMessage
          variant={
            packet?.bobRejected
              ? 'error'
              : packet?.encrypted
              ? 'success'
              : packet?.tampered
              ? 'warning'
              : 'info'
          }
          message={t(packet ? packet.captionKey : 'secretChat.captions.idle')}
        />
      </div>
    </div>
  );
}
