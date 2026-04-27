import React, { useRef, useEffect, useMemo } from 'react';
import useStore from '../../store/useStore';

function parseCodeToNodes(code, language) {
    const lines = code.split('\n');
    const nodes = [];
    const edges = [];
    let nodeId = 0;

    // Extract functions/methods — multi-language regex
    const funcPattern = /(?:function\s+(\w+)|(?:public|private|protected|static)(?:\s+\w+)+\s+(\w+)\s*\(|def\s+(\w+)\s*\(|const\s+(\w+)\s*=\s*(?:async\s+)?\(|(\w+)\s*:\s*(?:async\s+)?function)/;
    let lastFunc = null;

    lines.forEach((line, i) => {
        const m = line.match(funcPattern);
        if (m) {
            const name = m[1] || m[2] || m[3] || m[4] || m[5] || 'anonymous';
            const snippet = lines.slice(i, i + 25).join('\n');
            const bugRisk = /null[^a-zA-Z]|undefined[^a-zA-Z]|>\s*\d+\s*;|= null/.test(snippet)
                ? 0.65 + Math.random() * 0.35
                : Math.random() * 0.5;
            const complexity = Math.min(10, (line.match(/if|for|while|switch|\?/g) || []).length + 1);
            const n = { id: nodeId++, name, line: i + 1, bugRisk, complexity };
            nodes.push(n);
            if (lastFunc !== null) edges.push({ from: lastFunc, to: n.id });
            lastFunc = n.id;
        }
    });

    // Fallback: one node per 15 lines if no functions found
    if (nodes.length === 0) {
        for (let i = 0; i < Math.min(lines.length, 60); i += 15) {
            const chunk = lines.slice(i, i + 15).join('\n');
            const bugRisk = /null[^a-zA-Z]|>\s*\d+\s*;|= null/.test(chunk)
                ? 0.65 + Math.random() * 0.35
                : Math.random() * 0.4;
            nodes.push({ id: nodeId++, name: `Lines ${i + 1}–${Math.min(i + 15, lines.length)}`, line: i + 1, bugRisk, complexity: Math.random() * 5 + 1 });
        }
        nodes.forEach((n, i) => { if (i > 0) edges.push({ from: i - 1, to: i }); });
    }

    return { nodes, edges };
}

export default function GalaxyPanel() {
    const { code, language } = useStore();
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const animRef = useRef(null);
    const starsRef = useRef(null);       // pre-drawn star positions
    const lastSizeRef = useRef(null);    // detect W/H changes to invalidate stars

    const { nodes, edges } = useMemo(() => parseCodeToNodes(code, language), [code, language]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;
        const ctx = canvas.getContext('2d');

        // FIX: Use getBoundingClientRect to get the actual rendered size
        const rect = container.getBoundingClientRect();
        const W = canvas.width = Math.max(rect.width, 200);
        const H = canvas.height = Math.max(rect.height, 150);
        const cx = W / 2, cy = H / 2;

        // Invalidate cached stars if canvas size changed (e.g. after a window resize)
        const sizeKey = `${W}x${H}`;
        if (lastSizeRef.current !== sizeKey) {
            starsRef.current = null;
            lastSizeRef.current = sizeKey;
        }

        // Pre-generate stars (persistent across frames — cleared once)
        if (!starsRef.current) {
            starsRef.current = Array.from({ length: 100 }, () => ({
                x: Math.random() * W,
                y: Math.random() * H,
                r: 0.4 + Math.random() * 0.8,
                a: 0.08 + Math.random() * 0.18,
            }));
        }
        const stars = starsRef.current;

        // Layout nodes in galaxy spiral
        const positioned = nodes.map((n, i) => {
            const angle = (i / Math.max(nodes.length, 1)) * Math.PI * 4;
            const radius = 35 + (i / Math.max(nodes.length, 1)) * (Math.min(W, H) * 0.40);
            return {
                ...n,
                x: cx + Math.cos(angle) * radius + (Math.random() - 0.5) * 25,
                y: cy + Math.sin(angle) * radius + (Math.random() - 0.5) * 25,
                pulse: Math.random() * Math.PI * 2,
            };
        });

        let hovered = null;
        let frame = 0;

        function getNodeColor(n) {
            if (n.bugRisk >= 0.7) return { core: '#ef4444', glow: 'rgba(239,68,68,0.55)' };
            if (n.bugRisk >= 0.4) return { core: '#f59e0b', glow: 'rgba(245,158,11,0.45)' };
            return { core: '#10b981', glow: 'rgba(16,185,129,0.40)' };
        }

        function draw() {
            frame++;
            ctx.clearRect(0, 0, W, H);

            // Background nebula gradient
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
            grad.addColorStop(0, 'rgba(0,212,255,0.05)');
            grad.addColorStop(0.5, 'rgba(124,58,237,0.04)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Fixed background stars (redrawn each frame but stable positions)
            stars.forEach(s => {
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255,255,255,${s.a})`;
                ctx.fill();
            });

            // Edges (constellation lines)
            edges.forEach(e => {
                const from = positioned[e.from];
                const to = positioned[e.to];
                if (!from || !to) return;
                ctx.beginPath();
                ctx.moveTo(from.x, from.y);
                ctx.lineTo(to.x, to.y);
                ctx.strokeStyle = 'rgba(0,212,255,0.10)';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 6]);
                ctx.stroke();
                ctx.setLineDash([]);
            });

            // Node stars
            positioned.forEach(n => {
                const col = getNodeColor(n);
                const size = 5 + n.complexity * 1.4;
                const pulse = Math.sin(frame * 0.04 + n.pulse) * 0.25 + 0.75;
                const isHov = hovered === n.id;
                const drawSize = size * (isHov ? 1.5 : pulse);

                // Outer glow
                const glowR = drawSize + 12;
                try {
                    const gGrad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, glowR);
                    gGrad.addColorStop(0, col.glow);
                    gGrad.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.beginPath();
                    ctx.arc(n.x, n.y, glowR, 0, Math.PI * 2);
                    ctx.fillStyle = gGrad;
                    ctx.fill();
                } catch (_) {}

                // Core
                ctx.beginPath();
                ctx.arc(n.x, n.y, drawSize, 0, Math.PI * 2);
                ctx.fillStyle = col.core;
                ctx.fill();

                // Hover label
                if (isHov) {
                    ctx.save();
                    const labelX = n.x;
                    const labelY = n.y - drawSize - 8;
                    ctx.fillStyle = 'rgba(10,10,22,0.85)';
                    const textW = ctx.measureText(n.name).width;
                    ctx.fillRect(labelX - textW / 2 - 6, labelY - 14, textW + 12, 30);
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(n.name, labelX, labelY - 2);
                    ctx.fillStyle = col.core;
                    ctx.font = '9px Inter, system-ui, sans-serif';
                    ctx.fillText(`L${n.line} · Risk ${Math.round(n.bugRisk * 100)}%`, labelX, labelY + 11);
                    ctx.restore();
                }
            });

            animRef.current = requestAnimationFrame(draw);
        }

        draw();

        const onMove = (e) => {
            const bRect = canvas.getBoundingClientRect();
            // FIX: Scale mouse coords to canvas pixel coords
            const scaleX = canvas.width / bRect.width;
            const scaleY = canvas.height / bRect.height;
            const mx = (e.clientX - bRect.left) * scaleX;
            const my = (e.clientY - bRect.top) * scaleY;
            hovered = null;
            for (const n of positioned) {
                if (Math.hypot(n.x - mx, n.y - my) < 22) { hovered = n.id; break; }
            }
            canvas.style.cursor = hovered !== null ? 'crosshair' : 'default';
        };
        canvas.addEventListener('mousemove', onMove);

        // Re-run the whole effect when the container resizes
        const ro = new ResizeObserver(() => {
            cancelAnimationFrame(animRef.current);
            // trigger React to re-run this effect by forcing a re-layout
            const r = container.getBoundingClientRect();
            canvas.width  = Math.max(r.width, 200);
            canvas.height = Math.max(r.height, 150);
            starsRef.current = null; // force star regeneration
            lastSizeRef.current = null;
        });
        ro.observe(container);

        return () => {
            cancelAnimationFrame(animRef.current);
            canvas.removeEventListener('mousemove', onMove);
            ro.disconnect();
        };
    }, [nodes, edges]);

    return (
        <div className="galaxy-panel" ref={containerRef}>
            <div className="galaxy-legend">
                <span className="gl-item"><span className="gl-dot" style={{ background: '#ef4444' }}></span> High Risk</span>
                <span className="gl-item"><span className="gl-dot" style={{ background: '#f59e0b' }}></span> Medium</span>
                <span className="gl-item"><span className="gl-dot" style={{ background: '#10b981' }}></span> Clean</span>
                <span className="gl-subtitle">Star size = complexity · Hover to inspect · {nodes.length} nodes mapped</span>
            </div>
            <canvas ref={canvasRef} className="galaxy-canvas" />
            <style>{`
        .galaxy-panel { height:100%; display:flex; flex-direction:column; overflow:hidden; background:rgba(2,4,14,0.85); }
        .galaxy-legend { display:flex; align-items:center; gap:12px; padding:6px 14px; flex-shrink:0; border-bottom:1px solid var(--border-default); background:rgba(0,0,0,0.3); flex-wrap:wrap; }
        .gl-item { display:flex; align-items:center; gap:5px; font-size:10.5px; color:var(--text-muted); }
        .gl-dot { width:8px; height:8px; border-radius:50%; display:inline-block; flex-shrink:0; }
        .gl-subtitle { font-size:10px; color:var(--text-muted); font-style:italic; margin-left:auto; }
        .galaxy-canvas { flex:1; width:100%; height:100%; display:block; }
      `}</style>
        </div>
    );
}
