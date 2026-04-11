import { Component } from 'react';

// Fix #11: Replace bare <h1> with a styled error page that has reset + go home options
class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error', error, errorInfo);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white px-4">
                    <div className="text-center max-w-md">
                        <div className="text-6xl mb-4">💥</div>
                        <h1 className="text-3xl font-bold mb-3">Something went wrong</h1>
                        <p className="text-slate-400 mb-8 text-sm">
                            {this.state.error?.message || 'An unexpected error occurred. Please try again or go back home.'}
                        </p>
                        <div className="flex gap-4 justify-center">
                            <button
                                onClick={this.handleReset}
                                className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold transition-colors"
                            >
                                Try Again
                            </button>
                            <a
                                href="/"
                                className="px-6 py-2 rounded-xl border border-white/20 hover:bg-white/10 font-semibold transition-colors"
                            >
                                Go Home
                            </a>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
