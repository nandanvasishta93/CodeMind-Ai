const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a business communication specialist. Translate technical code bugs into plain business English for non-technical managers.
Return JSON with:
- managerSummary: string (2-3 sentences, zero jargon, business focused)
- businessImpact: string (what users/business experience because of this)
- riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
- riskColor: "green" | "yellow" | "orange" | "red"
- recommendation: string (what to do, in business terms)
- estimatedFixTime: string (e.g., "< 5 minutes", "1-2 hours")
- analogy: string (a real-world non-technical analogy for the bug)`;

const DEMO_DATA = {
    managerSummary: "The code contains a logic error that prevents the core feature from executing entirely. When users run this program, they receive no output — as if the feature doesn't exist. This is caused by an incorrect condition in a loop that causes it to skip all processing.",
    businessImpact: "Users see blank or missing output where results should appear. The feature appears completely broken from the user's perspective, which could lead to user frustration and loss of trust in the product.",
    riskLevel: "HIGH",
    riskColor: "red",
    recommendation: "Prioritize an immediate fix — this is a single-line code change that will restore full functionality. Recommend deploying a hotfix within the current sprint. No redesign needed.",
    estimatedFixTime: "< 5 minutes",
    analogy: "It's like setting up a coffee machine but accidentally writing 'brew coffee only if the tank has more than 100 litres' — the tank is never that full, so coffee is never brewed, even though the machine is perfectly fine."
};

router.post('/', async (req, res) => {
    try {
        const { code, language, bugs } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) return res.json(DEMO_DATA);

        const bugSummary = bugs?.map(b => `${b.severity}: ${b.type} — ${b.message}`).join('\n') || 'No specific bugs identified';
        const result = await callAI(
            SYSTEM_PROMPT,
            `Language: ${language}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`\n\nKnown bugs:\n${bugSummary}`,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

