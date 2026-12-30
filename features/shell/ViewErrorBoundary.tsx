"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ViewErrorBoundaryProps {
  children: ReactNode;
  title?: string;
}

interface ViewErrorBoundaryState {
  failed: boolean;
  resetKey: number;
}

export class ViewErrorBoundary extends Component<
  ViewErrorBoundaryProps,
  ViewErrorBoundaryState
> {
  state: ViewErrorBoundaryState = { failed: false, resetKey: 0 };

  static getDerivedStateFromError(): Partial<ViewErrorBoundaryState> {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void error;
    void info;
  }

  private readonly retry = () => {
    this.setState((current) => ({
      failed: false,
      resetKey: current.resetKey + 1,
    }));
  };

  render() {
    if (this.state.failed) {
      return (
        <main className="sj-status-screen" id="main-content" tabIndex={-1}>
          <div>
            <span className="sj-status-orb" />
            <h1>{this.props.title ?? "This view didn’t open."}</h1>
            <p role="alert">Your journal is still here. You can try again.</p>
            <button type="button" onClick={this.retry}>
              Try again
            </button>
          </div>
        </main>
      );
    }

    return <div key={this.state.resetKey}>{this.props.children}</div>;
  }
}
