import { create } from 'zustand';

const DEFAULT_CODE = `// CodeMind AI - Paste your code here or type it in
// Example: Java loop with a bug

public class Main {
    public static void main(String[] args) {
        // Bug: condition i > 10 is always false when i starts at 1
        for(int i = 1; i > 10; i++) {
            System.out.println(i);
        }
    }
}`;

// Persist bug DNA across sessions
function loadPersistedDNA() {
    try {
        const saved = localStorage.getItem('codemind_bugdna');
        return saved ? JSON.parse(saved) : null;
    } catch { return null; }
}

function loadPersistedLanguageBugs() {
    try {
        const saved = localStorage.getItem('codemind_langbugs');
        return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
}

const DEFAULT_BUG_DNA = [
    { pattern: 'LOOP_CONDITION_FAILURE', probability: 35, trend: 'up', count: 0 },
    { pattern: 'OFF_BY_ONE_ERROR', probability: 22, trend: 'stable', count: 0 },
    { pattern: 'NULL_REFERENCE', probability: 18, trend: 'down', count: 0 },
];

const useStore = create((set, get) => ({
    // ─── Editor ───────────────────────────────────────────────────────────────
    code: DEFAULT_CODE,
    language: 'java',
    intent: '',
    setCode: (code) => set({ code }),
    setLanguage: (language) => set({ language }),
    setIntent: (intent) => set({ intent }),

    // ─── Active tab in bottom panel ───────────────────────────────────────────
    activePanel: 'timeline',
    setActivePanel: (activePanel) => set({ activePanel }),

    // ─── Active sidebar section ───────────────────────────────────────────────
    activeSection: 'debug',
    setActiveSection: (activeSection) => set({ activeSection }),

    // ─── Chat messages ────────────────────────────────────────────────────────
    messages: [
        {
            id: 1,
            role: 'assistant',
            content: `# 👋 Welcome to CodeMind AI!\n\nI'm your AI debugging mentor. I can help you:\n\n- 🐛 **Detect & explain bugs** in your code\n- 🔍 **Analyze intent gaps** between what you want and what the code does\n- 🔄 **Simulate execution** step-by-step\n- ✨ **Refactor & improve** code quality\n- 🎯 **Predict bugs** before they happen\n\n**To get started:**\n1. Paste your code in the editor on the left\n2. Describe your intent (what the code *should* do)\n3. Click **Analyze** or just ask me a question below!\n\n> 💡 Try the sample buggy loop already in the editor!`,
            timestamp: new Date()
        }
    ],
    addMessage: (msg) => set((s) => ({ messages: [...s.messages, { id: Date.now(), timestamp: new Date(), ...msg }] })),
    updateLastMessage: (content) => set((s) => {
        const msgs = [...s.messages];
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
        return { messages: msgs };
    }),
    clearMessages: () => set({ messages: [] }),

    // ─── Socratic Mode ────────────────────────────────────────────────────
    socraticMode: false,
    setSocraticMode: (v) => set({ socraticMode: v }),

    // ─── AI Persona (F1) ──────────────────────────────────────────────────
    currentPersona: null,      // null = default CodeMind AI
    personas: [],
    setCurrentPersona: (p) => set({ currentPersona: p }),
    setPersonas: (personas) => set({ personas }),

    // ─── Bug Obituary Toast (F2) ──────────────────────────────────────────
    obituaryToast: null,       // { obituary: string, bugType: string } | null
    setObituaryToast: (v) => set({ obituaryToast: v }),

    // ─── RPG Skill Tree / XP (F3) ──────────────────────────────────────────
    xp: 0,
    level: 1,
    badges: [],
    xpHistory: [],
    addXP: (amount, reason) => set((s) => {
        const newXP = s.xp + amount;
        const newLevel = Math.floor(1 + Math.sqrt(newXP / 100));
        const leveledUp = newLevel > s.level;
        const entry = { xp: amount, reason, timestamp: new Date() };
        // Check for new badges
        const newBadges = [...s.badges];
        const badgeChecks = [
            { id: 'first_analysis', name: 'First Blood', icon: '🩸', desc: 'Ran first analysis', condition: () => reason === 'analysis' && !s.badges.find(b => b.id === 'first_analysis') },
            { id: 'loop_slayer', name: 'Loop Slayer', icon: '⚔️', desc: 'Fixed a loop condition bug', condition: () => reason.includes('LOOP') && !s.badges.find(b => b.id === 'loop_slayer') },
            { id: 'null_terminator', name: 'Null Terminator', icon: '💀', desc: 'Fixed 3 null reference bugs', condition: () => reason.includes('NULL') && s.xpHistory.filter(h => h.reason.includes('NULL')).length >= 2 && !s.badges.find(b => b.id === 'null_terminator') },
            { id: 'level5', name: 'Code Journeyman', icon: '🗡️', desc: 'Reached Level 5', condition: () => newLevel >= 5 && !s.badges.find(b => b.id === 'level5') },
            { id: 'level10', name: 'Code Master', icon: '🏆', desc: 'Reached Level 10', condition: () => newLevel >= 10 && !s.badges.find(b => b.id === 'level10') },
            { id: 'streak3', name: 'On Fire', icon: '🔥', desc: 'Fixed bugs 3 sessions in a row', condition: () => s.xpHistory.length >= 3 && !s.badges.find(b => b.id === 'streak3') },
            { id: 'persona_user', name: 'Method Actor', icon: '🎭', desc: 'Used a custom AI persona', condition: () => reason === 'persona_change' && !s.badges.find(b => b.id === 'persona_user') },
        ];
        badgeChecks.forEach(check => {
            if (check.condition()) newBadges.push({ id: check.id, name: check.name, icon: check.icon, desc: check.desc, earnedAt: new Date() });
        });
        return { xp: newXP, level: newLevel, badges: newBadges, xpHistory: [...s.xpHistory.slice(-99), entry] };
    }),

    // ─── Code Vitals / Complexity (F4) ─────────────────────────────────────────
    codeVitals: { complexity: 0, readability: 100, health: 100, label: 'Healthy' },
    setCodeVitals: (v) => set({ codeVitals: v }),

    // ─── Bug Prediction / Betting (F8) ────────────────────────────────────────
    bugPrediction: null,       // { predictions: [], confidence: number, summary: string }
    setBugPrediction: (v) => set({ bugPrediction: v }),
    predictionAccuracy: null,  // set after real analysis to compare
    setPredictionAccuracy: (v) => set({ predictionAccuracy: v }),

    // ─── Famous Bug Comparator (F9) ──────────────────────────────────────────
    famousBugs: null,          // { matches: [] }
    setFamousBugs: (v) => set({ famousBugs: v }),

    // ─── Sound Engine (F10) ───────────────────────────────────────────────
    soundEnabled: false,
    setSoundEnabled: (v) => set({ soundEnabled: v }),

    // ─── Contradiction Detector (F6) ─────────────────────────────────────────
    contradictions: null,      // { contradictions: [] }
    isCheckingContradictions: false,
    setContradictions: (v) => set({ contradictions: v }),
    setIsCheckingContradictions: (v) => set({ isCheckingContradictions: v }),

    // ─── Analytics (F14) ─────────────────────────────────────────────────
    analyticsLog: [],          // [ { type, severity, language, timestamp } ]
    pushAnalyticsEvent: (event) => set((s) => ({
        analyticsLog: [...s.analyticsLog.slice(-499), { ...event, timestamp: new Date() }]
    })),

    // ─── API Key ──────────────────────────────────────────────────────────────
    apiKey: '',
    setApiKey: (apiKey) => set({ apiKey }),

    // ─── Analysis results ─────────────────────────────────────────────────────
    analysisResult: null,
    setAnalysisResult: (analysisResult) => set({ analysisResult }),

    // ─── Simulation results ───────────────────────────────────────────────────
    simulationResult: null,
    setSimulationResult: (simulationResult) => set({ simulationResult }),

    // ─── Refactor results ─────────────────────────────────────────────────────
    refactorResult: null,
    setRefactorResult: (refactorResult) => set({ refactorResult }),

    // ─── Mirror results ───────────────────────────────────────────────────────
    mirrorResult: null,
    setMirrorResult: (mirrorResult) => set({ mirrorResult }),

    // ─── Adversarial results ──────────────────────────────────────────────────
    adversarialResult: null,
    setAdversarialResult: (adversarialResult) => set({ adversarialResult }),

    // ─── Testing Panel ────────────────────────────────────────────────────────
    testCases: [
        { id: 1, name: 'Basic range 1-10', input: 'start=1, end=10', expectedOutput: '1 2 3 4 5 6 7 8 9 10', enabled: true },
        { id: 2, name: 'Single element', input: 'start=5, end=5', expectedOutput: '5', enabled: true },
        { id: 3, name: 'Reversed bounds', input: 'start=10, end=1', expectedOutput: '(no output)', enabled: true },
    ],
    testResults: null,
    isRunningTests: false,
    setTestCases: (testCases) => set({ testCases }),
    addTestCase: (tc) => set((s) => ({ testCases: [...s.testCases, { id: Date.now(), enabled: true, ...tc }] })),
    updateTestCase: (id, patch) => set((s) => ({ testCases: s.testCases.map(t => t.id === id ? { ...t, ...patch } : t) })),
    removeTestCase: (id) => set((s) => ({ testCases: s.testCases.filter(t => t.id !== id) })),
    setTestResults: (testResults) => set({ testResults }),
    setIsRunningTests: (v) => set({ isRunningTests: v }),

    // ─── Loading states ───────────────────────────────────────────────────────
    isAnalyzing: false, isSimulating: false, isRefactoring: false,
    isChatting: false, isMirroring: false, isAdversarial: false,
    setIsAnalyzing: (v) => set({ isAnalyzing: v }),
    setIsSimulating: (v) => set({ isSimulating: v }),
    setIsRefactoring: (v) => set({ isRefactoring: v }),
    setIsChatting: (v) => set({ isChatting: v }),
    setIsMirroring: (v) => set({ isMirroring: v }),
    setIsAdversarial: (v) => set({ isAdversarial: v }),

    // ─── Bug DNA (persistent, evolves with each analysis) ────────────────────
    developerProfile: {
        name: 'Developer',
        skillRadar: [
            { skill: 'Logic', value: 72 },
            { skill: 'Algorithms', value: 55 },
            { skill: 'Readability', value: 48 },
            { skill: 'Efficiency', value: 63 },
            { skill: 'Testing', value: 40 },
        ],
        bugDNA: loadPersistedDNA() || DEFAULT_BUG_DNA,
        debugScore: 67,
        sessionsCount: 24,
        bugsFixed: 89,
    },

    updateBugDNA: (bugs) => set((s) => {
        if (!bugs || bugs.length === 0) return {};
        const profile = { ...s.developerProfile };
        const dna = profile.bugDNA.map(d => ({ ...d }));

        // Count occurrences of each type in this analysis
        const typeCounts = {};
        bugs.forEach(b => {
            const t = b.type?.toUpperCase() || 'UNKNOWN';
            typeCounts[t] = (typeCounts[t] || 0) + 1;
        });

        // Update existing DNA with EMA (α=0.3)
        dna.forEach(d => {
            const newCount = typeCounts[d.pattern] || 0;
            const oldProb = d.probability;
            const newProb = Math.min(99, Math.round(oldProb * 0.7 + (newCount > 0 ? oldProb + 5 : oldProb - 2) * 0.3));
            d.trend = newProb > oldProb ? 'up' : newProb < oldProb ? 'down' : 'stable';
            d.probability = Math.max(1, newProb);
            d.count = (d.count || 0) + newCount;
        });

        // Add new bug types not in DNA (up to 6 total)
        Object.keys(typeCounts).forEach(t => {
            if (!dna.find(d => d.pattern === t) && dna.length < 6) {
                dna.push({ pattern: t, probability: 20, trend: 'up', count: typeCounts[t] });
            }
        });

        // Update debug score: penalize critical bugs, reward fewer total bugs
        const criticalCount = bugs.filter(b => b.severity === 'critical').length;
        const newScore = Math.max(10, Math.min(99, profile.debugScore - criticalCount * 3 + (bugs.length === 0 ? 5 : 0)));

        const updated = {
            ...profile,
            bugDNA: dna,
            debugScore: newScore,
            sessionsCount: profile.sessionsCount + 1,
            bugsFixed: profile.bugsFixed + bugs.length,
        };

        // Persist to localStorage
        try { localStorage.setItem('codemind_bugdna', JSON.stringify(dna)); } catch { }

        return { developerProfile: updated };
    }),

    // ─── Multi-Language Bug Correlation ──────────────────────────────────────
    bugsByLanguage: loadPersistedLanguageBugs(),
    updateLanguageBugs: (language, bugs) => set((s) => {
        if (!bugs || bugs.length === 0) return {};
        const updated = { ...s.bugsByLanguage };
        if (!updated[language]) updated[language] = {};
        bugs.forEach(b => {
            const t = b.type?.toUpperCase() || 'UNKNOWN';
            updated[language][t] = (updated[language][t] || 0) + 1;
        });
        try { localStorage.setItem('codemind_langbugs', JSON.stringify(updated)); } catch { }
        return { bugsByLanguage: updated };
    }),

    // ─── Temporal Code History ────────────────────────────────────────────────────
    codeHistory: [],
    historyIndex: -1,          // -1 = live
    isPlaying: false,
    liveCode: DEFAULT_CODE,    // stores the actual live code before scrubbing starts
    pushCodeSnapshot: (code) => set((s) => {
        // Only save snapshots when in live mode; don't disturb scrubbing
        if (s.historyIndex !== -1) return {};
        const last = s.codeHistory[s.codeHistory.length - 1];
        if (last && last.code === code) return {}; // no change
        const snap = { code, timestamp: new Date(), label: `Edit at ${new Date().toLocaleTimeString()}` };
        const history = [...s.codeHistory, snap].slice(-50);
        return { codeHistory: history, liveCode: code };
    }),
    scrubToIndex: (i) => {
        const { codeHistory, setCode } = get();
        if (codeHistory.length === 0) return;
        const clampedI = Math.max(0, Math.min(codeHistory.length - 1, i));
        setCode(codeHistory[clampedI].code);
        set({ historyIndex: clampedI });
    },
    goLive: () => {
        // Restore the actual live code (not just clear historyIndex)
        const { liveCode, setCode } = get();
        setCode(liveCode);
        set({ historyIndex: -1, isPlaying: false });
    },
    setIsPlaying: (v) => set({ isPlaying: v }),

    // ─── Voice Intent Watch ───────────────────────────────────────────────────
    intentWatchActive: false,
    lastVoiceTranscript: '',
    setIntentWatchActive: (v) => set({ intentWatchActive: v }),
    setLastVoiceTranscript: (t) => set({ lastVoiceTranscript: t }),

    // ─── Collab ───────────────────────────────────────────────────────────────
    roomId: null,
    participants: [],
    isCollabActive: false,
    setRoomId: (roomId) => set({ roomId }),
    setParticipants: (participants) => set({ participants }),
    setIsCollabActive: (v) => set({ isCollabActive: v }),

    // ─── History ──────────────────────────────────────────────────────────────
    debugHistory: [],   // populated when user runs real analyses
    addToHistory: (entry) => set((s) => ({
        debugHistory: [{ id: Date.now(), timestamp: new Date(), ...entry }, ...s.debugHistory.slice(0, 19)]
    })),

    // ─── Standout Features ────────────────────────────────────────────────────
    managerResult: null,
    setManagerResult: (v) => set({ managerResult: v }),

    emotionResult: null,
    setEmotionResult: (v) => set({ emotionResult: v }),

    battleResult: null,
    setBattleResult: (v) => set({ battleResult: v }),
    isBattling: false,
    setIsBattling: (v) => set({ isBattling: v }),

    debateResult: null,
    setDebateResult: (v) => set({ debateResult: v }),
    isDebating: false,
    setIsDebating: (v) => set({ isDebating: v }),

    shadowResult: null,
    setShadowResult: (v) => set({ shadowResult: v }),
    isShadowing: false,
    setIsShadowing: (v) => set({ isShadowing: v }),

    oracleResult: null,
    setOracleResult: (v) => set({ oracleResult: v }),
    isOracleRunning: false,
    setIsOracleRunning: (v) => set({ isOracleRunning: v }),

    carbonResult: null,
    setCarbonResult: (v) => set({ carbonResult: v }),

    interviewResult: null,
    interviewStage: 0,
    interviewScores: [],
    setInterviewResult: (v) => set({ interviewResult: v }),
    setInterviewStage: (v) => set({ interviewStage: v }),
    addInterviewScore: (score) => set((s) => ({ interviewScores: [...s.interviewScores, score] })),
    resetInterview: () => set({ interviewResult: null, interviewStage: 0, interviewScores: [] }),

    translateResult: null,
    setTranslateResult: (v) => set({ translateResult: v }),

    algorithmResult: null,
    setAlgorithmResult: (v) => set({ algorithmResult: v }),
}));

export default useStore;
