const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');
const { normalizeShadowResult } = require('../utils/normalizeFeaturePayloads');

function inferShadow(code, language) {
  const loopBug = /for\s*\(.*\+\+.*\)\s*\{?/.test(code) && />(?!=)\s*\d/.test(code);
  const expertCode = loopBug
    ? `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 10; i++) {
            System.out.println(i);
        }
    }
}`
    : code;

  return {
    expertStyle: language === 'java' ? 'Readable imperative Java with correct loop boundaries and explicit intent.' : 'Clear, direct implementation with correctness first.',
    expertCode,
    differences: [
      {
        area: 'Correctness',
        yours: loopBug ? 'Loop stops before it starts because the condition is inverted.' : 'Core logic is close to correct.',
        expert: loopBug ? 'Uses `i <= 10` so the loop actually runs from 1 through 10.' : 'Keeps the same logic but with safer boundaries.',
        reason: 'The shadow version prioritizes executing the intended behavior before any stylistic polish.',
      },
      {
        area: 'Readability',
        yours: 'Intent is mostly implicit.',
        expert: 'Makes the control flow align with what a reviewer expects at a glance.',
        reason: 'Teaching-by-comparison works best when the difference is obvious and explainable.',
      },
    ],
    replay: [
      {
        step: 'Intent capture',
        whatChanged: 'The expert first infers the goal: count upward from 1 to 10.',
        riskShift: 'High to medium',
        why: 'Clear intent makes the loop boundary easier to verify before typing the body.'
      },
      {
        step: 'Boundary correction',
        whatChanged: loopBug ? 'The expert replaces `i > 10` with `i <= 10`.' : 'The expert validates that loop boundaries match the intended path.',
        riskShift: 'Medium to low',
        why: 'The execution path now actually runs, eliminating the silent failure.'
      },
      {
        step: 'Review pass',
        whatChanged: 'The expert checks whether a reviewer could understand the flow in one quick scan.',
        riskShift: 'Low to lower',
        why: 'Readable code reduces the chance of future regressions.'
      }
    ],
    lineCoaching: [
      {
        line: 3,
        yours: 'for (int i = 1; i > 10; i++) {',
        expert: 'for (int i = 1; i <= 10; i++) {',
        insight: 'This is the single line that separates a silent failure from working output.'
      }
    ],
    coachingNotes: [
      'First make the code correct, then make it elegant.',
      'When writing loops, trace the first iteration manually before running the program.',
      'If one line controls all execution, review that line twice.'
    ],
    summary: 'The shadow developer writes the version an experienced reviewer would likely accept first: correct, simple, and easy to reason about.'
  };
}

const SYSTEM_PROMPT = `You are CodeMind AI's Shadow Developer.
Write an expert version of the user's code independently and compare it against the user's original solution.

Return ONLY valid JSON in this shape:
{
  "expertStyle": "string",
  "expertCode": "full code",
  "differences": [
    {
      "area": "Correctness|Readability|Performance|Safety",
      "yours": "short description",
      "expert": "short description",
      "reason": "why the expert choice is stronger"
    }
  ],
  "replay": [
    {
      "step": "string",
      "whatChanged": "string",
      "riskShift": "string",
      "why": "string"
    }
  ],
  "lineCoaching": [
    {
      "line": number,
      "yours": "string",
      "expert": "string",
      "insight": "string"
    }
  ],
  "coachingNotes": ["string", "string"],
  "summary": "short paragraph"
}`;

router.post('/', async (req, res) => {
  try {
    const { code, language = 'javascript' } = req.body;
    if (!code) return res.status(400).json({ error: 'Code is required' });

    if (isDemo(req)) {
      return res.json(normalizeShadowResult(inferShadow(code, language), code, language));
    }

    const result = await callAI(
      SYSTEM_PROMPT,
      `Language: ${language}\n\nOriginal code:\n\`\`\`${language}\n${code}\n\`\`\``,
      true,
      req
    );
    res.json(normalizeShadowResult(result, code, language));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

