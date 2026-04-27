const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Code Quality & Refactoring Engine.
Analyze the code and return a JSON with:
- refactoredCode: improved version of the code as a string
- metrics: {currentComplexity, improvedComplexity, maintainabilityScore, readabilityScore, linesReduced}
- suggestions: array of {type, message, impact} 
- testCases: array of {name, input, expectedOutput, code}
- commonMistakes: array of {pattern, description, howToAvoid}`;

const DEMO_DATA = (code, language) => ({
    refactoredCode: language === 'java' || language === 'Java'
        ? `// Refactored: Clean, idiomatic Java
public class NumberPrinter {
    public static void printRange(int start, int end) {
        if (start > end) throw new IllegalArgumentException("start must be <= end");
        for (int i = start; i <= end; i++) {
            System.out.println(i);
        }
    }
    
    public static void main(String[] args) {
        printRange(1, 10); // prints 1..10
    }
}`
        : `// Refactored version
function printRange(start, end) {
  if (start > end) throw new Error('start must be <= end');
  for (let i = start; i <= end; i++) {
    console.log(i);
  }
}

printRange(1, 10);`,
    metrics: {
        currentComplexity: 'O(1) — bug makes it constant time (never runs)',
        improvedComplexity: 'O(n)',
        maintainabilityScore: 42,
        readabilityScore: 58,
        linesReduced: 0,
        improvements: ['Fixed loop condition', 'Extracted to named function', 'Added input validation', 'Added javadoc comment']
    },
    suggestions: [
        { type: 'correctness', message: 'Fix loop condition from i>10 to i<=10', impact: 'critical' },
        { type: 'structure', message: 'Extract loop into a named function for reusability', impact: 'medium' },
        { type: 'robustness', message: 'Add input validation for boundary values', impact: 'medium' },
        { type: 'readability', message: 'Use descriptive variable names (e.g., count instead of i)', impact: 'low' }
    ],
    testCases: [
        { name: 'Basic range 1-10', input: 'start=1, end=10', expectedOutput: '1 2 3 4 5 6 7 8 9 10', code: 'printRange(1, 10)' },
        { name: 'Single element', input: 'start=5, end=5', expectedOutput: '5', code: 'printRange(5, 5)' },
        { name: 'Invalid range', input: 'start=10, end=1', expectedOutput: 'IllegalArgumentException', code: 'printRange(10, 1)' }
    ],
    commonMistakes: [
        { pattern: 'LOOP_CONDITION_FAILURE', description: 'Using > instead of <= for ascending loop', howToAvoid: 'Draw the range on paper first; test with boundary values' },
        { pattern: 'OFF_BY_ONE', description: 'Using < instead of <= when end value should be included', howToAvoid: 'Use range-inclusive mental model; write unit tests' }
    ]
});

router.post('/', async (req, res) => {
    try {
        const { code, language = 'JavaScript' } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) {
            return res.json(DEMO_DATA(code, language));
        }

        const result = await callAI(
            SYSTEM_PROMPT,
            `Language: ${language}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
            true,
            req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

