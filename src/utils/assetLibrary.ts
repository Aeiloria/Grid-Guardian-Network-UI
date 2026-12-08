/**
 * Grid Guardian Network UI - Asset Registry & Library Utility
 * Catalogs all visual, telemetry, branding, and acoustic assets across the network.
 */

export type AssetCategory = 'all' | 'branding' | 'icons' | 'wallpapers' | 'vector' | 'telemetry';

export interface AssetItem {
  id: string;
  name: string;
  category: Exclude<AssetCategory, 'all'>;
  src: string;
  format: 'PNG' | 'JPG' | 'SVG' | 'AUDIO';
  dimensions?: string;
  fileSizeApprox: string;
  description: string;
  tags: string[];
  accentColor: string;
  purpose: string;
}

export const ASSET_LIBRARY_ITEMS: AssetItem[] = [
  {
    id: 'banner-png',
    name: 'Command Array Hero Banner',
    category: 'branding',
    src: '/banner.png',
    format: 'PNG',
    dimensions: '1376 × 768',
    fileSizeApprox: '1.6 MB',
    description: 'Ultra-modern 16:9 cyber defense telemetry banner featuring vector node arrays, scalar modulations, and crystalline geometric core.',
    tags: ['banner', 'hero', 'opengraph', 'telemetry', 'widescreen'],
    accentColor: '#06b6d4',
    purpose: 'Hero banner, GitHub README, social card metadata (og:image / twitter:image).'
  },
  {
    id: 'splash-bg-png',
    name: 'Scalar Wave Telemetry Grid',
    category: 'wallpapers',
    src: '/splash-bg.png',
    format: 'PNG',
    dimensions: '1376 × 768',
    fileSizeApprox: '1.4 MB',
    description: 'High-density 3D digital perspective grid with glowing cyan and violet network nodes on aerospace obsidian.',
    tags: ['wallpaper', 'grid', 'background', 'splash', 'darkmode'],
    accentColor: '#a855f7',
    purpose: 'Full-bleed app wallpaper, splash loading backdrop, and console background.'
  },
  {
    id: 'app-icon-png',
    name: 'Grid Guardian Master Emblem',
    category: 'icons',
    src: '/app-icon.png',
    format: 'PNG',
    dimensions: '512 × 512',
    fileSizeApprox: '158 KB',
    description: 'High-resolution app icon featuring the crystalline prism and diamond vector shield with neon iridescence.',
    tags: ['icon', 'emblem', 'logo', '512px', 'branding'],
    accentColor: '#22d3ee',
    purpose: 'Master application launcher emblem and distribution packaging.'
  },
  {
    id: 'icon-512-png',
    name: 'PWA Standard & Maskable Icon',
    category: 'icons',
    src: '/icon-512.png',
    format: 'PNG',
    dimensions: '512 × 512',
    fileSizeApprox: '158 KB',
    description: 'Production PWA manifest icon formatted for Android splash screens, desktop install prompts, and app drawers.',
    tags: ['pwa', 'icon', 'android', 'maskable', 'manifest'],
    accentColor: '#ec4899',
    purpose: 'Progressive Web App installation and home screen shortcut.'
  },
  {
    id: 'icon-192-png',
    name: 'PWA Mobile Launcher Icon',
    category: 'icons',
    src: '/icon-192.png',
    format: 'PNG',
    dimensions: '192 × 192',
    fileSizeApprox: '33 KB',
    description: 'Optimized raster icon for mobile task switchers, notification badges, and compact launcher tiles.',
    tags: ['pwa', 'mobile', 'icon', '192px', 'launcher'],
    accentColor: '#06b6d4',
    purpose: 'Mobile PWA homescreen icon.'
  },
  {
    id: 'apple-touch-icon-png',
    name: 'Apple Touch Home Screen Icon',
    category: 'icons',
    src: '/apple-touch-icon.png',
    format: 'PNG',
    dimensions: '180 × 180',
    fileSizeApprox: '29 KB',
    description: 'Strict specification PNG asset formatted for iOS Safari bookmarks and iPhone/iPad home screens.',
    tags: ['apple', 'ios', 'safari', 'touch-icon'],
    accentColor: '#a855f7',
    purpose: 'iOS Add-to-Home-Screen icon.'
  },
  {
    id: 'favicon-png',
    name: 'Browser Tab Favicon (PNG)',
    category: 'icons',
    src: '/favicon.png',
    format: 'PNG',
    dimensions: '64 × 64',
    fileSizeApprox: '5.8 KB',
    description: 'Compact high-contrast crystalline glyph for browser tabs and bookmark bars.',
    tags: ['favicon', 'tab', 'browser', 'compact'],
    accentColor: '#22d3ee',
    purpose: 'Browser tab and bookmark icon.'
  },
  {
    id: 'icon-svg',
    name: 'Prismatic Crystal Monolith (Vector)',
    category: 'vector',
    src: '/icon.svg',
    format: 'SVG',
    dimensions: 'Scalable Vector (512x512 ViewBox)',
    fileSizeApprox: '1.2 KB',
    description: 'Infinite-resolution SVG asset featuring linear and radial gradients with vector diamond shield polygon paths.',
    tags: ['svg', 'vector', 'scalable', 'gradients'],
    accentColor: '#38bdf8',
    purpose: 'Scalable vector branding, print, sharp retina displays, and animation.'
  },
  {
    id: 'banner-jpg',
    name: 'Command Array Banner (Optimized JPG)',
    category: 'branding',
    src: '/banner.jpg',
    format: 'JPG',
    dimensions: '1376 × 768',
    fileSizeApprox: '814 KB',
    description: 'Compressed JPEG formulation of the primary telemetry banner for low-bandwidth vector links.',
    tags: ['banner', 'jpg', 'compressed', 'low-bandwidth'],
    accentColor: '#06b6d4',
    purpose: 'Bandwidth-conscious network transmissions.'
  },
  {
    id: 'splash-bg-jpg',
    name: 'Scalar Wave Grid (Optimized JPG)',
    category: 'wallpapers',
    src: '/splash-bg.jpg',
    format: 'JPG',
    dimensions: '1376 × 768',
    fileSizeApprox: '715 KB',
    description: 'High-speed JPEG telemetry backdrop optimized for immediate cold-start load times.',
    tags: ['wallpaper', 'jpg', 'fast-load'],
    accentColor: '#a855f7',
    purpose: 'Fast cold-start backdrop rendering.'
  }
];

/**
 * Filter assets by category and search keyword
 */
export function filterAssets(category: AssetCategory = 'all', query: string = ''): AssetItem[] {
  let list = ASSET_LIBRARY_ITEMS;
  if (category !== 'all') {
    list = list.filter(item => item.category === category);
  }
  if (query.trim()) {
    const q = query.toLowerCase().trim();
    list = list.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q)) ||
        item.format.toLowerCase().includes(q)
    );
  }
  return list;
}

/**
 * Trigger immediate client-side file download
 */
export async function downloadAssetFile(url: string, filename: string): Promise<void> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objectUrl);
  } catch {
    // Fallback direct link download
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}
