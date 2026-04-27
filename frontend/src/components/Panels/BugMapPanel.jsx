import React from 'react';
import useStore from '../../store/useStore';

export default function BugMapPanel() {
    const { analysisResult } = useStore();

    if (!analysisResult) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🗺</div>
                <div className="empty-state-text">Run analysis to see the bug heatmap</div>
            </div>
        );
    }

    const { heatmap = [], intentGap } = analysisResult;

    const getHeatColor = (prob) => {
        if (prob >= 0.7) return { bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.4)', text: '#f87171' };
        if (prob >= 0.4) return { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.35)', text: '#fbbf24' };
        return { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)', text: '#34d399' };
    };

    return (
        <div className="bugmap-panel">
            {/* Intent Gap */}
            {intentGap?.detected && (
                <div className="intent-gap-card animate-fadeInUp">
                    <div className="intent-gap-header">
                        <span className="badge badge-warning">⚠ Intent Gap Detected</span>
                    </div>
                    <div className="intent-gap-row">
                        <div className="intent-gap-item goal">
                            <div className="ig-label">🎯 Goal</div>
                            <div className="ig-value">{intentGap.goal}</div>
                        </div>
                        <div className="intent-gap-arrow">→</div>
                        <div className="intent-gap-item actual">
                            <div className="ig-label">❌ Actual</div>
                            <div className="ig-value">{intentGap.actual}</div>
                        </div>
                    </div>
                    <div className="intent-gap-explain">{intentGap.explanation}</div>
                </div>
            )}

            {/* Heatmap */}
            <div className="heatmap-title">🔥 Bug Probability Heatmap</div>
            <div className="heatmap-list">
                {heatmap.length === 0 && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
                        ✅ No heatmap entries — code looks clean!
                    </div>
                )}
                {heatmap.map((item, i) => {
                    const colors = getHeatColor(item.probability);
                    return (
                        <div key={i} className="heatmap-row animate-fadeInUp" style={{ animationDelay: `${i * 60}ms`, background: colors.bg, border: `1px solid ${colors.border}` }}>
                            <div className="hm-line">
                                <span className="hm-line-label">Line</span>
                                <span className="hm-line-num">{item.line}</span>
                            </div>
                            <div className="hm-bar-col">
                                <div className="progress-bar">
                                    <div className="progress-fill" style={{ width: `${item.probability * 100}%`, background: colors.text }}></div>
                                </div>
                            </div>
                            <div className="hm-prob" style={{ color: colors.text }}>{Math.round(item.probability * 100)}%</div>
                            <div className="hm-reason">{item.reason}</div>
                        </div>
                    );
                })}
            </div>

            <style>{`
        .bugmap-panel { padding: 14px; overflow-y: auto; height: 100%; }
        .intent-gap-card {
          background: rgba(245,158,11,0.06); border: 1px solid rgba(245,158,11,0.2);
          border-radius: var(--radius-lg); padding: 14px; margin-bottom: 16px;
        }
        .intent-gap-header { margin-bottom: 10px; }
        .intent-gap-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
        .intent-gap-item { flex: 1; }
        .intent-gap-arrow { font-size: 18px; color: var(--text-muted); }
        .ig-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); font-weight: 600; margin-bottom: 3px; }
        .ig-value { font-size: 12.5px; color: var(--text-primary); }
        .intent-gap-item.goal .ig-value { color: var(--accent-cyan); }
        .intent-gap-item.actual .ig-value { color: var(--accent-red); }
        .intent-gap-explain { font-size: 12px; color: var(--text-secondary); font-style: italic; }
        .heatmap-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .heatmap-list { display: flex; flex-direction: column; gap: 6px; }
        .heatmap-row {
          display: flex; align-items: center; gap: 10px;
          padding: 8px 12px; border-radius: var(--radius-md);
        }
        .hm-line { display: flex; flex-direction: column; align-items: center; min-width: 36px; }
        .hm-line-label { font-size: 9px; text-transform: uppercase; color: var(--text-muted); }
        .hm-line-num { font-size: 13px; font-weight: 700; font-family: var(--font-mono); color: var(--text-primary); }
        .hm-bar-col { flex: 1; }
        .hm-prob { font-size: 12px; font-weight: 700; font-family: var(--font-mono); min-width: 36px; text-align: right; }
        .hm-reason { font-size: 11.5px; color: var(--text-secondary); min-width: 180px; }
      `}</style>
        </div>
    );
}
