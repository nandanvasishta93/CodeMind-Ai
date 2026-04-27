const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const DEMO_DATA = (language) => ({
    translations: [
        {
            language: 'Python',
            icon: '🐍',
            code: `# Python — same bug\nfor i in range(1, 10):\n    if i > 10:  # Bug: always False\n        print(i)\n# Fixed:\nfor i in range(1, 11):\n    print(i)`,
            bugLine: 'if i > 10 — always False (range(1,10) never reaches 10)',
            note: 'Python uses range() which is exclusive of the end value'
        },
        {
            language: 'JavaScript',
            icon: '🟨',
            code: `// JavaScript — same bug\nfor (let i = 1; i > 10; i++) {\n  console.log(i); // Never runs\n}\n// Fixed:\nfor (let i = 1; i <= 10; i++) {\n  console.log(i);\n}`,
            bugLine: 'i > 10 — always False when i starts at 1',
            note: 'Identical bug to Java — loop condition wrong direction'
        },
        {
            language: 'C++',
            icon: '⚙️',
            code: `// C++ — same bug\nfor (int i = 1; i > 10; i++) {\n    std::cout << i; // Never runs\n}\n// Fixed:\nfor (int i = 1; i <= 10; i++) {\n    std::cout << i << std::endl;\n}`,
            bugLine: 'i > 10 — condition false on first check',
            note: 'Same operator error — common across C-family languages'
        },
        {
            language: 'Go',
            icon: '🐹',
            code: `// Go — same bug\nfor i := 1; i > 10; i++ {\n    fmt.Println(i) // Never runs\n}\n// Fixed:\nfor i := 1; i <= 10; i++ {\n    fmt.Println(i)\n}`,
            bugLine: 'i > 10 — same wrong direction condition',
            note: 'Go uses := for short variable declaration but same loop logic'
        }
    ]
});

const SYSTEM_PROMPT = `You are a polyglot programming expert. Show how the same code and its bug looks in other programming languages.
Return JSON with:
- translations: array of { language, icon (emoji), code (string with bug + fix commented), bugLine (which line has the bug and why), note (language-specific note) }
Include 4 languages: Python, JavaScript, C++, Go (or other relevant languages based on input language)`;

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) return res.json(DEMO_DATA(language));

        const result = await callAI(SYSTEM_PROMPT,
            `Original language: ${language}\n\nOriginal code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nShow this code and its equivalent bug in 4 other languages.`,
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

