import React, { useState, useRef } from 'react';
import useStore from '../../store/useStore';
import { explainScreenshot } from '../../services/api';

const LANGUAGES = [
    { id: 'java', label: 'Java' },
    { id: 'python', label: 'Python' },
    { id: 'javascript', label: 'JavaScript' },
    { id: 'cpp', label: 'C++' },
    { id: 'c', label: 'C' },
];

const SECTIONS = [
    { id: 'debug',        label: 'Debug',        icon: '🐛' },
    { id: 'simulate',     label: 'Simulate',     icon: '🔄' },
    { id: 'quality',      label: 'Quality',      icon: '✨' },
    { id: 'intelligence', label: 'Intelligence', icon: '🧠' },
];

const DEFAULT_SECTION_PANEL = {
    debug: 'timeline',
    simulate: 'simulation',
    quality: 'quality',
    intelligence: 'analytics',
};

function hasConfiguredKey(apiKey) {
    const value = String(apiKey || '').trim();
    return !!value && !/^your_.*key_here$/i.test(value);
}

export default function Header() {
    const { language, setLanguage, apiKey, setApiKey, activeSection, setActiveSection, setActivePanel, setCode, addMessage } = useStore();
    const [showApiInput, setShowApiInput] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef(null);

    const handleScreenshot = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const reader = new FileReader();
        reader.onload = async (ev) => {
            const base64 = ev.target.result;
            try {
                const result = await explainScreenshot({ imageBase64: base64 });
                if (result.extractedCode) {
                    setCode(result.extractedCode);
                    const issues = result.potentialIssues?.length
                        ? '\n\n**Potential issues spotted:**\n' + result.potentialIssues.map((item) => '- ' + item).join('\n')
                        : '';
                    addMessage({
                        role: 'system',
                        content: `Screenshot processed.\n\nExtracted **${(result.language || 'code').toUpperCase()}** with ${result.confidence}% confidence.\n\n${result.analysis}${issues}`
                    });
                }
            } catch (err) {
                addMessage({ role: 'system', content: 'Screenshot analysis failed: ' + err.message });
            }
            setIsUploading(false);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    return (
        <header className="header-bar glass">
            <div className="header-logo">
                <div className="logo-icon">AI</div>
                <div>
                    <div className="logo-name gradient-text">CodeMind AI</div>
                    <div className="logo-subtitle">Conversational Intelligence</div>
                </div>
            </div>

            <nav className="header-nav">
                {SECTIONS.map((section) => (
                    <button
                        key={section.id}
                        className={`nav-btn ${activeSection === section.id ? 'active' : ''}`}
                        onClick={() => {
                            setActiveSection(section.id);
                            setActivePanel(DEFAULT_SECTION_PANEL[section.id] || 'timeline');
                        }}
                    >
                        <span className="nav-icon">{section.icon}</span>
                        <span>{section.label}</span>
                    </button>
                ))}
            </nav>

            <div className="header-controls">
                <select
                    className="lang-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                >
                    {LANGUAGES.map((lang) => (
                        <option key={lang.id} value={lang.id}>{lang.label}</option>
                    ))}
                </select>

                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleScreenshot} />
                <button
                    className="btn btn-ghost btn-sm screenshot-btn"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload a screenshot or photo of code"
                    disabled={isUploading}
                >
                    {isUploading ? 'Reading...' : 'Screenshot'}
                </button>

                <button
                    className={`btn btn-ghost btn-sm ${hasConfiguredKey(apiKey) ? 'api-key-set' : ''}`}
                    onClick={() => setShowApiInput((value) => !value)}
                    title={hasConfiguredKey(apiKey) ? 'API key configured' : 'Set an AI provider API key'}
                >
                    {hasConfiguredKey(apiKey) ? 'Key Set' : 'API Key'}
                </button>

                {showApiInput && (
                    <div className="api-key-popup glass">
                        <input
                            className="input"
                            type="password"
                            placeholder="sk-... or nvapi-..."
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            autoFocus
                        />
                        <div className="api-key-hint">Used only to call your configured AI provider</div>
                    </div>
                )}
            </div>

      <style>{`
        .header-bar {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 0 18px;
          margin: 12px 12px 0;
          height: 62px;
          border: 1px solid var(--border-default);
          border-radius: 22px;
          background:
            linear-gradient(135deg, rgba(92, 225, 230, 0.15) 0%, rgba(122, 162, 255, 0.10) 42%, rgba(255, 123, 114, 0.12) 100%),
            rgba(13, 24, 43, 0.92);
          box-shadow: var(--shadow-md);
          position: relative;
          z-index: 50;
        }
        .header-logo { display: flex; align-items: center; gap: 10px; min-width: 190px; }
        .logo-icon {
          width: 38px; height: 38px;
          background: var(--grad-primary);
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; font-weight: 800;
          color: #08111f;
          box-shadow: 0 14px 28px rgba(92, 225, 230, 0.18);
        }
        .logo-name { font-size: 15px; font-weight: 800; line-height: 1; letter-spacing: 0.02em; }
        .logo-subtitle { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.12em; }
        .header-nav {
          display: flex;
          gap: 6px;
          flex: 1;
          justify-content: center;
          align-items: center;
          padding: 6px;
          border-radius: 16px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(160, 188, 255, 0.12);
        }
        .nav-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          min-height: 36px;
          padding: 8px 14px; border-radius: 12px;
          background: transparent; border: 1px solid transparent;
          color: var(--text-secondary); font-size: 13px; font-weight: 600;
          cursor: pointer; transition: all var(--trans-fast);
        }
        .nav-btn:hover {
          background: rgba(255,255,255,0.07);
          color: var(--text-primary);
          transform: translateY(-1px);
        }
        .nav-icon { font-size: 14px; line-height: 1; flex-shrink: 0; }
        .nav-btn.active {
          background: linear-gradient(135deg, rgba(92, 225, 230, 0.18) 0%, rgba(255, 123, 114, 0.10) 100%);
          color: var(--text-primary);
          border-color: rgba(92, 225, 230, 0.24);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.04), 0 0 14px rgba(92, 225, 230, 0.10);
        }
        .header-controls { display: flex; align-items: center; gap: 8px; min-width: 220px; justify-content: flex-end; position: relative; }
        .lang-select {
          min-height: 36px;
          background: rgba(255,255,255,0.05); border: 1px solid var(--border-default);
          border-radius: 12px; padding: 7px 12px;
          color: var(--text-primary); font-size: 12px; cursor: pointer; outline: none;
        }
        .lang-select option { background: var(--bg-card); }
        .api-key-set { color: var(--accent-green) !important; border-color: rgba(94,230,168,0.35) !important; }
        .screenshot-btn { color: var(--accent-amber) !important; }
        .screenshot-btn:hover { border-color: rgba(255,209,102,0.35) !important; background: rgba(255,209,102,0.10) !important; }
        .api-key-popup {
          position: absolute; top: calc(100% + 8px); right: 0;
          width: 280px; padding: 12px; border-radius: 16px;
          z-index: 200;
        }
        .api-key-hint { font-size: 11px; color: var(--text-muted); margin-top: 6px; }
        @media (max-width: 980px) {
          .header-bar { height: auto; padding: 12px; flex-wrap: wrap; }
          .header-nav { order: 3; width: 100%; justify-content: flex-start; overflow-x: auto; }
          .header-controls { margin-left: auto; }
        }
      `}</style>
        </header>
    );
}
