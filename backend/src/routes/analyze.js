const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Intelligent Debugging Engine. 
Analyze the provided code and return a detailed JSON response with:
- bugs: array of {line, severity, type, message, fix}
- timeline: array of {step, state, description} showing execution trace
- intentGap: {detected: boolean, goal: string, actual: string, explanation: string}
- heatmap: array of {line, probability, reason} (0.0 to 1.0 probability of bug)
- explanation: clear natural language explanation of what the code does and its issues

Keep responses precise and educational. Severity levels: "critical", "error", "warning", "info"`;

const DEMO_DATA = (code, language, intent) => ({
    bugs: [
        {
            line: 1,
            severity: 'critical',
            type: 'LOOP_CONDITION_FAILURE',
            message: 'Loop condition `i > 10` is always false when i starts at 1',
            fix: 'Change `i > 10` to `i <= 10`'
        },
        {
            line: 1,
            severity: 'warning',
            type: 'MISSING_INITIALIZATION',
            message: 'Consider initializing sum variable before the loop',
            fix: 'Add `int sum = 0;` before the loop'
        }
    ],
    timeline: [
        { step: 1, state: '{ i: 1, sum: 0 }', description: 'Variables initialized' },
        { step: 2, state: '{ i: 1 }', description: 'Evaluate condition: i > 10 → 1 > 10 → FALSE' },
        { step: 3, state: '{ exited: true }', description: 'Loop exits immediately — never executes body' }
    ],
    intentGap: {
        detected: true,
        goal: intent || 'Print numbers from 1 to 10',
        actual: 'Loop never executes — condition is immediately false',
        explanation: 'The operator > should be <= for ascending iteration from 1 to 10'
    },
    heatmap: [
        { line: 1, probability: 0.92, reason: 'Loop boundary condition likely incorrect' },
        { line: 2, probability: 0.15, reason: 'Low risk — standard print statement' }
    ],
    explanation: `**Code Analysis for ${language || 'your code'}**\n\nThis appears to be a loop intended to iterate from 1 to 10.\n\n**Critical Issue:** The condition \`i > 10\` is **false** the moment the loop begins (when i=1), so the loop body **never executes**.\n\n**Root Cause:** Wrong comparison operator. Use \`i <= 10\` instead.\n\n**Bug introduced at:** Line 1 | **Error triggered at:** Runtime (silent failure — no output)`
});

router.post('/', async (req, res) => {
    try {
        const { code, language = 'JavaScript', intent = '' } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) {
            return res.json(DEMO_DATA(code, language, intent));
        }

        const result = await callAI(
            SYSTEM_PROMPT,
            `Language: ${language}\nIntent: ${intent || 'Not specified'}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
            true,
            req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

