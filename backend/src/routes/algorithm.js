const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const DEMO_DATA = (language) => ({
    detected: [
        { name: 'Linear Iteration', type: 'LOOP', description: 'Sequential loop through a range of integers' }
    ],
    currentComplexity: 'O(1) — bug makes it constant (never executes); should be O(n)',
    skillLevel: 'BEGINNER',
    skillScore: 25,
    recommendations: [
        {
            level: 'BEGINNER',
            name: 'Fixed For-Loop',
            complexity: 'O(n)',
            improvement: 'Fixes the condition — correct baseline',
            difficulty: 'Easy',
            difficultyColor: 'green',
            description: 'The simplest fix: correct the loop condition from > to <=',
            code: language === 'java'
                ? `for (int i = 1; i <= 10; i++) {\n    System.out.println(i);\n}`
                : `for (let i = 1; i <= 10; i++) {\n  console.log(i);\n}`,
        },
        {
            level: 'INTERMEDIATE',
            name: 'Stream / Functional Style',
            complexity: 'O(n)',
            improvement: 'More idiomatic, lazy evaluation',
            difficulty: 'Medium',
            difficultyColor: 'yellow',
            description: 'Use language-native streams or functional methods for cleaner iteration',
            code: language === 'java'
                ? `IntStream.rangeClosed(1, 10)\n         .forEach(System.out::println);`
                : `Array.from({length: 10}, (_, i) => i + 1)\n     .forEach(n => console.log(n));`,
        },
        {
            level: 'ADVANCED',
            name: 'Iterator Pattern',
            complexity: 'O(n)',
            improvement: 'Reusable, encapsulated, testable',
            difficulty: 'Medium-Hard',
            difficultyColor: 'orange',
            description: 'Encapsulate iteration logic in a reusable class or generator function',
            code: language === 'java'
                ? `class RangeIterator implements Iterable<Integer> {\n    private final int start, end;\n    RangeIterator(int start, int end) { this.start=start; this.end=end; }\n    public Iterator<Integer> iterator() {\n        return IntStream.rangeClosed(start, end).iterator();\n    }\n}\n// Usage:\nfor (int n : new RangeIterator(1, 10)) System.out.println(n);`
                : `function* range(start, end) {\n  for (let i = start; i <= end; i++) yield i;\n}\nfor (const n of range(1, 10)) console.log(n);`,
        },
        {
            level: 'EXPERT',
            name: 'Parallel Stream / Worker',
            complexity: 'O(n/cores)',
            improvement: '+3x speed on large n with multiple CPU cores',
            difficulty: 'Hard',
            difficultyColor: 'red',
            description: 'Parallelize the iteration — meaningful only for large n or heavy operations',
            code: language === 'java'
                ? `IntStream.rangeClosed(1, 10_000_000)\n         .parallel()\n         .forEach(System.out::println); // order not guaranteed`
                : `// Use Worker Threads for CPU-bound parallelism\nconst { Worker } = require('worker_threads');\n// Split range [1..10M] across N workers`,
        }
    ]
});

const SYSTEM_PROMPT = `You are an algorithms professor and code optimization expert.
Analyze the code and return JSON with:
- detected: array of { name, type, description } (algorithms/patterns found)
- currentComplexity: string (time complexity of current code)
- skillLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT"
- skillScore: number 0-100
- recommendations: array of {
    level: "BEGINNER"|"INTERMEDIATE"|"ADVANCED"|"EXPERT",
    name, complexity, improvement, difficulty, difficultyColor (green/yellow/orange/red),
    description, code (string)
  } — ordered from simplest to most advanced`;

router.post('/', async (req, res) => {
    try {
        const { code, language } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        if (isDemo(req)) return res.json(DEMO_DATA(language));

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

