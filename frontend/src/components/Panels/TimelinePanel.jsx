import React from 'react';
import useStore from '../../store/useStore';

export default function TimelinePanel() {
    const { analysisResult } = useStore();

    if (!analysisResult) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🕐</div>
                <div className="empty-state-text">Run an analysis to see the execution timeline</div>
            </div>
        );
    }

    const { timeline = [], bugs = [] } = analysisResult;

    return (
        <div className="timeline-panel">
            {/* Bug Summary */}
            {bugs.length > 0 && (
                <div className="bugs-summary">
                    {bugs.map((bug, i) => (
                        <div key={i} className={`bug-card animate-fadeInUp`} style={{ animationDelay: `${i * 60}ms` }}>
                            <div className="bug-top">
                                <span className={`badge badge-${bug.severity}`}>{bug.severity?.toUpperCase()}</span>
                                <span className="bug-type">{bug.type}</span>
                                <span className="bug-line">Line {bug.line}</span>
                            </div>
                            <div className="bug-message">{bug.message}</div>
                            {bug.fix && (
                                <div className="bug-fix">
                                    <span className="fix-label">Fix:</span> {bug.fix}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Timeline */}
            <div className="timeline-title">⚡ Execution Trace</div>
            <div className="timeline-steps">
                {timeline.map((step, i) => (
                    <div key={i} className="timeline-step animate-fadeInUp" style={{ animationDelay: `${i * 80}ms` }}>
                        <div className="step-connector">
                            <div className="step-num">{step.step}</div>
                            {i < timeline.length - 1 && <div className="step-line"></div>}
                        </div>
                        <div className="step-content">
                            <div className="step-state code-block">{step.state}</div>
                            <div className="step-desc">{step.description}</div>
                        </div>
                    </div>
                ))}
            </div>

            <style>{`
        .timeline-panel { padding: 14px; overflow-y: auto; height: 100%; }
        .bugs-summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
        .bug-card {
          background: var(--bg-card); border: 1px solid var(--border-default);
          border-radius: var(--radius-md); padding: 10px 12px;
          min-width: 260px; flex: 1;
        }
        .bug-top { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
        .bug-type { font-size: 11px; font-family: var(--font-mono); color: var(--text-muted); flex: 1; }
        .bug-line { font-size: 11px; color: var(--text-muted); }
        .bug-message { font-size: 12.5px; color: var(--text-primary); }
        .bug-fix { font-size: 12px; color: var(--accent-green); margin-top: 4px; }
        .fix-label { font-weight: 600; color: var(--accent-green); }
        .timeline-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .timeline-steps { display: flex; flex-direction: column; gap: 8px; }
        .timeline-step { display: flex; align-items: flex-start; gap: 10px; }
        .step-connector { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
        .step-num {
          width: 24px; height: 24px; border-radius: 50%;
          background: var(--grad-primary); color: #fff;
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; font-weight: 700; flex-shrink: 0;
        }
        .step-line { width: 2px; flex: 1; min-height: 16px; background: var(--border-default); margin-top: 4px; }
        .step-content { flex: 1; padding-bottom: 12px; }
        .step-state { 
          font-size: 11.5px; padding: 5px 8px; margin-bottom: 3px;
          color: var(--accent-cyan);
        }
        .step-desc { font-size: 12px; color: var(--text-secondary); }
      `}</style>
        </div>
    );
}
