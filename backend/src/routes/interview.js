const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const INTERVIEW_QUESTIONS = [
    { id: 1, question: "Walk me through what this code is supposed to do.", hint: "Start with the class name and method signature, then describe the intent.", category: "Understanding" },
    { id: 2, question: "I see a bug here — can you spot it and explain what's wrong?", hint: "Look carefully at the loop condition. What values does i start with?", category: "Debugging" },
    { id: 3, question: "How would you fix this, and why does your fix work?", hint: "Think about what condition would allow the loop to iterate from 1 to 10.", category: "Problem Solving" },
    { id: 4, question: "What is the time complexity of this code, and what should it be after fixing?", hint: "Consider how many iterations the fixed loop will run relative to input size.", category: "Algorithms" },
    { id: 5, question: "How would you write a unit test for this method to catch this bug in the future?", hint: "Think about what input/output you'd assert to verify the loop runs correctly.", category: "Testing" },
];

const DEMO_FEEDBACK = [
    { score: 72, feedback: "Good start! You correctly identified the class structure and main method. Next time, also mention the expected behavior — what the loop *should* output.", strengths: ["Identified class structure", "Mentioned main method"], improvements: ["Describe expected output", "Mention the loop's purpose"] },
    { score: 85, feedback: "Excellent bug identification! You spotted the > vs <= issue. Strong answer — you could strengthen it by explaining *why* i=1 > 10 is always false from a values perspective.", strengths: ["Correctly identified the bug", "Explained the condition logic"], improvements: ["Trace through values explicitly (1 > 10 = false)"] },
    { score: 90, feedback: "Great fix explanation! Changing > to <= is exactly right. Bonus points for mentioning that the loop boundary is now inclusive.", strengths: ["Correct fix proposed", "Explained boundary logic"], improvements: ["Could mention validation for edge cases (negative input)"] },
    { score: 78, feedback: "Good complexity awareness. O(n) is correct for the fixed version. Remember to mention that the *broken* version is technically O(1) — but that's because it never runs!", strengths: ["Correctly identified O(n)", "Understood loop iteration"], improvements: ["Mention the ironic O(1) of the broken version"] },
    { score: 88, feedback: "Solid testing approach! assertEquals on the output is a great start. Consider also testing edge cases: empty range, single element, and negative bounds.", strengths: ["Proposed output assertion", "Understood test structure"], improvements: ["Add edge case tests", "Consider parameterized tests"] },
];

router.post('/', async (req, res) => {
    try {
        const { code, language, stage = 0, userAnswer = '' } = req.body;
        if (!code) return res.status(400).json({ error: 'Code is required' });

        const currentQ = INTERVIEW_QUESTIONS[Math.min(stage, INTERVIEW_QUESTIONS.length - 1)];
        const nextQ = INTERVIEW_QUESTIONS[Math.min(stage + 1, INTERVIEW_QUESTIONS.length - 1)];
        const isLast = stage >= INTERVIEW_QUESTIONS.length - 1;

        if (isDemo(req)) {
            const demo = DEMO_FEEDBACK[Math.min(stage, DEMO_FEEDBACK.length - 1)];
            return res.json({
                currentQuestion: currentQ,
                nextQuestion: isLast ? null : nextQ,
                feedback: userAnswer ? demo : null,
                score: userAnswer ? demo.score : null,
                strengths: userAnswer ? demo.strengths : null,
                improvements: userAnswer ? demo.improvements : null,
                isComplete: isLast && !!userAnswer,
                totalQuestions: INTERVIEW_QUESTIONS.length,
            });
        }

        let feedback = null, score = null, strengths = null, improvements = null;
        if (userAnswer) {
            const result = await callAI(
                `You are a technical interviewer. Evaluate the candidate's answer to the interview question about their code.
Return JSON: { score: number 0-100, feedback: string (2-3 sentences), strengths: string[], improvements: string[] }`,
                `Code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nQuestion: ${currentQ.question}\n\nCandidate's Answer: ${userAnswer}`,
                true, req
            );
            feedback = result.feedback;
            score = result.score;
            strengths = result.strengths;
            improvements = result.improvements;
        }

        res.json({ currentQuestion: currentQ, nextQuestion: isLast ? null : nextQ, feedback, score, strengths, improvements, isComplete: isLast && !!userAnswer, totalQuestions: INTERVIEW_QUESTIONS.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

