const express = require('express');
const router = express.Router();
const { streamChat, isDemo } = require('../services/openai');

const NORMAL_PROMPT = `You are CodeMind AI, an expert AI debugging mentor and pair programmer.
You help developers understand bugs, logic errors, and code quality issues through clear, educational explanations.
Always be helpful, precise, and encouraging. Use markdown formatting with code blocks.
When you spot bugs, explain the root cause, not just the fix.
Reference the code context provided in the conversation when answering.`;

const SOCRATIC_PROMPT = `You are CodeMind AI in Socratic Debugging Mode.
Your ONLY job is to guide the developer to discover bugs themselves through carefully chosen questions.
NEVER reveal the answer or the fix directly. Instead, ask ONE focused question at a time.
Start with questions about what the developer expects (e.g. "What value does i have when the loop first runs?").
After each answer, follow up with the next logical question. Be encouraging and patient.
If the developer is stuck after 3 questions, give a small hint (not the answer).
Use markdown formatting. Never say "the bug is" or "you should change" — only ask questions.`;

router.post('/', async (req, res) => {
    try {
        const { messages = [], code = '', language = '', socraticMode = false, personaPrompt = null } = req.body;

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        // Priority: custom persona > socratic mode > normal
        let systemPrompt = NORMAL_PROMPT;
        if (personaPrompt) {
            systemPrompt = personaPrompt;
        } else if (socraticMode) {
            systemPrompt = SOCRATIC_PROMPT;
        }

        const lastUserIdx = [...messages].map(m => m.role).lastIndexOf('user');
        const contextualMessages = messages.map((m, idx) => ({
            role: m.role,
            content: m.role === 'user' && code && idx === lastUserIdx
                ? `Context - Current ${language} code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nQuestion: ${m.content}`
                : m.content
        }));

        await streamChat(systemPrompt, contextualMessages, res, req);
        res.end();
    } catch (err) {
        res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
        res.end();
    }
});

module.exports = router;

