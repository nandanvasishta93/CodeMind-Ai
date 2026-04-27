import React, { useMemo } from 'react';
import useStore from '../../store/useStore';

function groupBy(arr, keyFn) {
    return arr.reduce((acc, item) => {
        const k = keyFn(item);
        if (!acc[k]) acc[k] = [];
        acc[k].push(item);
        return acc;
    }, {});
}

function BarChart({ data, colorFn = () => 'var(--accent-cyan)' }) {
    const maxVal = Math.max(...data.map(d => d.value), 1);
    return (
        <div className="bar-chart">
            {data.map((d, i) => (
                <div key={i} className="bar-row">
                    <div className="bar-label">{d.label}</div>
                    <div className="bar-track">
                        <div
                            className="bar-fill"
                            style={{
                                width: `${(d.value / maxVal) * 100}%`,
                                background: colorFn(d, i),
                                transition: 'width 0.8s ease',
                            }}
                        />
                    </div>
                    <div className="bar-val">{d.value}</div>
                </div>
            ))}
        </div>
    );
}

export default function AnalyticsPanel() {
    const { analyticsLog, xp, level, badges, debugHistory } = useStore();

    const stats = useMemo(() => {
        const byType = groupBy(analyticsLog.filter(e => e.type), e => e.type);
        const typeCounts = Object.entries(byType)
            .map(([type, events]) => ({ label: type.replace(/_/g, ' '), value: events.length }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 6);

        const bySeverity = groupBy(analyticsLog.filter(e => e.severity), e => e.severity);
        const severityCounts = ['critical', 'error', 'warning', 'info']
            .map(s => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: (bySeverity[s] || []).length }))
            .filter(s => s.value > 0);

        const byLanguage = groupBy(analyticsLog.filter(e => e.language), e => e.language);
        const langCounts = Object.entries(byLanguage)
            .map(([lang, events]) => ({ label: lang, value: events.length }))
            .sort((a, b) => b.value - a.value);

        const now = Date.now();
        const sessionsByDay = [...Array(7)].map((_, i) => {
            const d = new Date(now - (6 - i) * 86400000);
            const label = d.toLocaleDateString('en', { weekday: 'short' });
            const dayStart = now - (6 - i) * 86400000;
            const dayEnd = dayStart + 86400000;
            const value = analyticsLog.filter(e => {
                const t = new Date(e.timestamp).getTime();
                return t >= dayStart && t < dayEnd;
            }).length;
            return { label, value };
        });

        const totalBugs = analyticsLog.filter(e => e.type).length;
        const avgPerSession = debugHistory.length > 0
            ? (totalBugs / debugHistory.length).toFixed(1)
            : '0.0';
        const hasData = analyticsLog.length > 0 || debugHistory.length > 0;

        return { typeCounts, severityCounts, langCounts, sessionsByDay, totalBugs, avgPerSession, hasData };
    }, [analyticsLog, debugHistory]);

    const severityColors = {
        Critical: 'var(--accent-red)',
        Error: '#f97316',
        Warning: 'var(--accent-amber)',
        Info: 'var(--accent-cyan)',
    };

    const bugColorFn = (_, i) => {
        const colors = ['var(--accent-red)', '#f97316', 'var(--accent-amber)', 'var(--accent-cyan)', 'var(--accent-green)', 'var(--accent-violet)'];
        return colors[i % colors.length];
    };

    const langColorFn = (_, i) => {
        const colors = ['var(--accent-cyan)', 'var(--accent-violet)', 'var(--accent-amber)', 'var(--accent-green)', 'var(--accent-red)'];
        return colors[i % colors.length];
    };

    const topBugLabel = stats.typeCounts[0]?.label?.toLowerCase() || '';
    const insight = topBugLabel.includes('loop')
        ? '💡 Rubber-duck debug before writing loops — say aloud what i equals at start and end.'
        : topBugLabel.includes('null')
            ? '💡 Adopt null-safe patterns: Optional types, early guards, or the ?? operator.'
            : '💡 Write a unit test for this bug type every time — it builds muscle memory.';

    return (
        <div className="analytics-panel">
            {/* KPI Row — always visible */}
            <div className="kpi-row">
                <div className="kpi-card">
                    <div className="kpi-val" style={{ color: 'var(--accent-cyan)' }}>{stats.totalBugs}</div>
                    <div className="kpi-label">Bugs Analyzed</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-val" style={{ color: 'var(--accent-violet)' }}>{debugHistory.length}</div>
                    <div className="kpi-label">Sessions</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-val" style={{ color: 'var(--accent-amber)' }}>{stats.avgPerSession}</div>
                    <div className="kpi-label">Avg Bugs/Session</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-val" style={{ color: 'var(--accent-green)' }}>Lv.{level}</div>
                    <div className="kpi-label">{xp} XP · {badges.length} Badges</div>
                </div>
            </div>

            {/* Charts — only once real data exists */}
            {stats.hasData ? (
                <div className="analytics-grid">
                    {stats.typeCounts.length > 0 && (
                        <div className="analytics-card">
                            <div className="ac-title">🐛 Most Common Bug Types</div>
                            <BarChart data={stats.typeCounts} colorFn={bugColorFn} />
                        </div>
                    )}
                    {stats.severityCounts.length > 0 && (
                        <div className="analytics-card">
                            <div className="ac-title">⚠ Bug Severity Breakdown</div>
                            <BarChart data={stats.severityCounts} colorFn={(d) => severityColors[d.label] || 'var(--accent-cyan)'} />
                        </div>
                    )}
                    {stats.langCounts.length > 0 && (
                        <div className="analytics-card">
                            <div className="ac-title">💬 Languages Analyzed</div>
                            <BarChart data={stats.langCounts} colorFn={langColorFn} />
                        </div>
                    )}
                    <div className="analytics-card">
                        <div className="ac-title">📅 Activity (Last 7 Days)</div>
                        <BarChart data={stats.sessionsByDay} colorFn={() => 'var(--accent-violet)'} />
                    </div>
                    {stats.typeCounts[0] && (
                        <div className="analytics-card analytics-tip">
                            <div className="ac-title">🎓 Personalized Insight</div>
                            <div className="tip-bug">
                                Your most common bug: <strong style={{ color: 'var(--accent-red)' }}>{stats.typeCounts[0].label}</strong>
                            </div>
                            <div className="tip-advice">{insight}</div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="empty-state" style={{ flex: 1 }}>
                    <div className="empty-state-icon">📊</div>
                    <div className="empty-state-text">
                        Run an analysis to start tracking your debugging patterns and session activity.
                    </div>
                </div>
            )}

            <style>{`
        .analytics-panel { padding:12px 14px; overflow-y:auto; height:100%; display:flex; flex-direction:column; gap:12px; }
        .kpi-row { display:flex; gap:8px; flex-shrink:0; }
        .kpi-card { flex:1; background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-md); padding:10px 12px; text-align:center; transition:border-color var(--trans-fast); }
        .kpi-card:hover { border-color:var(--border-accent); }
        .kpi-val { font-size:22px; font-weight:800; line-height:1; margin-bottom:3px; font-variant-numeric:tabular-nums; }
        .kpi-label { font-size:9.5px; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; }
        .analytics-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(220px,1fr)); gap:10px; }
        .analytics-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-lg); padding:12px 14px; }
        .analytics-tip { grid-column:1/-1; border-color:rgba(0,212,255,0.2); }
        .ac-title { font-size:11px; font-weight:700; color:var(--text-primary); margin-bottom:10px; text-transform:uppercase; letter-spacing:0.04em; }
        .bar-chart { display:flex; flex-direction:column; gap:6px; }
        .bar-row { display:flex; align-items:center; gap:7px; }
        .bar-label { font-size:10.5px; color:var(--text-muted); min-width:90px; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; font-family:var(--font-mono); }
        .bar-track { flex:1; height:6px; background:rgba(255,255,255,0.06); border-radius:99px; overflow:hidden; }
        .bar-fill { height:100%; border-radius:99px; min-width:4px; }
        .bar-val { font-size:10px; color:var(--text-muted); min-width:18px; text-align:right; font-family:var(--font-mono); }
        .tip-bug { font-size:12px; color:var(--text-secondary); margin-bottom:8px; }
        .tip-advice { font-size:12.5px; color:var(--text-primary); line-height:1.6; background:rgba(0,212,255,0.05); border-left:2px solid var(--accent-cyan); padding:8px 10px; border-radius:0 var(--radius-sm) var(--radius-sm) 0; }
        @media (max-width:700px) { .kpi-row { flex-wrap:wrap; } .kpi-card { min-width:calc(50% - 4px); } }
      `}</style>
        </div>
    );
}
