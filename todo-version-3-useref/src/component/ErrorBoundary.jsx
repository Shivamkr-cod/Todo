import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    try {
      const appKeys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('todo_') || key.startsWith('focus_'))) {
          appKeys.push(key);
        }
      }
      appKeys.forEach((key) => localStorage.removeItem(key));
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5 text-center">
          <div className="card shadow-sm p-4 mx-auto" style={{ maxWidth: '500px' }}>
            <h2 className="text-danger mb-2">Oops, something broke</h2>
            <p className="text-muted mb-4">
              The page ran into a problem. Try reloading first, or clear this app&apos;s saved data if it keeps happening.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button className="btn btn-primary" onClick={this.handleReload}>
                Reload Page
              </button>
              <button className="btn btn-outline-secondary" onClick={this.handleReset}>
                Reset Saved Tasks
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
