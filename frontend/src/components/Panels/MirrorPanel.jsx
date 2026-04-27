import React, { useState } from 'react';
import useStore from '../../store/useStore';

export default function MirrorPanel() {
    const { mirrorResult } = useStore();
    const setCode = useStore(s => s.setCode);
    const [copied, setCopied] = useState(null);

    if (!mirrorResult) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🪞</div>
                <div className="empty-state-text">Click "🪞 Mirror" to see Beginner / Intermediate / Expert versions of your code</div>
            </div>
        );
    }

    const { beginner, intermediate, expert, lessons = [] } = mirrorResult;

    const levels = [
        { key: 'beginner', label: '🟢 Beginner', code: beginner, color: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', textColor: 'var(--accent-green)', desc: 'Verbose, heavily commented, easy to read' },
        { key: 'intermediate', label: '🔵 Intermediate', code: intermediate, color: 'rgba(0,212,255,0.08)', border: 'rgba(0,212,255,0.25)', textColor: 'var(--accent-cyan)', desc: 'Clean, well-named, idiomatic' },
        { key: 'expert', label: '🟣 Expert', code: expert, color: 'rgba(124,58,237,0.1)', border: 'rgba(124,58,237,0.3)', textColor: 'var(--accent-violet)', desc: 'Production-ready, validated, efficient' },
    ];

    const copyCode = (key, code) => {
        navigator.clipboard.writeText(code).then(() => {
            setCopied(key);
            setTimeout(() => setCopied(null), 1500);
        });
    };

    return (
        <div className="mirror-panel">
            <div className="mirror-grid">
                {levels.map(lv => (
                    <div key={lv.key} className="mirror-card" style={{ background: lv.color, borderColor: lv.border }}>
                        <div className="mirror-card-header">
                            <span className="mirror-level-label" style={{ color: lv.textColor }}>{lv.label}</span>
                            <span className="mirror-desc">{lv.desc}</span>
                            <div className="mirror-actions">
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => copyCode(lv.key, lv.code)}
                                >
                                    {copied === lv.key ? '✓ Copied' : '📋 Copy'}
                                </button>
                                {lv.key === 'expert' && (
                                    <button
                                        className="btn btn-primary btn-sm"
                                        onClick={() => setCode(lv.code)}
                                    >
                                        Apply ↑
                                    </button>
                                )}
                            </div>
                        </div>
                        <pre className="mirror-code code-block">{lv.code}</pre>
                    </div>
                ))}
            </div>

            {lessons.length > 0 && (
                <div className="mirror-lessons">
                    <div className="lessons-title">📚 Key Lessons</div>
                    {lessons.map((l, i) => (
                        <div key={i} className="lesson-row animate-fadeInUp" style={{ animationDelay: `${i * 60}ms` }}>
                            <span className="lesson-level badge badge-info">{l.level}</span>
                            <span className="lesson-text">{l.lesson}</span>
                        </div>
                    ))}
                </div>
            )}

            <style>{`
        .mirror-panel { padding: 14px; overflow-y: auto; height: 100%; display: flex; flex-direction: column; gap: 12px; }
        .mirror-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
        .mirror-card { border-radius: var(--radius-lg); border: 1px solid; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
        .mirror-card-header { display: flex; flex-direction: column; gap: 4px; }
        .mirror-level-label { font-size: 13px; font-weight: 700; }
        .mirror-desc { font-size: 11px; color: var(--text-muted); }
        .mirror-actions { display: flex; gap: 5px; margin-top: 4px; }
        .mirror-code { font-size: 11px; max-height: 200px; overflow-y: auto; flex: 1; }
        .mirror-lessons { background: var(--bg-card); border: 1px solid var(--border-default); border-radius: var(--radius-lg); padding: 12px; display: flex; flex-direction: column; gap: 8px; }
        .lessons-title { font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
        .lesson-row { display: flex; align-items: flex-start; gap: 9px; font-size: 12px; }
        .lesson-level { white-space: nowrap; flex-shrink: 0; font-size: 10px; }
        .lesson-text { color: var(--text-secondary); line-height: 1.5; }
      `}</style>
        </div>
    );
}
