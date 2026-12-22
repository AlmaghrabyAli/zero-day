import { Component } from 'react';
import { ShieldAlert } from 'lucide-react';
import i18n from '../../i18n/index.js';
import { Button } from '../ui/Button.jsx';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally do not log user data or stack traces
  }

  handleReset = () => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.assign('/algorithms');
    }
  };

  render() {
    if (this.state.hasError) {
      const t = i18n.t.bind(i18n);
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center space-y-4 shadow-[var(--shadow-card)]">
            <div className="mx-auto w-12 h-12 rounded-full bg-[var(--color-status-broken-bg)] border border-[var(--color-status-broken-border)] flex items-center justify-center text-[var(--color-status-broken)]">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-h2 text-[var(--color-text)]">{t('errors.pageTitle')}</h1>
            <p className="text-sm text-[var(--color-text-muted)]">{t('errors.pageBody')}</p>
            <div className="pt-2">
              <Button variant="primary" onClick={this.handleReset}>
                {t('common.backToAlgorithms')}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
