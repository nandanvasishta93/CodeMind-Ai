const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are CodeMind AI's Code Mirror Engine.
Given a code snippet, return a JSON object with exactly this structure:
{
  "beginner": "...",       // Simplest possible version with verbose variable names and inline comments
  "intermediate": "...",   // Clean, readable version with good naming but no over-engineering
  "expert": "...",         // Production-quality: edge cases handled, DRY, idiomatic, efficient
  "lessons": [             // 3-5 specific lessons comparing the levels
    { "level": "beginner→intermediate", "lesson": "..." },
    { "level": "intermediate→expert", "lesson": "..." }
  ]
}
Each level should be a complete, runnable code string. Preserve the language and core intent.`;

const DEMO_DATA = (code, language) => {
    const isJava = language === 'java' || language === 'Java';
    return {
        beginner: isJava
            ? `// Beginner: Very clear, verbose, lots of comments
public class Main {
    public static void main(String[] args) {
        // Start counting from 1
        int startNumber = 1;
        // Stop when we reach 10
        int endNumber = 10;
        // Our current number in the loop
        int currentNumber = startNumber;

        // Keep going while currentNumber is 10 or less
        while (currentNumber <= endNumber) {
            // Print the current number
            System.out.println(currentNumber);
            // Move to the next number
            currentNumber = currentNumber + 1;
        }
    }
}`
            : `// Beginner: Very clear, verbose
function printNumbers(start, end) {
  var currentNumber = start;
  while (currentNumber <= end) {
    console.log(currentNumber);
    currentNumber = currentNumber + 1;
  }
}
printNumbers(1, 10);`,
        intermediate: isJava
            ? `// Intermediate: Clean for-loop, good naming
public class NumberPrinter {
    public static void printRange(int start, int end) {
        for (int i = start; i <= end; i++) {
            System.out.println(i);
        }
    }

    public static void main(String[] args) {
        printRange(1, 10);
    }
}`
            : `// Intermediate: Function with for-loop
function printRange(start, end) {
  for (let i = start; i <= end; i++) {
    console.log(i);
  }
}
printRange(1, 10);`,
        expert: isJava
            ? `// Expert: Validates input, uses streams, Javadoc
public class NumberPrinter {

    /**
     * Prints all integers in [start, end] inclusive.
     * @throws IllegalArgumentException if start > end
     */
    public static void printRange(int start, int end) {
        if (start > end) {
            throw new IllegalArgumentException(
                "start (" + start + ") must be <= end (" + end + ")"
            );
        }
        java.util.stream.IntStream
            .rangeClosed(start, end)
            .forEach(System.out::println);
    }

    public static void main(String[] args) {
        printRange(1, 10);
    }
}`
            : `// Expert: Validates, uses generator, fully typed
function* range(start, end) {
  if (start > end) throw new RangeError(\`start must be <= end\`);
  for (let i = start; i <= end; i++) yield i;
}

for (const n of range(1, 10)) console.log(n);`,
        lessons: [
            { level: 'beginner→intermediate', lesson: 'Replace while loops with for-loops when you know the bounds — it combines init, condition and increment into one line, reducing errors.' },
            { level: 'beginner→intermediate', lesson: 'Extract repeated logic into named functions. "printRange(1,10)" communicates intent better than a raw loop.' },
            { level: 'intermediate→expert', lesson: 'Always validate inputs at boundaries. A guard clause (throw if start > end) prevents silent wrong behavior downstream.' },
            { level: 'intermediate→expert', lesson: 'Use the language\'s built-in iteration utilities (IntStream, generators) — they eliminate off-by-one errors entirely.' },
        ]
    };
};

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

