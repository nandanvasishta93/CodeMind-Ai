const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

// Fast heuristic prediction (runs instantly, no AI)
function heuristicPredict(code) {
    const lines = code.split('\n');
    const predictions = [];

    lines.forEach((line, i) => {
        const lineNum = i + 1;
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) return;

        let prob = 0;
        let type = '';
        let reason = '';

        if (/for\s*\(.*\+\+.*\)/.test(trimmed) && />(?!=)\s*\d/.test(trimmed)) {
            prob = 91; type = 'LOOP_CONDITION_FAILURE'; reason = 'Incrementing loop with > condition is almost always wrong';
        } else if (/=\s*null|=\s*None/.test(trimmed) && !trimmed.startsWith('//')) {
            prob = 62; type = 'NULL_REFERENCE'; reason = 'Null assignment without guard check ahead';
        } else if (/if\s*\(.*[^=!<>]=[^=].*\)/.test(trimmed)) {
            prob = 88; type = 'ASSIGNMENT_IN_CONDITION'; reason = 'Assignment inside condition — likely should be ==';
        } else if (/catch\s*\(/.test(trimmed) && lines[i + 1]?.trim() === '}') {
            prob = 71; type = 'EMPTY_CATCH_BLOCK'; reason = 'Empty catch silently swallows exceptions';
        } else if ((line.match(/\?/g) || []).length >= 2) {
            prob = 45; type = 'NESTED_TERNARY'; reason = 'Nested ternaries are hard to reason about and hide bugs';
        }

        if (prob > 0) {
            predictions.push({ lineNum, probability: prob, type, reason, line: trimmed });
        }
    });

    return predictions.sort((a, b) => b.probability - a.probability).slice(0, 5);
}

const DEMO_DATA = (code) => ({
    predictions: heuristicPredict(code).length > 0
        ? heuristicPredict(code)
        : [
            { lineNum: 9, probability: 94, type: 'LOOP_CONDITION_FAILURE', reason: 'Loop increments i but condition i>10 is immediately false', line: 'for(int i = 1; i > 10; i++) {' },
            { lineNum: 10, probability: 12, type: 'DEAD_CODE', reason: 'This line will never execute due to the loop condition above', line: 'System.out.println(i);' },
        ],
    confidence: 87,
    summary: 'I predict 1-2 bugs. The loop condition looks suspicious.',
});

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.json({ predictions: [], confidence: 0 });

        const heuristic = heuristicPredict(code);

        if (isDemo(req)) {
            return res.json(DEMO_DATA(code));
        }

        const result = await callAI(
            `You are a bug prediction AI. Before full analysis, make predictions about where bugs are likely to be.
             Return JSON: { predictions: [ { lineNum, probability, type, reason, line } ], confidence: 0-100, summary: "1-sentence prediction" }
             probability is 0-100. List top 3-5 suspicious lines. This is a PRE-analysis prediction — be boldly confident.`,
            `Language: ${language}\n\nCode (numbered):\n${code.split('\n').map((l, i) => `${i+1}: ${l}`).join('\n')}`,
            true,
            req
        );

        // Merge heuristic + AI predictions
        const aiPreds = result.predictions || [];
        const heuristicLines = new Set(heuristic.map(p => p.lineNum));
        const merged = [
            ...heuristic,
            ...aiPreds.filter(p => !heuristicLines.has(p.lineNum)),
        ].sort((a, b) => b.probability - a.probability).slice(0, 5);

        res.json({ predictions: merged, confidence: result.confidence || 70, summary: result.summary || '' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

