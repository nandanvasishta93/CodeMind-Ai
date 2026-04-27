import React from 'react';
import useStore from '../../store/useStore';
import { runShadowDeveloper } from '../../services/api';

function buildLineDiff(originalCode, expertCode) {
  const originalLines = originalCode.split('\n');
  const expertLines = expertCode.split('\n');
  const max = Math.max(originalLines.length, expertLines.length);
  const diff = [];

  for (let i = 0; i < max; i += 1) {
    const yours = originalLines[i] || '';
    const expert = expertLines[i] || '';
    if (yours !== expert) {
      diff.push({
        line: i + 1,
        yours,
        expert,
      });
    }
  }

  return diff;
}

export default function ShadowPanel() {
  const {
    code,
    language,
    shadowResult,
    setShadowResult,
    isShadowing,
    setIsShadowing,
    setCode,
    addMessage,
  } = useStore();

  const run = async () => {
    setIsShadowing(true);
    try {
      const result = await runShadowDeveloper({ code, language });
      setShadowResult(result);
    } catch (error) {
      addMessage({ role: 'system', content: `Shadow developer failed: ${error.message}` });
    }
    setIsShadowing(false);
  };

  if (!shadowResult) {
    return (
      <div className="shadow-panel shadow-empty">
        <div className="shadow-hero">
          <div className="shadow-label">Shadow</div>
          <h3>Expert Parallel Coding</h3>
          <p>See how an experienced engineer would solve the same problem side by side.</p>
          <button className="btn btn-primary" onClick={run} disabled={isShadowing}>
            {isShadowing ? 'Generating expert version...' : 'Generate expert version'}
          </button>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const lineDiff = buildLineDiff(code, shadowResult.expertCode);

  return (
    <div className="shadow-panel">
      <div className="shadow-top-card standout-card">
        <div className="shadow-title">Expert style</div>
        <p>{shadowResult.expertStyle}</p>
        <p className="shadow-summary">{shadowResult.summary}</p>
      </div>

      <div className="shadow-columns">
        <div className="shadow-column">
          <div className="shadow-title">Your current code</div>
          <pre>{code}</pre>
        </div>
        <div className="shadow-column">
          <div className="shadow-title">Expert shadow version</div>
          <pre>{shadowResult.expertCode}</pre>
        </div>
      </div>

      <div className="shadow-top-card">
        <div className="shadow-title">Diff Against Expert</div>
        {lineDiff.length ? (
          <div className="line-diff-list">
            {lineDiff.map((item, index) => (
              <div key={`${item.line}-${index}`} className="line-diff-card">
                <div className="line-diff-head">Line {item.line}</div>
                <div className="line-diff-grid">
                  <div>
                    <div className="line-diff-label bad">Yours</div>
                    <pre className="line-snippet bad">{item.yours || '(empty)'}</pre>
                  </div>
                  <div>
                    <div className="line-diff-label good">Expert</div>
                    <pre className="line-snippet good">{item.expert || '(empty)'}</pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="shadow-empty-state">Your current code already matches the expert version very closely.</div>
        )}
      </div>

      <div className="shadow-top-card">
        <div className="shadow-title">Expert Replay</div>
        <div className="replay-list">
          {shadowResult.replay?.map((step, index) => (
            <div key={index} className="replay-card">
              <div className="replay-top">
                <span className="replay-step">Step {index + 1}</span>
                <span className="replay-risk">{step.riskShift}</span>
              </div>
              <div className="replay-name">{step.step}</div>
              <div className="replay-copy">{step.whatChanged}</div>
              <div className="replay-why">Why it matters: {step.why}</div>
            </div>
          ))}
        </div>
      </div>

      {shadowResult.lineCoaching?.length > 0 && (
        <div className="shadow-top-card">
          <div className="shadow-title">Line-by-Line Coaching</div>
          <div className="coaching-list">
            {shadowResult.lineCoaching.map((item, index) => (
              <div key={index} className="coaching-card">
                <div className="coaching-head">Line {item.line}</div>
                <div className="shadow-row"><strong>You:</strong> {item.yours}</div>
                <div className="shadow-row"><strong>Expert:</strong> {item.expert}</div>
                <div className="shadow-row"><strong>Insight:</strong> {item.insight}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="shadow-diffs">
        {shadowResult.differences?.map((item, index) => (
          <div key={index} className="shadow-diff-card">
            <div className="shadow-title">{item.area}</div>
            <div className="shadow-row"><strong>You:</strong> {item.yours}</div>
            <div className="shadow-row"><strong>Expert:</strong> {item.expert}</div>
            <div className="shadow-row"><strong>Why:</strong> {item.reason}</div>
          </div>
        ))}
      </div>

      <div className="shadow-top-card">
        <div className="shadow-title">Coaching notes</div>
        <ul>
          {shadowResult.coachingNotes?.map((note, index) => <li key={index}>{note}</li>)}
        </ul>
      </div>

      <div className="shadow-actions">
        <button className="btn btn-primary btn-sm" onClick={() => setCode(shadowResult.expertCode)}>
          Apply expert version
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => setShadowResult(null)}>
          New shadow run
        </button>
      </div>
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.shadow-panel { height: 100%; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.shadow-empty { align-items: center; justify-content: center; }
.shadow-hero { max-width: 460px; text-align: center; margin: auto; display: flex; flex-direction: column; gap: 10px; align-items: center; }
.shadow-label, .shadow-title { font-size: 11px; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; }
.shadow-hero h3 { margin: 0; color: var(--text-primary); }
.shadow-hero p, .shadow-row, .shadow-top-card p, .shadow-top-card li, .replay-copy, .replay-why, .shadow-empty-state { color: var(--text-secondary); font-size: 12px; line-height: 1.55; }
.shadow-top-card, .shadow-diff-card, .shadow-column, .line-diff-card, .replay-card, .coaching-card { background: var(--bg-card); border: 1px solid var(--border-default); border-radius: 10px; padding: 12px; }
.standout-card { border-color: rgba(0,212,255,.28); box-shadow: inset 0 0 0 1px rgba(0,212,255,.08); }
.shadow-summary { color: var(--text-primary) !important; }
.shadow-columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
.shadow-column pre, .line-snippet { margin: 0; background: rgba(0,0,0,0.35); padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 11px; color: var(--text-primary); }
.shadow-column pre { min-height: 180px; }
.line-diff-list, .replay-list, .coaching-list { display: flex; flex-direction: column; gap: 8px; }
.line-diff-head, .coaching-head, .replay-step { font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: .08em; }
.line-diff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; }
.line-diff-label { font-size: 10px; margin-bottom: 4px; font-weight: 700; }
.line-diff-label.bad { color: #f97316; }
.line-diff-label.good { color: #10b981; }
.line-snippet.bad { border: 1px solid rgba(249,115,22,.25); }
.line-snippet.good { border: 1px solid rgba(16,185,129,.25); }
.replay-top { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; }
.replay-risk { font-size: 10px; color: var(--accent-amber); font-weight: 700; }
.replay-name { font-size: 13px; color: var(--text-primary); font-weight: 700; margin-bottom: 6px; }
.replay-why { color: var(--text-primary); margin-top: 4px; }
.shadow-diffs { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.shadow-row { margin-bottom: 6px; }
.shadow-top-card ul { margin: 0; padding-left: 18px; }
.shadow-actions { display: flex; gap: 8px; flex-wrap: wrap; }
`;
