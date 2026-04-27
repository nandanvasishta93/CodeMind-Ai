import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { runInterview } from '../../services/api';

const CATEGORY_COLORS = { Understanding: '#00d4ff', Debugging: '#ef4444', 'Problem Solving': '#f59e0b', Algorithms: '#a855f7', Testing: '#10b981' };

function ScoreBar({ score, label, color }) {
    return (
        <div style={{ marginBottom: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontSize: 11, color, fontWeight: 700 }}>{score}/100</span>
            </div>
            <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 99 }}>
                <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 99, transition: 'width 0.8s ease' }} />
            </div>
        </div>
    );
}

export default function InterviewPanel() {
    const { code, language, interviewResult, setInterviewResult, interviewStage, setInterviewStage, interviewScores, addInterviewScore, resetInterview } = useStore();
    const [userAnswer, setUserAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const totalQ = 5;

    const startOrNext = async (isNext = false) => {
        setIsLoading(true);
        setSubmitted(false);
        try {
            const stage = isNext ? interviewStage + 1 : interviewStage;
            const ans = isNext ? userAnswer : '';
            if (isNext && userAnswer) addInterviewScore(interviewResult?.score || 0);
            const result = await runInterview({ code, language, stage, userAnswer: ans });
            setInterviewResult(result);
            if (isNext) {
                setInterviewStage(interviewStage + 1);
                setUserAnswer('');
            }
        } catch (e) { console.error(e); }
        setIsLoading(false);
        setSubmitted(!!userAnswer);
    };

    const submitAnswer = async () => {
        if (!userAnswer.trim()) return;
        setIsLoading(true);
        try {
            const result = await runInterview({ code, language, stage: interviewStage, userAnswer });
            setInterviewResult(result);
            if (result.score) addInterviewScore(result.score);
            setSubmitted(true);
        } catch (e) { console.error(e); }
        setIsLoading(false);
    };

    const avgScore = interviewScores.length > 0 ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length) : 0;
    const isComplete = interviewResult?.isComplete;

    if (!interviewResult && !isLoading) {
        return (
            <div className="iv-panel iv-empty">
                <div className="iv-intro">
                    <span style={{ fontSize: 40 }}>🎓</span>
                    <h3>Interview Coach</h3>
                    <p>Practice explaining your code like a real technical interview.<br />
                        5 AI-scored questions: understanding, debugging, algorithms & testing.</p>
                    <button className="btn btn-primary" onClick={() => startOrNext(false)}>🎓 Start Interview</button>
                </div>
            </div>
        );
    }

    if (isComplete) {
        const finalScore = Math.round([...interviewScores].reduce((a, b) => a + b, 0) / Math.max(interviewScores.length, 1));
        const grade = finalScore >= 90 ? 'A+' : finalScore >= 80 ? 'A' : finalScore >= 70 ? 'B' : finalScore >= 60 ? 'C' : 'D';
        const gradeColor = finalScore >= 80 ? '#10b981' : finalScore >= 60 ? '#f59e0b' : '#ef4444';
        return (
            <div className="iv-panel iv-complete">
                <div className="iv-result-card">
                    <div style={{ fontSize: 48, textAlign: 'center' }}>🎓</div>
                    <h3 style={{ textAlign: 'center', margin: '8px 0' }}>Interview Complete!</h3>
                    <div className="iv-grade" style={{ color: gradeColor }}>{grade}</div>
                    <div className="iv-final-score" style={{ color: gradeColor }}>{finalScore}/100</div>
                    <div className="iv-score-breakdown">
                        {['Understanding', 'Debugging', 'Problem Solving', 'Algorithms', 'Testing'].map((cat, i) => (
                            <ScoreBar key={cat} score={interviewScores[i] || 0} label={cat} color={CATEGORY_COLORS[cat]} />
                        ))}
                    </div>
                    <div className={`iv-verdict ${finalScore >= 70 ? 'pass' : 'fail'}`}>
                        {finalScore >= 80 ? '🌟 Excellent! You explained this code like a senior developer.' :
                            finalScore >= 60 ? '✅ Good job! A few areas to improve for real interviews.' :
                                '📚 Keep practicing — use the Teach Me feature to strengthen your understanding.'}
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={resetInterview} style={{ marginTop: 10 }}>↺ Restart</button>
                </div>
            </div>
        );
    }

    const q = interviewResult?.currentQuestion;
    const catColor = q ? (CATEGORY_COLORS[q.category] || '#00d4ff') : '#00d4ff';

    return (
        <div className="iv-panel">
            {/* Progress */}
            <div className="iv-progress">
                {Array.from({ length: totalQ }, (_, i) => (
                    <div key={i} className={`iv-dot ${i < interviewStage ? 'done' : i === interviewStage ? 'active' : ''}`} />
                ))}
                <span className="iv-prog-text">Question {interviewStage + 1} of {totalQ}</span>
            </div>

            {isLoading ? (
                <div className="iv-loading"><span className="loading-spin">↻</span> AI is evaluating...</div>
            ) : q ? (
                <>
                    {/* Category badge */}
                    <div className="iv-category" style={{ borderColor: catColor, color: catColor }}>{q.category}</div>

                    {/* Question */}
                    <div className="iv-question">"{q.question}"</div>

                    {/* Hint */}
                    <details className="iv-hint-details">
                        <summary>💡 Show hint</summary>
                        <p>{q.hint}</p>
                    </details>

                    {/* Answer area */}
                    {!submitted && (
                        <div className="iv-answer-area">
                            <textarea
                                className="iv-textarea"
                                placeholder="Type your answer here... explain it as you would in a real interview."
                                value={userAnswer}
                                onChange={e => setUserAnswer(e.target.value)}
                                rows={3}
                            />
                            <button className="btn btn-primary btn-sm" onClick={submitAnswer} disabled={!userAnswer.trim()}>
                                Submit Answer ➤
                            </button>
                        </div>
                    )}

                    {/* Feedback */}
                    {submitted && interviewResult?.feedback && (
                        <div className="iv-feedback">
                            <ScoreBar score={interviewResult.score || 0} label="Your Score" color={catColor} />
                            <p className="iv-feedback-text">{interviewResult.feedback}</p>
                            {interviewResult.strengths?.length > 0 && (
                                <div className="iv-strengths">
                                    <strong>✅ Strengths:</strong>
                                    <ul>{interviewResult.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                </div>
                            )}
                            {interviewResult.improvements?.length > 0 && (
                                <div className="iv-improvements">
                                    <strong>📈 Improve:</strong>
                                    <ul>{interviewResult.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                </div>
                            )}
                            <button className="btn btn-primary btn-sm" onClick={() => startOrNext(true)}>
                                {interviewStage < totalQ - 1 ? 'Next Question ➤' : '🏁 Finish'}
                            </button>
                        </div>
                    )}
                </>
            ) : null}

            <style>{`
        .iv-panel { height:100%; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:10px; }
        .iv-empty { align-items:center; justify-content:center; }
        .iv-intro { text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px; }
        .iv-intro h3 { margin:0; font-size:15px; }
        .iv-intro p { margin:0; font-size:12px; color:var(--text-muted); line-height:1.5; }
        .iv-progress { display:flex; align-items:center; gap:6px; }
        .iv-dot { width:10px; height:10px; border-radius:50%; background:rgba(255,255,255,0.1); transition:all 0.3s; }
        .iv-dot.done { background:#10b981; }
        .iv-dot.active { background:var(--accent-cyan); box-shadow:0 0 8px var(--accent-cyan); }
        .iv-prog-text { font-size:11px; color:var(--text-muted); margin-left:4px; }
        .iv-loading { color:var(--text-muted); font-size:12px; display:flex; align-items:center; gap:8px; }
        .iv-category { display:inline-block; font-size:10px; font-weight:700; padding:2px 10px; border:1px solid; border-radius:99px; width:fit-content; }
        .iv-question { font-size:13px; color:var(--text-primary); background:rgba(255,255,255,0.04); border:1px solid var(--border-default); border-radius:8px; padding:10px 12px; font-style:italic; line-height:1.5; }
        .iv-hint-details { font-size:11px; color:var(--text-muted); }
        .iv-hint-details summary { cursor:pointer; color:var(--accent-amber); }
        .iv-hint-details p { margin:6px 0 0; padding:8px; background:rgba(245,158,11,0.06); border-radius:6px; }
        .iv-answer-area { display:flex; flex-direction:column; gap:6px; }
        .iv-textarea { width:100%; background:var(--bg-card); border:1px solid var(--border-default); border-radius:6px; padding:8px 10px; color:var(--text-primary); font-size:12px; resize:vertical; font-family:inherit; box-sizing:border-box; }
        .iv-textarea:focus { outline:none; border-color:var(--accent-cyan); }
        .iv-feedback { display:flex; flex-direction:column; gap:8px; background:rgba(0,212,255,0.04); border:1px solid rgba(0,212,255,0.15); border-radius:8px; padding:10px; }
        .iv-feedback-text { font-size:12px; color:var(--text-secondary); margin:0; }
        .iv-strengths, .iv-improvements { font-size:11px; }
        .iv-strengths strong { color:#10b981; }
        .iv-improvements strong { color:var(--accent-amber); }
        .iv-strengths ul, .iv-improvements ul { margin:4px 0 0; padding-left:16px; }
        .iv-strengths li, .iv-improvements li { margin-bottom:2px; color:var(--text-muted); }
        .iv-complete { align-items:center; justify-content:center; }
        .iv-result-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:12px; padding:20px; width:100%; max-width:320px; display:flex; flex-direction:column; gap:8px; }
        .iv-grade { font-size:48px; font-weight:900; text-align:center; }
        .iv-final-score { font-size:22px; font-weight:700; text-align:center; margin-top:-10px; }
        .iv-score-breakdown { display:flex; flex-direction:column; gap:4px; }
        .iv-verdict { font-size:12px; text-align:center; padding:8px; border-radius:6px; background:rgba(255,255,255,0.04); }
        .iv-verdict.pass { color:#10b981; }
        .iv-verdict.fail { color:var(--accent-amber); }
      `}</style>
        </div>
    );
}
