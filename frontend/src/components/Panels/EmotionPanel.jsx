import React from 'react';
import useStore from '../../store/useStore';
import { detectEmotion } from '../../services/api';

const moodConfig = {
  calm: { color: '#10b981', label: 'Calm' },
  focused: { color: '#00d4ff', label: 'Focused' },
  confused: { color: '#f59e0b', label: 'Confused' },
  frustrated: { color: '#ef4444', label: 'Frustrated' },
  stressed: { color: '#f97316', label: 'Stressed' },
};

export default function EmotionPanel() {
  const {
    code,
    language,
    emotionResult,
    setEmotionResult,
    addMessage,
  } = useStore();

  const [isLoading, setIsLoading] = React.useState(false);

  const run = async () => {
    if (!code.trim()) return;
    setIsLoading(true);
    try {
      const result = await detectEmotion({ code, language });
      setEmotionResult(result);
    } catch (error) {
      addMessage({ role: 'system', content: `Emotion analysis failed: ${error.message}` });
    }
    setIsLoading(false);
  };

  if (!emotionResult) {
    return (
      <div className="emotion-panel emotion-empty">
        <div className="emotion-hero">
          <div className="emotion-tag">Wellbeing</div>
          <h3>Developer Emotion Intelligence</h3>
          <p>Check the emotional signal in your code and get a calm, actionable recommendation before the session spirals.</p>
          <button className="btn btn-primary" onClick={run} disabled={isLoading}>
            {isLoading ? 'Reading code mood...' : 'Analyze code mood'}
          </button>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const mood = moodConfig[emotionResult.emotion] || moodConfig.focused;

  return (
    <div className="emotion-panel">
      <div className="emotion-card emotion-head">
        <div className="emotion-score-wrap">
          <div className="emotion-score" style={{ color: mood.color }}>{emotionResult.emotionScore}</div>
          <div className="emotion-meta">
            <div className="emotion-title">Current mood</div>
            <div className="emotion-label" style={{ color: mood.color }}>{mood.label}</div>
          </div>
        </div>
        <p>{emotionResult.message}</p>
      </div>

      <div className="emotion-card">
        <div className="emotion-title">Encouragement</div>
        <p>{emotionResult.encouragement}</p>
      </div>

      <div className="emotion-card">
        <div className="emotion-title">Detected signals</div>
        {emotionResult.detected?.length ? (
          <div className="emotion-list">
            {emotionResult.detected.map((item, index) => (
              <div key={index} className="emotion-item">
                <div className="emotion-item-top">
                  <span className="emotion-type">{item.type}</span>
                  <span className="emotion-line">Line {item.line}</span>
                </div>
                <div className="emotion-evidence">{item.evidence}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="emotion-empty-state">No obvious frustration markers detected.</div>
        )}
      </div>

      <div className="emotion-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => setEmotionResult(null)}>
          New analysis
        </button>
      </div>
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.emotion-panel { height:100%; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:10px; }
.emotion-empty { align-items:center; justify-content:center; }
.emotion-hero { max-width:460px; margin:auto; text-align:center; display:flex; flex-direction:column; gap:10px; align-items:center; }
.emotion-tag, .emotion-title { font-size:11px; font-weight:700; color:var(--accent-violet); text-transform:uppercase; letter-spacing:.08em; }
.emotion-hero h3 { margin:0; color:var(--text-primary); }
.emotion-hero p, .emotion-card p, .emotion-evidence { margin:0; color:var(--text-secondary); font-size:12px; line-height:1.55; }
.emotion-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px; }
.emotion-head { border-color:rgba(168,85,247,.25); }
.emotion-score-wrap { display:flex; gap:12px; align-items:center; }
.emotion-score { font-size:38px; font-weight:900; line-height:1; }
.emotion-label { font-size:16px; font-weight:700; }
.emotion-list { display:flex; flex-direction:column; gap:8px; }
.emotion-item { background:rgba(255,255,255,.03); border-radius:8px; padding:10px; }
.emotion-item-top { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px; }
.emotion-type { color:var(--text-primary); font-size:11px; font-weight:700; }
.emotion-line { color:var(--text-muted); font-size:10px; font-family:var(--font-mono); }
.emotion-empty-state { color:var(--text-muted); font-size:12px; }
.emotion-actions { display:flex; gap:8px; }
`;
