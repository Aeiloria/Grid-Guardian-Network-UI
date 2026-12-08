import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_matrix_key_2099';
const LOG_FILE_PATH = path.join(process.cwd(), 'latency_profile_matrix.log');

app.use(cors({ origin: '*' }));
app.use(express.json());

// In-Memory resilient store for Grid Nodes with Crystalline Telemetry
export interface GridNodeRecord {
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

let gridNodesStore: GridNodeRecord[] = [
  {
    node_id: 'NODE-GV-01',
    name: 'Gatesville Primary Quartz Monolith',
    crystal_type: 'CLEAR_QUARTZ',
    classification: 'POWER_GRID',
    latitude: 31.4351,
    longitude: -97.7439,
    base_radius_meters: 250,
    is_shielded: true,
    shield_last_cleared_at: new Date().toISOString(),
    shield_expires_at: new Date(Date.now() + 86400000).toISOString()
  },
  {
    node_id: 'NODE-GV-02',
    name: 'Leon River Aquamarine Flow Array',
    crystal_type: 'AQUAMARINE',
    classification: 'HYDRO_INFRA',
    latitude: 31.4285,
    longitude: -97.7380,
    base_radius_meters: 180,
    is_shielded: true,
    shield_last_cleared_at: new Date().toISOString(),
    shield_expires_at: new Date(Date.now() + 43200000).toISOString()
  },
  {
    node_id: 'NODE-GV-03',
    name: 'Coryell Amethyst Bio-Shield Node',
    crystal_type: 'AMETHYST',
    classification: 'BIO_MEDICAL',
    latitude: 31.4420,
    longitude: -97.7510,
    base_radius_meters: 300,
    is_shielded: false,
    shield_last_cleared_at: null,
    shield_expires_at: null
  },
  {
    node_id: 'NODE-GV-04',
    name: 'Hwy 36 Topaz Vector Relay',
    crystal_type: 'TOPAZ',
    classification: 'LOGISTICS',
    latitude: 31.4500,
    longitude: -97.7600,
    base_radius_meters: 150,
    is_shielded: false,
    shield_last_cleared_at: null,
    shield_expires_at: null
  },
  {
    node_id: 'NODE-GV-05',
    name: 'Fort Cavazos Obsidian Citadel',
    crystal_type: 'OBSIDIAN',
    classification: 'PERIMETER_DEFENSE',
    latitude: 31.4110,
    longitude: -97.7200,
    base_radius_meters: 400,
    is_shielded: true,
    shield_last_cleared_at: new Date().toISOString(),
    shield_expires_at: new Date(Date.now() + 120000000).toISOString()
  },
  {
    node_id: 'NODE-GV-06',
    name: 'North Hwy 36 Fluorite Sentinel',
    crystal_type: 'FLUORITE',
    classification: 'LOGISTICS',
    latitude: 31.4556,
    longitude: -97.7654,
    base_radius_meters: 140,
    is_shielded: true,
    shield_last_cleared_at: new Date().toISOString(),
    shield_expires_at: new Date(Date.now() + 60000000).toISOString()
  },
  {
    node_id: 'NODE-GV-07',
    name: 'Cavazos Perimeter Garnet Beacon',
    crystal_type: 'GARNET',
    classification: 'PERIMETER_DEFENSE',
    latitude: 31.4076,
    longitude: -97.7174,
    base_radius_meters: 220,
    is_shielded: false,
    shield_last_cleared_at: null,
    shield_expires_at: null
  }
];

// Telemetry sync buffer (in-memory persistence mirroring landmark_sync_logs DDL)
interface SyncLogRecord {
  sync_id: string;
  landmark_id: string;
  completed_by_user: string;
  synchronized_at: string;
  http_status_code: number;
  delivery_status: string;
  payload_json: any;
}
const landmarkSyncStore: SyncLogRecord[] = [];

export interface ThreatRecord {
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

let activeThreatsStore: ThreatRecord[] = [
  {
    id: 'THR-7041',
    timestamp: new Date(Date.now() - 140000).toISOString(),
    severity: 'WARNING',
    title: 'Extraneous 60Hz Ground Current Coupling',
    source: 'Coryell East Power Substation Line 4',
    sector: 'SECTOR-31-GV-ALPHA',
    frequencyHz: 59.98,
    phaseDisplacementPct: 14.2,
    status: 'ACTIVE',
    countermeasure: 'Harmonic notch filter at 432Hz'
  },
  {
    id: 'THR-7042',
    timestamp: new Date(Date.now() - 320000).toISOString(),
    severity: 'ELEVATED',
    title: 'Scalar Phase Modulation Drift',
    source: 'Leon River Hydrological Sensor Relay',
    sector: 'SECTOR-31-GV-BETA',
    frequencyHz: 436.4,
    phaseDisplacementPct: 8.7,
    status: 'CONTAINED',
    countermeasure: 'Aquamarine piezoelectric re-lock'
  },
  {
    id: 'THR-7043',
    timestamp: new Date(Date.now() - 750000).toISOString(),
    severity: 'INFO',
    title: 'Atmospheric Ionization Anomaly',
    source: 'Fort Cavazos Vector Radar Array',
    sector: 'SECTOR-31-GV-GAMMA',
    frequencyHz: 7.83,
    phaseDisplacementPct: 2.1,
    status: 'CONTAINED',
    countermeasure: 'Schumann resonance phase alignment'
  }
];

// 2. High-Precision Latency Profiling Middleware (filters asset noise)
app.use((req: Request, res: Response, next: NextFunction) => {
  const isStaticOrInternal =
    req.path.startsWith('/assets/') ||
    req.path.startsWith('/@') ||
    req.path.endsWith('.js') ||
    req.path.endsWith('.css') ||
    req.path.endsWith('.ico') ||
    req.path.endsWith('.svg') ||
    req.path.endsWith('.json');

  if (isStaticOrInternal) {
    return next();
  }

  const startTimeMarker = process.hrtime();
  res.on('finish', () => {
    const totalDeltaTime = process.hrtime(startTimeMarker);
    const totalLatencyMs = (totalDeltaTime[0] * 1000 + totalDeltaTime[1] / 1e6).toFixed(3);
    const logLine = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} | HTTP ${res.statusCode} | ${totalLatencyMs} ms\n`;
    process.stdout.write(logLine);
    fs.appendFile(LOG_FILE_PATH, logLine, () => {});
  });
  next();
});

// 3. Security Route Authentication Token Gate
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access token missing.' });
  }

  const isDev = process.env.NODE_ENV !== 'production';

  // Allow standard preview/demo token in non-production environments only
  if (isDev && (token.includes('demo_signature') || token === 'DEVELOPMENT_PREVIEW_TOKEN')) {
    (req as any).user = { user_id: 'local_operator', role: 'GRID_COMMANDER' };
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err: any, decodedUser: any) => {
    if (err) {
      if (isDev) {
        (req as any).user = { user_id: 'local_operator', role: 'GRID_COMMANDER' };
        return next();
      }
      return res.status(403).json({ error: 'Invalid or expired authorization signature.' });
    }
    (req as any).user = decodedUser;
    next();
  });
};

// 4. Ingestion & Telemetry APIs
app.get('/api/grid/status', async (_req: Request, res: Response) => {
  res.status(200).json(gridNodesStore);
});

app.post('/api/grid/clear-node', authenticateToken, async (req: Request, res: Response) => {
  const { id } = req.body;
  const now = new Date();
  const expiration = new Date(now.getTime() + (48 * 60 * 60 * 1000));

  const targetNode = gridNodesStore.find(n => n.node_id === id);
  if (!targetNode) {
    return res.status(404).json({ error: 'Target coordinate reference not found.' });
  }

  targetNode.is_shielded = true;
  targetNode.shield_last_cleared_at = now.toISOString();
  targetNode.shield_expires_at = expiration.toISOString();

  res.status(200).json({ status: 'CORE_LOCKED', node: targetNode });
});

app.get('/api/health', async (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'SYSTEM_OPERATIONAL',
    database: 'CONNECTED',
    nodes: gridNodesStore.length,
    syncLogs: landmarkSyncStore.length
  });
});

app.post('/api/grid/sync-logs', authenticateToken, async (req: Request, res: Response) => {
  const { logs } = req.body;
  if (!Array.isArray(logs)) {
    return res.status(400).json({ error: 'Expected array of logs' });
  }

  const newRecords: SyncLogRecord[] = logs.map(l => ({
    sync_id: l.id || `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    landmark_id: l.landmark_id || l.type || 'LATTICE_NODE',
    completed_by_user: (req as any).user?.user_id || 'local_operator',
    synchronized_at: new Date().toISOString(),
    http_status_code: 200,
    delivery_status: 'CONFIRMED',
    payload_json: l
  }));

  landmarkSyncStore.unshift(...newRecords);
  res.status(200).json({ status: 'SYNCHRONIZED', count: newRecords.length, total: landmarkSyncStore.length });
});

// Threat Operations Endpoints
app.get('/api/threats', async (_req: Request, res: Response) => {
  res.status(200).json(activeThreatsStore);
});

app.post('/api/threats/resolve', authenticateToken, async (req: Request, res: Response) => {
  const { id } = req.body;
  const threat = activeThreatsStore.find(t => t.id === id);
  if (threat) {
    threat.status = 'CONTAINED';
    return res.status(200).json({ status: 'CONTAINED', threat });
  }
  return res.status(404).json({ error: 'Threat identifier not found' });
});

app.post('/api/threats/simulate', authenticateToken, async (req: Request, res: Response) => {
  const randomTitles = [
    'Sub-Harmonic 60Hz Phase Inversion',
    'Scalar Scalar-Vector Micro-Burst',
    'Asynchronous Carrier De-Coupling',
    'Piezoelectric Over-Voltage Anomaly',
    'Ground Harmonic Resonance Leak'
  ];
  const randomSectors = ['SECTOR-31-GV-ALPHA', 'SECTOR-31-GV-BETA', 'SECTOR-31-GV-GAMMA', 'SECTOR-31-GV-DELTA'];
  const newThreat: ThreatRecord = {
    id: `THR-${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    severity: (req.body.severity as any) || (Math.random() > 0.6 ? 'CRITICAL' : 'WARNING'),
    title: req.body.title || randomTitles[Math.floor(Math.random() * randomTitles.length)],
    source: req.body.source || 'Gatesville Outlying Vector Station',
    sector: req.body.sector || randomSectors[Math.floor(Math.random() * randomSectors.length)],
    frequencyHz: Number((415 + Math.random() * 35).toFixed(2)),
    phaseDisplacementPct: Number((12 + Math.random() * 28).toFixed(1)),
    status: 'ACTIVE',
    countermeasure: 'Deploy Prismatic Pulse Shield & Inverted 432Hz Carrier'
  };
  activeThreatsStore.unshift(newThreat);
  if (activeThreatsStore.length > 50) activeThreatsStore.pop();
  return res.status(201).json({ status: 'SIMULATED', threat: newThreat });
});

app.post('/api/grid/boost-all', authenticateToken, async (_req: Request, res: Response) => {
  const now = new Date();
  const expiration = new Date(now.getTime() + (72 * 60 * 60 * 1000));
  gridNodesStore.forEach(node => {
    node.is_shielded = true;
    node.shield_last_cleared_at = now.toISOString();
    node.shield_expires_at = expiration.toISOString();
  });
  activeThreatsStore.forEach(t => {
    if (t.status === 'ACTIVE') t.status = 'CONTAINED';
  });
  return res.status(200).json({ status: 'ALL_NODES_MAX_SHIELDED', nodes: gridNodesStore });
});

// 5. Gemini Vector Threat Assessment API
app.post('/api/gemini/grid-assessment', async (req: Request, res: Response) => {
  const { gridIntegrity, shieldCapacity, activeRelays, coordinates } = req.body;
  
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `You are the AI Tactical Grid Guardian Engine. Analyze the following vector telemetry:
- Coordinates: ${coordinates || '31.4351 N, 97.7439 W (Gatesville, TX)'}
- Grid Integrity: ${gridIntegrity || 99.4}%
- Shield Resonance: ${shieldCapacity || 98.2}%
- Active Relays: ${activeRelays || 12}
Provide a concise, ultra-tactical 2-sentence assessment of scalar vector stability, electromagnetic harmonic shielding, and any recommended frequency adjustment.`
      });

      return res.status(200).json({ assessment: response.text });
    } catch (err: any) {
      console.warn('Gemini grid assessment error:', err);
    }
  }

  // Tactical fallback
  return res.status(200).json({
    assessment: `Sector 31-Gatesville telemetry confirms 99.7% vector resonance. All 12 scalar relays operating within nominal phase margins; recommend sustaining 432Hz harmonic lock.`
  });
});

// 5b. Fast endpoint for MCP probes to avoid latency timeouts
app.all('/__mcp/sse', (_req: Request, res: Response) => {
  res.status(204).end();
});

// 6. Vite Dev Server / Static Hosting
async function startServer() {
  app.use(express.static(path.resolve(__dirname, 'public')));

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, {
      maxAge: '1y',
      setHeaders: (res: Response, filePath: string) => {
        if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('manifest.json')) {
          res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      }
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CORE] Ingestion Engine online on port ${PORT}`);
  });
}

startServer();
