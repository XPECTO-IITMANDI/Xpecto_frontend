import http from 'node:http';
import https from 'node:https';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const compress = promisify(gzip);
const compressedAssets = new Map();

function acceptsGzip(header = '') {
  return header.split(',').some(entry => {
    const [coding, weight] = entry.trim().toLowerCase().split(/\s*;\s*q=/);
    return coding === 'gzip' && (weight === undefined || Number(weight) > 0);
  });
}

const port = Number(process.env.PORT || 4173);
// Match Vite's same-origin API and upload routes when serving the production build.
const backend = new URL(process.env.BACKEND_URL || process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:3000');
const transport = backend.protocol === 'https:' ? https : http;

/** The visitor's address. A Cloudflare tunnel on this machine connects from here and names the visitor in a header. */
function visitor({ headers, socket }) {
  const local = /^(::ffff:)?127\.|^::1$/.test(socket.remoteAddress || '');
  return (local && headers['cf-connecting-ip']) || socket.remoteAddress;
}

function proxyBackend(request, response) {
  const headers = {
    ...request.headers, host: backend.host,
    // Who is really asking, and for which address: the backend uses these for rate limits and to spot other websites.
    'x-forwarded-for': [request.headers['x-forwarded-for'], visitor(request)].filter(Boolean).join(', '),
    'x-forwarded-host': request.headers['x-forwarded-host'] || request.headers.host || '',
  };
  delete headers.connection;
  const upstream = transport.request({
    protocol: backend.protocol, hostname: backend.hostname, port: backend.port,
    method: request.method, path: request.url, headers,
  }, incoming => {
    response.writeHead(incoming.statusCode, incoming.headers);
    incoming.on('error', () => response.destroy());
    incoming.pipe(response);
  });
  upstream.on('error', () => {
    if (response.headersSent) return response.destroy();
    response.writeHead(502, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ error: { message: 'Festival backend is unavailable.' } }));
  });
  response.on('close', () => { if (!response.writableFinished) upstream.destroy(); });
  request.pipe(upstream);
}

const root = join(process.cwd(), 'dist');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
};

http.createServer(async (request, response) => {
  let pathname, version;
  try { const url = new URL(request.url || '/', 'http://localhost'); pathname = decodeURIComponent(url.pathname); version = url.searchParams.get('v'); }
  catch { response.writeHead(400).end(); return; }
  if (pathname.startsWith('/api/') || pathname.startsWith('/uploads/')) {
    proxyBackend(request, response);
    return;
  }
  const relativePath = normalize(pathname).replace(/^[/\\]+/, '');
  const filePath = join(root, relativePath);

  try {
    if (!pathname.endsWith('/')) {
      const ext = extname(filePath).toLowerCase();
      const hashed = pathname.startsWith('/assets/'), forever = hashed || pathname.startsWith('/fonts/') || (version && pathname.startsWith('/village/world/'));
      const compressible = hashed && ['.js', '.css', '.glb'].includes(ext);
      const encoded = compressible && acceptsGzip(request.headers['accept-encoding']);
      let content = encoded && compressedAssets.get(filePath);
      if (!content) {
        content = await readFile(filePath);
        if (encoded) {
          content = await compress(content);
          compressedAssets.set(filePath, content);
        }
      }
      response.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Content-Length': content.length,
        'Cache-Control': forever ? 'public, max-age=31536000, immutable' : (ext === '.html' ? 'no-cache' : 'public, max-age=86400, stale-while-revalidate=604800'),
        ...(compressible ? { 'Vary': 'Accept-Encoding' } : {}),
        ...(encoded ? { 'Content-Encoding': 'gzip' } : {}),
      });
      response.end(content);
      return;
    }
  } catch {}

  if (pathname.startsWith('/assets/')) {
    response.writeHead(404);
    response.end();
    return;
  }
  try {
    const entry = pathname === '/' || pathname === '/about' ? 'index.html' : 'app.html';
    let encoded = acceptsGzip(request.headers['accept-encoding']);
    let content;
    if (encoded) {
      try { content = await readFile(join(root, entry + '.gz')); }
      catch { encoded = false; }
    }
    if (!content) content = await readFile(join(root, entry)).catch(() => readFile(join(root, 'index.html')));
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Content-Length': content.length,
      'Vary': 'Accept-Encoding',
      ...(encoded ? { 'Content-Encoding': 'gzip' } : {}),
    });
    response.end(content);
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Build output not found');
  }
}).listen(port, '0.0.0.0', () => {
  console.log(`XPECTO frontend listening on port ${port}`);
});
