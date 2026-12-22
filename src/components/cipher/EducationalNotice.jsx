import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';

export function EducationalNotice({ status, className = '' }) {
  const { t } = useTranslation();

  if (status === 'legacy') {
    return (
      <ErrorMessage
        variant="warning"
        icon={ShieldAlert}
        message={`${t('notices.educationalOnly')} ${t('notices.desLegacy')}`}
        className={className}
      />
    );
  }

  if (status === 'educational') {
    return (
      <ErrorMessage
        variant="info"
        icon={AlertTriangle}
        message={t('notices.educationalOnly')}
        className={className}
      />
    );
  }

  if (status === 'not-encryption') {
    return (
      <ErrorMessage
        variant="info"
        icon={Info}
        message={t('notices.sha256OneWay')}
        className={className}
      />
    );
  }

  return null;
}
