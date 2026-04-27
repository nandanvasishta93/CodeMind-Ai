import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { runCodeBattle } from '../../services/api';

const SCORE_COLOR = (s) => s >= 80 ? '#10b981' : s >= 50 ? '#f59e0b' : '#ef4444';

function ScoreRing({ score, label }) {
    const color = SCORE_COLOR(score);
    const r = 30, circ = 2 * Math.PI * r;
    const dash = (score / 100) * circ;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <svg width="80" height="80" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8"
                    strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                    transform="rotate(-90 40 40)" style={{ transition: 'stroke-dasharray 1s ease' }} />
                <text x="40" y="45" textAnchor="middle" fill={color} fontSize="16" fontWeight="bold">{score}</text>
            </svg>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</span>
        </div>
    );
}

export default function BattlePanel() {
    const { code, language, battleResult, setBattleResult, isBattling, setIsBattling, setCode, addMessage } = useStore();
    const [expanded, setExpanded] = useState(false);

    const runBattle = async () => {
        setIsBattling(true);
        try {
            const result = await runCodeBattle({ code, language });
            setBattleResult(result);
        } catch (e) {
            console.error(e);
        }
        setIsBattling(false);
    };

    const applyOptimized = () => {
        if (battleResult?.optimized?.code) {
            setCode(battleResult.optimized.code);
            addMessage({ role: 'system', content: '⚔️ AI-optimized code applied to the editor!' });
        }
    };

    return (
        <div className="battle-panel">
            {!battleResult ? (
                <div className="battle-empty">
                    <div className="battle-intro">
                        <span className="battle-icon-lg">⚔️</span>
                        <h3>Adversarial Code Battle</h3>
                        <p>Challenge your code against an AI-optimized version.<br />
                            See who wins on correctness, efficiency, and readability.</p>
                        <button className="btn btn-primary" onClick={runBattle} disabled={isBattling}>
                            {isBattling ? '⚔️ Battling...' : '⚔️ Start Battle'}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="battle-arena">
                    {/* VS Header */}
                    <div className="battle-header">
                        <div className="battle-side your-side">
                            <span className="battle-label">YOUR CODE</span>
                            <ScoreRing score={battleResult.original.score} label="Score" />
                            <div className="battle-verdict">{battleResult.original.verdict}</div>
                        </div>

                        <div className="battle-vs">
                            <div className="vs-text">VS</div>
                            <div className={`winner-crown ${battleResult.winner === 'ai' ? 'ai-wins' : 'you-win'}`}>
                                {battleResult.winner === 'ai' ? '🤖 AI WINS' : '🏆 YOU WIN'}
                            </div>
                        </div>

                        <div className="battle-side ai-side">
                            <span className="battle-label">AI OPTIMIZED</span>
                            <ScoreRing score={battleResult.optimized.score} label="Score" />
                            <div className="battle-verdict">{battleResult.optimized.verdict}</div>
                        </div>
                    </div>

                    {/* Stats comparison */}
                    <div className="battle-stats">
                        <div className="stat-row">
                            <span className="stat-val your">{battleResult.original.complexity}</span>
                            <span className="stat-label">Complexity</span>
                            <span className="stat-val ai">{battleResult.optimized.complexity}</span>
                        </div>
                        <div className="stat-row">
                            <span className="stat-val your issues">{battleResult.original.issues?.length} issues</span>
                            <span className="stat-label">Problems</span>
                            <span className="stat-val ai clean">0 issues</span>
                        </div>
                    </div>

                    {/* Summary */}
                    <div className="battle-summary">{battleResult.battleSummary}</div>

                    {/* Issues / improvements */}
                    <div className="battle-details">
                        <div className="detail-col">
                            <h4>❌ Issues Found</h4>
                            <ul>{battleResult.original.issues?.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
                        </div>
                        <div className="detail-col">
                            <h4>✅ Improvements</h4>
                            <ul>{battleResult.optimized.improvements?.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
                        </div>
                    </div>

                    {/* Optimized code preview toggle */}
                    <div className="battle-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setExpanded(v => !v)}>
                            {expanded ? '▲ Hide Code' : '▼ View AI Code'}
                        </button>
                        <button className="btn btn-primary btn-sm" onClick={applyOptimized}>
                            ✨ Apply to Editor
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setBattleResult(null); }}>
                            ⟳ New Battle
                        </button>
                    </div>
                    {expanded && (
                        <pre className="battle-code-preview">{battleResult.optimized.code}</pre>
                    )}
                </div>
            )}

            <style>{`
        .battle-panel { height:100%; overflow-y:auto; }
        .battle-empty { height:100%; display:flex; align-items:center; justify-content:center; }
        .battle-intro { text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px; padding:20px; }
        .battle-icon-lg { font-size:40px; }
        .battle-intro h3 { margin:0; font-size:15px; color:var(--text-primary); }
        .battle-intro p { margin:0; font-size:12px; color:var(--text-muted); line-height:1.5; }
        .battle-arena { display:flex; flex-direction:column; gap:10px; padding:12px; }
        .battle-header { display:flex; gap:8px; align-items:center; background:rgba(0,0,0,0.2); border-radius:var(--radius-md); padding:12px; }
        .battle-side { flex:1; display:flex; flex-direction:column; align-items:center; gap:6px; }
        .battle-label { font-size:10px; font-weight:700; color:var(--text-muted); letter-spacing:.08em; }
        .battle-verdict { font-size:11px; color:var(--text-secondary); text-align:center; }
        .your-side { border-right:1px solid rgba(255,255,255,0.08); padding-right:12px; }
        .ai-side { border-left:1px solid rgba(255,255,255,0.08); padding-left:12px; }
        .battle-vs { display:flex; flex-direction:column; align-items:center; gap:8px; padding:0 12px; }
        .vs-text { font-size:22px; font-weight:900; color:var(--accent-amber); text-shadow:0 0 20px rgba(245,158,11,0.5); }
        .winner-crown { font-size:11px; font-weight:700; padding:4px 10px; border-radius:99px; text-align:center; white-space:nowrap; }
        .winner-crown.ai-wins { background:rgba(0,212,255,0.1); border:1px solid rgba(0,212,255,0.3); color:var(--accent-cyan); }
        .winner-crown.you-win { background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); color:var(--accent-amber); }
        .battle-stats { display:flex; flex-direction:column; gap:6px; }
        .stat-row { display:grid; grid-template-columns:1fr auto 1fr; gap:6px; align-items:center; }
        .stat-val { font-size:11px; padding:4px 8px; border-radius:4px; background:rgba(255,255,255,0.04); }
        .stat-val.your { text-align:left; color:#ef4444; }
        .stat-val.ai { text-align:right; color:#10b981; }
        .stat-val.issues { color:#ef4444; }
        .stat-val.clean { color:#10b981; }
        .stat-label { font-size:10px; color:var(--text-muted); text-align:center; white-space:nowrap; }
        .battle-summary { font-size:12px; color:var(--text-secondary); background:rgba(0,212,255,0.05); border:1px solid rgba(0,212,255,0.15); border-radius:6px; padding:8px 10px; font-style:italic; }
        .battle-details { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .detail-col h4 { font-size:11px; font-weight:700; color:var(--text-primary); margin:0 0 6px; }
        .detail-col ul { margin:0; padding-left:14px; }
        .detail-col li { font-size:11px; color:var(--text-muted); margin-bottom:3px; }
        .battle-actions { display:flex; gap:6px; flex-wrap:wrap; }
        .battle-code-preview { background:rgba(0,0,0,0.4); border:1px solid var(--border-default); border-radius:6px; padding:10px; font-size:11px; font-family:var(--font-mono); color:var(--text-primary); overflow-x:auto; white-space:pre; margin:0; }
      `}</style>
        </div>
    );
}
