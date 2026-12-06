import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function resolveViteBase(): string {
  if (process.env.VITE_BASE_PATH) {
    return process.env.VITE_BASE_PATH;
  }
  if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY) {
    const [owner = '', repo = ''] = process.env.GITHUB_REPOSITORY.split('/');
    if (repo && owner && repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      return '/';
    }
    if (repo) {
      return `/${repo}/`;
    }
  }
  return '/';
}

function createSpaFallback404Plugin(basePath: string): Plugin {
  return {
    name: 'emit-spa-fallback-404',
    async writeBundle(outputOptions) {
      const outDir = outputOptions.dir || path.resolve(process.cwd(), 'dist');
      const fallbackHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Redirecting…</title>
  <script>
    (function () {
      var base = ${JSON.stringify(basePath)};
      var normalizedBase = base.replace(/\\/+$/, '');
      var pathname = window.location.pathname || '/';
      var subRoute = pathname;
      if (normalizedBase && pathname.toLowerCase().indexOf(normalizedBase.toLowerCase()) === 0) {
        subRoute = pathname.slice(normalizedBase.length) || '/';
      }
      if (subRoute.charAt(0) !== '/') subRoute = '/' + subRoute;
      var target =
        base +
        '?__spa_route=' +
        encodeURIComponent(subRoute + (window.location.search || '')) +
        (window.location.hash || '');
      window.location.replace(target);
    })();
  </script>
</head>
<body></body>
</html>
`;
      await fs.writeFile(path.join(outDir, '404.html'), fallbackHtml, 'utf-8');
    },
  };
}

const resolvedBase = resolveViteBase();

// https://vitejs.dev/config/
export default defineConfig({
  base: resolvedBase,
  appType: 'spa',
  plugins: [react(), createSpaFallback404Plugin(resolvedBase)],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
  },
});
