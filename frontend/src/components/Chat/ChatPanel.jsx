import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import useStore from '../../store/useStore';
import { streamChatMessage, explainToManager, detectEmotion } from '../../services/api';
import PersonaSelector from './PersonaSelector';
import { SoundEngine } from '../../services/SoundEngine';

const QUICK_ACTIONS = [
    { label: '🐛 Explain bug', msg: 'Explain the bug in this code in simple terms.' },
    { label: '🔧 Fix code', msg: 'How do I fix this code? Show me the corrected version.' },
    { label: '💡 Explain intent', msg: 'What does this code actually do vs what it should do?' },
    { label: '🎓 Teach me', msg: 'Explain this like I am a beginner. Use simple analogies.' },
    { label: '⚡ Optimize', msg: 'How can I optimize this code for better performance?' },
];

const VOICE_COMMANDS = [
    { patterns: ['open debug', 'show debug'], action: 'open_debug' },
    { patterns: ['open simulation', 'show simulation'], action: 'open_simulation' },
    { patterns: ['open quality', 'show quality'], action: 'open_quality' },
    { patterns: ['open intelligence', 'show intelligence'], action: 'open_intelligence' },
    { patterns: ['start debate', 'open debate', 'show debate'], action: 'open_debate' },
    { patterns: ['shadow developer', 'open shadow', 'show shadow'], action: 'open_shadow' },
    { patterns: ['deploy check', 'open oracle', 'show oracle'], action: 'open_oracle' },
    { patterns: ['open analytics', 'show analytics'], action: 'open_analytics' },
    { patterns: ['open manager', 'manager mode', 'show manager'], action: 'open_manager' },
    { patterns: ['open interview', 'start interview', 'show interview'], action: 'open_interview' },
    { patterns: ['go back', 'undo', 'revert', 'previous', 'step back'], action: 'back' },
    { patterns: ['go forward', 'next', 'redo', 'step forward'], action: 'forward' },
    { patterns: ['play', 'show me the changes', 'replay', 'animate'], action: 'play' },
    { patterns: ['go live', 'latest', 'stop playing', 'current', 'live version'], action: 'live' },
    { patterns: ['show commands', 'voice help', 'help', 'what can i say'], action: 'show_help' },
    { patterns: ['unmute', 'turn voice on', 'speak again', 'resume voice'], action: 'unmute_tts' },
    // Stop must be checked AFTER 'stop playing' and 'stop voice' patterns
    { patterns: ['stop voice', 'stop listening', 'exit voice', 'voice off', 'stop voice mode', 'stop'], action: 'stop_voice' },
    { patterns: ['mute', 'stop speaking', 'be quiet', 'silence'], action: 'mute_tts' },
];

const RECOVERABLE_VOICE_ERRORS = new Set(['aborted', 'network', 'no-speech']);
const FATAL_VOICE_ERRORS = new Set(['audio-capture', 'not-allowed', 'service-not-allowed']);

// Voice action types
const VOICE_ACTION_FIX   = 'FIX_CODE';
const VOICE_ACTION_TEACH = 'TEACH_ME';
const VOICE_ACTION_EDIT  = 'EDIT_CODE';
const VOICE_ACTION_CHAT  = 'CHAT';

// Keywords that signal the user wants to edit the code directly
const EDIT_KEYWORDS = [
    'replace', 'rename', 'change', 'swap', 'instead of',
    'remove', 'delete', 'add', 'insert', 'put',
    'use', 'make it', 'set', 'convert', 'update',
    'increment', 'decrement', 'increase', 'decrease',
    'initialize', 'declare', 'assign',
];

const VOICE_CHAT_TRIGGERS = [
    { patterns: ['analyze my code', 'analyze code', 'debug my code', 'check my code'], action: VOICE_ACTION_CHAT,  msg: 'Analyze this code, explain the main bug, and tell me the intended fix.' },
    { patterns: ['explain to my manager', 'tell my manager', 'manager summary'], action: VOICE_ACTION_CHAT,  msg: 'Explain this bug to my manager in plain business language.' },
    { patterns: ['explain the bug', 'explain bug', 'what is the bug', "what's the bug"], action: VOICE_ACTION_CHAT,  msg: 'Explain the bug in this code in simple terms.' },
    { patterns: ['fix my code', 'fix the code', 'fix this', 'correct the code', 'fix it'], action: VOICE_ACTION_FIX,  msg: null },
    { patterns: ['teach me', 'explain simply', 'explain like beginner', 'what went wrong', 'why is it wrong', 'what caused it', 'how to prevent'], action: VOICE_ACTION_TEACH, msg: null },
    { patterns: ['optimize', 'make it faster', 'improve performance'],                    action: VOICE_ACTION_CHAT,  msg: 'How can I optimize this code for better performance?' },
    { patterns: ['what does this do', 'explain the code', 'what is happening'],           action: VOICE_ACTION_CHAT,  msg: 'What does this code actually do vs what it should do?' },
];

// Special prompts for voice mode
const FIX_CODE_VOICE_PROMPT = `You are a coding assistant in voice conversation mode.
The user wants their code FIXED. Do the following:
1. Identify the bug.
2. Return ONLY the fully corrected code inside a single fenced code block (e.g. \`\`\`java ... \`\`\`).
3. After the code block, in 1-2 plain sentences (no markdown, no bullet points), say what you fixed and why — as if speaking to a friend.`;

const TEACH_ME_VOICE_PROMPT = `You are a friendly coding mentor in a voice conversation. The student wants to understand what went wrong.
Do NOT show any code. Do NOT use markdown. Respond in plain, conversational English as if you're talking to a friend.
Explain:
1. What the error or bug is (in simple words)
2. What caused it (the root reason)
3. How to prevent it in future
Keep it under 100 words, natural and conversational.`;

const EDIT_CODE_VOICE_PROMPT = `You are a code editor assistant in voice conversation mode. The user will give you a natural language instruction to edit their code.
You must:
1. Apply the exact change they described to the code.
2. Return the COMPLETE modified code inside a single fenced code block (e.g. \`\`\`java ... \`\`\`).
3. After the code block, say in 1 short plain sentence what you changed — as if talking to a friend. No markdown, no lists.
IMPORTANT: Return the full file with the change applied, not just the changed line.`;

const VOICE_SUGGESTIONS = [
    { icon: '🐛', say: '"Explain the bug"',         desc: 'Bug explanation' },
    { icon: '🔧', say: '"Fix my code"',             desc: 'Auto-fix + apply to editor' },
    { icon: '✏️', say: '"Replace i with x"',        desc: 'Edit code by voice' },
    { icon: '✏️', say: '"Add a null check"',        desc: 'Add code by voice' },
    { icon: '✏️', say: '"Remove the print line"',   desc: 'Remove code by voice' },
    { icon: '🎓', say: '"Teach me this"',           desc: 'Theory explanation' },
    { icon: '⚡', say: '"Optimize this"',           desc: 'Performance tips' },
    { icon: '💡', say: '"What does this do?"',      desc: 'Code behavior' },
    { icon: '⏮', say: '"Go back"',                 desc: 'Previous snapshot' },
    { icon: '⏭', say: '"Go forward"',              desc: 'Next snapshot' },
    { icon: '▶', say: '"Play"',                    desc: 'Animate history' },
    { icon: '🔴', say: '"Go live"',                desc: 'Return to current' },
    { icon: '🔕', say: '"Stop"',                   desc: 'Exit voice mode' },
    { icon: '🔇', say: '"Mute"',                   desc: 'Stop AI speaking' },
];

function detectVoiceCommand(transcript) {
    const lower = transcript
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    // Check multi-word commands first, then single 'stop'
    for (const cmd of VOICE_COMMANDS) {
        if (cmd.action === 'stop_voice') continue; // handle stop separately below
        if (cmd.patterns.some(p => lower.includes(p))) return cmd.action;
    }
    // 'stop' alone exits voice mode
    if (/^stop\.?$/.test(lower) || lower === 'stop' || lower.includes('stop voice') || lower.includes('stop listening')) {
        return 'stop_voice';
    }
    // mute
    const muteCmd = VOICE_COMMANDS.find(c => c.action === 'mute_tts');
    if (muteCmd && muteCmd.patterns.some(p => lower.includes(p))) return 'mute_tts';
    return null;
}

function detectVoiceChatTrigger(transcript) {
    const lower = transcript
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    // Check explicit triggers first
    for (const t of VOICE_CHAT_TRIGGERS) {
        if (t.patterns.some(p => lower.includes(p))) return { action: t.action, msg: t.msg };
    }
    // If the transcript contains editing keywords → treat as code edit instruction
    const hasEditKeyword = EDIT_KEYWORDS.some(kw => lower.includes(kw));
    if (hasEditKeyword) return { action: VOICE_ACTION_EDIT, msg: null };
    // Default: regular chat
    return { action: VOICE_ACTION_CHAT, msg: null };
}

function stripMarkdown(text) {
    return text
        // Remove fenced code blocks entirely (don't read code aloud)
        .replace(/```[\s\S]*?```/g, 'Here is the corrected code, now applied to your editor.')
        .replace(/`[^`]+`/g, '')   // inline code
        .replace(/#{1,6}\s/g, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^[-*>]\s/gm, '')
        .replace(/\n+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
}
function Message({ msg }) {
    const isUser = msg.role === 'user';
    const isSystem = msg.role === 'system';
    return (
        <div className={`message-row ${msg.role}`}>
            {!isUser && (
                <div className={`msg-avatar ${isSystem ? 'sys' : 'ai'}`}>
                    {isSystem ? '⚙' : '🤖'}
                </div>
            )}
            <div className={`msg-bubble ${msg.role}`}>
                {isUser ? (
                    <span className="msg-text">{msg.content}</span>
                ) : (
                    <div className="md-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content || ' '}</ReactMarkdown>
                    </div>
                )}
                <div className="msg-time">
                    {msg.timestamp instanceof Date
                        ? msg.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                        : new Date(msg.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                    }
                </div>
            </div>
            {isUser && <div className="msg-avatar user">👤</div>}
        </div>
    );
}

const VSP_GROUPS = [
    { label: 'Debug', color: '#f87171', items: [
        { icon: '🐛', say: '"Explain the bug"' },
        { icon: '🔧', say: '"Fix my code"' },
        { icon: '🎓', say: '"Teach me this"' },
    ]},
    { label: 'Edit', color: '#60a5fa', items: [
        { icon: '✏️', say: '"Replace i with x"' },
        { icon: '➕', say: '"Add a null check"' },
        { icon: '➖', say: '"Remove the print line"' },
    ]},
    { label: 'Analyze', color: '#34d399', items: [
        { icon: '⚡', say: '"Optimize this"' },
        { icon: '💡', say: '"What does this do?"' },
    ]},
    { label: 'Navigate', color: '#a78bfa', items: [
        { icon: '⏮', say: '"Go back"' },
        { icon: '⏭', say: '"Go forward"' },
        { icon: '▶', say: '"Play"' },
        { icon: '🔴', say: '"Go live"' },
    ]},
    { label: 'Control', color: '#f59e0b', items: [
        { icon: '🔇', say: '"Mute"' },
        { icon: '🔆', say: '"Unmute"' },
        { icon: '🔕', say: '"Stop"' },
    ]},
];

function VoiceSuggestionsPanel({ onClose }) {
    return (
        <div className="voice-suggestions-panel">
            <div className="vsp-header">
                <span className="vsp-header-text">🎙️ Voice commands</span>
                <button className="vsp-close" onClick={onClose} aria-label="Close">×</button>
            </div>
            <div className="vsp-groups-strip">
                {VSP_GROUPS.map((g, gi) => (
                    <div key={gi} className="vsp-group">
                        <span className="vsp-group-label" style={{ color: g.color }}>{g.label}</span>
                        <div className="vsp-group-chips">
                            {g.items.map((s, i) => (
                                <div key={i} className="vsp-chip" style={{ '--chip-color': g.color }}>
                                    <span className="vsp-icon">{s.icon}</span>
                                    <span className="vsp-say">{s.say}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function ChatPanel() {
    const {
        messages, addMessage, updateLastMessage,
        isChatting, setIsChatting,
        socraticMode, setSocraticMode,
        intentWatchActive, setIntentWatchActive,
        setLastVoiceTranscript,
        scrubToIndex, goLive, setIsPlaying,
        currentPersona, soundEnabled, setSoundEnabled,
        code, language, setCode,
        setActiveSection, setActivePanel,
    } = useStore();

    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [voiceMode, setVoiceMode] = useState(false);       // full conversation mode
    const [ttsEnabled, setTtsEnabled] = useState(true);       // speak AI replies
    const [showCmds, setShowCmds] = useState(true);           // show suggestions panel
    const [micStatus, setMicStatus] = useState('');           // "Listening…" / "Thinking…"
    const [voiceDebug, setVoiceDebug] = useState({ heard: '', action: '', error: '' });

    const bottomRef = useRef(null);
    const recognitionRef = useRef(null);
    const intentWatchRef = useRef(null);
    const lastTranscriptRef = useRef('');
    const intentCheckTimerRef = useRef(null);
    const voiceRestartTimerRef = useRef(null);
    const voiceModeRef = useRef(false);
    const ttsEnabledRef = useRef(true);
    const isChattingRef = useRef(false);
    const isSpeakingRef = useRef(false);
    const recognitionManualStopRef = useRef(false);
    const startVoiceListeningRef = useRef(null);
    const sendMessageVoiceRef = useRef(null);
    const handleVoiceCommandRef = useRef(null);
    const stopVoiceModeRef = useRef(null);

    const intentWatchActiveRef = useRef(intentWatchActive);
    useEffect(() => { intentWatchActiveRef.current = intentWatchActive; }, [intentWatchActive]);
    useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);
    useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);
    useEffect(() => { isChattingRef.current = isChatting; }, [isChatting]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => () => {
        clearTimeout(voiceRestartTimerRef.current);
        recognitionRef.current?.stop();
        intentWatchRef.current?.stop();
        clearInterval(intentCheckTimerRef.current);
        window.speechSynthesis?.cancel();
    }, []);

    const clearVoiceRestartTimer = useCallback(() => {
        clearTimeout(voiceRestartTimerRef.current);
        voiceRestartTimerRef.current = null;
    }, []);

    const stopActiveRecognition = useCallback(() => {
        if (recognitionRef.current) {
            recognitionManualStopRef.current = true;
            try { recognitionRef.current.stop(); } catch (_) {}
            recognitionRef.current = null;
        }
    }, []);

    const scheduleVoiceRestart = useCallback((delay = 500) => {
        clearVoiceRestartTimer();
        if (!voiceModeRef.current || isChattingRef.current || isSpeakingRef.current) return;
        voiceRestartTimerRef.current = setTimeout(() => {
            if (voiceModeRef.current && !isChattingRef.current && !isSpeakingRef.current) {
                startVoiceListeningRef.current?.();
            }
        }, delay);
    }, [clearVoiceRestartTimer]);

    const ensureMicrophoneAccess = useCallback(async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Microphone access is not supported in this browser context.');
        }

        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (error) {
            if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
                throw new Error('Microphone permission is blocked in Chrome. Allow microphone access for this site and try again.');
            }
            if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
                throw new Error('No microphone device was found. Check your system input device and Chrome microphone selection.');
            }
            if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
                throw new Error('Chrome found the microphone, but another app may be using it right now.');
            }
            throw new Error(error?.message || 'Unable to access the microphone.');
        } finally {
            stream?.getTracks?.().forEach((track) => track.stop());
        }

        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const hasAudioInput = devices.some((device) => device.kind === 'audioinput');
            if (!hasAudioInput) {
                throw new Error('Chrome did not detect any audio input device.');
            }
        } catch (error) {
            if (error instanceof Error) throw error;
            throw new Error('Unable to inspect microphone devices in the browser.');
        }
    }, []);

    // Voice speech synthesis helper
    const speak = useCallback((text, onDone) => {
        if (!ttsEnabledRef.current || !window.speechSynthesis) {
            isSpeakingRef.current = false;
            onDone?.();
            return;
        }

        isSpeakingRef.current = true;
        window.speechSynthesis.cancel();

        const utter = new SpeechSynthesisUtterance(stripMarkdown(text));
        utter.lang = 'en-US';
        utter.rate = 1.02;
        utter.pitch = 1;

        const finishSpeaking = () => {
            isSpeakingRef.current = false;
            onDone?.();
        };

        const trySpeak = () => {
            const voices = window.speechSynthesis.getVoices();
            const enVoices = voices.filter((voice) => voice.lang.startsWith('en'));
            const preferred = enVoices.find((voice) =>
                voice.name.includes('Google US English') ||
                voice.name.includes('Microsoft Aria') ||
                voice.name.includes('Google UK') ||
                voice.name.includes('Google US') ||
                voice.name.includes('Microsoft') ||
                voice.name.includes('Natural') ||
                voice.name.includes('Samantha') ||
                voice.name.includes('Karen')
            ) || enVoices[0];

            if (preferred) utter.voice = preferred;
            utter.onend = finishSpeaking;
            utter.onerror = finishSpeaking;
            window.speechSynthesis.speak(utter);
        };

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
            trySpeak();
        } else {
            window.speechSynthesis.onvoiceschanged = () => {
                trySpeak();
                window.speechSynthesis.onvoiceschanged = null;
            };
        }
    }, []);

    // Voice recognition controller for full conversation mode
    // Uses continuous=true + silence debounce for reliable listening
    const silenceTimerRef = useRef(null);

    const startVoiceListening = useCallback(() => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR || !voiceModeRef.current || isChattingRef.current || isSpeakingRef.current) return;

        clearVoiceRestartTimer();
        stopActiveRecognition();
        clearTimeout(silenceTimerRef.current);

        const recognition = new SR();
        recognition.continuous = true;          // keep mic open — no more dropping
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = 'en-US';

        let pendingTranscript = '';
        let processedSegments = new Set();

        const processTranscript = (rawTranscript) => {
            const transcript = rawTranscript.trim();
            if (!transcript || processedSegments.has(transcript)) return;
            processedSegments.add(transcript);
            setLastVoiceTranscript(transcript);

            const cmd = detectVoiceCommand(transcript);
            setVoiceDebug({ heard: transcript, action: cmd || 'chat', error: '' });

            if (cmd === 'stop_voice') {
                stopVoiceModeRef.current?.();
                return;
            }
            if (cmd === 'mute_tts') {
                setTtsEnabled(false);
                window.speechSynthesis?.cancel();
                isSpeakingRef.current = false;
                addMessage({ role: 'system', content: 'TTS muted. AI will respond in text only.' });
                setMicStatus('Listening...');
                return;
            }
            if (cmd === 'unmute_tts') {
                setTtsEnabled(true);
                addMessage({ role: 'system', content: 'TTS unmuted. Spoken replies are back on.' });
                setMicStatus('Listening...');
                return;
            }
            if (cmd === 'show_help') {
                setShowCmds(true);
                addMessage({ role: 'system', content: 'Voice command help opened.' });
                setMicStatus('Listening...');
                return;
            }
            if (cmd) {
                handleVoiceCommandRef.current?.(cmd);
                setMicStatus('Listening...');
                return;
            }

            // Pause recognition while AI responds, then resume
            recognitionManualStopRef.current = true;
            try { recognition.stop(); } catch (_) {}

            const { action, msg } = detectVoiceChatTrigger(transcript);
            setMicStatus('Thinking...');
            sendMessageVoiceRef.current?.(msg || transcript, action);
        };

        recognition.onresult = (event) => {
            clearTimeout(silenceTimerRef.current);
            let interimText = '';
            let finalText = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalText += result[0].transcript;
                } else {
                    interimText += result[0].transcript;
                }
            }

            const combined = (finalText || interimText).trim();
            if (combined) {
                pendingTranscript = combined;
                setVoiceDebug((prev) => ({ ...prev, heard: combined }));
            }

            if (finalText.trim()) {
                // Process immediately on final result
                processTranscript(finalText.trim());
                pendingTranscript = '';
            } else if (interimText.trim()) {
                // After 1.2 s of silence on interim, process what we have
                silenceTimerRef.current = setTimeout(() => {
                    if (pendingTranscript) {
                        processTranscript(pendingTranscript);
                        pendingTranscript = '';
                    }
                }, 1200);
            }
        };

        recognition.onend = () => {
            if (!voiceModeRef.current) return;
            if (recognitionManualStopRef.current) {
                recognitionManualStopRef.current = false;
                return;  // AI is responding — don't restart yet
            }
            // Auto-restart to keep mic open
            if (voiceModeRef.current && !isChattingRef.current && !isSpeakingRef.current) {
                scheduleVoiceRestart(200);
            }
        };

        recognition.onerror = (event) => {
            if (!voiceModeRef.current) return;
            if (recognitionManualStopRef.current) {
                recognitionManualStopRef.current = false;
                return;
            }
            if (FATAL_VOICE_ERRORS.has(event.error)) {
                setVoiceDebug((prev) => ({ ...prev, error: event.error }));
                stopVoiceModeRef.current?.(event.error === 'audio-capture'
                    ? 'Voice mode stopped: no microphone was found.'
                    : 'Voice mode stopped: microphone permission was denied.');
                return;
            }
            if (RECOVERABLE_VOICE_ERRORS.has(event.error)) {
                setVoiceDebug((prev) => ({ ...prev, error: event.error }));
                setMicStatus(event.error === 'no-speech' ? 'Listening...' : 'Retrying...');
                scheduleVoiceRestart(event.error === 'no-speech' ? 300 : 900);
            }
        };

        recognition.onstart = () => {
            setMicStatus('Listening...');
            setVoiceDebug((prev) => ({ ...prev, action: 'listening', error: '' }));
        };

        recognitionRef.current = recognition;
        try {
            recognition.start();
            setMicStatus('Listening...');
        } catch (error) {
            setMicStatus('Retrying...');
            setVoiceDebug((prev) => ({
                ...prev,
                action: 'start_failed',
                error: error?.message || 'Recognition failed to start.',
            }));
            scheduleVoiceRestart(900);
        }
    }, [addMessage, clearVoiceRestartTimer, scheduleVoiceRestart, setShowCmds, setTtsEnabled, stopActiveRecognition]);

    useEffect(() => {
        startVoiceListeningRef.current = startVoiceListening;
    }, [startVoiceListening]);

    // ── Send message from voice (auto-submit + TTS reply) ─────────────────
    const sendMessageVoice = useCallback(async (text, voiceAction) => {
        const content = text.trim();
        if (!content) {
            scheduleVoiceRestart(250);
            return;
        }

        const isFix   = voiceAction === VOICE_ACTION_FIX;
        const isTeach = voiceAction === VOICE_ACTION_TEACH;
        const isEdit  = voiceAction === VOICE_ACTION_EDIT;

        // Build the message to show in chat
        const displayMsg = isFix
            ? 'Fix my code and apply it to the editor.'
            : isTeach
            ? 'Teach me — what went wrong, why, and how to prevent it?'
            : isEdit
            ? `✏️ Edit: "${content}"`
            : content;

        addMessage({ role: 'user', content: displayMsg });
        isChattingRef.current = true;
        setIsChatting(true);
        addMessage({ role: 'assistant', content: '' });

        let fullReply = '';
        try {
            const state = useStore.getState();
            const freshMessages = state.messages;
            const chatMessages = freshMessages
                .slice(0, freshMessages.length - 1)
                .map(m => ({ role: m.role === 'system' ? 'user' : m.role, content: m.content }))
                .filter(m => m.content);

            // Choose the right system prompt for this voice action
            let personaPrompt = state.currentPersona?.systemPrompt || null;
            if (isFix)   personaPrompt = FIX_CODE_VOICE_PROMPT;
            if (isTeach) personaPrompt = TEACH_ME_VOICE_PROMPT;
            if (isEdit)  personaPrompt = EDIT_CODE_VOICE_PROMPT;

            const msgToSend = isFix
                ? `Fix this ${state.language} code:\n\`\`\`\n${state.code}\n\`\`\``
                : isTeach
                ? `My code has a bug. Teach me conversationally: what went wrong, why, and how to prevent it. Code:\n\`\`\`\n${state.code}\n\`\`\``
                : isEdit
                ? `Apply this edit to my code: "${content}"\n\nCurrent code:\n\`\`\`${state.language}\n${state.code}\n\`\`\``
                : content;

            for await (const delta of streamChatMessage({
                messages: [...chatMessages, { role: 'user', content: msgToSend }],
                code: state.code,
                language: state.language,
                socraticMode: false,
                personaPrompt,
            })) {
                fullReply += delta;
                updateLastMessage(fullReply);
            }
            if (!fullReply) updateLastMessage('*(No response)*');

            // Extract code block and apply to editor for fix OR edit
            if ((isFix || isEdit) && fullReply) {
                const codeMatch = fullReply.match(/```(?:\w+)?\n?([\s\S]+?)```/);
                if (codeMatch) {
                    const updatedCode = codeMatch[1].trim();
                    useStore.getState().setCode(updatedCode);
                    addMessage({ role: 'system', content: isEdit ? '✏️ Code updated in the editor!' : '✅ Fixed code applied to the editor!' });
                }
            }
        } catch (e) {
            updateLastMessage(`⚠️ ${e.message}`);
        }
        isChattingRef.current = false;
        setIsChatting(false);

        // Speak only the explanation (after the code block), then restart mic
        if (voiceModeRef.current) {
            setMicStatus('Speaking...');
            let textToSpeak = fullReply;
            if (isFix || isEdit) {
                const afterCode = fullReply.replace(/```[\s\S]*?```/g, '').trim();
                textToSpeak = afterCode || (isEdit ? 'Done, I applied your change to the editor.' : 'Done. I fixed the code and applied it to your editor.');
            }
            speak(textToSpeak, () => {
                if (voiceModeRef.current) {
                    setMicStatus('Listening...');
                    // Directly restart mic — more reliable than schedule after TTS
                    setTimeout(() => startVoiceListeningRef.current?.(), 300);
                }
            });
        } else if (!voiceModeRef.current) {
            // Voice mode was stopped mid-reply — nothing to restart
        }
    }, [addMessage, updateLastMessage, setIsChatting, scheduleVoiceRestart, speak]);

    useEffect(() => {
        sendMessageVoiceRef.current = sendMessageVoice;
    }, [sendMessageVoice]);

    // ── Toggle full voice conversation mode ───────────────────────────────
    const toggleVoiceMode = async () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
            addMessage({ role: 'system', content: 'Voice mode requires Chrome or Edge browser.' });
            return;
        }
        if (voiceModeRef.current) {
            stopVoiceMode();
            return;
        }

        voiceModeRef.current = true;
        setVoiceMode(true);
        setShowCmds(true);
        setTtsEnabled(true);
        clearVoiceRestartTimer();
        stopActiveRecognition();
        isSpeakingRef.current = false;
        window.speechSynthesis?.cancel();
        setMicStatus('Checking microphone...');
        setVoiceDebug({ heard: '', action: 'starting', error: '' });
        try {
            await ensureMicrophoneAccess();
        } catch (error) {
            voiceModeRef.current = false;
            setVoiceMode(false);
            setMicStatus('');
            setVoiceDebug({ heard: '', action: 'failed', error: error.message });
            addMessage({ role: 'system', content: `Voice mode could not start. ${error.message}` });
            return;
        }
        setMicStatus('Starting...');
        addMessage({
            role: 'system',
            content: 'Voice conversation mode is on. Speak naturally and I will listen, reply, and speak back. Try commands like "Explain the bug", "Fix my code", or "Go back". Say "Stop voice mode" to exit.'
        });
        startVoiceListeningRef.current?.();
    };

    const stopVoiceMode = (message = 'Voice conversation mode stopped.') => {
        voiceModeRef.current = false;
        setVoiceMode(false);
        clearVoiceRestartTimer();
        clearTimeout(silenceTimerRef.current);  // cancel pending debounce
        stopActiveRecognition();
        isSpeakingRef.current = false;
        window.speechSynthesis?.cancel();
        setMicStatus('');
        setVoiceDebug((prev) => ({ ...prev, action: 'stopped' }));
        addMessage({ role: 'system', content: message });
    };

    useEffect(() => {
        stopVoiceModeRef.current = stopVoiceMode;
    });

    // Standard single-utterance voice input (auto-submit)
    const toggleVoice = async () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
            addMessage({ role: 'system', content: 'Voice input requires Chrome or Edge browser.' });
            return;
        }
        if (isListening) {
            stopActiveRecognition();
            setIsListening(false);
            return;
        }

        try {
            await ensureMicrophoneAccess();
        } catch (error) {
            addMessage({ role: 'system', content: `Voice input could not start. ${error.message}` });
            return;
        }

        const recognition = new SR();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;
        recognition.onstart = () => setIsListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
            if (!transcript) return;
            setInput(transcript);
            setTimeout(() => {
                if (transcript) sendMessage(transcript);
            }, 250);
        };
        recognition.onend = () => setIsListening(false);
        recognition.onerror = (event) => {
            setIsListening(false);
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                addMessage({ role: 'system', content: 'Microphone permission was denied.' });
            }
        };

        recognitionRef.current = recognition;
        try {
            recognition.start();
            setIsListening(true);
        } catch (_) {
            setIsListening(false);
        }
    };

    // ── Voice command dispatch ─────────────────────────────────────────────
    const handleVoiceCommand = useCallback((action) => {
        const state = useStore.getState();
        const hist = state.codeHistory;
        const idx = state.historyIndex;
        switch (action) {
            case 'open_debug':
                setActiveSection('debug');
                setActivePanel('timeline');
                addMessage({ role: 'system', content: 'Opened Debug workspace.' });
                break;
            case 'open_simulation':
                setActiveSection('simulate');
                setActivePanel('simulation');
                addMessage({ role: 'system', content: 'Opened Simulation workspace.' });
                break;
            case 'open_quality':
                setActiveSection('quality');
                setActivePanel('quality');
                addMessage({ role: 'system', content: 'Opened Quality workspace.' });
                break;
            case 'open_intelligence':
                setActiveSection('intelligence');
                setActivePanel('analytics');
                addMessage({ role: 'system', content: 'Opened Intelligence workspace.' });
                break;
            case 'open_debate':
                setActiveSection('quality');
                setActivePanel('debate');
                addMessage({ role: 'system', content: 'Opened Debate panel.' });
                break;
            case 'open_shadow':
                setActiveSection('quality');
                setActivePanel('shadow');
                addMessage({ role: 'system', content: 'Opened Shadow panel.' });
                break;
            case 'open_oracle':
                setActiveSection('simulate');
                setActivePanel('oracle');
                addMessage({ role: 'system', content: 'Opened Oracle panel.' });
                break;
            case 'open_analytics':
                setActiveSection('intelligence');
                setActivePanel('analytics');
                addMessage({ role: 'system', content: 'Opened Analytics panel.' });
                break;
            case 'open_manager':
                setActiveSection('intelligence');
                setActivePanel('manager');
                addMessage({ role: 'system', content: 'Opened Manager panel.' });
                break;
            case 'open_interview':
                setActiveSection('intelligence');
                setActivePanel('interview');
                addMessage({ role: 'system', content: 'Opened Interview panel.' });
                break;
            case 'back': {
                if (hist.length === 0) {
                    addMessage({ role: 'system', content: 'No code history yet.' });
                    return;
                }
                const targetIdx = idx === -1 ? hist.length - 2 : idx - 1;
                if (targetIdx < 0) {
                    addMessage({ role: 'system', content: 'Already at the first snapshot.' });
                    return;
                }
                scrubToIndex(targetIdx);
                addMessage({ role: 'system', content: `Went back to snapshot ${targetIdx + 1} of ${hist.length}.` });
                break;
            }
            case 'forward': {
                if (idx === -1) {
                    addMessage({ role: 'system', content: 'Already at the latest version.' });
                    return;
                }
                const nextIdx = idx + 1;
                if (nextIdx >= hist.length) {
                    goLive();
                    addMessage({ role: 'system', content: 'Returned to live code.' });
                    return;
                }
                scrubToIndex(nextIdx);
                addMessage({ role: 'system', content: `Moved forward to snapshot ${nextIdx + 1} of ${hist.length}.` });
                break;
            }
            case 'play': {
                if (hist.length < 2) {
                    addMessage({ role: 'system', content: 'Need at least 2 snapshots to play.' });
                    return;
                }
                addMessage({ role: 'system', content: 'Playing code history animation...' });
                setIsPlaying(true);
                let i = 0;
                const playNext = () => {
                    if (i >= hist.length) {
                        useStore.getState().goLive();
                        useStore.getState().setIsPlaying(false);
                        return;
                    }
                    scrubToIndex(i++);
                    setTimeout(playNext, 1200);
                };
                playNext();
                break;
            }
            case 'live':
                goLive();
                addMessage({ role: 'system', content: 'Returned to live code.' });
                break;
            default:
                break;
        }
    }, [scrubToIndex, goLive, setIsPlaying, addMessage, setActivePanel, setActiveSection]);

    useEffect(() => {
        handleVoiceCommandRef.current = handleVoiceCommand;
    }, [handleVoiceCommand]);

    // ── Intent Watch ─────────────────────────────────────────────────────
    const toggleIntentWatch = () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { addMessage({ role: 'system', content: '⚠️ Intent Watch requires Chrome or Edge.' }); return; }

        if (intentWatchActiveRef.current) {
            intentWatchRef.current?.stop();
            clearInterval(intentCheckTimerRef.current);
            setIntentWatchActive(false);
            addMessage({ role: 'system', content: '🔕 Intent Watch stopped.' });
            return;
        }

        const r = new SR();
        r.continuous = true; r.interimResults = true; r.lang = 'en-US';
        r.onresult = (e) => {
            let interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) interim += e.results[i][0].transcript;
            lastTranscriptRef.current = interim;
            setLastVoiceTranscript(interim);
            const cmd = detectVoiceCommand(interim);
            if (cmd && cmd !== 'stop_voice' && cmd !== 'mute_tts') {
                handleVoiceCommand(cmd);
                r.stop();
                setTimeout(() => { if (intentWatchActiveRef.current) { try { r.start(); } catch (_) {} } }, 600);
            }
        };
        r.onerror = () => {};
        r.onend = () => { if (intentWatchActiveRef.current) { try { r.start(); } catch (_) {} } };
        intentWatchRef.current = r;
        r.start();
        setIntentWatchActive(true);

        intentCheckTimerRef.current = setInterval(() => {
            const { intent: ci, code: cc } = useStore.getState();
            const transcript = lastTranscriptRef.current.toLowerCase();
            if (!transcript || !ci) return;
            const intentWords = ci.toLowerCase().split(/\s+/).filter(w => w.length > 3);
            const codeWords = cc.toLowerCase();
            const conflicts = intentWords.filter(w => !codeWords.includes(w) && transcript.includes(w));
            if (conflicts.length > 0) addMessage({ role: 'system', content: `⚠️ **Intent drift detected!** You mentioned *"${conflicts[0]}"* but your code doesn't seem to reflect it.` });
        }, 10000);

        addMessage({ role: 'system', content: '🎯 **Intent Watch active!** Voice commands: *"go back"* · *"go forward"* · *"play"* · *"go live"*' });
    };

    // ── Standard send ─────────────────────────────────────────────────────
    const sendMessage = async (text) => {
        const content = (text || input).trim();
        if (!content || isChatting) return;
        setInput('');
        addMessage({ role: 'user', content });
        isChattingRef.current = true;
        setIsChatting(true);
        addMessage({ role: 'assistant', content: '' });

        let fullReply = '';
        try {
            const state = useStore.getState();
            const freshMessages = state.messages;
            const chatMessages = freshMessages
                .slice(0, freshMessages.length - 1)
                .map(m => ({ role: m.role === 'system' ? 'user' : m.role, content: m.content }))
                .filter(m => m.content);

            for await (const delta of streamChatMessage({
                messages: chatMessages,
                code: state.code,
                language: state.language,
                socraticMode: state.socraticMode,
                personaPrompt: state.currentPersona?.systemPrompt || null,
            })) {
                fullReply += delta;
                updateLastMessage(fullReply);
            }
            if (!fullReply) updateLastMessage('*(No response received — check backend connection)*');
        } catch (e) {
            updateLastMessage(`⚠️ Chat error: ${e.message}. Is the backend running on port 3001?`);
        }
        isChattingRef.current = false;
        setIsChatting(false);
    };

    return (
        <div className="chat-panel">
            {/* Header — Row 1: title + status */}
            <div className="chat-header-top">
                <div className="chat-title">
                    <span className="chat-dot"></span>
                    <span className="chat-title-text">
                        {currentPersona ? `${currentPersona.avatar} ${currentPersona.name}` : 'AI Debugging Mentor'}
                    </span>
                </div>
                <div className="chat-status-badges">
                    {voiceMode && <span className="badge-voice-mode">{micStatus || '🎙 Voice ON'}</span>}
                    {intentWatchActive && <span className="badge badge-warning" style={{ fontSize: 10 }}>🎯 Watch</span>}
                    {socraticMode && <span className="badge badge-violet" style={{ fontSize: 10 }}>🎓 Sc</span>}
                </div>
            </div>
            {/* Header — Row 2: controls */}
            <div className="chat-header-controls">
                <button
                    className={`btn btn-ghost btn-xs voice-mode-btn ${voiceMode ? 'active' : ''}`}
                    onClick={toggleVoiceMode}
                    title={voiceMode ? 'Stop voice conversation mode' : 'Start full voice conversation mode'}
                >
                    {voiceMode ? '🔴 Stop' : '🎙 Voice'}
                </button>
                {voiceMode && (
                    <button
                        className={`btn btn-ghost btn-xs ${!ttsEnabled ? 'tts-muted' : ''}`}
                        onClick={() => { setTtsEnabled(v => !v); window.speechSynthesis?.cancel(); }}
                        title={ttsEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                    >
                        {ttsEnabled ? '🔊' : '🔇'}
                    </button>
                )}
                <button
                    className="btn btn-ghost btn-xs"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                >
                    {soundEnabled ? '🔉' : '🔈'}
                </button>
                <PersonaSelector />
                <span className="badge badge-info" style={{ fontSize: 9 }}>AI Live</span>
                <button
                    className={`btn btn-ghost btn-xs socratic-toggle ${socraticMode ? 'active' : ''}`}
                    onClick={() => setSocraticMode(!socraticMode)}
                    title={socraticMode ? 'Switch to Normal mode' : 'Switch to Socratic mode'}
                >
                    {socraticMode ? '💬 Normal' : '🎓 Socratic'}
                </button>
            </div>

            {/* ── Premium Voice HUD ─────────────────────────────────────── */}
            {voiceMode && (
                <div className={`voice-hud voice-hud--${
                    micStatus.includes('Thinking') ? 'thinking' :
                    micStatus.includes('Speaking') ? 'speaking' : 'listening'
                }`}>
                    {/* Waveform */}
                    <div className="vh-waveform" aria-hidden>
                        {[1,2,3,4,5,6,7].map(n => (
                            <span key={n} className={`vh-bar vh-bar-${n}`} />
                        ))}
                    </div>

                    {/* Status + transcript */}
                    <div className="vh-center">
                        <span className="vh-state-label">
                            {micStatus.includes('Thinking') ? '🧠 Thinking…' :
                             micStatus.includes('Speaking') ? '🔊 Speaking…' :
                             '🎙️ Listening…'}
                        </span>
                        {voiceDebug.heard && (
                            <span className="vh-transcript">{voiceDebug.heard}</span>
                        )}
                        {voiceDebug.error && (
                            <span className="vh-error">⚠️ {voiceDebug.error}</span>
                        )}
                    </div>

                    {/* Controls */}
                    <div className="vh-controls">
                        <button
                            className="vh-btn"
                            onClick={() => setShowCmds(v => !v)}
                            title={showCmds ? 'Hide commands' : 'Show commands'}
                        >
                            {showCmds ? '▲' : '▼'}
                        </button>
                        <button
                            className="vh-btn vh-btn--mute"
                            onClick={() => { setTtsEnabled(v => !v); window.speechSynthesis?.cancel(); }}
                            title={ttsEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                        >
                            {ttsEnabled ? '🔊' : '🔇'}
                        </button>
                        <button
                            className="vh-btn vh-btn--stop"
                            onClick={() => stopVoiceMode()}
                            title="Stop voice mode"
                        >
                            ■
                        </button>
                    </div>
                </div>
            )}
            {voiceMode && showCmds && (
                <VoiceSuggestionsPanel onClose={() => setShowCmds(false)} />
            )}

            {/* Messages */}
            <div className="messages-area">
                {messages.map(msg => <Message key={msg.id} msg={msg} />)}
                {isChatting && (
                    <div className="typing-indicator">
                        <span></span><span></span><span></span>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Quick actions */}
            <div className="quick-actions">
                {QUICK_ACTIONS.map(a => (
                    <button
                        key={a.label}
                        className="quick-chip"
                        onClick={() => sendMessage(a.msg)}
                        disabled={isChatting}
                    >
                        {a.label}
                    </button>
                ))}
                <button className="quick-chip chip-special" onClick={async () => {
                    addMessage({ role: 'user', content: '🌍 Explain this to my manager in plain English.' });
                    setIsChatting(true);
                    addMessage({ role: 'assistant', content: '' });
                    try {
                        const state = useStore.getState();
                        const r = await explainToManager({ code: state.code, language: state.language, bugs: state.analysisResult?.bugs });
                        const md = `## 📋 Manager Summary\n\n**Risk Level:** ${r.riskLevel === 'HIGH' || r.riskLevel === 'CRITICAL' ? '🔴' : r.riskLevel === 'MEDIUM' ? '🟠' : '🟢'} ${r.riskLevel}\n\n${r.managerSummary}\n\n**Business Impact:** ${r.businessImpact}\n\n**What to do:** ${r.recommendation}\n\n⏱️ Estimated fix time: **${r.estimatedFixTime}**\n\n💡 *Analogy: ${r.analogy}*`;
                        updateLastMessage(md);
                    } catch (e) { updateLastMessage(`⚠️ ${e.message}`); }
                    setIsChatting(false);
                }} disabled={isChatting} title="Explain to Manager">🌍 Manager</button>
                <button className="quick-chip chip-emotion" onClick={async () => {
                    addMessage({ role: 'user', content: '🧠 Check my code mood.' });
                    setIsChatting(true);
                    addMessage({ role: 'assistant', content: '' });
                    try {
                        const state = useStore.getState();
                        const r = await detectEmotion({ code: state.code, language: state.language });
                        const emoji = r.emotion === 'calm' ? '😌' : r.emotion === 'focused' ? '🧐' : r.emotion === 'confused' ? '😕' : '😤';
                        const md = `## ${emoji} Developer Emotion Check\n\n**Mood:** ${r.emotion?.toUpperCase()} (Score: ${r.emotionScore}/100)\n\n${r.message}\n\n**Detected patterns:**\n${r.detected?.map(d => `- \`${d.type}\` at line ${d.line}: *${d.evidence}*`).join('\n') || '- No frustration patterns detected 🎉'}\n\n💪 **Tip:** ${r.encouragement}`;
                        updateLastMessage(md);
                    } catch (e) { updateLastMessage(`⚠️ ${e.message}`); }
                    setIsChatting(false);
                }} disabled={isChatting} title="Emotion Detector">🧠 Mood</button>

            </div>

            {/* Input row */}
            <div className="chat-input-row">
                <button
                    className={`mic-quick-btn ${isListening ? 'listening' : ''} ${voiceMode ? 'voice-mode-active' : ''}`}
                    onClick={voiceMode ? undefined : toggleVoice}
                    title={voiceMode ? 'Voice conversation active' : isListening ? 'Stop recording' : 'Quick voice input'}
                    disabled={voiceMode}
                    aria-label="Voice input"
                >
                    <span className="mq-icon">{voiceMode ? '🔴' : '🎙️'}</span>
                    {isListening && <span className="mq-ring" />}
                </button>
                <button
                    className={`btn btn-icon btn-ghost intent-btn ${intentWatchActive ? 'watching' : ''}`}
                    onClick={toggleIntentWatch}
                    title={intentWatchActive ? 'Stop Intent Watch' : 'Start Intent Watch + Voice Commands'}
                    disabled={voiceMode}
                >🎯</button>
                <input
                    className="input chat-input"
                    placeholder={voiceMode
                        ? (micStatus.includes('Thinking') ? '🧠 AI is thinking…'
                            : micStatus.includes('Speaking') ? '🔊 AI is speaking…'
                            : '🎙️ Speak now…')
                        : (socraticMode ? "Ask me — I'll guide you with questions..." : 'Ask me about your code...')}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    disabled={isChatting || voiceMode}
                />
                <button
                    className="btn btn-primary btn-sm send-btn"
                    onClick={() => sendMessage()}
                    disabled={!input.trim() || isChatting || voiceMode}
                >
                    {isChatting ? <span className="loading-spin">↻</span> : '➤'}
                </button>
            </div>

      <style>{`
        .chat-panel {
          height:100%;
          display:flex;
          flex-direction:column;
          background:
            linear-gradient(180deg, rgba(26, 45, 78, 0.64) 0%, rgba(14, 25, 45, 0.96) 100%);
          overflow:hidden;
        }
        /* Header row 1 - title */
        .chat-header-top {
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:12px 14px 6px;
          background:linear-gradient(180deg, rgba(92,225,230,0.08) 0%, rgba(255,123,114,0.03) 100%);
          flex-shrink:0;
          gap:6px;
          border-bottom:1px solid rgba(255,255,255,0.04);
        }
        .chat-title { display:flex; align-items:center; gap:6px; min-width:0; flex:1; overflow:hidden; }
        .chat-title-text { font-size:13px; font-weight:700; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; letter-spacing:0.01em; }
        .chat-dot { width:8px; height:8px; border-radius:50%; background:var(--accent-cyan); box-shadow:0 0 8px var(--accent-cyan); animation:pulse-glow 2s ease-in-out infinite; flex-shrink:0; }
        .chat-status-badges { display:flex; align-items:center; gap:4px; flex-shrink:0; }
        /* Header row 2 - controls */
        .chat-header-controls {
          display:flex;
          align-items:center;
          gap:4px;
          padding:6px 12px 10px;
          background:linear-gradient(180deg, rgba(92,225,230,0.05) 0%, rgba(255,123,114,0.02) 100%);
          border-bottom:1px solid var(--border-default);
          flex-shrink:0;
          flex-wrap:nowrap;
          overflow-x:auto;
          scrollbar-width:none;
        }
        .chat-header-controls::-webkit-scrollbar { display:none; }
        .btn-xs { min-height:32px; font-size:10.5px !important; padding:5px 9px !important; }
        .socratic-toggle { min-height:32px; font-size:10.5px !important; padding:5px 9px !important; }
        .socratic-toggle.active { color:var(--accent-violet) !important; border-color:rgba(255,123,114,0.35) !important; background:rgba(255,123,114,0.10) !important; }

        /* Voice mode badge in header */
        .badge-voice-mode {
          font-size:10px; font-weight:700; padding:2px 8px; border-radius:99px;
          background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.4);
          color:#f87171; animation:pulse-glow 1s ease-in-out infinite;
        }
        .voice-mode-btn.active { color:var(--accent-red) !important; border-color:rgba(239,68,68,0.4) !important; background:rgba(239,68,68,0.1) !important; }
        .tts-muted { opacity:0.6; }

        /* ══════════════════════════════════════════════
           PREMIUM VOICE HUD
        ══════════════════════════════════════════════ */
        .voice-hud {
          display:flex;
          align-items:center;
          gap:10px;
          padding:8px 14px;
          flex-shrink:0;
          position:relative;
          overflow:hidden;
          border-bottom:1px solid;
          transition: background 0.4s ease, border-color 0.4s ease;
        }
        /* State: listening (green) */
        .voice-hud--listening {
          background: linear-gradient(90deg, rgba(52,211,153,0.10) 0%, rgba(14,25,45,0.0) 100%);
          border-color: rgba(52,211,153,0.22);
        }
        /* State: thinking (amber) */
        .voice-hud--thinking {
          background: linear-gradient(90deg, rgba(245,158,11,0.12) 0%, rgba(14,25,45,0.0) 100%);
          border-color: rgba(245,158,11,0.25);
        }
        /* State: speaking (blue) */
        .voice-hud--speaking {
          background: linear-gradient(90deg, rgba(96,165,250,0.12) 0%, rgba(14,25,45,0.0) 100%);
          border-color: rgba(96,165,250,0.25);
        }

        /* Animated waveform bars */
        .vh-waveform {
          display:flex;
          align-items:center;
          gap:2px;
          flex-shrink:0;
          height:24px;
        }
        .vh-bar {
          display:block;
          width:3px;
          border-radius:99px;
          transition: background 0.4s ease;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
        }
        /* listening = green bars */
        .voice-hud--listening .vh-bar  { background:#34d399; }
        /* thinking  = amber bars */
        .voice-hud--thinking  .vh-bar  { background:#f59e0b; }
        /* speaking  = blue bars */
        .voice-hud--speaking  .vh-bar  { background:#60a5fa; }

        /* Different heights + animation delays for natural wave */
        .vh-bar-1 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.0s; }
        .vh-bar-2 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.13s; }
        .vh-bar-3 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.26s; }
        .vh-bar-4 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.39s; }
        .vh-bar-5 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.52s; }
        .vh-bar-6 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.65s; }
        .vh-bar-7 { animation: vhbar 0.9s ease-in-out infinite; animation-delay:0.78s; }

        /* Pause bars when thinking (spinner instead) */
        .voice-hud--thinking .vh-bar { animation-play-state: paused; height:4px !important; opacity:0.5; }

        @keyframes vhbar {
          0%, 100% { height: 4px;  opacity:0.45; }
          50%       { height: 22px; opacity:1;    }
        }

        /* Center content */
        .vh-center {
          display:flex;
          flex-direction:column;
          flex:1;
          min-width:0;
          gap:1px;
        }
        .vh-state-label {
          font-size:11.5px;
          font-weight:700;
          letter-spacing:0.02em;
          transition: color 0.4s ease;
        }
        .voice-hud--listening .vh-state-label { color:#34d399; }
        .voice-hud--thinking  .vh-state-label { color:#f59e0b; }
        .voice-hud--speaking  .vh-state-label { color:#60a5fa; }
        .vh-transcript {
          font-size:10.5px;
          color:var(--text-secondary);
          font-style:italic;
          white-space:nowrap;
          overflow:hidden;
          text-overflow:ellipsis;
          max-width:100%;
          opacity:0.85;
        }
        .vh-error { font-size:10px; color:#f59e0b; }

        /* HUD control buttons */
        .vh-controls {
          display:flex;
          align-items:center;
          gap:4px;
          flex-shrink:0;
        }
        .vh-btn {
          width:26px; height:26px;
          border-radius:8px;
          border:1px solid rgba(255,255,255,0.10);
          background:rgba(255,255,255,0.05);
          color:var(--text-muted);
          font-size:11px;
          cursor:pointer;
          display:flex; align-items:center; justify-content:center;
          transition:all 0.15s;
          flex-shrink:0;
        }
        .vh-btn:hover { background:rgba(255,255,255,0.12); color:var(--text-primary); transform:scale(1.08); }
        .vh-btn--mute { font-size:13px; }
        .vh-btn--stop {
          width:26px; height:26px;
          background:rgba(239,68,68,0.12);
          border-color:rgba(239,68,68,0.28);
          color:#f87171;
          font-size:10px;
        }
        .vh-btn--stop:hover { background:rgba(239,68,68,0.22); color:#fca5a5; }

        /* ══════════════════════════════════════════════
           VOICE COMMAND DRAWER (premium grouped)
        ══════════════════════════════════════════════ */
        .voice-suggestions-panel {
          background: rgba(10, 18, 34, 0.92);
          border-bottom: 1px solid rgba(255,255,255,0.07);
          padding: 8px 12px 10px;
          flex-shrink: 0;
          animation: vsSlideDown 0.18s ease both;
        }
        @keyframes vsSlideDown {
          from { opacity:0; transform:translateY(-6px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .vsp-header {
          display:flex; align-items:center; justify-content:space-between;
          margin-bottom:7px;
        }
        .vsp-header-text {
          font-size:10.5px; font-weight:700;
          color:var(--accent-cyan); letter-spacing:0.04em;
          text-transform:uppercase;
        }
        .vsp-close {
          background:none; border:none; color:var(--text-muted);
          cursor:pointer; font-size:15px; line-height:1;
          padding:0 3px; border-radius:4px; transition:all 0.12s;
        }
        .vsp-close:hover { color:var(--accent-cyan); background:rgba(92,225,230,0.10); }
        /* Groups row — horizontal scroll */
        .vsp-groups-strip {
          display:flex;
          gap:10px;
          overflow-x:auto;
          overflow-y:hidden;
          scrollbar-width:none;
          padding-bottom:2px;
        }
        .vsp-groups-strip::-webkit-scrollbar { display:none; }
        .vsp-group {
          display:flex;
          flex-direction:column;
          gap:4px;
          flex-shrink:0;
        }
        .vsp-group-label {
          font-size:9px;
          font-weight:700;
          text-transform:uppercase;
          letter-spacing:0.08em;
          opacity:0.9;
        }
        .vsp-group-chips {
          display:flex;
          flex-direction:column;
          gap:3px;
        }
        .vsp-chip {
          display:flex;
          align-items:center;
          gap:5px;
          padding:3px 10px 3px 7px;
          background:rgba(255,255,255,0.04);
          border:1px solid rgba(255,255,255,0.07);
          border-left: 2px solid var(--chip-color, rgba(92,225,230,0.4));
          border-radius:6px;
          white-space:nowrap;
          cursor:default;
          transition:background 0.12s, transform 0.12s;
        }
        .vsp-chip:hover {
          background:rgba(255,255,255,0.08);
          transform:translateX(2px);
        }
        .vsp-icon { font-size:11px; width:14px; text-align:center; flex-shrink:0; }
        .vsp-say  { font-size:10px; color:var(--text-secondary); font-style:italic; font-weight:600; }

        /* Messages */
        .messages-area {
          flex:1;
          overflow-y:auto;
          padding:18px 16px;
          display:flex;
          flex-direction:column;
          gap:14px;
          scroll-behavior:smooth;
          background:
            radial-gradient(circle at top, rgba(92,225,230,0.10), transparent 24%),
            radial-gradient(circle at bottom right, rgba(255,123,114,0.08), transparent 26%),
            transparent;
        }
        .message-row { display:flex; gap:8px; align-items:flex-start; animation:fadeInUp 0.2s ease both; }
        .message-row.user { flex-direction:row-reverse; }
        .msg-avatar { width:30px; height:30px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:14px; flex-shrink:0; }
        .msg-avatar.ai { background:var(--grad-primary); color:#08111f; box-shadow:var(--shadow-glow); }
        .msg-avatar.user { background:rgba(92,225,230,0.12); border:1px solid rgba(92,225,230,0.22); color:var(--accent-cyan); }
        .msg-avatar.sys { background:rgba(255,209,102,0.12); border:1px solid rgba(255,209,102,0.22); color:var(--accent-amber); }
        .msg-bubble {
          max-width:80%;
          padding:11px 14px;
          border-radius:16px;
          font-size:13px;
          line-height:1.55;
          position:relative;
          box-shadow:var(--shadow-sm);
        }
        .msg-bubble.assistant {
          background:linear-gradient(180deg, rgba(21, 38, 67, 0.96) 0%, rgba(12, 22, 40, 0.98) 100%);
          border:1px solid var(--border-default);
          border-top-left-radius:6px;
        }
        .msg-bubble.user {
          background:linear-gradient(135deg, rgba(92,225,230,0.18) 0%, rgba(255,123,114,0.14) 100%);
          border:1px solid rgba(92,225,230,0.18);
          border-top-right-radius:6px;
        }
        .msg-bubble.system { background:rgba(255,209,102,0.08); border:1px solid rgba(255,209,102,0.16); border-radius:var(--radius-md); }
        .msg-text { color:var(--text-primary); white-space:pre-wrap; word-break:break-word; }
        .md-content { color:var(--text-secondary); word-break:break-word; }
        .md-content p { margin:0 0 6px; } .md-content p:last-child { margin:0; }
        .md-content code { background:rgba(0,0,0,0.3); padding:1px 5px; border-radius:3px; font-family:var(--font-mono); font-size:12px; color:var(--accent-cyan); }
        .md-content pre { background:rgba(0,0,0,0.4); border-radius:6px; padding:10px; overflow-x:auto; }
        .md-content pre code { background:none; padding:0; color:var(--text-primary); }
        .md-content ul,ol { padding-left:18px; margin:4px 0; } .md-content li { margin:2px 0; }
        .md-content h1,.md-content h2,.md-content h3 { color:var(--text-primary); margin:8px 0 4px; }
        .msg-time { font-size:10px; color:var(--text-muted); margin-top:4px; text-align:right; }
        .typing-indicator { display:flex; gap:4px; align-items:center; padding:8px 16px; }
        .typing-indicator span { width:7px; height:7px; border-radius:50%; background:var(--accent-cyan); animation:bounce 1.2s infinite; }
        .typing-indicator span:nth-child(2) { animation-delay:0.2s; }
        .typing-indicator span:nth-child(3) { animation-delay:0.4s; }
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
        .quick-actions { display:flex; gap:6px; flex-wrap:wrap; align-items:center; padding:10px 12px; border-top:1px solid var(--border-default); background:rgba(255,255,255,0.03); flex-shrink:0; }
        .quick-chip {
          min-height:30px;
          padding:5px 10px;
          background:rgba(255,255,255,0.045);
          border:1px solid var(--border-default);
          border-radius:99px;
          font-size:11px;
          color:var(--text-secondary);
          cursor:pointer;
          transition:all var(--trans-fast);
          white-space:nowrap;
        }
        .quick-chip:hover:not(:disabled) { background:rgba(92,225,230,0.10); border-color:var(--border-accent); color:var(--accent-cyan); }
        .quick-chip:disabled { opacity:0.5; cursor:not-allowed; }
        .chip-special { color:var(--accent-green) !important; border-color:rgba(94,230,168,0.28) !important; }
        .chip-special:hover:not(:disabled) { background:rgba(94,230,168,0.10) !important; }
        .chip-emotion { color:var(--accent-pink) !important; border-color:rgba(255,142,207,0.24) !important; }
        .chip-emotion:hover:not(:disabled) { background:rgba(255,142,207,0.10) !important; }
        .chat-input-row {
          display:flex;
          gap:6px;
          align-items:center;
          padding:12px;
          border-top:1px solid var(--border-default);
          background:linear-gradient(180deg, rgba(92,225,230,0.04) 0%, rgba(255,123,114,0.04) 100%);
          flex-shrink:0;
        }
        .chat-input { flex:1; }
        /* Premium mic quick button */
        .mic-quick-btn {
          position:relative;
          width:36px; height:36px;
          border-radius:50%;
          border:1.5px solid rgba(92,225,230,0.22);
          background:rgba(92,225,230,0.06);
          color:var(--accent-cyan);
          font-size:15px;
          cursor:pointer;
          display:flex; align-items:center; justify-content:center;
          transition:all 0.18s;
          flex-shrink:0;
        }
        .mic-quick-btn:hover:not(:disabled) {
          background:rgba(92,225,230,0.14);
          border-color:rgba(92,225,230,0.4);
          transform:scale(1.08);
        }
        .mic-quick-btn.listening {
          border-color:rgba(239,68,68,0.6) !important;
          background:rgba(239,68,68,0.12) !important;
          animation:pulse-glow 1s ease-in-out infinite;
        }
        .mic-quick-btn.voice-mode-active {
          border-color:rgba(239,68,68,0.5);
          background:rgba(239,68,68,0.08);
          opacity:0.6;
          cursor:not-allowed;
        }
        .mq-icon { position:relative; z-index:1; line-height:1; }
        /* Ripple ring on active listening */
        .mq-ring {
          position:absolute;
          inset:-4px;
          border-radius:50%;
          border:2px solid rgba(239,68,68,0.5);
          animation:mqRipple 1.4s ease-out infinite;
        }
        @keyframes mqRipple {
          0%   { transform:scale(0.85); opacity:1; }
          100% { transform:scale(1.6);  opacity:0; }
        }
        .intent-btn.watching { color:var(--accent-cyan) !important; border-color:rgba(92,225,230,0.4) !important; animation:pulse-glow 1s ease-in-out infinite; }
        .send-btn { min-width:44px; }
      `}</style>
        </div>
    );
}







