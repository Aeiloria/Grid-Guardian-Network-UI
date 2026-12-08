import React, { useState, useEffect, useRef } from 'react';
import {
  Heart,
  Activity,
  Volume2,
  ShieldCheck,
  Flame,
  Gem,
  Wind,
  Sliders,
  Play,
  Square,
  Sparkles,
  Zap
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  playShieldLockTone,
  playVagalAlignmentTone,
  playBioPulseTone,
  playQuartzClick,
  playCrystalChime
} from '../utils/crystalSoundEngine';

interface BiometricActionDeckProps {
  heartRateBpm: number;
  hrvMs: number;
  isBleConnected: boolean;
  onTriggerRoutine: (actionType: string) => void;
}

function BiometricActionDeckComponent({
  heartRateBpm,
  hrvMs,
  isBleConnected,
  onTriggerRoutine
}: BiometricActionDeckProps) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Interactive Breath Guide State
  const [isBreathGuideActive, setIsBreathGuideActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'INHALE' | 'HOLD_IN' | 'EXHALE' | 'HOLD_OUT'>('INHALE');
  const [breathCount, setBreathCount] = useState<number>(4);
  const [simulatedHrv, setSimulatedHrv] = useState<number>(hrvMs);

  // Interactive Manual BPM Override
  const [manualBpm, setManualBpm] = useState<number>(heartRateBpm);
  const [isManualOverride, setIsManualOverride] = useState<boolean>(false);
  const tapTimesRef = useRef<number[]>([]);

  // 4-4-4-4 Box Breathing Cycle
  useEffect(() => {
    if (!isBreathGuideActive) return;

    let timer = setInterval(() => {
      setBreathCount(prev => {
        if (prev > 1) {
          return prev - 1;
        } else {
          // Phase transition
          setBreathPhase(curr => {
            if (curr === 'INHALE') {
              playCrystalChime(528);
              return 'HOLD_IN';
            } else if (curr === 'HOLD_IN') {
              playCrystalChime(432);
              return 'EXHALE';
            } else if (curr === 'EXHALE') {
              playCrystalChime(396);
              return 'HOLD_OUT';
            } else {
              playCrystalChime(528);
              return 'INHALE';
            }
          });
          // Boost simulated HRV during breathwork
          setSimulatedHrv(h => Math.min(88, h + 2));
          return 4;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathGuideActive]);

  // Tap Tempo Heart Rate Calculation
  const handleTapTempo = () => {
    playQuartzClick();
    const now = performance.now();
    tapTimesRef.current.push(now);
    if (tapTimesRef.current.length > 5) {
      tapTimesRef.current.shift();
    }
    if (tapTimesRef.current.length >= 2) {
      const intervals = [];
      for (let i = 1; i < tapTimesRef.current.length; i++) {
        intervals.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const bpm = Math.round(60000 / avgInterval);
      if (bpm >= 40 && bpm <= 180) {
        setManualBpm(bpm);
        setIsManualOverride(true);
        playBioPulseTone();
      }
    }
  };

  const handlePrism01 = () => {
    playShieldLockTone();
    onTriggerRoutine('ANUHAZI_CHANT');
  };

  const handlePrism02 = () => {
    playVagalAlignmentTone();
    onTriggerRoutine('YOGA_STRETCH');
  };

  const activeBpm = isManualOverride ? manualBpm : heartRateBpm;
  const activeHrv = isBreathGuideActive ? simulatedHrv : hrvMs;

  return (
    <div className={`p-4 border-b transition-colors relative ${
      isLight 
        ? 'bg-gradient-to-br from-white to-purple-50/10 border-purple-200 text-slate-800' 
        : 'bg-gradient-to-br from-[#060817] to-[#0a0d24] border-purple-900/40 text-[#c0d4ec]'
    }`}>
      {/* Title & Connection Status */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-pink-500 animate-pulse" />
          <h2 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-purple-950' : 'text-cyan-200'}`}>
            CRYSTAL BIO-RESONANCE & COHERENCE DECK
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
              isBleConnected
                ? isLight
                  ? 'text-cyan-900 border-cyan-300 bg-cyan-50'
                  : 'text-cyan-300 border-cyan-400/50 bg-cyan-950/60 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                : isLight
                  ? 'text-purple-900 border-purple-300 bg-purple-50'
                  : 'text-purple-300 border-purple-500/50 bg-purple-950/60'
            }`}
          >
            {isBleConnected ? '✦ GATT CRYSTAL LINKED' : isManualOverride ? 'SIMULATOR ACTIVE' : 'LOCAL BIO-PROXY'}
          </span>
        </div>
      </div>

      {/* Crystalline Vital Displays (Interactive Audio Feedback) */}
      <div className="grid grid-cols-2 gap-2.5 mb-3.5">
        <div
          onClick={() => {
            playBioPulseTone();
            handleTapTempo();
          }}
          className={`p-3 rounded border flex items-center justify-between transition-all relative overflow-hidden cursor-pointer active:scale-98 ${
            isLight ? 'bg-white/90 border-pink-200 shadow-sm hover:border-pink-300' : 'bg-[#0d0f28] border-pink-500/30 hover:border-pink-400/50 shadow-[0_0_12px_rgba(236,72,153,0.15)]'
          }`}
          title="Click or Tap to simulate pulse rate (Tap Tempo)"
        >
          <div>
            <div className={`text-[10px] font-bold ${isLight ? 'text-pink-800' : 'text-pink-400'}`}>
              CRYSTAL PULSE (TAP TEMPO)
            </div>
            <div className="text-xl font-black text-pink-500 font-mono flex items-baseline gap-1 mt-0.5">
              {activeBpm} <span className="text-[10px] opacity-75">BPM</span>
            </div>
          </div>
          <Heart className="w-6 h-6 text-pink-500 animate-bounce" />
        </div>

        <div
          onClick={() => {
            playQuartzClick();
            setIsBreathGuideActive(prev => !prev);
          }}
          className={`p-3 rounded border flex items-center justify-between transition-all relative overflow-hidden cursor-pointer active:scale-98 ${
            isBreathGuideActive
              ? 'bg-cyan-950/40 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
              : isLight
                ? 'bg-white/90 border-cyan-200 shadow-sm hover:border-cyan-300'
                : 'bg-[#0a122a] border-cyan-500/30 hover:border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
          }`}
          title="Click to toggle Vagal Coherence Breath Pacer"
        >
          <div>
            <div className={`text-[10px] font-bold ${isLight ? 'text-cyan-800' : 'text-cyan-400'}`}>
              LATTICE COHERENCE (HRV)
            </div>
            <div className={`text-xl font-black font-mono flex items-baseline gap-1 mt-0.5 ${
              isLight ? 'text-cyan-900' : 'text-cyan-300'
            }`}>
              {activeHrv} <span className="text-[10px] opacity-75">MS</span>
            </div>
          </div>
          <ShieldCheck className={`w-6 h-6 ${isBreathGuideActive ? 'text-cyan-300 animate-spin-slow' : 'text-cyan-400'}`} />
        </div>
      </div>

      {/* Interactive Vagal Coherence Breath Pacer Widget */}
      {isBreathGuideActive && (
        <div className={`mb-3.5 p-3 rounded-xl border font-mono animate-fade-in flex flex-col items-center justify-center gap-2 ${
          isLight ? 'bg-cyan-50/70 border-cyan-300' : 'bg-[#070e28] border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
        }`}>
          <div className="w-full flex items-center justify-between text-xs text-cyan-400 font-bold border-b border-cyan-500/20 pb-1.5">
            <span className="flex items-center gap-1.5">
              <Wind className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>VAGAL 4-4-4-4 BOX BREATH PACER</span>
            </span>
            <button
              onClick={() => setIsBreathGuideActive(false)}
              className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
            >
              [CLOSE]
            </button>
          </div>

          {/* Animated Breath Ring */}
          <div className="relative my-2 w-28 h-28 flex items-center justify-center">
            <div
              className={`rounded-full border-2 transition-all duration-1000 flex items-center justify-center ${
                breathPhase === 'INHALE'
                  ? 'w-24 h-24 border-cyan-400 bg-cyan-500/20 shadow-[0_0_25px_rgba(6,182,212,0.5)] scale-110'
                  : breathPhase === 'HOLD_IN'
                    ? 'w-24 h-24 border-purple-400 bg-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.4)] scale-110'
                    : breathPhase === 'EXHALE'
                      ? 'w-14 h-14 border-pink-400 bg-pink-500/10 shadow-[0_0_15px_rgba(236,72,153,0.3)] scale-90'
                      : 'w-14 h-14 border-emerald-400 bg-emerald-500/10 scale-90'
              }`}
            >
              <div className="text-center">
                <div className="text-xs font-black text-cyan-300">
                  {breathPhase.replace('_', ' ')}
                </div>
                <div className="text-lg font-black text-white">{breathCount}s</div>
              </div>
            </div>
          </div>

          <span className="text-[10px] text-slate-400 text-center">
            Align respiration with 432Hz acoustic harmonics to elevate HRV coherence and parasympathetic tone.
          </span>
        </div>
      )}

      {/* Manual Heart Rate Simulator Slider (if toggled) */}
      <div className="mb-3.5 px-3 py-2 rounded-lg bg-black/30 border border-white/5 flex flex-col gap-1.5 font-mono text-xs">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Sliders className="w-3 h-3 text-cyan-400" />
            <span>Simulate Pulse Frequency:</span>
          </span>
          <span className="text-pink-400 font-bold">{activeBpm} BPM</span>
        </div>
        <input
          type="range"
          min="45"
          max="140"
          value={activeBpm}
          onChange={e => {
            setManualBpm(parseInt(e.target.value, 10));
            setIsManualOverride(true);
          }}
          className="w-full h-1.5 bg-slate-700/40 rounded appearance-none cursor-pointer accent-pink-500"
        />
        <div className="flex justify-between text-[9px] text-slate-500">
          <span>45 BPM (Resting Theta)</span>
          <span>72 BPM (Homeostatic)</span>
          <span>140 BPM (Hyper-Drive)</span>
        </div>
      </div>

      {/* Crystal Routine Trigger Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={handlePrism01}
          className={`p-3 rounded text-left transition-all border group cursor-pointer relative overflow-hidden active:scale-98 ${
            isLight
              ? 'bg-gradient-to-br from-purple-50 via-white to-cyan-50/60 hover:from-purple-100 hover:to-cyan-100 border-purple-300 text-purple-950 shadow-sm'
              : 'bg-gradient-to-br from-[#151133] to-[#0c1830] hover:from-[#1e1747] hover:to-[#102242] border-purple-500/40 text-cyan-200 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[10px] font-mono font-bold tracking-widest ${
              isLight ? 'text-purple-800' : 'text-cyan-400'
            }`}>
              PRISM 01
            </span>
            <Volume2 className="w-4 h-4 group-hover:scale-110 transition-transform text-cyan-400" />
          </div>
          <div className="font-black text-xs">
            ANUHAZI QUARTZ LOCK
          </div>
          <div className={`text-[10px] mt-0.5 ${isLight ? 'text-purple-700' : 'text-purple-300/80'}`}>
            Refract 432Hz scalar acoustic shield
          </div>
        </button>

        <button
          onClick={handlePrism02}
          className={`p-3 rounded text-left transition-all border group cursor-pointer relative overflow-hidden active:scale-98 ${
            isLight
              ? 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 hover:from-emerald-100 hover:to-teal-100 border-emerald-300 text-emerald-950 shadow-sm'
              : 'bg-gradient-to-br from-[#0c1c20] to-[#0f1738] hover:from-[#11272d] hover:to-[#15214c] border-emerald-500/40 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[10px] font-mono font-bold tracking-widest ${
              isLight ? 'text-emerald-800' : 'text-emerald-400'
            }`}>
              PRISM 02
            </span>
            <Flame className="w-4 h-4 group-hover:scale-110 transition-transform text-emerald-400" />
          </div>
          <div className="font-black text-xs">
            VAGAL CRYSTAL ALIGNMENT
          </div>
          <div className={`text-[10px] mt-0.5 ${isLight ? 'text-emerald-700' : 'text-emerald-300/80'}`}>
            Log bio-harmonic calibration routine
          </div>
        </button>
      </div>
    </div>
  );
}

export const BiometricActionDeck = React.memo(BiometricActionDeckComponent);
