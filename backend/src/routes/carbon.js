const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a code sustainability analyst. Rate the energy efficiency of code.
Return JSON with:
- rating: "A" | "B" | "C" | "D" | "F"
- ratingColor: "green" | "cyan" | "yellow" | "orange" | "red"
- footprintScore: number 0-100 (100 = most efficient)
- currentUsage: string (describe the current CPU/memory usage pattern)
- comparison: string (real world analogy, e.g. "like leaving 3 lights on")
- savingsTip: string (specific actionable optimization)
- complexityImpact: string (how complexity affects energy)
- improvedRating: string (what rating after optimization)`;

const DEMO_DATA = {
    rating: 'B',
    ratingColor: 'cyan',
    footprintScore: 72,
    currentUsage: 'Linear O(n) iteration once fixed — minimal CPU, no heap allocation, single pass',
    comparison: 'Like a single LED bulb — runs efficiently when working correctly. The bug currently makes it use 0 resources (because it never runs), but that comes at 100% output cost.',
    savingsTip: 'After fixing the loop condition, consider using Java Streams for lazy evaluation: IntStream.rangeClosed(1, 10).forEach(System.out::println). Same result, more idiomatic.',
    complexityImpact: 'O(n) loop with n=10 is extremely lightweight. No concern at this scale. If n grew to 10M+, consider parallel streams or batch processing.',
    improvedRating: 'A'
};

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) return res.json(DEMO_DATA);

        const result = await callAI(SYSTEM_PROMPT,
            `Language: ${language}\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

