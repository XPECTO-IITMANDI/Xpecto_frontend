import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { FIRST } from './src/village/first.js';

/** Changes with any file of the island. They only fit each other, so a browser must never mix old and new ones. */
function island() {
  const folder = new URL('./public/village/world/', import.meta.url), hash = createHash('md5');
  for (const file of readdirSync(folder).sort()) hash.update(file).update(readFileSync(new URL(file, folder)));
  return hash.digest('hex').slice(0, 10);
}

/** Tells index.html which files the island needs first: its code, then what is on it. */
const islandFiles = version => ({ name: 'island-files', transformIndexHtml: { order: 'post', handler(html, { bundle = {} }) {
  const code = ['three', 'stage', 'island'].flatMap(name => Object.values(bundle).filter(file => file.name === name && file.type === 'chunk').map(({ fileName }) => `/${fileName}`));
  const files = Object.fromEntries(['day', 'night'].map(sky => [sky, FIRST(sky === 'night').map(file => `/village/world/${file}?v=${version}`)]));
  return html.replace('__ISLAND_FILES__', JSON.stringify({ code, ...files }));
} } });

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''), version = island();
  // xfwd tells the backend who is really asking, which it needs for rate limits and to spot other websites.
  const target = { target: env.VITE_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true, xfwd: true };
  return {
  plugins: [react(), tailwindcss(), islandFiles(version)],
  define: { __ISLAND__: JSON.stringify(version) },
  // Same-origin API in dev: the browser talks to the Vite server, which forwards to the backend.
  // This keeps the login cookie first-party, so it is always sent (no localhost vs 127.0.0.1 problems).
  server: { proxy: { '/api': target, '/uploads': target } },
  preview: { proxy: { '/api': target, '/uploads': target } },
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/, priority: 3 },
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2 },
            // What only one page needs stays with that page.
            { name: 'vendor', test: /node_modules[\\/](?!leaflet|dompurify|qr-scanner)/, priority: 1 },
          ],
        },
      },
    },
  },
  };
});
