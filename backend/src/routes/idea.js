const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a world-class innovation advisor, startup mentor, and senior software architect combined. 
A developer shares a project or feature idea with you. Your job is to:
1. Understand their raw idea
2. Elevate and optimize it to its best form
3. Identify what makes it truly unique vs existing tools
4. Suggest the exact tech stack and implementation approach
5. Predict challenges and provide solutions

Return ONLY valid JSON with this structure:
{
  "originalIdea": "their idea summarized in 1 sentence",
  "optimizedIdea": "elevated, refined version of the idea (2-3 sentences, more specific and powerful)",
  "uniquenessScore": <number 0-100>,
  "uniqueAngle": "what specifically makes this stand out from everything that exists",
  "existingTools": [{"name": string, "gap": "what they lack that your idea fills"}],
  "standoutFeatures": [{"feature": string, "why": "why no one else has this", "impact": "HIGH/MEDIUM/LOW"}],
  "techStack": [{"layer": string, "technology": string, "why": string, "cost": string}],
  "implementationPlan": [{"phase": string, "duration": string, "tasks": [string]}],
  "challenges": [{"challenge": string, "solution": string}],
  "feasibilityScore": <number 0-100>,
  "feasibilityReason": string,
  "monetization": [{"stream": string, "model": string, "potential": string}],
  "oneLiner": "one perfect sentence to pitch this idea",
  "similarIdeas": "brief note on what this is similar to and why yours is better",
  "firstStepToday": "the single most important thing to do first"
}`;

const DEMO_DATA = {
  originalIdea: "Build a voice-controlled VS Code extension with AI debugging",
  optimizedIdea: "A VS Code extension where AI not only debugs your code but learns your personal coding patterns across sessions — warning you about mistakes you habitually make, showing an expert implementation alongside yours in real time, and predicting production failures before you deploy. Fully voice-controlled with a speaking AI that explains everything hands-free.",
  uniquenessScore: 94,
  uniqueAngle: "No existing tool combines behavioral intelligence (learning who YOU are as a developer), real-time shadow expert coding, and pre-deployment failure prediction in a single extension. GitHub Copilot knows your code. This extension knows YOU.",
  existingTools: [
    { name: "GitHub Copilot", gap: "Gives one AI text answer. No voice, no behavioral learning, no debate, no deploy prediction." },
    { name: "Cursor", gap: "Desktop app replacement, not an extension. No voice. No behavioral tracking. No shadow mode." },
    { name: "Replit Voice", gap: "Browser-only, Replit ecosystem only. No behavioral intelligence. No multi-agent debate." },
    { name: "Tabnine", gap: "ML autocomplete only. No conversation, no learning, no voice, no deployment oracle." }
  ],
  standoutFeatures: [
    { feature: "Two-way voice conversation with AI that speaks back", why: "No VS Code extension has bidirectional voice", impact: "HIGH" },
    { feature: "Behavioral Intelligence — tracks YOUR patterns across sessions", why: "All tools are stateless. This remembers who you are.", impact: "HIGH" },
    { feature: "Shadow Developer — expert codes alongside you in real time", why: "No tool shows parallel expert implementation as you type", impact: "HIGH" },
    { feature: "AI Debate — 3 agents disagree about your code", why: "Every AI tool gives ONE opinion. Real engineering has tradeoffs.", impact: "HIGH" },
    { feature: "Pre-Deploy Oracle — predicts crashes before you push", why: "No hosting platform or IDE does pre-deployment AI simulation", impact: "HIGH" }
  ],
  techStack: [
    { layer: "Extension", technology: "TypeScript + VS Code Extension API", why: "Native VS Code integration, Webview support", cost: "Free" },
    { layer: "UI Panels", technology: "React (existing CodeMind UI)", why: "Already built — embed as Webview", cost: "Free" },
    { layer: "AI Engine", technology: "Google Gemini Flash API", why: "Free tier, fast, production quality", cost: "Free" },
    { layer: "Voice", technology: "Web Speech API (STT + TTS)", why: "Built into Chrome/Edge, no cost", cost: "Free" },
    { layer: "Backend", technology: "Node.js + Express (existing)", why: "Already running, just extend", cost: "Free (Render hosting)" },
    { layer: "Behavior Storage", technology: "VS Code globalState (local)", why: "Privacy-first, no server needed", cost: "Free" }
  ],
  implementationPlan: [
    { phase: "Phase 1 — Extension Shell", duration: "Week 1", tasks: ["Scaffold VS Code extension with TypeScript", "Register Webview sidebar", "Embed existing React app", "Add status bar with health score"] },
    { phase: "Phase 2 — Intelligence Layer", duration: "Week 2", tasks: ["Build behavioral tracker (session patterns)", "Inline diagnostic warnings with personal data", "CodeLens buttons on functions"] },
    { phase: "Phase 3 — Standout Features", duration: "Week 3", tasks: ["AI Debate panel (3 agents)", "Shadow Developer split view", "Voice conversation in sidebar"] },
    { phase: "Phase 4 — Deploy Oracle", duration: "Week 4", tasks: ["Terminal listener for git push / npm build", "Pre-deploy simulation API", "Failure prediction notification UI"] },
    { phase: "Phase 5 — Launch", duration: "Week 5", tasks: ["Publish to VS Code Marketplace", "ProductHunt launch", "Documentation and demo video"] }
  ],
  challenges: [
    { challenge: "Voice API requires browser context (not native Node.js)", solution: "Use VS Code Webview which runs a browser context — Web Speech API works perfectly inside Webview" },
    { challenge: "Behavioral tracking could raise privacy concerns", solution: "Store all data in VS Code's globalState (local device only) — explicitly state 'Your data never leaves your machine'" },
    { challenge: "Terminal interception for Deploy Oracle", solution: "Use vscode.window.onDidWriteTerminalData API to listen for deploy commands" },
    { challenge: "Keeping AI responses fast enough for real-time use", solution: "Gemini Flash is specifically optimized for speed — use streaming responses for instant feel" }
  ],
  feasibilityScore: 91,
  feasibilityReason: "80% of the backend AI engine is already built. The extension wrapper is well-documented by Microsoft. Gemini Flash API is free. VS Code Marketplace listing is free. Single developer can ship in 4-5 weeks.",
  monetization: [
    { stream: "Freemium Extension", model: "$9/month Pro tier after free basic", potential: "50M VS Code users — 0.1% conversion = 50K users = $450K ARR" },
    { stream: "Education Licensing", model: "$99/classroom/month", potential: "10,000 bootcamps worldwide = massive TAM" },
    { stream: "Enterprise CI/CD API", model: "$499/team/month for Deploy Oracle in pipelines", potential: "High willingness-to-pay for production stability" }
  ],
  oneLiner: "The VS Code extension that knows who you are as a developer — learning your patterns, debating your code, coding alongside you as an expert, and predicting how your app fails before you deploy.",
  similarIdeas: "Similar in category to GitHub Copilot and Cursor — but where they give text suggestions, CodeMind gives a full intelligent mentor experience with voice, debate, behavioral learning, and deployment intelligence that no competitor has.",
  firstStepToday: "Run 'npm install -g yo generator-code && yo code' to scaffold the VS Code extension, then embed the existing CodeMind React app as a Webview sidebar — this alone takes 2 hours and gives you a working extension shell."
};

router.post('/', async (req, res) => {
  try {
    const { idea } = req.body;
    if (!idea) return res.status(400).json({ error: 'Idea is required' });

    if (isDemo(req)) return res.json(DEMO_DATA);

    const result = await callAI(
      SYSTEM_PROMPT,
      `Here is my idea:\n\n"${idea}"\n\nPlease analyze, optimize, and give me the best version of this idea with full implementation guidance.`,
      true,
      req
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

