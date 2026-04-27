const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a developer wellbeing and code quality analyst. Detect emotional frustration patterns in code.
Return JSON with:
- emotionScore: number 0-100 (0=calm, 100=maximum frustration)
- emotion: "calm" | "focused" | "confused" | "frustrated" | "stressed"
- detected: array of { type, evidence, line } 
- message: string (empathetic, encouraging message to the developer, 1-2 sentences)
- encouragement: string (actionable positive suggestion)`;

const detectHeuristics = (code) => {
    const detected = [];
    const lines = code.split('\n');

    lines.forEach((line, i) => {
        const l = line.trim().toLowerCase();
        // Rage comments
        if (/\/\/.*\b(why|wtf|what the|stupid|hate|broken|ugh|argh|seriously|damn|dammit|ffs)\b/i.test(line)) {
            detected.push({ type: 'RAGE_COMMENT', evidence: line.trim(), line: i + 1 });
        }
        // Vague names
        if (/\b(var|int|String|let|const)\s+(x\d*|y\d*|z\d*|a\d+|b\d+|temp\d*|foo\d*|bar\d*|baz\d*|aaa|zzz)\b/.test(line)) {
            detected.push({ type: 'VAGUE_NAMING', evidence: line.trim(), line: i + 1 });
        }
        // TODO pile
        if (/\/\/\s*(todo|fixme|hack|xxx|bug)/i.test(l)) {
            detected.push({ type: 'TODO_PILE', evidence: line.trim(), line: i + 1 });
        }
        // Empty catch
        if (/catch\s*\(/.test(line) && lines[i + 1]?.trim() === '}') {
            detected.push({ type: 'SILENT_CATCH', evidence: 'Empty catch block', line: i + 1 });
        }
        // Commented out code blocks
        if (/^\/\/\s*[a-z].*[({;]/i.test(line.trim())) {
            detected.push({ type: 'COMMENTED_CODE', evidence: line.trim(), line: i + 1 });
        }
    });

    return detected;
};

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        const heuristics = detectHeuristics(code);

        if (isDemo(req) || heuristics.length > 0) {
            const score = Math.min(90, heuristics.length * 18);
            const emotion = score > 70 ? 'frustrated' : score > 40 ? 'confused' : score > 15 ? 'focused' : 'calm';
            const types = [...new Set(heuristics.map(h => h.type))];

            const messages = {
                calm: { message: "Your code looks clean and focused! Great mental clarity in this session.", encouragement: "Keep up the great momentum — you're in the zone!" },
                focused: { message: "Code looks solid overall. A few minor patterns suggest you're thinking hard about this problem.", encouragement: "You're close to a clean solution. Take a breath and review the logic flow." },
                confused: { message: "Looks like this problem has been giving you some trouble — that's completely normal with complex logic!", encouragement: "Try explaining the bug out loud using the 'Teach me' feature. Sometimes verbalizing helps!" },
                frustrated: { message: "Hey, I can tell you've been wrestling with this one. That loop condition trick fools everyone at least once!", encouragement: "Let's fix it together — click 'Fix my code' and I'll handle it while you take a break." },
            };

            return res.json({
                emotionScore: score,
                emotion,
                detected: heuristics.slice(0, 5),
                message: messages[emotion].message,
                encouragement: messages[emotion].encouragement,
                types,
            });
        }

        const result = await callAI(SYSTEM_PROMPT,
            `Language: ${language}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

