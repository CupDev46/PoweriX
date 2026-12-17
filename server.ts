import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { createServer as createViteServer } from 'vite';
import { getExternalIntegrationFlags, queryConfiguredExternalCatalogs } from './server/externalCatalogs.ts';
import { VERIFIED_OFFICIAL_SOURCES, VERIFIED_PRODUCTS } from './src/data/verifiedCatalog.ts';
import { executeCatalogSearch } from './src/lib/searchEngine.ts';
import type { Product, SearchFilters } from './src/types/catalog.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (ip.startsWith('172.')) {
    const second = Number(ip.split('.')[1]);
    if (second >= 16 && second <= 31) return true;
  }
  const lower = ip.toLowerCase();
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
  if (lower.startsWith('::ffff:')) {
    return isPrivateOrLoopbackIp(lower.slice(7));
  }
  return false;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Private or internal hostnames are blocked.');
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrLoopbackIp(hostname)) {
      throw new Error('Private or loopback IP addresses are blocked.');
    }
    return parsed;
  }
  const records = await dns.lookup(hostname, { all: true });
  if (!records.length || records.some((r) => isPrivateOrLoopbackIp(r.address))) {
    throw new Error('Resolved destination IP is blocked.');
  }
  return parsed;
}

async function checkUrlReachability(rawUrl: string): Promise<{
  ok: boolean;
  status: number;
  statusText: string;
  checkedUrl: string;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    const safeUrl = await assertSafeExternalUrl(rawUrl);
    let response = await fetch(safeUrl.toString(), {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'POWERIX-Catalog-Verifier/1.0',
      },
    });
    if (response.status === 405 || response.status === 403) {
      response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(5000),
        headers: {
          'User-Agent': 'POWERIX-Catalog-Verifier/1.0',
        },
      });
    }
    return {
      ok: response.status >= 200 && response.status < 400,
      status: response.status,
      statusText: response.statusText || 'OK',
      checkedUrl: safeUrl.toString(),
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      statusText: 'Unreachable',
      checkedUrl: rawUrl,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      integrations: getExternalIntegrationFlags(),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/search', async (req, res) => {
    try {
      const body = req.body as SearchFilters & {
        customProducts?: Product[];
        includeExternal?: boolean;
      };
      const mergedMap = new Map<string, Product>();
      for (const p of VERIFIED_PRODUCTS) mergedMap.set(p.id, p);
      if (Array.isArray(body.customProducts)) {
        for (const p of body.customProducts.slice(0, 300)) {
          if (p && typeof p.id === 'string' && typeof p.name === 'string') {
            mergedMap.set(p.id, p);
          }
        }
      }

      let externalProvidersUsed: string[] = [];
      let externalErrors: string[] = [];
      if (body.includeExternal !== false && typeof body.query === 'string' && body.query.trim().length >= 2) {
        const ext = await queryConfiguredExternalCatalogs(body.query.trim());
        externalProvidersUsed = ext.providersUsed;
        externalErrors = ext.errors;
        for (const p of ext.products) {
          if (!mergedMap.has(p.id)) {
            mergedMap.set(p.id, p);
          }
        }
      }

      const result = executeCatalogSearch(Array.from(mergedMap.values()), body);
      res.json({
        ...result,
        externalProvidersUsed,
        externalErrors,
      });
    } catch (error) {
      console.error('Search API error:', error);
      res.status(400).json({ error: 'Invalid search request.' });
    }
  });

  app.post('/api/validate-url', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'A valid URL is required.' });
      return;
    }
    const result = await checkUrlReachability(rawUrl);
    res.json(result);
  });

  app.post('/api/sync/run', async (req, res) => {
    const sourceId = typeof req.body?.sourceId === 'string' ? req.body.sourceId : '';
    const sourceUrl = typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl : '';
    const sourceType = typeof req.body?.sourceType === 'string' ? req.body.sourceType : '';
    const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName : 'Manufacturer';

    const matched = VERIFIED_OFFICIAL_SOURCES.find((s) => s.id === sourceId);
    const targetUrl = sourceUrl || matched?.sourceUrl || '';
    const targetType = sourceType || matched?.sourceType || 'manual';

    if (targetType === 'official_api') {
      const flags = getExternalIntegrationFlags();
      if (!flags.nexarConfigured && !flags.digikeyConfigured && !flags.mouserConfigured) {
        res.json({
          status: 'attention_required',
          recordsChecked: 0,
          recordsUpdated: 0,
          message: `${companyName} API integration requires server credentials (configure NEXAR_CLIENT_ID / DIGIKEY_CLIENT_ID / MOUSER_SEARCH_API_KEY in environment secrets).`,
          checkedAt: new Date().toISOString(),
        });
        return;
      }

      const liveCheck = await queryConfiguredExternalCatalogs(companyName);
      if (liveCheck.products.length > 0) {
        res.json({
          status: 'success',
          recordsChecked: liveCheck.products.length,
          recordsUpdated: liveCheck.products.length,
          message: `Live API check via ${liveCheck.providersUsed.join(', ')} returned ${liveCheck.products.length} component records for ${companyName}.`,
          checkedAt: new Date().toISOString(),
        });
        return;
      }
      if (liveCheck.errors.length > 0) {
        res.json({
          status: 'attention_required',
          recordsChecked: 0,
          recordsUpdated: 0,
          message: `API check warning: ${liveCheck.errors.join(' | ')}`,
          checkedAt: new Date().toISOString(),
        });
        return;
      }
    }

    if (!targetUrl) {
      res.json({
        status: 'skipped',
        recordsChecked: 0,
        recordsUpdated: 0,
        message: `No external feed URL configured for ${companyName}. Manage records via CSV/JSON import or manual entry.`,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const reachability = await checkUrlReachability(targetUrl);
    if (reachability.ok) {
      res.json({
        status: 'success',
        recordsChecked: 1,
        recordsUpdated: 0,
        message: `Verified official endpoint ${reachability.checkedUrl} responded HTTP ${reachability.status} in ${reachability.latencyMs}ms.`,
        checkedAt: new Date().toISOString(),
      });
    } else {
      res.json({
        status: 'attention_required',
        recordsChecked: 1,
        recordsUpdated: 0,
        message: `Endpoint check returned ${reachability.status || 'network error'} (${reachability.error || reachability.statusText}). Manual CSV/JSON import remains available.`,
        checkedAt: new Date().toISOString(),
      });
    }
  });

  app.post('/api/sync/cron', async (req, res) => {
    const cronSecret = process.env.SYNC_CRON_SECRET;
    if (!cronSecret) {
      res.status(503).json({ error: 'SYNC_CRON_SECRET is not configured on the server.' });
      return;
    }
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const headerSecret = typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : '';
    if (bearer !== cronSecret && headerSecret !== cronSecret) {
      res.status(401).json({ error: 'Unauthorized cron trigger.' });
      return;
    }

    const checks = await Promise.all(
      VERIFIED_OFFICIAL_SOURCES.slice(0, 6).map(async (src) => {
        const check = await checkUrlReachability(src.sourceUrl);
        return {
          sourceId: src.id,
          companyName: src.companyName,
          ok: check.ok,
          status: check.status,
          latencyMs: check.latencyMs,
        };
      }),
    );

    res.json({
      status: 'completed',
      checkedCount: checks.length,
      results: checks,
      timestamp: new Date().toISOString(),
    });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`POWERIX server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
