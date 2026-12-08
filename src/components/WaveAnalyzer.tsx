import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Gem, Activity, Sparkles, Volume2, Disc, BarChart3, Orbit } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';

interface WaveAnalyzerProps {
  analyserNode: AnalyserNode | null;
  isAudioActive: boolean;
}

type VisualMode = 'BARS' | 'MANDALA' | 'LISSAJOUS';

interface ChakraPad {
  name: string;
  chakra: string;
  freq: number;
  color: string;
}

const CHAKRA_PADS: ChakraPad[] = [
  { name: 'Root', chakra: 'Muladhara', freq: 396, color: '#f43f5e' },
  { name: 'Sacral', chakra: 'Svadhisthana', freq: 417, color: '#f97316' },
  { name: 'Solar', chakra: 'Quartz 432Hz', freq: 432, color: '#eab308' },
  { name: 'Heart', chakra: 'Anahata 528Hz', freq: 528, color: '#10b981' },
  { name: 'Throat', chakra: 'Vishuddha', freq: 639, color: '#06b6d4' },
  { name: 'Third Eye', chakra: 'Ajna', freq: 741, color: '#6366f1' },
  { name: 'Crown', chakra: 'Sahasrara', freq: 963, color: '#a855f7' }
];

function WaveAnalyzerComponent({ analyserNode, isAudioActive }: WaveAnalyzerProps) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [visualMode, setVisualMode] = useState<VisualMode>('BARS');
  const [activePadFreq, setActivePadFreq] = useState<number | null>(null);
  const [ripples, setRipples] = useState<{ x: number; y: number; r: number; alpha: number }[]>([]);

  // Interactive Canvas Click Ripples
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    playCrystalChime(432 * (1 + (x / canvas.width)));
    setRipples(prev => [...prev.slice(-6), { x, y, r: 4, alpha: 1.0 }]);
  };

  const handleTriggerPad = (pad: ChakraPad) => {
    playQuartzClick();
    playCrystalChime(pad.freq);
    setActivePadFreq(pad.freq);
    setTimeout(() => setActivePadFreq(null), 1200);

    // Center canvas burst
    const canvas = canvasRef.current;
    if (canvas) {
      setRipples(prev => [
        ...prev.slice(-6),
        { x: canvas.width / 2, y: canvas.height / 2, r: 8, alpha: 1.0 }
      ]);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    const bufferLength = analyserNode ? analyserNode.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);
    let rotationAngle = 0;

    const render = () => {
      animationFrameId = requestAnimationFrame(render);

      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;

      // Dark obsidian or light diamond quartz background
      if (isLight) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = 'rgba(4, 6, 18, 0.35)';
        ctx.fillRect(0, 0, width, height);
      }

      // Faceted background crystal lattice
      ctx.strokeStyle = isLight ? 'rgba(168, 85, 247, 0.08)' : 'rgba(168, 85, 247, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < width; x += 32) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += 20) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Update interactive ripples
      setRipples(prev =>
        prev
          .map(r => ({ ...r, r: r.r + 2.5, alpha: r.alpha - 0.03 }))
          .filter(r => r.alpha > 0.02)
      );

      // Render ripples
      ripples.forEach(r => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(34, 211, 238, ${r.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });

      if (isAudioActive && analyserNode) {
        analyserNode.getByteFrequencyData(dataArray);

        if (visualMode === 'BARS') {
          // 1. Classic Prismatic FFT Bars
          const barWidth = (width / bufferLength) * 2;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height;

            const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
            if (isLight) {
              gradient.addColorStop(0, '#7c3aed');
              gradient.addColorStop(0.35, '#a855f7');
              gradient.addColorStop(0.7, '#06b6d4');
              gradient.addColorStop(1, '#ec4899');
            } else {
              gradient.addColorStop(0, '#4c1d95');
              gradient.addColorStop(0.35, '#9333ea');
              gradient.addColorStop(0.7, '#06b6d4');
              gradient.addColorStop(1, '#f43f5e');
            }

            ctx.fillStyle = gradient;
            ctx.fillRect(x, height - barHeight, Math.max(1, barWidth - 1), barHeight);

            // Crystalline top cap
            ctx.fillStyle = isLight ? '#06b6d4' : '#22d3ee';
            ctx.fillRect(x, height - barHeight - 2, Math.max(1, barWidth - 1), 2);

            x += barWidth + 1;
          }

          // Oscilloscope Laser Line
          const timeData = new Uint8Array(bufferLength);
          analyserNode.getByteTimeDomainData(timeData);
          ctx.beginPath();
          ctx.strokeStyle = isLight ? 'rgba(124, 58, 237, 0.7)' : 'rgba(34, 211, 238, 0.8)';
          ctx.lineWidth = 2;
          const sliceWidth = width / bufferLength;
          let lineX = 0;
          for (let i = 0; i < bufferLength; i++) {
            const v = timeData[i] / 128.0;
            const y = (v * height) / 2;
            if (i === 0) ctx.moveTo(lineX, y);
            else ctx.lineTo(lineX, y);
            lineX += sliceWidth;
          }
          ctx.stroke();

        } else if (visualMode === 'MANDALA') {
          // 2. Radial Sacred Geometry Crystal Mandala
          rotationAngle += 0.008;
          const points = 12;
          const avgAmp = dataArray.reduce((acc, v) => acc + v, 0) / dataArray.length;
          const baseRadius = 25 + (avgAmp / 255) * 35;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rotationAngle);

          for (let i = 0; i < points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const freqVal = dataArray[(i * 4) % bufferLength] || 128;
            const petalLength = baseRadius + (freqVal / 255) * 30;

            ctx.save();
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(15, petalLength / 2, 0, petalLength);
            ctx.quadraticCurveTo(-15, petalLength / 2, 0, 0);

            const petGrad = ctx.createLinearGradient(0, 0, 0, petalLength);
            petGrad.addColorStop(0, '#06b6d4');
            petGrad.addColorStop(0.5, '#a855f7');
            petGrad.addColorStop(1, '#ec4899');

            ctx.fillStyle = petGrad;
            ctx.globalAlpha = 0.7;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }

          // Center crystal star
          ctx.beginPath();
          ctx.arc(0, 0, 8 + (avgAmp / 255) * 6, 0, Math.PI * 2);
          ctx.fillStyle = '#22d3ee';
          ctx.shadowColor = '#06b6d4';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.restore();

        } else if (visualMode === 'LISSAJOUS') {
          // 3. 3D Phase Orbit Lissajous Loop
          rotationAngle += 0.015;
          const timeData = new Uint8Array(bufferLength);
          analyserNode.getByteTimeDomainData(timeData);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.beginPath();
          ctx.strokeStyle = isLight ? '#7c3aed' : '#22d3ee';
          ctx.lineWidth = 2;

          for (let i = 0; i < bufferLength; i++) {
            const v1 = (timeData[i] - 128) / 128;
            const v2 = (timeData[(i + 16) % bufferLength] - 128) / 128;
            const px = Math.sin(i * 0.2 + rotationAngle) * (140 * v1);
            const py = Math.cos(i * 0.15 + rotationAngle) * (45 * v2);

            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

      } else {
        // Idle Ambient Crystalline Lattice Sweep
        const time = Date.now() * 0.0006;
        ctx.beginPath();
        ctx.strokeStyle = isLight ? 'rgba(168, 85, 247, 0.35)' : 'rgba(34, 211, 238, 0.3)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x < width; x++) {
          const y = height / 2 + Math.sin(x * 0.03 + time) * 8 + Math.cos(x * 0.015 - time * 0.6) * 4;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = isLight ? '#7c3aed' : '#a855f7';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('✦ CLICK CANVAS TO EMIT HARMONIC RIPPLE // STANDBY ✦', width / 2, height / 2 + 3);
      }
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [analyserNode, isAudioActive, isLight, visualMode, ripples]);

  return (
    <div className={`p-4 border-b transition-colors ${
      isLight ? 'bg-white border-purple-200' : 'bg-[#050717] border-purple-900/40'
    }`}>
      {/* Header & Visual Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Gem className={`w-4 h-4 ${isLight ? 'text-purple-600' : 'text-cyan-400'}`} />
          <h2 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-purple-950' : 'text-cyan-200'}`}>
            PRISMATIC FFT HARMONIC ANALYZER
          </h2>
        </div>

        {/* Visual Mode Selector Tabs */}
        <div className="flex items-center gap-1 font-mono text-[10px]">
          {[
            { key: 'BARS', label: 'SPECTRUM', icon: BarChart3 },
            { key: 'MANDALA', label: 'MANDALA', icon: Disc },
            { key: 'LISSAJOUS', label: 'ORBIT', icon: Orbit }
          ].map(m => {
            const Icon = m.icon;
            const isSel = visualMode === m.key;
            return (
              <button
                key={m.key}
                onClick={() => {
                  playQuartzClick();
                  setVisualMode(m.key as any);
                }}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-all flex items-center gap-1 border ${
                  isSel
                    ? isLight
                      ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                    : isLight
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : 'bg-[#0e1330] text-slate-400 border-purple-900/30'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Visualizer Canvas */}
      <div className={`border rounded overflow-hidden relative shadow-inner cursor-pointer ${
        isLight ? 'bg-gradient-to-b from-white to-purple-50/20 border-purple-200' : 'bg-[#030511] border-purple-900/60 shadow-[inset_0_0_15px_rgba(168,85,247,0.1)]'
      }`}>
        <canvas
          ref={canvasRef}
          width={560}
          height={115}
          onClick={handleCanvasClick}
          className="w-full h-[115px] block select-none"
          title="Click to emit harmonic energy ripples"
        />
        <div className="absolute top-1 right-2 text-[9px] font-mono text-cyan-400/70 pointer-events-none">
          Click canvas to emit ripples
        </div>
      </div>

      {/* Interactive Solfeggio / Chakra Tone Pads */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1.5">
          <span className="flex items-center gap-1">
            <Volume2 className="w-3 h-3 text-cyan-400" />
            <span>Interactive Crystal Harmonic Soundboard:</span>
          </span>
          <span className="text-[9px]">Tap to synthesize frequency</span>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {CHAKRA_PADS.map(pad => {
            const isTriggered = activePadFreq === pad.freq;
            return (
              <button
                key={pad.freq}
                onClick={() => handleTriggerPad(pad)}
                className={`p-1.5 rounded text-center transition-all cursor-pointer font-mono border flex flex-col items-center justify-center gap-0.5 active:scale-95 ${
                  isTriggered
                    ? 'scale-105 shadow-[0_0_12px_rgba(34,211,238,0.5)] z-10'
                    : isLight
                      ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                      : 'bg-[#0a0d26] hover:bg-[#121740] border-purple-900/40 text-cyan-200'
                }`}
                style={{
                  borderColor: isTriggered ? pad.color : undefined,
                  backgroundColor: isTriggered ? `${pad.color}25` : undefined
                }}
              >
                <span className="text-[10px] font-black" style={{ color: pad.color }}>
                  {pad.freq} <span className="text-[8px]">Hz</span>
                </span>
                <span className="text-[8px] text-slate-400 truncate max-w-full">
                  {pad.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const WaveAnalyzer = React.memo(WaveAnalyzerComponent);
