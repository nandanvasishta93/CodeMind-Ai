import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { optimizeIdea } from '../../services/api';

const SCORE_COLOR = (s) => s >= 80 ? '#10b981' : s >= 60 ? '#f59e0b' : '#ef4444';
const IMPACT_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#10b981' };

function ScoreCircle({ score, label }) {
    const color = SCORE_COLOR(score);
    const r = 28, circ = 2 * Math.PI * r;
    const dash = (score / 100) * circ;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <svg width="72" height="72" viewBox="0 0 72 72">
                <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="7"
                    strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                    transform="rotate(-90 36 36)" style={{ transition: 'stroke-dasharray 1.2s ease' }} />
                <text x="36" y="41" textAnchor="middle" fill={color} fontSize="15" fontWeight="bold">{score}</text>
            </svg>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{label}</span>
        </div>
    );
}

function Tag({ children, color = 'var(--accent-cyan)' }) {
    return (
        <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 99,
            border: `1px solid ${color}40`, color, background: `${color}10`,
            display: 'inline-block', whiteSpace: 'nowrap'
        }}>{children}</span>
    );
}

export default function IdeaPanel() {
    const { addMessage } = useStore();
    const [idea, setIdea] = useState('');
    const [result, setResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');

    const handleOptimize = async () => {
        if (!idea.trim()) return;
        setIsLoading(true);
        setResult(null);
        try {
            const data = await optimizeIdea({ idea });
            setResult(data);
        } catch (e) {
            addMessage({ role: 'system', content: '⚠️ Idea optimizer error: ' + e.message });
        }
        setIsLoading(false);
    };

    if (!result && !isLoading) {
        return (
            <div className="idea-panel idea-empty">
                <div className="idea-intro">
                    <span style={{ fontSize: 44 }}>💡</span>
                    <h3>Idea Optimizer</h3>
                    <p>Enter any project idea, feature concept, or startup vision.<br />
                        AI will refine it, find what makes it unique, suggest the<br />
                        best tech stack, and give you a full implementation plan.</p>
                    <textarea
                        className="idea-textarea"
                        placeholder={`e.g. "I want to build a VS Code extension that learns the developer's personal coding patterns and warns them before they make their usual mistakes..."`}
                        value={idea}
                        onChange={e => setIdea(e.target.value)}
                        rows={4}
                    />
                    <button className="btn btn-primary" onClick={handleOptimize} disabled={!idea.trim()}>
                        💡 Optimize My Idea
                    </button>
                </div>
                <style>{`
          .idea-panel { height:100%; overflow-y:auto; padding:16px; }
          .idea-empty { display:flex; align-items:center; justify-content:center; }
          .idea-intro { text-align:center; display:flex; flex-direction:column; align-items:center; gap:12px; max-width:480px; }
          .idea-intro h3 { margin:0; font-size:17px; color:var(--text-primary); }
          .idea-intro p { margin:0; font-size:12px; color:var(--text-muted); line-height:1.6; }
          .idea-textarea { width:100%; background:var(--bg-card); border:1px solid var(--border-default); border-radius:8px; padding:10px 12px; color:var(--text-primary); font-size:12px; resize:vertical; font-family:inherit; box-sizing:border-box; line-height:1.5; }
          .idea-textarea:focus { outline:none; border-color:var(--accent-cyan); }
        `}</style>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="idea-panel idea-empty">
                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <div style={{ fontSize: 36, animation: 'spin 1s linear infinite' }}>⚙️</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Analyzing and optimizing your idea...</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>Checking for uniqueness, tech stack, feasibility...</p>
                </div>
                <style>{`
          .idea-panel { height:100%; overflow-y:auto; padding:16px; }
          .idea-empty { display:flex; align-items:center; justify-content:center; }
          @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        `}</style>
            </div>
        );
    }

    const TABS = ['overview', 'features', 'tech', 'plan', 'monetize'];
    const TAB_LABELS = { overview: '📌 Overview', features: '🏆 Features', tech: '⚙️ Tech', plan: '📅 Plan', monetize: '💰 Revenue' };

    return (
        <div className="idea-panel">
            {/* Header */}
            <div className="idea-result-header">
                <div className="idea-title-row">
                    <div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>OPTIMIZED IDEA</div>
                        <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.4 }}>{result.optimizedIdea}</div>
                    </div>
                </div>
                <div className="idea-scores">
                    <ScoreCircle score={result.uniquenessScore || 0} label="Uniqueness" />
                    <ScoreCircle score={result.feasibilityScore || 0} label="Feasibility" />
                </div>
            </div>

            {/* One-liner pitch */}
            <div className="idea-oneliner">
                🎤 <em>"{result.oneLiner}"</em>
            </div>

            {/* Tab navigation */}
            <div className="idea-tabs">
                {TABS.map(t => (
                    <button key={t} className={`idea-tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
                        {TAB_LABELS[t]}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="idea-tab-content">

                {activeTab === 'overview' && (
                    <div className="idea-section-group">
                        <div className="idea-card">
                            <h4>🎯 Your Unique Angle</h4>
                            <p>{result.uniqueAngle}</p>
                        </div>
                        <div className="idea-card">
                            <h4>🔍 Similar Ideas & Why Yours Is Better</h4>
                            <p>{result.similarIdeas}</p>
                        </div>
                        <div className="idea-card">
                            <h4>❌ Existing Tools They Beat</h4>
                            {result.existingTools?.map((t, i) => (
                                <div key={i} className="idea-tool-row">
                                    <span className="tool-name">{t.name}</span>
                                    <span className="tool-gap">{t.gap}</span>
                                </div>
                            ))}
                        </div>
                        <div className="idea-card">
                            <h4>⚡ First Step You Can Take Today</h4>
                            <p style={{ color: 'var(--accent-amber)' }}>{result.firstStepToday}</p>
                        </div>
                        <div className="idea-card">
                            <h4>⚠️ Challenges & Solutions</h4>
                            {result.challenges?.map((c, i) => (
                                <div key={i} className="idea-challenge">
                                    <div className="challenge-q">🔴 {c.challenge}</div>
                                    <div className="challenge-a">✅ {c.solution}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'features' && (
                    <div className="idea-section-group">
                        <div className="idea-card">
                            <h4>🏆 Standout Features (What No One Else Has)</h4>
                            {result.standoutFeatures?.map((f, i) => (
                                <div key={i} className="idea-feature-row">
                                    <div className="feature-top">
                                        <span className="feature-name">{f.feature}</span>
                                        <Tag color={IMPACT_COLOR[f.impact] || '#f59e0b'}>{f.impact} IMPACT</Tag>
                                    </div>
                                    <div className="feature-why">{f.why}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'tech' && (
                    <div className="idea-section-group">
                        <div className="idea-card">
                            <h4>⚙️ Recommended Tech Stack</h4>
                            <div className="tech-table">
                                <div className="tech-header">
                                    <span>Layer</span><span>Technology</span><span>Why</span><span>Cost</span>
                                </div>
                                {result.techStack?.map((t, i) => (
                                    <div key={i} className="tech-row">
                                        <span className="tech-layer">{t.layer}</span>
                                        <span className="tech-name">{t.technology}</span>
                                        <span className="tech-why">{t.why}</span>
                                        <span className={`tech-cost ${t.cost?.toLowerCase().includes('free') ? 'free' : 'paid'}`}>{t.cost}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="idea-card">
                            <h4>📊 Feasibility Analysis</h4>
                            <p>{result.feasibilityReason}</p>
                        </div>
                    </div>
                )}

                {activeTab === 'plan' && (
                    <div className="idea-section-group">
                        {result.implementationPlan?.map((phase, i) => (
                            <div key={i} className="idea-card phase-card">
                                <div className="phase-header">
                                    <span className="phase-num">Phase {i + 1}</span>
                                    <span className="phase-name">{phase.phase}</span>
                                    <span className="phase-dur">{phase.duration}</span>
                                </div>
                                <ul className="phase-tasks">
                                    {phase.tasks?.map((task, j) => <li key={j}>{task}</li>)}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'monetize' && (
                    <div className="idea-section-group">
                        {result.monetization?.map((m, i) => (
                            <div key={i} className="idea-card money-card">
                                <div className="money-stream">{m.stream}</div>
                                <div className="money-model">{m.model}</div>
                                <div className="money-potential">📈 {m.potential}</div>
                            </div>
                        ))}
                    </div>
                )}

            </div>

            {/* Reset */}
            <div style={{ padding: '8px 0', display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => { setResult(null); setIdea(''); }}>↺ New Idea</button>
                <button className="btn btn-ghost btn-sm" onClick={() => {
                    addMessage({ role: 'system', content: `💡 **Idea Optimized!**\n\n**${result.optimizedIdea}**\n\n**Unique Angle:** ${result.uniqueAngle}\n\n**One-liner:** *"${result.oneLiner}"*\n\nUniqueness: ${result.uniquenessScore}/100 | Feasibility: ${result.feasibilityScore}/100` });
                }}>📤 Share to Chat</button>
            </div>

            <style>{`
        .idea-panel { height:100%; overflow-y:auto; padding:10px 12px; display:flex; flex-direction:column; gap:8px; }
        .idea-result-header { background:rgba(0,0,0,0.25); border:1px solid var(--border-default); border-radius:10px; padding:12px; display:flex; gap:12px; align-items:flex-start; }
        .idea-title-row { flex:1; }
        .idea-scores { display:flex; gap:12px; flex-shrink:0; }
        .idea-oneliner { font-size:12px; color:var(--accent-cyan); background:rgba(0,212,255,0.05); border:1px solid rgba(0,212,255,0.15); border-radius:8px; padding:8px 12px; }
        .idea-tabs { display:flex; gap:4px; flex-wrap:wrap; }
        .idea-tab { padding:4px 10px; font-size:11px; background:rgba(255,255,255,0.04); border:1px solid var(--border-default); border-radius:99px; color:var(--text-muted); cursor:pointer; transition:all 0.15s; white-space:nowrap; }
        .idea-tab.active { background:rgba(0,212,255,0.1); border-color:rgba(0,212,255,0.3); color:var(--accent-cyan); }
        .idea-tab-content { flex:1; }
        .idea-section-group { display:flex; flex-direction:column; gap:8px; }
        .idea-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:6px; }
        .idea-card h4 { margin:0; font-size:11px; font-weight:700; color:var(--text-primary); }
        .idea-card p { margin:0; font-size:12px; color:var(--text-secondary); line-height:1.5; }
        .idea-tool-row { display:flex; flex-direction:column; gap:2px; padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.04); }
        .idea-tool-row:last-child { border:none; }
        .tool-name { font-size:11px; font-weight:700; color:var(--accent-amber); }
        .tool-gap { font-size:11px; color:var(--text-muted); }
        .idea-challenge { padding:6px 0; border-bottom:1px solid rgba(255,255,255,0.04); }
        .idea-challenge:last-child { border:none; }
        .challenge-q { font-size:11px; color:#ef4444; margin-bottom:3px; }
        .challenge-a { font-size:11px; color:#10b981; }
        .idea-feature-row { padding:7px 0; border-bottom:1px solid rgba(255,255,255,0.04); display:flex; flex-direction:column; gap:3px; }
        .idea-feature-row:last-child { border:none; }
        .feature-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .feature-name { font-size:12px; font-weight:600; color:var(--text-primary); flex:1; }
        .feature-why { font-size:11px; color:var(--text-muted); }
        .tech-table { display:flex; flex-direction:column; gap:4px; }
        .tech-header { display:grid; grid-template-columns:80px 1fr 1fr 60px; gap:8px; padding:4px 6px; font-size:9px; font-weight:700; color:var(--text-muted); letter-spacing:.06em; }
        .tech-row { display:grid; grid-template-columns:80px 1fr 1fr 60px; gap:8px; padding:5px 6px; background:rgba(255,255,255,0.02); border-radius:5px; align-items:center; }
        .tech-layer { font-size:10px; color:var(--text-muted); }
        .tech-name { font-size:11px; font-weight:600; color:var(--text-primary); }
        .tech-why { font-size:10px; color:var(--text-secondary); }
        .tech-cost.free { font-size:10px; color:#10b981; font-weight:700; }
        .tech-cost.paid { font-size:10px; color:#f59e0b; }
        .phase-card { }
        .phase-header { display:flex; align-items:center; gap:8px; margin-bottom:6px; }
        .phase-num { font-size:9px; padding:2px 7px; background:rgba(0,212,255,0.1); border:1px solid rgba(0,212,255,0.2); border-radius:99px; color:var(--accent-cyan); font-weight:700; }
        .phase-name { font-size:12px; font-weight:600; color:var(--text-primary); flex:1; }
        .phase-dur { font-size:10px; color:var(--accent-amber); }
        .phase-tasks { margin:0; padding-left:16px; display:flex; flex-direction:column; gap:3px; }
        .phase-tasks li { font-size:11px; color:var(--text-secondary); }
        .money-card { }
        .money-stream { font-size:13px; font-weight:700; color:var(--text-primary); }
        .money-model { font-size:11px; color:var(--text-secondary); }
        .money-potential { font-size:11px; color:#10b981; margin-top:3px; }
      `}</style>
        </div>
    );
}
