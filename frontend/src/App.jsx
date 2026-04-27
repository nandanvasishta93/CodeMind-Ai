import React from 'react';
import Header from './components/Layout/Header';
import CodeEditor from './components/Editor/CodeEditor';
import ChatPanel from './components/Chat/ChatPanel';
import TimelinePanel from './components/Panels/TimelinePanel';
import BugMapPanel from './components/Panels/BugMapPanel';
import SimulationPanel from './components/Panels/SimulationPanel';
import QualityPanel from './components/Panels/QualityPanel';
import SkillPanel from './components/Panels/SkillPanel';
import MirrorPanel from './components/Panels/MirrorPanel';
import TestingPanel from './components/Panels/TestingPanel';
import SkillTreePanel from './components/Panels/SkillTreePanel';
import AnalyticsPanel from './components/Panels/AnalyticsPanel';
import BattlePanel from './components/Panels/BattlePanel';
import DebatePanel from './components/Panels/DebatePanel';
import ShadowPanel from './components/Panels/ShadowPanel';
import OraclePanel from './components/Panels/OraclePanel';
import ManagerPanel from './components/Panels/ManagerPanel';
import EmotionPanel from './components/Panels/EmotionPanel';
import InterviewPanel from './components/Panels/InterviewPanel';
import AlgorithmPanel from './components/Panels/AlgorithmPanel';
import IdeaPanel from './components/Panels/IdeaPanel';
import GalaxyPanel from './components/Panels/GalaxyPanel';
import ObituaryToast from './components/UI/ObituaryToast';
import ErrorBoundary from './components/UI/ErrorBoundary';
import useStore from './store/useStore';

const PANELS = [
  { id: 'timeline', label: 'Timeline', section: 'debug', component: TimelinePanel },
  { id: 'bugmap', label: 'Bug Map', section: 'debug', component: BugMapPanel },
  { id: 'simulation', label: 'Simulation', section: 'simulate', component: SimulationPanel },
  { id: 'quality', label: 'Quality', section: 'quality', component: QualityPanel },
  { id: 'mirror', label: 'Mirror', section: 'quality', component: MirrorPanel },
  { id: 'testing', label: 'Testing', section: 'quality', component: TestingPanel },
  { id: 'intelligence', label: 'Intelligence', section: 'intelligence', component: SkillPanel },
  { id: 'skill-tree', label: 'Skill Tree', section: 'intelligence', component: SkillTreePanel },
  { id: 'analytics', label: 'Analytics', section: 'intelligence', component: AnalyticsPanel },
  { id: 'battle', label: 'Battle', section: 'quality', component: BattlePanel },
  { id: 'debate', label: 'Debate', section: 'quality', component: DebatePanel },
  { id: 'shadow', label: 'Shadow', section: 'quality', component: ShadowPanel },
  { id: 'oracle', label: 'Oracle', section: 'simulate', component: OraclePanel },
  { id: 'manager', label: 'Manager', section: 'intelligence', component: ManagerPanel },
  { id: 'emotion', label: 'Emotion', section: 'intelligence', component: EmotionPanel },
  { id: 'interview', label: 'Interview', section: 'intelligence', component: InterviewPanel },
  { id: 'algorithm', label: 'Algorithm', section: 'quality', component: AlgorithmPanel },
  { id: 'idea', label: 'Idea Optimizer', section: 'intelligence', component: IdeaPanel },
  { id: 'galaxy', label: 'Galaxy', section: 'intelligence', component: GalaxyPanel },
];

function BottomPanel() {
  const { activePanel, setActivePanel, activeSection } = useStore();
  const visiblePanels = PANELS.filter((panel) => panel.section === activeSection);
  const fallbackPanel = visiblePanels[0] || PANELS[0];
  const activeVisible = visiblePanels.find((panel) => panel.id === activePanel);
  const currentPanel = activeVisible || fallbackPanel;
  const ActiveComp = currentPanel.component;

  return (
    <div className="bottom-panel">
      <div className="bottom-tabs">
        {visiblePanels.map((panel) => (
          <button
            key={panel.id}
            className={`bottom-tab ${currentPanel.id === panel.id ? 'active' : ''}`}
            onClick={() => setActivePanel(panel.id)}
          >
            {panel.label}
          </button>
        ))}
      </div>
      <div className="bottom-content">
        <ErrorBoundary label={currentPanel.label}>
          <ActiveComp />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <div className="app-body">
        <div className="editor-column">
          <div className="editor-area">
            <ErrorBoundary label="Code Editor">
              <CodeEditor />
            </ErrorBoundary>
          </div>
          <BottomPanel />
        </div>

        <div className="chat-column">
          <ChatPanel />
        </div>
      </div>

      <ObituaryToast />

      <style>{`
        .app-shell {
          display:flex;
          flex-direction:column;
          height:100vh;
          overflow:hidden;
          background:transparent;
        }
        .app-body {
          display:flex;
          flex:1;
          overflow:hidden;
          padding:12px 12px 14px;
          gap:12px;
        }
        .editor-column { display:flex; flex-direction:column; flex:1; min-width:0; overflow:hidden; }
        .editor-area {
          flex:1;
          overflow:hidden;
          min-height:0;
          border:1px solid var(--border-default);
          border-radius:22px;
          background:
            linear-gradient(180deg, rgba(22, 38, 67, 0.82) 0%, rgba(12, 24, 43, 0.95) 100%);
          box-shadow:var(--shadow-md);
        }
        .chat-column {
          width:344px;
          flex-shrink:0;
          overflow:hidden;
          border:1px solid var(--border-default);
          border-radius:22px;
          background:
            linear-gradient(180deg, rgba(26, 45, 78, 0.84) 0%, rgba(13, 25, 46, 0.96) 100%);
          box-shadow:var(--shadow-md);
        }
        .bottom-panel {
          height:240px;
          flex-shrink:0;
          display:flex;
          flex-direction:column;
          margin-top:12px;
          border:1px solid var(--border-default);
          border-radius:22px;
          background:
            linear-gradient(180deg, rgba(24, 42, 74, 0.88) 0%, rgba(12, 24, 43, 0.97) 100%);
          box-shadow:var(--shadow-md);
          overflow:hidden;
        }
        .bottom-tabs {
          display:flex;
          gap:6px;
          padding:10px 12px 0;
          background:linear-gradient(180deg, rgba(92,225,230,0.06) 0%, rgba(255,123,114,0.03) 100%);
          flex-shrink:0;
          border-bottom:1px solid var(--border-default);
          overflow-x:auto;
          scrollbar-width:none;
        }
        .bottom-tabs::-webkit-scrollbar { display:none; }
        .bottom-tab {
          padding:8px 13px;
          background:transparent;
          border:none;
          border-radius:12px 12px 0 0;
          font-size:11.5px;
          font-weight:600;
          letter-spacing:0.02em;
          color:var(--text-muted);
          cursor:pointer;
          transition:all var(--trans-fast);
          border-bottom:2px solid transparent;
          white-space:nowrap;
          flex-shrink:0;
        }
        .bottom-tab:hover {
          color:var(--text-primary);
          background:rgba(255,255,255,0.06);
        }
        .bottom-tab.active {
          color:var(--text-primary);
          border-bottom-color:var(--accent-cyan);
          background:linear-gradient(180deg, rgba(92, 225, 230, 0.16) 0%, rgba(255, 123, 114, 0.08) 100%);
          box-shadow:inset 0 1px 0 rgba(255,255,255,0.08);
        }
        .bottom-content { flex:1; overflow:hidden; }
        @media (max-width:1100px) { .chat-column { width:304px; } }
        @media (max-width:900px) {
          .app-body { flex-direction:column; padding:10px; }
          .chat-column { width:100%; height:320px; flex-shrink:0; }
          .editor-column { flex:1; }
        }
      `}</style>
    </div>
  );
}
