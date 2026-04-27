import axios from 'axios';
import useStore from '../store/useStore';

const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';
const AI_PROVIDER = (import.meta.env.VITE_AI_PROVIDER || '').trim().toLowerCase();
const apiClient = axios.create({
    baseURL: BASE,
    timeout: 45000,
});

function hasConfiguredKey(apiKey) {
    const value = String(apiKey || '').trim();
    return !!value && !/^your_.*key_here$/i.test(value);
}

function getHeaders() {
    const apiKey = useStore.getState().apiKey;
    const headers = {};

    if (hasConfiguredKey(apiKey)) {
        headers['x-api-key'] = apiKey;
    }
    if (AI_PROVIDER) {
        headers['x-ai-provider'] = AI_PROVIDER;
    }

    return headers;
}

async function post(path, payload) {
    try {
        const { data } = await apiClient.post(path, payload, { headers: getHeaders() });
        return data;
    } catch (error) {
        throw normalizeApiError(error);
    }
}

async function get(path) {
    try {
        const { data } = await apiClient.get(path, { headers: getHeaders() });
        return data;
    } catch (error) {
        throw normalizeApiError(error);
    }
}

function normalizeApiError(error) {
    if (error.code === 'ECONNABORTED') {
        return new Error('Request timed out. Please try again.');
    }
    const serverMessage = error.response?.data?.error || error.response?.data?.message;
    if (serverMessage) {
        return new Error(serverMessage);
    }
    if (error.message) {
        return new Error(error.message);
    }
    return new Error('Something went wrong while contacting the server.');
}

// ── Core APIs ─────────────────────────────────────────────────────────────────

export async function analyzeCode({ code, language, intent }) {
    return post('/analyze', { code, language, intent });
}

export async function simulateCode({ code, language, modifications }) {
    return post('/simulate', { code, language, modifications });
}

export async function refactorCode({ code, language }) {
    return post('/refactor', { code, language });
}

export async function mirrorCode({ code, language }) {
    return post('/mirror', { code, language });
}

export async function adversarialTest({ code, language }) {
    return post('/adversarial', { code, language });
}

export async function runTests({ code, language, tests }) {
    return post('/test', { code, language, tests });
}

// ── New Feature APIs ──────────────────────────────────────────────────────────

export async function fetchPersonas() {
    return get('/personas');
}

export async function generateObituary({ bugType, bugMessage, language }) {
    return post('/obituary', { bugType, bugMessage, language });
}

export async function fetchFamousBugs({ bugs, language }) {
    return post('/famous', { bugs, language });
}

export async function detectContradictions({ code, language }) {
    return post('/contradict', { code, language });
}

export async function predictBugs({ code, language }) {
    return post('/predict', { code, language });
}

// ── Standout Features ─────────────────────────────────────────────────────────

export async function explainToManager({ code, language, bugs }) {
    return post('/manager', { code, language, bugs });
}

export async function detectEmotion({ code, language }) {
    return post('/emotion', { code, language });
}

export async function runCodeBattle({ code, language }) {
    return post('/battle', { code, language });
}

export async function getCarbon({ code, language }) {
    return post('/carbon', { code, language });
}

export async function runInterview({ code, language, stage, userAnswer }) {
    return post('/interview', { code, language, stage, userAnswer });
}

export async function translateBug({ code, language }) {
    return post('/translate', { code, language });
}

export async function analyzeAlgorithm({ code, language }) {
    return post('/algorithm', { code, language });
}

export async function explainScreenshot({ imageBase64, prompt }) {
    return post('/screenshot', { imageBase64, prompt });
}

export async function optimizeIdea({ idea }) {
    return post('/idea', { idea });
}

export async function runDebate({ code, language }) {
    return post('/debate', { code, language });
}

export async function runShadowDeveloper({ code, language }) {
    return post('/shadow', { code, language });
}

export async function runDeployOracle({ code, language, command }) {
    return post('/oracle', { code, language, command });
}


// ── Streaming Chat ─────────────────────────────────────────────────────────────

export async function* streamChatMessage({ messages, code, language, socraticMode = false, personaPrompt = null }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    let response;
    try {
        response = await fetch(`${BASE}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getHeaders() },
            body: JSON.stringify({ messages, code, language, socraticMode, personaPrompt }),
            signal: controller.signal,
        });
    } catch (e) {
        clearTimeout(timeout);
        throw new Error(e.name === 'AbortError' ? 'Request timed out (60s).' : `Network error: ${e.message}`);
    }

    if (!response.ok) {
        clearTimeout(timeout);
        const text = await response.text().catch(() => '');
        throw new Error(`Server error ${response.status}: ${text || response.statusText}`);
    }

    if (!response.body) {
        clearTimeout(timeout);
        throw new Error('Response body is null — streaming not supported in this environment.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') return;
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.delta) yield parsed.delta;
                        if (parsed.error) throw new Error(parsed.error);
                    } catch (parseErr) {
                        if (parseErr.message.startsWith('Server')) throw parseErr;
                    }
                }
            }
        }
    } finally {
        clearTimeout(timeout);
        reader.releaseLock();
    }
}
