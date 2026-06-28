/* ===== Page-level error boundary =====
 * Catches render errors in a page so one crashing screen shows a fallback instead
 * of taking down the whole app (sidebar/shell stay alive). Reset by changing `key`
 * on navigation. */
import React from 'react';
import { PageError } from './States.jsx';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('Page crashed:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <PageError
          error={{ detail: 'حدث خطأ غير متوقّع في عرض هذه الصفحة.', code: String(this.state.error?.message || '').slice(0, 140) }}
          onRetry={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}
