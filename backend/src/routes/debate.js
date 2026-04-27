const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

function buildDemoDebate(code, language) {
  const loopBug = /for\s*\(.*\+\+.*\)\s*\{?/.test(code) && />(?!=)\s*\d/.test(code);
  const sqlConcat = /(select|update|delete|insert).*\+\s*\w+/i.test(code);
  const longLines = code.split('\n').filter((line) => line.length > 120).length;

  const securityFindings = [];
  const performanceFindings = [];
  const maintainabilityFindings = [];

  if (sqlConcat) {
    securityFindings.push('String-concatenated SQL creates injection risk. Use parameterized queries immediately.');
  } else {
    securityFindings.push('No obvious P0 security flaw detected in this snippet, but input validation and secrets hygiene still matter.');
  }

  if (loopBug) {
    performanceFindings.push('The loop condition is inverted, so the code never executes the intended work path.');
  }
  performanceFindings.push('Avoid doing unnecessary work in repeated loops; validate bounds before iterating.');

  if (loopBug) {
    maintainabilityFindings.push('The loop reads like it should count upward, but the condition contradicts that intent.');
  }
  if (longLines > 0) {
    maintainabilityFindings.push(`There are ${longLines} very long line(s), which makes the logic harder to review quickly.`);
  }
  maintainabilityFindings.push('Use descriptive variable names and comments only where the intent is otherwise unclear.');

  const consolidatedFix = loopBug
    ? `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 10; i++) {
            System.out.println(i);
        }
    }
}`
    : code;

  return {
    agents: [
      {
        role: 'Security Expert',
        priority: 'Prevent user-impacting or exploit-prone failures first',
        verdict: securityFindings[0],
        findings: securityFindings,
      },
      {
        role: 'Performance Expert',
        priority: 'Eliminate waste and runtime failure paths',
        verdict: performanceFindings[0],
        findings: performanceFindings,
      },
      {
        role: 'Clean Code Expert',
        priority: 'Make the next change safer than the last one',
        verdict: maintainabilityFindings[0],
        findings: maintainabilityFindings,
      },
    ],
    topPriority: sqlConcat ? 'security' : loopBug ? 'correctness' : 'maintainability',
    recommendedOrder: [
      sqlConcat ? 'Fix injection risk first' : 'Fix correctness issues first',
      'Improve runtime and scalability concerns',
      'Refine naming, structure, and clarity',
    ],
    mergedRecommendation: loopBug
      ? 'Change the loop condition to an inclusive upward comparison, then review naming and validation.'
      : 'Stabilize the code path, validate inputs, and simplify the structure before micro-optimizing.',
    consolidatedFix,
    summary: `The ${language || 'current'} code benefits from a three-lens review: security checks for exploit risk, performance checks for waste, and clean-code checks for long-term maintainability.`,
  };
}

const SYSTEM_PROMPT = `You are CodeMind AI's multi-agent debate engine.
Simulate three specialists debating the same code:
1. Security Expert
2. Performance Expert
3. Clean Code Expert

Return ONLY valid JSON in this shape:
{
  "agents": [
    {
      "role": "Security Expert",
      "priority": "short string",
      "verdict": "1-2 sentence headline",
      "findings": ["string", "string"]
    },
    {
      "role": "Performance Expert",
      "priority": "short string",
      "verdict": "1-2 sentence headline",
      "findings": ["string", "string"]
    },
    {
      "role": "Clean Code Expert",
      "priority": "short string",
      "verdict": "1-2 sentence headline",
      "findings": ["string", "string"]
    }
  ],
  "topPriority": "security|correctness|performance|maintainability",
  "recommendedOrder": ["string", "string", "string"],
  "mergedRecommendation": "short paragraph",
  "consolidatedFix": "full improved code",
  "summary": "short paragraph"
}`;

router.post('/', async (req, res) => {
  try {
    const { code, language = 'javascript' } = req.body;
    if (!code) return res.status(400).json({ error: 'Code is required' });

    if (isDemo(req)) {
      return res.json(buildDemoDebate(code, language));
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

