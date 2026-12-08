import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Zap,
  Radio,
  Activity,
  RefreshCw,
  Sparkles,
  Bot,
  Terminal as TerminalIcon,
  Cpu,
  Gem,
  CheckCircle2,
  Lock,
  Flame,
  RadioTower,
  Sliders,
  Crosshair,
  X,
  Compass
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { playQuartzClick, playCrystalChime } from '../utils/crystalSoundEngine';
import { ScalarRadar } from './ScalarRadar';
import { FrequencyTuner } from './FrequencyTuner';
import { OmegaProtocolSwitch } from './OmegaProtocolSwitch';
import { TacticalTerminal } from './TacticalTerminal';

export interface ThreatItem {
  id: string;
  timestamp: string;
  severity: 'CRITICAL' | 'WARNING' | 'ELEVATED' | 'INFO';
  title: string;
  source: string;
  sector: string;
  frequencyHz: number;
  phaseDisplacementPct: number;
  status: 'ACTIVE' | 'RESOLVING' | 'CONTAINED';
  countermeasure: string;
}

export interface GridNode {
  node_id: string;
  name: string;
  crystal_type: string;
  classification: string;
  latitude: number;
  longitude: number;
  base_radius_meters: number;
  is_shielded: boolean;
  shield_last_cleared_at: string | null;
  shield_expires_at: string | null;
}

const AUTH_HEADER = {
  Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.demo_signature',
  'Content-Type': 'application/json'
};

export const ThreatDefenseDashboard: React.FC = () => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [nodes, setNodes] = useState<GridNode[]>([]);
  const [threats, setThreats] = useState<ThreatItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [isBoosting, setIsBoosting] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Interactive System States
  const [selectedTarget, setSelectedTarget] = useState<{ type: 'node' | 'threat'; id: string } | null>(null);
  const [activeInteractiveTab, setActiveInteractiveTab] = useState<'RADAR' | 'TUNER' | 'TERMINAL' | 'OMEGA'>('RADAR');
  const [harmonicFrequency, setHarmonicFrequency] = useState<number>(432.0);

  // Fetch live nodes and threats
  const fetchTelemetry = useCallback(async () => {
    try {
      const [nodesRes, threatsRes] = await Promise.all([
        fetch('/api/grid/status'),
        fetch('/api/threats')
      ]);

      if (nodesRes.ok) {
        const nodesData = await nodesRes.json();
        setNodes(nodesData);
      }

      if (threatsRes.ok) {
        const threatsData = await threatsRes.json();
        setThreats(threatsData);
      }
    } catch (err) {
      console.error('Failed to load defense telemetry:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 6000);
    return () => clearInterval(interval);
  }, [fetchTelemetry]);

  // Derived threat metrics
  const activeThreats = useMemo(() => threats.filter(t => t.status === 'ACTIVE'), [threats]);
  const criticalThreats = useMemo(() => activeThreats.filter(t => t.severity === 'CRITICAL'), [activeThreats]);
  const warningThreats = useMemo(() => activeThreats.filter(t => t.severity === 'WARNING'), [activeThreats]);

  const defconLevel = useMemo(() => {
    if (criticalThreats.length > 0) return { level: 1, label: 'DEFCON 1 // CRITICAL INTERFERENCE', color: 'rose' };
    if (warningThreats.length > 0) return { level: 3, label: 'DEFCON 3 // ELEVATED HARMONIC DRIFT', color: 'amber' };
    return { level: 5, label: 'DEFCON 5 // HARMONIC EQUILIBRIUM', color: 'emerald' };
  }, [criticalThreats.length, warningThreats.length]);

  const shieldedNodesCount = useMemo(() => nodes.filter(n => n.is_shielded).length, [nodes]);
  const overallIntegrity = useMemo(() => {
    if (nodes.length === 0) return 99.8;
    const base = (shieldedNodesCount / nodes.length) * 100;
    const penalty = activeThreats.length * 0.8;
    return Math.max(72.0, Math.min(99.9, base - penalty)).toFixed(1);
  }, [nodes.length, shieldedNodesCount, activeThreats.length]);

  // Actions
  const handleBoostAll = async () => {
    playCrystalChime(1567.98); // High G6 chime
    setIsBoosting(true);
    setActionMessage('Engaging Sector Overdrive & Crystalline Resonance Shielding...');
    try {
      const res = await fetch('/api/grid/boost-all', {
        method: 'POST',
        headers: AUTH_HEADER
      });
      if (res.ok) {
        const data = await res.json();
        setNodes(data.nodes);
        setThreats(prev => prev.map(t => ({ ...t, status: 'CONTAINED' })));
        setActionMessage('All 7 Sector Nodes Energized to 100% Core Lock!');
        setTimeout(() => setActionMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsBoosting(false);
    }
  };

  const handleResolveThreat = async (threatId: string) => {
    playQuartzClick();
    try {
      const res = await fetch('/api/threats/resolve', {
        method: 'POST',
        headers: AUTH_HEADER,
        body: JSON.stringify({ id: threatId })
      });
      if (res.ok) {
        playCrystalChime(1318.5);
        setThreats(prev =>
          prev.map(t => (t.id === threatId ? { ...t, status: 'CONTAINED' } : t))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSimulateThreat = async () => {
    playQuartzClick();
    try {
      const res = await fetch('/api/threats/simulate', {
        method: 'POST',
        headers: AUTH_HEADER,
        body: JSON.stringify({})
      });
      if (res.ok) {
        playCrystalChime(659.25);
        const data = await res.json();
        setThreats(prev => [data.threat, ...prev]);
        setActionMessage(`Simulated anomaly ${data.threat.id} injected into grid!`);
        setTimeout(() => setActionMessage(null), 3500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleNodeShield = async (nodeId: string) => {
    playQuartzClick();
    try {
      const res = await fetch('/api/grid/clear-node', {
        method: 'POST',
        headers: AUTH_HEADER,
        body: JSON.stringify({ id: nodeId })
      });
      if (res.ok) {
        playCrystalChime(1046.5);
        const data = await res.json();
        setNodes(prev => prev.map(n => (n.node_id === nodeId ? data.node : n)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRunAiAssessment = async () => {
    playCrystalChime(1174.66);
    setIsAiLoading(true);
    setAiAnalysis(null);
    try {
      const res = await fetch('/api/gemini/grid-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gridIntegrity: overallIntegrity,
          shieldCapacity: `${shieldedNodesCount}/${nodes.length}`,
          activeRelays: nodes.length,
          coordinates: '31.4351 N, 97.7439 W (Gatesville Primary Monolith)'
        })
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnalysis(data.assessment);
        playCrystalChime(1318.5);
      }
    } catch (err) {
      setAiAnalysis('Vector Assessment: All 7 sector scalar nodes nominal. Sustaining 432Hz harmonic lock across primary corridor.');
    } finally {
      setIsAiLoading(false);
    }
  };

  // Tactical Terminal Command Executor
  const handleExecuteCli = async (cmd: string): Promise<string> => {
    const parts = cmd.toLowerCase().trim().split(' ');
    const mainCmd = parts[0];
    const arg = parts.slice(1).join(' ');

    switch (mainCmd) {
      case 'help':
        return [
          'AVAILABLE COMMAND DIRECTIVES:',
          '  boost             - Energize all 7 monolith shields to 100% capacity',
          '  simulate          - Inject test scalar phase displacement anomaly',
          '  scan              - Refresh sector telemetry & recalibrate radar',
          '  contain <id>      - Neutralize specific threat ID (e.g. "contain THR-7041")',
          '  contain all       - Neutralize all active anomalies',
          '  tune <freq>       - Set harmonic frequency in Hz (e.g. "tune 432.0")',
          '  status            - Print real-time DEFCON and integrity breakdown',
          '  clear             - Reset terminal output buffer'
        ].join('\n');

      case 'boost':
      case 'overdrive':
        await handleBoostAll();
        return '✓ DISPATCH CONFIRMED: All 7 crystal monoliths locked at 100% resonance.';

      case 'simulate':
      case 'inject':
        await handleSimulateThreat();
        return '✦ ANOMALY INJECTED: Radar telemetry alerted. Check stream.';

      case 'scan':
        await fetchTelemetry();
        playCrystalChime(1760);
        return `✦ RADAR SWEEP COMPLETE: ${nodes.length} monoliths active, ${activeThreats.length} anomalies detected.`;

      case 'contain':
        if (arg === 'all') {
          for (const t of activeThreats) {
            await handleResolveThreat(t.id);
          }
          return `✓ ALL THREATS CONTAINED: Harmonic carrier restored.`;
        } else if (arg) {
          const match = threats.find(t => t.id.toLowerCase() === arg.toLowerCase());
          if (match) {
            await handleResolveThreat(match.id);
            return `✓ THREAT NEUTRALIZED: ${match.id} (${match.title}) contained.`;
          }
          return `[ERROR] Unknown threat ID: "${arg}". Use "status" to view active threats.`;
        }
        return `[ERROR] Specify threat ID or "contain all".`;

      case 'tune':
        const targetHz = parseFloat(arg);
        if (!isNaN(targetHz) && targetHz >= 400 && targetHz <= 550) {
          setHarmonicFrequency(targetHz);
          playCrystalChime(targetHz * 2);
          return `✦ FREQUENCY CALIBRATED: Carrier locked to ${targetHz.toFixed(1)} Hz.`;
        }
        return `[ERROR] Invalid frequency "${arg}". Valid range: 400.0 - 550.0 Hz.`;

      case 'status':
        return [
          `SECTOR 31 STATUS: ${defconLevel.label}`,
          `  Grid Integrity: ${overallIntegrity}%`,
          `  Shield Capacity: ${shieldedNodesCount}/${nodes.length} Monoliths Armed`,
          `  Active Anomalies: ${activeThreats.length} (${criticalThreats.length} Critical)`,
          `  Harmonic Lock: ${harmonicFrequency.toFixed(1)} Hz`
        ].join('\n');

      default:
        return `[ERROR] Unknown directive: "${cmd}". Type "help" for command syntax.`;
    }
  };

  const filteredThreats = useMemo(() => {
    if (filterSeverity === 'ALL') return threats;
    if (filterSeverity === 'ACTIVE') return threats.filter(t => t.status === 'ACTIVE');
    if (filterSeverity === 'CONTAINED') return threats.filter(t => t.status === 'CONTAINED');
    return threats.filter(t => t.severity === filterSeverity);
  }, [threats, filterSeverity]);

  // Selected Target Details
  const selectedNodeDetails = useMemo(() => {
    if (selectedTarget?.type === 'node') {
      return nodes.find(n => n.node_id === selectedTarget.id) || null;
    }
    return null;
  }, [selectedTarget, nodes]);

  const selectedThreatDetails = useMemo(() => {
    if (selectedTarget?.type === 'threat') {
      return threats.find(t => t.id === selectedTarget.id) || null;
    }
    return null;
  }, [selectedTarget, threats]);

  return (
    <div
      className={`border-b transition-colors p-4 sm:p-5 relative ${
        isLight
          ? 'bg-gradient-to-b from-slate-50 to-white text-slate-900 border-purple-200'
          : 'bg-gradient-to-b from-[#090d24]/90 to-[#050716]/95 text-cyan-100 border-purple-950/70'
      }`}
    >
      {/* HUD Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-lg border ${
              defconLevel.level === 1
                ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
                : isLight
                  ? 'bg-purple-100 border-purple-300 text-purple-700'
                  : 'bg-cyan-950/70 border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono font-black text-sm sm:text-base tracking-wider uppercase">
                Telemetry & Threat Defense Operations
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                INTERACTIVE SUITE
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              Vector Radar, Frequency Tuner, Tactical CLI & Anomaly Suppression
            </p>
          </div>
        </div>

        {/* DEFCON / Threat Status Pill */}
        <div
          className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 text-xs font-mono font-black tracking-wider ${
            defconLevel.level === 1
              ? 'bg-rose-950/80 border-rose-500 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.4)] animate-pulse'
              : defconLevel.level === 3
                ? 'bg-amber-950/80 border-amber-500 text-amber-300'
                : isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                defconLevel.level === 1 ? 'bg-rose-400' : 'bg-emerald-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                defconLevel.level === 1 ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <span>{defconLevel.label}</span>
        </div>
      </div>

      {/* Action Notification Toast */}
      {actionMessage && (
        <div className="mb-4 p-2.5 rounded-lg bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 text-xs font-mono flex items-center gap-2 animate-fade-in shadow-md">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Key Metric Gauges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        {/* Metric 1 */}
        <div
          className={`p-3 rounded-xl border flex flex-col justify-between ${
            isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0a0e28] border-purple-900/40'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-mono uppercase">
            <span>Grid Integrity</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono mt-1 text-cyan-400">
            {overallIntegrity}%
          </div>
          <div className="w-full bg-slate-700/30 h-1.5 rounded-full overflow-hidden mt-1.5">
            <div
              className="bg-gradient-to-r from-purple-500 to-cyan-400 h-full transition-all duration-500"
              style={{ width: `${overallIntegrity}%` }}
            />
          </div>
        </div>

        {/* Metric 2 */}
        <div
          className={`p-3 rounded-xl border flex flex-col justify-between ${
            isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0a0e28] border-purple-900/40'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-mono uppercase">
            <span>Shield Resonance</span>
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono mt-1 text-purple-400">
            {shieldedNodesCount}/{nodes.length}
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">
            {nodes.length > 0 ? `${((shieldedNodesCount / nodes.length) * 100).toFixed(0)}% Monoliths Armed` : 'Syncing...'}
          </div>
        </div>

        {/* Metric 3 */}
        <div
          className={`p-3 rounded-xl border flex flex-col justify-between ${
            isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0a0e28] border-purple-900/40'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-mono uppercase">
            <span>Active Threats</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono mt-1 text-rose-400">
            {activeThreats.length}
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">
            {criticalThreats.length} Critical • {warningThreats.length} Warning
          </div>
        </div>

        {/* Metric 4 */}
        <div
          className={`p-3 rounded-xl border flex flex-col justify-between ${
            isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0a0e28] border-purple-900/40'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-mono uppercase">
            <span>Harmonic Lock</span>
            <RadioTower className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono mt-1 text-emerald-400">
            {harmonicFrequency.toFixed(1)} <span className="text-xs">Hz</span>
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">
            0.02% Jitter • Scalar Carrier Locked
          </div>
        </div>
      </div>

      {/* Interactive Deck Tabs Navigation */}
      <div className="mb-4">
        <div className="flex items-center gap-2 border-b border-purple-900/40 pb-2 overflow-x-auto scrollbar-thin">
          {[
            { key: 'RADAR', label: 'Scalar Radar HUD', icon: Crosshair },
            { key: 'TUNER', label: 'Frequency Calibration', icon: Sliders },
            { key: 'TERMINAL', label: 'Tactical CLI Terminal', icon: TerminalIcon },
            { key: 'OMEGA', label: 'Omega Override Protocol', icon: Flame }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeInteractiveTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  playQuartzClick();
                  setActiveInteractiveTab(tab.key as any);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap border ${
                  isActive
                    ? isLight
                      ? 'bg-purple-600 text-white border-purple-700 shadow-sm'
                      : 'bg-gradient-to-r from-cyan-500/25 to-purple-600/35 text-cyan-300 border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                    : isLight
                      ? 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                      : 'bg-[#0f1430] hover:bg-[#18204c] text-slate-400 border-purple-900/30'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Deck Content Panel */}
        <div className="mt-3">
          {activeInteractiveTab === 'RADAR' && (
            <ScalarRadar
              nodes={nodes}
              threats={threats}
              selectedId={selectedTarget?.id || null}
              onSelectTarget={(type, id) => setSelectedTarget({ type, id })}
            />
          )}

          {activeInteractiveTab === 'TUNER' && (
            <FrequencyTuner
              currentFreq={harmonicFrequency}
              onFrequencyChange={setHarmonicFrequency}
            />
          )}

          {activeInteractiveTab === 'TERMINAL' && (
            <TacticalTerminal onExecuteCommand={handleExecuteCli} />
          )}

          {activeInteractiveTab === 'OMEGA' && (
            <OmegaProtocolSwitch onEngage={handleBoostAll} isEngaging={isBoosting} />
          )}
        </div>
      </div>

      {/* Target Inspector Flyout / Panel (if a radar blip or item is selected) */}
      {selectedTarget && (
        <div
          className={`mb-4 p-3.5 rounded-xl border font-mono text-xs flex flex-col gap-2 transition-all animate-fade-in ${
            selectedTarget.type === 'node'
              ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-cyan-400" />
              <span className="font-bold uppercase tracking-wider">
                Target Lock Telemetry: {selectedTarget.id}
              </span>
            </div>
            <button
              onClick={() => setSelectedTarget(null)}
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedNodeDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400">Node Name:</span> <br />
                <b className="text-white">{selectedNodeDetails.name}</b>
              </div>
              <div>
                <span className="text-slate-400">Crystal Lattice:</span> <br />
                <b className="text-cyan-300">{selectedNodeDetails.crystal_type}</b> ({selectedNodeDetails.base_radius_meters}m)
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleNodeShield(selectedNodeDetails.node_id)}
                  className="px-3 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-400/50 cursor-pointer font-bold"
                >
                  {selectedNodeDetails.is_shielded ? 'Re-lock Shield' : 'Engage Shield'}
                </button>
              </div>
            </div>
          )}

          {selectedThreatDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400">Anomaly Title:</span> <br />
                <b className="text-rose-300">{selectedThreatDetails.title}</b>
              </div>
              <div>
                <span className="text-slate-400">Displacement:</span> <br />
                <b className="text-amber-300">{selectedThreatDetails.phaseDisplacementPct}%</b> @ {selectedThreatDetails.frequencyHz}Hz
              </div>
              <div className="flex items-center gap-2">
                {selectedThreatDetails.status === 'ACTIVE' ? (
                  <button
                    onClick={() => handleResolveThreat(selectedThreatDetails.id)}
                    className="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-600 text-white cursor-pointer font-bold shadow-md"
                  >
                    Contain Anomaly
                  </button>
                ) : (
                  <span className="text-emerald-400 font-bold">✓ Threat Contained</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Defense Tactical Control Bar */}
      <div
        className={`p-3 rounded-xl border mb-4 flex flex-wrap items-center justify-between gap-2.5 ${
          isLight ? 'bg-purple-50/70 border-purple-200' : 'bg-[#0c1030] border-purple-900/50'
        }`}
      >
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-mono font-bold tracking-wider uppercase">
            Tactical Quick Directives:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Boost All Button */}
          <button
            onClick={handleBoostAll}
            disabled={isBoosting}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-black tracking-wider transition-all cursor-pointer flex items-center gap-1.5 border shadow-md ${
              isLight
                ? 'bg-purple-600 hover:bg-purple-700 text-white border-purple-700'
                : 'bg-gradient-to-r from-cyan-500/20 via-purple-600/30 to-pink-500/20 hover:from-cyan-500/30 hover:to-pink-500/30 text-cyan-200 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-cyan-300" />
            <span>{isBoosting ? 'OVERDRIVE ACTIVE...' : 'BOOST ALL SHIELDS (100%)'}</span>
          </button>

          {/* Simulate Threat Button */}
          <button
            onClick={handleSimulateThreat}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-xs ${
              isLight
                ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                : 'bg-[#121636] hover:bg-[#1a204c] text-rose-300 border-rose-500/40 hover:border-rose-400'
            }`}
            title="Inject a simulated anomaly into the live telemetry array"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>TEST SIMULATION</span>
          </button>

          {/* AI Assessment Button */}
          <button
            onClick={handleRunAiAssessment}
            disabled={isAiLoading}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-xs ${
              isLight
                ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                : 'bg-[#121636] hover:bg-[#1a204c] text-purple-300 border-purple-800/50'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-purple-400" />
            <span>{isAiLoading ? 'ANALYZING...' : 'AI TACTICAL INTEL'}</span>
          </button>
        </div>
      </div>

      {/* AI Tactical Assessment Terminal (if active) */}
      {aiAnalysis && (
        <div
          className={`mb-4 p-3.5 rounded-xl border font-mono text-xs animate-fade-in ${
            isLight
              ? 'bg-purple-950 text-purple-100 border-purple-800'
              : 'bg-[#050818] text-cyan-200 border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-cyan-500/20 text-cyan-400 font-bold">
            <span className="flex items-center gap-1.5">
              <TerminalIcon className="w-4 h-4" />
              <span>AI VECTOR THREAT ASSESSMENT DIRECTIVE</span>
            </span>
            <button
              onClick={() => setAiAnalysis(null)}
              className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
            >
              [DISMISS]
            </button>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap">{aiAnalysis}</p>
        </div>
      )}

      {/* Two-Column Operations Layout: Left = Threat Stream, Right = Vector Nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Live Threat Anomaly Feed (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider">
                Scalar Threat & Anomaly Stream
              </h3>
              <span className="text-[10px] px-1.5 py-0.2 rounded font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30">
                {activeThreats.length} ACTIVE
              </span>
            </div>

            {/* Severity Filters */}
            <div className="flex items-center gap-1 text-[10px] font-mono">
              {['ALL', 'ACTIVE', 'CRITICAL', 'CONTAINED'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilterSeverity(f)}
                  className={`px-2 py-0.5 rounded cursor-pointer transition-all border ${
                    filterSeverity === f
                      ? isLight
                        ? 'bg-purple-600 text-white border-purple-700'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                      : isLight
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-[#0f1430] text-slate-400 border-purple-900/30'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Threat List Container */}
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1 scrollbar-thin">
            {filteredThreats.length === 0 ? (
              <div
                className={`p-6 rounded-xl border text-center font-mono text-xs ${
                  isLight ? 'bg-white border-slate-200 text-slate-400' : 'bg-[#080c22] border-purple-900/30 text-slate-500'
                }`}
              >
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400 opacity-60" />
                <span>Zero threats matching current filter. Sector telemetry in total resonance.</span>
              </div>
            ) : (
              filteredThreats.map(threat => {
                const isContained = threat.status === 'CONTAINED';
                const isTargeted = selectedTarget?.id === threat.id;
                return (
                  <div
                    key={threat.id}
                    onClick={() => setSelectedTarget({ type: 'threat', id: threat.id })}
                    className={`p-3 rounded-xl border transition-all duration-200 flex flex-col gap-2 cursor-pointer ${
                      isTargeted
                        ? 'border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                        : isContained
                          ? isLight
                            ? 'bg-slate-50/70 border-slate-200 opacity-70'
                            : 'bg-[#070a1a]/80 border-purple-900/30 opacity-75'
                          : threat.severity === 'CRITICAL'
                            ? isLight
                              ? 'bg-rose-50 border-rose-300 shadow-sm'
                              : 'bg-gradient-to-r from-rose-950/40 to-[#0b0e26] border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.15)]'
                            : isLight
                              ? 'bg-amber-50/60 border-amber-300 shadow-xs'
                              : 'bg-gradient-to-r from-amber-950/30 to-[#0b0e26] border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-black uppercase ${
                              threat.severity === 'CRITICAL'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                                : threat.severity === 'WARNING'
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                                  : 'bg-purple-500/20 text-purple-400 border border-purple-500/40'
                            }`}
                          >
                            {threat.severity}
                          </span>
                          <span className="font-mono font-bold text-xs">
                            {threat.title}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {threat.sector} • Source: {threat.source}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          isContained
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                        }`}
                      >
                        {threat.status}
                      </span>
                    </div>

                    {/* Threat Specs Bar */}
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 bg-black/20 px-2 py-1 rounded border border-white/5">
                      <span>Freq: <b className="text-cyan-300">{threat.frequencyHz} Hz</b></span>
                      <span>Phase Drift: <b className="text-pink-400">+{threat.phaseDisplacementPct}%</b></span>
                      <span>Logged: {new Date(threat.timestamp).toLocaleTimeString()}</span>
                    </div>

                    {/* Countermeasure button */}
                    {!isContained && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-500/10">
                        <span className="text-[10px] text-slate-400 font-mono truncate">
                          Protocol: {threat.countermeasure}
                        </span>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleResolveThreat(threat.id);
                          }}
                          className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold whitespace-nowrap cursor-pointer transition-all border ${
                            isLight
                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border-emerald-300'
                              : 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          Contain Anomaly
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: 7 Vector Nodes Grid Matrix (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gem className="w-4 h-4 text-cyan-400" />
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider">
                Sector Node Matrix
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {shieldedNodesCount}/{nodes.length} Armed
            </span>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1 scrollbar-thin">
            {nodes.map(node => {
              const isTargeted = selectedTarget?.id === node.node_id;
              return (
                <div
                  key={node.node_id}
                  onClick={() => setSelectedTarget({ type: 'node', id: node.node_id })}
                  className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isTargeted
                      ? 'border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                      : node.is_shielded
                        ? isLight
                          ? 'bg-white border-purple-200 shadow-xs'
                          : 'bg-[#090d26] border-purple-900/40 hover:border-cyan-500/40'
                        : isLight
                          ? 'bg-rose-50/70 border-rose-200'
                          : 'bg-rose-950/30 border-rose-500/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          node.is_shielded ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]' : 'bg-rose-500 animate-ping'
                        }`}
                      />
                      <span className="font-mono font-bold text-xs truncate">
                        {node.name}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                      {node.node_id} • {node.crystal_type} • {node.base_radius_meters}m
                    </div>
                  </div>

                  <button
                    onClick={e => {
                      e.stopPropagation();
                      handleToggleNodeShield(node.node_id);
                    }}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold whitespace-nowrap cursor-pointer transition-all border ${
                      node.is_shielded
                        ? isLight
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                          : 'bg-[#121638] hover:bg-[#1a204e] text-cyan-300 border-cyan-500/30'
                        : 'bg-rose-500 hover:bg-rose-600 text-white border-rose-600 shadow-md animate-pulse'
                    }`}
                    title={node.is_shielded ? 'Node is shielded. Click to re-lock.' : 'Shield offline! Click to engage.'}
                  >
                    {node.is_shielded ? 'SHIELDED' : 'ENGAGE SHIELD'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
