const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Code Simulation Engine.
Given code and optional modifications, return a JSON with:
- scenarios: array of {id, title, description, code, output, complexity, improvement}
  - Include "Current Code" as scenario 1
  - Include "Fixed Code" as scenario 2  
  - Include "Optimized Version" as scenario 3
- summary: brief explanation of the simulation results`;

const DEMO_SCENARIOS = (code, language) => ({
    scenarios: [
        {
            id: 1,
            title: 'Current Code',
            description: 'Original code with loop bug',
            code: code || 'for(int i=1;i>10;i++) { System.out.println(i); }',
            output: '(no output — loop never executes)',
            complexity: 'O(1) effective',
            improvement: null,
            status: 'bug'
        },
        {
            id: 2,
            title: 'Fixed Condition',
            description: 'Changed i > 10 to i <= 10',
            code: (code || 'for(int i=1;i>10;i++) { System.out.println(i); }').replace('i>10', 'i<=10').replace('i > 10', 'i <= 10'),
            output: '1\n2\n3\n4\n5\n6\n7\n8\n9\n10',
            complexity: 'O(n)',
            improvement: 'Prints all 10 numbers correctly',
            status: 'fixed'
        },
        {
            id: 3,
            title: 'Stream-based (Modern)',
            description: 'Using IntStream for clean iteration',
            code: 'IntStream.rangeClosed(1, 10).forEach(System.out::println);',
            output: '1\n2\n3\n4\n5\n6\n7\n8\n9\n10',
            complexity: 'O(n)',
            improvement: 'More idiomatic, zero off-by-one risk',
            status: 'optimized'
        }
    ],
    summary: 'Simulated 3 execution scenarios. The current code produces no output due to a logical bug. The fixed version correctly prints 1-10.'
});

router.post('/', async (req, res) => {
    try {
        const { code, language = 'JavaScript', modifications = [] } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) {
            return res.json(DEMO_SCENARIOS(code, language));
        }

        const result = await callAI(
            SYSTEM_PROMPT,
            `Language: ${language}\nModifications requested: ${modifications.join(', ') || 'none'}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
            true,
            req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

