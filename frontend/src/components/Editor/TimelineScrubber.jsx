import React, { useState, useEffect, useRef } from 'react';
import useStore from '../../store/useStore';

export default function TimelineScrubber() {
    const { codeHistory, historyIndex, scrubToIndex, goLive, isPlaying, setIsPlaying } = useStore();
    const [playSpeed, setPlaySpeed] = useState(1200); // ms per step
    const playTimerRef = useRef(null);

    const isLive = historyIndex === -1;

    // Play animation
    const startPlay = () => {
        if (codeHistory.length === 0) return;
        setIsPlaying(true);
        let i = 0;
        const stepPlay = () => {
            if (i >= codeHistory.length) {
                goLive();
                setIsPlaying(false);
                return;
            }
            scrubToIndex(i);
            i++;
            playTimerRef.current = setTimeout(stepPlay, playSpeed);
        };
        playTimerRef.current = setTimeout(stepPlay, 0);
    };

    const stopPlay = () => {
        clearTimeout(playTimerRef.current);
        setIsPlaying(false);
    };

    useEffect(() => () => clearTimeout(playTimerRef.current), []);

    if (codeHistory.length < 2) return null;

    const displayIndex = isLive ? codeHistory.length - 1 : historyIndex;

    return (
        <div className="timeline-scrubber">
            {/* Controls row */}
            <div className="scrubber-controls">
                <button
                    className="scr-btn"
                    onClick={() => scrubToIndex(0)}
                    title="Jump to first snapshot"
                    disabled={isPlaying || historyIndex === 0}
                >⏮</button>

                <button
                    className="scr-btn"
                    onClick={() => scrubToIndex((isLive ? codeHistory.length - 1 : historyIndex) - 1)}
                    title="Previous snapshot"
                    disabled={isPlaying || (!isLive && historyIndex <= 0)}
                >◀</button>

                {isPlaying ? (
                    <button className="scr-btn scr-play active" onClick={stopPlay} title="Stop playback">⏹</button>
                ) : (
                    <button className="scr-btn scr-play" onClick={startPlay} title="Play through history" disabled={codeHistory.length < 2}>▶</button>
                )}

                <button
                    className="scr-btn"
                    onClick={() => {
                        const next = (isLive ? codeHistory.length - 1 : historyIndex) + 1;
                        if (next >= codeHistory.length) goLive();
                        else scrubToIndex(next);
                    }}
                    title="Next snapshot"
                    disabled={isPlaying || isLive}
                >▶|</button>

                {/* Speed selector */}
                <select
                    className="speed-select"
                    value={playSpeed}
                    onChange={e => setPlaySpeed(Number(e.target.value))}
                    disabled={isPlaying}
                    title="Playback speed"
                >
                    <option value={2000}>🐢 Slow</option>
                    <option value={1200}>▶ Normal</option>
                    <option value={600}>⚡ Fast</option>
                </select>

                <div className="scrubber-label">
                    {isLive
                        ? <span className="live-dot">🔴 LIVE</span>
                        : <span>Snapshot {historyIndex + 1} / {codeHistory.length}</span>
                    }
                    {!isLive && codeHistory[historyIndex] && (
                        <span className="snap-time">{new Date(codeHistory[historyIndex].timestamp).toLocaleTimeString()}</span>
                    )}
                </div>

                {!isLive && (
                    <button className="scr-btn live-btn" onClick={goLive} title="Return to live code">🔴 Live</button>
                )}
            </div>

            {/* Dots scrubber track */}
            <div className="scrubber-track">
                {codeHistory.map((snap, i) => (
                    <button
                        key={i}
                        className={`scrubber-dot ${i === displayIndex ? 'active' : ''} ${isPlaying && i === historyIndex ? 'playing' : ''}`}
                        onClick={() => !isPlaying && scrubToIndex(i)}
                        title={`Snapshot ${i + 1}: ${new Date(snap.timestamp).toLocaleTimeString()}`}
                        disabled={isPlaying}
                    />
                ))}
                {/* Live endpoint */}
                <button
                    className={`scrubber-dot live-marker ${isLive ? 'active' : ''}`}
                    onClick={() => !isPlaying && goLive()}
                    title="Live (current code)"
                    disabled={isPlaying}
                />
            </div>

            <style>{`
        .timeline-scrubber {
          background: rgba(0,0,0,0.3);
          border-top: 1px solid var(--border-default);
          padding: 6px 12px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .scrubber-controls {
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .scr-btn {
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          padding: 3px 7px;
          font-size: 12px;
          cursor: pointer;
          transition: all var(--trans-fast);
          line-height: 1;
        }
        .scr-btn:hover:not(:disabled) { background: rgba(0,212,255,0.1); color: var(--accent-cyan); border-color: var(--border-accent); }
        .scr-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .scr-play { font-size: 14px; padding: 3px 9px; }
        .scr-play.active { color: var(--accent-cyan) !important; border-color: var(--accent-cyan) !important; animation: pulse-glow 1s ease-in-out infinite; }
        .live-btn { font-size: 10px; margin-left: 4px; }
        .speed-select {
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 10px;
          padding: 2px 5px;
          cursor: pointer;
          outline: none;
        }
        .speed-select option { background: var(--bg-card); }
        .scrubber-label {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 10.5px;
          color: var(--text-muted);
          margin-left: 6px;
          flex: 1;
        }
        .live-dot { color: #ef4444; font-weight: 700; font-size: 10px; letter-spacing: 0.04em; }
        .snap-time { color: var(--text-muted); font-family: var(--font-mono); }
        .scrubber-track {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 2px 2px;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .scrubber-track::-webkit-scrollbar { display: none; }
        .scrubber-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
          background: rgba(255,255,255,0.15);
          border: 1px solid rgba(255,255,255,0.2);
          cursor: pointer;
          flex-shrink: 0;
          transition: all var(--trans-fast);
          padding: 0;
        }
        .scrubber-dot:hover:not(:disabled) { background: var(--accent-cyan); transform: scale(1.3); }
        .scrubber-dot.active { background: var(--accent-cyan); box-shadow: 0 0 6px var(--accent-cyan); transform: scale(1.4); }
        .scrubber-dot.playing { animation: pulse-glow 0.6s ease-in-out infinite; }
        .scrubber-dot.live-marker { background: rgba(239,68,68,0.3); border-color: rgba(239,68,68,0.5); }
        .scrubber-dot.live-marker.active { background: #ef4444; box-shadow: 0 0 6px #ef4444; }
      `}</style>
        </div>
    );
}
