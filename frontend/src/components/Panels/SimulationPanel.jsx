import React from 'react';
import useStore from '../../store/useStore';

export default function SimulationPanel() {
    const { simulationResult } = useStore();

    if (!simulationResult) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🔄</div>
                <div className="empty-state-text">Click "Simulate" to explore what-if execution scenarios</div>
            </div>
        );
    }

    const { scenarios = [], summary } = simulationResult;

    const statusConfig = {
        bug: { icon: '🐛', label: 'buggy' },
        fixed: { icon: '✅', label: 'fixed' },
        optimized: { icon: '🚀', label: 'optimized' },
    };

    return (
        <div className="sim-panel">
            {summary && <div className="sim-summary">{summary}</div>}
            <div className="scenarios-grid">
                {scenarios.map((s, i) => {
                    const cfg = statusConfig[s.status] || { icon: '📋', label: 'info' };
                    return (
                        <div key={i} className={`scenario-card scenario-${s.status || 'info'} animate-fadeInUp`} style={{ animationDelay: `${i * 80}ms` }}>
                            <div className="sc-header">
                                <span className="sc-icon">{cfg.icon}</span>
                                <span className="sc-title">{s.title}</span>
                                <span className={`badge badge-${s.status || 'info'}`}>{cfg.label}</span>
                            </div>
                            <div className="sc-desc">{s.description}</div>
                            {s.code && (
                                <div className="sc-code code-block">{s.code}</div>
                            )}
                            <div className="sc-output-row">
                                <div className="sc-output-label">Output:</div>
                                <div className="sc-output">
                                    {s.output || '(none)'}
                                </div>
                            </div>
                            <div className="sc-meta-row">
                                <span className="sc-meta">⏱ {s.complexity}</span>
                                {s.improvement && <span className="sc-improvement">✨ {s.improvement}</span>}
                            </div>
                        </div>
                    );
                })}
            </div>

            <style>{`
        .sim-panel { padding: 14px; overflow-y: auto; height: 100%; }
        .sim-summary { 
          font-size: 12.5px; color: var(--text-secondary); margin-bottom: 14px;
          padding: 8px 12px; background: rgba(0,212,255,0.05); border-radius: var(--radius-md);
          border-left: 2px solid var(--accent-cyan);
        }
        .scenarios-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
        .scenario-card {
          border-radius: var(--radius-lg); padding: 12px;
          border: 1px solid var(--border-default);
          background: var(--bg-card); display: flex; flex-direction: column; gap: 8px;
          transition: border-color var(--trans-fast);
        }
        .scenario-card:hover { border-color: var(--border-accent); }
        .scenario-bug { border-color: rgba(239,68,68,0.2); }
        .scenario-fixed { border-color: rgba(0,212,255,0.2); }
        .scenario-optimized { border-color: rgba(16,185,129,0.2); }
        .sc-header { display: flex; align-items: center; gap: 7px; }
        .sc-icon { font-size: 16px; }
        .sc-title { font-size: 13px; font-weight: 600; color: var(--text-primary); flex: 1; }
        .sc-desc { font-size: 12px; color: var(--text-secondary); }
        .sc-code { font-size: 11px; max-height: 80px; overflow-y: auto; }
        .sc-output-row { display: flex; flex-direction: column; gap: 3px; }
        .sc-output-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); font-weight: 600; }
        .sc-output { 
          font-family: var(--font-mono); font-size: 11.5px; color: var(--accent-green);
          background: rgba(0,0,0,0.3); padding: 5px 8px; border-radius: var(--radius-sm);
          white-space: pre; max-height: 60px; overflow-y: auto;
        }
        .sc-meta-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .sc-meta { font-size: 11px; color: var(--text-muted); font-family: var(--font-mono); }
        .sc-improvement { font-size: 11px; color: var(--accent-cyan); }
      `}</style>
        </div>
    );
}
