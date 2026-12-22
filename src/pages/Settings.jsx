import { useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../hooks/useTheme.js';
import { usePresenterMode } from '../hooks/usePresenterMode.js';
import { useGameProgress } from '../hooks/useGameProgress.js';
import { useToast } from '../hooks/useToast.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Toggle } from '../components/ui/Toggle.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Modal } from '../components/ui/Modal.jsx';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const {
    presenterMode,
    setPresenterMode,
    motionSetting,
    setMotionSetting,
  } = usePresenterMode();
  const { resetProgress } = useGameProgress();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleResetProgress = () => {
    resetProgress();
    setConfirmOpen(false);
    showToast(t('settings.resetDone'), 'success');
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <PageHeader title={t('pages.settings.title')} subtitle={t('pages.settings.subtitle')} />

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border-subtle)] overflow-hidden">
        {/* Language */}
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">{t('settings.languageTitle')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">{t('settings.languageDesc')}</p>
          </div>
          <SegmentedControl
            ariaLabel={t('settings.languageTitle')}
            value={i18n.language === 'ar' ? 'ar' : 'en'}
            onChange={(lng) => i18n.changeLanguage(lng)}
            options={[
              { value: 'en', label: 'English (LTR)' },
              { value: 'ar', label: 'العربية (RTL)' },
            ]}
          />
        </div>

        {/* Theme */}
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">{t('settings.themeTitle')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">{t('settings.themeDesc')}</p>
          </div>
          <SegmentedControl
            ariaLabel={t('settings.themeTitle')}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'dark', label: t('theme.dark') },
              { value: 'light', label: t('theme.light') },
              { value: 'system', label: t('theme.system') },
            ]}
          />
        </div>

        {/* Motion */}
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">{t('settings.motionTitle')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">{t('settings.motionDesc')}</p>
          </div>
          <SegmentedControl
            ariaLabel={t('settings.motionTitle')}
            value={motionSetting}
            onChange={setMotionSetting}
            options={[
              { value: 'system', label: t('settings.motionSystem') },
              { value: 'reduce', label: t('settings.motionReduce') },
              { value: 'full', label: t('settings.motionFull') },
            ]}
          />
        </div>

        {/* Presenter Mode */}
        <div className="p-5 sm:p-6">
          <Toggle
            id="settings-presenter-toggle"
            label={t('settings.presenterTitle')}
            description={t('settings.presenterDesc')}
            checked={presenterMode}
            onChange={setPresenterMode}
          />
        </div>
      </div>

      {/* Privacy Card */}
      <Card raised className="space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--color-status-secure)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-h3 text-[var(--color-text)]">{t('settings.privacyTitle')}</h2>
            <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{t('settings.privacyBody')}</p>
          </div>
        </div>
        <div className="pt-1">
          <Button variant="secondary" icon={Trash2} onClick={() => setConfirmOpen(true)}>
            {t('settings.resetProgress')}
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('settings.resetConfirmTitle')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              {t('settings.cancel')}
            </Button>
            <Button variant="danger" onClick={handleResetProgress}>
              {t('settings.confirmReset')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--color-text-muted)]">{t('settings.resetConfirmBody')}</p>
      </Modal>
    </div>
  );
}
