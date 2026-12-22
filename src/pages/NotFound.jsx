import { Link, useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState.jsx';

export default function NotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="py-10 sm:py-16 max-w-lg mx-auto space-y-5">
      <div className="text-center font-mono text-6xl sm:text-7xl font-bold tracking-[-0.04em] text-[var(--color-border)] select-none ltr-island" aria-hidden="true">
        404
      </div>
      <EmptyState
        icon={Home}
        headingLevel="h1"
        title={t('errors.notFoundTitle')}
        description={t('errors.notFoundBody')}
        actionLabel={t('common.backHome')}
        onAction={() => navigate('/')}
      />
      <div className="text-center">
        <Link to="/algorithms" className="text-sm font-medium text-[var(--color-primary)] hover:underline">
          {t('common.backToAlgorithms')}
        </Link>
      </div>
    </div>
  );
}
