const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');
const { normalizeOracleResult } = require('../utils/normalizeFeaturePayloads');

function buildOracle(code, command) {
  const lines = code.split('\n');
  const criticalIssues = [];
  const warnings = [];
  const suggestions = [];
  const monitoringChecklist = [];
  const deploymentPlan = [];
  const rollbackPlan = [];
  let safeLoad = 180;
  let crashPoint = 500;
  let monthlyCost = 31;
  let reliabilityScore = 84;
  let securityScore = 88;
  let observabilityScore = 62;

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    if (/for\s*\(.*\)\s*\{?/.test(line) && /for\s*\(.*\)\s*\{?/.test(lines[index + 1] || '')) {
      criticalIssues.push({
        severity: 'CRITICAL',
        file: 'Current file',
        line: lineNo,
        title: 'Nested loop likely creates quadratic scaling',
        impact: 'Latency grows sharply under load and can become user-visible quickly.',
      });
      safeLoad -= 60;
      crashPoint -= 180;
      monthlyCost += 12;
      reliabilityScore -= 18;
    }
    if (/(api[_-]?key|secret|token)\s*[:=]\s*['"`][^'"`]+['"`]/i.test(line)) {
      criticalIssues.push({
        severity: 'CRITICAL',
        file: 'Current file',
        line: lineNo,
        title: 'Hard-coded credential detected',
        impact: 'Secrets in source code are a deployment blocker and a security incident waiting to happen.',
      });
      securityScore -= 40;
    }
    if (/SELECT\s+\*/i.test(line)) {
      warnings.push({
        line: lineNo,
        title: 'Wide database query',
        impact: 'Fetching unnecessary columns increases IO and cost under load.',
      });
      monthlyCost += 4;
      reliabilityScore -= 8;
    }
    if (/console\.log\(|System\.out\.println\(/.test(line)) {
      warnings.push({
        line: lineNo,
        title: 'Verbose runtime logging',
        impact: 'High-volume logs can add noise and cost in production.',
      });
      observabilityScore += 4;
    }
    if (/catch\s*\(/.test(line) && (lines[index + 1] || '').trim() === '}') {
      warnings.push({
        line: lineNo,
        title: 'Silent exception handling',
        impact: 'Operational failures may happen without surfacing a useful signal in monitoring.',
      });
      observabilityScore -= 16;
    }
  });

  if (criticalIssues.length === 0) {
    suggestions.push('No obvious deploy-blocking issue was detected in demo heuristics, but run real tests before shipping.');
  } else {
    suggestions.push('Fix all critical issues before deploying.');
  }
  suggestions.push('Add load-focused tests for the hottest execution path.');
  suggestions.push('Move secrets and environment-specific configuration into environment variables.');

  monitoringChecklist.push(
    'Track 95th percentile latency and error rate before and after rollout.',
    'Alert on crash loops, repeated exceptions, and elevated 5xx responses.',
    'Log one business KPI tied to this feature so deployment success is measurable.'
  );

  deploymentPlan.push(
    'Ship to a small canary cohort first.',
    'Watch latency, errors, and business metrics for 15-30 minutes.',
    'Only widen rollout when the monitoring signals stay flat.'
  );

  rollbackPlan.push(
    'Keep the previous stable build ready to redeploy immediately.',
    'Define a rollback trigger before release, such as a 2x error-rate spike.',
    'If rollback happens, preserve logs and failing inputs for postmortem review.'
  );

  const verdict = criticalIssues.length > 0 ? 'BLOCK' : warnings.length > 1 ? 'CAUTION' : 'GREEN';
  const deployScore = Math.max(8, Math.min(97, Math.round((reliabilityScore + securityScore + observabilityScore) / 3)));

  return {
    analyzedCommand: command || 'deploy',
    safeLoad: Math.max(40, safeLoad),
    crashPoint: Math.max(120, crashPoint),
    estimatedMonthlyCost: monthlyCost,
    verdict,
    deployScore,
    scoreBreakdown: {
      reliability: Math.max(5, reliabilityScore),
      security: Math.max(5, securityScore),
      observability: Math.max(5, observabilityScore),
    },
    recommendedStrategy: criticalIssues.length > 0 ? 'Do not deploy yet.' : warnings.length > 1 ? 'Use canary rollout with close monitoring.' : 'Safe for staged rollout with standard monitoring.',
    summary: criticalIssues.length > 0
      ? 'The deploy oracle predicts user-facing risk unless the highlighted issues are fixed first.'
      : 'The code looks deployable in demo mode, with a few cautions worth addressing before traffic grows.',
    criticalIssues,
    warnings,
    suggestions,
    monitoringChecklist,
    deploymentPlan,
    rollbackPlan,
  };
}

const SYSTEM_PROMPT = `You are CodeMind AI's Pre-Deployment Failure Oracle.
Evaluate code as if the user is about to deploy it.

Return ONLY valid JSON in this shape:
{
  "analyzedCommand": "string",
  "safeLoad": number,
  "crashPoint": number,
  "estimatedMonthlyCost": number,
  "verdict": "GREEN|CAUTION|BLOCK",
  "deployScore": number,
  "scoreBreakdown": {
    "reliability": number,
    "security": number,
    "observability": number
  },
  "recommendedStrategy": "string",
  "summary": "short paragraph",
  "criticalIssues": [
    {
      "severity": "CRITICAL",
      "file": "string",
      "line": number,
      "title": "string",
      "impact": "string"
    }
  ],
  "warnings": [
    {
      "line": number,
      "title": "string",
      "impact": "string"
    }
  ],
  "suggestions": ["string", "string"],
  "monitoringChecklist": ["string", "string"],
  "deploymentPlan": ["string", "string"],
  "rollbackPlan": ["string", "string"]
}`;

router.post('/', async (req, res) => {
  try {
    const { code, language = 'javascript', command = 'deploy' } = req.body;
    if (!code) return res.status(400).json({ error: 'Code is required' });

    if (isDemo(req)) {
      return res.json(normalizeOracleResult(buildOracle(code, command), command));
    }

    const result = await callAI(
      SYSTEM_PROMPT,
      `Language: ${language}\nCommand: ${command}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``,
      true,
      req
    );
    res.json(normalizeOracleResult(result, command));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

