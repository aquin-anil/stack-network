import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  normalizeMcStatusResponse,
  sanitizeSafeUrl,
  validateAndSanitizeCustomCss,
  validateMinecraftUsername,
  validateServerHost,
} from './src/utils/networkLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// Baseline browser security headers (iframe-compatible)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Bounded in-memory sliding-window rate limiter per IP
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneRateBuckets(now: number) {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [key, entry] of rateBuckets.entries()) {
    if (now > entry.resetAt) {
      rateBuckets.delete(key);
    }
    if (rateBuckets.size < MAX_RATE_BUCKETS * 0.75) break;
  }
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    rateBuckets.clear();
  }
}

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    pruneRateBuckets(now);
    const bucket = rateBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'stack-cloud' });
});

// Real Minecraft Java & Bedrock Server Status proxy (via api.mcstatus.io)
app.get('/api/server-status', rateLimit(40, 60_000), async (req, res) => {
  const edition = req.query.edition === 'bedrock' ? 'bedrock' : 'java';
  const host = String(req.query.host || '').trim();
  const portRaw = req.query.port ? Number(req.query.port) : edition === 'bedrock' ? 19132 : 25565;

  const hostCheck = validateServerHost(host);
  if (!hostCheck.valid) {
    res.status(400).json({ error: hostCheck.reason });
    return;
  }

  const port = Number.isInteger(portRaw) && portRaw >= 1 && portRaw <= 65535 ? portRaw : edition === 'bedrock' ? 19132 : 25565;
  const target =
    edition === 'bedrock'
      ? `${encodeURIComponent(host)}:${port}`
      : port === 25565
        ? encodeURIComponent(host)
        : `${encodeURIComponent(host)}:${port}`;

  const endpoint = `https://api.mcstatus.io/v2/status/${edition}/${target}`;
  const started = Date.now();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json', 'User-Agent': 'StackCloud-Network-Web/1.0' },
      redirect: 'error',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const latencyMs = Date.now() - started;
    if (!response.ok) {
      res.json({
        online: false,
        edition,
        host,
        port,
        playersOnline: null,
        playersMax: null,
        version: null,
        motd: null,
        latencyMs,
        checkedAt: new Date().toISOString(),
        source: 'unreachable',
        error: `Status service responded with HTTP ${response.status}`,
      });
      return;
    }

    const raw = (await response.json()) as Record<string, unknown>;
    res.json(normalizeMcStatusResponse(raw, edition, host, port, latencyMs));
  } catch {
    res.json({
      online: false,
      edition,
      host,
      port,
      playersOnline: null,
      playersMax: null,
      version: null,
      motd: null,
      latencyMs: Date.now() - started,
      checkedAt: new Date().toISOString(),
      source: 'unreachable',
      error: 'Status service unreachable or timed out.',
    });
  }
});

// Real Mojang UUID lookup for linking Minecraft accounts
app.get('/api/mc-player/:username', rateLimit(30, 60_000), async (req, res) => {
  const username = String(req.params.username || '').trim();
  if (!validateMinecraftUsername(username)) {
    res.status(400).json({ error: 'Minecraft usernames must be 3–16 letters, numbers, or underscores.' });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`,
      { redirect: 'error', signal: controller.signal },
    );
    clearTimeout(timer);

    if (response.status === 404 || response.status === 204) {
      res.status(404).json({ error: 'Minecraft Java account not found in Mojang directory.' });
      return;
    }
    if (!response.ok) {
      res.status(502).json({ error: 'Unable to verify Minecraft profile right now.' });
      return;
    }

    const profile = (await response.json()) as { id?: string; name?: string };
    if (typeof profile.id !== 'string' || typeof profile.name !== 'string') {
      res.status(502).json({ error: 'Invalid response from Mojang profile directory.' });
      return;
    }
    const dashedUuid = profile.id.replace(
      /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i,
      '$1-$2-$3-$4-$5',
    );
    res.json({ username: profile.name, uuid: dashedUuid, verified: true });
  } catch {
    res.status(502).json({ error: 'Mojang lookup timed out.' });
  }
});

// Real Discord Guild Widget proxy (requires numeric Guild ID with widget enabled)
app.get('/api/discord-widget/:guildId', rateLimit(20, 60_000), async (req, res) => {
  const guildId = String(req.params.guildId || '').trim();
  if (!/^\d{15,22}$/.test(guildId)) {
    res.status(400).json({ available: false, error: 'Invalid Discord Guild ID format.' });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`https://discord.com/api/guilds/${guildId}/widget.json`, {
      redirect: 'error',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      res.json({
        available: false,
        error: 'Discord Server Widget is disabled or Guild ID is not public.',
      });
      return;
    }

    const data = (await response.json()) as {
      name?: string;
      presence_count?: number;
      instant_invite?: string;
      members?: Array<{ username: string; status: string }>;
    };

    const safeInvite = sanitizeSafeUrl(data.instant_invite, { allowRelative: false, allowHttp: false });

    res.json({
      available: true,
      name: typeof data.name === 'string' ? data.name.slice(0, 100) : 'STACK CLOUD Discord',
      presenceCount: typeof data.presence_count === 'number' ? data.presence_count : null,
      instantInvite: safeInvite || null,
      members: Array.isArray(data.members)
        ? data.members.slice(0, 8).map((m) => ({
            username: String(m.username || '').slice(0, 40),
            status: String(m.status || 'online').slice(0, 16),
          }))
        : [],
    });
  } catch {
    res.json({ available: false, error: 'Unable to reach Discord widget API.' });
  }
});

app.post('/api/validate-css', rateLimit(30, 60_000), (req, res) => {
  if (typeof req.body?.css !== 'string') {
    res.status(400).json({ valid: false, sanitized: '', errors: ['CSS payload must be a string.'] });
    return;
  }
  const result = validateAndSanitizeCustomCss(req.body.css);
  res.json(result);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STACK CLOUD server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
