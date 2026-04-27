const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Adversarial Test Generator.
Given a code snippet, generate the most dangerous, edge-case inputs that could break it.
Return a JSON object with this structure:
{
  "tests": [
    {
      "name": "Test name",
      "input": "Description of the input",
      "expectedBehavior": "What should happen (crash / wrong output / infinite loop / exception)",
      "attackType": "null_input | overflow | empty_collection | negative | unicode | boundary | concurrent | type_confusion",
      "severity": "crash | wrong_output | silent_failure | exception",
      "code": "Concrete code snippet showing this test"
    }
  ],
  "summary": "Brief summary of attack surface found"
}
Generate 6-8 adversarial tests. Be creative and specific to the actual code provided.`;

const DEMO_DATA = (code, language) => ({
    tests: [
        {
            name: 'Reversed bounds — infinite loop risk',
            input: 'start=10, end=1 (reversed)',
            expectedBehavior: 'Loop condition i <= end is immediately false — silent failure, no output, no error',
            attackType: 'boundary',
            severity: 'silent_failure',
            code: language === 'java' ? 'for(int i=10; i<=1; i++) { ... } // never runs' : 'for(let i=10; i<=1; i++) { } // never runs'
        },
        {
            name: 'Integer overflow — i wraps around',
            input: 'end = Integer.MAX_VALUE',
            expectedBehavior: 'i overflows to Integer.MIN_VALUE, loop becomes infinite',
            attackType: 'overflow',
            severity: 'crash',
            code: language === 'java' ? 'printRange(1, Integer.MAX_VALUE); // i++ overflows → infinite loop' : 'printRange(1, Number.MAX_SAFE_INTEGER);'
        },
        {
            name: 'Same start and end',
            input: 'start=5, end=5',
            expectedBehavior: 'Should print exactly one number (5). Off-by-one bugs often skip this.',
            attackType: 'boundary',
            severity: 'wrong_output',
            code: language === 'java' ? 'printRange(5, 5); // must print exactly: 5' : 'printRange(5,5);'
        },
        {
            name: 'Negative range',
            input: 'start=-5, end=5',
            expectedBehavior: 'Should print -5 through 5 inclusive. Sign handling bugs appear here.',
            attackType: 'negative',
            severity: 'wrong_output',
            code: language === 'java' ? 'printRange(-5, 5);' : 'printRange(-5, 5);'
        },
        {
            name: 'Zero-length range',
            input: 'start=0, end=0',
            expectedBehavior: 'Must print exactly 0. Many implementations skip 0 due to falsy check.',
            attackType: 'boundary',
            severity: 'silent_failure',
            code: language === 'java' ? 'printRange(0, 0);' : 'printRange(0, 0); // 0 is falsy in JS — watch out!'
        },
        {
            name: 'Null / undefined input',
            input: 'null or undefined arguments',
            expectedBehavior: 'NullPointerException or NaN comparison — loop may behave unexpectedly',
            attackType: 'null_input',
            severity: 'exception',
            code: language === 'java' ? '// Java primitives can\'t be null — but if boxed: Integer start = null; → NPE' : 'printRange(null, 10); // NaN comparison, loop never runs'
        },
    ],
    summary: 'Found 6 attack vectors. Critical: integer overflow can create an infinite loop. Boundary cases (reversed range, zero, single element) expose off-by-one assumptions. Null inputs expose missing validation.'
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
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

