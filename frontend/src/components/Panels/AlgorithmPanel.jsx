import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { analyzeAlgorithm } from '../../services/api';

const LEVEL_COLORS = { BEGINNER: '#10b981', INTERMEDIATE: '#f59e0b', ADVANCED: '#f97316', EXPERT: '#ef4444' };
const DIFF_COLORS = { Easy: '#10b981', Medium: '#f59e0b', 'Medium-Hard': '#f97316', Hard: '#ef4444' };

export default function AlgorithmPanel() {
    const { code, language, algorithmResult, setAlgorithmResult } = useStore();
    const [isLoading, setIsLoading] = useState(false);
    const [expandedIdx, setExpandedIdx] = useState(null);

    const analyze = async () => {
        setIsLoading(true);
        try {
            const result = await analyzeAlgorithm({ code, language });
            setAlgorithmResult(result);
        } catch (e) { console.error(e); }
        setIsLoading(false);
    };

    if (!algorithmResult && !isLoading) {
        return (
            <div className="algo-panel algo-empty">
                <div className="algo-intro">
                    <span style={{ fontSize: 40 }}>🧮</span>
                    <h3>Algorithm Analyzer</h3>
                    <p>Detect what algorithm your code uses and get recommendations<br />
                        for better alternatives — sorted by your skill level.</p>
                    <button className="btn btn-primary" onClick={analyze}>🧮 Analyze Algorithms</button>
                </div>
            </div>
        );
    }

    if (isLoading) return (
        <div className="algo-panel algo-empty">
            <div className="loading-spin" style={{ fontSize: 28 }}>↻</div>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Analyzing algorithms...</p>
        </div>
    );

    const r = algorithmResult;
    const levelColor = LEVEL_COLORS[r.skillLevel] || '#00d4ff';

    return (
        <div className="algo-panel">
            {/* Top: Current state */}
            <div className="algo-current">
                <div className="algo-detected">
                    <div className="algo-detect-header">📍 Detected Algorithm</div>
                    {r.detected?.map((d, i) => (
                        <div key={i} className="algo-detect-item">
                            <span className="algo-name">{d.name}</span>
                            <span className="algo-type-badge">{d.type}</span>
                        </div>
                    ))}
                    <div className="algo-complexity">
                        <span className="complexity-label">Current Complexity:</span>
                        <span className="complexity-value">{r.currentComplexity}</span>
                    </div>
                </div>
                <div className="algo-skill">
                    <div className="algo-skill-label">Your Level</div>
                    <div className="algo-skill-badge" style={{ color: levelColor, borderColor: levelColor }}>
                        {r.skillLevel}
                    </div>
                    <div className="algo-skill-bar">
                        <div style={{ width: `${r.skillScore || 25}%`, background: levelColor, height: '100%', borderRadius: 99, transition: 'width 1s ease' }} />
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{r.skillScore || 25}/100</span>
                </div>
            </div>

            {/* Recommendations */}
            <div className="algo-rec-header">🔼 Algorithm Recommendations — by Level</div>
            <div className="algo-recs">
                {r.recommendations?.map((rec, idx) => {
                    const isExpanded = expandedIdx === idx;
                    const dc = DIFF_COLORS[rec.difficulty] || '#f59e0b';
                    const lc = LEVEL_COLORS[rec.level] || '#00d4ff';
                    return (
                        <div key={idx} className={`algo-rec-card ${isExpanded ? 'expanded' : ''}`}>
                            <div className="algo-rec-top" onClick={() => setExpandedIdx(isExpanded ? null : idx)}>
                                <div className="rec-left">
                                    <span className="rec-level" style={{ color: lc, borderColor: lc }}>{rec.level}</span>
                                    <span className="rec-name">{rec.name}</span>
                                </div>
                                <div className="rec-right">
                                    <span className="rec-complexity">{rec.complexity}</span>
                                    <span className="rec-diff" style={{ color: dc }}>● {rec.difficulty}</span>
                                    <span className="rec-chevron">{isExpanded ? '▲' : '▼'}</span>
                                </div>
                            </div>
                            {isExpanded && (
                                <div className="algo-rec-body">
                                    <p className="rec-desc">{rec.description}</p>
                                    <div className="rec-improvement">
                                        <span>📈 Improvement:</span> {rec.improvement}
                                    </div>
                                    <pre className="rec-code">{rec.code}</pre>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="algo-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => setAlgorithmResult(null)}>↺ Re-analyze</button>
            </div>

            <style>{`
        .algo-panel { height:100%; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:10px; }
        .algo-empty { align-items:center; justify-content:center; }
        .algo-intro { text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px; }
        .algo-intro h3 { margin:0; font-size:15px; }
        .algo-intro p { margin:0; font-size:12px; color:var(--text-muted); line-height:1.5; }
        .algo-current { display:grid; grid-template-columns:1fr auto; gap:12px; background:rgba(0,0,0,0.2); border-radius:8px; padding:12px; }
        .algo-detect-header { font-size:10px; font-weight:700; color:var(--text-muted); letter-spacing:.08em; margin-bottom:6px; }
        .algo-detect-item { display:flex; align-items:center; gap:6px; margin-bottom:4px; }
        .algo-name { font-size:13px; font-weight:600; color:var(--text-primary); }
        .algo-type-badge { font-size:9px; padding:1px 6px; background:rgba(0,212,255,0.1); border:1px solid rgba(0,212,255,0.2); border-radius:99px; color:var(--accent-cyan); }
        .algo-complexity { display:flex; gap:6px; align-items:center; margin-top:6px; }
        .complexity-label { font-size:11px; color:var(--text-muted); }
        .complexity-value { font-size:11px; color:var(--accent-amber); font-weight:600; font-family:var(--font-mono); }
        .algo-skill { display:flex; flex-direction:column; align-items:center; gap:4px; min-width:80px; }
        .algo-skill-label { font-size:10px; color:var(--text-muted); }
        .algo-skill-badge { font-size:11px; font-weight:700; padding:3px 10px; border:1px solid; border-radius:99px; }
        .algo-skill-bar { width:70px; height:6px; background:rgba(255,255,255,0.08); border-radius:99px; overflow:hidden; }
        .algo-rec-header { font-size:11px; font-weight:700; color:var(--text-muted); letter-spacing:.06em; }
        .algo-recs { display:flex; flex-direction:column; gap:6px; }
        .algo-rec-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:8px; overflow:hidden; }
        .algo-rec-card.expanded { border-color:rgba(0,212,255,0.2); }
        .algo-rec-top { display:flex; align-items:center; justify-content:space-between; padding:8px 12px; cursor:pointer; transition:background 0.15s; }
        .algo-rec-top:hover { background:rgba(255,255,255,0.03); }
        .rec-left { display:flex; align-items:center; gap:8px; }
        .rec-level { font-size:9px; font-weight:700; padding:2px 7px; border:1px solid; border-radius:99px; }
        .rec-name { font-size:12px; font-weight:600; color:var(--text-primary); }
        .rec-right { display:flex; align-items:center; gap:8px; }
        .rec-complexity { font-size:11px; color:var(--accent-cyan); font-family:var(--font-mono); }
        .rec-diff { font-size:10px; }
        .rec-chevron { font-size:10px; color:var(--text-muted); }
        .algo-rec-body { padding:10px 12px; border-top:1px solid var(--border-default); display:flex; flex-direction:column; gap:8px; }
        .rec-desc { margin:0; font-size:12px; color:var(--text-secondary); }
        .rec-improvement { font-size:11px; color:var(--accent-amber); }
        .rec-code { margin:0; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.08); border-radius:6px; padding:8px 10px; font-size:11px; font-family:var(--font-mono); color:var(--text-primary); overflow-x:auto; white-space:pre; }
        .algo-actions { display:flex; gap:8px; }
      `}</style>
        </div>
    );
}
