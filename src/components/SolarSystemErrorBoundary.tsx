import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';

interface SolarSystemErrorBoundaryProps {
  children: ReactNode;
  onRetry: () => void;
  onReturnToLanding: () => void;
}

interface SolarSystemErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class SolarSystemErrorBoundary extends Component<
  SolarSystemErrorBoundaryProps,
  SolarSystemErrorBoundaryState
> {
  state: SolarSystemErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(
    error: Error
  ): SolarSystemErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error.message || 'Unexpected error initializing the 3D Solar System.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error state is surfaced directly via UI fallback
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="solar-status-fallback" role="alert">
          <div className="solar-fallback-card">
            <div className="solar-fallback-icon is-error" aria-hidden="true">
              <AlertTriangle size={22} />
            </div>
            <h2 className="solar-fallback-title">
              3D Solar System Interrupted
            </h2>
            <p className="solar-fallback-desc">{this.state.errorMessage}</p>
            <div className="solar-fallback-actions">
              <button
                type="button"
                className="btn-primary btn-primary--compact"
                onClick={this.handleRetry}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>RETRY 3D SCENE</span>
              </button>
              <button
                type="button"
                className="btn-secondary btn-secondary--compact"
                onClick={this.props.onReturnToLanding}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>RETURN TO LANDING</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
