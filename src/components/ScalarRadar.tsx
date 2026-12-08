import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GridNode, ThreatItem } from './ThreatDefenseDashboard';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';
import { Radio, Crosshair, ZoomIn, ZoomOut, Volume2, VolumeX, Shield, AlertTriangle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ScalarRadarProps {
  nodes: GridNode[];
  threats: ThreatItem[];
  selectedId: string | null;
  onSelectTarget: (type: 'node' | 'threat', id: string) => void;
}

export const ScalarRadar: React.FC<ScalarRadarProps> = ({
  nodes,
  threats,
  selectedId,
  onSelectTarget
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1); // 1x, 1.5x, 2x
  const [isSonarAudio, setIsSonarAudio] = useState<boolean>(false);
  const [hoveredTarget, setHoveredTarget] = useState<{ name: string; type: string; x: number; y: number } | null>(null);

  // Center coordinate reference: Gatesville Monolith (31.4351, -97.7439)
  const CENTER_LAT = 31.4351;
  const CENTER_LON = -97.7439;

  // Convert lat/lon offset to radar x,y (-1 to 1 normalized)
  const projectCoords = useCallback(
    (lat: number, lon: number, radiusScale: number) => {
      const dLat = (lat - CENTER_LAT) * 111000; // meters approx
      const dLon = (lon - CENTER_LON) * 95000;
      const maxDistance = 6000 / radiusScale; // 6km baseline
      const nx = dLon / maxDistance;
      const ny = -dLat / maxDistance; // invert y for screen coords
      return { nx: Math.max(-0.95, Math.min(0.95, nx)), ny: Math.max(-0.95, Math.min(0.95, ny)) };
    },
    [CENTER_LAT, CENTER_LON]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let sweepAngle = 0;
    let lastSonarPing = 0;

    const render = (time: number) => {
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;
      const maxRadius = Math.min(cx, cy) - 15;

      ctx.clearRect(0, 0, width, height);

      // Radar dark background gradient
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxRadius);
      if (isLight) {
        bgGrad.addColorStop(0, '#f8fafc');
        bgGrad.addColorStop(0.8, '#ede9fe');
        bgGrad.addColorStop(1, '#ddd6fe');
      } else {
        bgGrad.addColorStop(0, '#040716');
        bgGrad.addColorStop(0.7, '#070b22');
        bgGrad.addColorStop(1, '#02030a');
      }
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius, 0, Math.PI * 2);
      ctx.fill();

      // Outer bezel ring
      ctx.strokeStyle = isLight ? 'rgba(147, 51, 234, 0.4)' : 'rgba(6, 182, 212, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Concentric range rings
      const rings = [0.25, 0.5, 0.75, 1.0];
      rings.forEach((rRatio, idx) => {
        ctx.strokeStyle = isLight ? 'rgba(168, 85, 247, 0.2)' : 'rgba(34, 211, 238, 0.2)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, maxRadius * rRatio, 0, Math.PI * 2);
        ctx.stroke();

        // Ring distance text
        ctx.setLineDash([]);
        ctx.fillStyle = isLight ? 'rgba(126, 34, 206, 0.6)' : 'rgba(34, 211, 238, 0.6)';
        ctx.font = '9px monospace';
        const distKm = ((idx + 1) * (1.5 / zoomLevel)).toFixed(1);
        ctx.fillText(`${distKm}km`, cx + 4, cy - maxRadius * rRatio + 10);
      });

      // Crosshairs
      ctx.strokeStyle = isLight ? 'rgba(168, 85, 247, 0.25)' : 'rgba(34, 211, 238, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - maxRadius, cy);
      ctx.lineTo(cx + maxRadius, cy);
      ctx.moveTo(cx, cy - maxRadius);
      ctx.lineTo(cx, cy + maxRadius);
      ctx.stroke();

      // Rotating radar beam
      sweepAngle = (time * 0.0018) % (Math.PI * 2);

      // Sonar audio tick when beam crosses top 12 o'clock
      if (isSonarAudio && time - lastSonarPing > 2800) {
        if (Math.abs(sweepAngle) < 0.1) {
          playCrystalChime(1760);
          lastSonarPing = time;
        }
      }

      // Sweep gradient sector (tail)
      const sweepTailAngle = 0.6; // ~35 degrees tail
      const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius);
      if (isLight) {
        sweepGrad.addColorStop(0, 'rgba(168, 85, 247, 0.25)');
        sweepGrad.addColorStop(1, 'rgba(147, 51, 234, 0.05)');
      } else {
        sweepGrad.addColorStop(0, 'rgba(34, 211, 238, 0.3)');
        sweepGrad.addColorStop(1, 'rgba(168, 85, 247, 0.08)');
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxRadius, sweepAngle - sweepTailAngle, sweepAngle, false);
      ctx.closePath();
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      // Leading beam line
      ctx.strokeStyle = isLight ? '#9333ea' : '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * maxRadius, cy + Math.sin(sweepAngle) * maxRadius);
      ctx.stroke();

      // Render Sector Grid Nodes (Crystal diamonds)
      nodes.forEach((node, idx) => {
        const { nx, ny } = projectCoords(node.latitude, node.longitude, zoomLevel);
        const px = cx + nx * maxRadius;
        const py = cy + ny * maxRadius;

        const isSelected = selectedId === node.node_id;
        const color = node.is_shielded ? (isLight ? '#7e22ce' : '#22d3ee') : '#f43f5e';

        // Draw diamond
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isSelected ? 2 : 1;

        ctx.beginPath();
        const s = isSelected ? 7 : 5;
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pulsing selection ring if selected
        if (isSelected) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 12 + Math.sin(time * 0.008) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      });

      // Render Active Threats (Pulsing triangles)
      threats.forEach((threat, idx) => {
        if (threat.status === 'CONTAINED') return;
        // Distribute threats by hash offset from center
        const angle = (idx * 1.8 + 0.4) % (Math.PI * 2);
        const dist = 0.45 + (idx * 0.18) % 0.45;
        const px = cx + Math.cos(angle) * (dist * maxRadius);
        const py = cy + Math.sin(angle) * (dist * maxRadius);

        const isSelected = selectedId === threat.id;
        const isCrit = threat.severity === 'CRITICAL';
        const color = isCrit ? '#f43f5e' : '#f59e0b';

        ctx.save();
        ctx.translate(px, py);

        // Pulsing warning ring
        const pulse = (Math.sin(time * 0.01 + idx) + 1) * 4;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Triangle glyph
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(6, 6);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();

        if (isSelected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [nodes, threats, selectedId, zoomLevel, isSonarAudio, isLight, projectCoords]);

  // Click on radar to lock onto a target
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = Math.min(cx, cy) - 15;

    // Check click on nodes
    for (const node of nodes) {
      const { nx, ny } = projectCoords(node.latitude, node.longitude, zoomLevel);
      const px = cx + nx * maxRadius;
      const py = cy + ny * maxRadius;
      const dist = Math.hypot(px - x, py - y);
      if (dist < 15) {
        playQuartzClick();
        onSelectTarget('node', node.node_id);
        return;
      }
    }

    // Check click on active threats
    const activeThreats = threats.filter(t => t.status === 'ACTIVE');
    for (let idx = 0; idx < activeThreats.length; idx++) {
      const threat = activeThreats[idx];
      const angle = (idx * 1.8 + 0.4) % (Math.PI * 2);
      const dist = 0.45 + (idx * 0.18) % 0.45;
      const px = cx + Math.cos(angle) * (dist * maxRadius);
      const py = cy + Math.sin(angle) * (dist * maxRadius);
      const d = Math.hypot(px - x, py - y);
      if (d < 16) {
        playQuartzClick();
        onSelectTarget('threat', threat.id);
        return;
      }
    }
  };

  return (
    <div
      className={`p-3.5 rounded-xl border flex flex-col items-center relative transition-all ${
        isLight ? 'bg-white border-purple-200 shadow-sm' : 'bg-[#06091d] border-purple-900/40 shadow-inner'
      }`}
    >
      {/* Radar Controls Toolbar */}
      <div className="w-full flex items-center justify-between gap-2 mb-2 font-mono text-xs">
        <div className="flex items-center gap-1.5 font-bold tracking-wider uppercase text-cyan-400">
          <Radio className="w-4 h-4 animate-spin-slow" />
          <span>Vector Scalar Radar (Gatesville Sector)</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Zoom controls */}
          <button
            onClick={() => setZoomLevel(prev => (prev === 2 ? 1 : prev === 1 ? 1.5 : 2))}
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer transition-all border ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-[#0f1430] hover:bg-[#18204c] text-cyan-300 border-cyan-500/30'
            }`}
            title="Toggle Radar Zoom"
          >
            {zoomLevel}X ZOOM
          </button>

          {/* Sonar Audio Ping Toggle */}
          <button
            onClick={() => setIsSonarAudio(prev => !prev)}
            className={`p-1 rounded cursor-pointer transition-all border ${
              isSonarAudio
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                : isLight
                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                  : 'bg-[#0f1430] text-slate-500 border-purple-900/30'
            }`}
            title={isSonarAudio ? 'Acoustic Sonar Ping: Active' : 'Acoustic Sonar Ping: Off'}
          >
            {isSonarAudio ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Radar Canvas with Targeting Frame */}
      <div className="relative flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          onClick={handleCanvasClick}
          className="rounded-full cursor-crosshair border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
        />

        {/* Legend Overlay at corners */}
        <div className="absolute bottom-2 left-2 flex flex-col gap-1 text-[9px] font-mono pointer-events-none bg-black/60 px-2 py-1 rounded backdrop-blur-xs border border-white/5">
          <span className="flex items-center gap-1 text-cyan-300">
            <span className="w-2 h-2 rotate-45 bg-cyan-400" /> Monolith (Shielded)
          </span>
          <span className="flex items-center gap-1 text-rose-400">
            <span className="w-2 h-2 rotate-45 bg-rose-500" /> Monolith (Exposed)
          </span>
          <span className="flex items-center gap-1 text-amber-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Anomaly Threat
          </span>
        </div>

        <div className="absolute top-2 right-2 text-[9px] font-mono text-cyan-400/80 pointer-events-none bg-black/60 px-2 py-1 rounded border border-white/5">
          <Crosshair className="w-3 h-3 inline mr-1" />
          <span>Click blip to target</span>
        </div>
      </div>
    </div>
  );
};
