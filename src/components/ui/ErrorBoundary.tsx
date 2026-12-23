import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Shows a recovery screen instead of a blank page if a component crashes while rendering. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("DocuMind AI crashed while rendering:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-card">
          <h1 className="text-lg font-semibold text-ink">Something went wrong</h1>
          <p className="mt-2 text-sm text-ink-2">
            The page hit an unexpected error. Your documents and saved chats are safe. Reload to
            continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign("/")}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Reload DocuMind AI
          </button>
        </div>
      </div>
    );
  }
}
