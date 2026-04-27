function asString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asNumber(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function asArray(value, fallback = []) {
  return Array.isArray(value) ? value : fallback;
}

function normalizeShadowResult(result = {}, code = '', language = 'javascript') {
  const expertCode = asString(result.expertCode, code);
  const lineCoaching = asArray(result.lineCoaching).map((item, index) => ({
    line: Math.max(1, asNumber(item?.line, index + 1)),
    yours: asString(item?.yours, ''),
    expert: asString(item?.expert, ''),
    insight: asString(item?.insight, 'The expert version aims to make the intent easier to verify.'),
  }));

  return {
    expertStyle: asString(
      result.expertStyle,
      language === 'java'
        ? 'Readable imperative Java with correctness-first control flow.'
        : 'Clear, direct implementation with correctness first.'
    ),
    expertCode,
    differences: asArray(result.differences).map((item) => ({
      area: asString(item?.area, 'Correctness'),
      yours: asString(item?.yours, 'Current implementation needs a closer review.'),
      expert: asString(item?.expert, 'Expert implementation favors clearer intent and safer behavior.'),
      reason: asString(item?.reason, 'The expert version reduces ambiguity and is easier to maintain.'),
    })),
    replay: asArray(result.replay).map((item, index) => ({
      step: asString(item?.step, `Step ${index + 1}`),
      whatChanged: asString(item?.whatChanged, 'The expert clarifies the next change before applying it.'),
      riskShift: asString(item?.riskShift, 'Medium to lower'),
      why: asString(item?.why, 'Each review pass should reduce hidden risk before the code is shipped.'),
    })),
    lineCoaching,
    coachingNotes: asArray(result.coachingNotes).map((note) => asString(note)).filter(Boolean),
    summary: asString(
      result.summary,
      'The shadow developer focuses on the version an experienced reviewer would accept first: correct, clear, and easy to reason about.'
    ),
  };
}

function normalizeOracleResult(result = {}, command = 'deploy') {
  const criticalIssues = asArray(result.criticalIssues).map((item) => ({
    severity: asString(item?.severity, 'CRITICAL'),
    file: asString(item?.file, 'Current file'),
    line: Math.max(1, asNumber(item?.line, 1)),
    title: asString(item?.title, 'Potential deploy blocker detected'),
    impact: asString(item?.impact, 'This issue could create user-facing risk during rollout.'),
  }));

  const warnings = asArray(result.warnings).map((item) => ({
    line: Math.max(1, asNumber(item?.line, 1)),
    title: asString(item?.title, 'Deployment warning'),
    impact: asString(item?.impact, 'This may not block deploy, but it should be reviewed.'),
  }));

  const scoreBreakdown = result.scoreBreakdown || {};
  const reliability = Math.max(5, Math.min(99, asNumber(scoreBreakdown.reliability, 78)));
  const security = Math.max(5, Math.min(99, asNumber(scoreBreakdown.security, 82)));
  const observability = Math.max(5, Math.min(99, asNumber(scoreBreakdown.observability, 64)));
  const deployScore = Math.max(8, Math.min(97, asNumber(result.deployScore, Math.round((reliability + security + observability) / 3))));

  return {
    analyzedCommand: asString(result.analyzedCommand, command),
    safeLoad: Math.max(40, asNumber(result.safeLoad, 180)),
    crashPoint: Math.max(120, asNumber(result.crashPoint, 500)),
    estimatedMonthlyCost: Math.max(0, asNumber(result.estimatedMonthlyCost, 31)),
    verdict: ['GREEN', 'CAUTION', 'BLOCK'].includes(result.verdict) ? result.verdict : (criticalIssues.length ? 'BLOCK' : warnings.length > 1 ? 'CAUTION' : 'GREEN'),
    deployScore,
    scoreBreakdown: {
      reliability,
      security,
      observability,
    },
    recommendedStrategy: asString(
      result.recommendedStrategy,
      criticalIssues.length
        ? 'Do not deploy yet.'
        : warnings.length > 1
        ? 'Use a staged rollout with close monitoring.'
        : 'Safe for a staged rollout with standard monitoring.'
    ),
    summary: asString(
      result.summary,
      criticalIssues.length
        ? 'The deploy oracle predicts user-facing risk unless the highlighted issues are fixed first.'
        : 'The code looks deployable, with a few cautions worth checking before traffic grows.'
    ),
    criticalIssues,
    warnings,
    suggestions: asArray(result.suggestions).map((item) => asString(item)).filter(Boolean),
    monitoringChecklist: asArray(result.monitoringChecklist).map((item) => asString(item)).filter(Boolean),
    deploymentPlan: asArray(result.deploymentPlan).map((item) => asString(item)).filter(Boolean),
    rollbackPlan: asArray(result.rollbackPlan).map((item) => asString(item)).filter(Boolean),
  };
}

module.exports = {
  normalizeShadowResult,
  normalizeOracleResult,
};
