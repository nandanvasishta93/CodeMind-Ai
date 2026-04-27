import React, { useEffect, useRef } from 'react';
import useStore from '../../store/useStore';

function computeVitals(code) {
    if (!code || code.trim().length < 10) return { complexity: 0, readability: 100, health: 100, label: 'Healthy' };

    const lines = code.split('\n').filter(l => l.trim().length > 0);
    let score = 0;

    // Nesting depth penalty
    let maxDepth = 0, depth = 0;
    for (const line of lines) {
        depth += (line.match(/[\{(\[]/g) || []).length;
        depth -= (line.match(/[\})\]]/g) || []).length;
        maxDepth = Math.max(maxDepth, depth);
    }
    score += Math.min(40, maxDepth * 7);

    // Long function penalty
    const longFunctions = lines.filter(l => l.length > 100).length;
    score += Math.min(15, longFunctions * 3);

    // Magic numbers
    const magicNumbers = (code.match(/\b(?!0|1|2)\d+\b/g) || []).length;
    score += Math.min(15, magicNumbers * 2);

    // TODO/FIXME markers
    const todos = (code.match(/\b(TODO|FIXME|HACK|BUG)\b/gi) || []).length;
    score += Math.min(10, todos * 5);

    // Empty catch blocks
    const emptyCatch = (code.match(/catch\s*\([^)]*\)\s*\{\s*\}/g) || []).length;
    score += emptyCatch * 8;

    // Positive: short, well-named code
    const avgLineLen = lines.reduce((a, l) => a + l.length, 0) / lines.length;
    if (avgLineLen < 50) score = Math.max(0, score - 10);

    const complexity = Math.min(100, score);
    const readability = Math.max(0, 100 - Math.round(complexity * 0.7));
    const health = Math.max(0, 100 - complexity);

    let label, color;
    if (health >= 80) { label = 'Healthy'; color = 'var(--accent-green)'; }
    else if (health >= 55) { label = 'Fair'; color = 'var(--accent-amber)'; }
    else if (health >= 30) { label = 'Stressed'; color = '#f97316'; }
    else { label = 'Critical'; color = 'var(--accent-red)'; }

    return { complexity, readability, health, label, color };
}

export default function VitalsBar() {
    const { code, codeVitals, setCodeVitals } = useStore();
    const timerRef = useRef(null);

    useEffect(() => {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            setCodeVitals(computeVitals(code));
        }, 500);
        return () => clearTimeout(timerRef.current);
    }, [code]);

    const { health, readability, complexity, label, color = 'var(--accent-green)' } = codeVitals;
    const pulseSpeed = health >= 80 ? '3s' : health >= 55 ? '1.8s' : health >= 30 ? '1s' : '0.5s';

    return (
        <div className="vitals-bar">
            <div className="vitals-heartbeat" style={{ '--pulse-color': color, '--pulse-speed': pulseSpeed }}>
                <span className="vitals-heart">💓</span>
                <span className="vitals-label" style={{ color }}>{label}</span>
            </div>
            <div className="vitals-metrics">
                <div className="vital-metric">
                    <span className="vm-label">Health</span>
                    <div className="vm-bar">
                        <div className="vm-fill" style={{ width: `${health}%`, background: color, transition: 'width 0.8s ease' }} />
                    </div>
                    <span className="vm-value" style={{ color }}>{health}</span>
                </div>
                <div className="vital-metric">
                    <span className="vm-label">Readable</span>
                    <div className="vm-bar">
                        <div className="vm-fill" style={{ width: `${readability}%`, background: 'var(--accent-cyan)', transition: 'width 0.8s ease' }} />
                    </div>
                    <span className="vm-value">{readability}</span>
                </div>
                <div className="vital-metric">
                    <span className="vm-label">Complexity</span>
                    <div className="vm-bar">
                        <div className="vm-fill" style={{ width: `${complexity}%`, background: complexity > 60 ? 'var(--accent-red)' : 'var(--accent-amber)', transition: 'width 0.8s ease' }} />
                    </div>
                    <span className="vm-value">{complexity}</span>
                </div>
            </div>
            <style>{`
        .vitals-bar {
          display: flex; align-items: center; gap: 12px;
          padding: 4px 12px; background: rgba(0,0,0,0.25);
          border-top: 1px solid var(--border-default);
          flex-shrink: 0; overflow: hidden;
        }
        .vitals-heartbeat {
          display: flex; align-items: center; gap: 4px; flex-shrink: 0;
          animation: vitals-pulse var(--pulse-speed, 3s) ease-in-out infinite;
        }
        @keyframes vitals-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(0.97); }
        }
        .vitals-heart { font-size: 13px; animation: heartbeat var(--pulse-speed, 3s) ease-in-out infinite; }
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          14% { transform: scale(1.25); }
          28% { transform: scale(1); }
          42% { transform: scale(1.15); }
          70% { transform: scale(1); }
        }
        .vitals-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
        .vitals-metrics { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; }
        .vital-metric { display: flex; align-items: center; gap: 5px; }
        .vm-label { font-size: 9.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap; }
        .vm-bar { width: 60px; height: 3px; background: rgba(255,255,255,0.08); border-radius: 99px; overflow: hidden; }
        .vm-fill { height: 100%; border-radius: 99px; }
        .vm-value { font-size: 10px; font-weight: 700; color: var(--text-muted); min-width: 20px; text-align: right; font-family: var(--font-mono); }
        @media (max-width: 800px) { .vitals-metrics { display: none; } }
      `}</style>
        </div>
    );
}
