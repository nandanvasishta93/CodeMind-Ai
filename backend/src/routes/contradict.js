const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

// Heuristic contradiction detection (no AI needed for quick pass)
function detectHeuristicContradictions(code) {
    const lines = code.split('\n');
    const contradictions = [];
    let pendingComment = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();
        const lineNum = i + 1;

        // Capture single-line comments
        const commentMatch = trimmed.match(/^\/\/\s*(.+)/) || trimmed.match(/^#\s*(.+)/);
        if (commentMatch) {
            pendingComment = { text: commentMatch[1].trim(), lineNum };
            continue;
        }

        if (pendingComment && trimmed.length > 0 && !trimmed.startsWith('//') && !trimmed.startsWith('#')) {
            const comment = pendingComment.text.toLowerCase();
            const code_line = trimmed.toLowerCase();

            // Comment says increment but code decrements
            if ((comment.includes('add') || comment.includes('increment') || comment.includes('increase') || comment.includes('plus')) &&
                (code_line.includes('-=') || code_line.includes('--') || (code_line.includes('-') && !code_line.includes('+=') && !code_line.includes('i-')))) {
                contradictions.push({
                    commentLine: pendingComment.lineNum,
                    codeLine: lineNum,
                    comment: pendingComment.text,
                    code: trimmed,
                    type: 'DIRECTION_MISMATCH',
                    severity: 'warning',
                    explanation: `Comment says "${pendingComment.text}" but code appears to do the opposite.`,
                });
            }

            // Comment says return/output something but code does something else
            if (comment.includes('return') && !code_line.includes('return')) {
                contradictions.push({
                    commentLine: pendingComment.lineNum,
                    codeLine: lineNum,
                    comment: pendingComment.text,
                    code: trimmed,
                    type: 'MISSING_RETURN',
                    severity: 'info',
                    explanation: `Comment mentions a return value but this line doesn't return anything.`,
                });
            }

            // Comment says "never" or "not" but code includes the thing
            if (comment.includes('never') || comment.includes('do not') || comment.includes("don't") || comment.includes('no ')) {
                // Look for what comes after the negation
                const afterNot = comment.replace(/never|do not|don't|no /, '').trim().split(' ')[0];
                if (afterNot.length > 2 && code_line.includes(afterNot)) {
                    contradictions.push({
                        commentLine: pendingComment.lineNum,
                        codeLine: lineNum,
                        comment: pendingComment.text,
                        code: trimmed,
                        type: 'NEGATION_VIOLATION',
                        severity: 'warning',
                        explanation: `Comment explicitly says to avoid "${afterNot}" but code uses it.`,
                    });
                }
            }

            // Comment says it's for specific type but code uses a different type
            if ((comment.includes('string') && (code_line.includes('int ') || code_line.includes('float ') || code_line.includes('number'))) ||
                (comment.includes('integer') && (code_line.includes('string') || code_line.includes('str '))) ||
                (comment.includes('boolean') && !code_line.includes('bool') && !code_line.includes('true') && !code_line.includes('false'))) {
                contradictions.push({
                    commentLine: pendingComment.lineNum,
                    codeLine: lineNum,
                    comment: pendingComment.text,
                    code: trimmed,
                    type: 'TYPE_MISMATCH',
                    severity: 'warning',
                    explanation: `Comment describes a different type than what the code uses.`,
                });
            }

            pendingComment = null;
        } else if (trimmed === '' || trimmed.startsWith('{') || trimmed.startsWith('}')) {
            // Reset on blank lines or braces only
            if (trimmed !== '') pendingComment = null;
        }
    }

    return contradictions;
}

const DEMO_RESULT = (code) => {
    const heuristic = detectHeuristicContradictions(code);
    if (heuristic.length > 0) return { contradictions: heuristic };

    return {
        contradictions: [
            {
                commentLine: 8,
                codeLine: 9,
                comment: 'Bug: condition i > 10 is always false when i starts at 1',
                code: 'for(int i = 1; i > 10; i++) {',
                type: 'COMMENT_DOCUMENTS_BUG',
                severity: 'error',
                explanation: 'This comment actually documents a known bug. The condition is confirmed wrong — the comment says "always false" but the code is left unchanged.',
            }
        ]
    };
};

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.json({ contradictions: [] });

        // Always run fast heuristic check
        const heuristicResults = detectHeuristicContradictions(code);

        if (isDemo(req)) {
            return res.json(DEMO_RESULT(code));
        }

        // AI-enhanced check for subtle contradictions
        const result = await callAI(
            `You are a code comment auditor. Find cases where code comments say one thing but the code does another.
             Return JSON: { contradictions: [ { commentLine, codeLine, comment, code, type, severity, explanation } ] }
             Types: DIRECTION_MISMATCH | TYPE_MISMATCH | STALE_COMMENT | NEGATION_VIOLATION | MISSING_RETURN | COMMENT_DOCUMENTS_BUG
             Severity: error | warning | info
             Return empty array if no contradictions found. Be precise — include line numbers.`,
            `Language: ${language}\n\nCode (with line numbers):\n${code.split('\n').map((l, i) => `${i+1}: ${l}`).join('\n')}`,
            true,
            req
        );

        // Merge heuristic + AI results (deduplicate by codeLine)
        const aiContradictions = result.contradictions || [];
        const allLines = new Set(heuristicResults.map(c => c.codeLine));
        const merged = [
            ...heuristicResults,
            ...aiContradictions.filter(c => !allLines.has(c.codeLine)),
        ];

        res.json({ contradictions: merged });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

