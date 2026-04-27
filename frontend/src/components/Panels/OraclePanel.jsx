import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { runDeployOracle } from '../../services/api';

const verdictColors = {
  GREEN: '#10b981',
  CAUTION: '#f59e0b',
  BLOCK: '#ef4444',
};

function ScoreRing({ score, label, color }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dash = (score / 100) * circumference;

  return (
    <div className="score-ring-wrap">
      <svg width="86" height="86" viewBox="0 0 86 86">
        <circle cx="43" cy="43" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="43"
          cy="43"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
          transform="rotate(-90 43 43)"
        />
        <text x="43" y="48" textAnchor="middle" fill={color} fontSize="18" fontWeight="bold">{score}</text>
      </svg>
      <div className="score-ring-label">{label}</div>
    </div>
  );
}

function ListCard({ title, items, empty, variant = 'neutral' }) {
  return (
    <div className="oracle-card">
      <div className="oracle-title">{title}</div>
      {items?.length ? (
        <div className="oracle-list">
          {items.map((item, index) => (
            <div key={index} className={`oracle-issue ${variant}`}>
              <div className="oracle-issue-title">{item.title || item}</div>
              {item.file && <div className="oracle-issue-meta">{item.file} line {item.line}</div>}
              {!item.file && item.line && <div className="oracle-issue-meta">Line {item.line}</div>}
              {item.impact && <div className="oracle-issue-copy">{item.impact}</div>}
              {!item.impact && !item.file && <div className="oracle-issue-copy">{item}</div>}
            </div>
          ))}
        </div>
      ) : (
        <div className="oracle-empty-state">{empty}</div>
      )}
    </div>
  );
}

export default function OraclePanel() {
  const {
    code,
    language,
    oracleResult,
    setOracleResult,
    isOracleRunning,
    setIsOracleRunning,
    addMessage,
  } = useStore();
  const [command, setCommand] = useState('npm run build');

  const run = async () => {
    setIsOracleRunning(true);
    try {
      const result = await runDeployOracle({ code, language, command });
      setOracleResult(result);
    } catch (error) {
      addMessage({ role: 'system', content: `Deploy oracle failed: ${error.message}` });
    }
    setIsOracleRunning(false);
  };

  return (
    <div className="oracle-panel">
      <div className="oracle-card standout-card">
        <div className="oracle-title">Pre-Deployment Failure Oracle</div>
        <p>Estimate deploy risk before you ship. Use any command you want to sanity-check.</p>
        <input
          className="input"
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder="git push origin main"
        />
        <button className="btn btn-primary" onClick={run} disabled={isOracleRunning}>
          {isOracleRunning ? 'Running oracle...' : 'Run deploy check'}
        </button>
      </div>

      {oracleResult && (
        <>
          <div className="oracle-card">
            <div className="oracle-header-row">
              <span className="oracle-title">Deploy Verdict</span>
              <span className="oracle-badge" style={{ color: verdictColors[oracleResult.verdict] || '#00d4ff' }}>
                {oracleResult.verdict}
              </span>
            </div>
            <p>{oracleResult.summary}</p>
            <div className="oracle-strategy">Recommended strategy: {oracleResult.recommendedStrategy}</div>
            <div className="oracle-metrics">
              <div className="oracle-metric"><strong>Safe load</strong><span>{oracleResult.safeLoad} users</span></div>
              <div className="oracle-metric"><strong>Crash point</strong><span>{oracleResult.crashPoint} users</span></div>
              <div className="oracle-metric"><strong>Est. monthly cost</strong><span>${oracleResult.estimatedMonthlyCost}</span></div>
              <div className="oracle-metric"><strong>Command</strong><span>{oracleResult.analyzedCommand}</span></div>
            </div>
          </div>

          <div className="oracle-card score-card">
            <div className="oracle-title">Deploy Score Dashboard</div>
            <div className="score-grid">
              <ScoreRing score={oracleResult.deployScore || 0} label="Ship Score" color={verdictColors[oracleResult.verdict] || '#00d4ff'} />
              <ScoreRing score={oracleResult.scoreBreakdown?.reliability || 0} label="Reliability" color="#00d4ff" />
              <ScoreRing score={oracleResult.scoreBreakdown?.security || 0} label="Security" color="#ef4444" />
              <ScoreRing score={oracleResult.scoreBreakdown?.observability || 0} label="Observability" color="#f59e0b" />
            </div>
          </div>

          <div className="oracle-grid">
            <ListCard
              title="Critical issues"
              items={oracleResult.criticalIssues}
              empty="No deploy-blocking issue detected in demo mode."
              variant="critical"
            />
            <ListCard
              title="Warnings"
              items={oracleResult.warnings}
              empty="No warnings found."
              variant="warning"
            />
          </div>

          <div className="oracle-grid">
            <ListCard
              title="Monitoring checklist"
              items={oracleResult.monitoringChecklist?.map((item) => ({ title: item }))}
              empty="No monitoring guidance generated."
            />
            <ListCard
              title="Recommended next steps"
              items={oracleResult.suggestions?.map((item) => ({ title: item }))}
              empty="No follow-up guidance generated."
            />
          </div>

          <div className="oracle-grid">
            <ListCard
              title="Deployment plan"
              items={oracleResult.deploymentPlan?.map((item) => ({ title: item }))}
              empty="No rollout plan generated."
            />
            <ListCard
              title="Rollback plan"
              items={oracleResult.rollbackPlan?.map((item) => ({ title: item }))}
              empty="No rollback plan generated."
            />
          </div>
        </>
      )}
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.oracle-panel { height: 100%; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.oracle-card { background: var(--bg-card); border: 1px solid var(--border-default); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.standout-card { border-color: rgba(0,212,255,.25); box-shadow: inset 0 0 0 1px rgba(0,212,255,.06); }
.oracle-title { font-size: 11px; font-weight: 700; color: var(--text-primary); text-transform: uppercase; letter-spacing: 0.08em; }
.oracle-card p, .oracle-empty-state, .oracle-issue-copy, .oracle-metric span, .oracle-strategy, .score-ring-label { color: var(--text-secondary); font-size: 12px; line-height: 1.55; margin: 0; }
.oracle-header-row { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.oracle-badge { font-size: 11px; font-weight: 700; }
.oracle-strategy { color: var(--text-primary); }
.oracle-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.oracle-metric { background: rgba(255,255,255,0.03); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.oracle-metric strong { color: var(--text-primary); font-size: 11px; }
.score-card { align-items: center; }
.score-grid { width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
.score-ring-wrap { display:flex; flex-direction:column; align-items:center; gap:4px; }
.oracle-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
.oracle-list { display:flex; flex-direction:column; gap:8px; }
.oracle-issue { border-radius: 8px; padding: 10px; border: 1px solid; }
.oracle-issue.critical { border-color: rgba(239,68,68,0.3); background: rgba(239,68,68,0.08); }
.oracle-issue.warning { border-color: rgba(245,158,11,0.3); background: rgba(245,158,11,0.08); }
.oracle-issue.neutral { border-color: rgba(0,212,255,0.15); background: rgba(0,212,255,0.04); }
.oracle-issue-title { color: var(--text-primary); font-size: 12px; font-weight: 600; margin-bottom: 4px; }
.oracle-issue-meta { color: var(--text-muted); font-size: 10px; margin-bottom: 6px; }
`;
