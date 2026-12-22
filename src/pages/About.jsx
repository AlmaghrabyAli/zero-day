import { ShieldCheck, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import videosData from '../content/videos.json';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { VideoFacade } from '../components/ui/VideoFacade.jsx';

const TEAM_MEMBERS = [
  'Almaghraby Ali Abdalshafy',
  'Ahmed Walid Allam',
  'Mostafa Alaa Darwish',
  'Omar Osama Saber',
  'Ahmed Hammam Gabr',
];

export default function About() {
  const { t } = useTranslation();
  const rsaVideo = videosData.rsa || null;

  return (
    <div className="space-y-10 max-w-3xl">
      <PageHeader title={t('pages.about.title')} subtitle={t('pages.about.subtitle')} />

      <section className="space-y-3">
        <h2 className="text-h2 text-[var(--color-text)]">{t('about.missionTitle')}</h2>
        <p className="text-base text-[var(--color-text)] leading-relaxed">{t('about.missionBody')}</p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-6 border-y border-[var(--color-border-subtle)]">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--color-primary)]">
            {t('about.supervisorTitle')}
          </p>
          <p className="text-h3 text-[var(--color-text)]">{t('about.supervisorName')}</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-[var(--color-primary)]">{t('about.teamTitle')}</h2>
          </div>
          <ul className="space-y-2 text-sm text-[var(--color-text)]">
            {TEAM_MEMBERS.map((member) => (
              <li key={member} className="pb-2 border-b border-[var(--color-border-subtle)] last:border-b-0 last:pb-0">
                {member}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-h2 text-[var(--color-text)]">{t('about.videoTitle')}</h2>
        <VideoFacade video={rsaVideo} showChapters chaptersTitle={t('learn.chaptersTitle')} />
      </section>

      <Card raised className="flex items-start gap-3.5 border-[var(--color-status-secure-border)]/70">
        <ShieldCheck className="w-5 h-5 text-[var(--color-status-secure)] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-h3 text-[var(--color-text)]">{t('about.privacyTitle')}</h2>
          <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{t('about.privacyBody')}</p>
        </div>
      </Card>
    </div>
  );
}
