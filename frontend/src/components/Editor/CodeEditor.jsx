import React, { useRef, useEffect, useCallback, useState } from 'react';
import Editor from '@monaco-editor/react';
import useStore from '../../store/useStore';
import { analyzeCode, simulateCode, refactorCode, mirrorCode, adversarialTest,
         predictBugs, detectContradictions, fetchFamousBugs, generateObituary,
         runDebate, runShadowDeveloper, runDeployOracle } from '../../services/api';
import { SoundEngine } from '../../services/SoundEngine';
import TimelineScrubber from './TimelineScrubber';
import VitalsBar from '../UI/VitalsBar';

const LANG_MAP = { java: 'java', python: 'python', javascript: 'javascript', cpp: 'cpp', c: 'c' };

function getHeuristicDecorations(code, monaco) {
    const decorations = [];
    const lines = code.split('\n');
    lines.forEach((line, i) => {
        const lineNum = i + 1;
        const trimmed = line.trim();
        let severity = null, reason = '';
        if (/for\s*\(.*\+\+.*\)\s*\{?/.test(trimmed) && />(?!=)\s*\d/.test(trimmed)) {
            severity = 'error'; reason = '⚠ Loop condition looks inverted (> going upward)';
        } else if ((trimmed.includes('= null') || trimmed.includes('= None')) && !trimmed.startsWith('//') && !trimmed.startsWith('#')) {
            severity = 'warning'; reason = '⚠ Null assignment — ensure null check before use';
        } else if (/if\s*\(.*[^=!<>]=[^=].*\)/.test(trimmed)) {
            severity = 'error'; reason = '⚠ Assignment inside condition? Did you mean ==?';
        } else if (/catch\s*\(/.test(trimmed) && lines[i + 1]?.trim() === '}') {
            severity = 'warning'; reason = '⚠ Empty catch block — silently swallowing exceptions';
        } else if (line.length > 120) {
            severity = 'info'; reason = 'ℹ Long line (>120 chars) — consider breaking this up';
        } else if ((line.match(/\?/g) || []).length >= 2) {
            severity = 'info'; reason = 'ℹ Nested ternary — hard to read, consider if/else';
        } else if (/\/\/\s*(TODO|FIXME|HACK|BUG)/i.test(trimmed)) {
            severity = 'info'; reason = 'ℹ Unresolved TODO/FIXME marker';
        }
        if (severity && monaco) {
            decorations.push({
                range: new monaco.Range(lineNum, 1, lineNum, line.length + 1),
                options: {
                    isWholeLine: true,
                    className: `heatmap-line-${severity}`,
                    glyphMarginClassName: `heatmap-glyph-${severity}`,
                    glyphMarginHoverMessage: { value: reason },
                    overviewRuler: { color: { error: '#ef4444', warning: '#f59e0b', info: '#00d4ff' }[severity], position: 1 },
                }
            });
        }
    });
    return decorations;
}

// Bug Betting overlay shown before analysis
function BugBettingPanel({ prediction, onConfirm, onDismiss }) {
    if (!prediction) return null;
    return (
        <div className="bug-betting-overlay animate-fadeInUp">
            <div className="bb-header">
                <span>🎯 Pre-Analysis Prediction</span>
                <span className="bb-confidence">AI Confidence: {prediction.confidence}%</span>
            </div>
            {prediction.summary && <div className="bb-summary">{prediction.summary}</div>}
            <div className="bb-predictions">
                {prediction.predictions?.slice(0, 4).map((p, i) => (
                    <div key={i} className={`bb-pred ${p.probability >= 70 ? 'high' : p.probability >= 40 ? 'med' : 'low'}`}>
                        <span className="bb-line">L{p.lineNum}</span>
                        <span className="bb-prob">{p.probability}%</span>
                        <span className="bb-type">{p.type?.replace(/_/g, ' ')}</span>
                    </div>
                ))}
            </div>
            <div className="bb-actions">
                <button className="btn btn-primary btn-sm" onClick={onConfirm}>🔍 Run Analysis</button>
                <button className="btn btn-ghost btn-sm" onClick={onDismiss}>Skip prediction</button>
            </div>
        </div>
    );
}

export default function CodeEditor() {
    const {
        code, language, intent, setCode, setIntent,
        isAnalyzing, isSimulating, isRefactoring, isMirroring, isAdversarial,
        setIsAnalyzing, setIsSimulating, setIsRefactoring, setIsMirroring, setIsAdversarial,
        setAnalysisResult, setSimulationResult, setRefactorResult, setMirrorResult, setAdversarialResult,
        setActivePanel, addToHistory, addMessage,
        updateBugDNA, updateLanguageBugs,
        historyIndex, pushCodeSnapshot,
        currentPersona, socraticMode,
        soundEnabled, addXP,
        setObituaryToast, setFamousBugs, setContradictions, setBugPrediction,
        bugPrediction, setPredictionAccuracy,
        pushAnalyticsEvent,
        setDebateResult, setShadowResult, setOracleResult,
        isDebating, setIsDebating, isShadowing, setIsShadowing, isOracleRunning, setIsOracleRunning,
    } = useStore();

    const editorRef = useRef(null);
    const monacoRef = useRef(null);
    const decorationsRef = useRef([]);
    const heatmapTimerRef = useRef(null);
    const [showBetting, setShowBetting] = useState(false);
    const [pendingAnalyze, setPendingAnalyze] = useState(false);
    const [isContradicting, setIsContradicting] = useState(false);

    const applyHeatmap = useCallback((currentCode) => {
        const editor = editorRef.current, monaco = monacoRef.current;
        if (!editor || !monaco) return;
        decorationsRef.current = editor.deltaDecorations(decorationsRef.current, getHeuristicDecorations(currentCode, monaco));
    }, []);

    const onCodeChange = useCallback((value) => {
        const newCode = value || '';
        setCode(newCode);
        clearTimeout(heatmapTimerRef.current);
        heatmapTimerRef.current = setTimeout(() => {
            applyHeatmap(newCode);
            pushCodeSnapshot(newCode);
        }, 300);
    }, [setCode, applyHeatmap, pushCodeSnapshot]);

    useEffect(() => () => clearTimeout(heatmapTimerRef.current), []);

    // ── Run full analysis ──────────────────────────────────────────────────
    const runAnalysis = async () => {
        if (!code.trim()) return;
        setIsAnalyzing(true);
        setActivePanel('timeline');
        try {
            const result = await analyzeCode({ code, language, intent });
            setAnalysisResult(result);
            updateBugDNA(result.bugs);
            updateLanguageBugs(language, result.bugs);
            addToHistory({ code: code.slice(0, 80), language, bugs: result.bugs?.length || 0 });
            addMessage({ role: 'assistant', content: result.explanation || '**Analysis complete.** Check the Timeline and Bug panels below.' });

            // XP for analysis
            addXP(20 + (result.bugs?.length || 0) * 5, 'analysis');
            pushAnalyticsEvent({ type: result.bugs?.[0]?.type, severity: result.bugs?.[0]?.severity, language });
            result.bugs?.forEach(b => pushAnalyticsEvent({ type: b.type, severity: b.severity, language }));

            // Sound
            if (soundEnabled) {
                if (result.bugs?.length === 0) SoundEngine.playAnalysisComplete();
                else result.bugs.forEach((b, i) => setTimeout(() => SoundEngine.playBugDetected(b.type), i * 200));
            }

            // Compare prediction accuracy
            if (bugPrediction?.predictions?.length > 0) {
                const actualLines = new Set(result.bugs?.map(b => b.line) || []);
                const predicted = bugPrediction.predictions;
                const hits = predicted.filter(p => actualLines.has(p.lineNum)).length;
                const accuracy = Math.round((hits / predicted.length) * 100);
                setPredictionAccuracy(accuracy);
                addMessage({ role: 'system', content: `🎯 Prediction accuracy: **${accuracy}%** — AI predicted ${hits}/${predicted.length} bug locations correctly.` });
            }

            // Famous bug comparator (async, non-blocking)
            if (result.bugs?.length > 0) {
                fetchFamousBugs({ bugs: result.bugs, language })
                    .then(d => {
                        setFamousBugs(d);
                        if (d.matches?.length > 0) {
                            const m = d.matches[0];
                            addMessage({ role: 'system', content: `🧬 **Famous Bug Match:** Your *${m.bugType}* bug resembles **${m.famousBug}**.\n\n> ${m.description}\n\n💡 ${m.lesson}` });
                        }
                    }).catch(() => {});
            }

            // Obituary for top bug (async, non-blocking)
            if (result.bugs?.length > 0) {
                const topBug = result.bugs[0];
                generateObituary({ bugType: topBug.type, bugMessage: topBug.message, language })
                    .then(d => {
                        if (d.obituary) setObituaryToast({ obituary: d.obituary, bugType: topBug.type });
                    }).catch(() => {});
                addXP(result.bugs.map(b => b.severity === 'critical' ? 15 : b.severity === 'error' ? 10 : 5).reduce((a, b) => a + b, 0), `bugs:${result.bugs.map(b => b.type).join(',')}`);
            }

        } catch (e) {
            addMessage({ role: 'system', content: `⚠️ Analysis failed: ${e.message}. Make sure the backend is running on port 3001.` });
        }
        setIsAnalyzing(false);
        setPendingAnalyze(false);
    };

    const handleAnalyze = async () => {
        if (!code.trim()) return;
        // Load prediction first — show betting panel
        try {
            const pred = await predictBugs({ code, language });
            setBugPrediction(pred);
            setShowBetting(true);
            setPendingAnalyze(true);
        } catch {
            runAnalysis();
        }
    };

    const handleSimulate = async () => {
        if (!code.trim()) return;
        setIsSimulating(true); setActivePanel('simulation');
        try {
            const result = await simulateCode({ code, language });
            setSimulationResult(result);
            addMessage({ role: 'assistant', content: `**Simulation complete!** ${result.summary}` });
            addXP(10, 'simulation');
        } catch (e) { addMessage({ role: 'system', content: `⚠️ Simulation failed: ${e.message}` }); }
        setIsSimulating(false);
    };

    const handleRefactor = async () => {
        if (!code.trim()) return;
        setIsRefactoring(true); setActivePanel('quality');
        try {
            const result = await refactorCode({ code, language });
            setRefactorResult(result);
            addMessage({ role: 'assistant', content: `**Refactoring complete!** Found ${result.suggestions?.length || 0} improvement suggestions.` });
            addXP(15, 'refactor');
        } catch (e) { addMessage({ role: 'system', content: `⚠️ Refactor failed: ${e.message}` }); }
        setIsRefactoring(false);
    };

    const handleMirror = async () => {
        if (!code.trim()) return;
        setIsMirroring(true); setActivePanel('mirror');
        try {
            const result = await mirrorCode({ code, language });
            setMirrorResult(result);
            addMessage({ role: 'assistant', content: `**Code Mirror complete!** See Beginner / Intermediate / Expert versions in the Mirror tab.` });
            addXP(15, 'mirror');
        } catch (e) { addMessage({ role: 'system', content: `⚠️ Mirror failed: ${e.message}` }); }
        setIsMirroring(false);
    };

    const handleAdversarial = async () => {
        if (!code.trim()) return;
        setIsAdversarial(true); setActivePanel('quality');
        try {
            const result = await adversarialTest({ code, language });
            setAdversarialResult(result);
            addMessage({ role: 'assistant', content: `**Adversarial tests generated!** Found ${result.tests?.length || 0} attack vectors. Check the Quality tab.` });
            addXP(15, 'adversarial');
        } catch (e) { addMessage({ role: 'system', content: `⚠️ Adversarial test failed: ${e.message}` }); }
        setIsAdversarial(false);
    };

    const handleContradict = async () => {
        if (!code.trim() || isContradicting) return;
        setIsContradicting(true);
        setActivePanel('quality');
        try {
            const result = await detectContradictions({ code, language });
            setContradictions(result);
            const count = result.contradictions?.length || 0;
            addMessage({ role: 'assistant', content: count > 0
                ? `📖 **${count} comment contradiction${count > 1 ? 's' : ''} found!** Your comments and code disagree in ${count} place${count > 1 ? 's' : ''}. Check the Quality tab.`
                : '📖 **No contradictions found!** Your comments and code are in agreement. ✅'
            });
            if (count > 0) addXP(10, 'contradiction_found');
        } catch (e) { addMessage({ role: 'system', content: `⚠️ Contradiction check failed: ${e.message}` }); }
        setIsContradicting(false);
    };
    const handleDebate = async () => {
        if (!code.trim()) return;
        setIsDebating(true);
        setActivePanel('debate');
        try {
            const result = await runDebate({ code, language });
            setDebateResult(result);
            addMessage({ role: 'assistant', content: '**Debate complete.** Open the Debate tab to compare security, performance, and clean-code tradeoffs.' });
            addXP(15, 'debate');
        } catch (e) {
            addMessage({ role: 'system', content: `Debate failed: ${e.message}` });
        }
        setIsDebating(false);
    };

    const handleShadow = async () => {
        if (!code.trim()) return;
        setIsShadowing(true);
        setActivePanel('shadow');
        try {
            const result = await runShadowDeveloper({ code, language });
            setShadowResult(result);
            addMessage({ role: 'assistant', content: '**Shadow developer ready.** Open the Shadow tab to compare your implementation with the expert version.' });
            addXP(15, 'shadow');
        } catch (e) {
            addMessage({ role: 'system', content: `Shadow developer failed: ${e.message}` });
        }
        setIsShadowing(false);
    };

    const handleOracle = async () => {
        if (!code.trim()) return;
        setIsOracleRunning(true);
        setActivePanel('oracle');
        try {
            const result = await runDeployOracle({ code, language, command: 'npm run build' });
            setOracleResult(result);
            addMessage({ role: 'assistant', content: `**Deploy Oracle complete.** Verdict: **${result.verdict}**. Open the Oracle tab for the full pre-deploy report.` });
            addXP(20, 'oracle');
        } catch (e) {
            addMessage({ role: 'system', content: `Deploy oracle failed: ${e.message}` });
        }
        setIsOracleRunning(false);
    };

    const isReadOnly = historyIndex !== -1;

    return (
        <div className="editor-container">
            {/* Intent bar */}
            <div className="intent-bar">
                <span className="intent-label">Intent:</span>
                <input
                    className="input intent-input"
                    placeholder="Describe what your code should do... e.g. 'Print numbers 1 to 10'"
                    value={intent}
                    onChange={e => setIntent(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
                />
                {isReadOnly && <span className="readonly-badge">⏮ History Mode</span>}
                {currentPersona && (
                    <span className="persona-active-badge" style={{ borderColor: currentPersona.color, color: currentPersona.color }}>
                        {currentPersona.avatar} {currentPersona.name}
                    </span>
                )}
            </div>

            {/* Bug Betting overlay */}
            {showBetting && bugPrediction && (
                <BugBettingPanel
                    prediction={bugPrediction}
                    onConfirm={() => { setShowBetting(false); runAnalysis(); }}
                    onDismiss={() => { setShowBetting(false); setPendingAnalyze(false); runAnalysis(); }}
                />
            )}

            {/* Monaco Editor */}
            <div className="monaco-wrapper">
                <Editor
                    height="100%"
                    language={LANG_MAP[language] || 'javascript'}
                    value={code}
                    onChange={onCodeChange}
                    theme="vs-dark"
                    onMount={(editor, monaco) => {
                        editorRef.current = editor;
                        monacoRef.current = monaco;
                        const style = document.createElement('style');
                        style.textContent = `
                            .heatmap-line-error { background: #ef444418 !important; }
                            .heatmap-line-warning { background: #f59e0b14 !important; }
                            .heatmap-line-info { background: #00d4ff0a !important; }
                            .heatmap-glyph-error::before { content: '🔴'; font-size: 9px; }
                            .heatmap-glyph-warning::before { content: '🟡'; font-size: 9px; }
                            .heatmap-glyph-info::before { content: '🔵'; font-size: 9px; }
                        `;
                        document.head.appendChild(style);
                        applyHeatmap(code);
                    }}
                    options={{
                        fontSize: 13.5,
                        fontFamily: 'JetBrains Mono, Cascadia Code, monospace',
                        fontLigatures: true,
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        smoothScrolling: true,
                        cursorBlinking: 'phase',
                        lineNumbers: 'on',
                        glyphMargin: true,
                        folding: true,
                        wordWrap: 'on',
                        padding: { top: 12, bottom: 12 },
                        renderLineHighlight: 'gutter',
                        readOnly: isReadOnly,
                    }}
                />
            </div>

            <TimelineScrubber />

            {/* Vitals bar */}
            <VitalsBar />

            {/* Toolbar */}
            <div className="editor-toolbar">
                <div className="toolbar-left">
                    <span className="file-badge">
                        <span className="file-dot"></span>
                        {language.toUpperCase()} · {code.split('\n').length} lines
                    </span>
                    <span className="live-heatmap-badge">⚡ Live Analysis</span>
                </div>
                <div className="toolbar-right">
                    <button className="btn btn-ghost btn-sm" onClick={() => setCode('')}>🗑 Clear</button>
                    <button className="btn btn-ghost btn-sm" onClick={handleContradict} disabled={isContradicting}>
                        {isContradicting ? <span className="loading-spin">↻</span> : '📖'} Contradict
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleSimulate} disabled={isSimulating}>
                        {isSimulating ? <span className="loading-spin">↻</span> : '🔄'} Simulate
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleRefactor} disabled={isRefactoring}>
                        {isRefactoring ? <span className="loading-spin">↻</span> : '✨'} Refactor
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleMirror} disabled={isMirroring}>
                        {isMirroring ? <span className="loading-spin">↻</span> : '🪞'} Mirror
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleDebate} disabled={isDebating}>
                        {isDebating ? <span className="loading-spin">↻</span> : 'Debate'} Debate
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleShadow} disabled={isShadowing}>
                        {isShadowing ? <span className="loading-spin">↻</span> : 'Shadow'} Shadow
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleOracle} disabled={isOracleRunning}>
                        {isOracleRunning ? <span className="loading-spin">↻</span> : 'Oracle'} Oracle
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={handleAdversarial} disabled={isAdversarial}>
                        {isAdversarial ? <span className="loading-spin">↻</span> : '💣'} Attack
                    </button>
                    <button className="btn btn-primary" onClick={handleAnalyze} disabled={isAnalyzing}>
                        {isAnalyzing ? <><span className="loading-spin">↻</span> Analyzing...</> : '🔍 Analyze'}
                    </button>
                </div>
            </div>

            <style>{`
        .editor-container { height:100%; display:flex; flex-direction:column; overflow:hidden; }
        .intent-bar { display:flex; align-items:center; gap:8px; padding:8px 12px; background:rgba(0,0,0,0.2); border-bottom:1px solid var(--border-default); flex-shrink:0; }
        .intent-label { font-size:11px; font-weight:600; color:var(--accent-cyan); white-space:nowrap; text-transform:uppercase; letter-spacing:0.06em; }
        .intent-input { font-size:12.5px; }
        .readonly-badge { font-size:10px; color:var(--accent-amber); border:1px solid rgba(245,158,11,0.3); border-radius:99px; padding:2px 8px; white-space:nowrap; flex-shrink:0; }
        .persona-active-badge { font-size:10px; border:1px solid; border-radius:99px; padding:2px 8px; white-space:nowrap; flex-shrink:0; }
        .monaco-wrapper { flex:1; overflow:hidden; background:#1e1e1e; min-height:0; position:relative; }
        .editor-toolbar { display:flex; align-items:center; justify-content:space-between; padding:7px 12px; background:rgba(0,0,0,0.3); border-top:1px solid var(--border-default); flex-shrink:0; }
        .toolbar-left { display:flex; align-items:center; gap:8px; }
        .toolbar-right { display:flex; align-items:center; gap:5px; flex-wrap:wrap; }
        .file-badge { display:flex; align-items:center; gap:5px; font-size:11px; color:var(--text-muted); font-family:var(--font-mono); }
        .file-dot { width:6px; height:6px; border-radius:50%; background:var(--accent-cyan); box-shadow:0 0 6px var(--accent-cyan); }
        .live-heatmap-badge { font-size:10px; color:var(--accent-green); border:1px solid rgba(16,185,129,0.3); border-radius:99px; padding:2px 7px; }

        /* Bug Betting overlay */
        .bug-betting-overlay {
          position:absolute; top:12px; right:12px; z-index:100;
          width:280px; background:rgba(10,10,22,0.96); border:1px solid rgba(124,58,237,0.4);
          border-radius:var(--radius-lg); padding:14px; backdrop-filter:blur(16px);
          box-shadow:0 8px 32px rgba(0,0,0,0.5);
        }
        .bb-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:12px; font-weight:700; color:var(--text-primary); }
        .bb-confidence { font-size:10px; color:var(--accent-violet); font-weight:600; }
        .bb-summary { font-size:11px; color:var(--text-secondary); margin-bottom:8px; font-style:italic; }
        .bb-predictions { display:flex; flex-direction:column; gap:5px; margin-bottom:10px; }
        .bb-pred { display:flex; align-items:center; gap:7px; padding:5px 8px; border-radius:var(--radius-sm); border:1px solid var(--border-default); }
        .bb-pred.high { background:rgba(239,68,68,0.08); border-color:rgba(239,68,68,0.25); }
        .bb-pred.med { background:rgba(245,158,11,0.08); border-color:rgba(245,158,11,0.25); }
        .bb-pred.low { background:rgba(0,212,255,0.05); border-color:rgba(0,212,255,0.15); }
        .bb-line { font-size:10px; font-family:var(--font-mono); color:var(--text-muted); min-width:24px; }
        .bb-prob { font-size:11px; font-weight:700; color:var(--text-primary); min-width:32px; }
        .bb-type { font-size:10px; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .bb-actions { display:flex; gap:6px; }
      `}</style>
        </div>
    );
}


