/**
 * SoundEngine.js — Web Audio API sound effects for bug detection
 * Each bug type gets a unique procedurally-generated sound.
 * No external dependencies required.
 */

let audioCtx = null;

function getCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume on user gesture if suspended
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playTone({ frequency = 440, type = 'sine', duration = 0.3, volume = 0.12, attack = 0.01, decay = 0.1, detune = 0 }) {
    try {
        const ctx = getCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        if (detune) osc.detune.setValueAtTime(detune, ctx.currentTime);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + attack);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration + 0.05);
    } catch (_) {}
}

function playGlass() {
    // Glass break — descending random clicks
    try {
        const ctx = getCtx();
        for (let i = 0; i < 8; i++) {
            setTimeout(() => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1800 + Math.random() * 800, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(200 + Math.random() * 200, ctx.currentTime + 0.15);
                gain.gain.setValueAtTime(0.08 + Math.random() * 0.05, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.15);
            }, i * 30);
        }
    } catch (_) {}
}

function playAlarm() {
    // Security alarm — wailing sine wave
    try {
        const ctx = getCtx();
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        lfo.frequency.setValueAtTime(6, ctx.currentTime);
        lfoGain.gain.setValueAtTime(150, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
        lfo.start(); osc.start();
        lfo.stop(ctx.currentTime + 1.2);
        osc.stop(ctx.currentTime + 1.2);
    } catch (_) {}
}

function playDing() {
    // Single clean ding — off-by-one
    playTone({ frequency: 1318, type: 'sine', duration: 0.8, volume: 0.08, attack: 0.005, decay: 0.5 });
}

function playBuzz() {
    // Low rumble — loop/hang
    playTone({ frequency: 80, type: 'sawtooth', duration: 0.6, volume: 0.15, attack: 0.05 });
    setTimeout(() => playTone({ frequency: 85, type: 'sawtooth', duration: 0.6, volume: 0.1, attack: 0.05 }), 100);
}

function playSuccess() {
    // Victory chime — analysis done with no bugs
    [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => playTone({ frequency: freq, type: 'sine', duration: 0.3, volume: 0.07, attack: 0.01 }), i * 100);
    });
}

function playLevelUp() {
    // RPG level up fanfare
    [392, 523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => playTone({ frequency: freq, type: 'triangle', duration: 0.25, volume: 0.1, attack: 0.01 }), i * 80);
    });
}

function playBadge() {
    // Badge earned — two quick ascending notes
    playTone({ frequency: 880, type: 'sine', duration: 0.15, volume: 0.1, attack: 0.005 });
    setTimeout(() => playTone({ frequency: 1174, type: 'sine', duration: 0.3, volume: 0.1, attack: 0.005 }), 150);
}

const BUG_SOUNDS = {
    'NULL_REFERENCE': playGlass,
    'NULL_POINTER': playGlass,
    'LOOP_CONDITION_FAILURE': playBuzz,
    'INFINITE_LOOP': playBuzz,
    'OFF_BY_ONE_ERROR': playDing,
    'OFF_BY_ONE': playDing,
    'SECURITY': playAlarm,
    'INJECTION': playAlarm,
    'ASSIGNMENT_IN_CONDITION': () => playTone({ frequency: 440, type: 'square', duration: 0.2, volume: 0.08 }),
    'EMPTY_CATCH_BLOCK': () => playTone({ frequency: 220, type: 'triangle', duration: 0.5, volume: 0.06 }),
    'default': () => playTone({ frequency: 330, type: 'sine', duration: 0.25, volume: 0.08 }),
};

export const SoundEngine = {
    playBugDetected(bugType = 'default') {
        const key = Object.keys(BUG_SOUNDS).find(k => bugType?.toUpperCase().includes(k)) || 'default';
        BUG_SOUNDS[key]?.();
    },
    playAnalysisComplete() { playSuccess(); },
    playLevelUp() { playLevelUp(); },
    playBadge() { playBadge(); },
    playVoiceCommand() { playDing(); },
    playObituaryAppear() {
        playTone({ frequency: 196, type: 'sine', duration: 1.5, volume: 0.06, attack: 0.3 }); // solemn low tone
    },
};
