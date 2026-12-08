import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RadioTower, Sparkles, Sliders, Volume2, Lock, Unlock } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';

interface FrequencyTunerProps {
  currentFreq: number;
  onFrequencyChange: (freq: number) => void;
}

export const FrequencyTuner: React.FC<FrequencyTunerProps> = ({
  currentFreq,
  onFrequencyChange
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [frequency, setFrequency] = useState<number>(currentFreq);
  const [isTonePreview, setIsTonePreview] = useState<boolean>(false);
  const oscRef = useRef<{ osc: OscillatorType; ctx: AudioContext; gain: GainNode } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync internal state when parent changes
  useEffect(() => {
    setFrequency(currentFreq);
  }, [currentFreq]);

  // Resonance efficiency calculation: peaks at 432.00 Hz
  const resonanceScore = Math.max(
    65,
    Math.round(100 - Math.abs(frequency - 432.0) * 4.5)
  );

  // Live Oscilloscope Waveform rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let phase = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const midY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = isLight ? 'rgba(147, 51, 234, 0.1)' : 'rgba(34, 211, 238, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Sine Waveform
      const jitterFactor = Math.abs(frequency - 432.0) * 0.4;
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle =
        frequency === 432.0
          ? '#22d3ee'
          : resonanceScore > 90
            ? '#a855f7'
            : '#f43f5e';

      for (let x = 0; x < width; x++) {
        const rad = (x / width) * Math.PI * 4 * (frequency / 216);
        const jitter = (Math.sin(x * 0.1 + phase * 2) * jitterFactor);
        const y = midY + Math.sin(rad + phase) * (height * 0.35) + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      phase += 0.08;
      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationId);
  }, [frequency, isLight, resonanceScore]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setFrequency(val);
    onFrequencyChange(val);
  };

  const handleSetPreset = (presetHz: number) => {
    playCrystalChime(presetHz * 2);
    setFrequency(presetHz);
    onFrequencyChange(presetHz);
  };

  return (
    <div
      className={`p-3.5 rounded-xl border flex flex-col gap-3 transition-all ${
        isLight ? 'bg-white border-purple-200 shadow-sm' : 'bg-[#06091d] border-purple-900/40 shadow-inner'
      }`}
    >
      <div className="flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-1.5 font-bold tracking-wider uppercase text-purple-400">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>Harmonic Scalar Carrier Tuner</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded font-black border ${
              resonanceScore >= 98
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                : resonanceScore > 85
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}
          >
            {resonanceScore}% RESONANCE
          </span>
        </div>
      </div>

      {/* Live Waveform Oscilloscope */}
      <div className="relative w-full h-14 bg-black/40 rounded-lg overflow-hidden border border-white/10 flex items-center justify-center">
        <canvas ref={canvasRef} width={380} height={56} className="w-full h-full" />
        <div className="absolute top-1 right-2 text-[9px] font-mono text-slate-400">
          {frequency === 432.0 ? '✦ HARMONIC LOCK ACTIVE' : 'PHASE DISPLACEMENT DETECTED'}
        </div>
      </div>

      {/* Frequency Dial & Slider */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between font-mono">
          <span className="text-xs text-slate-400">Carrier Frequency:</span>
          <span className="text-lg font-black font-mono text-cyan-400">
            {frequency.toFixed(1)} <span className="text-xs text-slate-400">Hz</span>
          </span>
        </div>

        <input
          type="range"
          min="415.0"
          max="445.0"
          step="0.5"
          value={frequency}
          onChange={handleSliderChange}
          className="w-full h-2 bg-slate-700/40 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />

        <div className="flex justify-between text-[9px] font-mono text-slate-500 px-1">
          <span>415.0 Hz</span>
          <span className="text-cyan-400 font-bold">432.0 Hz (QUARTZ LOCK)</span>
          <span>445.0 Hz</span>
        </div>
      </div>

      {/* One-Touch Harmonic Lock Buttons */}
      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-500/10">
        <button
          onClick={() => handleSetPreset(432.0)}
          className={`py-1 px-2 rounded text-[10px] font-mono font-bold cursor-pointer transition-all border flex items-center justify-center gap-1 ${
            frequency === 432.0
              ? 'bg-cyan-500/25 text-cyan-300 border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
              : isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-[#101430] hover:bg-[#18204c] text-slate-400 border-purple-900/30'
          }`}
        >
          <Lock className="w-3 h-3 text-cyan-400" />
          <span>432Hz Quartz</span>
        </button>

        <button
          onClick={() => handleSetPreset(528.0)}
          className={`py-1 px-2 rounded text-[10px] font-mono font-bold cursor-pointer transition-all border flex items-center justify-center gap-1 ${
            frequency === 528.0
              ? 'bg-purple-500/25 text-purple-300 border-purple-400/60'
              : isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-[#101430] hover:bg-[#18204c] text-slate-400 border-purple-900/30'
          }`}
        >
          <Sparkles className="w-3 h-3 text-purple-400" />
          <span>528Hz Solfeggio</span>
        </button>

        <button
          onClick={() => handleSetPreset(440.0)}
          className={`py-1 px-2 rounded text-[10px] font-mono font-bold cursor-pointer transition-all border flex items-center justify-center gap-1 ${
            frequency === 440.0
              ? 'bg-rose-500/25 text-rose-300 border-rose-400/60'
              : isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-[#101430] hover:bg-[#18204c] text-slate-400 border-purple-900/30'
          }`}
        >
          <span>440Hz Standard</span>
        </button>
      </div>
    </div>
  );
};
