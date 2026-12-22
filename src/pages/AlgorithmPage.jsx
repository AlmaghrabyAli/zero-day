import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Eye, HelpCircle, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getAlgorithmById } from '../data/algorithms.js';
import { Breadcrumbs } from '../components/layout/Breadcrumbs.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { CategoryChip } from '../components/ui/CategoryChip.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { TryPanel } from '../components/cipher/TryPanel.jsx';
import { EnigmaMachine } from '../components/enigma/EnigmaMachine.jsx';
import { CaesarWheel } from '../components/visualizers/CaesarWheel.jsx';
import { VigenereTable } from '../components/visualizers/VigenereTable.jsx';
import { RsaSteps } from '../components/visualizers/RsaSteps.jsx';
import { AvalancheView } from '../components/visualizers/AvalancheView.jsx';
import { PlayfairVisualizer } from '../components/visualizers/PlayfairVisualizer.jsx';
import { RailFenceVisualizer } from '../components/visualizers/RailFenceVisualizer.jsx';
import { RowColumnVisualizer } from '../components/visualizers/RowColumnVisualizer.jsx';
import { MonoalphabeticVisualizer } from '../components/visualizers/MonoalphabeticVisualizer.jsx';
import { HillVisualizer } from '../components/visualizers/HillVisualizer.jsx';
import { OtpVisualizer } from '../components/visualizers/OtpVisualizer.jsx';
import { DesVisualizer } from '../components/visualizers/DesVisualizer.jsx';
import { AesVisualizer } from '../components/visualizers/AesVisualizer.jsx';
import { DiffieHellmanVisualizer } from '../components/visualizers/DiffieHellmanVisualizer.jsx';
import { LearnView } from '../components/learn/LearnView.jsx';
import { QuizPlayer } from '../components/learn/QuizPlayer.jsx';
import NotFound from './NotFound.jsx';

const VALID_TABS = new Set(['try', 'visualize', 'learn', 'quiz']);

export default function AlgorithmPage() {
  const { t } = useTranslation();
  const { id, tab } = useParams();
  const navigate = useNavigate();

  const algorithm = getAlgorithmById(id);
  if (!algorithm) return <NotFound />;

  if (!tab || !VALID_TABS.has(tab)) {
    return <Navigate to={`/algorithms/${algorithm.id}/try`} replace />;
  }

  const tabs = [
    { id: 'try', label: t('tabs.try'), icon: Play },
    { id: 'visualize', label: t('tabs.visualize'), icon: Eye },
    { id: 'learn', label: t('tabs.learn'), icon: BookOpen },
    { id: 'quiz', label: t('tabs.quiz'), icon: HelpCircle },
  ];

  const renderVisualize = () => {
    if (algorithm.id === 'caesar') return <CaesarWheel />;
    if (algorithm.id === 'monoalphabetic') return <MonoalphabeticVisualizer />;
    if (algorithm.id === 'vigenere') return <VigenereTable />;
    if (algorithm.id === 'rsa') return <RsaSteps />;
    if (algorithm.id === 'sha256') return <AvalancheView />;
    if (algorithm.id === 'playfair') return <PlayfairVisualizer />;
    if (algorithm.id === 'rail-fence') return <RailFenceVisualizer />;
    if (algorithm.id === 'row-column') return <RowColumnVisualizer />;
    if (algorithm.id === 'hill') return <HillVisualizer />;
    if (algorithm.id === 'one-time-pad') return <OtpVisualizer />;
    if (algorithm.id === 'des') return <DesVisualizer />;
    if (algorithm.id === 'aes') return <AesVisualizer />;
    if (algorithm.id === 'diffie-hellman') return <DiffieHellmanVisualizer />;
    if (algorithm.id === 'enigma') {
      return (
        <EmptyState
          icon={Eye}
          title={t('tabs.visualize')}
          description={t('visualizer.enigmaInTry')}
          actionLabel={t('visualizer.goToTry')}
          onAction={() => navigate(`/algorithms/${algorithm.id}/try`)}
        />
      );
    }
    return (
      <EmptyState
        icon={Eye}
        title={t('visualizer.noVisualizerTitle')}
        description={t('visualizer.noVisualizerDesc')}
        actionLabel={t('visualizer.goToLearn')}
        onAction={() => navigate(`/algorithms/${algorithm.id}/learn`)}
      />
    );
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: t('nav.algorithms'), to: '/algorithms' },
          { label: t(algorithm.nameKey) },
        ]}
      />

      <PageHeader
        title={t(algorithm.nameKey)}
        subtitle={t(algorithm.descriptionKey)}
        badges={
          <>
            <StatusBadge status={algorithm.status} />
            <span className="text-[var(--color-border)]" aria-hidden="true">·</span>
            <CategoryChip
              label={
                algorithm.technique
                  ? `${t(`categories.${algorithm.category}`)} · ${t(`techniques.${algorithm.technique}`)}`
                  : t(`categories.${algorithm.category}`)
              }
            />
          </>
        }
      />

      <Tabs
        tabs={tabs}
        activeId={tab}
        ariaLabel={t(algorithm.nameKey)}
        onChange={(nextTab) => navigate(`/algorithms/${algorithm.id}/${nextTab}`)}
      />

      <div role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-2">
        {tab === 'try' ? (
          algorithm.id === 'enigma' ? (
            <EnigmaMachine key={algorithm.id} />
          ) : (
            <TryPanel key={algorithm.id} algorithm={algorithm} />
          )
        ) : null}
        {tab === 'visualize' ? renderVisualize() : null}
        {tab === 'learn' ? <LearnView key={algorithm.id} algorithmId={algorithm.id} /> : null}
        {tab === 'quiz' ? <QuizPlayer key={algorithm.id} algorithmId={algorithm.id} /> : null}
      </div>
    </div>
  );
}
