import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('[ErrorBoundary] Caught error:', error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', height: '100%', padding: '24px',
                    background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: '8px', gap: '10px', textAlign: 'center'
                }}>
                    <div style={{ fontSize: '28px' }}>💥</div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#ef4444' }}>
                        {this.props.label || 'Panel'} crashed
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '320px' }}>
                        {this.state.error?.message || 'An unexpected error occurred.'}
                    </div>
                    <button
                        style={{
                            marginTop: '8px', padding: '6px 16px', borderRadius: '6px',
                            background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
                            color: '#ef4444', fontSize: '12px', cursor: 'pointer',
                        }}
                        onClick={() => this.setState({ hasError: false, error: null })}
                    >
                        🔄 Retry
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
