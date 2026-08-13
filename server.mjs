#!/usr/bin/env node
/**
 * Servidor estático mínimo para previsualizar dist/ en local.
 * Sin dependencias. Uso: npm run dev  →  http://localhost:4321
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT) || 4321;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml':  'application/xml; charset=utf-8',
  '.txt':  'text/plain; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.jpg':  'image/jpeg', '.jpeg': 'image/jpeg',
  '.png':  'image/png',  '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico':  'image/x-icon',
  '.mp4':  'video/mp4',  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(DIST)) {
  console.error('\n  No existe dist/. Ejecuta primero:  npm run build\n');
  process.exit(1);
}

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';

  // Nunca salir de dist/
  const file = path.join(DIST, path.normalize(rel).replace(/^([/\\])+/, ''));
  if (!file.startsWith(DIST)) { res.writeHead(403).end('Forbidden'); return; }

  fs.readFile(file, (err, buf) => {
    if (err) {
      const notFound = path.join(DIST, '404.html');
      if (fs.existsSync(notFound)) {
        res.writeHead(404, { 'Content-Type': TYPES['.html'] });
        res.end(fs.readFileSync(notFound));
      } else {
        res.writeHead(404, { 'Content-Type': TYPES['.html'] }).end('<h1>404</h1>');
      }
      return;
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(buf);
  });
}).listen(PORT, () => {
  console.log(`\n  Sirviendo dist/ en  \x1b[36mhttp://localhost:${PORT}\x1b[0m`);
  console.log('  Ctrl+C para detener.\n');
});
