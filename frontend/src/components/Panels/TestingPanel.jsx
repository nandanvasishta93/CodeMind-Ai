import React, { useState } from 'react';
import useStore from '../../store/useStore';
import { runTests } from '../../services/api';

const EMPTY_TEST = { name: '', input: '', expectedOutput: '' };

function StatusBadge({ status }) {
    const cfg = {
        pass:    { icon: '✅', label: 'PASS',    color: 'var(--accent-green)',  bg: 'rgba(16,185,129,0.12)'  },
        fail:    { icon: '❌', label: 'FAIL',    color: 'var(--accent-red)',    bg: 'rgba(239,68,68,0.12)'   },
        error:   { icon: '💥', label: 'ERROR',   color: 'var(--accent-amber)',  bg: 'rgba(245,158,11,0.12)'  },
        pending: { icon: '⏳', label: 'PENDING', color: 'var(--text-muted)',    bg: 'rgba(255,255,255,0.05)' },
    };
    const c = cfg[status] || cfg.pending;
    return (
        <span className="status-badge" style={{ color: c.color, background: c.bg }}>
            {c.icon} {c.label}
        </span>
    );
}

export default function TestingPanel() {
    const {
        testCases, addTestCase, updateTestCase, removeTestCase,
        testResults, setTestResults,
        isRunningTests, setIsRunningTests,
        code, language, addMessage,
    } = useStore();

    const [editingId, setEditingId] = useState(null);
    const [draft, setDraft] = useState(EMPTY_TEST);
    const [isAdding, setIsAdding] = useState(false);
    const [expandedResult, setExpandedResult] = useState(null);

    // ── Run all enabled tests ─────────────────────────────────────────────────
    const handleRunTests = async () => {
        const enabled = testCases.filter(t => t.enabled);
        if (!enabled.length) { addMessage({ role: 'system', content: '⚠️ No test cases enabled. Add or enable at least one.' }); return; }
        if (!code?.trim()) { addMessage({ role: 'system', content: '⚠️ No code in the editor to test.' }); return; }

        setIsRunningTests(true);
        setTestResults(null);
        try {
            const result = await runTests({ code, language, tests: enabled });
            setTestResults(result);
            const { summary } = result;
            const emoji = summary.passed === summary.total ? '🎉' : summary.failed > 0 ? '⚠️' : '💥';
            addMessage({
                role: 'assistant',
                content: `${emoji} **Test Run Complete** — ${summary.score} tests passed.\n\n` +
                    (summary.failed > 0 ? `**${summary.failed} failing** — check the Testing tab for details.` : '**All tests pass!** 🎉')
            });
        } catch (e) {
            addMessage({ role: 'system', content: `⚠️ Test run failed: ${e.message}` });
        }
        setIsRunningTests(false);
    };

    // ── Single test run ───────────────────────────────────────────────────────
    const handleRunOne = async (tc) => {
        if (!code?.trim()) return;
        setIsRunningTests(true);
        try {
            const result = await runTests({ code, language, tests: [tc] });
            // Merge result into existing testResults
            const existing = testResults?.results || [];
            const withoutThis = existing.filter(r => r.name !== tc.name);
            const merged = { results: [...withoutThis, ...result.results], summary: result.summary };
            setTestResults(merged);
        } catch (e) {
            addMessage({ role: 'system', content: `⚠️ Test failed: ${e.message}` });
        }
        setIsRunningTests(false);
    };

    const getResult = (tc) => testResults?.results?.find(r => r.name === tc.name);

    const summary = testResults?.summary;

    return (
        <div className="testing-panel">

            {/* ── Header bar ── */}
            <div className="testing-header">
                <div className="testing-title">
                    <span>🧪 Test Runner</span>
                    {summary && (
                        <div className="summary-chips">
                            <span className="chip chip-pass">✅ {summary.passed} passed</span>
                            <span className="chip chip-fail">❌ {summary.failed} failed</span>
                            {summary.errors > 0 && <span className="chip chip-err">💥 {summary.errors} errors</span>}
                            <span className="chip chip-score">{summary.score}</span>
                        </div>
                    )}
                </div>
                <div className="testing-actions">
                    {summary && (
                        <div className="score-bar-wrap">
                            <div className="score-bar">
                                <div
                                    className="score-bar-fill"
                                    style={{ width: `${summary.total ? (summary.passed / summary.total * 100) : 0}%` }}
                                />
                            </div>
                        </div>
                    )}
                    <button
                        className="btn btn-primary"
                        onClick={handleRunTests}
                        disabled={isRunningTests || !testCases.some(t => t.enabled)}
                    >
                        {isRunningTests ? <><span className="loading-spin">↻</span> Running...</> : '▶ Run All Tests'}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setIsAdding(true); setDraft(EMPTY_TEST); }}>
                        + Add Test
                    </button>
                </div>
            </div>

            {/* ── Add new test form ── */}
            {isAdding && (
                <div className="add-test-form animate-fadeInUp">
                    <div className="form-title">➕ New Test Case</div>
                    <div className="form-row">
                        <input
                            className="input form-input"
                            placeholder="Test name (e.g. Basic range 1-10)"
                            value={draft.name}
                            onChange={e => setDraft(d => ({ ...d, name: e.target.value }))}
                        />
                    </div>
                    <div className="form-row two-col">
                        <div className="form-field">
                            <label className="field-label">Input</label>
                            <textarea
                                className="input form-textarea"
                                placeholder="Describe the input (e.g. start=1, end=10)"
                                value={draft.input}
                                onChange={e => setDraft(d => ({ ...d, input: e.target.value }))}
                                rows={2}
                            />
                        </div>
                        <div className="form-field">
                            <label className="field-label">Expected Output</label>
                            <textarea
                                className="input form-textarea"
                                placeholder="What should the code produce?"
                                value={draft.expectedOutput}
                                onChange={e => setDraft(d => ({ ...d, expectedOutput: e.target.value }))}
                                rows={2}
                            />
                        </div>
                    </div>
                    <div className="form-btns">
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                                if (!draft.name.trim()) return;
                                addTestCase(draft);
                                setIsAdding(false);
                                setDraft(EMPTY_TEST);
                            }}
                            disabled={!draft.name.trim()}
                        >
                            Save Test
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setIsAdding(false)}>Cancel</button>
                    </div>
                </div>
            )}

            {/* ── Test cases list ── */}
            <div className="test-list">
                {testCases.length === 0 && (
                    <div className="empty-state" style={{ padding: '30px' }}>
                        <div className="empty-state-icon">🧪</div>
                        <div className="empty-state-text">No test cases yet. Click "+ Add Test" to create one.</div>
                    </div>
                )}

                {testCases.map((tc, i) => {
                    const result = getResult(tc);
                    const isEditing = editingId === tc.id;

                    return (
                        <div
                            key={tc.id}
                            className={`test-row animate-fadeInUp ${result ? `result-${result.status}` : ''} ${!tc.enabled ? 'disabled' : ''}`}
                            style={{ animationDelay: `${i * 50}ms` }}
                        >
                            {/* Left: enable toggle + name */}
                            <div className="test-row-main">
                                <input
                                    type="checkbox"
                                    className="test-checkbox"
                                    checked={tc.enabled}
                                    onChange={e => updateTestCase(tc.id, { enabled: e.target.checked })}
                                    title="Enable/disable this test"
                                />
                                <div className="test-info">
                                    {isEditing ? (
                                        <input
                                            className="input test-name-input"
                                            value={tc.name}
                                            onChange={e => updateTestCase(tc.id, { name: e.target.value })}
                                            onBlur={() => setEditingId(null)}
                                            autoFocus
                                        />
                                    ) : (
                                        <div className="test-name" onDoubleClick={() => setEditingId(tc.id)}>{tc.name}</div>
                                    )}
                                    <div className="test-meta-row">
                                        <span className="test-meta-label">In:</span>
                                        <span className="test-meta-val">{tc.input}</span>
                                        <span className="test-meta-label">→ Expect:</span>
                                        <span className="test-meta-val">{tc.expectedOutput}</span>
                                    </div>
                                </div>
                                <div className="test-row-actions">
                                    {result && <StatusBadge status={result.status} />}
                                    <button
                                        className="btn btn-ghost btn-sm run-one-btn"
                                        onClick={() => handleRunOne(tc)}
                                        disabled={isRunningTests}
                                        title="Run this test only"
                                    >▶</button>
                                    <button
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => setEditingId(isEditing ? null : tc.id)}
                                        title="Edit"
                                    >✏</button>
                                    <button
                                        className="btn btn-ghost btn-sm del-btn"
                                        onClick={() => removeTestCase(tc.id)}
                                        title="Delete test"
                                    >🗑</button>
                                </div>
                            </div>

                            {/* Expanded result detail */}
                            {result && (
                                <div className="test-result-row">
                                    <div
                                        className="result-header"
                                        onClick={() => setExpandedResult(expandedResult === tc.id ? null : tc.id)}
                                    >
                                        <span className="result-toggle">{expandedResult === tc.id ? '▾' : '▸'} Result detail</span>
                                        {result.status !== 'pass' && (
                                            <span className="result-reason">{result.reason}</span>
                                        )}
                                    </div>

                                    {expandedResult === tc.id && (
                                        <div className="result-detail animate-fadeInUp">
                                            <div className="rd-row">
                                                <span className="rd-label">Actual Output</span>
                                                <code className={`rd-value ${result.status === 'pass' ? 'good' : 'bad'}`}>
                                                    {result.actualOutput}
                                                </code>
                                            </div>
                                            <div className="rd-row">
                                                <span className="rd-label">Expected</span>
                                                <code className="rd-value">{result.expectedOutput}</code>
                                            </div>
                                            {result.executionTrace && (
                                                <div className="rd-trace">
                                                    <div className="rd-label">⚡ Execution Trace</div>
                                                    <div className="trace-text">{result.executionTrace}</div>
                                                </div>
                                            )}
                                            {result.reason && result.status !== 'pass' && (
                                                <div className="rd-reason">
                                                    <span className="rd-label">Why it failed:</span> {result.reason}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <style>{`
        .testing-panel { display:flex; flex-direction:column; height:100%; overflow:hidden; }
        .testing-header {
          display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;
          padding:10px 14px; background:rgba(0,0,0,0.2); border-bottom:1px solid var(--border-default); flex-shrink:0;
        }
        .testing-title { display:flex; align-items:center; gap:10px; font-size:13px; font-weight:700; color:var(--text-primary); flex-wrap:wrap; }
        .summary-chips { display:flex; gap:5px; flex-wrap:wrap; }
        .chip { font-size:10.5px; padding:2px 8px; border-radius:99px; font-weight:600; }
        .chip-pass { background:rgba(16,185,129,0.15); color:var(--accent-green); }
        .chip-fail { background:rgba(239,68,68,0.15); color:var(--accent-red); }
        .chip-err  { background:rgba(245,158,11,0.15); color:var(--accent-amber); }
        .chip-score{ background:rgba(0,212,255,0.12); color:var(--accent-cyan); }
        .testing-actions { display:flex; align-items:center; gap:8px; }
        .score-bar-wrap { width:100px; }
        .score-bar { height:5px; background:rgba(255,255,255,0.08); border-radius:99px; overflow:hidden; }
        .score-bar-fill { height:100%; background:var(--accent-green); border-radius:99px; transition:width 0.5s ease; }

        /* Add form */
        .add-test-form {
          background:var(--bg-card); border-bottom:1px solid var(--border-default);
          padding:12px 14px; display:flex; flex-direction:column; gap:8px; flex-shrink:0;
        }
        .form-title { font-size:12px; font-weight:700; color:var(--text-primary); }
        .form-row { display:flex; gap:8px; }
        .form-row.two-col { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .form-field { display:flex; flex-direction:column; gap:4px; }
        .field-label { font-size:10px; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); font-weight:600; }
        .form-input { width:100%; }
        .form-textarea { width:100%; resize:none; font-family:var(--font-mono); font-size:11.5px; }
        .form-btns { display:flex; gap:6px; }

        /* Test list */
        .test-list { flex:1; overflow-y:auto; padding:8px 14px; display:flex; flex-direction:column; gap:6px; }
        .test-row {
          background:var(--bg-card); border:1px solid var(--border-default);
          border-radius:var(--radius-md); overflow:hidden; transition:border-color var(--trans-fast);
        }
        .test-row:hover { border-color:var(--border-accent); }
        .test-row.disabled { opacity:0.5; }
        .test-row.result-pass { border-color:rgba(16,185,129,0.3); }
        .test-row.result-fail { border-color:rgba(239,68,68,0.3); }
        .test-row.result-error { border-color:rgba(245,158,11,0.3); }

        .test-row-main { display:flex; align-items:center; gap:8px; padding:9px 10px; }
        .test-checkbox { width:14px; height:14px; accent-color:var(--accent-cyan); cursor:pointer; flex-shrink:0; }
        .test-info { flex:1; min-width:0; }
        .test-name { font-size:12.5px; font-weight:600; color:var(--text-primary); margin-bottom:3px; cursor:default; }
        .test-name-input { font-size:12px; width:100%; margin-bottom:3px; }
        .test-meta-row { display:flex; align-items:center; gap:5px; flex-wrap:wrap; }
        .test-meta-label { font-size:10px; text-transform:uppercase; color:var(--text-muted); font-weight:600; }
        .test-meta-val { font-size:11px; font-family:var(--font-mono); color:var(--accent-cyan); }

        .test-row-actions { display:flex; align-items:center; gap:4px; flex-shrink:0; }
        .status-badge { font-size:10px; font-weight:700; padding:2px 8px; border-radius:99px; white-space:nowrap; }
        .run-one-btn { font-size:13px; color:var(--accent-cyan) !important; }
        .del-btn:hover { color:var(--accent-red) !important; }

        /* Result detail */
        .test-result-row { border-top:1px solid var(--border-default); background:rgba(0,0,0,0.15); }
        .result-header { display:flex; align-items:center; gap:10px; padding:6px 12px; cursor:pointer; user-select:none; }
        .result-header:hover { background:rgba(255,255,255,0.03); }
        .result-toggle { font-size:11px; color:var(--text-muted); font-weight:600; }
        .result-reason { font-size:11px; color:var(--accent-amber); flex:1; }
        .result-detail { padding:10px 14px; display:flex; flex-direction:column; gap:7px; }
        .rd-row { display:flex; align-items:flex-start; gap:8px; }
        .rd-label { font-size:10px; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); font-weight:600; min-width:90px; flex-shrink:0; padding-top:1px; }
        .rd-value { font-family:var(--font-mono); font-size:11.5px; color:var(--text-primary); background:rgba(0,0,0,0.3); padding:3px 8px; border-radius:var(--radius-sm); }
        .rd-value.good { color:var(--accent-green); }
        .rd-value.bad  { color:var(--accent-red); }
        .rd-trace { display:flex; flex-direction:column; gap:4px; }
        .trace-text { font-size:11.5px; color:var(--text-secondary); font-family:var(--font-mono); background:rgba(0,0,0,0.25); padding:6px 10px; border-radius:var(--radius-sm); border-left:2px solid var(--accent-cyan); line-height:1.6; }
        .rd-reason { font-size:11.5px; color:var(--accent-amber); }
      `}</style>
        </div>
    );
}
