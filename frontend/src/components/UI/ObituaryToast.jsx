import React, { useEffect, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import useStore from '../../store/useStore';
import { SoundEngine } from '../../services/SoundEngine';

export default function ObituaryToast() {
    const { obituaryToast, setObituaryToast, soundEnabled } = useStore();
    const [visible, setVisible] = useState(false);
    const [expanded, setExpanded] = useState(false);
    // Use a ref so the setTimeout callback always sees the latest value
    const expandedRef = useRef(false);

    useEffect(() => {
        expandedRef.current = expanded;
    }, [expanded]);

    useEffect(() => {
        if (obituaryToast) {
            setVisible(true);
            setExpanded(false);
            expandedRef.current = false;
            if (soundEnabled) SoundEngine.playObituaryAppear();
            // Auto-dismiss after 12s unless user has expanded it
            const t = setTimeout(() => {
                if (!expandedRef.current) setVisible(false);
            }, 12000);
            return () => clearTimeout(t);
        }
    }, [obituaryToast, soundEnabled]);

    useEffect(() => {
        if (!visible) {
            // Wait for fade-out animation then clear the store
            const t = setTimeout(() => setObituaryToast(null), 400);
            return () => clearTimeout(t);
        }
    }, [visible, setObituaryToast]);

    if (!obituaryToast) return null;

    return (
        <div className={`obituary-toast glass ${visible ? 'show' : 'hide'}`}>
            <div
                className="ob-header"
                onClick={() => setExpanded(e => !e)}
                role="button"
                aria-expanded={expanded}
            >
                <div className="ob-icon">🪦</div>
                <div className="ob-title-group">
                    <div className="ob-title">Bug Obituary</div>
                    <div className="ob-subtitle">{obituaryToast.bugType?.replace(/_/g, ' ') || 'Unknown Bug'} · Fixed</div>
                </div>
                <div className="ob-controls">
                    <button
                        className="ob-expand"
                        title={expanded ? 'Collapse' : 'Read full obituary'}
                        onClick={e => { e.stopPropagation(); setExpanded(ex => !ex); }}
                    >
                        {expanded ? '▲' : '▼'}
                    </button>
                    <button
                        className="ob-close"
                        title="Dismiss"
                        onClick={(e) => { e.stopPropagation(); setVisible(false); }}
                    >
                        ×
                    </button>
                </div>
            </div>

            {expanded ? (
                <div className="ob-body">
                    <div className="md-content ob-md">
                        <ReactMarkdown>{obituaryToast.obituary}</ReactMarkdown>
                    </div>
                </div>
            ) : (
                <div className="ob-preview" onClick={() => setExpanded(true)}>
                    Click to read the full obituary…
                </div>
            )}

            <style>{`
        .obituary-toast {
          position: fixed; bottom: 24px; right: 20px; z-index: 500;
          width: 320px; border-radius: var(--radius-lg);
          border: 1px solid rgba(124,58,237,0.35);
          background: rgba(10,10,20,0.94);
          backdrop-filter: blur(20px);
          box-shadow: 0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03);
          overflow: hidden;
        }
        .obituary-toast.show { opacity:1; transform: translateY(0) scale(1); transition: all 0.35s cubic-bezier(0.34,1.56,0.64,1); }
        .obituary-toast.hide { opacity:0; transform: translateY(24px) scale(0.94); pointer-events:none; transition: all 0.3s ease; }
        .ob-header {
          display: flex; align-items: center; gap: 10px; padding: 12px 14px;
          cursor: pointer; user-select: none;
        }
        .ob-header:hover { background: rgba(255,255,255,0.03); }
        .ob-icon { font-size: 22px; flex-shrink: 0; }
        .ob-title-group { flex: 1; min-width: 0; }
        .ob-title { font-size: 12.5px; font-weight: 700; color: var(--text-primary); }
        .ob-subtitle { font-size: 10.5px; color: var(--accent-violet); }
        .ob-controls { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
        .ob-expand, .ob-close {
          background: none; border: none; color: var(--text-muted); cursor: pointer;
          font-size: 13px; padding: 3px 6px; border-radius: var(--radius-sm);
          transition: all var(--trans-fast); line-height: 1;
        }
        .ob-expand:hover { color: var(--text-primary); background: rgba(255,255,255,0.07); }
        .ob-close { font-size: 16px; }
        .ob-close:hover { color: var(--accent-red); background: rgba(239,68,68,0.12); }
        .ob-preview {
          font-size: 11px; color: var(--text-muted); padding: 0 14px 11px;
          font-style: italic; cursor: pointer; transition: color var(--trans-fast);
        }
        .ob-preview:hover { color: var(--text-secondary); }
        .ob-body { padding: 0 14px 14px; max-height: 340px; overflow-y: auto; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 10px; }
        .ob-md { font-size: 12.5px; line-height: 1.7; }
        .ob-md h2 { font-size: 13.5px; margin: 8px 0 4px; color: var(--text-primary); }
        .ob-md h3 { font-size: 12.5px; color: var(--text-secondary); }
        .ob-md p { font-size: 12.5px; margin: 4px 0; color: var(--text-secondary); }
        .ob-md blockquote { margin: 8px 0; padding: 6px 12px; background: rgba(124,58,237,0.08); border-left: 2px solid var(--accent-violet); border-radius: 0 4px 4px 0; }
        .ob-md ul { padding-left: 18px; }
        .ob-md li { color: var(--text-secondary); margin: 2px 0; }
        .ob-md strong { color: var(--text-primary); }
        .ob-md em { color: var(--accent-violet); }
      `}</style>
        </div>
    );
}
