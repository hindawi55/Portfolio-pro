import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function isSpaDocumentRequest(req: Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const reqPath = req.path || '/';
  if (reqPath.startsWith('/api/')) return false;
  if (
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/node_modules/')
  ) {
    return false;
  }
  const ext = path.extname(reqPath);
  if (ext && ext.toLowerCase() !== '.html') return false;
  return true;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  const isProduction = process.env.NODE_ENV === 'production';
  const rootDir = __dirname;
  const distDir = path.resolve(rootDir, 'dist');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: isProduction ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found' });
  });

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      root: rootDir,
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(vite.middlewares);

    // Explicit SPA catch-all after Vite middlewares so /admin, /developer, and /studio always resolve 200 OK
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (!isSpaDocumentRequest(req)) {
        next();
        return;
      }

      try {
        const indexPath = path.resolve(rootDir, 'index.html');
        const template = await fs.readFile(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '7d',
      })
    );

    const distIndexPath = path.resolve(distDir, 'index.html');
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (!isSpaDocumentRequest(req)) {
        next();
        return;
      }

      try {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(distIndexPath, (err) => {
          if (err) next(err);
        });
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.info(`[Server] Listening on http://${HOST}:${PORT} (${isProduction ? 'prod' : 'dev'})`);
  });
}

void startServer();
