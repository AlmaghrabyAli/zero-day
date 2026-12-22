import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Flame, Shield, Star, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import missionsData from '../data/missions.json';
import { useGameProgress } from '../hooks/useGameProgress.js';
import { computeRankKey } from '../components/game/puzzleGenerator.js';
import { Breadcrumbs } from '../components/layout/Breadcrumbs.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { SpotlightCard } from '../components/ui/SpotlightCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { CharacterAvatar } from '../components/game/CharacterAvatar.jsx';
import { DialogueBox } from '../components/game/DialogueBox.jsx';
import { MissionPuzzle } from '../components/game/MissionPuzzle.jsx';
import NotFound from './NotFound.jsx';

function StarRow({ count = 0, label }) {
  return (
    <div className="inline-flex items-center gap-1" aria-label={label} role="img">
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className="w-4 h-4"
          aria-hidden="true"
          style={{
            color: n <= count ? 'var(--color-status-legacy)' : 'var(--color-border)',
            fill: n <= count ? 'var(--color-status-legacy)' : 'transparent',
          }}
        />
      ))}
    </div>
  );
}

function DifficultyDots({ level = 1 }) {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className="w-1.5 h-1.5 rounded-full"
          style={{
            backgroundColor: n <= level ? 'var(--color-primary)' : 'var(--color-border)',
          }}
        />
      ))}
    </span>
  );
}

function getMissionSpeaker(cipherId) {
  if (cipherId === 'caesar') return 'caesar';
  if (cipherId === 'vigenere' || cipherId === 'rsa') return 'eve';
  if (cipherId === 'rail-fence' || cipherId === 'playfair') return 'pixel';
  return 'chief';
}

function MissionHub() {
  const { t, i18n } = useTranslation();
  const { progress, stats } = useGameProgress();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';

  const totalStars = missionsData.length * 3;
  const earnedStars = missionsData.reduce((sum, m) => sum + (progress[m.id]?.stars || 0), 0);
  const completedCount = missionsData.filter((m) => (progress[m.id]?.stars || 0) > 0).length;
  const rankKey = computeRankKey(stats?.bestScore || 0, earnedStars);

  return (
    <div className="space-y-8">
      <PageHeader title={t('nav.game')} subtitle={t('game.subtitle')} />

      {/* Competitive Stats Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[var(--color-primary-tint)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs text-[var(--color-text-muted)]">{t('game.rankLabel')}</span>
            <span className="block text-sm font-bold text-[var(--color-text)] truncate">
              {t(`game.ranks.${rankKey}`)}
            </span>
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-xs text-[var(--color-text-muted)]">{t('game.bestScoreLabel')}</span>
            <span className="font-mono text-lg font-bold text-[var(--color-text)] ltr-island">
              {stats?.bestScore || 0}
            </span>
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#F43F5E]/15 text-[#F43F5E] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-xs text-[var(--color-text-muted)]">{t('game.bestStreakLabel')}</span>
            <span className="font-mono text-lg font-bold text-[var(--color-text)] ltr-island">
              {stats?.bestStreak || 0}×
            </span>
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-xs text-[var(--color-text-muted)]">{t('game.missionProgressLabel')}</span>
            <span className="font-mono text-lg font-bold text-[var(--color-text)] ltr-island">
              {completedCount} / {missionsData.length}
            </span>
          </div>
        </div>
      </div>

      {/* Overall Stars Progress Rail */}
      <div className="space-y-3 pb-6 border-b border-[var(--color-border-subtle)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--color-text)]">
          <span>{t('game.progressLabel', { earned: earnedStars, total: totalStars })}</span>
          <span className="font-mono text-[var(--color-status-legacy)] ltr-island">
            {earnedStars} / {totalStars}
          </span>
        </div>
        <ProgressBar
          value={earnedStars}
          max={totalStars}
          label={t('game.progressLabel', { earned: earnedStars, total: totalStars })}
          color="var(--color-status-legacy)"
        />
        <p className="text-xs text-[var(--color-text-muted)]">{t('game.roundsPerLevel')}</p>
      </div>

      {/* 6 Escalating 3D Vault Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {missionsData.map((mission, idx) => {
          const stars = progress[mission.id]?.stars || 0;
          const highScore = progress[mission.id]?.highScore || 0;
          const done = stars > 0;
          const speaker = getMissionSpeaker(mission.cipherId);
          return (
            <Link
              key={mission.id}
              to={`/game/${mission.id}`}
              className="group focus-visible:outline-none rounded-[var(--radius-card)] zd-fade-up"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <SpotlightCard className="h-full justify-between gap-5 group-focus-visible:ring-2 group-focus-visible:ring-[var(--color-primary)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CharacterAvatar speaker={speaker} size={52} />
                      <div className="space-y-1">
                        <span
                          aria-hidden="true"
                          className="block font-mono text-xs font-semibold text-[var(--color-text-muted)] ltr-island"
                        >
                          LVL {String(idx + 1).padStart(2, '0')}
                        </span>
                        <DifficultyDots level={mission.difficulty || 1} />
                      </div>
                    </div>
                    <StarRow
                      count={stars}
                      label={done ? t('game.starsEarned', { stars }) : t('game.notStarted')}
                    />
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[var(--color-primary)]">
                      {mission.subtitle[lang] || mission.subtitle.en}
                    </p>
                    <h2 className="text-h3 text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">
                      {mission.title[lang] || mission.title.en}
                    </h2>
                  </div>

                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {mission.brief[lang] || mission.brief.en}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)]">
                    <span>{done ? t('game.replayMission') : t('game.playMission')}</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                  {highScore > 0 ? (
                    <span className="font-mono text-xs text-[var(--color-status-legacy)] ltr-island">
                      {highScore} pts
                    </span>
                  ) : null}
                </div>
              </SpotlightCard>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function MissionPlayer({ mission }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { saveMissionResult, recordBestStreak } = useGameProgress();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';

  const [stage, setStage] = useState('dialogue'); // dialogue | puzzle | result
  const [earnedStars, setEarnedStars] = useState(0);
  const [levelScore, setLevelScore] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);

  const nextMission = missionsData.find((m) => m.order === mission.order + 1) || null;

  const handleWin = ({ stars, score, streak }) => {
    setEarnedStars(stars);
    setLevelScore(score);
    saveMissionResult(mission.id, stars, score, streak);
    setStage('result');
  };

  const handleReplay = () => {
    setPlayNonce((n) => n + 1);
    setStage('puzzle');
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: t('nav.home'), to: '/' },
          { label: t('nav.game'), to: '/game' },
          { label: mission.title[lang] || mission.title.en },
        ]}
      />

      <PageHeader
        title={mission.title[lang] || mission.title.en}
        subtitle={mission.brief[lang] || mission.brief.en}
      />

      {stage === 'dialogue' ? (
        <DialogueBox lines={mission.dialogue} onComplete={() => setStage('puzzle')} />
      ) : null}

      {stage === 'puzzle' ? (
        <MissionPuzzle
          key={`${mission.id}-${playNonce}`}
          mission={mission}
          onWin={handleWin}
          onStreakUpdate={recordBestStreak}
        />
      ) : null}

      {stage === 'result' ? (
        <Card className="max-w-2xl text-center space-y-5 py-8 border-2 border-[#22C55E]/50">
          <div className="flex items-center justify-center gap-4">
            <CharacterAvatar speaker="chief" mood="cheer" size={76} />
            <CharacterAvatar speaker="eve" mood="shock" size={56} />
          </div>
          <div className="space-y-2">
            <h2 className="text-h1 text-[var(--color-text)]">{t('game.resultTitle')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('game.resultBody', { cipher: mission.subtitle[lang] || mission.subtitle.en })}
            </p>
          </div>
          <div className="flex flex-col items-center gap-3">
            <StarRow count={earnedStars} label={t('game.starsEarned', { stars: earnedStars })} />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {t('game.starsEarned', { stars: earnedStars })}
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] font-mono text-sm font-bold text-[var(--color-primary)]">
              <Trophy className="w-4 h-4 text-[var(--color-status-legacy)]" aria-hidden="true" />
              <span>{t('game.totalScore', { points: levelScore })}</span>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {t('game.starHintNote')} {t('game.starWrongNote')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button variant="secondary" onClick={handleReplay}>
              {t('game.replayMission')}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/game')}>
              {t('game.backToMissions')}
            </Button>
            {nextMission ? (
              <Button variant="primary" icon={ArrowRight} onClick={() => navigate(`/game/${nextMission.id}`)}>
                {t('game.nextMission')}
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function Game() {
  const { missionId } = useParams();

  if (!missionId) {
    return <MissionHub />;
  }

  const mission = missionsData.find((m) => m.id === missionId);
  if (!mission) {
    return <NotFound />;
  }

  return <MissionPlayer key={mission.id} mission={mission} />;
}
