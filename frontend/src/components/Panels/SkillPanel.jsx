import React from 'react';
import {
    RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip
} from 'recharts';
import useStore from '../../store/useStore';

const trendIcon = { up: '↑', down: '↓', stable: '→' };
const trendColor = { up: 'var(--accent-red)', down: 'var(--accent-green)', stable: 'var(--accent-amber)' };

export default function SkillPanel() {
    const { developerProfile, debugHistory, bugsByLanguage } = useStore();
    const { skillRadar, bugDNA, debugScore, sessionsCount, bugsFixed } = developerProfile;

    const scoreColor = debugScore >= 75 ? 'var(--accent-green)' : debugScore >= 50 ? 'var(--accent-amber)' : 'var(--accent-red)';

    return (
        <div className="skill-panel">
            {/* Score header */}
            <div className="score-header">
                <div className="score-card">
                    <div className="score-label">Debug Score</div>
                    <div className="score-value" style={{ color: scoreColor }}>{debugScore}</div>
                    <div className="score-sub">/ 100</div>
                </div>
                <div className="score-stats">
                    <div className="stat-item">
                        <span className="stat-num">{sessionsCount}</span>
                        <span className="stat-label">Sessions</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-num">{bugsFixed}</span>
                        <span className="stat-label">Bugs Fixed</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-num">{debugHistory.length}</span>
                        <span className="stat-label">History</span>
                    </div>
                </div>
            </div>

            <div className="skill-grid">
                {/* Radar Chart */}
                <div className="skill-card">
                    <div className="skill-card-title">🎯 Skill Radar</div>
                    <ResponsiveContainer width="100%" height={180}>
                        <RadarChart data={skillRadar} cx="50%" cy="50%" outerRadius={70}>
                            <PolarGrid stroke="rgba(255,255,255,0.08)" />
                            <PolarAngleAxis
                                dataKey="skill"
                                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                            />
                            <Radar
                                name="Skills"
                                dataKey="value"
                                stroke="var(--accent-cyan)"
                                fill="var(--accent-cyan)"
                                fillOpacity={0.18}
                                strokeWidth={2}
                            />
                            <Tooltip
                                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '8px' }}
                                labelStyle={{ color: 'var(--text-primary)', fontSize: 12 }}
                                itemStyle={{ color: 'var(--accent-cyan)' }}
                            />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>

                {/* Bug DNA */}
                <div className="skill-card">
                    <div className="skill-card-title">🧬 Bug DNA</div>
                    {bugDNA.map((b, i) => (
                        <div key={i} className="dna-row animate-fadeInUp" style={{ animationDelay: `${i * 60}ms` }}>
                            <div className="dna-pattern">{b.pattern}</div>
                            <div className="dna-bar-wrap">
                                <div className="progress-bar">
                                    <div className="progress-fill" style={{ width: `${b.probability}%` }}></div>
                                </div>
                            </div>
                            <div className="dna-prob">{b.probability}%</div>
                            <div className="dna-trend" style={{ color: trendColor[b.trend] }}>
                                {trendIcon[b.trend]}
                            </div>
                        </div>
                    ))}
                    <div className="dna-note">Probability of encountering these bugs in future code</div>
                </div>

                {/* Debug History */}
                <div className="skill-card">
                    <div className="skill-card-title">📚 Debug History</div>
                    <div className="history-list">
                        {debugHistory.map((h, i) => (
                            <div key={h.id} className="history-row animate-fadeInUp" style={{ animationDelay: `${i * 40}ms` }}>
                                <div className="hist-meta">
                                    <span className="badge badge-violet">{h.language}</span>
                                    <span className={`badge ${h.bugs > 0 ? 'badge-error' : 'badge-success'}`}>
                                        {h.bugs} bug{h.bugs !== 1 ? 's' : ''}
                                    </span>
                                </div>
                                <div className="hist-code">{h.code}...</div>
                                <div className="hist-time">
                                    {h.timestamp
                                        ? (h.timestamp instanceof Date ? h.timestamp : new Date(h.timestamp)).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                                        : ''}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Cross-Language Bug Correlation */}
                {(() => {
                    const langs = Object.keys(bugsByLanguage);
                    if (langs.length < 2) return null;
                    // Find bug types appearing in 2+ languages
                    const allTypes = {};
                    langs.forEach(lang => {
                        Object.entries(bugsByLanguage[lang]).forEach(([type, count]) => {
                            if (!allTypes[type]) allTypes[type] = { count: 0, langs: [] };
                            allTypes[type].count += count;
                            allTypes[type].langs.push(`${lang}(${count})`);
                        });
                    });
                    const shared = Object.entries(allTypes)
                        .filter(([, v]) => v.langs.length >= 2)
                        .sort((a, b) => b[1].count - a[1].count)
                        .slice(0, 5);
                    if (shared.length === 0) return null;
                    return (
                        <div className="skill-card" style={{ gridColumn: '1/-1' }}>
                            <div className="skill-card-title">🌐 Cross-Language Bug Patterns</div>
                            <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:8 }}>These mistakes appear in multiple languages you code in:</div>
                            {shared.map(([type, info]) => (
                                <div key={type} className="cross-lang-row animate-fadeInUp">
                                    <span className="cross-type">{type}</span>
                                    <div className="cross-langs">{info.langs.map(l => (
                                        <span key={l} className="badge badge-info" style={{fontSize:9}}>{l}</span>
                                    ))}</div>
                                    <span className="cross-count">{info.count}x</span>
                                </div>
                            ))}
                            <div className="dna-note" style={{marginTop:8}}>💡 Focus on eliminating these — they cost you time in every language.</div>
                        </div>
                    );
                })()}

                {/* Mentor Tips */}
                <div className="skill-card">
                    <div className="skill-card-title">🎓 Mentor Mode</div>
                    <div className="mentor-tips">
                        <div className="mentor-tip">
                            <div className="tip-icon">💡</div>
                            <div>
                                <div className="tip-title">Loop Conditions</div>
                                <div className="tip-body">Always test your loop condition with the starting value. Ask: "Is this true when I first enter?"</div>
                            </div>
                        </div>
                        <div className="mentor-tip">
                            <div className="tip-icon">🧪</div>
                            <div>
                                <div className="tip-title">Test-First Thinking</div>
                                <div className="tip-body">Before writing code, define what the output should be for 3 different inputs.</div>
                            </div>
                        </div>
                        <div className="mentor-tip">
                            <div className="tip-icon">🔍</div>
                            <div>
                                <div className="tip-title">Read Error Messages</div>
                                <div className="tip-body">Error messages tell you exactly where the problem is — read them line by line.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .skill-panel { padding: 14px; overflow-y: auto; height: 100%; }
        .score-header {
          display: flex; align-items: center; gap: 20px;
          background: var(--grad-surface); border: 1px solid var(--border-accent);
          border-radius: var(--radius-lg); padding: 14px 20px; margin-bottom: 12px;
        }
        .score-card { display: flex; align-items: baseline; gap: 4px; }
        .score-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-right: 8px; font-weight: 600; }
        .score-value { font-size: 40px; font-weight: 800; line-height: 1; }
        .score-sub { font-size: 14px; color: var(--text-muted); }
        .score-stats { display: flex; gap: 24px; }
        .stat-item { display: flex; flex-direction: column; align-items: center; }
        .stat-num { font-size: 22px; font-weight: 700; color: var(--text-primary); line-height: 1; }
        .stat-label { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
        .skill-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
        .skill-card { background: var(--bg-card); border: 1px solid var(--border-default); border-radius: var(--radius-lg); padding: 12px; }
        .skill-card-title { font-size: 12px; font-weight: 700; color: var(--text-primary); margin-bottom: 10px; }
        .dna-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
        .dna-pattern { font-size: 10.5px; font-family: var(--font-mono); color: var(--text-muted); min-width: 150px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
        .dna-bar-wrap { flex: 1; }
        .dna-prob { font-size: 11px; font-weight: 700; color: var(--text-primary); min-width: 30px; text-align: right; }
        .dna-trend { font-size: 13px; font-weight: 700; min-width: 14px; }
        .dna-note { font-size: 10.5px; color: var(--text-muted); margin-top: 6px; font-style: italic; }
        .history-list { display: flex; flex-direction: column; gap: 7px; }
        .history-row { background: rgba(0,0,0,0.2); border-radius: var(--radius-sm); padding: 7px 9px; }
        .hist-meta { display: flex; gap: 5px; margin-bottom: 4px; }
        .hist-code { font-size: 11px; font-family: var(--font-mono); color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .hist-time { font-size: 10px; color: var(--text-muted); margin-top: 3px; }
        .mentor-tips { display: flex; flex-direction: column; gap: 10px; }
        .mentor-tip { display: flex; gap: 10px; align-items: flex-start; }
        .tip-icon { font-size: 18px; flex-shrink: 0; }
        .tip-title { font-size: 12px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
        .tip-body { font-size: 11.5px; color: var(--text-secondary); line-height: 1.5; }
        .cross-lang-row { display:flex; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid var(--border-default); }
        .cross-lang-row:last-of-type { border-bottom:none; }
        .cross-type { font-size:10.5px; font-family:var(--font-mono); color:var(--accent-amber); flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .cross-langs { display:flex; gap:4px; flex-wrap:wrap; }
        .cross-count { font-size:11px; font-weight:700; color:var(--text-muted); min-width:24px; text-align:right; }
      `}</style>
        </div>
    );
}
