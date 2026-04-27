const OpenAI = require('openai');

const DEFAULT_OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';
const DEFAULT_NVIDIA_MODEL =
    process.env.NVIDIA_TEXT_MODEL ||
    process.env.AI_TEXT_MODEL ||
    'qwen/qwen3-coder-480b-a35b-instruct';

function normalizeProvider(provider) {
    return String(provider || '').trim().toLowerCase();
}

function inferProviderFromKey(apiKey) {
    const key = String(apiKey || '').trim();
    if (!key) return null;
    if (key.startsWith('nvapi-')) return 'nvidia';
    if (key.startsWith('sk-') || key.startsWith('sk-proj-')) return 'openai';
    return null;
}

function isPlaceholderKey(apiKey) {
    const key = String(apiKey || '').trim().toLowerCase();
    return !key || key === 'your_openai_api_key_here' || key === 'your_nvidia_api_key_here';
}

function resolveProviderConfig(req = null) {
    const headerKey = req?.headers?.['x-api-key'];
    const headerProvider = normalizeProvider(req?.headers?.['x-ai-provider']);
    const configuredProvider = normalizeProvider(process.env.AI_PROVIDER);
    const inferredProvider =
        headerProvider ||
        inferProviderFromKey(headerKey) ||
        configuredProvider ||
        (process.env.NVIDIA_API_KEY ? 'nvidia' : 'openai');

    if (inferredProvider === 'nvidia') {
        return {
            provider: 'nvidia',
            apiKey: headerKey || process.env.NVIDIA_API_KEY || '',
            baseURL: process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1',
            model: process.env.NVIDIA_TEXT_MODEL || process.env.AI_TEXT_MODEL || DEFAULT_NVIDIA_MODEL,
        };
    }

    return {
        provider: 'openai',
        apiKey: headerKey || process.env.OPENAI_API_KEY || '',
        baseURL: process.env.OPENAI_BASE_URL || undefined,
        model: process.env.OPENAI_MODEL || process.env.AI_TEXT_MODEL || DEFAULT_OPENAI_MODEL,
    };
}

function isDemo(req = null) {
    const config = resolveProviderConfig(req);
    return isPlaceholderKey(config.apiKey);
}

function getClient(req = null) {
    const config = resolveProviderConfig(req);
    if (isPlaceholderKey(config.apiKey)) {
        return { client: null, config };
    }

    return {
        client: new OpenAI({
            apiKey: config.apiKey,
            baseURL: config.baseURL,
        }),
        config,
    };
}

async function callAI(systemPrompt, userPrompt, jsonMode = true, req = null) {
    const { client, config } = getClient(req);
    if (!client) return null;

    const response = await client.chat.completions.create({
        model: config.model,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
        ],
        response_format: jsonMode ? { type: 'json_object' } : undefined,
        temperature: 0.3,
        max_tokens: 3000,
    });

    const text = response.choices[0]?.message?.content || '';
    return jsonMode ? JSON.parse(text) : text;
}

async function streamChat(systemPrompt, messages, res, req = null) {
    const { client, config } = getClient(req);
    if (!client) {
        const demo = getDemoChatReply(messages[messages.length - 1]?.content || '');
        res.write(`data: ${JSON.stringify({ delta: demo })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.flush?.();
        return;
    }

    const stream = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        stream: true,
        temperature: 0.4,
        max_tokens: 2000,
    });

    for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content || '';
        if (delta) {
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            res.flush?.();
        }
    }

    res.write('data: [DONE]\n\n');
    res.flush?.();
}

function getDemoChatReply(query) {
    const q = query.toLowerCase();
    if (q.includes('loop') || q.includes('condition')) {
        return `**Bug Detected: Loop Condition Error** 🐛\n\nThe loop condition \`i > 10\` is never true when \`i\` starts at 1.\n\n**Root Cause:** The comparison operator \`>\` should be \`<=\` for the loop to execute.\n\n**Fix:**\n\`\`\`java\nfor(int i = 1; i <= 10; i++) {\n    System.out.println(i);\n}\n\`\`\`\n\nThis will print numbers 1 through 10 as intended. ✅`;
    }
    if (q.includes('null') || q.includes('exception')) {
        return `**NullPointerException Explained** 🔍\n\nA \`NullPointerException\` occurs when you try to use an object reference that hasn't been initialized (it points to \`null\`).\n\n**Common Causes:**\n- Calling a method on a null variable\n- Accessing a field on a null object\n- Using array elements that haven't been assigned\n\n**Fix Strategy:** Always check for null before using object references:\n\`\`\`java\nif (myObject != null) {\n    myObject.doSomething();\n}\n\`\`\``;
    }
    if (q.includes('explain') || q.includes('what does')) {
        return `**Code Analysis** 📖\n\nBased on the code in your editor, here's what it does:\n\n1. **Initialization** — Sets up variables and initial state\n2. **Processing Logic** — Iterates or processes the core data\n3. **Output** — Returns or prints the result\n\n**Intent vs Reality Check:**\n- ✅ Structure looks correct\n- ⚠️ Potential edge case with boundary conditions\n- 💡 Consider adding input validation\n\nWould you like me to simulate the execution or suggest improvements?`;
    }
    return `**CodeMind AI Response** 🤖\n\nI've analyzed your code and question. Here are my observations:\n\n**Code Quality:** Good structure with room for improvement\n\n**Potential Issues:**\n- Logic flow should be verified against your intended behavior\n- Consider edge cases for empty or null inputs\n- Variable naming could be more descriptive\n\n**Recommendation:** Click **Analyze** to run a full debugging analysis, or describe your specific intent and I'll check for **intent gaps**.\n\n> 💡 *Tip: Try "Simulate" to see what-if scenarios for your code!*`;
}

module.exports = {
    callAI,
    streamChat,
    isDemo,
    resolveProviderConfig,
};
