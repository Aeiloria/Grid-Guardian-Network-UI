import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Send, Trash2, HelpCircle, CornerDownLeft } from 'lucide-react';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';
import { useTheme } from '../context/ThemeContext';

interface TacticalTerminalProps {
  onExecuteCommand: (cmd: string) => Promise<string>;
}

export const TacticalTerminal: React.FC<TacticalTerminalProps> = ({ onExecuteCommand }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [inputVal, setInputVal] = useState<string>('');
  const [history, setHistory] = useState<string[]>([
    'Grid Guardian Vector OS v4.2 [Sector 31 Gatesville Kernel]',
    'Type "help" for a list of tactical defense commands.',
    'System ready. Resonance carrier locked at 432.0Hz.'
  ]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim();
    if (!cmd) return;

    playQuartzClick();
    setInputVal('');
    setCommandHistory(prev => [cmd, ...prev]);
    setHistoryIdx(-1);
    setHistory(prev => [...prev, `> ${cmd}`]);

    if (cmd.toLowerCase() === 'clear') {
      setHistory(['Terminal buffer cleared. Ready for input.']);
      return;
    }

    setIsProcessing(true);
    try {
      const response = await onExecuteCommand(cmd);
      setHistory(prev => [...prev, response]);
    } catch (err: any) {
      setHistory(prev => [...prev, `[ERROR] Command failed: ${err.message || 'Execution fault'}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0 && historyIdx + 1 < commandHistory.length) {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInputVal(commandHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx > 0) {
        const prevIdx = historyIdx - 1;
        setHistoryIdx(prevIdx);
        setInputVal(commandHistory[prevIdx]);
      } else if (historyIdx === 0) {
        setHistoryIdx(-1);
        setInputVal('');
      }
    }
  };

  return (
    <div
      className={`rounded-xl border overflow-hidden font-mono flex flex-col transition-all ${
        isLight
          ? 'bg-slate-900 text-cyan-200 border-slate-700 shadow-md'
          : 'bg-[#040614] text-cyan-300 border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
      }`}
    >
      {/* Terminal Title Bar */}
      <div className="px-3 py-1.5 bg-black/60 border-b border-cyan-500/20 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-bold tracking-wider text-cyan-400 uppercase text-[11px]">
            Tactical Vector CLI
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span>UP/DOWN for history</span>
          <button
            onClick={() => setHistory(['Terminal buffer reset.'])}
            className="text-slate-400 hover:text-white cursor-pointer"
            title="Clear buffer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Terminal Output Log Area */}
      <div
        ref={scrollRef}
        className="p-3 h-40 overflow-y-auto text-[11px] space-y-1 scrollbar-thin select-text bg-[radial-gradient(#06b6d4_0.5px,transparent_0.5px)] [background-size:16px_16px] bg-black/80"
      >
        {history.map((line, idx) => (
          <div
            key={idx}
            className={`leading-relaxed break-words whitespace-pre-wrap ${
              line.startsWith('>')
                ? 'text-cyan-400 font-bold'
                : line.startsWith('[ERROR]')
                  ? 'text-rose-400'
                  : line.startsWith('✦') || line.startsWith('✓')
                    ? 'text-emerald-300'
                    : 'text-slate-300'
            }`}
          >
            {line}
          </div>
        ))}
        {isProcessing && (
          <div className="text-cyan-400 animate-pulse text-[11px]">
            ⚡ Processing vector directive...
          </div>
        )}
      </div>

      {/* Terminal Input Bar */}
      <form onSubmit={handleSubmit} className="p-2 bg-black/90 border-t border-cyan-500/20 flex items-center gap-2">
        <span className="text-cyan-400 font-bold text-xs select-none">$</span>
        <input
          type="text"
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter directive (e.g. 'boost', 'scan', 'contain all', 'help')..."
          className="flex-1 bg-transparent text-cyan-200 outline-none text-xs placeholder:text-slate-600 font-mono"
        />
        <button
          type="submit"
          className="p-1 rounded bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-500/40 cursor-pointer"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
