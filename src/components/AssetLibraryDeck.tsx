import React, { useState, useMemo } from 'react';
import {
  ASSET_LIBRARY_ITEMS,
  AssetCategory,
  AssetItem,
  filterAssets,
  downloadAssetFile
} from '../utils/assetLibrary';
import { useTheme } from '../context/ThemeContext';
import {
  FolderArchive,
  Download,
  Copy,
  Check,
  Search,
  Maximize2,
  X,
  ExternalLink,
  Layers,
  Sparkles,
  Image as ImageIcon
} from 'lucide-react';

interface AssetLibraryDeckProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AssetLibraryDeck: React.FC<AssetLibraryDeckProps> = ({ isOpen, onClose }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [activeCategory, setActiveCategory] = useState<AssetCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zoomedAsset, setZoomedAsset] = useState<AssetItem | null>(null);

  const categories: { key: AssetCategory; label: string; count: number }[] = useMemo(() => {
    return [
      { key: 'all', label: 'All Assets', count: ASSET_LIBRARY_ITEMS.length },
      { key: 'branding', label: 'Branding & Banners', count: ASSET_LIBRARY_ITEMS.filter(a => a.category === 'branding').length },
      { key: 'wallpapers', label: 'Wallpapers & Grids', count: ASSET_LIBRARY_ITEMS.filter(a => a.category === 'wallpapers').length },
      { key: 'icons', label: 'App & PWA Icons', count: ASSET_LIBRARY_ITEMS.filter(a => a.category === 'icons').length },
      { key: 'vector', label: 'Vector SVGs', count: ASSET_LIBRARY_ITEMS.filter(a => a.category === 'vector').length }
    ];
  }, []);

  const filteredAssets = useMemo(() => {
    return filterAssets(activeCategory, searchQuery);
  }, [activeCategory, searchQuery]);

  const handleCopy = (asset: AssetItem) => {
    const fullUrl = `${window.location.origin}${asset.src}`;
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden transition-all duration-300 ${
          isLight
            ? 'bg-slate-50/95 border-purple-200 text-slate-900 shadow-purple-500/10'
            : 'bg-[#060817]/95 border-purple-500/30 text-slate-100 shadow-[0_0_50px_rgba(168,85,247,0.25)]'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-4 ${
            isLight
              ? 'bg-white border-purple-100'
              : 'bg-[#0a0d24] border-purple-900/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg border ${
                isLight
                  ? 'bg-purple-100 border-purple-200 text-purple-700'
                  : 'bg-purple-950/60 border-purple-500/40 text-cyan-400'
              }`}
            >
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black tracking-wider uppercase font-mono">
                  Asset Library & Visual Matrix
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                    isLight
                      ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                      : 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                  }`}
                >
                  {ASSET_LIBRARY_ITEMS.length} ASSETS
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono hidden sm:block">
                Production-grade telemetry banners, wallpapers, vector prisms, and multi-platform PWA icons.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-lg border transition-all cursor-pointer ${
              isLight
                ? 'hover:bg-slate-200 text-slate-600 border-slate-300'
                : 'hover:bg-purple-950/60 text-slate-400 hover:text-white border-purple-800/40'
            }`}
            title="Close Library (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Category Filters & Search */}
        <div
          className={`p-4 border-b flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between ${
            isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#080b1e] border-purple-950/50'
          }`}
        >
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-thin">
            {categories.map(cat => (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 border ${
                  activeCategory === cat.key
                    ? isLight
                      ? 'bg-purple-600 text-white border-purple-700 shadow-sm'
                      : 'bg-gradient-to-r from-cyan-500/20 to-purple-600/30 text-cyan-300 border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                    : isLight
                      ? 'bg-white hover:bg-slate-200 text-slate-600 border-slate-200'
                      : 'bg-[#10142e] hover:bg-[#161c3e] text-slate-400 border-purple-900/30'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1 rounded-full ${
                    activeCategory === cat.key
                      ? 'bg-black/30 text-white'
                      : 'bg-black/20 text-slate-400'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search assets or tags..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-3 py-1.5 text-xs font-mono rounded-lg border outline-none transition-all ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-800 focus:border-purple-500'
                  : 'bg-[#0d122c] border-purple-900/50 text-cyan-200 focus:border-cyan-400/70'
              }`}
            />
          </div>
        </div>

        {/* Assets Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 scrollbar-thin">
          {filteredAssets.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <ImageIcon className="w-12 h-12 mb-2 opacity-30" />
              <p className="font-mono text-sm">No assets found matching your criteria</p>
              <button
                onClick={() => {
                  setActiveCategory('all');
                  setSearchQuery('');
                }}
                className="mt-3 text-xs text-cyan-400 hover:underline font-mono"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAssets.map(asset => {
                const isCopied = copiedId === asset.id;
                return (
                  <div
                    key={asset.id}
                    className={`rounded-xl border overflow-hidden flex flex-col group transition-all duration-200 ${
                      isLight
                        ? 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-lg'
                        : 'bg-[#090d24] border-purple-900/40 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]'
                    }`}
                  >
                    {/* Thumbnail Viewport */}
                    <div
                      className="relative h-44 w-full bg-[#03050c] flex items-center justify-center overflow-hidden cursor-pointer select-none group/thumb"
                      onClick={() => setZoomedAsset(asset)}
                    >
                      {/* Checkerboard backdrop for alpha transparency */}
                      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px]" />

                      <img
                        src={asset.src}
                        alt={asset.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover/thumb:scale-105"
                        loading="lazy"
                      />

                      {/* Hover Overlay with Preview Icon */}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <span className="px-3 py-1.5 rounded-lg bg-black/80 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-cyan-500/40 shadow-lg">
                          <Maximize2 className="w-3.5 h-3.5" /> Enlarge
                        </span>
                      </div>

                      {/* Format Badge */}
                      <span
                        className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-black font-mono tracking-wider shadow-md uppercase"
                        style={{
                          backgroundColor: `${asset.accentColor}25`,
                          color: asset.accentColor,
                          border: `1px solid ${asset.accentColor}60`
                        }}
                      >
                        {asset.format}
                      </span>

                      {/* Dimensions Badge */}
                      {asset.dimensions && (
                        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/80 text-slate-300 border border-white/10 shadow-md">
                          {asset.dimensions}
                        </span>
                      )}
                    </div>

                    {/* Metadata & Actions */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-mono font-bold text-xs sm:text-sm tracking-wide line-clamp-1">
                            {asset.name}
                          </h3>
                          <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                            {asset.fileSizeApprox}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed font-sans">
                          {asset.description}
                        </p>
                      </div>

                      {/* Tag list */}
                      <div className="flex flex-wrap gap-1">
                        {asset.tags.slice(0, 3).map(tag => (
                          <span
                            key={tag}
                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                              isLight
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-[#121735] text-purple-300 border border-purple-900/30'
                            }`}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 border-t border-slate-500/10 flex items-center gap-2">
                        <button
                          onClick={() => downloadAssetFile(asset.src, asset.src.split('/').pop() || 'asset')}
                          className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border shadow-xs ${
                            isLight
                              ? 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200'
                              : 'bg-purple-950/40 hover:bg-purple-900/60 text-purple-200 border-purple-800/40'
                          }`}
                          title="Download high-resolution file"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>

                        <button
                          onClick={() => handleCopy(asset)}
                          className={`py-1.5 px-3 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border shadow-xs ${
                            isCopied
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                              : isLight
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                                : 'bg-[#10142e] hover:bg-[#192048] text-slate-300 border-purple-900/40'
                          }`}
                          title="Copy asset URL to clipboard"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-[11px]">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[11px]">Copy URL</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer / Telemetry Bar */}
        <div
          className={`px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
            isLight ? 'bg-white border-purple-100 text-slate-500' : 'bg-[#080b20] border-purple-950/60 text-purple-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>High-Density Vector Assets & Crystalline Telemetry Matrix</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-500 text-[11px]">Hosted at /public</span>
            <button
              onClick={onClose}
              className={`px-3 py-1 rounded text-xs font-bold transition-colors cursor-pointer ${
                isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-purple-900/40 hover:bg-purple-900/70 text-cyan-200 border border-purple-500/30'
              }`}
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox / High-Res Zoom Modal */}
      {zoomedAsset && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-lg flex items-center justify-center p-4"
          onClick={() => setZoomedAsset(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center bg-[#050716] border border-cyan-500/40 rounded-2xl p-4 shadow-[0_0_50px_rgba(6,182,212,0.4)]"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setZoomedAsset(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 hover:bg-red-500 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <img
              src={zoomedAsset.src}
              alt={zoomedAsset.name}
              className="max-h-[70vh] w-auto object-contain rounded-lg shadow-2xl"
            />

            <div className="mt-4 w-full flex items-center justify-between gap-4 font-mono">
              <div>
                <h4 className="text-sm font-bold text-white">{zoomedAsset.name}</h4>
                <p className="text-xs text-slate-400">{zoomedAsset.dimensions} • {zoomedAsset.fileSizeApprox} • {zoomedAsset.format}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadAssetFile(zoomedAsset.src, zoomedAsset.src.split('/').pop() || 'asset')}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-400/50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Full Res
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
