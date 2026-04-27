import React, { useEffect, useState, useCallback, useRef } from 'react';
import useStore from '../../store/useStore';
import { fetchPersonas } from '../../services/api';
import { SoundEngine } from '../../services/SoundEngine';

export default function PersonaSelector() {
    const { personas, setPersonas, currentPersona, setCurrentPersona, setSocraticMode, soundEnabled, addXP } = useStore();
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const wrapperRef = useRef(null);

    // Fetch personas on first open
    useEffect(() => {
        if (personas.length === 0 && !loading) {
            setLoading(true);
            fetchPersonas()
                .then(d => setPersonas(d.personas || []))
                .catch(() => {})
                .finally(() => setLoading(false));
        }
    }, []);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handler = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    // Close on Escape
    useEffect(() => {
        if (!open) return;
        const handler = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [open]);

    const selectPersona = useCallback((persona) => {
        setCurrentPersona(persona);
        setSocraticMode(false); // persona overrides socratic mode
        setOpen(false);
        addXP(10, 'persona_change');
        if (soundEnabled) SoundEngine.playVoiceCommand();
    }, [setCurrentPersona, setSocraticMode, addXP, soundEnabled]);

    const clearPersona = useCallback(() => {
        setCurrentPersona(null);
        setOpen(false);
    }, [setCurrentPersona]);

    return (
        <div className="persona-wrapper" ref={wrapperRef}>
            <button
                id="persona-selector-btn"
                className={`btn btn-ghost btn-sm persona-btn ${currentPersona ? 'has-persona' : ''}`}
                onClick={() => setOpen(o => !o)}
                title="Choose AI Mentor Persona"
                aria-expanded={open}
                aria-haspopup="listbox"
                style={currentPersona ? { borderColor: currentPersona.color, color: currentPersona.color } : {}}
            >
                {loading
                    ? '⏳ Loading…'
                    : currentPersona
                        ? `${currentPersona.avatar} ${currentPersona.name}`
                        : '🤖 Persona'}
            </button>

            {open && (
                <div className="persona-dropdown glass" role="listbox">
                    <div className="persona-dropdown-title">Choose Your AI Mentor</div>
                    {currentPersona && (
                        <button className="persona-item persona-clear" onClick={clearPersona} role="option">
                            <span className="pa">🔄</span>
                            <div className="pi-info">
                                <div className="pi-name">Default CodeMind AI</div>
                                <div className="pi-tag">Reset to the standard assistant</div>
                            </div>
                        </button>
                    )}
                    {personas.length === 0 && !loading && (
                        <div style={{ padding: '12px', fontSize: '11.5px', color: 'var(--text-muted)', textAlign: 'center' }}>
                            Could not load personas. Is the backend running?
                        </div>
                    )}
                    {personas.map(p => (
                        <button
                            key={p.id}
                            role="option"
                            aria-selected={currentPersona?.id === p.id}
                            className={`persona-item ${currentPersona?.id === p.id ? 'selected' : ''}`}
                            onClick={() => selectPersona(p)}
                            style={currentPersona?.id === p.id ? { borderColor: p.color, background: `${p.color}14` } : {}}
                        >
                            <span className="pa">{p.avatar}</span>
                            <div className="pi-info">
                                <div className="pi-name" style={currentPersona?.id === p.id ? { color: p.color } : {}}>{p.name}</div>
                                <div className="pi-tag">{p.tagline}</div>
                            </div>
                            {currentPersona?.id === p.id && <span className="pi-check">✓</span>}
                        </button>
                    ))}
                </div>
            )}

            <style>{`
        .persona-wrapper { position: relative; }
        .persona-btn { font-size: 11px !important; padding: 3px 8px !important; white-space: nowrap; transition: all var(--trans-fast); }
        .persona-btn.has-persona { background: rgba(0,0,0,0.2) !important; border-width: 1px !important; }
        .persona-dropdown {
          position: absolute; top: calc(100% + 6px); right: 0;
          width: 270px; border-radius: var(--radius-lg); z-index: 400;
          display: flex; flex-direction: column; gap: 2px; padding: 8px;
          border: 1px solid var(--border-accent);
          animation: fadeInUp 0.15s ease both;
          max-height: 380px; overflow-y: auto;
          box-shadow: var(--shadow-lg), 0 0 0 1px rgba(255,255,255,0.03);
        }
        .persona-dropdown-title {
          font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em;
          color: var(--text-muted); font-weight: 700; padding: 4px 8px 6px;
          border-bottom: 1px solid var(--border-default); margin-bottom: 4px;
        }
        .persona-item {
          display: flex; align-items: center; gap: 10px; padding: 9px 10px;
          background: transparent; border: 1px solid transparent; border-radius: var(--radius-md);
          cursor: pointer; text-align: left; transition: all var(--trans-fast); width: 100%;
        }
        .persona-item:hover { background: rgba(255,255,255,0.05); border-color: var(--border-default); }
        .persona-clear { border-color: var(--border-default) !important; margin-bottom: 4px; }
        .pa { font-size: 20px; flex-shrink: 0; }
        .pi-info { flex: 1; min-width: 0; }
        .pi-name { font-size: 12px; font-weight: 600; color: var(--text-primary); }
        .pi-tag { font-size: 10.5px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .pi-check { color: var(--accent-green); font-weight: 700; font-size: 15px; flex-shrink: 0; }
      `}</style>
        </div>
    );
}
