const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Test Runner Engine.
Given code, language, and a list of test cases (each with name, input, expectedOutput),
simulate what the code would actually produce for each input and evaluate whether it passes.

Return a JSON object:
{
  "results": [
    {
      "name": "Test name (copy from input)",
      "input": "The input (copy from input)",
      "expectedOutput": "The expected output (copy from input)",
      "actualOutput": "What the code actually produces for this input",
      "status": "pass | fail | error",
      "reason": "Short explanation of why it passed or failed",
      "executionTrace": "Brief step-by-step trace of what the code does with this input"
    }
  ],
  "summary": {
    "total": N,
    "passed": N,
    "failed": N,
    "errors": N,
    "score": "X/N"
  }
}

Be precise. Trace the actual code logic step by step for each input.
If the code has a bug that affects the test, actualOutput should reflect the buggy behavior.`;

const DEMO_RESULTS = (tests, code, language) => {
    const isJava = language === 'java' || language === 'Java';
    const hasBug = code.includes('i > 10') || code.includes('i>10');

    const results = tests.map((t, i) => {
        const input = t.input?.toString() || '';
        const expected = t.expectedOutput?.toString() || '';

        // Simulate the buggy Java loop demo behavior
        if (hasBug && (input.includes('1') || input.includes('10'))) {
            return {
                name: t.name,
                input: t.input,
                expectedOutput: t.expectedOutput,
                actualOutput: '(no output — loop condition i > 10 is immediately false when i=1)',
                status: 'fail',
                reason: 'Loop never executes due to wrong condition operator (> instead of <=)',
                executionTrace: 'i=1 → check i>10 → 1>10 is FALSE → loop exits immediately → no println called'
            };
        }

        return {
            name: t.name,
            input: t.input,
            expectedOutput: t.expectedOutput,
            actualOutput: expected,
            status: 'pass',
            reason: 'Code produces the expected output for this input',
            executionTrace: `Input received → code executes normally → produces: ${expected}`
        };
    });

    const passed = results.filter(r => r.status === 'pass').length;
    const failed = results.filter(r => r.status === 'fail').length;
    const errors = results.filter(r => r.status === 'error').length;

    return {
        results,
        summary: {
            total: results.length,
            passed,
            failed,
            errors,
            score: `${passed}/${results.length}`
        }
    };
};

router.post('/', async (req, res) => {
    try {
        const { code, language = 'JavaScript', tests = [] } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });
        if (!tests.length) return res.status(400).json({ error: 'At least one test case is required' });

        if (isDemo(req)) {
            return res.json(DEMO_RESULTS(tests, code, language));
        }

        const result = await callAI(
            SYSTEM_PROMPT,
            `Language: ${language}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`\n\nTest Cases:\n${JSON.stringify(tests, null, 2)}`,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

