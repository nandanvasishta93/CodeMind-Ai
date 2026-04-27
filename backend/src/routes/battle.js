const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a code battle judge. Compare user's original code vs an AI-optimized version.
Return JSON with:
- original: { complexity, score (0-100), issues (string[]), verdict }
- optimized: { code (string), complexity, score (0-100), improvements (string[]), verdict }
- winner: "original" | "ai"
- battleSummary: string (1-2 sentences, exciting like a sports announcer)`;

const DEMO_DATA = (code, language) => ({
    original: {
        complexity: 'O(1) — bug makes it never execute',
        score: 12,
        issues: ['Loop condition i > 10 is always false', 'Code never executes', 'Zero output produced', 'False O(1) efficiency due to bug'],
        verdict: '💀 Broken — never executes'
    },
    optimized: {
        code: language === 'java' ? `public class Main {
    public static void main(String[] args) {
        // Fixed: condition i <= 10 allows the loop to run
        for (int i = 1; i <= 10; i++) {
            System.out.println(i);
        }
    }
}` : `for (let i = 1; i <= 10; i++) {
    console.log(i);
}`,
        complexity: 'O(n) — linear, executes correctly',
        score: 91,
        improvements: ['Fixed loop condition to i <= 10', 'Code now executes correctly', 'Produces expected output 1–10', 'Added descriptive comment'],
        verdict: '✅ Clean & Correct'
    },
    winner: 'ai',
    battleSummary: "The AI's optimized version absolutely dominates — fixing a single character transforms a completely broken program into a perfectly working one. One tiny change, massive difference!"
});

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) return res.json(DEMO_DATA(code, language));

        const result = await callAI(SYSTEM_PROMPT,
            `Language: ${language}\n\nUser's Original Code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nCreate an optimized version and compare. Score both on correctness, efficiency, readability, best practices.`,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

