import React, { useState } from 'react';
import { ShieldAlert, AlertOctagon, Flame, Lock, Unlock, Check } from 'lucide-react';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';
import { useTheme } from '../context/ThemeContext';

interface OmegaProtocolSwitchProps {
  onEngage: () => Promise<void>;
  isEngaging: boolean;
}

export const OmegaProtocolSwitch: React.FC<OmegaProtocolSwitchProps> = ({
  onEngage,
  isEngaging
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [isCoverOpen, setIsCoverOpen] = useState<boolean>(false);
  const [engagedTimestamp, setEngagedTimestamp] = useState<string | null>(null);

  const handleToggleCover = () => {
    playQuartzClick();
    setIsCoverOpen(prev => !prev);
  };

  const handlePressOmega = async () => {
    playCrystalChime(1567.98); // G6 High Alert
    await onEngage();
    setEngagedTimestamp(new Date().toLocaleTimeString());
    setIsCoverOpen(false);
  };

  return (
    <div
      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
        isCoverOpen
          ? 'bg-rose-950/20 border-rose-500/50 shadow-[0_0_20px_rgba(244,63,94,0.2)]'
          : isLight
            ? 'bg-white border-purple-200'
            : 'bg-[#06091d] border-purple-900/40'
      }`}
    >
      <div className="flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-1.5 font-bold tracking-wider uppercase text-rose-400">
          <AlertOctagon className="w-4 h-4 text-rose-400" />
          <span>Omega Grid Override Protocol</span>
        </div>

        <button
          onClick={handleToggleCover}
          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer transition-all border flex items-center gap-1 ${
            isCoverOpen
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse'
              : isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-[#101430] hover:bg-[#18204c] text-slate-400 border-purple-900/30'
          }`}
        >
          {isCoverOpen ? <Unlock className="w-3 h-3 text-rose-400" /> : <Lock className="w-3 h-3" />}
          <span>{isCoverOpen ? 'COVER ARMED' : 'SAFETY LOCKED'}</span>
        </button>
      </div>

      <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
        Emergency sector override. Immediately neutralizes all active RF/scalar anomalies and energizes all 7 crystal monoliths to 100% capacity.
      </p>

      {/* Interactive Push Switch or Closed Hazard Cover */}
      <div className="relative">
        {!isCoverOpen ? (
          <div
            onClick={handleToggleCover}
            className="w-full py-3 px-4 rounded-lg border border-dashed border-rose-500/40 bg-rose-950/10 hover:bg-rose-950/20 text-rose-300/80 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition-all select-none"
          >
            <Lock className="w-4 h-4" />
            <span>CLICK TO FLIP SAFETY COVER</span>
          </div>
        ) : (
          <button
            onClick={handlePressOmega}
            disabled={isEngaging}
            className="w-full py-3.5 px-4 rounded-lg bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 hover:from-rose-500 hover:to-pink-500 text-white font-mono font-black text-xs tracking-wider border border-rose-400 shadow-[0_0_25px_rgba(244,63,94,0.6)] cursor-pointer flex items-center justify-center gap-2 animate-bounce-subtle transition-all active:scale-98"
          >
            <Flame className="w-4 h-4 animate-spin-slow" />
            <span>{isEngaging ? 'DISPATCHING OMEGA OVERDRIVE...' : 'ENGAGE OMEGA SECTOR PURGE'}</span>
          </button>
        )}
      </div>

      {engagedTimestamp && (
        <div className="text-[10px] font-mono text-emerald-400 flex items-center justify-center gap-1">
          <Check className="w-3 h-3" />
          <span>Last Omega Purge: {engagedTimestamp} (All Shields Re-energized)</span>
        </div>
      )}
    </div>
  );
};
