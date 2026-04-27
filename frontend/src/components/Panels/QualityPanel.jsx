import React from 'react';
import useStore from '../../store/useStore';
import { adversarialTest } from '../../services/api';

export default function QualityPanel() {
    const {
        refactorResult, setCode,
        adversarialResult, setAdversarialResult,
        isAdversarial, setIsAdversarial,
        code, language, addMessage, setActivePanel,
        contradictions,
    } = useStore();

    const contradictionList = contradictions?.contradictions || [];

    if (!refactorResult && !adversarialResult && contradictionList.length === 0) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">✨</div>
                <div className="empty-state-text">Click "Refactor" to analyze code quality, "💣 Attack" for adversarial tests, or "📖 Contradict" to find comment vs code mismatches</div>
            </div>
        );
    }

    const { refactoredCode, metrics, suggestions = [], testCases = [], commonMistakes = [] } = refactorResult || {};
    const impactColor = { critical: 'badge-critical', high: 'badge-error', medium: 'badge-warning', low: 'badge-info' };

    const attackTypeColors = {
        null_input: 'var(--accent-red)',
        overflow: 'var(--accent-red)',
        empty_collection: 'var(--accent-amber)',
        negative: 'var(--accent-amber)',
        unicode: 'var(--accent-cyan)',
        boundary: 'var(--accent-amber)',
        concurrent: 'var(--accent-red)',
        type_confusion: 'var(--accent-red)',
    };

    const severityIcon = { crash: '💥', wrong_output: '❌', silent_failure: '🔇', exception: '⚡' };

    const handleGenerateAdversarial = async () => {
        if (!code?.trim()) return;
        setIsAdversarial(true);
        try {
            const result = await adversarialTest({ code, language });
            setAdversarialResult(result);
            addMessage({ role: 'assistant', content: `**Adversarial tests generated!** Found ${result.tests?.length || 0} attack vectors. Protect your code against these edge cases.` });
        } catch (e) {
            addMessage({ role: 'system', content: `⚠️ Adversarial test failed: ${e.message}` });
        }
        setIsAdversarial(false);
    };

    return (
        <div className="quality-panel">
            <div className="quality-grid">
                {/* Metrics */}
                {metrics && (
                    <div className="quality-section">
                        <div className="qs-title">📊 Metrics</div>
                        <div className="metrics-list">
                            <div className="metric-row">
                                <span className="metric-label">Current Complexity</span>
                                <span className="metric-value bad">{metrics.currentComplexity}</span>
                            </div>
                            <div className="metric-row">
                                <span className="metric-label">Improved Complexity</span>
                                <span className="metric-value good">{metrics.improvedComplexity}</span>
                            </div>
                            <div className="metric-row">
                                <span className="metric-label">Maintainability</span>
                                <div className="metric-bar">
                                    <div className="progress-bar" style={{ flex: 1 }}>
                                        <div className="progress-fill" style={{ width: `${metrics.maintainabilityScore}%` }}></div>
                                    </div>
                                    <span className="metric-pct">{metrics.maintainabilityScore}%</span>
                                </div>
                            </div>
                            <div className="metric-row">
                                <span className="metric-label">Readability</span>
                                <div className="metric-bar">
                                    <div className="progress-bar" style={{ flex: 1 }}>
                                        <div className="progress-fill" style={{ width: `${metrics.readabilityScore}%` }}></div>
                                    </div>
                                    <span className="metric-pct">{metrics.readabilityScore}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Suggestions */}
                {suggestions.length > 0 && (
                    <div className="quality-section">
                        <div className="qs-title">💡 Suggestions</div>
                        <div className="suggestions-list">
                            {suggestions.map((s, i) => (
                                <div key={i} className="suggestion-item animate-fadeInUp" style={{ animationDelay: `${i * 50}ms` }}>
                                    <span className={`badge ${impactColor[s.impact] || 'badge-info'}`}>{s.impact}</span>
                                    <span className="suggestion-msg">{s.message}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Refactored Code */}
                {refactoredCode && (
                    <div className="quality-section full-width">
                        <div className="qs-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>🛠 Refactored Code</span>
                            <button className="btn btn-ghost btn-sm" onClick={() => setCode(refactoredCode)}>Apply to Editor</button>
                        </div>
                        <pre className="code-block refactored-code">{refactoredCode}</pre>
                    </div>
                )}

                {/* Test Cases */}
                {testCases.length > 0 && (
                    <div className="quality-section">
                        <div className="qs-title">🧪 Auto-Generated Test Cases</div>
                        <div className="test-cases-list">
                            {testCases.map((tc, i) => (
                                <div key={i} className="test-case">
                                    <div className="tc-name">✓ {tc.name}</div>
                                    <div className="tc-row"><span className="tc-label">Input:</span> <code>{tc.input}</code></div>
                                    <div className="tc-row"><span className="tc-label">Expected:</span> <code>{tc.expectedOutput}</code></div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}


                {/* Contradiction Results */}
                {contradictionList.length > 0 && (
                    <div className="quality-section full-width">
                        <div className="qs-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>📖 Comment vs Code Contradictions ({contradictionList.length})</span>
                        </div>
                        <div className="contradictions-list">
                            {contradictionList.map((c, i) => (
                                <div key={i} className={`contradiction-card animate-fadeInUp ct-${c.severity || 'info'}`} style={{ animationDelay: `${i * 60}ms` }}>
                                    <div className="ct-header">
                                        <span className={`badge badge-${c.severity === 'error' ? 'critical' : c.severity === 'warning' ? 'warning' : 'info'}`}>{c.severity || 'info'}</span>
                                        <span className="ct-type">{c.type?.replace(/_/g, ' ')}</span>
                                        <span className="ct-lines">L{c.commentLine} vs L{c.codeLine}</span>
                                    </div>
                                    <div className="ct-comment">💬 Comment: <code>{c.comment}</code></div>
                                    <div className="ct-code">💻 Code: <code>{c.code}</code></div>
                                    <div className="ct-explain">{c.explanation}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Adversarial Tests */}
                <div className="quality-section full-width">
                    <div className="qs-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>💣 Adversarial Attack Tests</span>
                        <button
                            className="btn btn-ghost btn-sm"
                            onClick={handleGenerateAdversarial}
                            disabled={isAdversarial}
                        >
                            {isAdversarial ? <><span className="loading-spin">↻</span> Generating...</> : '⚡ Generate Adversarial Tests'}
                        </button>
                    </div>
                    {adversarialResult ? (
                        <>
                            {adversarialResult.summary && (
                                <div className="adversarial-summary">{adversarialResult.summary}</div>
                            )}
                            <div className="adversarial-grid">
                                {(adversarialResult.tests || []).map((t, i) => (
                                    <div key={i} className="adversarial-card animate-fadeInUp" style={{ animationDelay: `${i * 60}ms`, borderColor: attackTypeColors[t.attackType] || 'var(--border-default)' }}>
                                        <div className="adv-header">
                                            <span className="adv-icon">{severityIcon[t.severity] || '⚠'}</span>
                                            <span className="adv-name">{t.name}</span>
                                            <span className="adv-type badge" style={{ color: attackTypeColors[t.attackType], borderColor: attackTypeColors[t.attackType], background: 'transparent' }}>{t.attackType?.replace('_', ' ')}</span>
                                        </div>
                                        <div className="adv-input"><span className="adv-label">Input:</span> {t.input}</div>
                                        <div className="adv-behavior"><span className="adv-label">Behavior:</span> {t.expectedBehavior}</div>
                                        {t.code && <pre className="code-block adv-code">{t.code}</pre>}
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="adv-empty">Click "Generate Adversarial Tests" to find worst-case inputs that could break your code.</div>
                    )}
                </div>

                {/* Common Mistakes */}
                {commonMistakes.length > 0 && (
                    <div className="quality-section">
                        <div className="qs-title">⚠ Common Mistake Patterns</div>
                        {commonMistakes.map((m, i) => (
                            <div key={i} className="mistake-card">
                                <div className="mistake-pattern badge badge-warning">{m.pattern}</div>
                                <div className="mistake-desc">{m.description}</div>
                                <div className="mistake-avoid"><span>Avoid:</span> {m.howToAvoid}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <style>{`
        .quality-panel { padding:14px; overflow-y:auto; height:100%; }
        .quality-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:10px; }
        .quality-section { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-lg); padding:12px; }
        .quality-section.full-width { grid-column:1/-1; }
        .qs-title { font-size:12px; font-weight:700; color:var(--text-primary); margin-bottom:10px; }
        .metrics-list { display:flex; flex-direction:column; gap:8px; }
        .metric-row { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:12px; }
        .metric-label { color:var(--text-secondary); flex-shrink:0; }
        .metric-value { font-family:var(--font-mono); font-size:11.5px; }
        .metric-value.bad { color:var(--accent-red); } .metric-value.good { color:var(--accent-green); }
        .metric-bar { display:flex; align-items:center; gap:8px; flex:1; }
        .metric-pct { font-size:11px; font-weight:600; color:var(--accent-cyan); min-width:32px; text-align:right; }
        .suggestions-list { display:flex; flex-direction:column; gap:7px; }
        .suggestion-item { display:flex; align-items:flex-start; gap:7px; }
        .suggestion-msg { font-size:12px; color:var(--text-secondary); line-height:1.4; }
        .refactored-code { font-size:11.5px; max-height:180px; overflow-y:auto; }
        .test-cases-list { display:flex; flex-direction:column; gap:8px; }
        .test-case { background:rgba(0,0,0,.2); border-radius:var(--radius-md); padding:8px 10px; }
        .tc-name { font-size:12px; font-weight:600; color:var(--accent-green); margin-bottom:4px; }
        .tc-row { font-size:11.5px; color:var(--text-muted); margin-top:2px; }
        .tc-label { font-weight:600; color:var(--text-secondary); margin-right:4px; }
        .tc-row code { color:var(--accent-cyan); font-family:var(--font-mono); font-size:11px; }
        .mistake-card { background:rgba(245,158,11,0.05); border:1px solid rgba(245,158,11,0.15); border-radius:var(--radius-md); padding:9px 10px; margin-top:6px; }
        .mistake-pattern { margin-bottom:5px; }
        .mistake-desc { font-size:12px; color:var(--text-secondary); margin-bottom:3px; }
        .mistake-avoid { font-size:11.5px; color:var(--accent-amber); }
        .mistake-avoid span { font-weight:700; margin-right:4px; }
        /* Adversarial */
        .adversarial-summary { font-size:12px; color:var(--text-secondary); padding:8px 12px; background:rgba(239,68,68,0.06); border-left:2px solid var(--accent-red); border-radius:var(--radius-md); margin-bottom:10px; }
        .adversarial-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:8px; }
        .adversarial-card { background:rgba(0,0,0,0.2); border:1px solid; border-radius:var(--radius-md); padding:10px; display:flex; flex-direction:column; gap:5px; }
        .adv-header { display:flex; align-items:center; gap:6px; }
        .adv-icon { font-size:15px; flex-shrink:0; }
        .adv-name { font-size:12px; font-weight:600; color:var(--text-primary); flex:1; }
        .adv-type { font-size:9.5px; padding:1px 6px; border:1px solid; border-radius:99px; }
        .adv-input,.adv-behavior { font-size:11.5px; color:var(--text-secondary); line-height:1.4; }
        .adv-label { font-weight:600; color:var(--text-muted); margin-right:4px; }
        .adv-code { font-size:10.5px; max-height:60px; overflow-y:auto; }
        .adv-empty { font-size:12px; color:var(--text-muted); text-align:center; padding:20px; font-style:italic; }
        /* Contradiction cards */
        .contradictions-list { display:flex; flex-direction:column; gap:8px; }
        .contradiction-card { border-radius:var(--radius-md); padding:10px 12px; border-left:3px solid; display:flex; flex-direction:column; gap:5px; }
        .ct-error { background:rgba(239,68,68,0.07); border-color:var(--accent-red); }
        .ct-warning { background:rgba(245,158,11,0.07); border-color:var(--accent-amber); }
        .ct-info { background:rgba(0,212,255,0.05); border-color:var(--accent-cyan); }
        .ct-header { display:flex; align-items:center; gap:7px; flex-wrap:wrap; }
        .ct-type { font-size:11px; font-weight:600; color:var(--text-primary); }
        .ct-lines { font-size:10px; color:var(--text-muted); font-family:var(--font-mono); margin-left:auto; }
        .ct-comment,.ct-code { font-size:11.5px; color:var(--text-secondary); }
        .ct-comment code,.ct-code code { color:var(--accent-cyan); font-family:var(--font-mono); font-size:10.5px; background:rgba(0,0,0,0.2); padding:1px 4px; border-radius:3px; }
        .ct-explain { font-size:11.5px; color:var(--text-primary); font-style:italic; padding-top:3px; border-top:1px solid rgba(255,255,255,0.05); }
      `}</style>
        </div>
    );
}
