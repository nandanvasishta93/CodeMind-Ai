import React from 'react';
import useStore from '../../store/useStore';
import { runDebate } from '../../services/api';

const priorityColor = {
  security: '#ef4444',
  correctness: '#f97316',
  performance: '#f59e0b',
  maintainability: '#00d4ff',
};

export default function DebatePanel() {
  const {
    code,
    language,
    debateResult,
    setDebateResult,
    isDebating,
    setIsDebating,
    setCode,
    addMessage,
  } = useStore();

  const run = async () => {
    setIsDebating(true);
    try {
      const result = await runDebate({ code, language });
      setDebateResult(result);
    } catch (error) {
      addMessage({ role: 'system', content: `Debate failed: ${error.message}` });
    }
    setIsDebating(false);
  };

  if (!debateResult) {
    return (
      <div className="debate-panel debate-empty">
        <div className="debate-hero">
          <div className="debate-icon">Debate</div>
          <h3>Multi-Agent Debate</h3>
          <p>Security, performance, and clean-code experts review the same code from different angles.</p>
          <button className="btn btn-primary" onClick={run} disabled={isDebating}>
            {isDebating ? 'Running debate...' : 'Start Debate'}
          </button>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const priority = debateResult.topPriority || 'maintainability';

  return (
    <div className="debate-panel">
      <div className="debate-summary" style={{ borderColor: `${priorityColor[priority] || '#00d4ff'}55` }}>
        <div className="debate-meta">
          <span className="debate-chip" style={{ color: priorityColor[priority] || '#00d4ff' }}>
            Top priority: {priority}
          </span>
        </div>
        <p>{debateResult.summary}</p>
        <p className="debate-merged">{debateResult.mergedRecommendation}</p>
      </div>

      <div className="debate-grid">
        {debateResult.agents?.map((agent) => (
          <div key={agent.role} className="debate-card">
            <div className="debate-role">{agent.role}</div>
            <div className="debate-priority">{agent.priority}</div>
            <p className="debate-verdict">{agent.verdict}</p>
            <ul>
              {agent.findings?.map((finding, index) => <li key={index}>{finding}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <div className="debate-card">
        <div className="debate-role">Recommended order</div>
        <ol className="debate-order">
          {debateResult.recommendedOrder?.map((item, index) => <li key={index}>{item}</li>)}
        </ol>
      </div>

      <div className="debate-card">
        <div className="debate-role">Consolidated fix</div>
        <pre className="debate-code">{debateResult.consolidatedFix}</pre>
      </div>

      <div className="debate-actions">
        <button className="btn btn-primary btn-sm" onClick={() => setCode(debateResult.consolidatedFix)}>
          Apply merged fix
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => setDebateResult(null)}>
          New debate
        </button>
      </div>
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.debate-panel { height: 100%; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.debate-empty { align-items: center; justify-content: center; }
.debate-hero { max-width: 440px; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center; margin: auto; }
.debate-icon { font-size: 12px; text-transform: uppercase; letter-spacing: 0.2em; color: var(--accent-cyan); }
.debate-hero h3, .debate-role { margin: 0; color: var(--text-primary); font-weight: 700; }
.debate-hero p, .debate-card li, .debate-card p, .debate-order li { color: var(--text-secondary); font-size: 12px; line-height: 1.55; }
.debate-summary, .debate-card { background: var(--bg-card); border: 1px solid var(--border-default); border-radius: 10px; padding: 12px; }
.debate-chip { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
.debate-merged { color: var(--text-primary) !important; }
.debate-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.debate-priority { font-size: 10px; color: var(--text-muted); margin: 4px 0 8px; }
.debate-verdict { color: var(--text-primary) !important; margin: 0 0 8px; }
.debate-card ul, .debate-order { margin: 0; padding-left: 18px; }
.debate-code { margin: 0; background: rgba(0,0,0,0.35); padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 11px; color: var(--text-primary); }
.debate-actions { display: flex; gap: 8px; flex-wrap: wrap; }
`;
