import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button.jsx';

export function ExampleButton({ onClick, disabled = false, className = '' }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      icon={Sparkles}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {t('common.tryExample')}
    </Button>
  );
}
