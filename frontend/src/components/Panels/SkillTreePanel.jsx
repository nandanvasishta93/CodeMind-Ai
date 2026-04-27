import React, { useState } from 'react';
import useStore from '../../store/useStore';

const XP_PER_LEVEL = 100;

const LEVEL_TITLES = [
    '', 'Rookie', 'Apprentice', 'Junior Dev', 'Developer', // 1-4
    'Code Journeyman', 'Senior Dev', 'Code Architect', 'Tech Lead', 'Principal', // 5-9
    'Code Master', 'Code Legend', 'Debugging God', // 10-12
];

const SKILL_TREE = [
    {
        id: 'debugger',
        name: '🐛 Debugger',
        skills: [
            { id: 'loop_master', name: 'Loop Master', desc: 'Detect loop condition bugs', icon: '🔄', xpRequired: 0 },
            { id: 'null_hunter', name: 'Null Hunter', desc: 'Find null reference issues', icon: '💀', xpRequired: 50 },
            { id: 'off_by_one', name: 'Off-By-One Slayer', desc: 'Eliminate boundary errors', icon: '🎯', xpRequired: 150 },
            { id: 'pattern_reader', name: 'Pattern Reader', desc: 'Spot anti-patterns instantly', icon: '🧠', xpRequired: 300 },
        ]
    },
    {
        id: 'architect',
        name: '🏗 Architect',
        skills: [
            { id: 'refactor_pro', name: 'Refactor Pro', desc: 'Write clean, maintainable code', icon: '✨', xpRequired: 100 },
            { id: 'mirror_mind', name: 'Mirror Mind', desc: 'See code at all skill levels', icon: '🪞', xpRequired: 200 },
            { id: 'test_crafter', name: 'Test Crafter', desc: 'Design comprehensive test suites', icon: '🧪', xpRequired: 350 },
            { id: 'complexity_tamer', name: 'Complexity Tamer', desc: 'Keep O(n) complexity under control', icon: '⚡', xpRequired: 500 },
        ]
    },
    {
        id: 'guardian',
        name: '🛡 Guardian',
        skills: [
            { id: 'comment_auditor', name: 'Comment Auditor', desc: 'Find comment vs code contradictions', icon: '📖', xpRequired: 75 },
            { id: 'adversarial_thinker', name: 'Adversarial Thinker', desc: 'Think like an attacker', icon: '💣', xpRequired: 180 },
            { id: 'security_eye', name: 'Security Eye', desc: 'Spot injection & auth bugs', icon: '🔐', xpRequired: 400 },
            { id: 'resilience', name: 'Resilient Coder', desc: 'Write code that handles all edges', icon: '🧱', xpRequired: 600 },
        ]
    },
];

export default function SkillTreePanel() {
    const { xp, level, badges, xpHistory } = useStore();
    const [activeTree, setActiveTree] = useState('debugger');

    const xpInLevel = xp - (Math.pow(level - 1, 2) * XP_PER_LEVEL);
    const xpForNext = (2 * level - 1) * XP_PER_LEVEL;
    const levelProgress = Math.min(100, Math.round((xpInLevel / xpForNext) * 100));
    const title = LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length - 1)] || 'Legend';

    const currentTree = SKILL_TREE.find(t => t.id === activeTree);

    return (
        <div className="skill-tree-panel">
            {/* Level Header */}
            <div className="stp-header">
                <div className="level-badge">
                    <div className="level-num">Lv.{level}</div>
                    <div className="level-title">{title}</div>
                </div>
                <div className="xp-section">
                    <div className="xp-label">XP: {xp} · Next level at {xp + (xpForNext - xpInLevel)} XP</div>
                    <div className="xp-bar-outer">
                        <div className="xp-bar-fill" style={{ width: `${levelProgress}%` }} />
                        <div className="xp-bar-glow" style={{ width: `${levelProgress}%` }} />
                    </div>
                </div>
                <div className="badge-count">
                    <span>🏅</span>
                    <span>{badges.length} badges</span>
                </div>
            </div>

            <div className="stp-body">
                {/* Tree Selector */}
                <div className="tree-tabs">
                    {SKILL_TREE.map(tree => (
                        <button
                            key={tree.id}
                            className={`tree-tab ${activeTree === tree.id ? 'active' : ''}`}
                            onClick={() => setActiveTree(tree.id)}
                        >
                            {tree.name}
                        </button>
                    ))}
                </div>

                {/* Skill Nodes */}
                <div className="skill-nodes">
                    {currentTree?.skills.map((skill, i) => {
                        const unlocked = xp >= skill.xpRequired;
                        const isNext = !unlocked && (i === 0 || xp >= currentTree.skills[i - 1]?.xpRequired);
                        return (
                            <div key={skill.id} className={`skill-node animate-fadeInUp ${unlocked ? 'unlocked' : isNext ? 'next' : 'locked'}`}
                                style={{ animationDelay: `${i * 80}ms` }}>
                                {i > 0 && <div className={`node-connector ${unlocked ? 'unlocked' : ''}`} />}
                                <div className="node-icon">{skill.icon}</div>
                                <div className="node-info">
                                    <div className="node-name">{skill.name}</div>
                                    <div className="node-desc">{skill.desc}</div>
                                    {!unlocked && (
                                        <div className="node-xp-needed">🔒 {skill.xpRequired} XP required</div>
                                    )}
                                </div>
                                {unlocked && <div className="node-check">✓</div>}
                            </div>
                        );
                    })}
                </div>

                {/* Badges */}
                <div className="badges-section">
                    <div className="badges-title">🏅 Earned Badges</div>
                    <div className="badges-grid">
                        {badges.length === 0 ? (
                            <div className="no-badges">Analyze code to earn your first badge!</div>
                        ) : badges.map(b => (
                            <div key={b.id} className="badge-card animate-fadeInUp" title={b.desc}>
                                <div className="badge-icon">{b.icon}</div>
                                <div className="badge-name">{b.name}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recent XP */}
                {xpHistory.length > 0 && (
                    <div className="xp-log">
                        <div className="xp-log-title">Recent XP Earned</div>
                        {xpHistory.slice(-5).reverse().map((h, i) => (
                            <div key={i} className="xp-entry">
                                <span className="xp-amount">+{h.xp} XP</span>
                                <span className="xp-reason">{h.reason}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <style>{`
        .skill-tree-panel { display:flex; flex-direction:column; height:100%; overflow:hidden; }
        .stp-header {
          display:flex; align-items:center; gap:14px; padding:10px 16px;
          background:rgba(0,0,0,0.25); border-bottom:1px solid var(--border-default); flex-shrink:0;
        }
        .level-badge { background:var(--grad-primary); border-radius:var(--radius-md); padding:6px 12px; text-align:center; flex-shrink:0; }
        .level-num { font-size:18px; font-weight:800; color:#fff; line-height:1; }
        .level-title { font-size:9px; color:rgba(255,255,255,0.7); text-transform:uppercase; letter-spacing:0.08em; }
        .xp-section { flex:1; min-width:0; }
        .xp-label { font-size:10.5px; color:var(--text-muted); margin-bottom:4px; }
        .xp-bar-outer { height:6px; background:rgba(255,255,255,0.08); border-radius:99px; overflow:hidden; position:relative; }
        .xp-bar-fill { height:100%; background:var(--grad-primary); border-radius:99px; transition:width 1s ease; }
        .xp-bar-glow { position:absolute; top:0; left:0; height:100%; background:rgba(0,212,255,0.5); border-radius:99px; filter:blur(3px); transition:width 1s ease; pointer-events:none; }
        .badge-count { display:flex; align-items:center; gap:5px; font-size:11px; color:var(--accent-amber); flex-shrink:0; font-weight:600; }
        .stp-body { flex:1; overflow-y:auto; padding:12px 16px; display:flex; flex-direction:column; gap:14px; }
        .tree-tabs { display:flex; gap:4px; }
        .tree-tab { padding:5px 12px; border:1px solid var(--border-default); border-radius:var(--radius-md); background:transparent; color:var(--text-muted); font-size:11.5px; cursor:pointer; transition:all var(--trans-fast); }
        .tree-tab.active { background:rgba(0,212,255,0.08); border-color:var(--border-accent); color:var(--accent-cyan); }
        .tree-tab:hover:not(.active) { background:rgba(255,255,255,0.04); color:var(--text-primary); }
        .skill-nodes { display:flex; flex-direction:column; gap:0; }
        .skill-node { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:var(--radius-md); border:1px solid transparent; position:relative; }
        .skill-node.unlocked { background:rgba(0,212,255,0.06); border-color:rgba(0,212,255,0.2); }
        .skill-node.next { background:rgba(124,58,237,0.06); border-color:rgba(124,58,237,0.2); border-style:dashed; }
        .skill-node.locked { opacity:0.4; }
        .node-connector { width:2px; height:16px; background:var(--border-default); position:absolute; top:-16px; left:30px; }
        .node-connector.unlocked { background:var(--accent-cyan); }
        .node-icon { font-size:22px; flex-shrink:0; width:36px; text-align:center; }
        .node-info { flex:1; min-width:0; }
        .node-name { font-size:12.5px; font-weight:600; color:var(--text-primary); }
        .node-desc { font-size:11px; color:var(--text-secondary); }
        .node-xp-needed { font-size:10px; color:var(--accent-violet); margin-top:2px; }
        .node-check { color:var(--accent-green); font-weight:800; font-size:16px; }
        .badges-section { }
        .badges-title { font-size:11px; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); font-weight:700; margin-bottom:8px; }
        .badges-grid { display:flex; flex-wrap:wrap; gap:8px; }
        .badge-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-md); padding:8px 12px; display:flex; align-items:center; gap:6px; cursor:default; transition:all var(--trans-fast); }
        .badge-card:hover { border-color:var(--accent-amber); background:rgba(245,158,11,0.06); }
        .badge-icon { font-size:18px; }
        .badge-name { font-size:11px; font-weight:600; color:var(--text-primary); }
        .no-badges { font-size:12px; color:var(--text-muted); font-style:italic; }
        .xp-log { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-md); padding:10px 12px; }
        .xp-log-title { font-size:10px; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); font-weight:700; margin-bottom:6px; }
        .xp-entry { display:flex; gap:10px; align-items:center; padding:3px 0; }
        .xp-amount { font-size:11px; font-weight:700; color:var(--accent-cyan); min-width:45px; }
        .xp-reason { font-size:11px; color:var(--text-secondary); }
      `}</style>
        </div>
    );
}
