import http from 'node:http';
import https from 'node:https';
import { readFileSync, statSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

function accepts(coding, header = '') {
  return header.split(',').some(entry => {
    const [name, weight] = entry.trim().toLowerCase().split(/\s*;\s*q=/);
    return name === coding && (weight === undefined || Number(weight) > 0);
  });
}

// Files made of text, which prerender.mjs keeps compressed as well.
const text = type => /^text\/|json|xml|svg/.test(type);

// Files already read, so a popular one comes from memory. Each is checked against the disk on every request, and
// the store stops growing at 96 MB.
const kept = new Map();
let keeping = 0;
async function contents(file, tag) {
  const known = kept.get(file);
  if (known?.tag === tag) return known.content;
  const content = await readFile(file);
  if (known) { keeping -= known.content.length; kept.delete(file); }
  if (keeping + content.length <= 96 * 2 ** 20) { kept.set(file, { tag, content }); keeping += content.length; }
  return content;
}

/** Sends a file, in the smallest form that the browser understands: prerender.mjs puts a .br and a .gz next to code and pages. */
async function send(request, response, file, type, headers) {
  const wanted = request.headers['accept-encoding'];
  let coding = null, facts;
  for (const [name, end] of [['br', '.br'], ['gzip', '.gz']]) {
    if (!text(type) || !accepts(name, wanted)) continue;
    facts = await stat(file + end).catch(() => null);
    if (facts) { file += end; coding = name; break; }
  }
  facts ??= await stat(file);
  if (!facts.isFile()) throw new Error('Not a file');
  // A browser that has this version already only needs to hear so.
  const tag = `W/"${facts.size.toString(36)}-${Math.round(facts.mtimeMs).toString(36)}"`;
  const all = { ...headers, 'ETag': tag, 'X-Content-Type-Options': 'nosniff', ...(text(type) ? { 'Vary': 'Accept-Encoding' } : {}) };
  if (request.headers['if-none-match']?.split(/\s*,\s*/).includes(tag)) { response.writeHead(304, all).end(); return; }
  const content = await contents(file, tag);
  response.writeHead(200, { ...all, 'Content-Type': type, 'Content-Length': content.length, ...(coding ? { 'Content-Encoding': coding } : {}) });
  response.end(request.method === 'HEAD' ? undefined : content);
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

// What every page needs first: its fonts and its styles. Sent with the page, so a proxy that gives early hints (such
// as Cloudflare) can tell the browser before the page itself arrives. Read again whenever the build changes.
let first = '', built = 0;
function hints() {
  try {
    const page = join(root, 'app.html'), changed = statSync(page).mtimeMs;
    if (changed === built) return first;
    const html = readFileSync(page, 'utf8');
    const fonts = [...html.matchAll(/<link rel="preload" href="([^"]+\.woff2)"/g)].map(([, href]) => `<${href}>; rel=preload; as=font; type="font/woff2"; crossorigin`);
    const styles = [...html.matchAll(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"/g)].map(([, href]) => `<${href}>; rel=preload; as=style; crossorigin`);
    built = changed;
    return first = [...fonts, ...styles].join(', ');
  } catch { return ''; }
}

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
  '.avif': 'image/avif',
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
      const forever = pathname.startsWith('/assets/') || pathname.startsWith('/fonts/') || (version && pathname.startsWith('/village/world/'));
      await send(request, response, filePath, mimeTypes[ext] || 'application/octet-stream', { 'Cache-Control': forever ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=86400, stale-while-revalidate=604800' });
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
    await send(request, response, join(root, entry), mimeTypes['.html'], { 'Cache-Control': 'no-cache', ...(hints() ? { 'Link': first } : {}) });
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Build output not found');
  }
}).listen(port, '0.0.0.0', () => {
  console.log(`XPECTO frontend listening on port ${port}`);
});
