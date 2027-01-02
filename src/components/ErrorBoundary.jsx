import { Component } from 'react';
import ErrorState from './ErrorState';

/** Shows a message in place of a page that crashed, instead of a blank site. Clears when `resetKey` changes. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="page">
      <ErrorState message="Something went wrong on this page. Reload it, or choose another page." onRetry={() => window.location.reload()} />
    </section>;
  }
}
