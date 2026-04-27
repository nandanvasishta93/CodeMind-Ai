import React from 'react';
import useStore from '../../store/useStore';
import { explainToManager } from '../../services/api';

const riskColors = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export default function ManagerPanel() {
  const {
    code,
    language,
    analysisResult,
    managerResult,
    setManagerResult,
    addMessage,
  } = useStore();

  const [isLoading, setIsLoading] = React.useState(false);

  const run = async () => {
    if (!code.trim()) return;
    setIsLoading(true);
    try {
      const result = await explainToManager({
        code,
        language,
        bugs: analysisResult?.bugs || [],
      });
      setManagerResult(result);
    } catch (error) {
      addMessage({ role: 'system', content: `Manager mode failed: ${error.message}` });
    }
    setIsLoading(false);
  };

  if (!managerResult) {
    return (
      <div className="manager-panel manager-empty">
        <div className="manager-hero">
          <div className="manager-tag">Manager</div>
          <h3>Explain to My Manager</h3>
          <p>Turn technical failures into business-language summaries with risk, impact, and urgency.</p>
          <button className="btn btn-primary" onClick={run} disabled={isLoading}>
            {isLoading ? 'Summarizing...' : 'Create manager summary'}
          </button>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const riskColor = riskColors[managerResult.riskLevel] || '#00d4ff';

  return (
    <div className="manager-panel">
      <div className="manager-card manager-head">
        <div className="manager-top">
          <span className="manager-title">Risk level</span>
          <span className="manager-risk" style={{ color: riskColor }}>{managerResult.riskLevel}</span>
        </div>
        <p>{managerResult.managerSummary}</p>
      </div>

      <div className="manager-grid">
        <div className="manager-card">
          <div className="manager-title">Business impact</div>
          <p>{managerResult.businessImpact}</p>
        </div>
        <div className="manager-card">
          <div className="manager-title">Recommendation</div>
          <p>{managerResult.recommendation}</p>
        </div>
      </div>

      <div className="manager-grid">
        <div className="manager-card">
          <div className="manager-title">Analogy</div>
          <p>{managerResult.analogy}</p>
        </div>
        <div className="manager-card">
          <div className="manager-title">Estimated fix time</div>
          <div className="manager-time">{managerResult.estimatedFixTime}</div>
        </div>
      </div>

      <div className="manager-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => setManagerResult(null)}>
          New summary
        </button>
      </div>
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.manager-panel { height:100%; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:10px; }
.manager-empty { align-items:center; justify-content:center; }
.manager-hero { max-width:460px; margin:auto; text-align:center; display:flex; flex-direction:column; gap:10px; align-items:center; }
.manager-tag, .manager-title { font-size:11px; font-weight:700; color:var(--accent-green); text-transform:uppercase; letter-spacing:.08em; }
.manager-hero h3 { margin:0; color:var(--text-primary); }
.manager-hero p, .manager-card p { margin:0; color:var(--text-secondary); font-size:12px; line-height:1.55; }
.manager-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px; }
.manager-head { border-color:rgba(16,185,129,.25); }
.manager-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.manager-risk { font-size:12px; font-weight:800; }
.manager-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:10px; }
.manager-time { font-size:24px; font-weight:800; color:var(--text-primary); }
.manager-actions { display:flex; gap:8px; }
`;
